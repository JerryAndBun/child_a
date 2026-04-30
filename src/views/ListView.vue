<template>
  <div class="home">
    <!-- 文章列表 -->
    <div class="article-list">
      <!-- 置顶文章 -->
      <div v-for="(article, index) in topArticles" :key="index" class="article-item">
        <div class="title">{{ article.title }}</div>
        <div class="meta">{{ article.date }}</div>
        <div class="top-badge">📌 置顶</div>
      </div>

      <!-- 普通文章 -->
      <div v-for="(article, index) in normalArticles" :key="index" class="article-item">
        <router-link
          class="title"
          :to="{ name: 'ArticleDetail', params: { id: article.id } }"
        >
          {{ article.title }}
        </router-link>
        <div class="meta">{{ article.date }}</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from "vue";

// 定义文章数据
const articles = [
  {
    title: "Web性能优化指南",
    top: true,
    date: "2026年1月15日",
    id: 1,
  },
  {
    title: "更专业地使用vscode",
    top: false,
    date: "",
    id: 2,
  },
  {
    title: "学习react19.2新特性",
    top: false,
    date: "",
    id: 3,
  },
  {
    title: "react compiler能用了吗，原理是什么",
    top: false,
    date: "",
    id: 4,
  },
  {
    title: "关于32岁程序员猝死，我的一些思考",
    top: false,
    date: "",
    id: 5,
  },
  {
    title: "让代码少点嵌套",
    top: false,
    date: "",
    id: 6,
  },
];

// 分离置顶文章和普通文章
const topArticles = computed(() => articles.filter((article) => article.top));
const normalArticles = computed(() => articles.filter((article) => !article.top));
</script>
<style lang="less" scoped>
.home {
  margin: 0 18%;
}

.blog-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.breadcrumb {
  font-size: 14px;
  color: #666;
  margin-bottom: 20px;
}

.breadcrumb a {
  color: #333;
  text-decoration: none;
}

.breadcrumb span {
  color: #999;
}

.article-list {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.article-item {
  background: white;
  border-radius: 8px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: box-shadow 0.3s ease;
}

.article-item:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.article-item {
  position: relative;
  padding-right: 80px;
}

.article-item .top-badge {
  position: absolute;
  top: 16px;
  right: 16px;
  background: #fff7e6;
  color: #ff4d4f;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: bold;
}

.article-item .title {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin: 0;
  text-decoration: none;
}

.article-item .meta {
  font-size: 14px;
  color: #999;
  margin-top: 8px;
}

.sidebar {
  width: 240px;
  background: white;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  margin-left: auto;
}

.qrcode-container {
  text-align: center;
}

.qrcode-text {
  font-size: 14px;
  color: #666;
  margin-bottom: 12px;
}

.qrcode-img {
  width: 120px;
  height: 120px;
  border-radius: 4px;
}
</style>
