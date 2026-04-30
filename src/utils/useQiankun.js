// 子应用 src/utils/useQiankun.js
let qiankunProps = {
    onGlobalStateChange: () => { },
    setGlobalState: () => { },
    offGlobalStateChange: () => { }
}

let currentState = {}
// 🔴 改成 Set，避免重复添加
let listeners = new Set()

export function initQiankun(props) {
    console.log('【1】子应用 initQiankun 被调用，props：', props)
    qiankunProps = props || qiankunProps

    qiankunProps.onGlobalStateChange((state) => {
        console.log('【2】子应用监听到主应用状态变化：', state)
        currentState = state
        // 通知所有 listener
        console.log('【3】准备通知 listeners，数量：', listeners.size)
        listeners.forEach(fn => {
            console.log('【4】执行 listener')
            fn(state)
        })
    }, true)
}

export function resetQiankun() {
    console.log('【0】子应用 resetQiankun')
    if (qiankunProps.offGlobalStateChange) {
        qiankunProps.offGlobalStateChange()
    }
    listeners.clear()
    currentState = {}
}

export function useQiankunState() {
    console.log('【5】useQiankunState 被调用')

    const subscribe = (callback) => {
        console.log('【6】subscribe 被调用，添加 listener')
        listeners.add(callback)

        // 🔴 关键：如果已经有状态了，立即执行一次回调
        if (Object.keys(currentState).length > 0) {
            console.log('【7】已有 currentState，立即执行回调')
            callback(currentState)
        }

        // 返回取消监听的函数
        return () => {
            console.log('【8】取消监听')
            listeners.delete(callback)
        }
    }

    return { state: { ...currentState }, subscribe }
}