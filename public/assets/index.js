// 创意工坊 · 首页：浏览、搜索、看详情、下载与举报。
// 列表的条件与打开的详情都记在地址栏里：刷新、分享、后退都照旧。

import contract from '/lib/contract.js';
import { api, saveFile } from './api.js';
import { BRAND, KIND_NAMES, copyText, eraName, h, icon, laneName, nodeName, number, twig, when } from './ui.js';

const $ = selector => document.querySelector(selector);
const view = { list: $('#view-list'), detail: $('#view-detail') };
const form = $('#filters');
const slots = { state: $('#list-state'), branches: $('#branches'), pager: $('#pager'), count: $('#count'), notice: null };
const report = { dialog: $('#report'), form: $('#report-form'), text: $('#report-text'), error: $('#report-error'), submit: $('#report-form [type="submit"]'), id: '', button: null };
// 正在读的那一趟的号：慢的那一趟回来时对不上号就丢掉，不盖掉新的。
let ticket = 0;
// 这一回打开详情是不是在站内点进来的：是的话把视线挪到名字上；一打开就落在详情页的不动焦点。
let stepped = false;

for (const mark of document.querySelectorAll('.brand-mark')) mark.innerHTML = BRAND;
for (const button of document.querySelectorAll('.icon-button[data-close]')) button.innerHTML = icon('close');
$('#build').textContent = contract.build;

const listUrl = state => {
    const query = new URLSearchParams();
    if (state.q) query.set('q', state.q);
    if (state.kind) query.set('kind', state.kind);
    if (state.sort && state.sort !== 'new') query.set('sort', state.sort);
    if (state.page && state.page !== '1') query.set('page', state.page);
    const text = query.toString();
    return text ? '?' + text : '/';
};

// 提示块：读取中、空的、出错的、办成了。children 是说明与按钮。
function box(kind, title, ...children) {
    return h('div', { class: 'state' + (kind ? ' state-' + kind : '') },
        kind === 'loading' ? h('span', { class: 'spin', 'aria-hidden': 'true' }) : null,
        h('div', { class: 'state-body' }, h('p', { class: 'state-title', text: title }), ...children));
}

const byline = item => [item.author, `第 ${item.version} 版`, `${item.nodes} 个节点`, `下载 ${number(item.downloads)}`, `更新于 ${when(item.updated)}`].join(' · ');

// 这一支挂在哪些时代：名字后面括号里是这一时代的节点数（只有一个时不写）。
const where = spread => spread.eras
    .map(([era, count]) => eraName(contract, era) + (count > 1 ? `（${count} 个）` : ''))
    .join('、');

function open(id) {
    stepped = true;
    history.pushState({ list: location.search }, '', `?id=${id}`);
    route();
}

function card(item) {
    const link = h('a', { href: `?id=${item.id}`, text: item.name });
    // 普通点击就地打开，地址栏里能后退；别的按键与手势照常当链接走。
    link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        open(item.id);
    });
    return h('li', {}, h('article', { class: 'branch' },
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

// 表单上选中的类别。给单选组设「空值」选不中「全部」那一项（浏览器就是这么规定的），所以一个个比。
const picked = () => form.querySelector('input[name="kind"]:checked')?.value ?? '';
const pick = value => {
    for (const radio of form.querySelectorAll('input[name="kind"]')) radio.checked = radio.value === value;
};

async function showList(state) {
    const mine = ++ticket;
    // 表单填成地址栏里的样子：从详情退回来时条件还在。
    form.elements.q.value = state.q;
    pick(state.kind);
    form.elements.sort.value = state.sort;
    if (!slots.branches.children.length && !slots.state.children.length) slots.state.replaceChildren(box('loading', '正在读取分支…'));
    slots.branches.setAttribute('aria-busy', 'true');
    let page;
    try {
        const query = new URLSearchParams({ sort: state.sort, page: state.page });
        if (state.q) query.set('q', state.q);
        if (state.kind) query.set('kind', state.kind);
        page = await api('/api/branches?' + query);
    } catch (error) {
        if (mine !== ticket) return;
        slots.branches.setAttribute('aria-busy', 'false');
        slots.count.textContent = '';
        slots.state.replaceChildren(box('error', '分支列表没有读出来',
            h('p', { text: error.message }),
            h('button', { class: 'button', type: 'button', onclick: () => showList(state) }, icon('refresh'), '再试一次')));
        return;
    }
    if (mine !== ticket) return;
    slots.branches.setAttribute('aria-busy', 'false');
    slots.pager.replaceChildren();
    document.title = '创意工坊 · 进化长征';

    // 空的两种：工坊里还什么都没有；这个条件下没有东西。
    if (!page.items.length) {
        slots.count.textContent = '';
        slots.branches.replaceChildren();
        const clear = h('button', { class: 'button', type: 'button', onclick: () => { form.elements.q.value = ''; pick(''); go(); } }, '清空条件');
        if (state.q) {
            slots.state.replaceChildren(box('', `没有搜到「${state.q}」`,
                h('p', { text: state.kind ? `现在只看${KIND_NAMES[state.kind]}。把类别放宽到「全部」，或者换个词。` : '换个词，或者把类别放宽到「全部」。搜索也搜作者、节点的名字、别名与解锁出来的东西。' }),
                state.kind ? h('p', { text: '搜索也搜作者、节点的名字、别名与解锁出来的东西。' }) : null,
                clear));
        } else if (state.kind) {
            slots.state.replaceChildren(box('', `还没有${KIND_NAMES[state.kind]}类的分支`,
                h('p', { text: '别的类别里有东西：把类别放宽到「全部」。' }), clear));
        } else {
            slots.state.replaceChildren(box('', '工坊里还没有分支',
                h('p', { text: '头一支可以是你的：在编辑器里写几个节点，传上来。' }),
                h('a', { class: 'button button-primary', href: '/editor' }, icon('upload'), '写一支分支')));
        }
        return;
    }
    slots.state.replaceChildren();

    const said = [`找到 ${page.total} 支分支`];
    if (state.q) said.push(`搜的是「${state.q}」`);
    if (state.kind) said.push(`只看${KIND_NAMES[state.kind]}`);
    slots.count.textContent = said.join('，') + '。';
    slots.branches.replaceChildren(...page.items.map(card));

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

function go() {
    const state = { q: form.elements.q.value.trim(), kind: picked(), sort: form.elements.sort.value, page: '1' };
    history.replaceState(history.state, '', listUrl(state));
    void showList(state);
}

// ---------- 详情 ----------

const effectText = effects => Object.entries(effects ?? {}).map(([name, value]) => {
    const term = contract.terms.find(item => item.name === name);
    return `${name} ${Number(value) >= 0 ? '+' : ''}${value}${term?.kind === '百分比' ? '%' : ''}`;
}).join('、');

// 前置里的一个编号：分支里的节点写它的名字，树上原有的节点也写名字，后面都跟着编号。
const reference = (pkg, id) => {
    const own = pkg.nodes.find(node => node.id === id);
    return `${own?.name ?? nodeName(contract, id)}〔${id}〕`;
};

function nodeItem(node, pkg) {
    const needs = node.requires.length
        ? node.requires.map(group => group.map(id => reference(pkg, id)).join(' 或 ')).join('，并且 ')
        : '没有前置';
    const next = pkg.nodes.filter(other => other.requires.some(group => group.includes(node.id)));
    const cost = node.type === 'part' ? `进化点 ${number(node.cost)}` : `研究量 ${number(node.cost)}`;
    return h('li', { class: 'node', id: 'node-' + node.id },
        h('div', { class: 'node-head' },
            h('span', { class: 'kind kind-' + node.type, text: KIND_NAMES[node.type] }),
            h('h3', { text: node.name }),
            h('code', { text: node.id, title: '这支分支里的编号' })),
        node.aliases?.length ? h('p', { class: 'meta', text: '别名：' + node.aliases.join('、') }) : null,
        h('p', { class: 'meta', text: [eraName(contract, node.era), node.subtype, laneName(contract, node.lane), cost].filter(Boolean).join(' · ') }),
        h('p', { class: 'node-summary', text: node.summary }),
        h('p', { class: 'meta', text: '前置：' + needs }),
        h('p', { class: 'meta', text: '效果：' + (effectText(node.effects) || '没有数值效果') }),
        node.entry ? h('p', { class: 'rich node-entry', text: node.entry }) : null,
        node.unlock?.length ? h('div', { class: 'unlock' },
            h('p', { class: 'meta', text: '解锁出来的东西' }),
            h('dl', { class: 'things' }, node.unlock.flatMap(thing => [
                h('dt', {}, thing.name, thing.aliases?.length ? h('span', { class: 'meta', text: '（又叫 ' + thing.aliases.join('、') + '）' }) : null),
                h('dd', { class: 'rich', text: thing.text }),
            ])),
        ) : null,
        next.length ? h('p', { class: 'meta', text: '后继：' + next.map(item => item.name).join('、') }) : null,
    );
}

function detail({ branch, pkg }) {
    const made = String(pkg.meta.contract ?? '');
    const download = h('button', { class: 'button button-primary', type: 'button', onclick: () => saveFile(branch.name, pkg) }, icon('download'), '下载分支文件');
    const complain = h('button', { class: 'button', type: 'button', onclick: () => openReport(branch.id, complain) }, icon('flag'), '举报');
    const madeFor = made === contract.build
        ? `照着现在这棵树写的（目录版本 ${contract.build}）。`
        : made
            ? `照着另一版树写的（目录版本 ${made}）：个别前置或词条可能对不上，启用时插件会再核对一遍。`
            : '没有记是对着哪一版树写的：启用时插件会核对一遍。';
    const back = history.state?.list;
    // 编号：作者回来给这一支传新版本时要填的一串。旁边一枚复制；浏览器不让复制就把编号选中，让人自己按 Ctrl+C。
    const code = h('code', { text: branch.id });
    const copy = h('button', { class: 'button button-sm button-quiet', type: 'button', onclick: async event => {
        const self = event.currentTarget;
        const done = await copyText(branch.id);
        if (!done) {
            const range = document.createRange();
            range.selectNodeContents(code);
            const chosen = window.getSelection();
            chosen.removeAllRanges();
            chosen.addRange(range);
        }
        self.replaceChildren(h('span', { html: icon(done ? 'check' : 'copy') }), done ? '编号已复制' : '已经选中，按 Ctrl+C');
    } }, h('span', { html: icon('copy') }), '复制编号');
    return h('div', { class: 'detail' },
        h('a', { class: 'back', href: typeof back === 'string' ? back : '/' }, h('span', { html: icon('back') }), '返回列表'),
        h('div', { class: 'detail-head' },
            h('div', { class: 'detail-title' }, h('h1', { text: branch.name }), h('span', { class: 'kind kind-' + branch.kind, text: KIND_NAMES[branch.kind] ?? branch.kind })),
            h('p', { class: 'byline', text: `${branch.author} · 第 ${branch.version} 版 · ${branch.nodes} 个节点 · 下载 ${number(branch.downloads)} · 更新于 ${when(branch.updated)}` }),
            h('p', { class: 'meta detail-id' }, '编号 ', code, copy),
            h('p', { class: 'detail-summary', text: branch.summary }),
            pkg.meta.description ? h('div', { class: 'rich detail-description', text: pkg.meta.description }) : null,
            h('div', { class: 'row detail-actions' }, download, complain),
        ),
        h('div', { class: 'detail-notice', role: 'status', 'aria-live': 'polite' }),
        h('div', { class: 'detail-grid' },
            h('div', { class: 'detail-main' },
                h('section', { class: 'section', 'aria-labelledby': 'nodes-title' },
                    h('h2', { id: 'nodes-title', class: 'section-title' }, '节点', h('small', { text: `${pkg.nodes.length} 个` })),
                    h('ol', { class: 'nodes' }, ...pkg.nodes.map(node => nodeItem(node, pkg))),
                ),
                pkg.lore?.length ? h('section', { class: 'section', 'aria-labelledby': 'lore-title' },
                    h('h2', { id: 'lore-title', class: 'section-title' }, '自带的条目', h('small', { text: `${pkg.lore.length} 条` })),
                    h('p', { class: 'note', text: '叙事写到触发的词时，这一条会被带进去。' }),
                    h('dl', { class: 'things lore' }, pkg.lore.flatMap(item => [
                        h('dt', {}, '写到 ', h('span', { class: 'tag', text: item.keys.join('、') }), ' 时'),
                        h('dd', { class: 'rich', text: item.text }),
                    ])),
                ) : null,
            ),
            h('aside', { class: 'detail-side', 'aria-label': '这一支长在哪、怎么用' },
                h('section', { class: 'panel' },
                    h('h2', { class: 'panel-title' }, '长在树的哪一段'),
                    h('div', { class: 'panel-twig', html: twig(branch.spread, contract, { width: 280, labels: true }) }),
                    h('p', { class: 'meta', text: '挂在 ' + where(branch.spread) }),
                    h('p', { class: 'meta', text: madeFor }),
                ),
                h('section', { class: 'panel' },
                    h('h2', { class: 'panel-title' }, '怎么启用到一局里'),
                    h('ol', { class: 'steps' },
                        h('li', { text: '在酒馆里打开「进化科研台」，题头上切到创意工坊。' }),
                        h('li', { text: `搜「${branch.name}」，点「启用到这一局」。` }),
                        h('li', { text: '分支的节点会出现在时代盘上，它的档案与详解会写进这一局的知识书。' }),
                    ),
                    h('p', { class: 'note', text: '连不上工坊的时候，也可以下载分支文件，在创意工坊里点「从文件启用」。' }),
                ),
            ),
        ),
    );
}

async function showDetail(id) {
    const mine = ++ticket;
    document.title = '正在读取 · 创意工坊';
    view.detail.replaceChildren(box('loading', '正在读取这一支分支…'));
    let data;
    try {
        data = await api('/api/branches/' + encodeURIComponent(id));
    } catch (error) {
        if (mine !== ticket) return;
        document.title = '没有这一支 · 创意工坊';
        view.detail.replaceChildren(box('error', '这一支分支读不出来'),
            h('p', { text: error.message }),
            h('a', { class: 'button', href: '/' }, '回到分支列表'));
        return;
    }
    if (mine !== ticket) return;
    document.title = `${data.branch.name} · 创意工坊`;
    view.detail.replaceChildren(detail(data));
    slots.notice = view.detail.querySelector('.detail-notice');
    // 站内点进来的：把视线挪到这一支的名字上。
    if (stepped) {
        const title = view.detail.querySelector('h1');
        title.setAttribute('tabindex', '-1');
        title.focus();
    }
    stepped = false;
}

function route() {
    const query = new URLSearchParams(location.search);
    const id = query.get('id');
    view.list.hidden = Boolean(id);
    view.detail.hidden = !id;
    if (id) return showDetail(id);
    return showList({ q: query.get('q') ?? '', kind: query.get('kind') ?? '', sort: query.get('sort') ?? 'new', page: query.get('page') ?? '1' });
}

// ---------- 举报 ----------

function openReport(id, button) {
    report.id = id;
    report.button = button;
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
    report.submit.disabled = true;
    report.text.disabled = true;
    try {
        await api(`/api/branches/${encodeURIComponent(report.id)}/report`, { method: 'POST', body: { text: report.text.value } });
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
        slots.notice?.replaceChildren(box('ok', '举报收到了', h('p', { text: '管理员会来看这一支。' })));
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
// 类别与排序一改就重找；搜索框等手停下来再找（见下）。
form.addEventListener('change', event => {
    if (event.target !== form.elements.q) go();
});
let typing;
form.elements.q.addEventListener('input', () => {
    clearTimeout(typing);
    typing = setTimeout(go, 300);
});
window.addEventListener('popstate', () => {
    stepped = true;
    route();
    if (!view.list.hidden) $('#main').focus();
});

route();
