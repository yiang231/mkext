/* =====================  Throttle.ts  ===================== */
import { delay, DelayCallOptions } from './Delay.ts';

/**
 * 节流：在 `intervalMs` 时间窗口内最多只会调用一次 `fn`。
 * 第一次调用会立即执行，后续调用如果在窗口内则返回上一次的 Promise（保持返回值类型一致）。
 *
 * @param fn        需要节流的函数
 * @param intervalMs 节流间隔，单位毫秒
 * @returns         包装后的函数
 */
export function throttle<
    F extends (...args: any[]) => any,
    This = undefined
>(fn: F, intervalMs: number) {
    let lastExec = 0;                         // 上一次真正执行的时间戳
    let pending: Promise<Awaited<ReturnType<F>>> | null = null;
    let lastController: AbortController | undefined;

    return (...args: Parameters<F>) => {
        const now = Date.now();

        // 首次或窗口已结束 → 真正执行
        if (now - lastExec >= intervalMs) {
            // 取消上一次尚在等待的执行（如果有）
            if (lastController) {
                lastController.abort();
            }
            lastExec = now;
            const controller = new AbortController();
            lastController = controller;

            pending = delay(
                fn,
                0,
                ...args,
                { signal: controller.signal } as DelayCallOptions<This>
            );
            return pending;
        }

        // 仍在窗口内 → 返回上一次的 Promise（保持同一返回类型）
        if (!pending) {
            // 理论上不可能，因为第一次必定会进入上面的分支
            // 但为防止类型系统报错，仍返回一个立即 resolved 的 Promise
            pending = Promise.resolve(undefined as any);
        }
        return pending;
    };
}
