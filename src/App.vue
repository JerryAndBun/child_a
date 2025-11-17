<!-- child_a/src/App.vue -->
<template>
  <div id="app">
    <!-- 子应用自己的导航（可选） -->
    <nav style="padding: 10px; background: #e6f7ff">
      <span>Child A Internal Nav:</span>
      <button @click="$router.push('/')">Home</button>
      <button @click="$router.push('/about')">About</button>
    </nav>
    <div id="micro-container"></div>
    <!-- 路由出口 -->
    <router-view />
  </div>
</template>

<script setup>
// 不需要额外逻辑
</script>
