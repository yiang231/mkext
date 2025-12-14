/**
 * 把 IDBRequest 包装成 Promise
 * @param req 需要转换的 IndexedDB 请求
 * @returns Promise，成功时返回请求的 result（泛型 T），失败时抛出 error
 */
export function reqToPromise<T = unknown>(req: IDBRequest<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}

/**
 * 等待事务提交（只读事务可省，但保持统一写法）
 * @param tx 事务对象
 */
export function txDone(tx: IDBTransaction): Promise<void> {
    return new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error ?? new Error('Tx aborted'));
    });
}

/**
 * 打开（或创建）数据库
 * @param db_name   数据库名称
 * @param store_name 对象仓库（objectStore）名称
 * @param db_version 数据库版本，默认 1
 * @returns 已打开的 IDBDatabase 实例
 */
export async function openDB(db_name: string, store_name: string, db_version = 1): Promise<IDBDatabase> {
    const openReq = indexedDB.open(db_name, db_version);
    openReq.onupgradeneeded = (ev: IDBVersionChangeEvent) => {
        const db = (ev.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(store_name)) {
            // 与原实现保持一致：keyPath 为 'key'，自增
            db.createObjectStore(store_name, {
                keyPath: 'key',
                autoIncrement: true,
            });
        }
    };
    return await reqToPromise(openReq);
}