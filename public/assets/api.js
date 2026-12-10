// 与工坊接口往来：做不成都翻成给使用者看的一句话，逐条的毛病跟着 error.problems 走。

export class Refused extends Error {
    constructor(message, problems = [], status = 0) {
        super(message);
        this.name = 'Refused';
        this.problems = problems;
        this.status = status;
    }
}

// path 是 /api/… 开头的路径；key 是作者密钥，adminKey 是管理密钥，都走请求头。
export async function api(path, { method = 'GET', body, key, adminKey, timeout = 15000 } = {}) {
    const control = new AbortController();
    const timer = setTimeout(() => control.abort(), timeout);
    let response;
    try {
        response = await fetch(path, {
            method,
            signal: control.signal,
            headers: {
                Accept: 'application/json',
                ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
                ...(key ? { 'X-Author-Key': key } : {}),
                ...(adminKey ? { 'X-Admin-Key': adminKey } : {}),
            },
            body: body === undefined ? undefined : JSON.stringify(body),
        });
    } catch (error) {
        throw new Refused(error?.name === 'AbortError'
            ? '工坊没有应答：站点可能暂时不在，过一会儿再试。'
            : '连不上工坊：检查一下网络，或者站点是不是暂时不在。');
    } finally {
        clearTimeout(timer);
    }
    let data;
    try {
        data = await response.json();
    } catch (error) {
        throw new Refused(`工坊的应答读不懂（HTTP ${response.status}）。`, [], response.status);
    }
    if (!response.ok) throw new Refused(data?.error ?? `工坊出错（HTTP ${response.status}）。`, Array.isArray(data?.problems) ? data.problems.map(String) : [], response.status);
    return data;
}

// 把一份包存成文件。ext 是分支、组件、设计的哪一种：文件名的结尾。
export function saveFile(name, pkg, ext = 'branch') {
    const url = URL.createObjectURL(new Blob([JSON.stringify(pkg, null, 2) + '\n'], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').trim() + '.' + ext + '.json';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
