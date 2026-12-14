import test from 'node:test';
import assert from 'node:assert/strict';
import { workshop, KEY, OTHER_KEY, branch } from './support/shop.mjs';

test('第三方可发布跨页整合包，版本锁定，原作更新或隐藏可识别', async () => {
    const shop = await workshop();
    const items = [];
    for (let i = 0; i < 24; i++) {
        const { body, status } = await shop.upload(branch('作品' + i), { ip: 'test' + i });
        assert.equal(status, 201);
        items.push({ id: body.id, kind: 'branch', version: body.version });
    }
    const pkg = { format: 'jinhua-pack', schema: 1, meta: { name: '合集', author: '整理者', summary: '合集简介' }, items };
    const send = (change = {}, id = '', key = OTHER_KEY) => shop.json('POST', '/api/packs', {
        body: { pkg: { ...pkg, ...change }, id }, headers: { 'X-Author-Key': key },
    });
    const made = await send();
    assert.equal(made.status, 201, JSON.stringify(made.body));
    const id = made.body.id;
    assert.equal((await send({}, id, KEY)).status, 403);
    assert.equal((await send({}, id)).body.version, 2);
    assert.equal((await shop.json('GET', '/api/packs?q=合集')).body.total, 1);
    const get = async () => (await shop.json('GET', '/api/packs/' + id)).body;
    const data = await get();
    assert.deepEqual(data.pkg, pkg);
    assert.equal(data.members[23].current, 1);
    for (const invalid of [[], [items[0], items[0]], [{ kind: 'pack', id, version: 2 }], [{ ...items[0], id: 'x' }]])
        assert.equal((await send({ items: invalid })).status, 400);
    await shop.upload(branch('改名'), { id: items[0].id });
    assert.equal((await get()).members[0].current, 2);
    await shop.service.admin.hide(items[1].id, true);
    assert.equal((await get()).members[1].name, null);
    assert.equal((await send()).status, 409);
    await shop.service.admin.hide(id, true, 'pack');
    assert.equal((await shop.json('GET', '/api/packs/' + id)).status, 404);
});
