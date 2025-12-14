import {GM_cookie} from "$";

export default function getBiliCookie(name: string) {
    const url = 'https://message.bilibili.com';
    const id = `bili_cookie_${name}`;
    GM_cookie.list({url: url, name},
        function (cookies, error) {
            if (!error) {
                let data = cookies[0].value ?? '';
                // replace(/^["']|["']$/g, '')
                localStorage.setItem(id, data);
                console.log(`已经成功获取${id}`);
            } else {
                console.warn(`脚本@include标签需要添加${url}`)
                console.error(error);
            }
        });
    return localStorage.getItem(id);
}