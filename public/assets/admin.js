// 创意工坊 · 管理页：看举报、隐藏或删除分支。
// 管理密钥只放在 sessionStorage：标签页一关就忘掉，不写进任何文件。

import { api } from './api.js';
import { BRAND, h, icon, number, when } from './ui.js';

const $ = selector => document.querySelector(selector);
const STORE = 'jinhua-workshop-admin';
let key = sessionStorage.getItem(STORE) ?? '';
let overview = null;
// 正在读的那一趟的号：慢的那一趟回来时对不上号就丢掉。
let ticket = 0;
let opener = null;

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

async function load() {
    const mine = ++ticket;
    $('#reload').disabled = true;
    try {
        const data = await api('/api/admin', { adminKey: key });
        if (mine !== ticket) return true;
        overview = data;
        const hidden = data.branches.filter(item => item.hidden).length;
        $('#summary').textContent = `共 ${data.branches.length} 支分支（隐藏着 ${hidden} 支），待处理的举报 ${data.reports.length} 条。`;
        $('#reports-count').textContent = `${data.reports.length} 条`;
        $('#branches-count').textContent = `${data.branches.length} 支`;
        draw();
        return true;
    } catch (error) {
        if (mine !== ticket) return true;
        // 密钥不对（或者换了）：回到门口重新输。
        if (error.status === 403) {
            sessionStorage.removeItem(STORE);
            key = '';
            gate(error.message);
            return false;
        }
        say('没有读出来', h('p', { text: error.message }), h('button', { class: 'button', type: 'button', onclick: load }, '再试一次'));
        return false;
    } finally {
        if (mine === ticket) $('#reload').disabled = false;
    }
}

function draw() {
    const data = overview;
    const branchOf = id => data.branches.find(item => item.id === id);
    const nameOf = id => branchOf(id)?.name ?? '';

    // 举报：一条一张卡。分支已经删了的也列着，只能标处理完。
    const cards = data.reports.length ? data.reports.map(item => {
        const gone = !branchOf(item.branch_id);
        const target = item.branch_name ?? '已经删掉的分支';
        return h('article', { class: 'report' },
            h('div', { class: 'report-head' },
                gone || !item.branch_name ? h('span', { class: 'state-title', text: target }) : h('a', { class: 'state-title', href: `/?id=${item.branch_id}` }, target),
                h('span', { class: 'meta', text: `${when(item.created)} 提交` })),
            h('p', { class: 'report-text', text: item.text }),
            h('div', { class: 'row report-actions' },
                act('处理完了', 'check', { action: 'resolve', id: item.id }, `第 ${item.id} 条举报`),
                gone ? null : act(branchOf(item.branch_id).hidden ? '放开这一支' : '隐藏这一支', branchOf(item.branch_id).hidden ? 'show' : 'hide',
                    { action: 'hide', id: item.branch_id, hidden: !branchOf(item.branch_id).hidden }, target)));
    }) : [h('div', { class: 'state' }, h('div', { class: 'state-body' }, h('p', { class: 'state-title', text: '没有待处理的举报' })))];
    $('#reports').replaceChildren(...cards);

    // 分支：一张表。
    const rows = data.branches.length ? data.branches.map(item => h('tr', {},
        h('td', { class: 'cell-branch' }, h('a', { href: `/?id=${item.id}` }, item.name), h('br'), h('span', { class: 'meta', text: `${item.author} · ${item.id}` })),
        h('td', {}, item.hidden ? h('span', { class: 'badge badge-hidden' }, '已隐藏') : h('span', { class: 'meta', text: '正常' })),
        h('td', { class: 'num cell-reports' }, item.reports ? String(item.reports) : h('span', { class: 'meta', text: '0' })),
        h('td', { class: 'meta num' }, `第 ${item.version} 版 · ${item.nodes} 个节点 · 下载 ${number(item.downloads)} · ${when(item.updated)}`),
        h('td', {},
            act(item.hidden ? '放开' : '隐藏', item.hidden ? 'show' : 'hide', { action: 'hide', id: item.id, hidden: !item.hidden }, item.name),
            h('button', { class: 'button button-sm button-danger', type: 'button', 'aria-label': `删除「${item.name}」`, onclick: () => remove(item) }, icon('trash'), '删除')),
    )) : [h('tr', {}, h('td', { colspan: '5', class: 'meta', text: '工坊里还没有分支。' }))];
    $('#branches').replaceChildren(...rows);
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
            await load();
            say(`${label}：${target}`);
        },
    }, icon(iconName), label);
}

const confirm = { dialog: $('#confirm'), title: $('#confirm-title'), text: $('#confirm-text'), ok: $('#confirm-delete'), branch: null };
function remove(item) {
    opener = document.activeElement;
    confirm.branch = item;
    confirm.title.textContent = `删除「${item.name}」？`;
    confirm.text.textContent = `${item.author} · 第 ${item.version} 版 · ${item.nodes} 个节点 · 下载 ${number(item.downloads)}。`;
    confirm.dialog.showModal();
    confirm.ok.focus();
}
confirm.ok.addEventListener('click', async () => {
    const item = confirm.branch;
    confirm.dialog.close();
    try {
        await api('/api/admin', { method: 'POST', body: { action: 'delete', id: item.id }, adminKey: key });
    } catch (error) {
        if (error.status === 403) return gate(error.message);
        return say('没有删成', h('p', { text: error.message }));
    }
    await load();
    say(`删除了「${item.name}」`);
});
for (const button of confirm.dialog.querySelectorAll('[data-close]')) button.addEventListener('click', () => confirm.dialog.close());
confirm.dialog.addEventListener('close', () => opener?.focus?.());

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
    const entered = await load();
    button.disabled = false;
    if (!entered) return;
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
    gate();
});

if (key) {
    const entered = await load();
    if (entered) desk();
} else {
    gate();
}
