/* =====================  Debounce.ts  ===================== */
import { delay, DelayCallOptions } from './Delay.ts';

/**
 * 防抖：在连续调用结束后的 `waitMs` 毫秒后才真正执行 `fn`。
 * 每一次调用都会取消上一次正在等待的执行（如果已经创建了 AbortController）。
 *
 * @param fn      需要防抖的函数（可以是同步或返回 Promise 的函数）
 * @param waitMs  防抖的等待时间（毫秒）
 * @returns       包装后的函数，返回值与 `fn` 相同（已 `await`）
 */
export function debounce<
    F extends (...args: any[]) => any,
    This = undefined
>(fn: F, waitMs: number) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let lastController: AbortController | undefined; // ★ 保存 AbortController

    return (...args: Parameters<F>) => {
        // ① 取消上一次的 timer / abort
        if (timer) {
            clearTimeout(timer);
            timer = undefined;
        }
        if (lastController) {
            lastController.abort(); // 这里调用的是 AbortController 的 abort()
        }

        // ② 创建新的 AbortController，绑定到本次调用
        const controller = new AbortController();
        lastController = controller;

        // ③ 返回一个 Promise，等 timer 触发后再去调用 delay
        return new Promise<Awaited<ReturnType<F>>>((resolve, reject) => {
            timer = setTimeout(async () => {
                try {
                    // 必须把 signal 通过 options 传给 delay
                    const result = await delay(
                        fn,
                        0, // 已经在 timer 里等完了，这里不需要再等
                        ...args,
                        { signal: controller.signal } as DelayCallOptions<This>
                    );
                    resolve(result);
                } catch (e) {
                    reject(e);
                }
            }, waitMs);
        });
    };
}
