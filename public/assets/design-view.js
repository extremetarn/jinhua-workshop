// 创意工坊 · 组件与设计的详情页：把存下来的那一份包写成人读得懂的样子。
// 名字都从与插件同步来的几份索引里查：样式的名字在设计器定义里，舰体与舰装的名字在舰装索引里，节点的名字在契约里。

import contract from '/lib/contract.js';
import designers from '/lib/designers.js';
import ships from '/lib/ship-index.js';
import { checkDesign, effectsOf, needsOf } from '/lib/design.js';
import { art } from './art.js';
import { designerOf, gearName, hullName, slotName, styleName } from './names.js';
import { copyText, h, icon, nodeName, number, when } from './ui.js';

const context = { contract, designers, ships };

// 一个节点写它的名字：树上的写名字，这一局长出来的新枝（枝N）说明是第几支。
const refName = ref => (/^枝\d+$/.test(ref) ? `这一局长出来的第 ${ref.slice(1)} 支新枝` : nodeName(contract, ref));
const refs = list => list.map(ref => `「${refName(ref)}」`).join('');

// 一件组件用在什么地方，一句话。
function useOf(designer, component) {
    if (component.designer === 'ship') return `舰装，装在${slotName(designer, component.slot)}栏里`;
    return `自建的部件，用在「${slotName(designer, component.slot)}」上`;
}

// 编号的那一行，旁边一枚复制。浏览器不让复制就把编号选中，让人自己按 Ctrl+C。
export function identity(id) {
    const code = h('code', { text: id });
    const copy = h('button', { class: 'button button-sm button-quiet', type: 'button', onclick: async event => {
        const self = event.currentTarget;
        const done = await copyText(id);
        if (!done) {
            const range = document.createRange();
            range.selectNodeContents(code);
            const chosen = window.getSelection();
            chosen.removeAllRanges();
            chosen.addRange(range);
        }
        self.replaceChildren(h('span', { html: icon(done ? 'check' : 'copy') }), done ? '编号已复制' : '已经选中，按 Ctrl+C');
    } }, h('span', { html: icon('copy') }), '复制编号');
    return h('p', { class: 'meta detail-id' }, '编号 ', code, copy);
}

// 抽出来的一块：标题，可带着一句说明。
function section(id, title, note, ...body) {
    return h('section', { class: 'section', 'aria-labelledby': id },
        h('h2', { id, class: 'section-title' }, title),
        note ? h('p', { class: 'note section-note', text: note }) : null,
        ...body);
}

// 一样事实：名字与它的值。值空着（存下来的设计里省掉的几栏）写一横。
const pair = (name, value) => [h('dt', { text: name }), h('dd', {}, value ?? '—')];

// 题头：返回、上面那张大图、名字、类别、署名、简介、说明与几颗按钮。
// back 是返回列表的地址：不写是这一栏的列表；空串是不放返回（管理页的对话框自己有关闭）。
function head({ item }, hero, actions, back, category) {
    const home = back === undefined ? `/?tab=${item.kind}s` : back;
    const designer = designerOf(item.designer);
    const maker = designer?.name ?? item.designer;
    return h('div', { class: 'detail' },
        home ? h('a', { class: 'back', href: home }, h('span', { html: icon('back') }), '返回列表') : null,
        hero,
        h('div', { class: 'detail-head' },
            h('div', { class: 'detail-title' }, h('h1', { text: item.name }),
                h('span', { class: 'kind mark-' + item.designer, text: maker }),
                category && category !== maker ? h('span', { class: 'badge', text: category }) : null),
            h('p', { class: 'byline', text: `${item.author} · 第 ${item.version} 版 · ${Math.max(1, Math.round(item.size / 1000))} KB · 下载 ${number(item.downloads)} · 更新于 ${when(item.updated)}` }),
            identity(item.id),
            h('p', { class: 'detail-summary', text: item.summary }),
            h('div', { class: 'row detail-actions' }, ...actions),
        ),
        h('div', { class: 'detail-notice', role: 'status', 'aria-live': 'polite' }),
    );
}

// 怎么用：三步，照着设计器各不一样。
function howTo(item, designer, third, extra = '') {
    return h('section', { class: 'panel' },
        h('h2', { class: 'panel-title' }, '怎么用到一局里'),
        h('ol', { class: 'steps' },
            h('li', { text: '在酒馆里打开「进化科研台」，题头上切到创意工坊。' }),
            h('li', { text: `搜「${item.name}」，点「${designer.id === 'ship' && item.kind === 'component' ? '装进自建设备' : item.kind === 'component' ? '收进部件库' : '收进设计库'}」。` }),
            h('li', { text: third })),
        h('p', { class: 'note', text: '连不上工坊的时候，也可以下载文件，在设计器里从文件读进来。' }),
        extra ? h('p', { class: 'note', text: extra }) : null);
}

// 编入这一局之前要掌握的节点：与插件核对用的是同一段算法。
function threshold(checked) {
    const needs = needsOf(checked, context);
    const lines = [
        ...needs.all.map(item => `${item.why}要${refs([item.ref])}`),
        ...needs.any.map(group => `${group.why}要${refs(group.refs)}之一`),
        ...needs.origins.map(item => `「${item.style}」只在${item.names.join('、')}才有`),
    ];
    return h('section', { class: 'panel', 'aria-labelledby': 'threshold-title' },
        h('h2', { id: 'threshold-title', class: 'panel-title' }, '编入这一局之前'),
        lines.length
            ? h('ol', { class: 'steps' }, ...lines.map(line => h('li', { text: line })))
            : h('p', { class: 'meta', text: '不挑节点：哪一局都能编入。' }),
        h('p', { class: 'note', text: '插件在编入之前照着这一局已掌握的节点核对一遍，缺哪一项会列出来。设计与保存不设这道门槛。' }));
}

// ---------- 组件 ----------

function componentDetail({ item, pkg }, actions, back) {
    const made = pkg.component;
    const designer = designerOf(made.designer);
    const ship = made.designer === 'ship';
    const gear = made.equipment;
    return h('div', {},
        head({ item }, art({ cover: item.cover, mark: made.designer, large: true }), actions, back, slotName(designer, made.slot)),
        h('div', { class: 'detail-grid' },
            h('div', { class: 'detail-main' },
                section('use-title', '用在哪儿', null,
                    h('dl', { class: 'facts' },
                        ...pair('用法', useOf(designer, made)),
                        ...pair('简介', h('span', { class: 'rich', text: made.summary || '没有写' })),
                        ...pair('编入之前要掌握', made.requires.length ? refs(made.requires) : '不挑节点'))),
                gear ? section('gear-title', '舰装', '数值由作者定；装上之后与别的舰装一样占负载、算散热。',
                    h('dl', { class: 'facts' },
                        ...pair('负载', number(gear.load)), ...pair('散热', number(gear.heat)), ...pair('负载上限增量', number(gear.capacity)),
                        ...pair('原创设定', h('span', { class: 'rich', text: gear.effect || '没有写' })))) : null,
            ),
            h('aside', { class: 'detail-side', 'aria-label': '怎么用' },
                howTo(item, designer, ship ? '在舰船设计器的自建设备里装上它。'
                    : `打开「${designer.name}」设计器，点底板上「${slotName(designer, made.slot)}」那处点位，在自建的部件里选它。`),
            ),
        ));
}

// ---------- 设计 ----------

// 一处部位选的样子：定义里的样式写名字，自建的写「自建」，default 是默认的样子。
function choiceOf(designer, slot, value, customs) {
    if (value === 'default') return slot.default ? `${slot.default}（默认的样子）` : '默认的样子';
    const custom = customs.get(value);
    if (custom) return `${custom.name}（自建）`;
    return styleName(designer, slot.id, value) || value;
}

// 奇观与巨构带加成：编入这一局之后并进文明层的修正。其余的设计不带加成，进的是叙事。
const reach = designer => (designer.effects
    ? '这件设计带加成：编入这一局之后，各项加成并进文明层的修正。'
    : designer.id === 'ship' ? '舰船设计进的是这一局的舰队，不改进度与修正。' : '这件设计不带加成：进的是叙事，不改进度与修正。');

// 整体说明：几段话。奇观与巨构的重点就在这里，其余设计器可省。
const descriptionSection = (designer, description) => (description
    ? section('description-title', designer.description ? '整体描述' : '说明', null, h('div', { class: 'rich', text: description }))
    : null);

function recipeSections(made, designer, customs) {
    const subject = designer.subjects.find(entry => entry.name === made.subject);
    const slots = designer.slots.filter(slot => Object.hasOwn(made.slots, slot.id));
    const effects = effectsOf({ design: made, designer });
    return [
        // 加成：词条与幅度，括号里是折成的百分比。
        effects.length ? section('effects-title', '对文明的加成', '幅度是最小一档的 1、2、4 倍，合计有上限；词条取自效果词表里产出与增速的那一类。',
            h('dl', { class: 'facts' }, ...effects.map(item => pair(item.term, `${item.size}（+${item.value}%）`)))) : null,
        section('recipe-title', '各部位选的样子', designer.effects ? '形制上顺手挑的几处：从设计库里打开就能接着改。' : '从设计库里打开就能接着改：各部位的样子、颜色与写下的几栏都记在这里。',
            h('dl', { class: 'facts' },
                // 这件设计器有题目表时才写题目。
                ...(designer.subjects.length ? [pair('题目', made.subject || '自拟')] : []),
                ...(subject?.unlock?.length ? [pair('题目由这些节点解锁', `${refs(subject.unlock)}之一`)] : [])),
            slots.length ? h('div', { class: 'table-wrap' },
                h('table', {},
                    h('caption', { class: 'visually-hidden', text: '各部位选的样子' }),
                    h('thead', {}, h('tr', {}, h('th', { scope: 'col', text: '部位' }), h('th', { scope: 'col', text: '样子' }))),
                    h('tbody', {}, ...slots.map(slot => h('tr', {}, h('th', { scope: 'row', text: slot.name }), h('td', { text: choiceOf(designer, slot, made.slots[slot.id], customs) })))))) : null,
        ),
        Object.keys(made.colors).length ? section('colors-title', '颜色', null,
            h('dl', { class: 'facts' }, ...designer.channels.filter(channel => made.colors[channel.id]).flatMap(channel => pair(channel.name, made.colors[channel.id].join('、'))))) : null,
        Object.keys(made.text).length ? section('words-title', '写下的几栏', null,
            h('dl', { class: 'facts' }, ...designer.text.filter(field => made.text[field.id]).flatMap(field => pair(field.name, h('span', { class: 'rich', text: made.text[field.id] }))))) : null,
        made.customs.length ? section('customs-title', '用到的自建部件', '整份带着：下载了这一件设计，这几件自建的部件也跟着进来。',
            h('ul', { class: 'lines' }, ...made.customs.map(custom => h('li', {},
                h('span', { class: 'line-title', text: custom.name }),
                ` · ${useOf(designerOf(custom.designer), custom)}`,
                custom.summary ? h('p', { class: 'meta rich', text: custom.summary }) : null,
                custom.requires.length ? h('p', { class: 'meta', text: `编入之前要掌握${refs(custom.requires)}` }) : null)))) : null,
    ];
}

function shipSections(made, customs) {
    return [
        section('ship-title', '舰体与舰装', null,
            h('dl', { class: 'facts' }, ...pair('舰体', hullName(made.hull))),
            made.parts.length ? h('div', { class: 'table-wrap' },
                h('table', {},
                    h('caption', { class: 'visually-hidden', text: '这一级的舰装' }),
                    h('thead', {}, h('tr', {}, h('th', { scope: 'col', text: '舰装' }), h('th', { scope: 'col', text: '规格' }), h('th', { scope: 'col', text: '数量' }))),
                    h('tbody', {}, ...made.parts.map(part => h('tr', {},
                        h('th', { scope: 'row', text: part.customEquipment ? `${customs.get(part.customEquipment)?.name ?? part.customEquipment}（自建）` : gearName(part.id) }),
                        h('td', { text: part.size || '—' }), h('td', { class: 'num', text: number(part.quantity) })))))) : null),
        made.customs.length ? section('own-title', '自建设备', '数值由作者定；装上之后与别的舰装一样占负载、算散热。',
            h('ul', { class: 'lines' }, ...made.customs.map(custom => {
                const gear = custom.equipment ?? {};
                return h('li', {},
                    h('span', { class: 'line-title', text: custom.name }),
                    ` · ${slotName(null, custom.slot)} · 负载 ${number(gear.load ?? 0)} · 散热 ${number(gear.heat ?? 0)} · 负载上限增量 ${number(gear.capacity ?? 0)}`,
                    gear.effect ? h('p', { class: 'meta rich', text: gear.effect }) : null,
                    custom.requires.length ? h('p', { class: 'meta', text: `编入之前要掌握${refs(custom.requires)}` }) : null);
            }))) : null,
    ];
}

function designDetail({ item, pkg }, actions, back) {
    // 存下来的设计里空着的几栏不带（slots、colors、text 空了就没有这一栏）：读的时候补成空的。
    const made = { slots: {}, colors: {}, text: {}, ...pkg.design };
    const designer = designerOf(made.designer);
    const customs = new Map(made.customs.map(custom => [custom.id, custom]));
    const ship = made.designer === 'ship';
    return h('div', {},
        head({ item }, art({ cover: item.cover, mark: made.designer, large: true }), actions, back),
        h('div', { class: 'detail-grid' },
            h('div', { class: 'detail-main' },
                descriptionSection(designer, pkg.meta?.description ?? ''),
                ...(ship ? shipSections(made, customs) : recipeSections(made, designer, customs))),
            h('aside', { class: 'detail-side', 'aria-label': '怎么用' },
                howTo(item, designer, ship ? '打开舰船设计器的设计库，点「服役」。'
                    : made.designer === 'species' ? '打开种族设计器的设计库，点「应用到这一局」。'
                        : `打开「${designer.name}」设计器的设计库，点「编入本局」。`,
                    reach(designer)),
                threshold(checkDesign(pkg, context)),
            ),
        ));
}

// 一件组件或设计的详情页。data 是接口回来的 { item, pkg }，kind 是 component 或 design；
// actions 是下载与举报两颗按钮；back 是返回列表的地址（不写是这一栏的列表，空串是不放返回）。
export function workDetail(kind, data, actions, back) {
    return kind === 'component' ? componentDetail(data, actions, back) : designDetail(data, actions, back);
}
