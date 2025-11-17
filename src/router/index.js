// child_a/src/router/index.js
import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import AboutView from '../views/AboutView.vue'

const routes = [
  { path: '/', component: HomeView },
  { path: '/about', component: AboutView },
]

const router = createRouter({
  // 子应用必须用 hash 模式！
  history: createWebHashHistory(), // 👈 不传任何参数！
  routes,
})

export default router
