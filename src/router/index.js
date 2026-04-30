// child_a/src/router/index.js
import { createRouter, createWebHashHistory } from 'vue-router'
import AboutView from '../views/AboutView.vue'
import ListView from '../views/ListView.vue'
import ArticleDetail from '../components/ArticleDetail.vue';

const routes = [
  { path: '/', component: ListView },
  { path: '/about', component: AboutView },
  {
    path: '/article/:id',
    name: 'ArticleDetail',
    component: ArticleDetail,
  }
]

const router = createRouter({
  // 子应用必须用 hash 模式！
  history: createWebHashHistory(), // 👈 不传任何参数！
  routes,
})

export default router
