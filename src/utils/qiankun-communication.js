/**
 * 乾坤微前端统一通信机制。
 * 这里使用“逐行解释风格”注释，方便阅读和理解。
 */
class QiankunCommunication {
  constructor() {
    this.actions = null // 保存 qiankun actions（setGlobalState / onGlobalStateChange 等）
    this.isMainApp = false // 记录当前实例是不是主应用
    this.appName = '' // 当前应用名称（main_app / child_a / child_b）
    this.messageHandlers = new Map() // 事件中心：key=消息类型，value=处理函数数组
    this.lastState = {} // 本地状态快照：用于合并状态，避免覆盖
    this.localMessageHistory = [] // 本地消息历史（仅内存保存，不上全局状态）
    this.processedMessageIds = new Set() // 去重集合：避免同一消息被重复消费
  }

  /**
   * 初始化通信机制。
   * @param {Object} props - 乾坤传递的 props（子应用场景）
   * @param {string} appName - 应用名称
   * @param {boolean} isMainApp - 是否主应用
   */
  init(props, appName = '', isMainApp = false) {
    this.appName = appName // 挂载当前应用名
    this.isMainApp = isMainApp // 标记主/子应用身份
    this.lastState = {} // 初始化时重置本地状态快照
    this.localMessageHistory = [] // 初始化时清空本地消息历史
    this.processedMessageIds.clear() // 初始化时清空去重集合

    if (isMainApp) {
      // 主应用分支：主应用主动创建全局状态。
      const { initGlobalState } = require('qiankun') // 动态引入 qiankun API
      const initialState = {
        message: '乾坤通信系统已启动', // 初始化提示信息
        commMeta: {
          schemaVersion: 'v2', // 通信状态结构版本号
          updatedAt: Date.now(), // 最近更新时间
        },
      }
      this.actions = initGlobalState(initialState) // 创建全局状态并拿到 actions
      this.lastState = initialState // 同步本地快照，便于后续 merge
      this.actions.onGlobalStateChange((state, prevState) => {
        // 主应用同样监听状态变化，保持本地快照一致。
        this.lastState = state || {} // 记录最新状态快照
        this._handleStateChange(state, prevState) // 进入统一消息分发流程
      }, true) // true 表示立即触发一次回调（拿到当前状态）
      console.log(`【主应用】${appName} 通信系统初始化完成`) // 输出初始化日志
    } else {
      // 子应用分支：子应用通过 props 接入主应用下发的 actions。
      if (props && props.onGlobalStateChange) {
        // 只有收到通信 props 才能正常接入通信。
        this.actions = props // 直接复用主应用透传的 actions 能力
        props.onGlobalStateChange((state, prevState) => {
          // 监听全局状态变化。
          this.lastState = state || {} // 更新本地快照
          this._handleStateChange(state, prevState) // 分发消息给注册处理器
        }, true) // 立即回调一次，确保首帧就拿到状态
        console.log(`【子应用】${appName} 通信系统初始化完成`) // 输出初始化日志
      } else {
        console.warn(`【子应用】${appName} 未接收到通信props`) // props 不完整时给出告警
      }
    }
  }

  /**
   * 发送消息给指定应用或所有应用。
   * @param {Object} message - 业务消息对象
   * @param {string} targetApp - 目标应用（'*' 为广播）
   */
  sendMessage(message, targetApp = '*') {
    if (!this.actions || !this.actions.setGlobalState) {
      // 如果通信未初始化，则不能发送。
      console.error('通信系统未初始化')
      return
    }

    if (!message || typeof message !== 'object') {
      // 统一约束：消息体必须是对象，避免后续解析异常。
      console.error('消息体必须是对象')
      return
    }

    const messagePayload = {
      type: 'qiankun_message', // 信封类型：用于识别系统消息结构
      from: this.appName, // 来源应用
      to: targetApp, // 目标应用（或广播）
      timestamp: Date.now(), // 发送时间戳
      data: message, // 业务消息体
      id: this._generateMessageId(), // 唯一消息 ID（用于去重）
    }

    const currentState = this.lastState || {} // 从本地快照拿“当前状态”
    const newState = {
      ...currentState, // 保留原状态，避免覆盖其他字段
      lastMessage: messagePayload, // 只把最后一条消息写入全局状态
      commMeta: {
        schemaVersion: 'v2', // 当前通信结构版本
        updatedAt: Date.now(), // 本次更新时间
        lastMessageId: messagePayload.id, // 本次写入的消息 ID
      },
    }

    this.localMessageHistory = [...this.localMessageHistory, messagePayload].slice(-100) // 本地最多保留 100 条消息
    this.lastState = newState // 先更新本地快照，再推全局状态
    this.actions.setGlobalState(newState) // 推送到乾坤全局状态，触发各应用监听
    console.log(`【${this.appName}】发送消息到 ${targetApp}:`, message) // 输出发送日志
  }

  /**
   * 注册消息处理器。
   * @param {string} messageType - 消息类型（可用 '*' 监听全部）
   * @param {Function} handler - 处理函数
   */
  onMessage(messageType, handler) {
    if (!this.messageHandlers.has(messageType)) {
      // 首次注册某类型时，先初始化数组容器。
      this.messageHandlers.set(messageType, [])
    }
    this.messageHandlers.get(messageType).push(handler) // 将处理器追加到队列
    console.log(`【${this.appName}】注册消息处理器: ${messageType}`) // 输出注册日志
  }

  /**
   * 移除消息处理器。
   * @param {string} messageType - 消息类型
   * @param {Function} handler - 指定处理器；不传则删除该类型全部处理器
   */
  offMessage(messageType, handler) {
    if (!this.messageHandlers.has(messageType)) return // 类型不存在则直接返回

    if (handler) {
      // 传入 handler：只移除一个处理器。
      const handlers = this.messageHandlers.get(messageType) // 取出该类型的处理器数组
      const index = handlers.indexOf(handler) // 查找目标处理器下标
      if (index > -1) {
        handlers.splice(index, 1) // 存在则从数组中移除
      }
    } else {
      // 未传 handler：删除整类处理器。
      this.messageHandlers.delete(messageType)
    }
  }

  /**
   * 获取当前状态（返回本地快照）。
   */
  getState() {
    return this.lastState || {} // 始终返回对象，避免调用方空指针
  }

  /**
   * 更新全局状态（非消息型状态更新）。
   * @param {Object} newState - 要合并的新状态
   */
  updateState(newState) {
    if (!this.actions || !this.actions.setGlobalState) {
      // 通信未初始化时不能更新状态。
      console.error('通信系统未初始化')
      return
    }

    const currentState = this.lastState || {} // 读取本地快照作为 merge 基础
    const mergedState = {
      ...currentState, // 保留历史状态字段
      ...newState, // 合并新状态字段
      commMeta: {
        ...(currentState.commMeta || {}), // 保留已有元信息
        schemaVersion: 'v2', // 标注当前版本
        updatedAt: Date.now(), // 更新时间
      },
    }
    this.lastState = mergedState // 更新本地快照
    this.actions.setGlobalState(mergedState) // 同步到全局状态
  }

  /**
   * 销毁通信系统（应用卸载时调用）。
   */
  destroy() {
    if (this.actions && this.actions.offGlobalStateChange) {
      // 主动取消状态订阅，避免内存泄漏。
      this.actions.offGlobalStateChange()
    }
    this.messageHandlers.clear() // 清空所有消息处理器
    this.lastState = {} // 清空本地状态快照
    this.localMessageHistory = [] // 清空本地消息历史
    this.processedMessageIds.clear() // 清空去重集合
    this.actions = null // 释放 actions 引用
    console.log(`【${this.appName}】通信系统已销毁`) // 输出销毁日志
  }

  /**
   * 处理全局状态变化（内部方法）。
   */
  /* eslint-disable */
  _handleStateChange(state, prevState) {
    if (!state || !state.lastMessage || state.lastMessage.from === this.appName) {
      // 无消息 / 自己发的消息 -> 不处理。
      return
    }

    const message = state.lastMessage // 取出最新消息信封
    if (this.processedMessageIds.has(message.id)) {
      // 如果该消息已经处理过，则直接忽略。
      return
    }
    this.processedMessageIds.add(message.id) // 标记为已处理
    if (this.processedMessageIds.size > 500) {
      // 防止 Set 无限增长：超过 500 时移除最早的一个 ID。
      const firstId = this.processedMessageIds.values().next().value
      this.processedMessageIds.delete(firstId)
    }

    if (message.to === '*' || message.to === this.appName) {
      // 仅在“广播给所有应用”或“点对点发给我”时才消费该消息。
      console.log(`【${this.appName}】收到来自 ${message.from} 的消息:`, message.data)
      this._triggerHandlers('*', message) // 先触发通配符处理器
      if (message.data.type) {
        // 若消息体有 type，再触发对应类型处理器。
        this._triggerHandlers(message.data.type, message)
      }
    }
  }

  /**
   * 触发消息处理器（内部方法）。
   */
  _triggerHandlers(messageType, message) {
    const handlers = this.messageHandlers.get(messageType) || [] // 获取该类型处理器列表
    handlers.forEach((handler) => {
      // 逐个执行，互不影响。
      try {
        handler(message) // 执行回调，把消息抛给业务层
      } catch (error) {
        console.error('消息处理器执行失败:', error) // 单个 handler 失败不影响其他 handler
      }
    })
  }

  /**
   * 生成唯一消息 ID（内部方法）。
   */
  _generateMessageId() {
    return `${this.appName}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}` // 组合应用名+时间+随机串
  }
}

// 导出单例：整个子应用共享一个通信实例。
export const qiankunComm = new QiankunCommunication()

// 导出便捷方法：允许按函数方式直接引入调用。
export const {
  init: initQiankunComm,
  sendMessage,
  onMessage,
  offMessage,
  getState,
  updateState,
  destroy: destroyQiankunComm,
} = qiankunComm