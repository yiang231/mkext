import {defineConfig} from 'vite';
import monkey, {cdn} from 'vite-plugin-monkey';
import pkg from './package.json';
// import basicSsl from '@vitejs/plugin-basic-ssl'

export default defineConfig({
    plugins: [
        monkey({
            entry: 'src/main.ts',
            userscript: {
                name: pkg.name,
                namespace: 'http://tampermonkey.net/',
                version: (() => {
                    return new Date().toISOString().split('T')[0];
                })(),
                description: '',
                author: 'You',
                iconURL: 'https://www.bilibili.com/favicon.ico',
                match: ['https://live.bilibili.com/*'],
                exclude: ['https://live.bilibili.com/blackboard/*'],
                'run-at': 'document-end',
                connect: '*',
            },
            build: {
                externalGlobals: {
                    vue: cdn.jsdelivr('Vue', 'dist/vue.global.prod.js'),
                },
            }
        }),
        // basicSsl({
        //     /** name of certification */
        //     name: 'test',
        //     /** custom trust domains */
        //     domains: ['localhost'],
        //     /** custom certification directory */
        //     certDir: '../../../cert',
        // }),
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
