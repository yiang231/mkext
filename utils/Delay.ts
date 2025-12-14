export interface DelayOptions {
    /** 仅用于 “sleep” 时的取消令牌 */
    signal?: AbortSignal;
}

export interface DelayCallOptions<This = undefined> {
    /** 绑定的 this（如果 fn 需要） */
    thisArg?: This;
    /** 取消令牌 */
    signal?: AbortSignal;
}

/** 统一的取消错误，兼容浏览器与 Node */
export class AbortError extends Error {
    public readonly name = 'AbortError';
    public readonly signal?: AbortSignal;

    constructor(message = 'The operation was aborted', signal?: AbortSignal) {
        super(message);
        this.signal = signal;
    }
}

/* --- 内部工具 ------------------------------------------------- */
type AnyFn = (...args: any[]) => any;

function waitOnly(ms: number, signal?: AbortSignal): Promise<void> {
    return new Promise<void>((resolve, reject) => {
        if (!Number.isFinite(ms) || ms < 0) {
            reject(new RangeError(`delay: ms must be a non‑negative finite number, got ${ms}`));
            return;
        }
        const timer = globalThis.setTimeout(() => resolve(), ms);
        if (signal) {
            if (signal.aborted) {
                clearTimeout(timer);
                reject(new AbortError(undefined, signal));
                return;
            }
            const onAbort = () => {
                clearTimeout(timer);
                reject(new AbortError(undefined, signal));
                signal.removeEventListener('abort', onAbort);
            };
            signal.addEventListener('abort', onAbort);
        }
    });
}

async function callWithDelay<
    F extends AnyFn,
    This = undefined
>(
    fn: F,
    ms: number,
    args: Parameters<F>,
    opts: DelayCallOptions<This> = {}
): Promise<Awaited<ReturnType<F>>> {
    const {thisArg, signal} = opts;
    await waitOnly(ms, signal);
    const result = thisArg !== undefined
        ? (fn as any).apply(thisArg, args)
        : fn(...args);
    return await Promise.resolve(result) as Promise<Awaited<ReturnType<F>>>;
}

/* --- overload ------------------------------------------------- */
export function delay(ms: number, options?: DelayOptions): Promise<void>;

export function delay<
    F extends AnyFn,
    This = undefined
>(fn: F, ms: number, ...args: Parameters<F>): Promise<Awaited<ReturnType<F>>>;

export function delay<
    F extends AnyFn,
    This = undefined
>(
    fn: F,
    ms: number,
    ...args: [...Parameters<F>, DelayCallOptions<This>]
): Promise<Awaited<ReturnType<F>>>;

/* --- 实际实现 ------------------------------------------------ */
export function delay<
    F extends AnyFn,
    This = undefined
>(
    fnOrMs: number | F,
    msOrOpts?: number | DelayOptions,
    ...rest: any[]
): Promise<any> {
    // 只等待（sleep）
    if (typeof fnOrMs === 'number') {
        const ms = fnOrMs;
        const opts = (msOrOpts ?? {}) as DelayOptions;
        return waitOnly(ms, opts.signal);
    }

    // delay‑call
    const fn = fnOrMs as F;
    const ms = typeof msOrOpts === 'number' ? msOrOpts : 0;

    // 把可能出现的 options（最后一个元素）剥离
    let args = rest as Parameters<F>;
    let options: DelayCallOptions<This> = {};

    if (args.length && isDelayCallOption(args[args.length - 1])) {
        options = args.pop() as DelayCallOptions<This>;
    }

    return callWithDelay(fn, ms, args, options);
}

/* 类型守卫 --------------------------------------------------- */
function isDelayCallOption(obj: unknown): obj is DelayCallOptions {
    return (
        typeof obj === 'object' &&
        obj !== null &&
        ('signal' in (obj as any) || 'thisArg' in (obj as any))
    );
}

// 绑定 this
// class Counter {
//     private n = 0;
//     inc(step = 1) { this.n += step; return this.n; }
// }
// const c = new Counter();
//
// const value = await delay(c.inc, 100, { thisArg: c, signal: undefined }, 2);
// console.log(value); // 2

// 可取消的等待
// const controller = new AbortController();
//
// setTimeout(() => controller.abort(), 800); // 0.8 秒后取消
//
// try {
//     await delay(2000, { signal: controller.signal });
// } catch (e) {
//     // e 为 AbortError
//     console.warn(e.name, e.message);
// }

// 可取消的调用
// const ac = new AbortController();
//
// setTimeout(() => ac.abort(), 300); // 0.3 秒后取消
//
// try {
//     // 1 秒后调用 fetchJson，如果在 0.3 秒前被 abort，立即抛 AbortError
//     const data = await delay(fetchJson, 1000, '/api/big', { signal: ac.signal });
//     console.log(data);
// } catch (e) {
//     console.error('请求被取消', e);
// }

