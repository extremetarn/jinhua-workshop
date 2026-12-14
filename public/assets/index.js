// 创意工坊 · 首页：浏览、搜索、看详情、下载与举报。
// 三样东西——分支、组件、设计——各一栏，写法相同。看的是哪一栏、列表的条件、打开的详情都记在地址栏里：刷新、分享、后退都照旧。
// 分支的详情是 ?id=<编号>；组件与设计的是 ?component=<编号>、?design=<编号>。

import contract from '/lib/contract.js';
import designers from '/lib/designers.js';
import { api, saveFile } from './api.js';
import { art } from './art.js';
import { branchDetail, where } from './branch-view.js';
import { workDetail } from './design-view.js';
import { designerOf, slotName } from './names.js';
import { BRAND, KIND_NAMES, SHELVES, h, icon, number, twig, when } from './ui.js';

const $ = selector => document.querySelector(selector);
const view = { list: $('#view-list'), detail: $('#view-detail') };
const form = $('#filters');
const slots = { state: $('#list-state'), items: $('#items'), pager: $('#pager'), count: $('#count'), picks: $('#picks'), notice: null };
const report = { dialog: $('#report'), title: $('#report-title'), form: $('#report-form'), text: $('#report-text'), error: $('#report-error'), submit: $('#report-form [type="submit"]'), target: null, button: null };
const TABS = ['branches', 'components', 'designs', 'packs'];
const BRANCH_KINDS = [['', '全部'], ['tech', '科技'], ['part', '进化部件'], ['thought', '思想'], ['mixed', '混合']];
// 各栏搜索时搜得到什么、什么都没有时说什么。
const NOTES = {
    packs: { hint: '在科研台的创意工坊里一键应用。', empty: '到科研台的创意工坊里挑选 MOD，发布第一份整合包。' },
    branches: { hint: '搜索也搜作者、节点的名字、别名与解锁出来的东西。', empty: '头一支可以是你的：在编辑器里写几个节点，传上来。' },
    components: { hint: '搜索也搜作者、设计器与部位的名字、舰装的设定。', empty: '在酒馆的「进化科研台」的设计器里新建一件自建的部件，点「传到工坊」。' },
    designs: { hint: '搜索也搜作者、题目、各部位选的样式、颜色与用到的部件的名字。', empty: '在酒馆的「进化科研台」的设计器里做一件设计，点「传到工坊」。' },
};
// 正在读的那一趟的号：慢的那一趟回来时对不上号就丢掉，不盖掉新的。
let ticket = 0;
// 现在列着的是哪一栏、什么条件：筛选取舍都从它出发改，不改的那几样照旧。
let listing = null;
// 这一回打开详情是不是在站内点进来的：是的话把视线挪到名字上；一打开就落在详情页的不动焦点。
let stepped = false;

for (const mark of document.querySelectorAll('.brand-mark')) mark.innerHTML = BRAND;
for (const button of document.querySelectorAll('.icon-button[data-close]')) button.innerHTML = icon('close');
$('#build').textContent = contract.build;

// ---------- 地址栏 ----------

// 地址栏里的状态：打开着哪一样东西的详情，或者是哪一栏的列表、什么条件。
function read() {
    const query = new URLSearchParams(location.search);
    for (const table of TABS) {
        const id = query.get(SHELVES[table].key);
        if (id) return { detail: { table, id } };
    }
    // 排序与栏一样，地址栏里写了不认的取值就当默认的：分享出去的链接别人改过也不至于读不出列表。
    const sort = query.get('sort');
    return { list: {
        tab: TABS.includes(query.get('tab')) ? query.get('tab') : 'branches',
        q: query.get('q') ?? '', sort: ['new', 'downloads', 'name'].includes(sort) ? sort : 'new', page: query.get('page') ?? '1',
        kind: query.get('kind') ?? '', designer: query.get('designer') ?? '', slot: query.get('slot') ?? '',
    } };
}

const listUrl = state => {
    const query = new URLSearchParams();
    if (state.tab !== 'branches') query.set('tab', state.tab);
    if (state.q) query.set('q', state.q);
    if (state.tab === 'branches' && state.kind) query.set('kind', state.kind);
    if (state.tab !== 'branches' && state.designer) query.set('designer', state.designer);
    if (state.tab === 'components' && state.slot) query.set('slot', state.slot);
    if (state.sort && state.sort !== 'new') query.set('sort', state.sort);
    if (state.page && state.page !== '1') query.set('page', state.page);
    const text = query.toString();
    return text ? '?' + text : '/';
};

// ---------- 小零件 ----------

// 提示块：读取中、空的、出错的、办成了。children 是说明与按钮。
function box(kind, title, ...children) {
    return h('div', { class: 'state' + (kind ? ' state-' + kind : '') },
        kind === 'loading' ? h('span', { class: 'spin', 'aria-hidden': 'true' }) : null,
        h('div', { class: 'state-body' }, h('p', { class: 'state-title', text: title }), ...children));
}

const byline = item => [item.author, `第 ${item.version} 版`, `${item.nodes} 个节点`, `下载 ${number(item.downloads)}`, `更新于 ${when(item.updated)}`].join(' · ');

// ---------- 列表 ----------

// 这一栏筛选用的小名：条件说明里写「只看……」。
const DESIGNER_LABEL = id => designerOf(id)?.name ?? id;
const narrowLabel = (designer, value) => (value ? slotName(designerOf(designer), value) : '');

// 筛选的那几栏跟着栏走：分支按类别挑（分段的单选）；组件与设计从下拉里挑设计器，组件再挑部位。
// 重画会换掉控件、丢了焦点：没换栏也没换设计器时只把选中的那一项对上，不重画。
function renderPicks(state) {
    if (state.tab === 'packs') { slots.picks.dataset.tab = 'packs'; slots.picks.replaceChildren(); return; }
    const kept = slots.picks.dataset.tab;
    if (state.tab === 'branches') {
        if (kept === 'branches') {
            for (const radio of slots.picks.querySelectorAll('input[name="kind"]')) radio.checked = radio.value === state.kind;
            return;
        }
        slots.picks.dataset.tab = 'branches';
        slots.picks.replaceChildren(h('fieldset', { class: 'field' }, h('legend', { text: '类别' }),
            h('div', { class: 'segments' }, ...BRANCH_KINDS.map(([value, label]) =>
                h('label', {}, h('input', { type: 'radio', name: 'kind', value, checked: value === state.kind }), h('span', { text: label }))))));
        return;
    }
    // 组件再挑一处部位（舰装挑它所属的系统）；设计一件设计器就是一类，不再细分。
    const picking = state.tab === 'components';
    const choices = designer => (designer.id === 'ship'
        ? ['power', 'weapon', 'armor', 'shield', 'device'].map(id => [id, slotName(designer, id)])
        : designer.slots.map(slot => [slot.id, slot.name]));
    const chosen = designerOf(state.designer);
    const current = state.slot;
    if (kept === state.tab && slots.picks.dataset.designer === state.designer) {
        $('#designer').value = state.designer;
        if (picking) $('#narrow').value = current;
        return;
    }
    slots.picks.dataset.tab = state.tab;
    slots.picks.dataset.designer = state.designer;
    const option = ([value, label]) => h('option', { value, selected: value === current }, label);
    const maker = h('select', { id: 'designer' },
        h('option', { value: '', selected: !chosen }, '全部设计器'),
        ...designers.designers.map(item => h('option', { value: item.id, selected: item.id === state.designer }, item.name)));
    // 换了设计器，原先挑的部位多半不在它里面：清掉。
    maker.addEventListener('change', () => go({ designer: maker.value, narrow: '' }));
    const narrow = h('select', { id: 'narrow' },
        h('option', { value: '', selected: !current }, '全部部位'),
        ...(chosen ? choices(chosen).map(option)
            : designers.designers.map(item => h('optgroup', { label: item.name }, ...choices(item).map(option)))));
    // 原生的 replaceChildren 会把 null 写成文字：先滤掉空的。
    slots.picks.replaceChildren(...[
        h('div', { class: 'field' }, h('label', { for: 'designer', text: '设计器' }), maker),
        picking ? h('div', { class: 'field' }, h('label', { for: 'narrow', text: '部位' }), narrow) : null,
    ].filter(Boolean));
}

function markTabs(tab) {
    for (const link of document.querySelectorAll('#kinds a')) {
        if (link.dataset.tab === tab) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
    }
}

// 普通点击就地打开，地址栏里能后退；别的按键与手势照常当链接走。
function openThrough(link, target) {
    link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        open(target);
    });
}

// 分支：一段文字，右边一张枝形图；带封面的在左边多一张图。
function card(item) {
    const link = h('a', { href: `?id=${item.id}`, text: item.name });
    openThrough(link, { table: 'branches', id: item.id });
    const cover = item.cover ? h('a', { class: 'branch-cover', href: `?id=${item.id}`, tabindex: '-1', 'aria-hidden': 'true' },
        h('img', { src: item.cover.thumb, alt: '', width: 640, height: 360, loading: 'lazy', decoding: 'async' })) : null;
    return h('li', {}, h('article', { class: 'branch' + (cover ? ' has-cover' : '') },
        cover,
        h('div', { class: 'branch-main' },
            h('div', { class: 'branch-head' }, h('h2', { class: 'branch-name' }, link), h('span', { class: 'kind kind-' + item.kind, text: KIND_NAMES[item.kind] ?? item.kind })),
            h('p', { class: 'byline', text: byline(item) }),
            h('p', { class: 'summary', text: item.summary }),
        ),
        h('div', { class: 'branch-where' },
            h('div', { class: 'branch-twig', html: twig(item.spread, contract, { width: 200 }) }),
            h('p', { class: 'meta', text: item.spread.eras.length ? '长在 ' + where(item.spread) : '' }),
        ),
    ));
}

// 组件与设计：上面一张图（封面，或者一件线描的记号），下面名字、类别与简介。整张卡就是进详情的链接。
// 舰装（舰船设计器的组件）画的记号是一件设备，不是一整条船；组件写它用的部位，设计只写它所属的设计器。
function workCard(item, tab) {
    const designer = designerOf(item.designer);
    const link = h('a', { class: 'work', href: `/?${SHELVES[tab].key}=${item.id}` });
    openThrough(link, { table: tab, id: item.id });
    const mark = tab === 'packs' ? 'building' : tab === 'components' ? (item.designer === 'ship' ? 'device' : item.designer) : item.designer;
    const category = tab === 'components' ? slotName(designer, item.category) : '';
    link.append(
        art({ cover: item.cover, mark }),
        h('div', { class: 'work-body' },
            h('h2', { class: 'work-name', text: item.name }),
            h('div', { class: 'work-marks' },
                h('span', { class: 'kind mark-' + item.designer, text: tab === 'packs' ? item.category + ' 件作品' : designer?.name ?? item.designer }),
                category && category !== (designer?.name ?? item.designer) ? h('span', { class: 'badge', text: category }) : null),
            h('p', { class: 'byline', text: [item.author, `第 ${item.version} 版`, `下载 ${number(item.downloads)}`].join(' · ') }),
            item.summary ? h('p', { class: 'work-summary', text: item.summary }) : null,
        ),
    );
    return h('li', {}, link);
}

async function showList(state) {
    const mine = ++ticket;
    const label = SHELVES[state.tab].label;
    listing = state;
    markTabs(state.tab);
    // 筛选栏要是被重画，焦点还回原先的那个控件上：用键盘挑选项的人不至于每挑一回就丢开。
    const held = slots.picks.contains(document.activeElement) ? document.activeElement.id : '';
    renderPicks(state);
    if (held && document.activeElement !== $('#' + held)) $('#' + held)?.focus();
    // 表单填成地址栏里的样子：从详情退回来时条件还在。
    form.elements.q.value = state.q;
    form.elements.sort.value = state.sort;
    form.elements.q.placeholder = { packs: '包名、整理者、MOD 编号', branches: '名字、作者、节点、解锁出来的东西', components: '名字、作者、设计器、部位', designs: '名字、作者、题目、样式' }[state.tab];
    // 换了一栏：旧的清单先撤下来，免得读取的时候两样东西叠在一起。
    const switched = slots.items.dataset.tab !== state.tab;
    if (switched) {
        slots.items.replaceChildren();
        slots.items.className = state.tab === 'branches' ? 'branches' : 'works';
        slots.items.dataset.tab = state.tab;
    }
    if (switched || (!slots.items.children.length && !slots.state.children.length)) slots.state.replaceChildren(box('loading', `正在读取${label}…`));
    slots.items.setAttribute('aria-busy', 'true');
    let page;
    try {
        const query = new URLSearchParams({ sort: state.sort, page: state.page });
        if (state.q) query.set('q', state.q);
        if (state.kind) query.set('kind', state.kind);
        if (state.designer) query.set('designer', state.designer);
        if (state.slot) query.set('slot', state.slot);
        page = await api(`/api/${state.tab}?` + query);
    } catch (error) {
        if (mine !== ticket) return;
        slots.items.setAttribute('aria-busy', 'false');
        slots.count.textContent = '';
        slots.state.replaceChildren(box('error', `${label}列表没有读出来`,
            h('p', { text: error.message }),
            h('button', { class: 'button', type: 'button', onclick: () => showList(state) }, icon('refresh'), '再试一次')));
        return;
    }
    if (mine !== ticket) return;
    slots.items.setAttribute('aria-busy', 'false');
    slots.pager.replaceChildren();
    document.title = state.tab === 'branches' ? '创意工坊 · 进化长征' : `${label} · 创意工坊 · 进化长征`;

    // 条件怎么说：搜的是哪个词、只看哪一类。
    const narrow = state.tab === 'components' ? narrowLabel(state.designer, state.slot) : '';
    const said = [`找到 ${page.total} ${SHELVES[state.tab].unit}${label}`];
    if (state.q) said.push(`搜的是「${state.q}」`);
    if (state.kind) said.push(`只看${KIND_NAMES[state.kind]}`);
    if (state.designer) said.push(`只看${DESIGNER_LABEL(state.designer)}`);
    if (narrow) said.push(`只看「${narrow}」`);

    // 空的三种：这一栏还什么都没有；没搜到；这个条件下没有东西。
    if (!page.items.length) {
        slots.count.textContent = '';
        slots.items.replaceChildren();
        const clear = h('button', { class: 'button', type: 'button', onclick: () => { form.elements.q.value = ''; go({ kind: '', designer: '', narrow: '' }); } }, '清空条件');
        const filtered = state.kind || state.designer || narrow;
        if (state.q) {
            slots.state.replaceChildren(box('', `没有搜到「${state.q}」`,
                h('p', { text: (filtered ? '把条件放宽到「全部」，或者换个词。' : '换个词。') + NOTES[state.tab].hint }), clear));
        } else if (filtered) {
            slots.state.replaceChildren(box('', `这个条件下还没有${label}`, h('p', { text: '把类别放宽到「全部」，别的类别里有东西。' }), clear));
        } else {
            // 工坊里这一栏还什么都没有：分支能在这儿写，组件与设计要在插件的设计器里做。
            slots.state.replaceChildren(box('', `工坊里还没有${label}`,
                h('p', { text: NOTES[state.tab].empty }),
                state.tab === 'branches' ? h('a', { class: 'button button-primary', href: '/editor' }, icon('upload'), '写一支分支') : null));
        }
        return;
    }
    slots.state.replaceChildren();
    slots.count.textContent = said.join('，') + '。';
    slots.items.replaceChildren(...page.items.map(item => (state.tab === 'branches' ? card(item) : workCard(item, state.tab))));

    if (page.pages > 1) {
        const turn = to => () => {
            const next = { ...state, page: String(to) };
            history.replaceState(history.state, '', listUrl(next));
            void showList(next).then(() => slots.count.focus());
        };
        slots.pager.replaceChildren(
            h('button', { class: 'button button-sm', type: 'button', disabled: page.page <= 1, onclick: turn(page.page - 1) }, icon('left'), '上一页'),
            h('span', { class: 'meta', text: `第 ${page.page} / ${page.pages} 页` }),
            h('button', { class: 'button button-sm', type: 'button', disabled: page.page >= page.pages, onclick: turn(page.page + 1) }, '下一页', icon('right')),
        );
    }
}

// 照着表单上现在填的重找一遍。patch 是要改的条件。换栏、搜索、排序、挑类别都走这里，栏目不动。
function go(patch = {}) {
    const kind = form.querySelector('input[name="kind"]:checked')?.value ?? '';
    const next = { tab: listing?.tab ?? 'branches', kind, designer: $('#designer')?.value ?? '', narrow: $('#narrow')?.value ?? '', ...patch };
    const state = {
        tab: next.tab, q: form.elements.q.value.trim(), sort: form.elements.sort.value, page: '1',
        kind: next.tab === 'branches' ? next.kind : '', designer: next.tab === 'branches' ? '' : next.designer,
        slot: next.tab === 'components' ? next.narrow : '',
    };
    history.replaceState(history.state, '', listUrl(state));
    void showList(state);
}

// ---------- 详情 ----------

async function showDetail({ table, id }) {
    const mine = ++ticket;
    const { unit, label } = SHELVES[table];
    document.title = '正在读取 · 创意工坊';
    view.detail.replaceChildren(box('loading', `正在读取这${unit}${label}…`));
    let data;
    try {
        data = await api(`/api/${table}/` + encodeURIComponent(id));
    } catch (error) {
        if (mine !== ticket) return;
        document.title = `没有这${unit}${label} · 创意工坊`;
        view.detail.replaceChildren(box('error', `这${unit}${label}读不出来`),
            h('p', { text: error.message }),
            h('a', { class: 'button', href: table === 'branches' ? '/' : `/?tab=${table}` }, `回到${label}列表`));
        return;
    }
    if (mine !== ticket) return;
    const item = data.branch ?? data.item;
    document.title = `${item.name} · 创意工坊`;
    const ext = table === 'branches' ? 'branch' : table.slice(0, -1);
    const back = typeof history.state?.list === 'string' ? history.state.list : table === 'branches' ? '/' : `/?tab=${table}`;
    const download = h('button', { class: 'button button-primary', type: 'button', onclick: () => saveFile(item.name, data.pkg, ext) }, icon('download'), `下载${label}文件`);
    const complain = h('button', { class: 'button', type: 'button', onclick: () => openReport(table, item.id, complain) }, icon('flag'), '举报');
    view.detail.replaceChildren(table === 'packs' ? h('article', { class: 'detail pack-page' },
        h('a', { href: back, text: '← 返回列表' }),
        h('header', {}, h('small', { text: '整合包 · ' + data.members.length + ' 件作品' }),
            h('h1', { text: item.name }), h('p', { text: item.summary }),
            h('p', { class: 'byline', text: item.author + ' 整理 · 第 ' + item.version + ' 版 · ' + item.id })),
        h('p', { class: 'pack-tip', text: '在进化科研台打开「创意工坊 → 整合包」，搜索包名或编号后点「一键应用」。' }),
        h('p', { class: 'detail-notice', role: 'status' }),
        h('div', { class: 'pack-members' }, ...data.members.map(m => h('a', {
            href: '/?' + (m.kind === 'branch' ? 'id' : m.kind) + '=' + m.id,
        }, h('small', { text: ({ branch: '分支', component: '组件', design: '设计' })[m.kind] }),
            h('strong', { text: m.name || m.id }), h('span', { text: m.author || '已下架' }),
            h('span', { text: 'v' + m.version + (m.current && m.current !== m.version ? '（已更新）' : '') })))),
        h('div', { class: 'pack-options' }, download, complain)) : table === 'branches' ? branchDetail(data, [download, complain], back) : workDetail(ext, data, [download, complain], back));
    slots.notice = view.detail.querySelector('.detail-notice');
    // 站内点进来的：把视线挪到它的名字上。
    if (stepped) {
        const title = view.detail.querySelector('h1');
        title.setAttribute('tabindex', '-1');
        title.focus();
    }
    stepped = false;
}

function open(target) {
    stepped = true;
    history.pushState({ list: location.search }, '', `/?${SHELVES[target.table].key}=${encodeURIComponent(target.id)}`);
    route();
}

function route() {
    const now = read();
    view.list.hidden = Boolean(now.detail);
    view.detail.hidden = !now.detail;
    if (now.detail) return showDetail(now.detail);
    stepped = false;
    return showList(now.list);
}

// ---------- 举报 ----------

function openReport(table, id, button) {
    report.target = { table, id };
    report.button = button;
    report.title.textContent = `举报这${SHELVES[table].unit}${SHELVES[table].label}`;
    report.text.value = '';
    report.error.textContent = '';
    report.text.removeAttribute('aria-invalid');
    report.dialog.showModal();
    report.text.focus();
}

// 写过的缘由合不合长短。合规矩或还没写时收走提示；写了而不合规矩的指出来。
function checkReport() {
    const length = report.text.value.trim().length;
    const fault = length === 0 ? '' : length < 2 || length > 300 ? '写 2 到 300 字。' : '';
    report.error.textContent = fault;
    if (fault) report.text.setAttribute('aria-invalid', 'true');
    else report.text.removeAttribute('aria-invalid');
    return length > 0 && !fault;
}

report.form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!report.text.value.trim()) {
        report.error.textContent = '写两句缘由。';
        report.text.setAttribute('aria-invalid', 'true');
        return report.text.focus();
    }
    if (!checkReport()) return report.text.focus();
    const { table, id } = report.target;
    report.submit.disabled = true;
    report.text.disabled = true;
    try {
        await api(`/api/${table}/${encodeURIComponent(id)}/report`, { method: 'POST', body: { text: report.text.value } });
    } catch (error) {
        report.error.textContent = error.message;
        report.text.disabled = false;
        report.submit.disabled = false;
        return report.text.focus();
    }
    report.dialog.close('sent');
});

// 离开输入框时查一次；报过错之后一边改一边重查，对了就把提示收走。
report.text.addEventListener('blur', () => { if (report.text.value.trim()) checkReport(); });
report.text.addEventListener('input', () => { if (report.text.getAttribute('aria-invalid') === 'true') checkReport(); });

report.dialog.addEventListener('close', () => {
    report.text.disabled = false;
    report.submit.disabled = false;
    report.text.value = '';
    report.text.removeAttribute('aria-invalid');
    report.error.textContent = '';
    if (report.dialog.returnValue === 'sent') {
        slots.notice?.replaceChildren(box('ok', '举报收到了', h('p', { text: '管理员会来看。' })));
        if (report.button) {
            report.button.disabled = true;
            report.button.replaceChildren(h('span', { html: icon('check') }), '已经举报过');
        }
    }
    report.button?.focus();
});
for (const button of report.dialog.querySelectorAll('[data-close]')) button.addEventListener('click', () => report.dialog.close());

// ---------- 事件 ----------

form.addEventListener('submit', event => {
    event.preventDefault();
    go();
});
// 类别与排序一改就重找；搜索框等手停下来再找（见下）。设计器那一个下拉自己管自己（换了要把部位清掉）。
form.addEventListener('change', event => {
    if (event.target !== form.elements.q && event.target.id !== 'designer') go();
});
let typing;
form.elements.q.addEventListener('input', () => {
    clearTimeout(typing);
    typing = setTimeout(go, 300);
});

// 换一栏：也是就地换，地址栏里能后退。
for (const link of document.querySelectorAll('#kinds a')) {
    link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        const tab = event.currentTarget.dataset.tab;
        history.pushState(history.state, '', listUrl({ tab, q: form.elements.q.value.trim(), sort: form.elements.sort.value, page: '1' }));
        route();
        if (!view.list.hidden) $('#main').focus();
    });
}

window.addEventListener('popstate', () => {
    stepped = true;
    route();
    if (!view.list.hidden) $('#main').focus();
});

route();
