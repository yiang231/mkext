<template>
  <div class="card">
    <!-- 当 src 为空时给出提示，防止 <img src=""> 报错 -->
    <template v-if="src">
      <img :src="src" :alt="alt"/>
    </template>
    <template v-else>
      <span class="placeholder">图片加载失败</span>
    </template>

    <a :href="src" :download="filename" class="download"> ⬇ 下载 </a>
  </div>
</template>
<script setup lang="ts">
import {computed} from 'vue';

const {src, filename} = defineProps<{
  src: string;
  filename: string;
}>();

const alt = computed(() => `image ${filename}`);
</script>

<style scoped>
.card {
  text-align: center;
  max-width: 200px;
}

/* 图片 */
img {
  max-width: 100%;
  height: auto;
  border: 1px solid #ccc;
}

/* 当 src 为空时的占位文字 */
.placeholder {
  display: inline-block;
  width: 100%;
  padding: 20px 0;
  color: #999;
  font-size: 12px;
}

/* 下载链接 */
.download {
  display: block;
  margin-top: 4px;
  font-size: 12px;
  color: #0066cc;
  text-decoration: none;
}

.download:hover {
  text-decoration: underline;
}
</style>
