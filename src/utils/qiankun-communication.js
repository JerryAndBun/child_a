/**
 * 乾坤微前端统一通信机制
 * 提供简洁高效的跨应用通信能力
 */

class QiankunCommunication {
  constructor() {
    this.actions = null
    this.isMainApp = false
    this.appName = ''
    this.messageHandlers = new Map()
    this.lastState = {}
    this.localMessageHistory = []
    this.processedMessageIds = new Set()
  }

  /**
   * 初始化通信机制
   * @param {Object} props - 乾坤传递的props
   * @param {string} appName - 应用名称
   * @param {boolean} isMainApp - 是否为主应用
   */
  init(props, appName = '', isMainApp = false) {
    this.appName = appName
    this.isMainApp = isMainApp
    this.lastState = {}
    this.localMessageHistory = []
    this.processedMessageIds.clear()

    if (isMainApp) {
      // 主应用初始化
      const { initGlobalState } = require('qiankun')
      const initialState = {
        message: '乾坤通信系统已启动',
        commMeta: {
          schemaVersion: 'v2',
          updatedAt: Date.now()
        }
      }
      this.actions = initGlobalState(initialState)
      this.lastState = initialState
      // 主应用也订阅全局状态，用于维护本地快照
      this.actions.onGlobalStateChange((state, prevState) => {
        this.lastState = state || {}
        this._handleStateChange(state, prevState)
      }, true)
      console.log(`【主应用】${appName} 通信系统初始化完成`)
    } else {
      // 子应用初始化
      if (props && props.onGlobalStateChange) {
        this.actions = props
        // 监听全局状态变化
        props.onGlobalStateChange((state, prevState) => {
          this.lastState = state || {}
          this._handleStateChange(state, prevState)
        }, true)
        console.log(`【子应用】${appName} 通信系统初始化完成`)
      } else {
        console.warn(`【子应用】${appName} 未接收到通信props`)
      }
    }
  }

  /**
   * 发送消息给指定应用或所有应用
   * @param {Object} message - 消息对象
   * @param {string} targetApp - 目标应用名称，'*' 表示广播
   */
  sendMessage(message, targetApp = '*') {
    if (!this.actions || !this.actions.setGlobalState) {
      console.error('通信系统未初始化')
      return
    }

    if (!message || typeof message !== 'object') {
      console.error('消息体必须是对象')
      return
    }

    const messagePayload = {
      type: 'qiankun_message',
      from: this.appName,
      to: targetApp,
      timestamp: Date.now(),
      data: message,
      id: this._generateMessageId()
    }

    // 使用本地快照做合并，避免子应用因无 getGlobalState 导致状态覆盖
    const currentState = this.lastState || {}
    const newState = {
      ...currentState,
      lastMessage: messagePayload,
      commMeta: {
        schemaVersion: 'v2',
        updatedAt: Date.now(),
        lastMessageId: messagePayload.id
      }
    }

    // 历史消息保留在本地，不进入全局状态，避免状态体积持续膨胀
    this.localMessageHistory = [...this.localMessageHistory, messagePayload].slice(-100)
    this.lastState = newState
    this.actions.setGlobalState(newState)
    console.log(`【${this.appName}】发送消息到 ${targetApp}:`, message)
  }

  /**
   * 注册消息处理器
   * @param {string} messageType - 消息类型
   * @param {Function} handler - 处理函数
   */
  onMessage(messageType, handler) {
    if (!this.messageHandlers.has(messageType)) {
      this.messageHandlers.set(messageType, [])
    }
    this.messageHandlers.get(messageType).push(handler)
    console.log(`【${this.appName}】注册消息处理器: ${messageType}`)
  }

  /**
   * 移除消息处理器
   * @param {string} messageType - 消息类型
   * @param {Function} handler - 处理函数（可选，不传则移除所有该类型的处理器）
   */
  offMessage(messageType, handler) {
    if (!this.messageHandlers.has(messageType)) return

    if (handler) {
      const handlers = this.messageHandlers.get(messageType)
      const index = handlers.indexOf(handler)
      if (index > -1) {
        handlers.splice(index, 1)
      }
    } else {
      this.messageHandlers.delete(messageType)
    }
  }

  /**
   * 获取当前状态
   */
  getState() {
    return this.lastState || {}
  }

  /**
   * 更新全局状态
   * @param {Object} newState - 新状态
   */
  updateState(newState) {
    if (!this.actions || !this.actions.setGlobalState) {
      console.error('通信系统未初始化')
      return
    }

    const currentState = this.lastState || {}
    const mergedState = {
      ...currentState,
      ...newState,
      commMeta: {
        ...(currentState.commMeta || {}),
        schemaVersion: 'v2',
        updatedAt: Date.now()
      }
    }
    this.lastState = mergedState
    this.actions.setGlobalState(mergedState)
  }

  /**
   * 销毁通信系统
   */
  destroy() {
    if (this.actions && this.actions.offGlobalStateChange) {
      this.actions.offGlobalStateChange()
    }
    this.messageHandlers.clear()
    this.lastState = {}
    this.localMessageHistory = []
    this.processedMessageIds.clear()
    this.actions = null
    console.log(`【${this.appName}】通信系统已销毁`)
  }

  /**
   * 处理状态变化
   */
  /* eslint-disable */
  _handleStateChange(state, prevState) {
    if (!state || !state.lastMessage || state.lastMessage.from === this.appName) {
      return // 忽略自己发送的消息
    }

    const message = state.lastMessage
    if (this.processedMessageIds.has(message.id)) {
      return
    }
    this.processedMessageIds.add(message.id)
    // 控制去重缓存大小，避免长期运行内存增长
    if (this.processedMessageIds.size > 500) {
      const firstId = this.processedMessageIds.values().next().value
      this.processedMessageIds.delete(firstId)
    }

    // 检查是否接收目标为本应用或广播消息
    if (message.to === '*' || message.to === this.appName) {
      console.log(`【${this.appName}】收到来自 ${message.from} 的消息:`, message.data)

      // 触发通用消息处理器
      this._triggerHandlers('*', message)

      // 触发特定类型消息处理器
      if (message.data.type) {
        this._triggerHandlers(message.data.type, message)
      }
    }
  }

  /**
   * 触发消息处理器
   */
  _triggerHandlers(messageType, message) {
    const handlers = this.messageHandlers.get(messageType) || []
    handlers.forEach(handler => {
      try {
        handler(message)
      } catch (error) {
        console.error(`消息处理器执行失败:`, error)
      }
    })
  }

  /**
   * 生成消息ID
   */
  _generateMessageId() {
    return `${this.appName}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }
}

// 导出单例
export const qiankunComm = new QiankunCommunication()

// 便捷方法
export const {
  init: initQiankunComm,
  sendMessage,
  onMessage,
  offMessage,
  getState,
  updateState,
  destroy: destroyQiankunComm
} = qiankunComm