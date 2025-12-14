/**
 * IndexedDB 中「日志」对象的结构。
 *
 * 这里只声明我们在 `dumpBiliLogByCursor` 中需要访问的 `key` 字段，
 * 其余字段使用索引签名保存，以免遗漏业务字段。
 */
export interface BiliLogRecord {
    /** 与 ImageRecord.key 同格式的 key（ISO + '_'） */
    key: string;

    /** 其它任意属性（业务自定义字段） */
    [prop: string]: any;
}
