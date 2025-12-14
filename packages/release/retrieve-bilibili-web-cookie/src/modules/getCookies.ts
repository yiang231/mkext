import {GM, GM_setClipboard} from '$';
import type {GmCookieListOptions, GmCallbackCookie} from '$';

/**
 * 获取指定 URL 的 Cookie 字符串
 * @param options 配置选项
 * @returns Cookie 字符串或 undefined（出错时）
 */
async function getCookies({url = location.href}: GmCookieListOptions = {}): Promise<string | undefined> {
    try {
        const list = (await GM.cookie.list({url})) as GmCallbackCookie[];

        if (!list || list.length === 0) {
            console.warn(`在 ${url} 未找到任何 cookie`);
            return '';
        }

        return list.map(cookie => `${cookie.name}=${cookie.value}`).join('; ');
    } catch (error) {
        console.error('获取 cookie 失败:', error);
    }
}

export default async function main(): Promise<void> {
    const targetUrl: string = 'https://message.bilibili.com';
    const cookieStr = await getCookies({url: targetUrl});

    if (cookieStr) {
        console.group('完整的Cookie');
        console.log(cookieStr);
        console.groupEnd();

        GM_setClipboard(cookieStr, 'text');
    }
}
