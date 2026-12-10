// 创意工坊 · 编辑器：在网页上写一支分支。
//
//   左边是表单：这一支分支、自带的条目、节点、封面、传到工坊；右边是核对与出件；顶上贴一条分区导航。
//   边写边核对：规矩与插件、服务端是同一份源码（/lib/branch.js），毛病的每一行点得到出问题的那一栏。
//   写到一半的东西留在这个浏览器里；作者密钥不留。
//   出件三样：从文件读进来、下载成分支文件、传到工坊。
//   封面可配可不配：选一张图，裁成 16:9、缩出封面与缩略图两张，随分支一起传。
//   给已有的一支传新版本时不另选图，工坊上原来的封面留着；点了「不要封面」才撤下来。

import contract from '/lib/contract.js';
import { LIMITS, checkBranch, scopeOf } from '/lib/branch.js';
import { checkCover, readDataUrl } from '/lib/design.js';
import { api, saveFile } from './api.js';
import { art } from './art.js';
import { BRAND, KIND_NAMES, actOrder, copyText, eraName, h, icon, laneName, nodeName, twig } from './ui.js';

const $ = selector => document.querySelector(selector);
const STORE = 'jinhua-workshop-draft';
const KEY_PATTERN = /^[0-9a-f]{48}$/;
const ID_PATTERN = /^[a-z0-9]{12}$/;
// 三类节点各能挂在哪：与服务端、插件核对时用的是同一套（那边是规矩，这边只用来挑选项）。
const PART_LANES = ['BLOOD', 'SPECIES'];
const TECH_LANES = ['TECH', 'STEAM', 'DIESEL', 'ATOMIC', 'CYBER', 'WASTE', 'P', 'S', 'E', 'ME'];
const THOUGHT_LANES = ['CIVIC', 'S'];
const PART_ACTS = ['germination', 'prehistory'];
const BASE_LANES = { part: null, tech: TECH_LANES, thought: THOUGHT_LANES };
// 飞升是这一局的终点，不能挂东西，选都不给选。
const ERAS = contract.eras.filter(era => era.kind !== 'ascension');

// ---------- 小零件 ----------

const element = id => document.getElementById(id) ?? null;
// 依次找，头一个在页面上的栏得到焦点。
function focusAny(...ids) {
    for (const id of ids) {
        const target = element(id);
        if (target) return target.focus();
    }
    return undefined;
}

function field(label, control, { hint, wide = false, span = false } = {}) {
    if (hint) control.setAttribute('aria-describedby', control.id + '-hint');
    return h('div', { class: 'field' + (wide ? ' field-wide' : '') + (span ? ' span-2' : '') },
        h('label', { for: control.id, text: label }),
        control,
        hint ? h('span', { class: 'hint', id: control.id + '-hint', text: hint }) : null);
}

function select(id, entries, value, placeholder = '') {
    const control = h('select', { id });
    if (placeholder) control.append(h('option', { value: '', selected: value === '' }, placeholder));
    for (const [optionValue, label] of entries) control.append(h('option', { value: optionValue, selected: optionValue === value }, label));
    return control;
}

// 一类节点在这个时代能放在哪些泳道上。
function lanesFor(type, era) {
    const scope = era?.scope ?? [];
    if (type === 'part') return scope.filter(code => PART_LANES.includes(code) && (PART_ACTS.includes(era.act) || code === 'SPECIES'));
    if (type === 'tech') return scope.filter(code => TECH_LANES.includes(code));
    return scope.filter(code => THOUGHT_LANES.includes(code));
}

// 提示块：读进来、传上去、出错。children 是说明与去处。
function box(kind, title, ...children) {
    return h('div', { class: 'state' + (kind ? ' state-' + kind : '') },
        h('div', { class: 'state-body' }, h('p', { class: 'state-title', text: title }), ...children));
}

function notice(kind, title, ...children) {
    const host = $('#notice');
    host.replaceChildren(box(kind, title, ...children));
    host.setAttribute('tabindex', '-1');
    host.focus();
}

// ---------- 草稿 ----------

const blankNode = n => ({
    id: 'n' + n, name: '', aliases: '', type: 'tech', subtype: '', era: '', lane: '', cost: '',
    requires: [], effects: [{ term: '', size: '小' }, { term: '', size: '小' }], summary: '', entry: '', unlock: [],
});
// cover 是这次新选的图（{ cover, thumb }，两张图的 data URL），没选是 null；
// dropCover 是点了「不要封面」：这一支传上去以后不带封面。两样都没动时，工坊上原有的封面留着。
const blank = () => ({ meta: { name: '', summary: '', author: '', description: '' }, lore: [], nodes: [blankNode(1)], cover: null, dropCover: false, uploaded: '', serial: 2 });

function load() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORE) ?? 'null');
        if (!saved || typeof saved !== 'object' || !Array.isArray(saved.nodes)) return null;
        return {
            ...blank(),
            ...saved,
            // 留着的封面只认完整的一对；缺了的当作没选。
            cover: typeof saved.cover?.cover === 'string' && typeof saved.cover?.thumb === 'string' ? saved.cover : null,
            dropCover: saved.dropCover === true,
            meta: { ...blank().meta, ...saved.meta },
            lore: (saved.lore ?? []).map(item => ({ keys: '', text: '', ...item })),
            nodes: (saved.nodes.length ? saved.nodes : [blankNode(1)]).map((node, at) => ({
                ...blankNode(at + 1), ...node,
                requires: (node.requires ?? []).map(group => ({ local: [], ...group, base: Array.isArray(group.base) ? group.base.slice() : [''] })),
                effects: [0, 1].map(position => ({ term: '', size: '小', ...(node.effects ?? [])[position] })),
                unlock: (node.unlock ?? []).map(thing => ({ name: '', aliases: '', text: '', ...thing })),
            })),
            serial: Math.max(2, Number(saved.serial) || 2),
        };
    } catch (error) {
        return null;
    }
}

const split = text => text.split(/[、，,;；\s]+/).map(piece => piece.trim()).filter(Boolean);
// 前置里树上原有的节点：选下来是「名字｜编号」，手打也可以只打编号。
const baseId = text => {
    const value = text.trim();
    return value.includes('｜') ? value.slice(value.lastIndexOf('｜') + 1).trim() : value;
};

// 草稿写成分支包：交给核对、下载与上传的都是这一份。
function packageOf(state) {
    return {
        format: 'jinhua-branch', schema: 1,
        meta: {
            name: state.meta.name.trim(), summary: state.meta.summary.trim(), author: state.meta.author.trim(),
            ...(state.meta.description.trim() ? { description: state.meta.description.trim() } : {}),
            contract: contract.build,
        },
        lore: state.lore.filter(item => item.keys.trim() || item.text.trim()).map(item => ({ keys: split(item.keys), text: item.text.trim() })),
        nodes: state.nodes.map(node => ({
            id: node.id.trim(), name: node.name.trim(), type: node.type,
            ...(node.type === 'thought' ? { subtype: node.subtype } : {}),
            era: node.era, lane: node.lane, cost: Number(node.cost),
            requires: node.requires.map(group => [...group.base.filter(text => text.trim()).map(baseId), ...group.local]).filter(group => group.length),
            effects: Object.fromEntries(node.effects.filter(effect => effect.term).map(effect => [effect.term, effect.size])),
            summary: node.summary.trim(),
            ...(node.aliases.trim() ? { aliases: split(node.aliases) } : {}),
            ...(node.entry.trim() ? { entry: node.entry.trim() } : {}),
            ...(node.unlock.length ? {
                unlock: node.unlock.map(thing => ({
                    name: thing.name.trim(), ...(thing.aliases.trim() ? { aliases: split(thing.aliases) } : {}), text: thing.text.trim(),
                })),
            } : {}),
        })),
    };
}

// 一支分支包读成草稿（从文件读进来时用）。
function draftOf(pkg) {
    const local = new Set(pkg.nodes.map(node => node.id));
    return {
        ...blank(),
        meta: { name: pkg.meta?.name ?? '', summary: pkg.meta?.summary ?? '', author: pkg.meta?.author ?? '', description: pkg.meta?.description ?? '' },
        lore: (pkg.lore ?? []).map(item => ({ keys: (item.keys ?? []).join('、'), text: item.text ?? '' })),
        nodes: pkg.nodes.map(node => {
            // 幅度是数值：对上词条的大档就是「大」，否则是「小」。
            const effects = Object.entries(node.effects ?? {}).map(([term, value]) => {
                const spec = contract.terms.find(item => item.name === term);
                return { term, size: Number(value) === spec?.sizes?.[1] ? '大' : '小' };
            });
            return {
                id: node.id, name: node.name, aliases: (node.aliases ?? []).join('、'), type: node.type, subtype: node.subtype ?? '',
                era: node.era, lane: node.lane, cost: String(node.cost), summary: node.summary, entry: node.entry ?? '',
                requires: (node.requires ?? []).map(group => ({
                    base: group.filter(ref => !local.has(ref)).map(ref => `${nodeName(contract, ref)}｜${ref}`),
                    local: group.filter(ref => local.has(ref)),
                })),
                effects: [0, 1].map(position => ({ term: '', size: '小', ...effects[position] })),
                unlock: (node.unlock ?? []).map(thing => ({ name: thing.name, aliases: (thing.aliases ?? []).join('、'), text: thing.text })),
            };
        }),
        serial: pkg.nodes.length + 1,
    };
}

const saved = load();
let draft = saved ?? blank();
let secret = '';
// 动过没有：一动过才把毛病亮出来，刚打开时只给一句从哪儿写起。
let touched = Boolean(saved);
let checking;
let saving;

function store() {
    try {
        localStorage.setItem(STORE, JSON.stringify(draft));
    } catch (error) {
        // 浏览器不让存就算了：这一页还开着就丢不了。
    }
}

// 草稿改了一下：留着，缓一缓再核对。
function touch() {
    touched = true;
    clearTimeout(saving);
    saving = setTimeout(store, 400);
    clearTimeout(checking);
    checking = setTimeout(refresh, 250);
}

const bind = (control, set) => control.addEventListener('input', event => {
    set(event.target.value);
    touch();
});

// ---------- 核对 ----------

// 一条毛病对应表单里的哪一栏：按毛病的话找。找不准的指到那一块的头上。
function locate(problem) {
    const meta = { 名字: 'meta-name', 简介: 'meta-summary', 说明: 'meta-description', 作者: 'meta-author' };
    let match;
    if (problem.startsWith('这不是') || problem.startsWith('分支的格式版本')) return element('meta-name');
    if ((match = /^分支的(名字|简介|说明)/.exec(problem)) || (match = /^(作者名)/.exec(problem))) return element(meta[match[1]]);
    if ((match = /^第 (\d+) 条自带的条目/.exec(problem))) return element(`lore-${Number(match[1]) - 1}-keys`) ?? element('lore-add') ?? element('meta-name');
    if (problem.startsWith('分支')) return element('nodes');
    const node = /节点「(.+?)」：(.+)$/.exec(problem) ?? /^第 (\d+) 个节点（[^）]*）：(.+)$/.exec(problem);
    if (node) {
        const at = /^\d+$/.test(node[1]) ? Number(node[1]) - 1 : draft.nodes.findIndex(item => item.name.trim() === node[1]);
        const words = [
            ['编号', 'id'], ['研究量', 'cost'], ['范围里', 'lane'], ['泳道', 'lane'], ['三幕', 'era'], ['不是这棵树上的时代', 'era'], ['时代', 'era'],
            ['小类', 'subtype'], ['类型', 'type'], ['词表', 'effect0'], ['词条', 'effect0'], ['幅度', 'effect0'], ['前置', 'req0'], ['解锁', 'thing0'],
            ['释义', 'summary'], ['别名', 'aliases'], ['档案正文', 'entry'], ['名字', 'name'],
        ];
        const which = words.find(([word]) => node[2].includes(word))?.[1] ?? 'name';
        return element(`n${at}-${which}`) ?? element(`n${at}-thing-add`) ?? element(`n${at}-name`) ?? element('nodes');
    }
    // 解锁出来的那样东西自己的毛病：毛病里带着是哪一样、哪一栏。
    const thing = /^节点「(.+?)」解锁的第 (\d+) 样(的[^：]*)?：(.+)$/.exec(problem);
    if (thing) {
        const at = draft.nodes.findIndex(node => node.name.trim() === thing[1]);
        if (at < 0) return element('nodes');
        const part = thing[3] ?? '';
        const which = part.includes('详解') ? 'text' : part.includes('别名') ? 'aliases' : 'name';
        return element(`n${at}-thing${Number(thing[2]) - 1}-${which}`) ?? element(`n${at}-thing-add`) ?? element(`n${at}-name`);
    }
    if ((match = /^「(.+?)」[：:]?(.*)$/.exec(problem))) {
        const at = draft.nodes.findIndex(node => node.unlock.some(item => item.name.trim() === match[1]));
        const index = at < 0 ? -1 : draft.nodes[at].unlock.findIndex(item => item.name.trim() === match[1]);
        if (index < 0) return element('nodes');
        return element(`n${at}-thing${index}-${match[2].includes('别名') ? 'aliases' : 'name'}`);
    }
    return element('meta-name');
}

function refresh() {
    const pkg = packageOf(draft);
    const checked = checkBranch(pkg, contract);
    const summary = $('#check-summary');
    const problems = $('#problems');
    if (!touched) {
        summary.textContent = '还没开始写。先写分支的名字、作者与简介，再给第一个节点起名字、选时代与泳道。';
        summary.classList.remove('ok');
        problems.replaceChildren();
    } else if (checked.problems.length) {
        summary.textContent = `${checked.problems.length} 处还不合格。点一行就到出问题的那一栏。`;
        summary.classList.remove('ok');
        problems.replaceChildren(...checked.problems.map(problem => h('li', {},
            h('button', { type: 'button', onclick: () => locate(problem)?.focus() }, h('span', { html: icon('alert') }), problem))));
    } else {
        summary.textContent = `${pkg.nodes.length} 个节点，都合格，可以传了。`;
        summary.classList.add('ok');
        problems.replaceChildren();
    }
    // 顶上导航的「核对」那一格：常带着还有几处不合格。窄屏上核对栏排在页面最底下，写着的时候也看得见。
    const count = $('#nav-count');
    count.textContent = !touched ? '' : checked.problems.length ? `${checked.problems.length} 处` : '合格';
    count.classList.toggle('is-ok', touched && !checked.problems.length);
    count.hidden = !count.textContent;
    $('#preview-twig').innerHTML = twig(pkg.nodes, contract, { width: 300, labels: true });
    const eras = new Map();
    for (const node of pkg.nodes) if (contract.eras.some(era => era.id === node.era)) eras.set(node.era, (eras.get(node.era) ?? 0) + 1);
    $('#preview-where').textContent = eras.size
        ? '挂在 ' + [...eras].map(([era, count]) => eraName(contract, era) + (count > 1 ? `（${count} 个）` : '')).join('、')
        : '还没有选时代。';
}

// ---------- 表单 ----------

function renderMeta() {
    const meta = draft.meta;
    $('#meta').replaceChildren(
        field('分支的名字', h('input', { id: 'meta-name', value: meta.name, maxlength: LIMITS.name, required: true }), { hint: `至多 ${LIMITS.name} 个字。` }),
        field('作者', h('input', { id: 'meta-author', value: meta.author, maxlength: LIMITS.author, required: true }), { hint: `署在分支上的名字，至多 ${LIMITS.author} 个字。` }),
        field('一句话简介', h('input', { id: 'meta-summary', value: meta.summary, maxlength: LIMITS.summary, required: true }), { wide: true, hint: `至多 ${LIMITS.summary} 个字：这支分支讲的是什么。` }),
        field('说明', h('textarea', { id: 'meta-description', rows: 4 }, meta.description), { wide: true, hint: '可省。写给用的人看：怎么想出来的、适合什么样的局面。至多 8 段，每段 300 字。' }),
    );
    bind($('#meta-name'), value => { meta.name = value; });
    bind($('#meta-author'), value => { meta.author = value; });
    bind($('#meta-summary'), value => { meta.summary = value; });
    bind($('#meta-description'), value => { meta.description = value; });
}

function renderLore() {
    const host = $('#lore');
    const drop = at => {
        draft.lore.splice(at, 1);
        renderLore();
        focusAny(`lore-${Math.min(at, draft.lore.length - 1)}-keys`, 'lore-add', 'meta-name');
    };
    host.replaceChildren(
        ...draft.lore.map((item, at) => h('div', { class: 'card', id: `lore-${at}` },
            h('div', { class: 'card-head' }, h('span', { class: 'card-title', text: `第 ${at + 1} 条` }),
                h('button', { class: 'button button-sm button-quiet', type: 'button', 'aria-label': `删掉第 ${at + 1} 条`, onclick: () => drop(at) }, icon('trash'), '删掉')),
            field('触发的词', h('input', { id: `lore-${at}-keys`, value: item.keys, required: true }), { hint: '一到六个，用顿号分开，每个至少两个字。叙事写到它，这一条就被带进来。' }),
            field('正文', h('textarea', { id: `lore-${at}-text`, rows: 3, required: true }, item.text), { hint: '至多 4 段，合计 600 字。' }),
        )),
        draft.lore.length < LIMITS.lore
            ? h('button', { class: 'button button-sm', type: 'button', id: 'lore-add', onclick: () => { draft.lore.push({ keys: '', text: '' }); renderLore(); focusAny(`lore-${draft.lore.length - 1}-keys`); } }, icon('plus'), '加一条')
            : null,
    );
    draft.lore.forEach((item, at) => {
        bind($(`#lore-${at}-keys`), value => { item.keys = value; });
        bind($(`#lore-${at}-text`), value => { item.text = value; });
    });
}

// 整组节点重画。重画会换掉每一个输入框，焦点要由调用的人安排。
function renderNodes() {
    $('#nodes').replaceChildren(...draft.nodes.map((node, at) => nodeCard(at, node)));
    if (draft.nodes.length < LIMITS.nodes) {
        $('#nodes').append(h('button', { class: 'button button-sm', type: 'button', id: 'node-add', onclick: () => {
            draft.nodes.push(blankNode(draft.serial++));
            renderNodes();
            focusAny(`n${draft.nodes.length - 1}-name`);
        } }, icon('plus'), '加一个节点'));
    }
}

function nodeCard(at, node) {
    const id = suffix => `n${at}-${suffix}`;
    const era = ERAS.find(item => item.id === node.era) ?? null;
    const part = node.type === 'part';
    // 名字、编号、类型一改，别的节点的前置清单要跟着变：等焦点走到下一栏，整组重画，再把焦点还给它。
    const settle = () => setTimeout(() => {
        const active = document.activeElement?.id;
        renderNodes();
        if (active) focusAny(active);
    }, 0);

    const title = h('span', { class: 'card-title' }, `节点 ${at + 1}`, h('span', { class: 'meta', text: node.name ? ` ${node.name}` : '' }));
    const name = h('input', { id: id('name'), value: node.name, maxlength: LIMITS.name, required: true });
    bind(name, value => {
        node.name = value;
        title.querySelector('.meta').textContent = value ? ' ' + value : '';
    });
    name.addEventListener('change', settle);
    const uid = h('input', { id: id('id'), value: node.id, maxlength: 32, required: true, pattern: '[a-z0-9_]{1,32}', spellcheck: 'false' });
    bind(uid, value => { node.id = value; });
    uid.addEventListener('change', settle);

    const type = select(id('type'), Object.entries(KIND_NAMES).filter(([value]) => value !== 'mixed'), node.type);
    type.addEventListener('change', () => {
        node.type = type.value;
        // 前置要同类：换了类型，原先挂的前置就不作数了。
        node.requires = [];
        if (node.type !== 'thought') node.subtype = '';
        settle();
    });
    const subtype = node.type === 'thought' ? select(id('subtype'), contract.subtypes.map(value => [value, value]), node.subtype, '选一个小类') : null;
    if (subtype) subtype.addEventListener('change', () => { node.subtype = subtype.value; touch(); });

    const eraSelect = h('select', { id: id('era') }, h('option', { value: '', selected: node.era === '' }, '选一个时代'));
    for (const act of actOrder(contract)) {
        const within = ERAS.filter(item => item.act === act);
        if (within.length) eraSelect.append(h('optgroup', { label: contract.acts.find(item => item.id === act)?.name ?? act }, ...within.map(item => h('option', { value: item.id, selected: item.id === node.era }, item.name))));
    }
    eraSelect.addEventListener('change', () => {
        node.era = eraSelect.value;
        // 换了时代，泳道要重挑。
        node.lane = '';
        settle();
    });
    const lanes = lanesFor(node.type, era);
    if (era && !lanes.includes(node.lane)) node.lane = '';
    const laneSelect = select(id('lane'), lanes.map(code => [code, laneName(contract, code)]), node.lane,
        era ? (lanes.length ? '选一条泳道' : '这个时代没有合适的泳道') : '先选时代');
    if (!lanes.length) laneSelect.disabled = true;
    laneSelect.addEventListener('change', () => { node.lane = laneSelect.value; touch(); });

    const cost = h('input', { id: id('cost'), value: node.cost, type: 'number', min: 1, max: part ? LIMITS.partCost : LIMITS.cost, step: 1, inputmode: 'numeric', required: true });
    bind(cost, value => { node.cost = value; });
    const costHint = !era ? '先选时代。'
        : part ? `部件一般几十点进化点，至多 ${LIMITS.partCost}。`
            : `这个时代每轮的基准产出是 ${Object.entries(era.baseline ?? {}).map(([name, value]) => `${name} ${value}`).join('、')}，照着它定。`;
    const aliases = h('input', { id: id('aliases'), value: node.aliases });
    bind(aliases, value => { node.aliases = value; });
    const summary = h('input', { id: id('summary'), value: node.summary, maxlength: LIMITS.summary, required: true });
    bind(summary, value => { node.summary = value; });
    const entry = h('textarea', { id: id('entry'), rows: 4 }, node.entry);
    bind(entry, value => { node.entry = value; });

    // 效果：从这个节点所在的哪一栏词条里选一到两项，幅度两档。
    const terms = contract.terms.filter(term => term.scope === (part ? 'part' : scopeOf(era)));
    const effects = node.effects.map((effect, position) => {
        if (!terms.some(term => term.name === effect.term)) effect.term = '';
        const term = select(id(`effect${position}`), terms.map(item => [item.name, item.name + (item.kind === '百分比' ? '（%）' : '')]), effect.term,
            position ? '第二项（可省）' : '选一个词条');
        term.addEventListener('change', () => { effect.term = term.value; touch(); });
        const size = select(id(`size${position}`), [['小', '小'], ['大', '大']], effect.size);
        size.addEventListener('change', () => { effect.size = size.value; touch(); });
        return h('div', { class: 'effect' }, field(position ? '第二项' : '词条', term), field('幅度', size));
    });

    // 前置：组间全要、组内任选。一组里可以填树上原有的节点，也可以勾这支分支里的同类节点。
    const locals = draft.nodes.map((other, index) => ({ other, index })).filter(({ other, index }) => index !== at && other.type === node.type && other.name.trim());
    const groups = node.requires.map((group, gi) => h('div', { class: 'req-group' },
        h('p', { class: 'meta', id: `n${at}-req${gi}-label`, text: `第 ${gi + 1} 组（这一组里满足任意一个就行）` }),
        h('div', { class: 'stack' },
            ...group.base.map((text, bi) => {
                const input = h('input', {
                    id: bi ? `n${at}-req${gi}-${bi}` : `n${at}-req${gi}`, value: text, list: `tree-${node.type}`,
                    'aria-labelledby': `n${at}-req${gi}-label`, placeholder: '树上原有的节点：打名字或编号就能选', spellcheck: 'false',
                });
                bind(input, value => { group.base[bi] = value; });
                return input;
            }),
            group.base.length < LIMITS.group ? h('button', { class: 'button button-sm button-quiet', type: 'button', onclick: () => {
                group.base.push('');
                renderNodes();
                focusAny(`n${at}-req${gi}-${group.base.length - 1}`);
            } }, icon('plus'), '再添一个可选的') : null,
        ),
        locals.length ? h('div', { class: 'field' }, h('span', { class: 'label', text: '或者，这支分支里的同类节点' }),
            h('div', { class: 'checks' }, ...locals.map(({ other, index }) => {
                const box = h('input', { type: 'checkbox', id: `n${at}-req${gi}-local${index}`, checked: group.local.includes(other.id) });
                box.addEventListener('change', () => {
                    group.local = box.checked ? [...group.local, other.id] : group.local.filter(ref => ref !== other.id);
                    touch();
                });
                return h('label', { class: 'check', for: `n${at}-req${gi}-local${index}` }, box, `${other.name}（${other.id}）`);
            }))) : null,
        h('button', { class: 'button button-sm button-quiet', type: 'button', 'aria-label': `删掉第 ${gi + 1} 组前置`, onclick: () => {
            node.requires.splice(gi, 1);
            renderNodes();
            focusAny(`n${at}-req${Math.min(gi, node.requires.length - 1)}`, `n${at}-req-add`);
        } }, icon('trash'), '删掉这一组'),
    ));

    // 解锁出来的东西：每样有名字与详解。
    const things = node.unlock.map((thing, index) => {
        const thingName = h('input', { id: `n${at}-thing${index}-name`, value: thing.name, maxlength: LIMITS.name, required: true });
        const thingAliases = h('input', { id: `n${at}-thing${index}-aliases`, value: thing.aliases });
        const text = h('textarea', { id: `n${at}-thing${index}-text`, rows: 3, required: true }, thing.text);
        bind(thingName, value => { thing.name = value; });
        bind(thingAliases, value => { thing.aliases = value; });
        bind(text, value => { thing.text = value; });
        return h('div', { class: 'card', id: `n${at}-thing${index}` },
            h('div', { class: 'card-head' }, h('span', { class: 'card-title', text: `第 ${index + 1} 样` }),
                h('button', { class: 'button button-sm button-quiet', type: 'button', 'aria-label': `删掉第 ${index + 1} 样东西`, onclick: () => {
                    node.unlock.splice(index, 1);
                    renderNodes();
                    focusAny(`n${at}-thing${Math.min(index, node.unlock.length - 1)}-name`, `n${at}-thing-add`);
                } }, icon('trash'), '删掉')),
            field('名字', thingName, { hint: '至多 24 个字；别和树上已有的东西重名。' }),
            field('别名', thingAliases, { hint: `可省；至多 ${LIMITS.thingAliases} 个，用顿号分开。写到它也被带进来。` }),
            field('详解', text, { hint: '它是什么、长什么样、这一局里怎么来的。至多 3 段，合计 600 字。' }));
    });

    return h('fieldset', { class: 'card', id: `node-${at}` },
        h('legend', { class: 'visually-hidden', text: `节点 ${at + 1}` }),
        h('div', { class: 'card-head' }, title,
            h('button', { class: 'button button-sm button-quiet', type: 'button', 'aria-label': `删掉节点 ${at + 1}`, onclick: () => {
                draft.nodes.splice(at, 1);
                renderNodes();
                focusAny(`n${Math.min(at, draft.nodes.length - 1)}-name`, 'node-add');
            } }, icon('trash'), '删掉这个节点')),
        h('div', { class: 'grid-3' },
            field('编号', uid, { hint: '小写字母、数字与下划线；前置里用它指这个节点。' }),
            field('名字', name),
            field('类型', type),
            subtype ? field('小类', subtype) : null,
            field('时代', eraSelect),
            field('泳道', laneSelect),
            field(part ? '进化点' : '研究量', cost, { hint: costHint }),
            field('别名', aliases, { span: true, hint: `可省；至多 ${LIMITS.aliases} 个，用顿号分开。写到它，这个节点的档案也被带进来。` }),
        ),
        h('div', { class: 'stack gap' },
            h('div', { class: 'sub' },
                h('p', { class: 'sub-title', text: '效果' }),
                h('p', { class: 'note', text: part ? '六项能力里选一到两项。' : era ? `这个时代取${scopeOf(era) === 'stars' ? '星海' : '文明层'}的词条，一到两项。` : '选了时代才有词条可选。' }),
                h('div', { class: 'stack' }, ...effects)),
            h('div', { class: 'sub' },
                h('p', { class: 'sub-title', text: '前置' }),
                h('p', { class: 'note', text: '没有前置也能写。写了的：几组都要满足，一组里满足任意一个就行。' }),
                h('div', { class: 'stack' }, ...groups),
                node.requires.length < LIMITS.groups ? h('button', { class: 'button button-sm', type: 'button', id: `n${at}-req-add`, onclick: () => {
                    node.requires.push({ base: [''], local: [] });
                    renderNodes();
                    focusAny(`n${at}-req${node.requires.length - 1}`);
                } }, icon('plus'), '加一组前置') : null),
            h('div', { class: 'sub' },
                h('p', { class: 'sub-title', text: '解锁出来的东西' }),
                h('p', { class: 'note', text: `可省，至多 ${LIMITS.unlock} 样。写了就每样都要有名字与详解。` }),
                h('div', { class: 'stack' }, ...things),
                node.unlock.length < LIMITS.unlock ? h('button', { class: 'button button-sm', type: 'button', id: `n${at}-thing-add`, onclick: () => {
                    node.unlock.push({ name: '', aliases: '', text: '' });
                    renderNodes();
                    focusAny(`n${at}-thing${node.unlock.length - 1}-name`);
                } }, icon('plus'), '加一样东西') : null),
            h('div', { class: 'sub' },
                h('p', { class: 'sub-title', text: '档案正文与释义' }),
                field('释义', summary, { hint: `一句话说它是什么，至多 ${LIMITS.summary} 个字。` }),
                field('档案正文', entry, { hint: '可省。不写就按科技档案的样子自动排（释义、时代与泳道、前置、研究量、效果、解锁）；写了就整段用你的。至多 4 段，每段 200 字。' })),
        ),
    );
}

// ---------- 传到工坊 ----------

const newKey = () => [...crypto.getRandomValues(new Uint8Array(24))].map(byte => byte.toString(16).padStart(2, '0')).join('');

function renderUpload() {
    const keyInput = h('input', { id: 'key', type: 'password', value: secret, autocomplete: 'new-password', spellcheck: 'false', 'aria-describedby': 'key-hint key-error' });
    keyInput.addEventListener('input', () => {
        secret = keyInput.value;
        $('#key-error').textContent = '';
        keyInput.removeAttribute('aria-invalid');
    });
    const show = h('button', { class: 'button button-sm', type: 'button', 'aria-pressed': 'false' }, icon('eye'), '显示');
    const toggleShow = () => {
        const reveal = keyInput.type === 'password';
        keyInput.type = reveal ? 'text' : 'password';
        show.setAttribute('aria-pressed', String(reveal));
        show.replaceChildren(h('span', { html: icon(reveal ? 'hide' : 'eye') }), reveal ? '藏起来' : '显示');
    };
    show.addEventListener('click', toggleShow);
    const copy = h('button', { class: 'button button-sm', type: 'button', onclick: async () => {
        const done = await copyText(secret);
        copy.replaceChildren(h('span', { html: icon(done ? 'check' : 'copy') }), done ? '已复制' : '按 Ctrl+C 复制');
        // 浏览器不让网页写剪贴板时，把密钥选上，让使用者自己按一下复制。
        if (!done) keyInput.select();
        setTimeout(() => copy.replaceChildren(h('span', { html: icon('copy') }), '复制密钥'), done ? 2500 : 6000);
    } }, icon('copy'), '复制密钥');
    copy.hidden = true;
    const fresh = h('p', { class: 'inline-fresh', role: 'alert' });
    const make = h('button', { class: 'button button-sm', type: 'button', onclick: () => {
        secret = newKey();
        keyInput.value = secret;
        if (keyInput.type === 'password') toggleShow();
        $('#key-error').textContent = '';
        keyInput.removeAttribute('aria-invalid');
        fresh.textContent = '这是你的作者密钥：现在就复制收好。它不会保存在这个网页里，工坊只存它的散列。';
        copy.hidden = false;
    } }, icon('key'), '起一把新的');

    const target = h('input', { id: 'target', value: draft.uploaded, maxlength: 12, spellcheck: 'false', 'aria-describedby': 'target-hint target-error' });
    target.addEventListener('input', () => {
        draft.uploaded = target.value.trim().toLowerCase();
        $('#target-error').textContent = '';
        target.removeAttribute('aria-invalid');
        touch();
        // 编号一填对，就去看看工坊上这一支现在带着什么封面。
        void lookUp(draft.uploaded);
    });

    $('#upload').replaceChildren(
        h('div', { class: 'field' },
            h('label', { for: 'key', text: '作者密钥' }),
            h('div', { class: 'row key-row' }, keyInput, show, make),
            h('span', { class: 'hint', id: 'key-hint', text: '头一回上传前起一把。它是这一支归属的凭据：往后改它、撤下它都要它。' }),
            fresh,
            copy,
            h('span', { class: 'inline-error', id: 'key-error', role: 'alert' })),
        field('更新已有的分支', target, { hint: '留空就是传一支新的。填上这一支的编号、带着它原来的密钥，就是给它传新版本。编号在那一支的详情页上看得到。' }),
        h('span', { class: 'inline-error', id: 'target-error', role: 'alert' }),
    );
}

// ---------- 封面 ----------

// 选了一张图：居中裁成 16:9，出两张——封面 1600×900（至多 200 KB）与列表里用的缩略图 640×360（至多 64 KB）。
// 存不进上限就一档档降画质（先试 WebP，再试 JPEG），降到底还超就说明白。
async function takeCover(file) {
    const error = $('#cover-error');
    error.textContent = '';
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
        error.textContent = '只认 PNG、WebP、JPEG 的图片。';
        return;
    }
    const bitmap = await createImageBitmap(file).catch(() => null);
    if (!bitmap) {
        error.textContent = '这张图打不开：换一张试试。';
        return;
    }
    const shot = (width, height) => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        // 带透明通道的图垫一层工坊的底色（存成 JPEG 时透明处才不会发黑），再缩到刚好盖住整个画面，多出来的两头裁掉。
        context.fillStyle = '#0b131c';
        context.fillRect(0, 0, width, height);
        const scale = Math.max(width / bitmap.width, height / bitmap.height);
        context.drawImage(bitmap, (width - bitmap.width * scale) / 2, (height - bitmap.height * scale) / 2, bitmap.width * scale, bitmap.height * scale);
        return canvas;
    };
    const pack = (canvas, most) => {
        for (const type of ['image/webp', 'image/jpeg']) {
            for (const quality of [0.92, 0.86, 0.78, 0.68, 0.56]) {
                const url = canvas.toDataURL(type, quality);
                if ((readDataUrl(url)?.length ?? Infinity) <= most) return url;
            }
        }
        return '';
    };
    const cover = pack(shot(1600, 900), 200000);
    const thumb = pack(shot(640, 360), 64000);
    bitmap.close?.();
    if (!cover || !thumb) {
        error.textContent = '这张图压不到规定的大小以内：换一张细节少一些的试试。';
        return;
    }
    draft.cover = { cover, thumb };
    draft.dropCover = false;
    renderCover();
    touch();
}

// 工坊上那一支现在带着的封面：kept 是读回来的那一张（cover 是取图的地址，没有是 null）。
// 读的途中编号又改了，晚到的旧应答就不认了。
let kept = { id: '', cover: null };
let looking = 0;

async function lookUp(id) {
    const mine = ++looking;
    if (!ID_PATTERN.test(id)) {
        kept = { id: '', cover: null };
        renderCover();
        return;
    }
    let cover = null;
    try {
        cover = (await api(`/api/branches/${id}?count=0`)).branch?.cover ?? null;
    } catch {
        // 工坊上读不到这一支（还没有它、它被隐藏着，或者工坊暂时不在）：照样能传，只是不知道它带着什么封面。
    }
    if (mine !== looking || (kept.id === id && kept.cover?.v === cover?.v)) return;
    kept = { id, cover };
    renderCover();
}

function renderCover() {
    const error = h('span', { class: 'inline-error', id: 'cover-error', role: 'alert' });
    const input = h('input', { type: 'file', id: 'cover-file', accept: 'image/png,image/jpeg,image/webp', hidden: true });
    // 这一次选的图在前，压过工坊上那张；说了不要封面、而工坊上确实有一张可去，这一回传上去就不带了。
    const theirs = kept.id === draft.uploaded ? kept.cover : null;
    const mine = draft.cover ? { image: draft.cover.cover, thumb: draft.cover.thumb } : null;
    const dropped = !mine && draft.dropCover && Boolean(theirs);
    const shown = mine ?? (dropped ? null : theirs);
    // 左边是预览（没有配的时候画一张相框的记号），右边是选图、要不要封面与一句说明。
    const figure = art({ cover: shown, mark: 'cover' });
    figure.classList.add('cover-figure');
    const pick = h('button', { class: 'button button-sm', type: 'button', id: 'cover-pick', onclick: () => input.click() },
        icon('image'), mine ? '换一张' : theirs ? '另选一张' : '选一张图');
    const drop = shown ? h('button', { class: 'button button-sm button-quiet', type: 'button', id: 'cover-clear', onclick: () => {
        draft.cover = null;
        draft.dropCover = true;
        renderCover();
        touch();
    } }, icon('close'), '不要封面') : null;
    const keep = dropped ? h('button', { class: 'button button-sm button-quiet', type: 'button', id: 'cover-keep', onclick: () => {
        draft.dropCover = false;
        renderCover();
        touch();
    } }, icon('check'), '留着工坊上的封面') : null;
    input.addEventListener('change', () => {
        void takeCover(input.files[0]).finally(() => { input.value = ''; });
    });
    const said = dropped
        ? '这次传上去以后，这一支就不带封面了。'
        : !mine && theirs
            ? '这是工坊上这一支现在用的封面。这次不另选一张，传上去还用它。'
            : '推荐的画面是 1600×900。别的尺寸会居中裁成 16:9；带透明通道的地方垫成工坊的底色。' + (theirs ? '传上去就换掉工坊上现在那一张。' : '');
    $('#cover').replaceChildren(
        h('div', { class: 'cover-box' },
            figure,
            h('div', { class: 'stack cover-side' },
                h('div', { class: 'row' }, pick, drop, keep),
                h('p', { class: 'note', text: said }),
                error)),
        input,
    );
}

// 一栏不对：话写在那一栏底下，焦点挪过去。
function fault(id, message) {
    $(`#${id}-error`).textContent = message;
    document.getElementById(id).setAttribute('aria-invalid', 'true');
    document.getElementById(id).focus();
}

async function send() {
    touched = true;
    store();
    refresh();
    const pkg = packageOf(draft);
    if (checkBranch(pkg, contract).problems.length) return $('#check').focus();
    const key = secret.trim().toLowerCase();
    if (!KEY_PATTERN.test(key)) return fault('key', '要有一把作者密钥：点「起一把新的」，或者把收着的密钥粘进来。');
    const target = $('#target').value.trim().toLowerCase();
    if (target && !ID_PATTERN.test(target)) return fault('target', '分支的编号是 12 位小写字母与数字。');
    // 封面在传之前先照工坊收下的规矩核一遍（与服务端是同一份源码）：不合格的不白跑一趟。
    const coverProblems = draft.cover ? checkCover(draft.cover).problems : [];
    if (coverProblems.length) return notice('error', '封面传不上去', h('ul', { class: 'state-problems' }, ...coverProblems.map(problem => h('li', { text: problem }))));

    const button = $('#send-button');
    button.disabled = true;
    button.replaceChildren(h('span', { class: 'spin', 'aria-hidden': 'true' }), '正在传…');
    try {
        const reply = await api('/api/branches', { method: 'POST', body: { pkg, ...(target ? { id: target } : {}), ...(draft.cover ? { cover: draft.cover } : {}) }, key });
        draft.uploaded = reply.id;
        // 草稿里说了不要封面：工坊上原先带着的话，这一回撤下来。没说的都留着。
        let cover = reply.branch?.cover ?? null;
        let failed = false;
        if (!draft.cover && draft.dropCover && cover) {
            failed = !(await api(`/api/branches/${reply.id}/cover`, { method: 'DELETE', key }).then(() => true, () => false));
        }
        // 工坊上现在带着的那一张，应答里已经写了，不必再读一回；这次选的图用掉了，就不留在草稿里了。
        kept = { id: reply.id, cover };
        looking++;
        draft.cover = null;
        if (!failed) draft.dropCover = false;
        store();
        $('#target').value = reply.id;
        renderCover();
        notice('ok', reply.created ? '传上来了' : `换成了第 ${reply.version} 版`,
            h('p', { text: `这一支的编号是 ${reply.id}。编号和作者密钥一起收好：往后改它要这两样。` }),
            failed ? h('p', { text: '工坊上的封面这一回没能去掉：它还在。再传一次，或者过一会儿再试。' }) : null,
            h('div', { class: 'row' },
                h('a', { class: 'button button-sm', href: `/?id=${reply.id}` }, h('span', { html: icon('pin') }), '去看这一支'),
                h('button', { class: 'button button-sm', type: 'button', onclick: async event => {
                    const self = event.currentTarget;
                    self.replaceChildren(h('span', { html: icon('copy') }), (await copyText(reply.id)) ? '编号已复制' : reply.id);
                } }, h('span', { html: icon('copy') }), '复制编号')));
    } catch (error) {
        notice('error', '没有传上去',
            h('p', { text: error.message }),
            error.problems.length ? h('ul', { class: 'state-problems' }, ...error.problems.map(problem => h('li', { text: problem }))) : null,
            h('p', { text: '改好再传。写的东西都还在。' }));
    } finally {
        button.disabled = false;
        button.replaceChildren(h('span', { html: icon('upload') }), '传到工坊');
    }
}

// ---------- 从文件读进来、清空重来 ----------

const confirm = { dialog: $('#confirm'), title: $('#confirm-title'), text: $('#confirm .note'), ok: $('#confirm-clear'), action: () => {}, opener: null };
function ask(title, text, action) {
    confirm.opener = document.activeElement;
    confirm.title.textContent = title;
    confirm.text.textContent = text;
    confirm.action = action;
    confirm.dialog.showModal();
    confirm.ok.focus();
}
confirm.ok.addEventListener('click', () => {
    const action = confirm.action;
    confirm.dialog.close();
    action();
});
for (const button of confirm.dialog.querySelectorAll('[data-close]')) {
    if (button.classList.contains('icon-button')) button.innerHTML = icon('close');
    button.addEventListener('click', () => confirm.dialog.close());
}
confirm.dialog.addEventListener('close', () => confirm.opener?.focus?.());

function importFile() {
    const file = $('#import').files[0];
    $('#import').value = '';
    if (!file) return;
    const take = () => file.text().then(text => {
        let pkg;
        try {
            pkg = JSON.parse(text.replace(/^\uFEFF/, ''));
        } catch (error) {
            throw new Error('它不是一份写得完整的 JSON。');
        }
        if (!pkg || pkg.format !== 'jinhua-branch') throw new Error('它不是一支工坊分支：缺少格式标记。');
        draft = draftOf(pkg);
        touched = true;
        store();
        renderAll();
        notice('', `读进了分支「${draft.meta.name || '没有名字'}」`, h('p', { text: '接着改，或者直接传。' }));
    }).catch(error => notice('error', '这个文件读不出分支', h('p', { text: error.message })));
    if (touched && JSON.stringify(draft) !== JSON.stringify(blank())) {
        return ask('读进文件会换掉现在写的', '现在这支还没传上去的话就丢了。已经传到工坊的不受影响。', take);
    }
    take();
}

$('#import').addEventListener('change', importFile);
$('#import-button').addEventListener('click', () => $('#import').click());
$('#save-button').addEventListener('click', () => saveFile(packageOf(draft).meta.name || '未命名的分支', packageOf(draft)));
$('#send-button').addEventListener('click', send);
$('#clear-button').addEventListener('click', () => ask('清空重来？', '现在写的这一支会整个丢掉，留不住。已经传到工坊的不受影响。', () => {
    draft = blank();
    secret = '';
    touched = false;
    localStorage.removeItem(STORE);
    renderAll();
    notice('', '清空了', h('p', { text: '从头写一支。' }));
}));

// ---------- 分区导航 ----------

// 页面有几屏长：顶上贴一条分区导航，标出正写到哪一块。
// 宽屏上核对栏钉在旁边、不随页面走，不算「滚到了哪一块」；窄屏上它排在页面最底下，算。
const nav = $('#section-nav');
const links = [...nav.querySelectorAll('a')];
const parts = links.map(link => document.querySelector(link.hash));

function mark() {
    const line = nav.getBoundingClientRect().bottom + 24;
    const aside = getComputedStyle($('.editor-side')).position !== 'sticky';
    let current = parts[0];
    for (const part of parts) {
        if (!aside && part.id === 'check') continue;
        if (part.getBoundingClientRect().top <= line) current = part;
    }
    // 滚到了底：最后一块也许够不着那条线，这时候它就是正对着的一块。
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) current = aside ? parts.at(-1) : parts.at(-2);
    for (const link of links) {
        if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
    }
}

let pending = false;
function markSoon() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
        pending = false;
        mark();
    });
}
addEventListener('scroll', markSoon, { passive: true });
addEventListener('resize', markSoon);
new ResizeObserver(markSoon).observe($('#editor'));

// ---------- 画出来 ----------

function renderAll() {
    renderMeta();
    renderLore();
    renderNodes();
    renderCover();
    renderUpload();
    refresh();
    mark();
    // 这份草稿上回传过：看看工坊上那一支现在带着什么封面。
    if (ID_PATTERN.test(draft.uploaded)) void lookUp(draft.uploaded);
}

for (const mark of document.querySelectorAll('.brand-mark')) mark.innerHTML = BRAND;
$('#build').textContent = contract.build;
$('#import-button').replaceChildren(h('span', { html: icon('file') }), '从文件读进来');
$('#save-button').replaceChildren(h('span', { html: icon('download') }), '下载成分支文件');
$('#send-button').replaceChildren(h('span', { html: icon('upload') }), '传到工坊');
// 树上原有的节点，按能当哪一类的前置分成三张单子，给前置的输入框选。
for (const type of ['part', 'tech', 'thought']) {
    const fit = type === 'part'
        ? id => contract.evolution.includes(id)
        : id => BASE_LANES[type].includes(contract.nodes[id][1]);
    document.body.append(h('datalist', { id: `tree-${type}` },
        ...Object.entries(contract.nodes).filter(([id]) => fit(id)).map(([id, [name]]) => h('option', { value: `${name}｜${id}` }))));
}

renderAll();
