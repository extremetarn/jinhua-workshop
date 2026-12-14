// 进化长征 · 创意工坊 · 接口
//
// 把一个请求翻成对服务的调用，再把结果翻成应答。工坊自己的页面与装在酒馆里的插件都从这里来，所以每个应答都带跨域的头。
//
//   GET    /api/contract              这棵树的契约：时代、泳道、效果词表、已有的名字
//
//   GET    /api/branches              列表：q 关键词、kind 类别、sort 排序（new 最近更新／downloads 最多下载／name 名称）、page 页码
//   POST   /api/branches              上传：正文 { pkg, id?, cover? }，请求头 X-Author-Key；id 写着时是给那一件传新版本
//   GET    /api/branches/:id          详情：这一支的简介与分支包；带 ?count=0 是不算下载的读法
//   DELETE /api/branches/:id          撤下自己传的：请求头 X-Author-Key
//   POST   /api/branches/:id/report   举报：正文 { text }
//   GET    /api/branches/:id/cover    封面；末尾再接 /thumb 是列表里用的缩略图
//   POST   /api/branches/:id/cover    换封面：正文 { cover, thumb }（两张图的 data URL），请求头 X-Author-Key
//   DELETE /api/branches/:id/cover    去掉封面：请求头 X-Author-Key
//
// 组件 /api/components 与设计 /api/designs 各是一套，路由与分支全同。列表都可用 designer 筛设计器；
// 组件另有 slot（部位）。详情是 { item, pkg }。
//
//   GET    /api/admin                       管理总览：请求头 X-Admin-Key
//   POST   /api/admin                       管理操作：请求头 X-Admin-Key，正文 { action: hide｜delete｜resolve, id, hidden?, kind? }
//                                        kind 指明是哪一类（branch、component、design），不写是分支
//   GET    /api/admin/items/:kind/:id       管理页读一样东西的内容（隐藏着的也读得到），末尾再接 /cover 看封面
//   GET    /api/admin/branches/:id          同 items/branch/:id，留给旧版的插件
//
// 做不成时一律 { error: 给玩家看的一句话, problems?: 逐条的毛病 }，状态码跟着缘由走。

import { LIMITS } from './branch.js';
import { COVER_LIMITS, LIMITS as DESIGN_LIMITS } from './design.js';
import { KIND_MESSAGE, Refused } from './service.mjs';

const CORS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Author-Key, X-Admin-Key',
    'Access-Control-Max-Age': '86400',
};
// 正文的上限：一样东西至多 20 万字；汉字在 UTF-8 里占三个字节，封面的两张图写成 data URL 还要涨三分之一，都留足余量。
const BODY_MOST = Math.max(LIMITS.payload, DESIGN_LIMITS.payload) * 4 + Math.ceil((COVER_LIMITS.bytes + COVER_LIMITS.thumbBytes) * 4 / 3) + 40000;
// 地址栏里的名字 → 哪一类东西。
const TABLES = { branches: 'branch', components: 'component', designs: 'design', packs: 'pack' };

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

// 一张图的应答：带着内容的类型，不许浏览器自己猜；缓存一天（地址里带着版本号，换了封面不会拿到旧的）。
// 带着同一个 ETag 再来时回 304，不重传图。管理页看的那些不缓存。
function pictured(image, request, cache) {
    const etag = `"${image.stamp}"`;
    const headers = { ...CORS, 'X-Content-Type-Options': 'nosniff', ETag: etag, 'Cache-Control': cache ? 'public, max-age=86400' : 'no-store' };
    if (request.headers.get('If-None-Match') === etag) return new Response(null, { status: 304, headers });
    return new Response(image.bytes, { status: 200, headers: { ...headers, 'Content-Type': image.type } });
}

// 比对密钥：不因为对上了几位就早返回，计时上看不出差在哪里。
function same(left, right) {
    const one = new TextEncoder().encode(left);
    const two = new TextEncoder().encode(right);
    let gap = one.length ^ two.length;
    for (let at = 0; at < Math.max(one.length, two.length); at++) gap |= (one[at] ?? 0) ^ (two[at] ?? 0);
    return gap === 0;
}

async function readJson(request, most = BODY_MOST) {
    if (Number(request.headers.get('Content-Length') ?? 0) > most) throw new Refused(413, '发来的东西太大了。');
    const text = await request.text();
    if (text.length > most) throw new Refused(413, '发来的东西太大了。');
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
        // 管理接口里指明是哪一类：不写是分支。
        const kindOf = value => {
            const kind = String(value ?? '').trim() || 'branch';
            if (!Object.values(TABLES).includes(kind)) throw new Refused(400, KIND_MESSAGE);
            return kind;
        };
        if (parts[1] === 'admin' && count === 2) {
            admin();
            if (method === 'GET') return reply(await service.admin.overview());
            if (method === 'POST') {
                const body = await readJson(request);
                const id = String(body.id ?? '').trim();
                if (body.action === 'hide') return reply(await service.admin.hide(id, body.hidden === true, kindOf(body.kind)));
                if (body.action === 'delete') return reply(await service.admin.remove(id, kindOf(body.kind)));
                if (body.action === 'resolve') return reply(await service.admin.resolve(Number(body.id)));
                throw new Refused(400, '没有这个管理操作：只认 hide（隐藏或放开）、delete（删除）、resolve（处理完一条举报）。');
            }
            throw new Refused(405, '这个接口只收 GET 与 POST。', [], { Allow: 'GET, POST' });
        }
        // 读一样东西的内容，隐藏着的也读得到：管理页审读用，不算下载。
        if (parts[1] === 'admin' && parts[2] === 'items' && count >= 5) {
            admin();
            if (method !== 'GET') throw new Refused(405, '这个接口只收 GET。', [], { Allow: 'GET' });
            const kind = kindOf(parts[3]);
            if (count === 5) return reply(await service.admin.detail(parts[4], kind));
            if (parts[5] === 'cover' && count === 6) return pictured(await service.admin.cover(kind, parts[4]), request, false);
            if (parts[5] === 'cover' && parts[6] === 'thumb' && count === 7) return pictured(await service.admin.cover(kind, parts[4], true), request, false);
        }
        // 同上，只读分支：旧版的插件从这里读。
        if (parts[1] === 'admin' && parts[2] === 'branches' && count === 4) {
            admin();
            if (method !== 'GET') throw new Refused(405, '这个接口只收 GET。', [], { Allow: 'GET' });
            return reply(await service.admin.detail(parts[3]));
        }

        const kind = Object.hasOwn(TABLES, parts[1]) && TABLES[parts[1]];
        if (kind) {
            const id = parts[2];
            if (count === 2) {
                if (method === 'GET') {
                    return reply(await service.list(kind, {
                        q: query('q'), sort: query('sort') || 'new', page: query('page') || '1',
                        kind: query('kind'), designer: query('designer'), slot: query('slot'), category: query('category'),
                    }));
                }
                if (method === 'POST') {
                    const body = await readJson(request, kind === 'pack' ? 1900000 : BODY_MOST);
                    const target = typeof body.id === 'string' ? body.id.trim() : '';
                    return reply(await service.upload(kind, { pkg: body.pkg, id: target, key: author(), ip, cover: body.cover ?? null }), target ? 200 : 201);
                }
                throw new Refused(405, '这个接口只收 GET 与 POST。', [], { Allow: 'GET, POST' });
            }
            if (count === 3) {
                if (!['GET', 'DELETE'].includes(method)) throw new Refused(405, '这个接口只收 GET 与 DELETE。', [], { Allow: 'GET, DELETE' });
                // 读的时候不算下载（?count=0）：编辑器对着编号看这一支现在带着什么封面时用。
                return method === 'GET' ? reply(await service.detail(kind, id, query('count') !== '0')) : reply(await service.remove(kind, id, author()));
            }
            if (count === 4 && parts[3] === 'report' && method === 'POST') {
                return reply(await service.report(kind, id, (await readJson(request)).text, ip));
            }
            if (count === 4 && parts[3] === 'cover') {
                if (method === 'GET') return pictured(await service.cover(kind, id), request, true);
                if (method === 'POST') return reply(await service.coverSet(kind, { id, key: author(), cover: await readJson(request), ip }));
                if (method === 'DELETE') return reply(await service.coverDrop(kind, { id, key: author() }));
                throw new Refused(405, '这个接口只收 GET、POST 与 DELETE。', [], { Allow: 'GET, POST, DELETE' });
            }
            if (count === 5 && parts[3] === 'cover' && parts[4] === 'thumb' && method === 'GET') {
                return pictured(await service.cover(kind, id, true), request, true);
            }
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
