// 进化长征 · 创意工坊 · 接口
//
// 把一个请求翻成对服务的调用，再把结果翻成应答。工坊自己的页面与装在酒馆里的插件都从这里来，所以每个应答都带跨域的头。
//
//   GET    /api/contract              这棵树的契约：时代、泳道、效果词表、已有的名字
//   GET    /api/branches              列表：q 关键词、kind 类别、sort 排序（new 最近更新／downloads 最多下载／name 名称）、page 页码
//   POST   /api/branches              上传：正文 { pkg, id? }，请求头 X-Author-Key；id 写着时是给那一支传新版本
//   GET    /api/branches/:id          详情：这一支的简介与分支包
//   DELETE /api/branches/:id          撤下自己传的：请求头 X-Author-Key
//   POST   /api/branches/:id/report   举报：正文 { text }
//   GET    /api/admin                 管理总览：请求头 X-Admin-Key
//   POST   /api/admin                 管理操作：请求头 X-Admin-Key，正文 { action: hide｜delete｜resolve, id, hidden? }
//   GET    /api/admin/branches/:id    管理页读一支分支的内容（隐藏着的也读得到）：请求头 X-Admin-Key
//
// 做不成时一律 { error: 给玩家看的一句话, problems?: 逐条的毛病 }，状态码跟着缘由走。

import { LIMITS } from './branch.js';
import { Refused } from './service.mjs';

const CORS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Author-Key, X-Admin-Key',
    'Access-Control-Max-Age': '86400',
};
// 正文的上限：一支分支至多 12 万字，给 JSON 的外层与汉字在 UTF-8 里的三个字节留足余量。
const BODY_MOST = LIMITS.payload * 4 + 40000;

export function reply(body, status = 200, headers = {}) {
    const text = status === 204 ? null : JSON.stringify(body);
    return new Response(text, {
        status,
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
            ...CORS,
            ...headers,
        },
    });
}

// 比对密钥：不因为对上了几位就早返回，计时上看不出差在哪里。
function same(left, right) {
    const one = new TextEncoder().encode(left);
    const two = new TextEncoder().encode(right);
    let gap = one.length ^ two.length;
    for (let at = 0; at < Math.max(one.length, two.length); at++) gap |= (one[at] ?? 0) ^ (two[at] ?? 0);
    return gap === 0;
}

async function readJson(request) {
    if (Number(request.headers.get('Content-Length') ?? 0) > BODY_MOST) throw new Refused(413, '发来的东西太大了。');
    const text = await request.text();
    if (text.length > BODY_MOST) throw new Refused(413, '发来的东西太大了。');
    let body;
    try {
        body = JSON.parse(text);
    } catch (error) {
        throw new Refused(400, '请求的正文不是一份写得完整的 JSON。');
    }
    if (body === null || typeof body !== 'object' || Array.isArray(body)) throw new Refused(400, '请求的正文要是一个对象。');
    return body;
}

export async function handle(request, env, service) {
    const url = new URL(request.url);
    const method = request.method.toUpperCase();
    if (method === 'OPTIONS') return reply('', 204);
    const parts = url.pathname.split('/').filter(Boolean);
    const count = parts.length;
    // 来访地址：Cloudflare 放在请求头里的那一个，本地开发时没有。
    const ip = request.headers.get('CF-Connecting-IP') ?? 'local';
    const author = () => request.headers.get('X-Author-Key') ?? '';
    const query = name => url.searchParams.get(name) ?? '';
    try {
        if (parts[0] !== 'api') throw new Refused(404, '没有这个接口。');
        if (parts[1] === 'contract' && count === 2) {
            if (method !== 'GET') throw new Refused(405, '这个接口只收 GET。', [], { Allow: 'GET' });
            return reply(service.contract(), 200, { 'Cache-Control': 'public, max-age=300' });
        }
        // 管理：每一样都要对上管理密钥。比对不因为对上了几位就早返回，计时上看不出差在哪里。
        const admin = () => {
            if (!env.ADMIN_KEY) throw new Refused(403, '这个工坊没有设管理密钥，管理页用不了。');
            const given = String(request.headers.get('X-Admin-Key') ?? '');
            if (!same(given, String(env.ADMIN_KEY))) throw new Refused(403, '管理密钥不对。');
            return given;
        };
        if (parts[1] === 'admin' && count === 2) {
            admin();
            if (method === 'GET') return reply(await service.admin.overview());
            if (method === 'POST') {
                const body = await readJson(request);
                const id = String(body.id ?? '').trim();
                if (body.action === 'hide') return reply(await service.admin.hide(id, body.hidden === true));
                if (body.action === 'delete') return reply(await service.admin.remove(id));
                if (body.action === 'resolve') return reply(await service.admin.resolve(Number(body.id)));
                throw new Refused(400, '没有这个管理操作：只认 hide（隐藏或放开）、delete（删除）、resolve（处理完一条举报）。');
            }
            throw new Refused(405, '这个接口只收 GET 与 POST。', [], { Allow: 'GET, POST' });
        }
        // 读一支分支的内容，隐藏着的也读得到：管理页审读用，不算下载。
        if (parts[1] === 'admin' && parts[2] === 'branches' && count === 4) {
            admin();
            if (method !== 'GET') throw new Refused(405, '这个接口只收 GET。', [], { Allow: 'GET' });
            return reply(await service.admin.detail(parts[3]));
        }
        if (parts[1] === 'branches' && count === 2) {
            if (method === 'GET') return reply(await service.list({ q: query('q'), kind: query('kind'), sort: query('sort') || 'new', page: query('page') || '1' }));
            if (method === 'POST') {
                const body = await readJson(request);
                const id = typeof body.id === 'string' ? body.id.trim() : '';
                return reply(await service.upload({ pkg: body.pkg, id, key: author(), ip }), id ? 200 : 201);
            }
            throw new Refused(405, '这个接口只收 GET 与 POST。', [], { Allow: 'GET, POST' });
        }
        if (parts[1] === 'branches' && count === 3) {
            if (!['GET', 'DELETE'].includes(method)) throw new Refused(405, '这个接口只收 GET 与 DELETE。', [], { Allow: 'GET, DELETE' });
            const id = parts[2];
            return method === 'GET' ? reply(await service.detail(id)) : reply(await service.remove(id, author()));
        }
        if (parts[1] === 'branches' && count === 4 && parts[3] === 'report' && method === 'POST') {
            return reply(await service.report(parts[2], (await readJson(request)).text, ip));
        }
        throw new Refused(404, '没有这个接口。');
    } catch (error) {
        if (error instanceof Refused) {
            return reply({ error: error.message, ...(error.problems.length ? { problems: error.problems } : {}) }, error.status, error.headers);
        }
        console.error('工坊出错', error);
        return reply({ error: '工坊出了点毛病，过一会儿再试。' }, 500);
    }
}
