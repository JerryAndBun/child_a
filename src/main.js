// child_a/src/main.js
import './public_path' // 添加这一行确保在乾坤环境中正确设置public path
import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import Antd from 'ant-design-vue'
import 'ant-design-vue/dist/reset.css'

// 引入统一的通信机制
import { qiankunComm } from './utils/qiankun-communication'

let app = null

// 先检查是否在乾坤环境中
if (window.__POWERED_BY_QIANKUN__) {
  console.log('子应用A运行在乾坤框架中');
} else {
  console.log('子应用A独立运行, window.__POWERED_BY_QIANKUN__:', window.__POWERED_BY_QIANKUN__);
  // 独立运行
  app = createApp(App)
  app.use(router).use(Antd)
  app.mount('#app')
}

export async function bootstrap() {
  console.log('child_a bootstrap')
}

export async function mount(props) {
  console.log('child_a mount', props)

  // 确保设置乾坤环境标识
  if (props) {
    window.__POWERED_BY_QIANKUN__ = true;
    console.log('设置 window.__POWERED_BY_QIANKUN__ = true');
  }

  const container = props.container || document.querySelector('#micro-container')
  app = createApp(App)

  // 初始化通信系统
  qiankunComm.init(props, 'child_a', false)

  app.use(router).use(Antd)

  // 确保容器存在
  const mountContainer = container.querySelector('#app') || container;
  if (!mountContainer) {
    console.error('挂载容器不存在:', mountContainer);
    return;
  }

  app.mount(mountContainer)
}

export async function unmount() {
  console.log('child_a unmount')
  if (app) {
    app.unmount()
    app = null
    qiankunComm.destroy()
  }
}
