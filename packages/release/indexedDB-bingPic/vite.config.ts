import {defineConfig} from 'vite';
import monkey, {cdn} from 'vite-plugin-monkey';
import pkg from './package.json';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
    plugins: [
        vue(),
        monkey({
            entry: 'src/main.ts',
            userscript: {
                name: pkg.name,
                namespace: 'http://tampermonkey.net/',
                version: (() => {
                    return new Date().toISOString().split('T')[0];
                })(),
                description: '',
                iconURL: 'https://cn.bing.com/favicon.ico',
                author: 'You',
                match: ['https://*.bing.com/*'],
                'run-at': 'document-end',
            },
            build: {
                externalGlobals: {
                    vue: cdn.jsdelivr('Vue', 'dist/vue.global.prod.js'),
                },
            }
        }),
    ],
    server: {
        // 端口被占用时自动尝试下一个端口
        strictPort: false,
        host: true,
    },
    build: {
        // 确保构建输出目录正确
        outDir: '../../../dist',
        minify: false,
    },
});
