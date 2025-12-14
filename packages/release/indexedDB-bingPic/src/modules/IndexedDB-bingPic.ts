import type {ImageRecord} from '../types';
import {openDB, reqToPromise, txDone} from '../../../../../utils';

/**
 * 获得（或新建）用于展示图片的容器 DOM 元素
 * @returns 一个已经插入到页面且内容已清空的 <div> 元素
 */
function getOrCreateContainer(): HTMLDivElement {
    let container = document.getElementById('imageContainer') as HTMLDivElement | null;
    if (!container) {
        container = document.createElement('div');
        container.id = 'imageContainer';
        container.style.cssText = `
            display: flex;               /* 开启 Flex */
            flex-wrap: wrap;              /* 换行 */
            gap: 12px;                    /* 子项间距 */
            justify-content: center;     /* 水平居中 */
            align-items: center;          /* 垂直居中（在同一行的子项之间） */
            margin: 20px;
            padding: 10px;
            border: 1px solid #ddd;
        `;
        document.body.appendChild(container);
    }
    // 每次调用都清空旧内容
    container.innerHTML = '';
    return container;
}

/** ------------------- 4️⃣ 主业务：读取并显示图片 ------------------- */

/** 辅助函数：创建 <img> + <a download> 并挂到容器 */
function createImgElement(container: HTMLDivElement, src: string, key: string): void {
    const wrapper = document.createElement('div');
    wrapper.style.cssText = 'text-align:center; max-width:200px;';

    const img = document.createElement('img');
    img.src = src;
    img.alt = `image #${key}`;
    img.style.cssText = 'max-width:100%; height:auto; border:1px solid #ccc;';

    const dl = document.createElement('a');
    dl.href = src;
    // 通过 MIME 推断后缀（若 src 为 dataURL 已经携带类型）
    const ext = src.includes('image/jpeg') ? '.jpg' : '.png';
    dl.download = `image_${key}${ext}`;
    dl.textContent = '⬇ 下载';
    dl.style.cssText = 'display:block; margin-top:4px; font-size:12px; color:#0066cc;';

    wrapper.appendChild(img);
    wrapper.appendChild(dl);
    container.appendChild(wrapper);
}

/**
 * 读取全部图片记录并渲染到页面
 * @param db_name   IndexedDB 数据库名
 * @param store_name 对象仓库名
 * @returns 渲染完成后返回的容器元素（已插入页面或可自行插入）
 */
async function fetchAllImages(db_name: string, store_name: string): Promise<HTMLDivElement> {
    const db = await openDB(db_name, store_name);
    const tx = db.transaction(store_name, 'readonly');
    const store = tx.objectStore(store_name);

    // 读取全部记录（如果数据量大请改为 cursor）
    const records = await reqToPromise<ImageRecord[]>(store.getAll());

    const container = getOrCreateContainer(); // 创建/清空容器
    const renderedSet = new Set<string>(); // 防重 Set（使用 ssd）

    for (const rec of records) {
        // --------- 防重检查 ---------
        if (renderedSet.has(rec.ssd)) continue; // 已经渲染过，跳过
        renderedSet.add(rec.ssd);

        // 最终用于 <img src="">
        let srcUrl = URL.createObjectURL(rec.imageBlob as Blob);
        // srcUrl = rec.imageContent.Image.Url
        // --------- 渲染单张图片 ---------
        createImgElement(container, srcUrl, rec.ssd);

        // 如果是 Blob/ObjectURL，2 分钟后回收（防止内存泄漏）
        if (srcUrl && srcUrl.startsWith('blob:')) {
            setTimeout(() => URL.revokeObjectURL(srcUrl), 12e4);
        }
    }

    // 事务结束后关闭 DB（可选）
    await txDone(tx);
    db.close();
    return container;
}

export default async (): Promise<void> => {
    try {
        // 读取全部缓存图片并渲染到页面
        const render = await fetchAllImages('ImageCacheDB', 'IOTD');

        // 把容器插入到 <body> 的最前面（或自行决定插入位置）
        document.body.parentNode?.insertBefore(render, document.body);
    } catch (e) {
        console.error('❌ 读取图片出错 →', e);
    }
};
