// child_a/src/main.js
import { createApp } from 'vue'
import App from './App.vue'
import router from './router'

let app = null

if (!window.__POWERED_BY_QIANKUN__) {
  // 独立运行
  app = createApp(App)
  app.use(router)
  app.mount('#app')
}

export async function bootstrap() {
  console.log('child_a bootstrap')
}

export async function mount(props) {
  console.log('child_a mount', props)
  const container = props.container || document.querySelector('#micro-container')
  app = createApp(App)
  app.use(router) // 👈 注入路由
  app.mount(container.querySelector('#app') || container)
}

export async function unmount() {
  console.log('child_a unmount')
  if (app) {
    app.unmount()
    app = null
  }
}
