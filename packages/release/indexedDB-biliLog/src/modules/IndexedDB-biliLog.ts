import {openDB, reqToPromise, txDone} from "../../../../../utils";
import {BiliLogRecord} from "../types/BiliLogRecord.ts";

/** ------------------- 5️⃣ 日期 ↔ key 转换 ------------------- */

/**
 * 将 ISO 日期字符串（或 Date） 与我们在 DB 中使用的 key（`2024-01-01 12:00_123`）互相转换
 *
 * - 当 *input* 为 `Date` 或已是 ISO（含 `T`）时 → 返回 `key`（用空格代替 `T`，用 `_` 代替小数点）；
 * - 当 *input* 为自定义 `key` 时 → 返回 `Date`（重新解析为 ISO）。
 */
function convertISO(input: string | Date): string | Date {
    // 输入是 Date 实例或已经是标准 ISO（包含 T） → 转成我们使用的 key
    if (input instanceof Date || input.includes('T')) {
        const iso = input instanceof Date ? input.toISOString() : input;
        return iso.replace('T', ' ').replace('.', '_');
    }

    // 输入是我们自己的 key（空格 + 下划线） → 还原为合法 ISO 再转成 Date
    const iso = input.replace(' ', 'T').replace('_', '.');
    return new Date(iso);
}

/** ------------------- 6️⃣ 使用 cursor 读取最近几秒日志 ------------------- */

/**
 * 通过 cursor + IDBKeyRange 读取最近 `timeout` 毫秒内的日志记录（升序）
 *
 * @param db_name   IndexedDB 数据库名
 * @param store_name 对象仓库名
 * @param timeout   需要回溯的时间窗口（毫秒）
 * @returns 按时间正序（最早 → 最晚）的日志数组
 */
async function dumpBiliLogByCursor(db_name: string, store_name: string, timeout = 6e4): Promise<BiliLogRecord[]> {
    const db = await openDB(db_name, store_name);
    const tx = db.transaction(store_name, 'readonly');
    const store = tx.objectStore(store_name);

    // ---------- 1️⃣ 先取出最新一条记录 ----------
    const latestReq = store.openCursor(null, 'prev'); // 从末尾往前遍历，取第一条即最新
    const latestCursor = await reqToPromise<IDBCursorWithValue | null>(latestReq);
    if (!latestCursor) {
        await txDone(tx);
        return []; // 空库
    }

    const latestKey = latestCursor.value.key as string;
    const latestDate = convertISO(latestKey) as Date;
    const lowerDate = new Date(latestDate.getTime() - timeout); // 向前回退

    // ---------- 2️⃣ 计算对应的字符串范围 ----------
    const lowerKey = convertISO(lowerDate) as string;

    // ---------- 3️⃣ 通过 keyRange 读取符合条件的记录 ----------
    const range = IDBKeyRange.lowerBound(lowerKey); // >= lowerKey
    const cursorReq = store.openCursor(range); // 默认正序（从最早到最新）
    const result: BiliLogRecord[] = [];

    await new Promise<void>((resolve, reject) => {
        cursorReq.onsuccess = (ev: Event) => {
            const cursor = (ev.target as IDBRequest<IDBCursorWithValue>).result as IDBCursorWithValue | null;
            if (!cursor) {
                resolve(); // 完成遍历
                return;
            }
            const curKey = cursor.value.key as string;
            const curDate = convertISO(curKey) as Date;
            // 防止因字符串排序产生“超前”记录
            if (curDate <= latestDate) {
                result.push(cursor.value as BiliLogRecord);
            }
            cursor.continue();
        };
        cursorReq.onerror = (ev: Event) => reject((ev.target as IDBRequest).error);
    });

    await txDone(tx);
    db.close();
    return result; // 已经是正序（最早 → 最晚）
}

export default async (): Promise<void> => {
    try {
        // 读取最近一分钟的日志并打印（表格形式）
        const dumpLog = await dumpBiliLogByCursor('MIRROR_TRACK_V2', 'log');
        console.table(dumpLog);
    } catch (e) {
        console.error('❌ 读取日志出错 →', e);
    }
};
