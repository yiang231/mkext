import wbi from '../../../../../utils/bili/Wbi.ts';
import {
    GM_cookie,
    GM_getValue,
    GM_listValues,
    GM_notification,
    GM_registerMenuCommand,
    GM_setValue,
    GM_unregisterMenuCommand,
    GM_xmlhttpRequest,
    type GmRegisterMenuCommandType,
    monkeyWindow
} from '$';
// 每日总点赞数 1000 * 5 个
let autoClickTime = '500',
    manualClickTime = 250,
    manualClickTimeTotal = 0,
    baseUrl = 'https://api.live.bilibili.com/xlive/app-ucenter/v1/like_info_v3/like/likeReportV3',
    cnt = 1;
type Record = {
    uid: number;
    click_time: number;
    room_id: number;
    anchor_id: number;
    web_location: 444.8;
    csrf: string;
    wts?: string;
    w_rid?: string;
};
// Parameters<T> 是 TypeScript 内置的类型工具，它会把一个函数类型 T 的参数列表提取成一个 tuple 类型。
// 此时 GmMenuConfig 等价于 GmRegisterMenuCommandType[]
type GmMenuConfig = Parameters<GmRegisterMenuCommandType>;
const menuConfigs: GmMenuConfig[] = [
    ['自动点赞500', auto, {id: 'autoMenu'}],
    ['取消自动点赞', recover, {id: 'recoverMenu'}],
    ['手动点赞250', manual, {id: 'manualMenu', autoClose: false}],
];
let mkWindow = monkeyWindow.unsafeWindow;

function isToday(timestamp: number) {
    return new Date(timestamp).toDateString() === new Date().toDateString();
}

function registerMenu() {
    let {roomID} = mkWindow.__STORE__.baseInfoRoom;
    const savedRoom = GM_listValues().find(room => Number(room) === roomID);
    let lastRecord = savedRoom ? GM_getValue(savedRoom) : 0;
    if (!isToday(lastRecord)) {
        menuConfigs.forEach(cfg => GM_registerMenuCommand(...cfg));
        console.log('菜单已加载');
    }
}

// 可用 Proxy 和 MutationObserver 平替，较进阶，目前的也够用
export default async function waitForGlobal() {
    let old = Date.now();
    const has = await new Promise(resolve => {
        // 立即检查
        const initialValue = mkWindow.__STORE__?.baseInfoRoom?.roomID;
        if (initialValue !== undefined) {
            return resolve(initialValue);
        }

        // 轮询检查
        const timer = setInterval(() => {
            const value = mkWindow.__STORE__?.baseInfoRoom?.roomID;
            if (value !== undefined) {
                clearInterval(timer);
                resolve(value);
            }
        }, 100);
    });
    if (has) {
        registerMenu();
        let speed = Date.now() - old;
        console.log(`直播间点赞菜单初始化完成：用时${speed / 1000}秒`);
    }
}

const originalFetch = mkWindow.fetch;

function recover() {
    mkWindow.fetch = originalFetch;
}

async function processRequest(url: string) {
    try {
        // 解析URL
        const urlObj = new URL(url);
        const params = Object.fromEntries(urlObj.searchParams);

        // 删除原有的 wts 和 w_rid
        delete params.wts;
        delete params.w_rid;

        // 修改点赞次数
        if (params.click_time) {
            params.click_time = autoClickTime;
        }

        // 返回新的URL
        const signedQuery = await wbi(params);
        return `${urlObj.origin}${urlObj.pathname}?${signedQuery}`;
    } catch (error) {
        console.error('[B站点赞脚本] URL处理失败:', error);
        return url;
    }
}

function unregisterUselessMenu(id: string | number) {
    GM_unregisterMenuCommand(id);
    GM_unregisterMenuCommand('autoMenu');
}

function utilStopLike(roomId: any) {
    GM_setValue(roomId, Date.now());
    GM_notification({text: '点赞已达上限，自动停止', timeout: 2e3});
}

function auto() {
    mkWindow.fetch = async function (...args) {
        const [resource, init] = args;
        if (typeof resource === 'string' && resource.includes(baseUrl)) {
            try {
                args[0] = await processRequest(resource);
                // console.log('[B站点赞脚本] 处理后的Fetch请求:', {
                //     原始URL: resource,
                //     处理后URL: args[0]
                // });
                const urlObj = new URL(resource);
                const params = Object.fromEntries(urlObj.searchParams);

                let tips = `已自动点赞${cnt * Number(autoClickTime)}`;
                console.log(tips);
                GM_notification({text: tips, timeout: 2e3});

                cnt += 1;
                if (cnt >= 3) {
                    recover();
                    utilStopLike(params.room_id);
                    GM_unregisterMenuCommand('recoverMenu');
                }
            } catch (error) {
                console.error('[B站点赞脚本] Fetch请求处理失败:', error);
            }
        }
        return originalFetch.apply(this, args);
    };
    unregisterUselessMenu('manualMenu');
}

async function manual() {
    console.group('直播间手动点赞');
    let clickTime: number = manualClickTime,
        userUid: number = 0,
        roomId: number = 0,
        anchorId: number = 0,
        anchorName: string = '';
    try {
        /**
         * 数据来自浏览器全局对象，对于被推广的直播间不适用
         */
        const {isLogin, uname, uid} = mkWindow.__LIVE_USER_LOGIN_STATUS__,
            {roomID} = mkWindow.__STORE__.baseInfoRoom,
            {username, uid: anchor_id} = mkWindow.__STORE__.baseInfoAnchor;

        userUid = uid;
        roomId = roomID;
        anchorId = anchor_id;
        anchorName = username;

        console.log(`用户: ${uname} uid: ${uid} ${isLogin ? '已' : '未'}登陆`);
        console.log(`主播：${username}，直播房间号: ${roomID}`);
    } catch (e) {
        GM_notification({text: '直播间点赞失败，请登录账号重试', timeout: 2e3});
        return;
    }

    const crsf: string = await new Promise((resolve, reject) => {
        GM_cookie.list({name: 'bili_jct'}, (cookies, error) => {
            if (!error) {
                resolve(cookies[0].value);
            } else {
                reject(error);
            }
        });
    });
    const params: Record = {
        uid: userUid,
        click_time: clickTime,
        room_id: roomId,
        anchor_id: anchorId,
        web_location: 444.8,
        csrf: crsf,
    };
    const uri = await wbi(params);

    const resp = await new Promise((resolve, reject) => {
        GM_xmlhttpRequest({
            url: `${baseUrl}?${uri}`,
            method: 'POST',
            onloadend: resp => {
                let tips = `已为 ${anchorName} 直播间点赞 ${clickTime} 次`;
                console.log(tips);
                GM_notification({text: tips, timeout: 2e3});
                manualClickTimeTotal += clickTime;
                resolve(resp.response);
            },
            onerror: reject,
            ontimeout: reject,
            onabort: reject,
        });
    });

    if (manualClickTimeTotal > 999) {
        utilStopLike(roomId);
        GM_unregisterMenuCommand('manualMenu');
    }
    console.log(resp);

    console.groupEnd();
    unregisterUselessMenu('recoverMenu');
}
