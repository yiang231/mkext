<template>
  <section class="gallery">
    <h2>🖼️ Bing中时序数据库里的图片</h2>

    <div v-if="loading" class="state">加载中…</div>

    <div v-else-if="error" class="state error">
      <p>❌ 读取出错：{{ error.message }}</p>
      <button @click="refresh">重试</button>
    </div>

    <div v-else-if="images.length === 0" class="state empty">
      <p>🙈 没有任何图片记录</p>
    </div>

    <div v-else class="grid">
      <ImageCard v-for="img in images" :key="img.key" :src="img.url" :filename="img.filename"/>
    </div>

    <button type="button" class="refresh" @click="refresh">↻ 重新读取</button>
  </section>
</template>

<script setup lang="ts">
import ImageCard from './ImageCard.vue';
import {fetchImages} from '../composables/FetchImages.ts';
// 使用 composable，得到响应式数据
const {images, loading, error, refresh} = fetchImages('ImageCacheDB', 'IOTD');
</script>

<style scoped>
.gallery {
  margin: 20px;
  padding: 10px;
  border: 1px solid #ddd;
  background: #fff;
  border-radius: 6px;
}

h2 {
  text-align: center;
  margin-bottom: 12px;
}

/* 状态文字 */
.state {
  text-align: center;
  padding: 12px;
  color: #555;
}

.state.error {
  color: #c00;
}

/* Flex 网格：保持原来 container 的样式 */
.grid {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: center;
  align-items: flex-start; /* 与原代码保持一致 */
}

/* 刷新按钮（放在底部） */
.refresh {
  margin: 20px auto 0;
  display: block;
  padding: 6px 12px;
  background: #0066cc;
  color: #fff;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.refresh:hover {
  background: #0052a3;
}
</style>
