<template>
  <div class="article-detail" :class="{ dark: isDarkMode }">
    <!-- 新增：模式切换按钮 -->
    <!-- <button class="mode-toggle" @click="toggleDarkMode">
      {{ isDarkMode ? "切换白天模式" : "切换黑夜模式" }}
    </button> -->

    <!-- 加载状态 -->
    <div v-if="loading" class="loading">加载中...</div>

    <!-- 错误提示 -->
    <div v-else-if="error" class="error">{{ error }}</div>

    <!-- 文章内容 -->
    <div v-else class="content-container">
      <!-- 主内容区 -->
      <main class="content">
        <article class="article-content" v-html="renderedArticleContent"></article>
      </main>

      <!-- 右侧目录导航 -->
      <aside class="toc">
        <div class="toc-header">目录</div>
        <ul class="toc-list">
          <li v-for="(item, index) in tocItems" :key="index">
            <a :href="`#${item.id}`" @click.prevent="scrollToSection(item.id)">
              {{ item.text }}
            </a>
          </li>
        </ul>
      </aside>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from "vue";
import { useRoute } from "vue-router";
import axios from "axios";
import markdownIt from "markdown-it";
import markdownItHighlightjs from "markdown-it-highlightjs";

// 1. 动态引入高亮主题（黑白两套）
const loadHighlightStyle = (isDark) => {
  // 先移除已有的高亮样式
  const oldLink = document.querySelector('link[rel="stylesheet"][data-highlight]');
  if (oldLink) oldLink.remove();

  // 创建新的样式链接
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.dataset.highlight = "true";
  // 黑夜用 atom-one-dark，白天用 github
  link.href = isDark
    ? "https://cdn.jsdelivr.net/npm/highlight.js@11.9.0/styles/atom-one-dark.min.css"
    : "https://cdn.jsdelivr.net/npm/highlight.js@11.9.0/styles/github.min.css";
  document.head.appendChild(link);
};

// 获取路由参数
const route = useRoute();
const articleId = route.params.id;

// 响应式数据
const article = ref(null);
const loading = ref(true);
const error = ref(null);
// 2. 新增：暗黑模式状态（默认从本地存储读取，记住用户选择）
const isDarkMode = ref(localStorage.getItem("darkMode") === "true");

// 初始化markdown-it实例
const md = markdownIt({
  html: true,
  linkify: true,
  typographer: true,
});
md.use(markdownItHighlightjs, {
  auto: true,
  code: true,
});

// 3. 新增：切换暗黑模式
// const toggleDarkMode = () => {
//   isDarkMode.value = !isDarkMode.value;
//   // 保存到本地存储
//   localStorage.setItem("darkMode", isDarkMode.value);
//   // 重新加载高亮样式
//   loadHighlightStyle(isDarkMode.value);
//   // 重新渲染文章（确保代码高亮样式生效）
//   article.value = { ...article.value };
// };

// 获取文章详情
const fetchArticle = async () => {
  try {
    const response = await axios.get(`/api/articles/${articleId}`);
    article.value = response.data;
  } catch (err) {
    console.error("请求失败:", err);
    error.value = "文章加载失败，请稍后重试";
  } finally {
    loading.value = false;
  }
};

// 渲染文章内容
const renderedArticleContent = computed(() => {
  if (!article.value?.content) return "";
  return md.render(article.value.content);
});

// 提取目录
const tocItems = computed(() => {
  if (!article.value?.content) return [];
  const headings = [];
  const content = article.value.content;
  const h2Regex = /^##\s+(.*)$/gim;
  const h3Regex = /^###\s+(.*)$/gim;

  let match;
  while ((match = h2Regex.exec(content)) !== null) {
    const id = `section-${headings.length}`;
    headings.push({ text: match[1].trim(), id });
  }
  while ((match = h3Regex.exec(content)) !== null) {
    const id = `section-${headings.length}`;
    headings.push({ text: match[1].trim(), id });
  }
  return headings;
});

// 滚动到章节
const scrollToSection = (id) => {
  const element = document.getElementById(id);
  if (element) element.scrollIntoView({ behavior: "smooth" });
};

// 初始化
onMounted(() => {
  fetchArticle();
  // 加载初始高亮样式
  loadHighlightStyle(isDarkMode.value);
});

// 监听暗黑模式变化，重新渲染
watch(isDarkMode, () => {
  loadHighlightStyle(isDarkMode.value);
});
</script>

<style lang="less" scoped>
// 1. 定义 CSS 变量（黑白模式）
.article-detail {
  // 白天模式变量
  --bg-main: #ffffff;
  --text-main: #333333;
  --code-bg: #f6f8fa;
  --code-border: #e5e7eb;
  --code-text: #24292f;
  --blockquote-bg: #f3f4f6;
  --blockquote-border: #d1d5db;
  --blockquote-text: #4b5563;
  --toc-bg: #f9f9f9;
  --toc-text: #555555;

  // 黑夜模式变量（覆盖）
  &.dark {
    --bg-main: #1e1e2e;
    --text-main: #e0e0e0;
    --code-bg: #282c34;
    --code-border: #383e4c;
    --code-text: #abb2bf;
    --blockquote-bg: #2d2d3f;
    --blockquote-border: #444466;
    --blockquote-text: #b0b0c0;
    --toc-bg: #252535;
    --toc-text: #d0d0d0;
  }

  display: flex;
  width: 50%;
  max-width: 1200px;
  margin: 0 auto;
  gap: 40px;
  background-color: var(--bg-main);
  color: var(--text-main);
  transition: all 0.3s ease; // 平滑切换
}

// // 模式切换按钮
// .mode-toggle {
//   position: fixed;
//   top: 20px;
//   right: 20px;
//   padding: 8px 16px;
//   border: none;
//   border-radius: 4px;
//   background-color: #2563eb;
//   color: white;
//   cursor: pointer;
//   z-index: 999;
//   &:hover {
//     background-color: #1d4ed8;
//   }
// }

.content-container {
  width: 100%;
}

.content {
  flex: 1;
  width: 100%;
  background-color: var(--bg-main);
  border-radius: 8px;
  padding: 30px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.article-content {
  font-size: 16px;
  line-height: 1.8;
  color: var(--text-main);
}

// 引用块样式（适配变量）
.article-content :deep(blockquote) {
  margin: 16px 0;
  padding: 12px 16px;
  border-left: 4px solid var(--blockquote-border);
  background-color: var(--blockquote-bg);
  border-radius: 0 4px 4px 0;
  color: var(--blockquote-text);
  font-style: italic;
  p {
    margin: 0px;
  }
}

// 代码块样式（适配变量）
.article-content :deep(pre) {
  background-color: var(--code-bg) !important; // 覆盖高亮主题的背景
  border-radius: 8px;
  padding: 16px;
  margin: 20px 0;
  overflow-x: auto;
  border: 1px solid var(--code-border);
}

.article-content :deep(code) {
  font-family: "Fira Code", "Consolas", "Monaco", monospace;
  font-size: 14px;
  color: var(--code-text) !important; // 覆盖高亮主题的文字色
}

// 行内代码样式
.article-content :deep(p code) {
  background-color: var(--blockquote-bg);
  padding: 2px 6px;
  border-radius: 4px;
  color: var(--code-text);
}

// 链接样式
:deep(a) {
  color: #2563eb !important;
  text-decoration: none;
  .dark & {
    color: #8ab4f8 !important;
  }
}

// 标题样式
.article-content h2 {
  color: #1a73e8;
  border-bottom: 2px solid #eee;
  padding-bottom: 5px;
  margin-top: 30px;
  .dark & {
    color: #8ab4f8;
    border-bottom-color: #333;
  }
}

.article-content h3 {
  color: #0d47a1;
  margin-top: 20px;
  .dark & {
    color: #6aa1f0;
  }
}

// 目录样式
.toc {
  width: 200px;
  background-color: var(--toc-bg);
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  position: sticky;
  top: 20px;
}

.toc-header {
  font-weight: bold;
  margin-bottom: 15px;
  color: var(--text-main);
}

.toc-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.toc-list li {
  margin: 8px 0;
}

.toc-list a {
  text-decoration: none;
  color: var(--toc-text);
  font-size: 14px;
  transition: color 0.2s;
  &:hover {
    color: #1a73e8;
    .dark & {
      color: #8ab4f8;
    }
  }
}

// 加载/错误样式
.loading,
.error {
  text-align: center;
  font-size: 18px;
  padding: 100px;
  .dark & {
    color: #e0e0e0;
  }
}

.error {
  color: red;
  .dark & {
    color: #ff6b6b;
  }
}

// 图片样式
.article-content :deep(img) {
  border-radius: 0.5rem;
  max-width: 100%;
  height: auto;
  margin-top: 2em;
  margin-bottom: 2em;
}
</style>
