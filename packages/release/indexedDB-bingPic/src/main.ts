import {createApp} from 'vue';
import App from './App.vue';
// import indexed from './modules/IndexedDB-bingPic.ts';

// await indexed();
createApp(App).mount(
    (() => {
        const app = document.createElement('div');
        document.body.append(app);
        return app;
    })()
);
