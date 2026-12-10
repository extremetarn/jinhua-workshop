// 服务端测试共用的：现搭一个工坊、几支合格的分支、作者密钥。server.test.mjs 与 works.test.mjs 都从这里取。

import { createD1 } from './d1.mjs';
import contract from '../../functions/_lib/contract.js';
import { Refused, createService } from '../../functions/_lib/service.mjs';
import { handle } from '../../functions/_lib/http.mjs';

export const KEY = 'a'.repeat(48);
export const OTHER_KEY = 'b'.repeat(48);
export const ADMIN = 'manage-it-1';
export const HOUR = 60 * 60 * 1000;
export const DAY = 24 * HOUR;
export const sha256 = async text => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map(byte => byte.toString(16).padStart(2, '0')).join('');

// 一支合格的科技分支。extra 改名字之类，免得几支之间重名。
export const branch = (name, extra = {}) => ({
    format: 'jinhua-branch', schema: 1,
    meta: { name, summary: '一句话简介。', author: '某作者', ...extra.meta },
    nodes: [{ id: 'kiln', name: '试用窑', type: 'tech', era: 'settled', lane: 'TECH', cost: 300, requires: [], effects: { 生产力: '小' }, summary: '烧得更匀。', ...extra.node }],
});
// 三类各一个节点，带别名、自定义的档案正文、解锁出来的东西与自带条目：搜得到的东西才齐全。
export const mixed = {
    format: 'jinhua-branch', schema: 1,
    meta: { name: '河阳杂支', summary: '一局里长出来的几样。', author: '河阳', description: '第一段说明。', contract: contract.build },
    lore: [{ keys: ['河阳驿路'], text: '驿路穿城而过。' }],
    nodes: [
        { id: 'relay', name: '八百里驿', type: 'tech', era: 'settled', lane: 'TECH', cost: 600, requires: [], effects: { 生产力: '小' }, summary: '隔八十里一驿。',
            unlock: [{ name: '驿券', aliases: ['递信券'], text: '盖了印的递信凭证。' }] },
        { id: 'ear', name: '冬绒耳', type: 'part', era: 'settled', lane: 'SPECIES', cost: 30, requires: [['bio_ear_3']], effects: { 感知: '小' }, summary: '耳廓里长出一层绒。', aliases: ['绒耳'] },
        { id: 'council', name: '火塘议事', type: 'thought', subtype: '制度', era: 'settled', lane: 'CIVIC', cost: 525, requires: [], effects: { 稳定: '小' }, summary: '大事在火塘边议定。', entry: '两族为水源争执之后，定下这条规矩。' },
    ],
};

// 现搭一个工坊：内存里的数据库、由测试拨的钟、固定种子的随机数。blobs 是图片从库里读出来时的写法（见 d1.mjs）。
export async function workshop({ admin = ADMIN, blobs = 'uint8' } = {}) {
    const db = await createD1(new URL('../../schema.sql', import.meta.url), { blobs });
    let clock = 1_800_000_000_000;
    const service = createService({ db, contract, now: () => clock, random: () => 1, salt: admin });
    const call = (method, path, { body, headers = {}, ip = '203.0.113.7' } = {}) => handle(new Request('https://shop.example' + path, {
        method,
        headers: { 'CF-Connecting-IP': ip, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...headers },
        body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
    }), { DB: db, ADMIN_KEY: admin }, service);
    // 回来的是状态码与正文；要看应答头用 head。
    const json = async (...args) => {
        const response = await call(...args);
        return { status: response.status, body: response.status === 204 ? null : await response.json() };
    };
    const head = async (...args) => (await call(...args)).headers;
    const upload = async (pkg, { key = KEY, id, ip } = {}) =>
        json('POST', '/api/branches', { body: { pkg, ...(id ? { id } : {}) }, headers: { 'X-Author-Key': key }, ip });
    return { db, service, call, json, head, upload, tick: ms => { clock += ms; } };
}

export const refuses = (status, message) => error => error instanceof Refused && error.status === status && error.message === message;
