import {onUnmounted, ref} from 'vue';
import {openDB, reqToPromise, txDone} from '../../../../../utils';
import {ImageRecord, RenderedImage} from '../types';

// 记录已经创建过的 ObjectURL，以便 later 在组件卸载时全部撤销
const urlPool: Set<string> = new Set();

function revokeUrl() {
    urlPool.forEach(URL.revokeObjectURL);
    urlPool.clear();
}

export function fetchImages(dbName: string, storeName: string) {
    let images = ref<RenderedImage[]>([]);
    const loading = ref(false);
    const error = ref<Error | null>(null);
    /** 读取并填充 images */
    const fetch = async () => {
        loading.value = true;
        error.value = null;
        // 先把旧的 URL 全部 revoke，防止内存泄漏
        revokeUrl();

        try {
            const db = await openDB(dbName, storeName);
            const tx = db.transaction(storeName, 'readonly');
            const store = tx.objectStore(storeName);
            const records = await reqToPromise<ImageRecord[]>(store.getAll());

            const uniq = new Set<string>();
            const list: RenderedImage[] = [];

            for (const rec of records) {
                let key = rec.ssd;
                if (uniq.has(key)) continue; // 防重
                uniq.add(key);

                // ---------- 生成 ObjectURL ----------
                const url = URL.createObjectURL(rec.imageBlob as Blob);
                urlPool.add(url);
                // 2min 后自动回收
                setTimeout(() => {
                    URL.revokeObjectURL(url);
                    urlPool.delete(url);
                }, 12e4);

                // ---------- 生成文件名 ----------
                const ext = url.includes('jpeg') ? '.jpg' : '.png';
                const filename = `image_${key}${ext}`;
                list.push({url, filename, key});
            }

            await txDone(tx);
            db.close();
            images.value = list;
        } catch (e) {
            console.error(e);
            error.value = e as Error;
        } finally {
            loading.value = false;
        }
    };

    fetch();
    // 组件卸载时统一回收 URL
    onUnmounted(revokeUrl);
    return {images, loading, error, refresh: fetch};
}
