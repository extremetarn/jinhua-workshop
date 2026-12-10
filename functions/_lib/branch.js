// 进化科研台 · 工坊分支
//
// 创意工坊里传来传去的是一支“分支”：几个到几十个自定义的节点，挂在这棵树的某个位置上——进化的部件、科技、思想三类。
// 这里写分支的格式、校验与入树的写法。插件与服务端共用同一份源码（服务端那份由同步脚本从这里拷过去），
// 两边对“什么分支算合法”的判定不会分叉。只依赖标准库，不碰界面与网络。
//
//   契约   contractOf(目录, 全树)        这棵树对外承诺的形状：时代、泳道、效果词表、已有的节点与已有之物的名字
//   校验   checkBranch(分支包, 契约)     逐项核对；对不上的分支不能启用，也不能上传
//   入树   branchState(…)                一支分支在变量树里存的那一份（科研.$工坊 的一个条目）
//
// 分支包的写法（format 是 jinhua-branch，schema 是 1）：
//   meta   name 分支名、summary 一句话简介、description 长说明（可省）、author 作者名、contract 制作时对照的目录版本（可省）
//   lore   分支自带的条目（可省，至多 8 条）：keys 写到哪些词时带进来、text 正文
//   nodes  id 分支内的编号、name、aliases 别名（可省）、type（tech 科技 / part 进化部件 / thought 思想）、subtype（思想的小类）、
//          era 所属时代、lane 泳道、cost 研究量或进化点、requires 前置（组间全要、组内任选，写分支内的编号或树上原有的编号）、
//          effects 效果（词表里的词条：小或大）、summary 释义、entry 自定义的节点档案正文（可省）、
//          unlock 解锁出来的东西（可省）：name 名字、aliases 别名（可省）、text 它是什么

export const BRANCH_FORMAT = 'jinhua-branch';
export const BRANCH_SCHEMA = 1;
export const CONTRACT_FORMAT = 'jinhua-contract';
export const TYPE_NAMES = { tech: '科技', part: '进化部件', thought: '思想' };
export const KINDS = ['tech', 'part', 'thought', 'mixed'];
export const LIMITS = {
    nodes: 60, name: 24, summary: 120, description: 1500, author: 24,
    entry: 200, entryTotal: 800,
    unlock: 8, thing: 300, thingTotal: 600, aliases: 4, thingAliases: 3,
    lore: 8, keys: 6, key: 24, loreText: 300, loreTotal: 600,
    groups: 6, group: 6,
    cost: 200000, partCost: 2000, payload: 120000,
};
// 分支的编号：服务端发的与本机自己起的都是 12 位小写字母数字；节点的编号在分支内唯一。
export const ID_PATTERN = /^[a-z0-9]{12}$/;
const NODE_ID = /^[a-z0-9_]{1,32}$/;
// 一个树上的节点长出哪一类的东西最顺：血统线、主干、环境特化上的节点是进化部件，市政上是思想，其余是科技。
// 编辑器从它起头时用（挑前置、定新节点的类型）；节点是插件索引里的那一个（有 field，进化路线上的带 part）。
export const typeOf = node => (node?.part || ['BLOOD', 'ADAPT', 'TRUNK', 'SPECIES'].includes(node?.field) ? 'part' : node?.field === 'CIVIC' ? 'thought' : 'tech');

// 三类节点各能挂在哪：部件长在血统线或种族泳道上（定种之后只剩种族）；科技走研究类的泳道；
// 思想长在文明的市政泳道上，星海没有市政，就近归社会学。
// LANE_RULES 是这几条规矩的清单，给编辑器挑选项用；核对时照它判。
export const LANE_RULES = {
    part: { lanes: ['BLOOD', 'SPECIES'], acts: ['germination', 'prehistory'] },
    tech: { lanes: ['TECH', 'STEAM', 'DIESEL', 'ATOMIC', 'CYBER', 'WASTE', 'P', 'S', 'E', 'ME'], acts: ['civilization', 'stars', 'wasteland'] },
    thought: { lanes: ['CIVIC', 'S'], acts: ['civilization', 'stars'] },
};
const PART_LANES = LANE_RULES.part.lanes;
const PART_ACTS = LANE_RULES.part.acts;
const TECH_LANES = LANE_RULES.tech.lanes;
const TECH_ACTS = LANE_RULES.tech.acts;
const THOUGHT_LANES = LANE_RULES.thought.lanes;
const THOUGHT_ACTS = LANE_RULES.thought.acts;
// 效果词条分三栏：部件取六项能力，文明与废土取文明层，星海取星海那一栏。
const SCOPE_OF_ACT = { germination: 'civil', prehistory: 'civil', civilization: 'civil', wasteland: 'civil', stars: 'stars' };
const SCOPE_NAMES = { part: '六项能力', civil: '文明层', stars: '星海' };
const STAR_METERS = ['物理研究', '社会研究', '工程研究'];
// 文字里不许带的东西：控制字符、酒馆的宏、标签。
const CONTROL = /[\u0000-\u001f\u007f]/;
const MACRO = /\{\{|\}\}/;
const TAG = /<\s*\/?\s*[a-zA-Z!]/;

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

// 一个时代用哪一栏词条：三项研究都在的按星海算，其余看所在的幕。
export function scopeOf(era) {
    return STAR_METERS.some(name => name in (era?.baseline ?? {})) ? 'stars' : SCOPE_OF_ACT[era?.act] ?? 'civil';
}

// 一段文字合不合规矩：不带宏与标签，控制字符只容换行。合规矩返回空串，不合返回缘由。
function clean(value) {
    if (/[\u0000-\u0009\u000b\u000c\u000e-\u001f\u007f]/.test(value)) return '带着换行以外的控制字符';
    if (MACRO.test(value)) return '不能带「{{ }}」这样的宏';
    if (TAG.test(value)) return '不能带「<」这样的标签';
    return '';
}

// 一行文字：去掉首尾空白，不换行，不带宏与标签，长度在范围里。不合规矩的记一笔，返回空串；太长的截到上限。
function line(raw, limit, label, bad) {
    if (raw === undefined || raw === null || raw === '') {
        bad(`${label}：还没有写。`);
        return '';
    }
    if (typeof raw !== 'string') {
        bad(`${label}：要写成文字。`);
        return '';
    }
    const value = raw.trim();
    if (!value) bad(`${label}：还没有写。`);
    else if (value.length > limit) bad(`${label}：至多 ${limit} 个字，现在 ${value.length} 个。`);
    else if (CONTROL.test(value)) bad(`${label}：不能换行。`);
    else if (clean(value)) bad(`${label}：${clean(value)}。`);
    return value.slice(0, limit);
}

// 几段文字：可以换行，按换行拆成一段一段；每段至多 each 个字，合计至多 total 个字，至多 count 段。
// 字数不把换行算进去。没有返回空数组；合计已经超了就只报合计，不再逐段报。
function passage(raw, each, total, count, label, bad) {
    if (typeof raw !== 'string' || !raw.trim()) return [];
    const value = raw.replace(/\r/g, '').trim();
    const parts = value.split('\n').map(piece => piece.trim()).filter(Boolean);
    const size = value.replace(/\n/g, '').length;
    if (parts.length > count) bad(`${label}：至多 ${count} 段。`);
    if (size > total) {
        bad(total === each ? `${label}：至多 ${each} 个字，现在 ${size} 个。` : `${label}：合计至多 ${total} 个字，现在 ${size} 个。`);
    } else {
        if (clean(value)) bad(`${label}：${clean(value)}。`);
        const long = parts.findIndex(piece => piece.length > each);
        if (long >= 0) bad(`${label}：每一段至多 ${each} 个字，第 ${long + 1} 段太长。`);
    }
    return parts.slice(0, count);
}

// 解锁一行按顿号拆项，括号里的顿号不拆；去掉括号里的类别，留下东西的名字。
function thingsOf(text) {
    const out = [];
    let depth = 0;
    let buffer = '';
    for (const char of typeof text === 'string' ? text : '') {
        if (char === '（' || char === '(') depth++;
        else if (char === '）' || char === ')') depth--;
        if (char === '、' && depth === 0) {
            out.push(buffer.trim());
            buffer = '';
        } else buffer += char;
    }
    out.push(buffer.trim());
    return out.filter(Boolean).map(item => item.replace(/[（(].*$/, '').trim()).filter(Boolean);
}

// 这棵树对外承诺的形状。目录是卡内目录的紧凑版（插件 data/catalog.json），全树是插件 data/tech-tree.json：
// 树上已有的东西（节点解锁出来的每一样）从全树的解锁一行里认，工坊里的名字不许撞上它们。
export function contractOf(catalog, tree = null) {
    const nodes = {};
    const evolution = [];
    for (const row of catalog?.nodes ?? []) {
        nodes[row[0]] = [row[1], row[3]];
        if (row[7]?.o === 'evolution') evolution.push(row[0]);
    }
    const reserved = new Set(Object.values(nodes).map(([name]) => name));
    for (const node of tree?.nodes ?? []) for (const thing of thingsOf(node.unlock)) reserved.add(thing);
    const thought = (catalog?.vocabulary?.sprout?.types ?? []).find(item => item.id === 'thought');
    return {
        format: CONTRACT_FORMAT, schema: 1, build: String(catalog?.build ?? ''),
        acts: catalog?.acts ?? [], eras: catalog?.eras ?? [], lanes: catalog?.lanes ?? {},
        terms: catalog?.vocabulary?.terms ?? [], subtypes: thought?.subtypes ?? [],
        nodes, evolution, reserved: [...reserved].sort(),
    };
}

// 逐项核对一支分支。返回毛病清单（空数组表示合格）、规范化后的节点、自带的条目、这支分支的类型与它的几项简介。
// 规范化后的节点：id、name、aliases、type、subtype、era、lane、cost、requires、effects（幅度已是数值）、summary、entry、unlock。
export function checkBranch(pkg, contract) {
    const problems = [];
    const bad = (where, why) => problems.push(`${where}：${why}`);
    // 文字校验那两段自己把话说完整，直接记。
    const miss = text => problems.push(text);
    const result = { problems, nodes: [], lore: [], kind: '', meta: {} };
    const stop = why => { problems.push(why); return result; };
    if (!isObject(pkg) || pkg.format !== BRANCH_FORMAT) return stop('这不是一支工坊分支：缺少格式标记。');
    if (pkg.schema !== BRANCH_SCHEMA) return stop(`分支的格式版本是 ${String(pkg.schema)}，这一版只认 ${BRANCH_SCHEMA}。`);
    if (!isObject(contract) || !Array.isArray(contract.eras) || !Array.isArray(contract.terms)) return stop('还没有这棵树的契约，核对不了。');
    if (JSON.stringify(pkg).length > LIMITS.payload) bad('分支', `整支分支至多 ${LIMITS.payload / 1000} KB。`);

    const meta = isObject(pkg.meta) ? pkg.meta : {};
    const made = String(meta.contract ?? '').trim();
    if (made && !ID_PATTERN.test(made)) bad('分支', '制作时对照的目录版本写得不对。');
    result.meta = {
        name: line(meta.name, LIMITS.name, '分支的名字', miss),
        summary: line(meta.summary, LIMITS.summary, '分支的简介', miss),
        description: passage(meta.description, LIMITS.thing, LIMITS.description, 8, '分支的说明', miss).join('\n'),
        author: line(meta.author, LIMITS.author, '作者名', miss),
        contract: made,
    };

    const eras = new Map(contract.eras.map(era => [era.id, era]));
    const terms = new Map(contract.terms.map(term => [term.name, term]));
    const subtypes = contract.subtypes ?? [];
    // 报毛病时写名字：泳道写成「市政（CIVIC）」，幕写这一幕的名字。
    const laneName = code => (contract.lanes?.[code]?.name ? `${contract.lanes[code].name}（${code}）` : code);
    const actName = id => contract.acts?.find(act => act.id === id)?.name ?? id;
    // 树上已有的名字：节点，与节点解锁出来的每一样东西。这一支分支里的名字既不撞它们，也不自相重复。
    const reserved = new Set([...Object.values(contract.nodes).map(([name]) => name), ...(contract.reserved ?? [])]);
    const taken = new Set();
    const clash = name => (reserved.has(name) ? '与树上已有的东西重名' : taken.has(name) ? '在这一支分支里重复' : '');
    // 一段必写的正文：空串与没写都算还没有写，别的类型算写得不对。写了返回真。
    const missing = (raw, label) => {
        if (typeof raw === 'string' && raw.trim()) return false;
        miss(`${label}：${raw === undefined || raw === null || typeof raw === 'string' ? '还没有写' : '要写成文字'}。`);
        return true;
    };
    // 别名：可省；写了就是数组，每项两个字以上，不与自己的名字相同，不与树上已有的东西重名。
    const aliasesOf = (raw, most, own, where) => {
        if (raw === undefined || raw === null) return [];
        if (!Array.isArray(raw)) {
            bad(where, '别名要写成数组。');
            return [];
        }
        const out = [];
        if (raw.length > most) bad(where, `别名至多 ${most} 个。`);
        raw.slice(0, most).forEach((item, at) => {
            const value = line(item, LIMITS.name, `${where.replace(/[：:]$/, '')}别名的第 ${at + 1} 个`, miss);
            if (!value) return;
            if (value.length < 2) bad(where, `别名「${value}」太短：至少两个字，不然一写到就带进来。`);
            else if (value === own) bad(where, `别名「${value}」与名字相同。`);
            else if (reserved.has(value)) bad(where, `别名「${value}」与树上已有的东西重名。`);
            else if (!out.includes(value)) out.push(value);
        });
        return out;
    };

    // 分支自带的条目：写到哪些词时带进来、带进来什么。
    const lore = [];
    const rawLore = pkg.lore === undefined || pkg.lore === null ? [] : pkg.lore;
    if (!Array.isArray(rawLore)) bad('分支', '自带的条目要写成数组。');
    else if (rawLore.length > LIMITS.lore) bad('分支', `自带的条目至多 ${LIMITS.lore} 条。`);
    else rawLore.forEach((item, at) => {
        const entry = isObject(item) ? item : {};
        const spot = `第 ${at + 1} 条自带的条目`;
        const rawKeys = entry.keys ?? [];
        const keys = [];
        if (!Array.isArray(rawKeys)) bad(spot, '触发它的词要写成数组。');
        else {
            if (rawKeys.length > LIMITS.keys) bad(spot, `触发它的词至多 ${LIMITS.keys} 个。`);
            if (!rawKeys.length) bad(spot, '至少要有一个触发它的词。');
            rawKeys.slice(0, LIMITS.keys).forEach((key, position) => {
                const value = line(key, LIMITS.key, `${spot}的第 ${position + 1} 个词`, miss);
                if (!value) return;
                if (value.length < 2) bad(spot, `「${value}」太短：触发的词至少两个字，不然一写到就带进来。`);
                else if (reserved.has(value)) bad(spot, `「${value}」是树上已有的东西的名字，不能拿来当触发的词。`);
                else if (!keys.includes(value)) keys.push(value);
            });
        }
        const text = missing(entry.text, `${spot}的正文`) ? '' : passage(entry.text, LIMITS.loreText, LIMITS.loreTotal, 4, `${spot}的正文`, miss).join('\n');
        if (keys.length && text) lore.push({ keys, text });
    });
    result.lore = lore;

    if (!Array.isArray(pkg.nodes) || !pkg.nodes.length) {
        bad('分支', '至少要有一个节点。');
        return result;
    }
    if (pkg.nodes.length > LIMITS.nodes) bad('分支', `至多 ${LIMITS.nodes} 个节点，现在 ${pkg.nodes.length} 个。`);
    const nodes = result.nodes;
    const local = new Map();

    pkg.nodes.slice(0, LIMITS.nodes).forEach((raw, position) => {
        const label = `第 ${position + 1} 个节点`;
        if (!isObject(raw)) return bad(label, '不是一个对象。');
        const id = String(raw.id ?? '');
        // 报毛病时编号只写前 32 位：写错的长串不该把整条消息撑开。
        const shown = id.length > 32 ? id.slice(0, 32) + '…' : (id || '没有编号');
        if (!NODE_ID.test(id)) return bad(`${label}（${shown}）`, '编号只能是 1 到 32 位小写字母、数字与下划线。');
        if (local.has(id)) return bad(`${label}（${shown}）`, `编号「${shown}」重复。`);
        const name = line(raw.name, LIMITS.name, `${label}的名字`, miss);
        const where = name ? `节点「${name}」` : label;
        const fault = name && clash(name);
        if (fault) bad(where, `名字「${name}」${fault}。`);
        else if (name) taken.add(name);
        const type = TYPE_NAMES[raw.type] ? raw.type : '';
        if (!type) bad(where, '类型只能是 科技（tech）、进化部件（part）、思想（thought）之一。');

        const subtype = String(raw.subtype ?? '').trim();
        if (type === 'thought') {
            if (!subtypes.includes(subtype)) bad(where, `思想要标小类，只能是${subtypes.join('、')}之一。`);
        } else if (subtype) {
            bad(where, '只有思想类才写小类。');
        }

        const era = eras.get(String(raw.era ?? ''));
        if (!era) bad(where, `「${String(raw.era ?? '')}」不是这棵树上的时代。`);
        else if (era.kind === 'ascension') bad(where, '飞升是这一局的终点，不能挂东西。');
        const lane = String(raw.lane ?? '');
        // 泳道不在这个时代的范围里时只报这一条：去处不对是它唯一的毛病。
        const scoped = !!era && (era.scope ?? []).includes(lane);
        if (era && !scoped) bad(where, `「${laneName(lane)}」不在${era.name}的科技范围里。`);

        // 三类节点各归各的地方：所属的幕、泳道、花费的上限、效果取哪一栏词条。飞升已经另报，不再多说。
        const scope = type === 'part' ? 'part' : scopeOf(era);
        let most = LIMITS.cost;
        if (type && era && era.kind !== 'ascension') {
            if (type === 'part') {
                if (scoped && !PART_LANES.includes(lane)) bad(where, `进化的部件只能放在${PART_LANES.map(laneName).join('或')}泳道上。`);
                else if (scoped && !PART_ACTS.includes(era.act) && lane !== 'SPECIES') bad(where, `定种之后，部件只长在${laneName('SPECIES')}泳道上。`);
                most = LIMITS.partCost;
            } else if (type === 'tech') {
                if (!TECH_ACTS.includes(era.act)) bad(where, `科技类的节点要放在${TECH_ACTS.map(actName).join('、')}三幕。`);
                else if (scoped && !TECH_LANES.includes(lane)) bad(where, '科技类的节点要放在研究类的泳道上。');
            } else if (!THOUGHT_ACTS.includes(era.act)) {
                bad(where, `思想类的节点只能放在${actName('civilization')}，或${actName('stars')}的${laneName('S')}泳道上。`);
            } else if (scoped && !THOUGHT_LANES.includes(lane)) {
                bad(where, era.act === 'stars' ? `星海里思想类的节点只能放在${laneName('S')}泳道上。` : `思想类的节点只能放在${laneName('CIVIC')}泳道上。`);
            }
        }
        let cost = 0;
        if (!Number.isInteger(raw.cost) || raw.cost <= 0 || raw.cost > most) {
            const base = type === 'part' ? '部件一般几十点进化点' : `这个时代每年的基准产出是 ${Object.entries(era?.baseline ?? {}).map(([name, value]) => `${name} ${value}`).join('、') || '—'}`;
            bad(where, `研究量要写 1 到 ${most.toLocaleString('en-US')} 的整数（${base}）。`);
        } else {
            cost = raw.cost;
        }

        // 前置：组间全要、组内任选。这里只认形状，去向与类型等全部节点读完再核。
        const requires = [];
        if (raw.requires !== undefined && raw.requires !== null) {
            if (!Array.isArray(raw.requires) || raw.requires.length > LIMITS.groups) bad(where, `前置至多 ${LIMITS.groups} 组，每组是一个数组。`);
            else {
                raw.requires.forEach((group, at) => {
                    if (!Array.isArray(group) || !group.length || group.length > LIMITS.group) return bad(where, `第 ${at + 1} 组前置要写 1 到 ${LIMITS.group} 个编号。`);
                    const members = group.map(member => String(member));
                    if (members.some(member => !member.trim())) return bad(where, `第 ${at + 1} 组前置里有空的编号。`);
                    if (new Set(members).size !== members.length) bad(where, `第 ${at + 1} 组前置里有重复的编号。`);
                    requires.push(members);
                });
            }
        }

        // 效果：一到两项，词条在词表里、属于这一栏，幅度取词表给的两档。
        const effects = {};
        const entries = isObject(raw.effects) ? Object.entries(raw.effects) : [];
        if (!entries.length || entries.length > 2) bad(where, '效果要从效果词表里选一到两项。');
        for (const [term, value] of entries) {
            const spec = terms.get(term);
            if (!spec) bad(where, `「${term}」不在效果词表里。`);
            else if (spec.scope !== scope) bad(where, `「${term}」要换成一栏的词条：这里取${SCOPE_NAMES[scope]}的。`);
            else {
                const sizes = (spec.sizes ?? []).map(Number);
                const size = value === '小' ? sizes[0] : value === '大' ? sizes[1] : value;
                if (typeof size !== 'number' || !sizes.includes(size)) bad(where, `「${term}」的幅度只能写 小 或 大。`);
                else effects[term] = size;
            }
        }

        const node = {
            id, name, type, subtype: type === 'thought' ? subtype : '', era: era?.id ?? '', lane, cost, requires, effects,
            summary: line(raw.summary, LIMITS.summary, `${where}的释义`, miss),
            aliases: aliasesOf(raw.aliases, LIMITS.aliases, name, where),
            entry: passage(raw.entry, LIMITS.entry, LIMITS.entryTotal, LIMITS.entryTotal / LIMITS.entry, `${where}的档案正文`, miss).join('\n'),
            unlock: [],
        };
        if (raw.entry !== undefined && raw.entry !== null && typeof raw.entry !== 'string') bad(where, '档案正文要写成文字。');
        // 解锁出来的东西：每样有名字与详解，写到它的名字时详解会被带进叙事。可以不写，写了就每样都要说清它是什么。
        const rawUnlock = raw.unlock ?? [];
        if (!Array.isArray(rawUnlock)) bad(where, '解锁出来的东西要写成数组。');
        else if (rawUnlock.length > LIMITS.unlock) bad(where, `解锁出来的东西至多 ${LIMITS.unlock} 样。`);
        else rawUnlock.forEach((item, at) => {
            const thing = isObject(item) ? item : {};
            const spot = `${where}解锁的第 ${at + 1} 样`;
            if (!isObject(item)) return bad(spot, '要写成对象：名字、它是什么。');
            const thingName = line(thing.name, LIMITS.name, `${spot}的名字`, miss);
            const clashWith = thingName && clash(thingName);
            if (clashWith) bad(`「${thingName}」`, clashWith + '。');
            const text = missing(thing.text, `${spot}的详解`) ? '' : passage(thing.text, LIMITS.thing, LIMITS.thingTotal, 3, `${spot}的详解`, miss).join('\n');
            if (thingName && text && !clashWith) {
                taken.add(thingName);
                node.unlock.push({ name: thingName, aliases: aliasesOf(thing.aliases, LIMITS.thingAliases, thingName, `「${thingName}」`), text });
            }
        });
        local.set(id, node);
        nodes.push(node);
    });

    // 前置的去向：分支里的节点要同类，树上原有的节点要挂得对类型；指不到的、对不上的划掉，不能指回自己。
    for (const node of nodes) {
        const where = node.name ? `节点「${node.name}」` : `节点「${node.id}」`;
        node.requires = node.requires
            .map(group => group.filter(ref => {
                if (ref === node.id) {
                    bad(where, '前置不能指回自己。');
                    return false;
                }
                const parent = local.get(ref);
                if (parent) {
                    if (parent.type !== node.type) bad(where, `前置「${parent.name || ref}」是${TYPE_NAMES[parent.type] || '别类'}，类型对不上。`);
                    return true;
                }
                const base = contract.nodes[ref];
                if (!base) {
                    bad(where, `前置「${ref}」既不在分支里，也不在树上。`);
                    return false;
                }
                const fits = node.type === 'part' ? contract.evolution.includes(ref) : node.type === 'tech' ? TECH_LANES.includes(base[1]) : THOUGHT_LANES.includes(base[1]);
                if (!fits) bad(where, `「${base[0]}」不能当前置：${{ part: '要血统线、主干或环境特化上的部件', tech: '要研究类的节点', thought: '要市政或社会学的节点' }[node.type] ?? '类型对不上'}。`);
                return fits;
            }))
            .filter(group => group.length);
    }
    // 前置不能绕成环：顺着分支内的前置往下走，走回还在路上的那一个就是环，把这一条边划掉。
    const color = new Map();
    const walk = node => {
        color.set(node.id, 1);
        node.requires = node.requires
            .map(group => group.filter(ref => {
                if (color.get(ref) !== 1) return true;
                bad(node.name ? `节点「${node.name}」` : `节点「${node.id}」`, '前置绕成了一圈。');
                return false;
            }))
            .filter(group => group.length);
        for (const ref of node.requires.flat()) if (local.has(ref) && color.get(ref) !== 2) walk(local.get(ref));
        color.set(node.id, 2);
    };
    nodes.forEach(node => { if (color.get(node.id) !== 2) walk(node); });

    const kinds = new Set(nodes.map(node => node.type));
    result.kind = kinds.size === 1 ? [...kinds][0] : kinds.size ? 'mixed' : '';
    result.problems = [...new Set(problems)];
    return result;
}

// 一支分支在变量树里存的那一份。节点写成与卡内目录同一个写法的行，编号换成 ws-分支编号-节点编号，
// 分支内的前置也跟着换。目录那一包的单字母键各有各的意思，工坊自己的几样收在 ws 里；效果 e 与目录同一个写法。
// checked 是 checkBranch 的结果。
export function branchState(id, version, checked) {
    const prefix = `ws-${id}-`;
    const inside = new Set(checked.nodes.map(node => node.id));
    return {
        名: checked.meta.name, 版本: version, 作者: checked.meta.author, 类型: checked.kind,
        简介: checked.meta.summary, 说明: checked.meta.description,
        条目: checked.lore.map(item => ({ 键: [...item.keys], 文: item.text })),
        节点: checked.nodes.map(node => [
            prefix + node.id, node.name, node.era, node.lane, null, node.cost,
            node.requires.map(group => group.map(ref => (inside.has(ref) ? prefix + ref : ref))),
            {
                o: 'workshop', e: node.effects,
                ws: {
                    w: id, k: node.type, b: node.subtype, a: node.aliases, t: node.summary, x: node.entry,
                    d: node.unlock.map(thing => [thing.name, thing.aliases, thing.text]),
                },
            },
        ]),
    };
}
