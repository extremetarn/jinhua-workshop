// 创意工坊 · 管理页：看举报、读内容、隐藏或删除分支、组件与设计。
// 管理密钥只放在 sessionStorage：标签页一关就忘掉，不写进任何文件。

import { api } from './api.js';
import { art } from './art.js';
import { branchDetail } from './branch-view.js';
import { workDetail } from './design-view.js';
import { designerOf, slotName } from './names.js';
import { BRAND, KIND_NAMES, SHELVES, h, icon, number, when } from './ui.js';

const $ = selector => document.querySelector(selector);
const STORE = 'jinhua-workshop-admin';
// 三样东西：管理接口里的类别、工坊列表里的那一栏、怎么称呼。
const TABLES = { pack: 'packs', branch: 'branches', component: 'components', design: 'designs' };
const LABEL = { pack: '整合包', branch: '分支', component: '组件', design: '设计' };
const UNIT = { pack: '个', branch: '支', component: '件', design: '件' };
let key = sessionStorage.getItem(STORE) ?? '';
let overview = null;
// 正在读的那一趟的号：慢的那一趟回来时对不上号就丢掉。
let ticket = 0;
let opener = null;
// 封面走管理接口取回来的那几张图（接口要带密钥，<img> 自己带不了）：取过一回的留着再用。
const pictures = new Map();
// 换了密钥或者收起管理台：这几张图作废。
function forget() {
    for (const url of pictures.values()) URL.revokeObjectURL(url);
    pictures.clear();
}

for (const mark of document.querySelectorAll('.brand-mark')) mark.innerHTML = BRAND;
$('#gate-form [type="submit"]').replaceChildren(h('span', { html: icon('lock') }), '进入');
$('#reload').replaceChildren(h('span', { html: icon('refresh') }), '刷新');
for (const button of document.querySelectorAll('.icon-button[data-close]')) button.innerHTML = icon('close');

function say(title, ...children) {
    $('#desk-notice').replaceChildren(h('div', { class: 'state' + (children.length ? '' : ' state-ok') },
        h('div', { class: 'state-body' }, h('p', { class: 'state-title', text: title }), ...children)));
}

function gate(message = '') {
    $('#desk').hidden = true;
    $('#gate').hidden = false;
    $('#gate-error').textContent = message;
    $('#admin-key').removeAttribute('aria-invalid');
    if (message) $('#admin-key').setAttribute('aria-invalid', 'true');
    $('#admin-key').value = '';
    $('#admin-key').focus();
}

function desk() {
    $('#gate').hidden = true;
    $('#desk').hidden = false;
}

// 读一回总览：读回了是 'ok'；没读出来是 'no'（管理台上已经写了缘由，留着「再试一次」）；密钥不对是 'gate'（已经回到门口）。
async function load() {
    const mine = ++ticket;
    $('#reload').disabled = true;
    try {
        const data = await api('/api/admin', { adminKey: key });
        if (mine !== ticket) return 'ok';
        overview = data;
        const works = kind => data.works.filter(item => item.kind === kind);
        const hidden = [...data.branches, ...data.works].filter(item => item.hidden).length;
        $('#summary').textContent = `分支 ${data.branches.length} ${UNIT.branch}、组件 ${works('component').length} ${UNIT.component}、设计 ${works('design').length} ${UNIT.design}、整合包 ${works('pack').length} 个`
            + `，隐藏着 ${hidden} 件；待处理的举报 ${data.reports.length} 条。`;
        $('#reports-count').textContent = `${data.reports.length} 条`;
        $('#items-count').textContent = `${data.branches.length + data.works.length} 件`;
        draw();
        return 'ok';
    } catch (error) {
        if (mine !== ticket) return 'ok';
        // 密钥不对（或者换了）：回到门口重新输。
        if (error.status === 403) {
            sessionStorage.removeItem(STORE);
            key = '';
            forget();
            gate(error.message);
            return 'gate';
        }
        say('没有读出来', h('p', { text: error.message }), h('button', { class: 'button', type: 'button', onclick: load }, '再试一次'));
        return 'no';
    } finally {
        if (mine === ticket) $('#reload').disabled = false;
    }
}

// 滚到看得见的时候再取图：一页可能有上千行，别一进来就全取。
const near = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        near.unobserve(entry.target);
        entry.target.dispatchEvent(new Event('near'));
    }
}, { rootMargin: '240px' }) : null;

// 一张封面：没被隐藏的走公开的地址；被隐藏的公开地址取不到，经管理接口取回来。
function picture(kind, id, cover, large = false) {
    const mark = `${kind}/${id}/${cover.v}${large ? '/large' : ''}`;
    if (pictures.has(mark)) return Promise.resolve(pictures.get(mark));
    return fetch(`/api/admin/items/${kind}/${id}/cover${large ? '' : '/thumb'}?v=${cover.v}`, { headers: { 'X-Admin-Key': key } })
        .then(reply => {
            if (!reply.ok) throw new Error('封面没有读出来');
            return reply.blob();
        })
        .then(blob => {
            pictures.set(mark, URL.createObjectURL(blob));
            return pictures.get(mark);
        });
}

// 表里第一格的小图：有封面的画封面，没封面的照它在工坊列表上的样子（一件记号）。
// 被隐藏的封面公开的地址取不到：先画记号占着，滚到跟前再经管理接口取回来。
function thumb(item) {
    // 舰装（舰船设计器的组件）画的是一件设备，不是一整条船。
    const mark = item.shelf === 'component' && item.designer === 'ship' ? 'device' : item.designer ?? 'device';
    if (!item.cover) return art({ mark });
    if (!item.hidden) return art({ cover: item.cover, mark });
    const frame = art({ mark });
    const load = async () => {
        let url;
        try {
            url = await picture(item.shelf, item.id, item.cover);
        } catch {
            return;
        }
        if (!frame.isConnected) return;
        frame.replaceChildren(h('img', { src: url, alt: '', width: 640, height: 360, decoding: 'async' }));
    };
    if (near) {
        frame.addEventListener('near', load, { once: true });
        near.observe(frame);
    } else load();
    return frame;
}

// 这一件是哪一类、属于谁：表里名字底下的那一行。
const subline = item => item.shelf === 'branch'
    ? `${item.author} · ${item.id} · ${KIND_NAMES[item.kind] ?? item.kind}`
    : `${item.author} · ${item.id} · ${designerOf(item.designer)?.name ?? item.designer}`
        + (item.shelf === 'component' ? ` · ${slotName(designerOf(item.designer), item.category)}` : '');

// 规模：分支数节点，组件与设计看它那份包有多大。
const scale = item => (item.shelf === 'branch' ? `${item.nodes} 个节点` : `${Math.max(1, Math.round(item.size / 1000))} KB`);

function draw() {
    const data = overview;
    // 三样并成一张单子，各记着自己是哪一类（shelf）；最近动过的在前。
    const items = [...data.branches.map(item => ({ ...item, shelf: 'branch' })), ...data.works.map(item => ({ ...item, shelf: item.kind }))]
        .sort((one, two) => two.updated - one.updated);
    const find = (shelf, id) => items.find(item => item.shelf === shelf && item.id === id);

    // 举报：一条一张卡。被举报的那一件删了的也列着，只能标处理完。
    const cards = data.reports.length ? data.reports.map(note => {
        const target = find(note.kind, note.target_id);
        const title = note.name || `已经删掉的${LABEL[note.kind]}`;
        return h('article', { class: 'report' },
            h('div', { class: 'report-head' },
                target && !target.hidden
                    ? h('a', { class: 'state-title', href: `/?${SHELVES[TABLES[note.kind]].key}=${note.target_id}` }, title)
                    : h('span', { class: 'state-title', text: title }),
                h('span', { class: 'badge', text: LABEL[note.kind] }),
                h('span', { class: 'meta', text: `${when(note.created)} 提交` })),
            h('p', { class: 'report-text', text: note.text }),
            h('div', { class: 'row report-actions' },
                act('处理完了', 'check', { action: 'resolve', id: note.id }, `第 ${note.id} 条举报`),
                target
                    ? [target.hidden
                        ? act('放开它', 'show', { action: 'hide', id: target.id, hidden: false, kind: note.kind }, title)
                        : act('隐藏它', 'hide', { action: 'hide', id: target.id, hidden: true, kind: note.kind }, title),
                      h('button', { class: 'button button-sm', type: 'button', onclick: () => peek(target) }, icon('file'), '读内容')]
                    : null));
    }) : [h('div', { class: 'state' }, h('div', { class: 'state-body' }, h('p', { class: 'state-title', text: '没有待处理的举报' })))];
    $('#reports').replaceChildren(...cards);

    // 全部内容：一张表。
    const rows = items.length ? items.map(item => h('tr', {},
        h('td', { class: 'cell-item' },
            thumb(item),
            h('div', { class: 'cell-text' },
                h('button', { class: 'cell-name', type: 'button', onclick: () => peek(item), 'aria-label': `读「${item.name}」的内容` }, item.name),
                h('p', { class: 'meta', text: subline(item) }))),
        h('td', {}, item.hidden ? h('span', { class: 'badge badge-hidden' }, '已隐藏') : h('span', { class: 'meta', text: '正常' })),
        h('td', { class: 'num cell-reports' }, item.reports ? String(item.reports) : h('span', { class: 'meta', text: '0' })),
        h('td', { class: 'meta num' }, `第 ${item.version} 版 · ${scale(item)} · 下载 ${number(item.downloads)} · ${when(item.updated)}`),
        h('td', { class: 'cell-acts' },
            act(item.hidden ? '放开' : '隐藏', item.hidden ? 'show' : 'hide', { action: 'hide', id: item.id, hidden: !item.hidden, kind: item.shelf }, item.name),
            h('button', { class: 'button button-sm button-danger', type: 'button', 'aria-label': `删除「${item.name}」`, onclick: () => remove(item) }, icon('trash'), '删除')),
    )) : [h('tr', {}, h('td', { colspan: '5', class: 'meta', text: '工坊里还什么都没有。' }))];
    $('#items').replaceChildren(...rows);
}

// 一个管理操作：做成了重读一遍，说一声做成了什么。
function act(label, iconName, body, target) {
    return h('button', {
        class: 'button button-sm', type: 'button',
        onclick: async event => {
            const button = event.currentTarget;
            button.disabled = true;
            try {
                await api('/api/admin', { method: 'POST', body, adminKey: key });
            } catch (error) {
                button.disabled = false;
                if (error.status === 403) return gate(error.message);
                return say('没有做成', h('p', { text: error.message }));
            }
            // 重读没读出来时，管理台上留着缘由与「再试一次」，不拿「做成了」盖掉它。
            if ((await load()) === 'ok') say(`${label}：${target}`);
        },
    }, icon(iconName), label);
}

// ---------- 读内容 ----------

const reader = { dialog: $('#peek'), title: $('#peek-title'), body: $('#peek-body') };
// 正在读的那一件的号：关了又开别的，晚到的旧应答不盖掉新的。
let peeking = 0;

// 读一样东西的内容：照工坊详情页的样子排（与首页同一套画法），封面经管理接口取，被隐藏的也看得到。
async function peek(item) {
    const mine = ++peeking;
    opener = document.activeElement;
    reader.title.textContent = `${LABEL[item.shelf]}「${item.name}」`;
    reader.body.replaceChildren(h('p', { class: 'meta', text: '正在读取…' }));
    reader.dialog.showModal();
    let data;
    try {
        data = await api(`/api/admin/items/${item.shelf}/${item.id}`, { adminKey: key });
        if (item.cover) {
            const [large, small] = await Promise.all([picture(item.shelf, item.id, item.cover, true), picture(item.shelf, item.id, item.cover)]);
            if (data.item) data.item.cover = { image: large, thumb: small };
            else data.branch.cover = { image: large, thumb: small };
        }
    } catch (error) {
        if (mine !== peeking) return;
        if (error.status === 403) {
            reader.dialog.close();
            return gate(error.message);
        }
        return reader.body.replaceChildren(h('p', { class: 'note', text: error.message }));
    }
    if (mine !== peeking) return;
    // 对话框自己有关闭，不再放返回列表的链接。
    reader.body.replaceChildren(item.shelf === 'pack' ? h('pre', { text: JSON.stringify(data.pkg, null, 2) }) : item.shelf === 'branch' ? branchDetail(data, [], '') : workDetail(item.shelf, data, [], ''));
    reader.dialog.scrollTop = 0;
}
for (const button of reader.dialog.querySelectorAll('[data-close]')) button.addEventListener('click', () => reader.dialog.close());
reader.dialog.addEventListener('close', () => opener?.focus?.());

// ---------- 删除 ----------

const confirm = { dialog: $('#confirm'), title: $('#confirm-title'), text: $('#confirm-text'), ok: $('#confirm-delete'), item: null };
function remove(item) {
    opener = document.activeElement;
    confirm.item = item;
    confirm.title.textContent = `删除「${item.name}」？`;
    confirm.text.textContent = `${LABEL[item.shelf]} · ${subline(item)} · 第 ${item.version} 版 · 下载 ${number(item.downloads)}。`;
    confirm.dialog.showModal();
    confirm.ok.focus();
}
confirm.ok.addEventListener('click', async () => {
    const item = confirm.item;
    confirm.dialog.close();
    try {
        await api('/api/admin', { method: 'POST', body: { action: 'delete', id: item.id, kind: item.shelf }, adminKey: key });
    } catch (error) {
        if (error.status === 403) return gate(error.message);
        return say('没有删成', h('p', { text: error.message }));
    }
    if ((await load()) === 'ok') say(`删除了「${item.name}」`);
});
for (const button of confirm.dialog.querySelectorAll('[data-close]')) button.addEventListener('click', () => confirm.dialog.close());
confirm.dialog.addEventListener('close', () => opener?.focus?.());

// ---------- 门口 ----------

$('#gate-form').addEventListener('submit', async event => {
    event.preventDefault();
    const input = $('#admin-key');
    const error = $('#gate-error');
    error.textContent = '';
    input.removeAttribute('aria-invalid');
    const value = input.value.trim();
    if (!value) {
        error.textContent = '把管理密钥填进来。';
        input.setAttribute('aria-invalid', 'true');
        return input.focus();
    }
    key = value;
    const button = $('#gate-form [type="submit"]');
    button.disabled = true;
    const outcome = await load();
    button.disabled = false;
    if (outcome === 'gate') return;
    sessionStorage.setItem(STORE, key);
    desk();
    input.value = '';
    $('#main').focus();
});

$('#reload').addEventListener('click', load);
$('#leave').addEventListener('click', () => {
    sessionStorage.removeItem(STORE);
    key = '';
    overview = null;
    forget();
    gate();
});

// 上回在这个标签页里进过：密钥还留着，直接读。读不出来（工坊暂时不在）也进管理台，上面写着缘由，能点「刷新」。
if (key) {
    if ((await load()) !== 'gate') desk();
} else {
    gate();
}
