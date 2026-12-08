// 工坊服务端的单元测试：node --test tests/*.test.mjs
//
// 规矩（functions/_lib/service.mjs）与接口（functions/_lib/http.mjs）都在这里测：
// 数据库换成 node:sqlite 上搭的 D1 接口，时间与随机数由测试给定，请求用真的 Request。
// 分支的校验用的是与插件同一份源码（见头一项），这里只测工坊自己的规矩。

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

import { createD1 } from './support/d1.mjs';
import { contractModule } from '../tools/contract-module.mjs';
import contract from '../functions/_lib/contract.js';
import { checkBranch } from '../functions/_lib/branch.js';
import { MAX_BRANCHES, PAGE_SIZE, Refused, createService, packageOf } from '../functions/_lib/service.mjs';
import { handle } from '../functions/_lib/http.mjs';

const KEY = 'a'.repeat(48);
const OTHER_KEY = 'b'.repeat(48);
const ADMIN = 'manage-it-1';
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const sha256 = async text => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map(byte => byte.toString(16).padStart(2, '0')).join('');

// 一支合格的科技分支。extra 改名字之类，免得几支之间重名。
const branch = (name, extra = {}) => ({
    format: 'jinhua-branch', schema: 1,
    meta: { name, summary: '一句话简介。', author: '某作者', ...extra.meta },
    nodes: [{ id: 'kiln', name: '试用窑', type: 'tech', era: 'settled', lane: 'TECH', cost: 300, requires: [], effects: { 生产力: '小' }, summary: '烧得更匀。', ...extra.node }],
});
// 三类各一个节点，带别名、自定义的档案正文、解锁出来的东西与自带条目：搜得到的东西才齐全。
const mixed = {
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

// 现搭一个工坊：内存里的数据库、由测试拨的钟、固定种子的随机数。
async function workshop({ admin = ADMIN } = {}) {
    const db = await createD1(new URL('../schema.sql', import.meta.url));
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

const refuses = (status, message) => error => error instanceof Refused && error.status === status && error.message === message;

test('与插件是同一份：分支的校验与契约逐字相同', t => {
    const read = path => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    const copies = ['../functions/_lib/branch.js', '../public/lib/branch.js'];
    const deals = ['../functions/_lib/contract.js', '../public/lib/contract.js'];
    const plugin = new URL('../../06-插件源码/', import.meta.url);
    if (existsSync(plugin)) {
        const source = readFileSync(new URL('branch.mjs', plugin), 'utf8').replace(/\r\n/g, '\n');
        for (const mine of copies) assert.equal(read(mine), source, mine + ' 与插件里的 branch.mjs 不一样了：跑 npm run sync');
        const made = contractModule(readFileSync(new URL('data/contract.json', plugin), 'utf8').replace(/\r\n/g, '\n'));
        for (const mine of deals) assert.equal(read(mine), made, mine + ' 与插件里的契约不一样了：跑 npm run sync');
    } else {
        // 单独拷下来自己搭的工坊旁边没有插件的源码：生成件已经带着，只钉住服务端与网页那两份彼此相同。
        t.diagnostic('旁边没有 06-插件源码：只核对工坊自己的两份彼此相同。');
        assert.equal(read(copies[0]), read(copies[1]));
        assert.equal(read(deals[0]), read(deals[1]));
    }
    assert.equal(contract.format, 'jinhua-contract');
    assert.ok(contract.eras.length > 20 && Object.keys(contract.nodes).length > 900 && contract.reserved.length > 2000);
});

test('存下来的分支：规范化过的那一份，再核对一遍没有毛病、结果不变', () => {
    const first = checkBranch(mixed, contract);
    assert.deepEqual(first.problems, []);
    const stored = packageOf(first);
    assert.deepEqual(stored, {
        format: 'jinhua-branch', schema: 1,
        meta: { name: '河阳杂支', summary: '一局里长出来的几样。', author: '河阳', description: '第一段说明。', contract: contract.build },
        lore: [{ keys: ['河阳驿路'], text: '驿路穿城而过。' }],
        nodes: [
            { id: 'relay', name: '八百里驿', type: 'tech', era: 'settled', lane: 'TECH', cost: 600, requires: [], effects: { 生产力: 5 },
                summary: '隔八十里一驿。', unlock: [{ name: '驿券', aliases: ['递信券'], text: '盖了印的递信凭证。' }] },
            { id: 'ear', name: '冬绒耳', type: 'part', era: 'settled', lane: 'SPECIES', cost: 30, requires: [['bio_ear_3']], effects: { 感知: 1 },
                summary: '耳廓里长出一层绒。', aliases: ['绒耳'] },
            { id: 'council', name: '火塘议事', type: 'thought', subtype: '制度', era: 'settled', lane: 'CIVIC', cost: 525, requires: [], effects: { 稳定: 3 },
                summary: '大事在火塘边议定。', entry: '两族为水源争执之后，定下这条规矩。' },
        ],
    });
    const again = checkBranch(stored, contract);
    assert.deepEqual(again.problems, []);
    assert.equal(again.kind, 'mixed');
    assert.deepEqual(packageOf(again), stored);
    // 交上来的原件里多出来的东西不存：没认的字段一概不进库。
    const base = branch('x');
    const noisy = checkBranch({ ...base, note: '多余的字段', meta: { ...base.meta, extra: 1 }, nodes: [{ ...base.nodes[0], junk: 'x' }] }, contract);
    assert.deepEqual(noisy.problems, []);
    const clean = packageOf(noisy);
    assert.equal(['note', 'junk', 'extra'].some(word => JSON.stringify(clean).includes(word)), false);
});

test('上传：头一回记下编号，往后凭密钥传新版本', async () => {
    const shop = await workshop();
    // 不带密钥、密钥不成样子的不收。
    assert.deepEqual(await shop.upload(branch('试用分支'), { key: '' }),
        { status: 401, body: { error: '要带作者密钥：48 位的字母数字。头一回上传时记下它，往后改这一支、撤下它都要它。' } });
    assert.equal((await shop.upload(branch('试用分支'), { key: 'short' })).status, 401);
    assert.equal((await shop.upload(branch('试用分支'), { key: KEY.toUpperCase() })).status, 401);
    // 不合格的拒收，逐条的毛病带回去。
    const bad = await shop.upload({ ...branch('试用分支'), nodes: [] });
    assert.equal(bad.status, 400);
    assert.equal(bad.body.error, '这支分支有 1 处不合格，传不上来。');
    assert.deepEqual(bad.body.problems, ['分支：至少要有一个节点。']);
    assert.equal((await shop.json('GET', '/api/branches')).body.total, 0);

    const made = await shop.upload(mixed);
    assert.equal(made.status, 201);
    assert.match(made.body.id, /^[a-z0-9]{12}$/);
    assert.equal(made.body.created, true);
    assert.equal(made.body.branch.version, 1);
    assert.deepEqual([made.body.branch.name, made.body.branch.kind, made.body.branch.author, made.body.branch.nodes, made.body.branch.size],
        ['河阳杂支', 'mixed', '河阳', 3, JSON.stringify(packageOf(checkBranch(mixed, contract))).length]);
    // 库里只有密钥的散列，没有密钥本身。
    const row = await shop.db.prepare('SELECT * FROM branches WHERE id = ?').bind(made.body.id).first();
    assert.equal(row.key_hash, await sha256(KEY));
    assert.ok(!Object.keys(row).includes('key') && !JSON.stringify(row).includes(KEY));
    assert.equal([row.hidden, row.downloads, row.created, row.updated].join(), [0, 0, 1_800_000_000_000, 1_800_000_000_000].join());
    assert.equal(row.terms, '河阳杂支\n一局里长出来的几样。\n河阳\n八百里驿\n驿券\n递信券\n冬绒耳\n绒耳\n火塘议事\n河阳驿路');
    assert.deepEqual(JSON.parse(row.pkg), packageOf(checkBranch(mixed, contract)));

    // 同一支传新版本：要对上原作者的密钥；版本号由工坊记。
    const id = made.body.id;
    assert.equal((await shop.upload(branch('换了名字'), { key: OTHER_KEY, id })).status, 403);
    assert.equal((await shop.upload(branch('换了名字'), { id: '000000000000' })).status, 404);
    assert.equal((await shop.upload(branch('换了名字'), { id: '不对的编号' })).status, 400);
    shop.tick(5000);
    const next = await shop.upload(branch('换了名字', { node: { cost: 900 } }), { id });
    assert.equal(next.status, 200);
    assert.deepEqual([next.body.id, next.body.version, next.body.created, next.body.branch.name], [id, 2, false, '换了名字']);
    const stored = await shop.json('GET', '/api/branches/' + id);
    assert.deepEqual([stored.body.pkg.nodes[0].cost, stored.body.pkg.meta.name, stored.body.branch.version, stored.body.branch.created], [900, '换了名字', 2, 1_800_000_000_000]);
    assert.equal((await shop.json('GET', '/api/branches')).body.total, 1);
});

test('列表：类别、排序、分页；搜索连节点名、别名、解锁出来的东西与触发词都搜得着', async () => {
    const shop = await workshop();
    let at = 1;
    const put = (pkg, options) => shop.upload(pkg, { ip: '203.0.113.' + at++, ...options });
    await put(mixed);
    shop.tick(1000);
    await put(branch('第二支'));
    shop.tick(1000);
    await put(branch('第三支 Tech', { meta: { author: 'Alice' } }));
    shop.tick(1000);
    await put({
        ...branch('全是部件'),
        nodes: [{ id: 'fur', name: '夏薄耳', type: 'part', era: 'tribal', lane: 'BLOOD', cost: 40, requires: [], effects: { 感知: '大' }, summary: '夏天耳朵薄一些。' }],
    });

    const all = await shop.json('GET', '/api/branches');
    const headers = await shop.head('GET', '/api/branches');
    assert.equal(all.status, 200);
    assert.equal(headers.get('Content-Type'), 'application/json; charset=utf-8');
    assert.equal(headers.get('Access-Control-Allow-Origin'), '*');
    assert.equal(headers.get('Cache-Control'), 'no-store');
    assert.deepEqual([all.body.total, all.body.page, all.body.pages, all.body.page_size], [4, 1, 1, PAGE_SIZE]);
    // 默认按最近更新排，后传的在前；一项里没有库里的内部字段。
    assert.deepEqual(all.body.items.map(item => item.name), ['全是部件', '第三支 Tech', '第二支', '河阳杂支']);
    assert.deepEqual(Object.keys(all.body.items[0]).sort(), ['author', 'created', 'downloads', 'id', 'kind', 'name', 'nodes', 'size', 'spread', 'summary', 'updated', 'version']);
    assert.equal(all.body.items[3].kind, 'mixed');
    // 长在哪一段：各时代的节点数按树上的先后，各幕的节点数与类型。
    assert.deepEqual(all.body.items[3].spread, { eras: [['settled', 3]], acts: { civilization: [3, ['part', 'tech', 'thought']] } });
    assert.deepEqual(all.body.items[0].spread, { eras: [['tribal', 1]], acts: { prehistory: [1, ['part']] } });
    assert.deepEqual((await shop.json('GET', '/api/branches?kind=part')).body.items.map(item => item.name), ['全是部件']);
    assert.deepEqual((await shop.json('GET', '/api/branches?kind=mixed')).body.items.map(item => item.name), ['河阳杂支']);
    assert.deepEqual((await shop.json('GET', '/api/branches?kind=tech')).body.items.map(item => item.name), ['第三支 Tech', '第二支']);
    // 下载数一样时退回最近更新。
    assert.deepEqual((await shop.json('GET', '/api/branches?sort=downloads')).body.items.map(item => item.name), ['全是部件', '第三支 Tech', '第二支', '河阳杂支']);
    assert.deepEqual((await shop.json('GET', '/api/branches?sort=name')).body.items.map(item => item.name), ['全是部件', '河阳杂支', '第三支 Tech', '第二支']);

    // 搜索：分支名里的字、简介里的词、作者（英文不分大小写）、节点的名字与别名、东西的名字、触发词。
    const find = async q => (await shop.json('GET', '/api/branches?q=' + encodeURIComponent(q))).body.items.map(item => item.name);
    assert.deepEqual(await find('支'), ['第三支 Tech', '第二支', '河阳杂支']);
    assert.deepEqual(await find('一句话'), ['全是部件', '第三支 Tech', '第二支']);
    assert.deepEqual(await find('alice'), ['第三支 Tech']);
    assert.deepEqual(await find('ALICE'), ['第三支 Tech']);
    assert.deepEqual(await find('驿'), ['河阳杂支']);
    assert.deepEqual(await find('递信券'), ['河阳杂支']);
    assert.deepEqual(await find('河阳驿路'), ['河阳杂支']);
    assert.deepEqual(await find('火塘议事'), ['河阳杂支']);
    assert.deepEqual(await find('夏薄耳'), ['全是部件']);
    assert.deepEqual(await find('没有这个东西'), []);
    // 搜索词里的通配符当字面：一个下划线不该把所有分支都配出来。
    assert.deepEqual(await find('_'), []);
    assert.deepEqual(await find('%'), []);
    assert.deepEqual(await find('\\'), []);
    assert.deepEqual(await find('  '), ['全是部件', '第三支 Tech', '第二支', '河阳杂支']);
    // 类别与搜索一起用。
    assert.deepEqual((await shop.json('GET', '/api/branches?kind=tech&q=' + encodeURIComponent('支'))).body.items.map(item => item.name), ['第三支 Tech', '第二支']);
    // 排序与类别写得不对的说明白。
    assert.equal((await shop.json('GET', '/api/branches?sort=hot')).body.error, '排序只认 new（最近更新）、downloads（最多下载）、name（名称）。');
    assert.equal((await shop.json('GET', '/api/branches?kind=boat')).body.error, '类别只认 tech（科技）、part（进化部件）、thought（思想）、mixed（混合）。');

    // 分页：每页 PAGE_SIZE 支，页码超了退回最后一页，写得不是数字的当第一页。
    for (let extra = 0; extra < PAGE_SIZE; extra++) {
        shop.tick(1000);
        assert.equal((await put(branch('补数' + extra))).status, 201);
    }
    const page1 = (await shop.json('GET', '/api/branches?sort=name')).body;
    assert.deepEqual([page1.total, page1.pages, page1.page, page1.items.length], [4 + PAGE_SIZE, 2, 1, PAGE_SIZE]);
    const page2 = (await shop.json('GET', '/api/branches?sort=name&page=2')).body;
    assert.deepEqual([page2.page, page2.items.length], [2, 4]);
    assert.equal(new Set([...page1.items, ...page2.items].map(item => item.id)).size, 4 + PAGE_SIZE);
    assert.equal((await shop.json('GET', '/api/branches?sort=name&page=99')).body.page, 2);
    assert.equal((await shop.json('GET', '/api/branches?sort=name&page=abc')).body.page, 1);
    assert.equal((await shop.json('GET', '/api/branches?sort=name&page=-3')).body.page, 1);
    // 搜不到东西时页码是 1、页数算 1：界面照常画“没有搜到”。
    assert.deepEqual((await shop.json('GET', '/api/branches?q=没有的东西')).body, { items: [], page: 1, pages: 1, total: 0, page_size: PAGE_SIZE });
});

test('详情：取一次算下载一次；隐藏的与没有的都取不到', async () => {
    const shop = await workshop();
    const made = (await shop.upload(branch('试用分支'))).body;
    const one = await shop.json('GET', '/api/branches/' + made.id);
    assert.equal(one.status, 200);
    assert.deepEqual([one.body.branch.downloads, one.body.branch.version, one.body.branch.id], [1, 1, made.id]);
    assert.equal(one.body.pkg.format, 'jinhua-branch');
    assert.equal(one.body.pkg.nodes[0].name, '试用窑');
    assert.equal((await shop.json('GET', '/api/branches/' + made.id)).body.branch.downloads, 2);
    // 下载多了就排到前面去。
    assert.deepEqual((await shop.json('GET', '/api/branches?sort=downloads')).body.items.map(item => item.id), [made.id]);
    const none = await shop.json('GET', '/api/branches/000000000000');
    assert.deepEqual([none.status, none.body], [404, { error: '工坊里没有这一支分支。' }]);
    assert.equal((await shop.json('GET', '/api/branches/没有这一支')).status, 404);
    assert.equal((await shop.json('GET', '/api/branches/' + made.id + '/nothing')).status, 404);
});

test('限流：一个地址一个钟头至多传 10 次、一天至多 50 次，举报一天至多 20 条；别的地址不受影响', async () => {
    const shop = await workshop();
    for (let at = 0; at < 10; at++) assert.equal((await shop.upload(branch('分支' + at))).status, 201, '第 ' + (at + 1) + ' 次应当传得上');
    const eleventh = await shop.upload(branch('第十一次'));
    assert.deepEqual([eleventh.status, eleventh.body], [429, { error: '传得太勤了，过一会儿再来。' }]);
    // 不合格的与被拒的也算次数：省得拿它来试。
    assert.equal((await shop.upload({ nodes: [] })).status, 429);
    assert.equal((await shop.json('GET', '/api/branches')).body.total, 10);
    // 别的地址照常。
    assert.equal((await shop.upload(branch('别的地址'), { ip: '203.0.113.9' })).status, 201);
    // 过了一个钟头，窗口换了。
    shop.tick(HOUR);
    assert.equal((await shop.upload(branch('下一个钟头'))).status, 201);
    // 一个钟头 10 次地放开，一天里也只收 50 次：今天还剩 39 次，第 51 次要等到明天。
    for (let round = 1; round <= 3; round++) {
        shop.tick(HOUR);
        for (let at = 0; at < 10; at++) assert.equal((await shop.upload(branch(`第${round}轮${at}`))).status, 201);
    }
    shop.tick(HOUR);
    for (let at = 0; at < 9; at++) assert.equal((await shop.upload(branch(`第4轮${at}`))).status, 201);
    assert.equal((await shop.upload(branch('第51次'))).status, 429);
    shop.tick(HOUR);
    assert.equal((await shop.upload(branch('第五个钟头'))).status, 429);
    // 这个地址传上来了 50 支，加上别的地址的那一支。
    assert.equal((await shop.json('GET', '/api/branches')).body.total, 51);
    shop.tick(DAY);
    assert.equal((await shop.upload(branch('第二天'))).status, 201);

    // 库里只有加了料的散列，没有地址本身。
    const buckets = (await shop.db.prepare('SELECT name FROM buckets').all()).results.map(row => row.name);
    assert.ok(buckets.length >= 10, '窗口有十来个');
    assert.ok(buckets.every(name => /^(up|rp):[0-9a-f]{32}:\d+$/.test(name)), buckets[0]);
    assert.ok(!buckets.join(' ').includes('203.0.113'));
    // 同一个地址、换一份料，散列就不同：库里的散列拿去别处对不上。
    const other = await workshop({ admin: 'another-key' });
    await other.upload(branch('别处'));
    assert.notEqual((await other.db.prepare('SELECT name FROM buckets').first()).name.split(':')[1], buckets[0].split(':')[1]);

    // 举报：一天 20 条。
    const id = (await shop.json('GET', '/api/branches')).body.items[0].id;
    const tell = (text, ip) => shop.json('POST', `/api/branches/${id}/report`, { body: { text }, ip });
    for (let at = 0; at < 20; at++) assert.equal((await tell('第 ' + at + ' 条')).status, 200);
    assert.deepEqual(await tell('第二十一条'), { status: 429, body: { error: '举报提得太勤了，过一会儿再来。' } });
    assert.equal((await tell('别的地址', '203.0.113.10')).status, 200);
    assert.equal((await shop.db.prepare('SELECT COUNT(*) AS total FROM reports').first()).total, 21);
});

test('过期的窗口顺手清掉：行数不会一直涨', async () => {
    const db = await createD1(new URL('../schema.sql', import.meta.url));
    let clock = 1_800_000_000_000;
    let roll = 1;
    const service = createService({ db, contract, now: () => clock, random: () => roll });
    const pkg = branch('试用分支');
    for (let at = 0; at < 3; at++) {
        await service.upload({ pkg, key: KEY, ip: '203.0.113.7' });
        clock += 3 * DAY;
    }
    const count = async () => (await db.prepare('SELECT COUNT(*) AS total FROM buckets').first()).total;
    assert.equal(await count(), 6);
    // 换一个地址再传一回：地址换了，新的窗口照记；两天前的全清掉。
    roll = 0;
    await service.upload({ pkg, key: KEY, ip: '203.0.113.8' });
    assert.equal(await count(), 2);
    assert.deepEqual((await db.prepare('SELECT name FROM buckets').all()).results.map(row => row.name.split(':')[0]), ['up', 'up']);
});

test('举报：写得太短太长不收；没有这一支不收；控制字符去掉', async () => {
    const shop = await workshop();
    const id = (await shop.upload(branch('试用分支'))).body.id;
    const tell = (target, text) => shop.json('POST', `/api/branches/${target}/report`, { body: { text } });
    assert.equal((await tell(id, 'x')).body.error, '举报要写 2 到 300 字，说清哪里不合规矩。');
    assert.equal((await tell(id, '长'.repeat(301))).status, 400);
    assert.equal((await tell(id, '   ')).status, 400);
    assert.equal((await tell(id, undefined)).status, 400);
    assert.equal((await tell('000000000000', '没有这一支')).status, 404);
    assert.deepEqual(await tell(id, ' 带着个人信息：\u0007有人名\n电话\u0000是\t123 '), { status: 200, body: { ok: true } });
    // 控制字符去掉（换行留着），首尾的空白去掉。
    assert.equal((await shop.db.prepare('SELECT text FROM reports').first()).text, '带着个人信息：有人名\n电话是123');
    assert.equal((await tell(id, '字'.repeat(300))).status, 200);
});

test('撤下：作者凭密钥撤掉自己传的，连举报一起；密钥不对的不行', async () => {
    const shop = await workshop();
    const id = (await shop.upload(mixed)).body.id;
    await shop.json('POST', `/api/branches/${id}/report`, { body: { text: '写得很不合规矩' } });
    const take = (key, target = id) => shop.json('DELETE', '/api/branches/' + target, { headers: key ? { 'X-Author-Key': key } : {} });
    assert.equal((await take(OTHER_KEY)).status, 403);
    assert.equal((await take('')).status, 401);
    assert.equal((await take(KEY, '000000000000')).status, 404);
    assert.deepEqual(await take(KEY), { status: 200, body: { ok: true } });
    assert.equal((await shop.json('GET', '/api/branches/' + id)).status, 404);
    assert.equal((await shop.json('GET', '/api/branches')).body.total, 0);
    assert.equal((await shop.db.prepare('SELECT COUNT(*) AS total FROM reports').first()).total, 0);
});

test('管理：总览、隐藏与放开、删除、处理举报；隐藏的分支不列也取不到，但作者照样能传新版本', async () => {
    const shop = await workshop();
    // 管理接口要带对管理密钥。
    assert.equal((await shop.json('GET', '/api/admin')).status, 403);
    assert.equal((await shop.json('GET', '/api/admin', { headers: { 'X-Admin-Key': 'guess' } })).status, 403);
    assert.equal((await shop.json('GET', '/api/admin', { headers: { 'X-Admin-Key': ADMIN + 'x' } })).status, 403);
    const manage = body => shop.json('POST', '/api/admin', { body, headers: { 'X-Admin-Key': ADMIN } });
    const look = async () => (await shop.json('GET', '/api/admin', { headers: { 'X-Admin-Key': ADMIN } })).body;

    const hidden = (await shop.upload(mixed)).body.id;
    shop.tick(1000);
    const shown = (await shop.upload(branch('照常列出'))).body.id;
    assert.deepEqual((await shop.json('GET', '/api/admin', { headers: { 'X-Admin-Key': ADMIN } })).body.branches.map(item => [item.id, item.hidden, item.reports]),
        [[shown, false, 0], [hidden, false, 0]]);
    assert.deepEqual((await look()).reports, []);

    assert.deepEqual((await manage({ action: '别的' })).body, { error: '没有这个管理操作：只认 hide（隐藏或放开）、delete（删除）、resolve（处理完一条举报）。' });
    assert.deepEqual(await manage({ action: 'hide', id: '000000000000', hidden: true }), { status: 404, body: { error: '工坊里没有这一支分支。' } });
    assert.deepEqual(await manage({ action: 'hide', id: hidden, hidden: true }), { status: 200, body: { ok: true, hidden: true } });
    // 隐藏之后：列表里没有、搜不到、取不到、举报不了；别的分支照常。
    assert.deepEqual((await shop.json('GET', '/api/branches')).body.items.map(item => item.id), [shown]);
    assert.equal((await shop.json('GET', '/api/branches?q=' + encodeURIComponent('河阳'))).body.total, 0);
    assert.equal((await shop.json('GET', '/api/branches/' + hidden)).status, 404);
    assert.equal((await shop.json('POST', `/api/branches/${hidden}/report`, { body: { text: '还在' } })).status, 404);
    // 作者照样能传新版本，传完还是隐藏的。
    shop.tick(1000);
    assert.equal((await shop.upload(branch('改过了'), { id: hidden })).status, 200);
    assert.equal((await shop.json('GET', '/api/branches/' + hidden)).status, 404);
    assert.equal((await shop.json('POST', `/api/branches/${shown}/report`, { body: { text: '头一条' } })).status, 200);
    shop.tick(1000);
    assert.equal((await shop.json('POST', `/api/branches/${shown}/report`, { body: { text: '第二条' } })).status, 200);

    // 管理页读一支分支的内容：隐藏着的也读得到，不算下载；不带密钥、密钥不对的、没有这一支的都不行。
    const read = (id, key = ADMIN) => shop.json('GET', '/api/admin/branches/' + id, { headers: key ? { 'X-Admin-Key': key } : {} });
    assert.equal((await read(hidden, '')).status, 403);
    assert.equal((await read(hidden, 'guess')).status, 403);
    assert.equal((await read('000000000000')).status, 404);
    const looked = await read(hidden);
    assert.equal(looked.status, 200);
    assert.deepEqual([looked.body.branch.id, looked.body.branch.name, looked.body.branch.hidden, looked.body.branch.version, looked.body.branch.reports],
        [hidden, '改过了', true, 2, undefined]);
    assert.deepEqual(looked.body.pkg, packageOf(checkBranch(branch('改过了'), contract)));
    assert.equal(Object.keys(looked.body).sort().join(), 'branch,pkg');
    assert.equal((await shop.head('GET', '/api/admin/branches/' + hidden, { headers: { 'X-Admin-Key': ADMIN } })).get('Access-Control-Allow-Origin'), '*');
    // 读两回也不算下载。
    await read(hidden);
    assert.equal((await shop.db.prepare('SELECT downloads FROM branches WHERE id = ?').bind(hidden).first()).downloads, 0);
    assert.equal((await read(shown)).body.branch.hidden, false);
    // 只收 GET；方式不对也要先对上密钥。
    const wrongWay = await shop.json('POST', '/api/admin/branches/' + hidden, { body: {}, headers: { 'X-Admin-Key': ADMIN } });
    assert.deepEqual([wrongWay.status, wrongWay.body.error], [405, '这个接口只收 GET。']);
    assert.equal((await shop.head('POST', '/api/admin/branches/' + hidden, { headers: { 'X-Admin-Key': ADMIN } })).get('Allow'), 'GET');
    assert.equal((await shop.json('POST', '/api/admin/branches/' + hidden, { body: {} })).status, 403);

    const overview = await look();
    assert.deepEqual(overview.branches.map(item => [item.id, item.name, item.hidden, item.reports, item.version, item.kind]),
        [[hidden, '改过了', true, 0, 2, 'tech'], [shown, '照常列出', false, 2, 1, 'tech']]);
    assert.deepEqual(overview.reports.map(item => [item.branch_id, item.branch_name, item.text]), [[shown, '照常列出', '第二条'], [shown, '照常列出', '头一条']]);
    assert.deepEqual(await manage({ action: 'resolve', id: overview.reports[0].id }), { status: 200, body: { ok: true } });
    assert.deepEqual((await look()).reports.map(item => item.text), ['头一条']);
    assert.equal((await manage({ action: 'resolve', id: 999 })).status, 404);
    assert.equal((await look()).branches.find(item => item.id === shown).reports, 1);

    // 放开之后又列出来。
    assert.deepEqual(await manage({ action: 'hide', id: hidden, hidden: false }), { status: 200, body: { ok: true, hidden: false } });
    assert.equal((await shop.json('GET', '/api/branches')).body.total, 2);
    // 删除：连它的举报一起；另一支的举报（处理过的也留在库里）不动。
    assert.deepEqual(await manage({ action: 'delete', id: hidden }), { status: 200, body: { ok: true } });
    assert.equal((await shop.json('GET', '/api/branches/' + hidden)).status, 404);
    assert.equal((await shop.upload(branch('删了之后'), { id: hidden })).status, 404);
    assert.equal((await manage({ action: 'delete', id: hidden })).status, 404);
    assert.deepEqual([(await shop.db.prepare('SELECT COUNT(*) AS total FROM reports').first()).total, (await shop.db.prepare('SELECT COUNT(*) AS total FROM branches').first()).total], [2, 1]);
    assert.deepEqual((await look()).reports.map(item => item.text), ['头一条']);
    // 没设管理密钥的工坊：管理接口整个用不了。
    const bare = await workshop({ admin: '' });
    assert.equal((await bare.json('GET', '/api/admin', { headers: { 'X-Admin-Key': '' } })).body.error, '这个工坊没有设管理密钥，管理页用不了。');
    assert.equal((await bare.json('GET', '/api/admin/branches/000000000000', { headers: { 'X-Admin-Key': '' } })).body.error, '这个工坊没有设管理密钥，管理页用不了。');
    // 规矩这一层也会拒：带状态码与给玩家看的一句话。
    await assert.rejects(shop.service.admin.hide('000000000000', true), refuses(404, '工坊里没有这一支分支。'));
    await assert.rejects(shop.service.admin.detail('000000000000'), refuses(404, '工坊里没有这一支分支。'));
    await assert.rejects(shop.service.upload({ pkg: {}, key: '' }), refuses(401, '要带作者密钥：48 位的字母数字。头一回上传时记下它，往后改这一支、撤下它都要它。'));
});

test('装满了：工坊至多收 MAX_BRANCHES 支，给已有的传新版本不受限', async () => {
    const shop = await workshop();
    // 不真传五千次：只真传一支，剩下的直接写进库。
    const real = (await shop.upload(branch('真的传上来的'))).body.id;
    const filler = await shop.db.prepare(
        `WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n WHERE x < ?)
         INSERT INTO branches (id, name, kind, author, summary, version, nodes, size, pkg, terms, key_hash, downloads, hidden, created, updated)
         SELECT printf('%012d', x), '占位' || x, 'tech', '谁', '占位', 1, 1, 1, '{}', '', ?, 0, 0, 1, 1 FROM n`,
    );
    await filler.bind(MAX_BRANCHES - 1, await sha256(OTHER_KEY)).run();
    assert.equal((await shop.json('GET', '/api/branches')).body.total, MAX_BRANCHES);
    assert.deepEqual(await shop.upload(branch('装不下了')), { status: 503, body: { error: '工坊装满了，暂时收不下新的分支。' } });
    assert.equal((await shop.upload(branch('改一改'), { id: real })).status, 200);
    // 撤掉一支就又收得下。
    assert.equal((await shop.json('DELETE', '/api/branches/000000000001', { headers: { 'X-Author-Key': OTHER_KEY } })).status, 200);
    assert.equal((await shop.upload(branch('腾出了地方'))).status, 201);
});

test('接口：跨域、契约、各处写错的请求、服务器出错', async () => {
    const shop = await workshop();
    // 跨域预检：不带正文，头齐全。
    const preflight = await shop.call('OPTIONS', '/api/branches');
    assert.equal(preflight.status, 204);
    assert.equal(await preflight.text(), '');
    assert.deepEqual(
        ['Access-Control-Allow-Origin', 'Access-Control-Allow-Methods', 'Access-Control-Allow-Headers', 'Access-Control-Max-Age'].map(name => preflight.headers.get(name)),
        ['*', 'GET, POST, DELETE, OPTIONS', 'Content-Type, X-Author-Key, X-Admin-Key', '86400'],
    );
    const deal = await shop.json('GET', '/api/contract');
    const dealHeaders = await shop.head('GET', '/api/contract');
    assert.equal(deal.status, 200);
    assert.equal(dealHeaders.get('Cache-Control'), 'public, max-age=300');
    assert.equal(dealHeaders.get('Access-Control-Allow-Origin'), '*');
    assert.deepEqual([deal.body.format, deal.body.build, Object.keys(deal.body.nodes).length], ['jinhua-contract', contract.build, Object.keys(contract.nodes).length]);

    assert.equal((await shop.json('GET', '/nope')).status, 404);
    assert.equal((await shop.json('GET', '/api/nope')).status, 404);
    assert.equal((await shop.json('GET', '/api/branches/abc/report')).status, 404);
    assert.equal((await shop.json('GET', '/api/admin/nope', { headers: { 'X-Admin-Key': ADMIN } })).status, 404);
    // 方式不对的说明白，并带上 Allow。
    const wrong = await shop.json('DELETE', '/api/branches');
    assert.deepEqual([wrong.status, wrong.body.error, 'problems' in wrong.body], [405, '这个接口只收 GET 与 POST。', false]);
    assert.equal((await shop.head('DELETE', '/api/branches')).get('Allow'), 'GET, POST');
    assert.equal((await shop.head('PUT', '/api/contract')).get('Allow'), 'GET');
    assert.equal((await shop.head('POST', '/api/branches/abc')).get('Allow'), 'GET, DELETE');
    assert.equal((await shop.json('POST', '/api/branches/abc')).status, 405);
    // 正文读不懂、不是一个对象、太大的都不收。
    const send = body => shop.json('POST', '/api/branches', { body, headers: { 'X-Author-Key': KEY } });
    assert.equal((await send('{不是 json')).body.error, '请求的正文不是一份写得完整的 JSON。');
    assert.equal((await send('[1,2]')).body.error, '请求的正文要是一个对象。');
    assert.equal((await send('null')).status, 400);
    assert.equal((await send('')).body.error, '请求的正文不是一份写得完整的 JSON。');
    assert.equal((await send({ pkg: { padding: 'x'.repeat(600000) } })).status, 413);
    // 正文里没有分支包：核对时说明白。
    assert.deepEqual(await send({}), { status: 400, body: { error: '这支分支有 1 处不合格，传不上来。', problems: ['这不是一支工坊分支：缺少格式标记。'] } });
    // id 只认文字；数字不当成编号，照新分支收。
    assert.equal((await shop.upload(branch('试用分支'), { id: 12 })).status, 201);
    assert.equal((await shop.json('GET', '/api/branches')).body.total, 1);
    assert.equal((await shop.json('POST', '/api/admin', { body: '{', headers: { 'X-Admin-Key': ADMIN } })).status, 400);

    // 服务器出错：不把内部的毛病漏出去。
    const broken = await workshop();
    broken.service.list = async () => { throw new Error('数据库塌了 D1_ERROR: xyz'); };
    const quiet = console.error;
    const said = [];
    console.error = (...parts) => said.push(parts.map(String).join(' '));
    try {
        assert.deepEqual(await broken.json('GET', '/api/branches'), { status: 500, body: { error: '工坊出了点毛病，过一会儿再试。' } });
    } finally {
        console.error = quiet;
    }
    assert.equal(said.length, 1, '内部毛病记在日志里');
    assert.ok(said[0].includes('xyz'));
});
