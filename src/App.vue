<!-- child_a/src/App.vue -->
<template>
  <!-- 关键：根容器绑定dark类名，所有组件继承样式 -->
  <div id="app" :class="{ dark: isDarkMode }">
    <router-view />

    <!-- 消息显示区域 -->
    <div class="message-display" v-if="receivedMessages.length > 0">
      <h3>收到的消息</h3>
      <div v-for="msg in receivedMessages" :key="msg.id" class="message-item">
        <div class="message-header">
          <span class="message-from">来自: {{ msg.from }}</span>
          <span class="message-time">{{ formatTime(msg.timestamp) }}</span>
        </div>
        <div class="message-content">{{ msg.data }}</div>
      </div>
    </div>
  </div>
</template>

<script setup>
/* eslint-disable */
import { onMounted, ref, onUnmounted, provide } from "vue";
// 使用统一的通信机制
import { qiankunComm } from "./utils/qiankun-communication";

// 1. 定义全局响应式的主题状态（优先从本地存储读，兼容刷新）
const isDarkMode = ref(localStorage.getItem("darkMode") === "true");

// 2. 把主题状态提供给所有子组件（全局共享）
provide("globalDarkMode", isDarkMode);

// 消息状态
const receivedMessages = ref([]);

// 格式化时间
const formatTime = (timestamp) => {
  return new Date(timestamp).toLocaleString();
};

// 监听消息
onMounted(() => {
  // 监听所有消息
  qiankunComm.onMessage("*", (message) => {
    console.log("子应用A收到消息", message);
    console.log("当前消息列表长度:", receivedMessages.value.length);

    // 处理主题切换消息
    if (message.data.type === "theme_change") {
      console.log("处理主题切换消息");
      isDarkMode.value = message.data.isDarkMode;
      localStorage.setItem("darkMode", message.data.isDarkMode);
    }

    // 所有消息都添加到显示列表（包括主题切换消息）
    const messageText = message.data.content || message.data.text || message.data.isDarkMode !== undefined
      ? `主题切换: ${message.data.isDarkMode ? '暗黑模式' : '白天模式'}`
      : JSON.stringify(message.data);

    console.log("添加消息到列表:", messageText);

    receivedMessages.value.unshift({
      id: message.id,
      from: message.from,
      timestamp: message.timestamp,
      data: messageText
    });

    console.log("添加后消息列表长度:", receivedMessages.value.length);

    // 只保留最近20条消息
    if (receivedMessages.value.length > 20) {
      receivedMessages.value = receivedMessages.value.slice(0, 20);
    }
  });

  // 监听特定类型的消息（可选）
  qiankunComm.onMessage("custom_message", (message) => {
    console.log("子应用A收到自定义消息", message);
    // 处理特定类型的消息
  });
});

// 向其他应用发送消息的示例函数
const sendMessageToMain = () => {
  qiankunComm.sendMessage(
    {
      type: "child_a_event",
      data: "来自子应用A的消息",
    },
    "main_app"
  );
};

const broadcastMessage = () => {
  qiankunComm.sendMessage(
    {
      type: "broadcast_event",
      data: "广播消息给所有应用",
    },
    "*"
  );
};

onUnmounted(() => {
  qiankunComm.offMessage("*");
  qiankunComm.offMessage("custom_message");
});
</script>

<style>
/* 全局CSS变量：所有组件都能直接用 */
#app {
  --bg-main: #ffffff;
  --text-main: #333333;
  --code-bg: #f6f8fa;
  --blockquote-border: #d1d5db;
  transition: all 0.3s ease;
  min-height: 100vh;
}

/* 暗黑模式变量覆盖 */
#app.dark {
  --bg-main: #1e1e2e;
  --text-main: #e0e0e0;
  --code-bg: #282c34;
  --blockquote-border: #444466;
}

/* 消息显示样式 */
.message-display {
  position: fixed;
  bottom: 20px;
  right: 20px;
  width: 300px;
  max-height: 400px;
  background: var(--bg-main);
  border: 1px solid var(--blockquote-border);
  border-radius: 8px;
  padding: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  overflow-y: auto;
  z-index: 1000;
}

.message-display h3 {
  margin: 0 0 12px 0;
  color: var(--text-main);
  font-size: 16px;
  border-bottom: 1px solid var(--blockquote-border);
  padding-bottom: 8px;
}

.message-item {
  margin-bottom: 12px;
  padding: 8px;
  background: var(--code-bg);
  border-radius: 4px;
  border-left: 3px solid #1890ff;
}

.message-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
  font-size: 12px;
}

.message-from {
  color: #1890ff;
  font-weight: bold;
}

.message-time {
  color: #999;
  font-size: 11px;
}

.message-content {
  color: var(--text-main);
  font-size: 14px;
  word-break: break-word;
}

/* 暗黑模式适配 */
#app.dark .message-display {
  background: #2a2a3e;
  border-color: #444;
}

#app.dark .message-item {
  background: #333;
  border-left-color: #177ddc;
}

#app.dark .message-from {
  color: #177ddc;
}

#app.dark .message-time {
  color: #666;
}
</style>
