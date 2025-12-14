import md5 from 'md5';
/**
 * 为请求参数进行 APP 签名
 */
export default function appSign(params: Record<string, any>, appkey: string, appsec: string) {
    params.appkey = appkey
    const searchParams = new URLSearchParams(params)
    searchParams.sort()
    return Object.assign(params, {appkey: appkey, sign: md5(searchParams.toString() + appsec),});
    // return md5(searchParams.toString() + appsec)
}

console.log(
    appSign(
        {
            id: 114514,
            str: '1919810',
            test: 'いいよ，こいよ',
        },
        '1d8b6e7d45233436',
        '560c52ccd288fed045859ed18bffd973',
    ),
    //'01479cf20504d865519ac50f33ba3a7d',
)
