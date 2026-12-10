// 工坊里组件、设计与封面的单元测试：node --test tests/*.test.mjs
//
// 与 server.test.mjs 同一个搭法（内存里的数据库、测试拨的钟、真的 Request）。设计里要的节点、样式、舰体都取自与插件同步来的真实数据。
// 分支那一套与三样共用的规矩在 server.test.mjs。

import test from 'node:test';
import assert from 'node:assert/strict';

import { ADMIN, HOUR, KEY, OTHER_KEY, branch, refuses, sha256, workshop } from './support/shop.mjs';
import { GIF, JPEG, PNG, PNG_WIDE, WEBP_ALPHA, WEBP_LOSSLESS, WEBP_LOSSY } from './support/images.mjs';
import contract from '../functions/_lib/contract.js';
import designers from '../functions/_lib/designers.js';
import ships from '../functions/_lib/ship-index.js';
import { checkBranch } from '../functions/_lib/branch.js';
import { checkComponent, checkDesign, packageOfComponent, packageOfDesign, readDataUrl } from '../functions/_lib/design.js';
import { MAX_WORKS, PAGE_SIZE, packageOf } from '../functions/_lib/service.mjs';

const context = { contract, designers, ships };
const AT = 1_800_000_000_000;
const PATH = { branch: 'branches', component: 'components', design: 'designs' };
const WEBP = [WEBP_LOSSY, WEBP_LOSSLESS, WEBP_ALPHA];
const cover = { cover: PNG, thumb: JPEG };
const KEY_MESSAGE = '要带作者密钥：48 位的字母数字。头一回上传时记下它，往后改这一件、撤下它都要它。';
const DESIGNERS_MESSAGE = '设计器只认种族（species）、建筑（building）、奇观（wonder）、节日（festival）、巨构（megastructure）、舰船（ship）。';

// 一件建筑设计器里自建的部件：挂在装饰上的走马灯。
const lantern = {
    format: 'jinhua-component', schema: 1,
    meta: { name: '走马灯', summary: '转着的灯。', author: '某作者' },
    component: { id: 'lantern-1', designer: 'building', slot: 'deco', requires: ['tech_masonry'] },
};
// 一件舰装：自建设备。
const sail = {
    format: 'jinhua-component', schema: 1,
    meta: { name: '试制的光帆', summary: '借着恒星光压滑行。', author: '某作者' },
    component: { id: 'sail-1', designer: 'ship', slot: 'device', requires: [], equipment: { load: 5, heat: 3, capacity: 0, effect: '一张薄得透光的帆。' } },
};
// 一件建筑设计：吊脚楼配飞檐，带一件自建的走马灯。
const stilt = {
    format: 'jinhua-design', schema: 1,
    meta: { name: '干栏飞檐', summary: '一句话简介。', author: '某作者', description: '第一段说明。' },
    design: {
        designer: 'building', unlock: '',
        slots: { base: 'base_stilt', frame: 'frame_timber', roof: 'roof_eave', porch: 'porch_door', scene: 'scene_hill', deco: 'lantern-1' },
        colors: { wall: ['土黄', '米色'] }, text: { craft: '竹木为骨。' },
        customs: [{ id: 'lantern-1', name: '走马灯', designer: 'building', slot: 'deco', requires: [] }],
    },
};
// 一件奇观设计：题目是已知的奇观；整体说明必写，加成是重点，形制上顺手挑了几处。
const pyramid = {
    format: 'jinhua-design', schema: 1,
    meta: { name: '金字塔', summary: '一句话简介。', description: '四面的斜面朝着正方位，里面是一间一间垒石的墓室。', author: '某作者' },
    design: { designer: 'wonder', subject: '金字塔', effects: [{ term: '文化', size: '中' }, { term: '生产力', size: '小' }],
        slots: { plinth: 'plinth_earth', form: 'form_stone', portal: 'portal_door' } },
};
// 一件舰船设计，带一件自建设备。
const boat = {
    format: 'jinhua-design', schema: 1,
    meta: { name: '海风级', summary: '一句话简介。', author: '某作者' },
    design: {
        designer: 'ship', hull: 'corvette', unlock: '', parts: [{ customEquipment: 'sail-1', size: '', quantity: 1 }],
        customs: [{ id: 'sail-1', name: '试制的光帆', designer: 'ship', slot: 'device', requires: [], equipment: { load: 5, heat: 3, capacity: 0, effect: '一张薄得透光的帆。' } }],
    },
};

// 现搭一个工坊，外加几个顺手的口子：每回换一个来访地址传，免得撞上传的限流。blobs 见 workshop()。
async function counter({ blobs } = {}) {
    const shop = await workshop({ blobs });
    let at = 1;
    // 传一样东西：kind 是 branch、component、design；cover 是 { cover, thumb } 两张图。
    const send = (kind, pkg, { key = KEY, id, cover: picture } = {}) =>
        shop.json('POST', `/api/${PATH[kind]}`, { body: { pkg, ...(id ? { id } : {}), ...(picture ? { cover: picture } : {}) }, headers: { 'X-Author-Key': key }, ip: '203.0.113.' + at++ });
    // 列表里各件的名字：table 是地址栏里的那一段（components、designs）。
    const names = async (table, query = '') => (await shop.json('GET', `/api/${table}${query}`)).body.items.map(item => item.name);
    const tell = (kind, id, text) => shop.json('POST', `/api/${PATH[kind]}/${id}/report`, { body: { text } });
    const manage = body => shop.json('POST', '/api/admin', { body, headers: { 'X-Admin-Key': ADMIN } });
    const look = async () => (await shop.json('GET', '/api/admin', { headers: { 'X-Admin-Key': ADMIN } })).body;
    // 管理页读一样东西的内容：类别、编号；密钥省了是不带。
    const read = (kind, id, key = ADMIN) => shop.json('GET', `/api/admin/items/${kind}/${id}`, { headers: key ? { 'X-Admin-Key': key } : {} });
    return { ...shop, send, names, tell, manage, look, read };
}

test('组件：上传、存下来的是规范化过的那一份、凭密钥传新版本、详情', async () => {
    const shop = await counter();
    // 不带密钥的、不合格的不收；不合格的逐条的毛病带回去。
    assert.deepEqual(await shop.send('component', lantern, { key: '' }), { status: 401, body: { error: KEY_MESSAGE } });
    const bad = await shop.send('component', { ...lantern, component: { ...lantern.component, designer: 'vehicle' } });
    assert.equal(bad.status, 400);
    assert.equal(bad.body.error, '这件组件有 1 处不合格，传不上来。');
    assert.deepEqual(bad.body.problems, ['组件：设计器只能是种族（species）、建筑（building）、奇观（wonder）、节日（festival）、巨构（megastructure）、舰船（ship）之一。']);
    assert.deepEqual(await shop.send('component', {}), { status: 400, body: { error: '这件组件有 1 处不合格，传不上来。', problems: ['这不是一件工坊组件：缺少格式标记。'] } });
    // 库里还没有东西。
    assert.equal((await shop.json('GET', '/api/components')).body.total, 0);

    const made = await shop.send('component', lantern);
    assert.equal(made.status, 201);
    assert.match(made.body.id, /^[a-z0-9]{12}$/);
    const id = made.body.id;
    const stored = packageOfComponent(checkComponent(lantern, context));
    assert.deepEqual(made.body, {
        id, version: 1, created: true,
        item: {
            id, kind: 'component', name: '走马灯', author: '某作者', summary: '转着的灯。', designer: 'building', category: 'deco',
            version: 1, size: JSON.stringify(stored).length, downloads: 0, created: AT, updated: AT, cover: null,
        },
    });
    // 库里：这一类的行；密钥只存散列；搜得着的词带着设计器与部位的名字。
    const row = await shop.db.prepare('SELECT * FROM works WHERE id = ?').bind(id).first();
    assert.deepEqual([row.kind, row.designer, row.category, row.key_hash, row.hidden], ['component', 'building', 'deco', await sha256(KEY), 0]);
    assert.equal(row.terms, '走马灯\n转着的灯。\n某作者\n建筑\n装饰');
    assert.equal('sketch' in row, false);
    assert.deepEqual(JSON.parse(row.pkg), stored);
    // 存下来的那一份再核对一遍：没有毛病，结果不变。
    const again = checkComponent(JSON.parse(row.pkg), context);
    assert.deepEqual(again.problems, []);
    assert.deepEqual(packageOfComponent(again), stored);

    // 这一类只认这一类的编号：拿组件的编号去取设计，是没有这一件。
    assert.equal((await shop.json('GET', '/api/designs/' + id)).status, 404);
    shop.tick(5000);
    assert.equal((await shop.send('component', lantern, { key: OTHER_KEY, id })).status, 403);
    assert.equal((await shop.send('component', lantern, { id: '000000000000' })).status, 404);
    assert.equal((await shop.send('component', lantern, { id: '不对的编号' })).body.error, '组件的编号不对。');
    // 交上来的原件里多出来的东西不存。管理页读内容不算下载，这里用管理页的那一个接口看。
    const next = await shop.send('component', { ...lantern, junk: 'x', component: { ...lantern.component, extra: 1 } }, { id });
    assert.deepEqual([next.status, next.body.id, next.body.version, next.body.created, next.body.item.updated], [200, id, 2, false, AT + 5000]);
    const kept = checkComponent((await shop.read('component', id)).body.pkg, context).component;
    assert.deepEqual([JSON.stringify(kept).includes('junk'), JSON.stringify(kept).includes('extra'), kept.id], [false, false, 'lantern-1']);

    // 详情：取一次算下载一次，不带密钥也取得到。
    const one = await shop.json('GET', '/api/components/' + id);
    assert.deepEqual([one.status, one.body.item.downloads, one.body.item.version, Object.keys(one.body).sort().join()], [200, 1, 2, 'item,pkg']);
    assert.equal((await shop.json('GET', '/api/components/' + id)).body.item.downloads, 2);
    assert.deepEqual(await shop.json('GET', '/api/components/000000000000'), { status: 404, body: { error: '工坊里没有这一件组件。' } });
    // 撤下：凭作者的密钥；连举报一起。
    assert.equal((await shop.json('DELETE', '/api/components/' + id, { headers: { 'X-Author-Key': OTHER_KEY } })).status, 403);
    assert.equal((await shop.json('DELETE', '/api/designs/' + id, { headers: { 'X-Author-Key': KEY } })).status, 404);
    assert.deepEqual(await shop.json('DELETE', '/api/components/' + id, { headers: { 'X-Author-Key': KEY } }), { status: 200, body: { ok: true } });
    assert.equal((await shop.json('GET', '/api/components/' + id)).status, 404);
});

test('设计：存下来的样子带着用到的部件；奇观带着题目；舰船设计带着自建设备', async () => {
    const shop = await counter();
    const made = await shop.send('design', stilt);
    assert.equal(made.status, 201);
    const row = await shop.db.prepare('SELECT * FROM works WHERE id = ?').bind(made.body.id).first();
    assert.deepEqual([row.kind, row.designer, row.category, row.size], ['design', 'building', 'building', JSON.stringify(packageOfDesign(checkDesign(stilt, context))).length]);
    // 搜得着的词：名字、简介、作者、设计器、长说明、文字栏、各部位的样式、颜色、用到的部件。
    assert.equal(row.terms, ['干栏飞檐', '一句话简介。', '某作者', '建筑', '第一段说明。', '竹木为骨。', '吊脚高架', '榫卯木构', '飞檐', '门洞', '依山', 'lantern-1', '土黄', '米色', '走马灯'].join('\n'));
    const stored = JSON.parse(row.pkg);
    assert.deepEqual(stored, packageOfDesign(checkDesign(stilt, context)));
    assert.deepEqual(stored.design.customs, [{ id: 'lantern-1', designer: 'building', slot: 'deco', requires: [], name: '走马灯' }]);
    assert.deepEqual(Object.keys(stored.design), ['designer', 'slots', 'colors', 'text', 'parts', 'customs']);
    const again = checkDesign(stored, context);
    assert.deepEqual(again.problems, []);
    assert.deepEqual(packageOfDesign(again), stored);
    // 奇观：类别就是它所属的设计器；题目不是这一件的，传不上来。
    const pyramidMade = await shop.send('design', pyramid);
    assert.equal(pyramidMade.status, 201);
    assert.deepEqual([pyramidMade.body.item.designer, pyramidMade.body.item.category], ['wonder', 'wonder']);
    assert.equal((await shop.send('design', { ...pyramid, design: { ...pyramid.design, subject: '粮仓' } })).body.error, '这件设计有 1 处不合格，传不上来。');
    // 建筑是一种风格，没有题目。
    assert.equal((await shop.send('design', { ...stilt, design: { ...stilt.design, subject: '粮仓' } })).body.error, '这件设计有 1 处不合格，传不上来。');
    // 舰船。
    const boatMade = await shop.send('design', boat);
    assert.equal(boatMade.status, 201);
    assert.deepEqual([boatMade.body.item.designer, boatMade.body.item.category], ['ship', 'ship']);
    const boatStored = (await shop.json('GET', '/api/designs/' + boatMade.body.id)).body.pkg;
    assert.deepEqual(Object.keys(boatStored.design), ['designer', 'hull', 'parts', 'customs']);
    assert.deepEqual(packageOfDesign(checkDesign(boatStored, context)), boatStored);
    // 舰装单独传是组件。
    assert.equal((await shop.send('component', sail)).status, 201);
});

test('奇观与巨构：整体说明必写、加成取自词表；存下来的带着整体说明与加成，搜得着加成的词条', async () => {
    const shop = await counter();
    // 缺一样都传不上来：整体说明与加成。
    const missing = await shop.send('design', { ...pyramid, meta: { ...pyramid.meta, description: '' }, design: { ...pyramid.design, effects: [] } });
    assert.equal(missing.status, 400);
    assert.deepEqual(missing.body.problems, ['「金字塔」的整体说明：还没有写。', '「金字塔」：还没有写加成：至少一项。']);
    const made = await shop.send('design', pyramid);
    assert.equal(made.status, 201);
    const stored = (await shop.json('GET', '/api/designs/' + made.body.id)).body.pkg;
    assert.deepEqual([stored.meta.description, stored.design.effects], [pyramid.meta.description, pyramid.design.effects]);
    assert.deepEqual(Object.keys(stored.design), ['designer', 'subject', 'effects', 'slots', 'parts', 'customs']);
    // 搜得着的词里有加成的词条与幅度。
    const terms = await shop.db.prepare('SELECT terms FROM works WHERE id = ?').bind(made.body.id).first().then(row => row.terms);
    assert.ok(terms.includes('文化\n中\n生产力\n小'), terms);
    assert.deepEqual(await shop.names('designs', '?q=' + encodeURIComponent('生产力')), ['金字塔']);
    assert.deepEqual(await shop.names('designs', '?q=' + encodeURIComponent('垒石的墓室')), ['金字塔']);
});

test('列表：组件按设计器与部位筛，设计按设计器筛；搜索连题目、样式名、颜色、用到的部件名都搜得着', async () => {
    const shop = await counter();
    await shop.send('component', lantern);
    shop.tick(1000);
    await shop.send('component', sail);
    shop.tick(1000);
    await shop.send('design', stilt);
    shop.tick(1000);
    const boatMade = await shop.send('design', boat);
    const boatId = boatMade.body.id;

    const parts = await shop.json('GET', '/api/components');
    assert.deepEqual([parts.status, parts.body.total, parts.body.pages, parts.body.page, parts.body.page_size], [200, 2, 1, 1, PAGE_SIZE]);
    assert.deepEqual(parts.body.items.map(item => item.name), ['试制的光帆', '走马灯']);
    assert.deepEqual(Object.keys(parts.body.items[0]).sort(), ['author', 'category', 'cover', 'created', 'designer', 'downloads', 'id', 'kind', 'name', 'size', 'summary', 'updated', 'version']);
    // 类别一列：组件记它用在哪（部位，或舰装所属的系统）。
    assert.deepEqual(parts.body.items.map(item => [item.kind, item.designer, item.category]), [['component', 'ship', 'device'], ['component', 'building', 'deco']]);
    assert.deepEqual(await shop.names('components', '?designer=building'), ['走马灯']);
    assert.deepEqual(await shop.names('components', '?designer=ship'), ['试制的光帆']);
    assert.deepEqual(await shop.names('components', '?slot=device'), ['试制的光帆']);
    assert.deepEqual(await shop.names('components', '?slot=deco'), ['走马灯']);
    assert.deepEqual(await shop.names('components', '?designer=building&slot=deco'), ['走马灯']);
    assert.deepEqual(await shop.names('components', '?designer=ship&slot=deco'), []);
    assert.equal((await shop.json('GET', '/api/components?designer=vehicle')).body.error, DESIGNERS_MESSAGE);
    assert.equal((await shop.json('GET', '/api/components?slot=sail')).body.error, '没有这个部位：写设计器定义里的部位编号（如 ear、roof），舰装的写它所属的系统（power、weapon、armor、shield、device）。');
    assert.equal((await shop.json('GET', '/api/components?slot=any')).status, 400);

    assert.deepEqual(await shop.names('designs'), ['海风级', '干栏飞檐']);
    assert.deepEqual(await shop.names('designs', '?designer=building'), ['干栏飞檐']);
    assert.deepEqual(await shop.names('designs', '?designer=wonder'), []);
    assert.equal((await shop.json('GET', '/api/designs?designer=boat')).body.error, DESIGNERS_MESSAGE);
    // 设计一件设计器就是一类：没有再细分的筛选条件，地址栏里写了类别也不管。
    assert.deepEqual(await shop.names('designs', '?category=ship'), ['海风级', '干栏飞檐']);
    // 分支的类别不是这两样的筛选条件。
    assert.deepEqual(await shop.names('designs', '?kind=tech'), ['海风级', '干栏飞檐']);
    assert.deepEqual(await shop.names('components', '?category=deco'), ['试制的光帆', '走马灯']);

    // 搜索：设计与组件的名字、简介、作者、设计器；设计另有题目、各部位选的样式、长说明、颜色、用到的部件；组件另有部位与舰装的原创设定。
    const find = (kind, q) => shop.names(kind, '?q=' + encodeURIComponent(q));
    assert.deepEqual(await find('designs', '干栏飞檐'), ['干栏飞檐']);
    assert.deepEqual(await find('designs', '飞檐'), ['干栏飞檐']);
    assert.deepEqual(await find('designs', '吊脚高架'), ['干栏飞檐']);
    assert.deepEqual(await find('designs', '第一段说明'), ['干栏飞檐']);
    assert.deepEqual(await find('designs', '土黄'), ['干栏飞檐']);
    assert.deepEqual(await find('designs', '走马灯'), ['干栏飞檐']);
    assert.deepEqual(await find('designs', '某作者'), ['海风级', '干栏飞檐']);
    assert.deepEqual(await find('designs', '舰船'), ['海风级']);
    assert.deepEqual(await find('components', '建筑'), ['走马灯']);
    assert.deepEqual(await find('components', '装饰'), ['走马灯']);
    assert.deepEqual(await find('components', '光帆'), ['试制的光帆']);
    assert.deepEqual(await find('components', '透光的帆'), ['试制的光帆']);
    assert.deepEqual(await find('designs', '没有这个东西'), []);

    // 排序：下载多了的排到前面去；名字按字面。
    await shop.json('GET', '/api/designs/' + boatId);
    assert.deepEqual(await shop.names('designs', '?sort=downloads'), ['海风级', '干栏飞檐']);
    assert.deepEqual(await shop.names('designs', '?sort=name'), ['干栏飞檐', '海风级']);
    assert.equal((await shop.json('GET', '/api/designs?sort=hot')).body.error, '排序只认 new（最近更新）、downloads（最多下载）、name（名称）。');
    // 各处写错的请求。
    assert.equal((await shop.json('POST', '/api/components/abc')).status, 405);
    assert.equal((await shop.head('POST', '/api/designs/abc')).get('Allow'), 'GET, DELETE');
    assert.equal((await shop.json('GET', '/api/components/abc/report')).status, 404);
    assert.equal((await shop.json('GET', '/api/pieces')).body.error, '没有这个接口。');
    assert.equal((await shop.json('DELETE', '/api/designs')).status, 405);
    assert.equal((await shop.json('POST', '/api/designs', { body: '{', headers: { 'X-Author-Key': KEY } })).status, 400);
});

test('封面：上传时带上、另换、去掉；取图带一天的缓存、认得 ETag；过大与认不出的拦下', async () => {
    const shop = await counter();
    // 封面不合格的：正文合格也不收，封面的毛病单列；库里什么都没留下。
    const bad = await shop.send('component', lantern, { cover: { cover: GIF, thumb: GIF } });
    assert.deepEqual([bad.status, bad.body.error, bad.body.problems], [400, '这件组件的封面有 2 处不合格，传不上来。', ['封面：封面只认 PNG、WebP、JPEG。', '封面：缩略图只认 PNG、WebP、JPEG。']]);
    assert.deepEqual((await shop.send('component', lantern, { cover: { cover: PNG_WIDE, thumb: PNG } })).body.problems, ['封面：封面的边长至多 4096 像素，现在是 5000×3。']);
    assert.deepEqual((await shop.send('component', lantern, { cover: { cover: PNG } })).body.problems, ['封面：缩略图要写成 data:image/…;base64,… 的图片（PNG、WebP、JPEG）。']);
    assert.deepEqual((await shop.send('component', lantern, { cover: 'x' })).body.problems, ['封面：要写成 { cover, thumb }，两张图的 data URL。']);
    assert.deepEqual([(await shop.db.prepare('SELECT COUNT(*) AS total FROM works').first()).total, (await shop.db.prepare('SELECT COUNT(*) AS total FROM covers').first()).total], [0, 0]);

    // 带着封面传上来：列表里就有取图的两处地址，带着版本号。
    const made = await shop.send('component', lantern, { cover });
    const id = made.body.id;
    const shown = { v: AT, image: `/api/components/${id}/cover?v=${AT}`, thumb: `/api/components/${id}/cover/thumb?v=${AT}` };
    assert.deepEqual(made.body.item.cover, shown);
    assert.deepEqual((await shop.json('GET', '/api/components')).body.items[0].cover, shown);
    // 取图：内容的类型是图的，带跨域的头与一天的缓存，浏览器不许自己猜类型；图就是传上来那一张。
    const image = await shop.call('GET', `/api/components/${id}/cover`);
    assert.equal(image.status, 200);
    assert.deepEqual(['Content-Type', 'Cache-Control', 'ETag', 'X-Content-Type-Options', 'Access-Control-Allow-Origin'].map(name => image.headers.get(name)), ['image/png', 'public, max-age=86400', `"${AT}"`, 'nosniff', '*']);
    assert.deepEqual(new Uint8Array(await image.arrayBuffer()), readDataUrl(PNG));
    const small = await shop.call('GET', `/api/components/${id}/cover/thumb`);
    assert.deepEqual([small.status, small.headers.get('Content-Type'), new Uint8Array(await small.arrayBuffer()).length], [200, 'image/jpeg', 633]);
    // 带着同一个 ETag 再来：回 304，不重传图。
    const again = await shop.call('GET', `/api/components/${id}/cover`, { headers: { 'If-None-Match': `"${AT}"` } });
    assert.deepEqual([again.status, await again.text()], [304, '']);
    // 库里存的是图片本身。
    const kept = await shop.db.prepare('SELECT kind, item_id, type, width, height, thumb_type, stamp, length(data) AS bytes, length(thumb) AS small FROM covers').first();
    assert.deepEqual({ ...kept }, { kind: 'component', item_id: id, type: 'image/png', width: 4, height: 3, thumb_type: 'image/jpeg', stamp: AT, bytes: 76, small: 633 });

    // 换封面：要对上作者的密钥；只改封面，不算新版本。
    const paint = (target, body, key = KEY) => shop.json('POST', `/api/${PATH.component}/${target}/cover`, { body, headers: key ? { 'X-Author-Key': key } : {}, ip: '203.0.113.99' });
    assert.deepEqual(await paint(id, cover, ''), { status: 401, body: { error: KEY_MESSAGE } });
    assert.equal((await paint(id, cover, OTHER_KEY)).status, 403);
    assert.deepEqual(await paint('000000000000', cover), { status: 404, body: { error: '工坊里没有这一件组件。' } });
    // 同一个毫秒里连换两回：版本号只升不降，取图的地址不重样。
    assert.deepEqual(await paint(id, { cover: JPEG, thumb: WEBP_LOSSY }), { status: 200, body: { ok: true, cover: { v: AT + 1, image: `/api/components/${id}/cover?v=${AT + 1}`, thumb: `/api/components/${id}/cover/thumb?v=${AT + 1}` } } });
    assert.equal((await paint(id, cover)).body.cover.v, AT + 2);
    assert.equal((await shop.json('GET', '/api/components/' + id)).body.item.version, 1);
    assert.equal((await shop.call('GET', `/api/components/${id}/cover`)).headers.get('Content-Type'), 'image/png');
    assert.equal((await shop.call('GET', `/api/components/${id}/cover/thumb`)).headers.get('Content-Type'), 'image/jpeg');
    // WebP 的三种起头都认得；头上标成 PNG 的 JPEG 认成 JPEG。
    for (const sample of WEBP) assert.equal((await paint(id, { cover: sample, thumb: PNG })).status, 200, sample.slice(0, 40));
    assert.equal((await shop.call('GET', `/api/components/${id}/cover`)).headers.get('Content-Type'), 'image/webp');
    assert.equal((await paint(id, { cover: 'data:image/png;base64,' + JPEG.split(',')[1], thumb: PNG })).status, 200);
    assert.equal((await shop.call('GET', `/api/components/${id}/cover`)).headers.get('Content-Type'), 'image/jpeg');
    // 封面不合格的换不上去，原来的留着。
    const refused = await paint(id, { cover: PNG_WIDE, thumb: PNG });
    assert.deepEqual([refused.status, refused.body.error, refused.body.problems], [400, '这件组件的封面有 1 处不合格，传不上来。', ['封面：封面的边长至多 4096 像素，现在是 5000×3。']]);
    assert.equal((await shop.json('GET', '/api/components')).body.items[0].cover.v, AT + 6);
    // 传新版本时不带封面：原来的留着；带了就换。
    assert.equal((await shop.send('component', lantern, { id })).body.item.cover.v, AT + 6);
    assert.equal((await shop.send('component', lantern, { id, cover })).body.item.cover.v, AT + 7);
    // 去掉封面：这一件回到没有封面的样子。
    assert.equal((await shop.json('DELETE', `/api/components/${id}/cover`, { headers: { 'X-Author-Key': OTHER_KEY } })).status, 403);
    assert.deepEqual(await shop.json('DELETE', `/api/components/${id}/cover`, { headers: { 'X-Author-Key': KEY } }), { status: 200, body: { ok: true, cover: null } });
    assert.equal((await shop.json('GET', '/api/components')).body.items[0].cover, null);
    assert.equal(await shop.db.prepare('SELECT COUNT(*) AS total FROM covers').first().then(row => row.total), 0);
    assert.deepEqual(await shop.json('GET', `/api/components/${id}/cover`), { status: 404, body: { error: '这一件组件还没有封面。' } });
    assert.deepEqual(await shop.json('GET', `/api/components/${id}/cover/thumb`), { status: 404, body: { error: '这一件组件还没有封面。' } });
    assert.deepEqual(await shop.json('GET', '/api/components/000000000000/cover'), { status: 404, body: { error: '工坊里没有这一件组件。' } });
    // 这个接口的几种用法。
    const wrong = await shop.json('PUT', `/api/components/${id}/cover`, { headers: { 'X-Author-Key': KEY } });
    assert.deepEqual([wrong.status, wrong.body.error], [405, '这个接口只收 GET、POST 与 DELETE。']);
    assert.equal((await shop.head('PUT', `/api/components/${id}/cover`)).get('Allow'), 'GET, POST, DELETE');
    assert.equal((await shop.head('GET', `/api/components/${id}/cover`)).get('Access-Control-Allow-Origin'), '*');

    // 分支同样能带封面。
    const bough = (await shop.send('branch', branch('带封面的分支'), { cover })).body.id;
    assert.deepEqual((await shop.json('GET', '/api/branches/' + bough)).body.branch.cover, { v: AT, image: `/api/branches/${bough}/cover?v=${AT}`, thumb: `/api/branches/${bough}/cover/thumb?v=${AT}` });
    assert.equal((await shop.call('GET', `/api/branches/${bough}/cover/thumb`)).headers.get('Content-Type'), 'image/jpeg');
});

test('库里的图片读得出来：D1 给的字节数组、ArrayBuffer、Uint8Array 三种写法都认', async () => {
    // 本机预览里的 D1 把图片给成字节数组，线上的给 ArrayBuffer：都照着搭出来，取到的图要与传上来的一字不差。
    for (const blobs of ['array', 'buffer', 'uint8']) {
        const shop = await counter({ blobs });
        const id = (await shop.send('component', lantern, { cover })).body.id;
        const image = await shop.call('GET', `/api/components/${id}/cover`);
        const small = await shop.call('GET', `/api/components/${id}/cover/thumb`);
        assert.deepEqual([image.status, small.status, image.headers.get('Content-Type'), small.headers.get('Content-Type')], [200, 200, 'image/png', 'image/jpeg'], blobs);
        assert.deepEqual(new Uint8Array(await image.arrayBuffer()), readDataUrl(PNG), blobs);
        assert.deepEqual(new Uint8Array(await small.arrayBuffer()), readDataUrl(JPEG), blobs);
        // 管理页看的是同一张。
        const admin = await shop.call('GET', `/api/admin/items/component/${id}/cover`, { headers: { 'X-Admin-Key': ADMIN } });
        assert.deepEqual(new Uint8Array(await admin.arrayBuffer()), readDataUrl(PNG), blobs);
    }
});

test('举报与管理：举报记下是哪一类；管理页三样都读得到、隐藏、删除；隐藏的连封面一起取不到', async () => {
    const shop = await counter();
    const lanternId = (await shop.send('component', lantern, { cover })).body.id;
    shop.tick(1000);
    const boatId = (await shop.send('design', boat)).body.id;
    shop.tick(1000);
    const bough = (await shop.upload(branch('照常列出'))).body.id;
    // 举报记下类别；拿错了类别举报不了。
    assert.equal((await shop.tell('component', lanternId, '灯上写了不该写的')).status, 200);
    assert.equal((await shop.tell('design', boatId, '光帆的设定抄的')).status, 200);
    assert.equal((await shop.json('POST', `/api/designs/${lanternId}/report`, { body: { text: '类别不对' } })).status, 404);
    assert.deepEqual((await shop.db.prepare('SELECT kind, branch_id, text FROM reports ORDER BY id').all()).results.map(row => ({ ...row })),
        [{ kind: 'component', branch_id: lanternId, text: '灯上写了不该写的' }, { kind: 'design', branch_id: boatId, text: '光帆的设定抄的' }]);

    // 总览：三样都在，各带着隐藏与否、未处理的举报数、封面。
    const seen = await shop.look();
    assert.deepEqual(Object.keys(seen).sort(), ['branches', 'reports', 'works']);
    assert.deepEqual(seen.branches.map(item => [item.id, item.hidden, item.reports, item.cover]), [[bough, false, 0, null]]);
    assert.deepEqual(seen.works.map(item => [item.id, item.kind, item.name, item.designer, item.category, item.hidden, item.reports, Boolean(item.cover)]),
        [[boatId, 'design', '海风级', 'ship', 'ship', false, 1, false], [lanternId, 'component', '走马灯', 'building', 'deco', false, 1, true]]);
    assert.deepEqual(seen.works[1].cover, { v: AT, image: `/api/components/${lanternId}/cover?v=${AT}`, thumb: `/api/components/${lanternId}/cover/thumb?v=${AT}` });
    // 旧的两个名字照旧带着：旧版的插件认它们。同一个时刻记下的举报，先记的在前。
    assert.deepEqual(seen.reports.map(item => [item.kind, item.target_id, item.name, item.text, item.branch_id, item.branch_name]),
        [['component', lanternId, '走马灯', '灯上写了不该写的', lanternId, '走马灯'], ['design', boatId, '海风级', '光帆的设定抄的', boatId, '海风级']]);

    // 读内容：三样各有各的地址；密钥不对、类别写错了说明白。
    assert.equal((await shop.read('component', lanternId, '')).status, 403);
    assert.equal((await shop.read('component', lanternId, 'guess')).status, 403);
    assert.deepEqual(await shop.read('design', lanternId), { status: 404, body: { error: '工坊里没有这一件设计。' } });
    assert.deepEqual(await shop.read('boat', lanternId), { status: 400, body: { error: '类别只认 branch（分支）、component（组件）、design（设计），不写是分支。' } });
    const looked = await shop.read('component', lanternId);
    assert.deepEqual([looked.status, Object.keys(looked.body).sort().join(), looked.body.item.name, looked.body.item.hidden, looked.body.pkg.component.id], [200, 'item,pkg', '走马灯', false, 'lantern-1']);
    assert.equal(Object.keys(looked.body.item).sort().join(), 'author,category,cover,created,designer,downloads,hidden,id,kind,name,size,summary,updated,version');
    assert.equal((await shop.read('branch', bough)).body.branch.id, bough);
    assert.deepEqual((await shop.read('branch', bough)).body.pkg, packageOf(checkBranch(branch('照常列出'), contract)));
    // 管理页看封面：不缓存；不带密钥的看不了；没有封面的取不到。
    const image = await shop.call('GET', `/api/admin/items/component/${lanternId}/cover/thumb`, { headers: { 'X-Admin-Key': ADMIN } });
    assert.deepEqual([image.status, image.headers.get('Content-Type'), image.headers.get('Cache-Control')], [200, 'image/jpeg', 'no-store']);
    assert.equal((await shop.call('GET', `/api/admin/items/component/${lanternId}/cover`)).status, 403);
    assert.deepEqual(await shop.json('GET', `/api/admin/items/design/${boatId}/cover`, { headers: { 'X-Admin-Key': ADMIN } }), { status: 404, body: { error: '这一件设计还没有封面。' } });
    const wrong = await shop.json('POST', `/api/admin/items/component/${lanternId}`, { body: {}, headers: { 'X-Admin-Key': ADMIN } });
    assert.deepEqual([wrong.status, wrong.body.error], [405, '这个接口只收 GET。']);
    assert.equal((await shop.head('POST', `/api/admin/items/component/${lanternId}`, { headers: { 'X-Admin-Key': ADMIN } })).get('Allow'), 'GET');

    // 隐藏：不写类别是分支；隐藏之后列表里没有、取不到、连封面也取不到、举报不了。
    assert.deepEqual(await shop.manage({ action: 'hide', id: lanternId, hidden: true }), { status: 404, body: { error: '工坊里没有这一支分支。' } });
    assert.deepEqual(await shop.manage({ action: 'hide', id: lanternId, hidden: true, kind: 'component' }), { status: 200, body: { ok: true, hidden: true } });
    assert.equal((await shop.manage({ action: 'hide', id: lanternId, hidden: true, kind: 'piece' })).status, 400);
    assert.deepEqual((await shop.json('GET', '/api/components')).body.items, []);
    assert.deepEqual(await shop.json('GET', `/api/components/${lanternId}`), { status: 404, body: { error: '工坊里没有这一件组件。' } });
    assert.deepEqual(await shop.json('GET', `/api/components/${lanternId}/cover`), { status: 404, body: { error: '工坊里没有这一件组件。' } });
    assert.equal((await shop.tell('component', lanternId, '还在')).status, 404);
    assert.equal((await shop.json('POST', `/api/components/${lanternId}/cover`, { body: cover, headers: { 'X-Author-Key': OTHER_KEY } })).status, 403);
    // 作者照样能传新版本，传完还是隐藏的；管理页读得到、看得到封面。
    shop.tick(1000);
    assert.equal((await shop.send('component', lantern, { id: lanternId })).status, 200);
    assert.equal((await shop.read('component', lanternId)).body.item.hidden, true);
    assert.equal((await shop.look()).works.find(item => item.id === lanternId).hidden, true);
    assert.equal((await shop.call('GET', `/api/admin/items/component/${lanternId}/cover`, { headers: { 'X-Admin-Key': ADMIN } })).status, 200);
    // 处理举报。
    const overview = await shop.look();
    assert.deepEqual(await shop.manage({ action: 'resolve', id: overview.reports.find(item => item.kind === 'design').id }), { status: 200, body: { ok: true } });
    assert.deepEqual((await shop.look()).reports.map(item => item.kind), ['component']);
    assert.equal((await shop.look()).works.find(item => item.id === boatId).reports, 0);
    // 放开之后又列出来，封面也取得到。
    assert.deepEqual(await shop.manage({ action: 'hide', id: lanternId, hidden: false, kind: 'component' }), { status: 200, body: { ok: true, hidden: false } });
    assert.deepEqual((await shop.json('GET', '/api/components')).body.items.map(item => item.id), [lanternId]);
    assert.equal((await shop.call('GET', `/api/components/${lanternId}/cover`)).status, 200);

    // 删除：连它的封面与举报一起（处理过的与没处理过的都删）；别的几样不动。
    assert.deepEqual(await shop.manage({ action: 'delete', id: boatId, kind: 'design' }), { status: 200, body: { ok: true } });
    assert.deepEqual(await shop.manage({ action: 'delete', id: boatId, kind: 'design' }), { status: 404, body: { error: '工坊里没有这一件设计。' } });
    assert.equal((await shop.send('design', boat, { id: boatId })).status, 404);
    assert.deepEqual(await shop.manage({ action: 'delete', id: lanternId, kind: 'component' }), { status: 200, body: { ok: true } });
    assert.equal((await shop.db.prepare('SELECT COUNT(*) AS total FROM covers').first()).total, 0);
    assert.deepEqual(await Promise.all(['works', 'reports', 'branches'].map(async table => (await shop.db.prepare(`SELECT COUNT(*) AS total FROM ${table}`).first()).total)), [0, 0, 1]);
    assert.deepEqual((await shop.look()).reports, []);
    assert.deepEqual((await shop.look()).works, []);
    // 规矩这一层也会拒。
    await assert.rejects(shop.service.admin.hide('000000000000', true, 'design'), refuses(404, '工坊里没有这一件设计。'));
    await assert.rejects(shop.service.admin.detail('000000000000', 'component'), refuses(404, '工坊里没有这一件组件。'));
    await assert.rejects(shop.service.admin.remove('000000000000', 'component'), refuses(404, '工坊里没有这一件组件。'));
    await assert.rejects(shop.service.cover('design', '000000000000'), refuses(404, '工坊里没有这一件设计。'));
    await assert.rejects(shop.service.list('piece', {}), refuses(400, '类别只认 branch（分支）、component（组件）、design（设计），不写是分支。'));
    await assert.rejects(shop.service.upload('design', { pkg: {}, key: '' }), refuses(401, KEY_MESSAGE));
});

test('装满了：组件与设计各至多 MAX_WORKS 件，给已有的传新版本不受限；分页与分支同一套', async () => {
    const shop = await counter();
    const real = (await shop.send('component', lantern)).body.id;
    // 不真传五千次：只真传一件，剩下的直接写进库。
    const filler = await shop.db.prepare(
        `WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n WHERE x < ?)
         INSERT INTO works (id, kind, name, designer, category, author, summary, version, size, pkg, terms, key_hash, downloads, hidden, created, updated)
         SELECT printf('%012d', x), 'component', '占位' || x, 'building', 'deco', '谁', '占位', 1, 1, '{}', '', ?, 0, 0, 1, 1 FROM n`,
    );
    await filler.bind(MAX_WORKS - 1, await sha256(OTHER_KEY)).run();
    assert.equal((await shop.json('GET', '/api/components')).body.total, MAX_WORKS);
    assert.deepEqual(await shop.send('component', lantern), { status: 503, body: { error: '工坊装满了，暂时收不下新的组件。' } });
    assert.equal((await shop.send('component', lantern, { id: real })).status, 200);
    // 设计另算。
    assert.equal((await shop.send('design', stilt)).status, 201);

    // 分页：每页 PAGE_SIZE 件，页码超了退回最后一页，写得不是数字的当第一页。
    const first = (await shop.json('GET', '/api/components?sort=name')).body;
    assert.deepEqual([first.total, first.pages, first.page, first.items.length, first.items[0].name], [MAX_WORKS, MAX_WORKS / PAGE_SIZE, 1, PAGE_SIZE, '占位1']);
    const second = (await shop.json('GET', '/api/components?sort=name&page=' + (MAX_WORKS / PAGE_SIZE))).body;
    assert.deepEqual([second.page, second.items.length, second.items.at(-1).name], [MAX_WORKS / PAGE_SIZE, PAGE_SIZE, '走马灯']);
    assert.equal(new Set([...first.items, ...second.items].map(item => item.id)).size, PAGE_SIZE * 2);
    assert.equal((await shop.json('GET', '/api/components?sort=name&page=99')).body.page, 99);
    assert.equal((await shop.json('GET', '/api/components?sort=name&page=abc')).body.page, 1);
    assert.deepEqual(await shop.json('GET', '/api/components?q=没有的东西'), { status: 200, body: { items: [], page: 1, pages: 1, total: 0, page_size: PAGE_SIZE } });
    // 撤掉一件就又收得下。
    assert.equal((await shop.json('DELETE', '/api/components/000000000001', { headers: { 'X-Author-Key': OTHER_KEY } })).status, 200);
    assert.equal((await shop.send('component', lantern)).status, 201);
});

test('限流：换封面与上传算在同一个数里', async () => {
    const shop = await workshop();
    const id = (await shop.json('POST', '/api/components', { body: { pkg: lantern }, headers: { 'X-Author-Key': KEY } })).body.id;
    const paint = () => shop.json('POST', `/api/components/${id}/cover`, { body: { cover: PNG, thumb: PNG }, headers: { 'X-Author-Key': KEY } });
    // 这一个地址已经传过一件：再换九回封面是十次。
    for (let at = 0; at < 9; at++) assert.equal((await paint()).status, 200, '第 ' + (at + 2) + ' 次应当换得上');
    assert.deepEqual(await paint(), { status: 429, body: { error: '传得太勤了，过一会儿再来。' } });
    // 头一回换是 AT，往后每回加一：第 9 回是 AT + 8；被拦下的那一回没有换。
    assert.equal((await shop.call('GET', `/api/components/${id}/cover`)).headers.get('ETag'), `"${AT + 8}"`);
    // 过了一个钟头，窗口换了。
    shop.tick(HOUR);
    assert.equal((await paint()).status, 200);
});
