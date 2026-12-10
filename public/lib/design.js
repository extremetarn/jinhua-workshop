// 进化科研台 · 设计与组件
//
// 创意工坊里传来传去的另两样东西：一件自定义的「组件」与一件完整的「设计」。设计器里挑出来的东西存在这里、传上工坊、
// 别人收进设计库，用的都是这两种包。这里写包的格式、校验，以及编入这一局之前要用到的几样算法（它要哪些节点、
// 种族的样貌写成什么字、一件设计怎么列成读得懂的几行）。插件与服务端共用同一份源码（服务端那份由同步脚本从这里拷过去），
// 只依赖标准库，不碰界面与网络。
//
//   组件   checkComponent(组件包, 语境)   逐项核对，返回毛病清单与规范化后的组件
//   设计   checkDesign(设计包, 语境)      同上
//   存档   packageOfComponent / packageOfDesign   核对过的那一件存下来的样子：只留认得的字段，工坊与设计库里存的都是它
//   门槛   needsOf / unmetOf              这一件设计编入这一局要哪些节点，还缺哪些
//   样貌   lookOf                          一件种族设计写进 种族.样貌 的那一份
//   列表   linesOf                         一件设计逐个部位、逐条颜色、逐栏文字列成的几行
//   加成   effectsOf                       一件奇观或巨构设计的加成逐项列成的几行（词条、幅度、折成的百分比）
//   封面   readImage / readDataUrl / checkCover   传上工坊的封面：认得出是哪一种图、多大，拦下过大与认不出的
//
// 组件包的写法（format 是 jinhua-component， schema 是 1）：
//   meta       name 名字、summary 一句话简介、author 作者名
//   component  id 编号、designer 属于哪件设计器、slot 用在哪一个部位（舰装是它所属的系统）、
//              requires 需要的节点（树上的，或这一局长出来的新枝 枝N）、
//              equipment 舰装才有（类别、负载、散热、负载上限增量、原创设定）
//
// 设计包的写法（format 是 jinhua-design， schema 是 1）：
//   meta    name 名字（舰船是舰级名称；奇观与巨构自拟题目时就是它的名字）、summary 一句话简介（可省）、
//           description 整体说明（奇观与巨构必写）、author 作者名、contract 制作时对照的目录版本（可省）
//   design  designer、subject 题目（已知的奇观、巨构的名字；自拟留空）、unlock 解锁它的节点（可省）、
//           slots 各部位选的样式（样式编号、用到的组件的编号，或 default 回到默认的样子）、
//           colors 各条颜色通道的颜色名（每条一到三个）、text 各设计器自己的文字栏、customs 用到的组件（整份带上）；
//           奇观与巨构另有 effects 加成（一项一项：term 词条、size 幅度），舰船另有 hull 舰体，parts 是舰装行
//
// 各件设计器的重点不同：种族重在生物特征，建筑重在风格，节日重在时日、来历与习俗，奇观与巨构重在整体说明与加成。
// 奇观与巨构的加成从效果词表里百分比型的词条里选（产出与增速），幅度三档；编入这一局之后并进文明层的修正，
// 所以一定要有门槛（写明 unlock，或选一个已知题目）。
//
// 语境 ctx 是核对要对着的三样东西：contract（这棵树的契约）、designers（设计器定义 data/designers.json）、
// ships（舰装索引 data/ship-index.json）。

export const DESIGN_FORMAT = 'jinhua-design';
export const DESIGN_SCHEMA = 1;
export const COMPONENT_FORMAT = 'jinhua-component';
export const COMPONENT_SCHEMA = 1;
export const DESIGNER_NAMES = { species: '种族', building: '建筑', wonder: '奇观', festival: '节日', megastructure: '巨构', ship: '舰船' };
export const KIND_NAMES = { branch: '分支', component: '组件', design: '设计' };
export const LIMITS = {
    name: 24, shipName: 48, componentName: 24, equipmentName: 80, summary: 120, description: 1500, author: 24,
    customs: 24, shipParts: 200, requires: 12, payload: 200000,
    quantity: 9999, stat: 9999, effect: 600, text: 120, colors: 3, colorName: 8,
};
// 工坊发的编号：12 位小写字母数字。组件的编号：小写字母、数字与连字符，至多 40 位。
export const ID_PATTERN = /^[a-z0-9]{12}$/;
export const LOCAL_ID = /^[a-z0-9][a-z0-9-]{0,39}$/;
// 这一局长出来的新枝：枝N。
const SPROUT = /^枝\d{1,4}$/;
const STAT_NAMES = { load: '负载', heat: '散热', capacity: '负载上限增量' };
// 舰装所属的系统：与舰船设计器（ship-model.mjs 的 EQUIPMENT_TYPES）同一套叫法。
const SHIP_SLOTS = { power: '供能', weapon: '武器', armor: '装甲', shield: '护盾', device: '设备' };
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const DESIGNER_LIST = Object.entries(DESIGNER_NAMES).map(([id, name]) => `${name}（${id}）`).join('、');

// ---------- 文字 ----------
// 与分支的校验（branch.mjs）是同一套规矩：文字里不带控制字符、酒馆的宏与标签。那边的不导出，这里照抄一份。

const MACRO = /\{\{|\}\}/;
const TAG = /<\s*\/?\s*[a-zA-Z!]/;

function clean(value) {
    if (/[\u0000-\u0009\u000b\u000c\u000e-\u001f\u007f]/.test(value)) return '带着换行以外的控制字符';
    if (MACRO.test(value)) return '不能带「{{ }}」这样的宏';
    if (TAG.test(value)) return '不能带「<」这样的标签';
    return '';
}

// 一段文字：可省时省了返回空串；写了就去掉首尾空白、不换行、不带宏与标签、不超过上限。不合规矩的记一笔并返回空串。
function line(raw, limit, label, bad, optional = false) {
    if (raw === undefined || raw === null || raw === '') {
        if (!optional) bad(`${label}：还没有写。`);
        return '';
    }
    if (typeof raw !== 'string') {
        bad(`${label}：要写成文字。`);
        return '';
    }
    const value = raw.trim();
    if (!value) bad(`${label}：还没有写。`);
    else if (value.length > limit) bad(`${label}：至多 ${limit} 个字，现在 ${value.length} 个。`);
    else if (/[\r\n]/.test(value)) bad(`${label}：不能换行。`);
    else if (clean(value)) bad(`${label}：${clean(value)}。`);
    return value.slice(0, limit);
}

// 几段文字：可以换行，每段至多 each 个字，合计至多 total 个字。可省时省了返回空串；必写的省了记一笔。
function passage(raw, each, total, label, bad, optional = true) {
    if (raw === undefined || raw === null || (typeof raw === 'string' && !raw.trim())) {
        if (!optional) bad(`${label}：还没有写。`);
        return '';
    }
    if (typeof raw !== 'string') {
        bad(`${label}：要写成文字。`);
        return '';
    }
    const value = raw.replace(/\r/g, '').trim();
    const parts = value.split('\n').map(piece => piece.trim()).filter(Boolean);
    const size = value.replace(/\n/g, '').length;
    if (size > total) bad(`${label}：合计至多 ${total} 个字，现在 ${size} 个。`);
    else if (clean(value)) bad(`${label}：${clean(value)}。`);
    else {
        const long = parts.findIndex(piece => piece.length > each);
        if (long >= 0) bad(`${label}：每一段至多 ${each} 个字，第 ${long + 1} 段太长。`);
    }
    return parts.slice(0, 24).join('\n');
}

// ---------- 语境 ----------

export function designerOf(ctx, id) {
    return (ctx?.designers?.designers ?? []).find(item => item.id === id) ?? null;
}

function slotOf(designer, id) {
    return (designer?.slots ?? []).find(slot => slot.id === id) ?? null;
}

function styleOf(slot, styleId) {
    return (slot?.styles ?? []).find(style => style.id === styleId) ?? null;
}

// 一个节点指的是什么：树上的节点，或这一局的新枝。返回它的名字，指不到返回空串。
function nodeName(ctx, ref) {
    if (SPROUT.test(ref)) return ref;
    return ctx?.contract?.nodes?.[ref]?.[0] ?? '';
}

const nodeOk = (ctx, ref) => typeof ref === 'string' && (Object.hasOwn(ctx?.contract?.nodes ?? {}, ref) || SPROUT.test(ref));

function readNode(raw, label, why, bad, ctx) {
    if (typeof raw !== 'string' || raw.length > 32) {
        if (raw !== undefined && raw !== null && raw !== '') bad(label, `${why}要写成编号。`);
        return '';
    }
    if (!raw) return '';
    if (!nodeOk(ctx, raw)) {
        bad(label, `「${raw}」既不是树上的节点，也不是这一局的新枝（枝N）。`);
        return '';
    }
    return raw;
}

function requiresOf(raw, label, bad, ctx) {
    if (raw === undefined || raw === null) return [];
    if (!Array.isArray(raw)) {
        bad(label, '需要的节点要写成数组。');
        return [];
    }
    if (raw.length > LIMITS.requires) bad(label, `需要的节点至多 ${LIMITS.requires} 个。`);
    const out = [];
    for (const ref of raw.slice(0, LIMITS.requires)) {
        if (typeof ref !== 'string' || ref.length > 32) {
            bad(label, '需要的节点要写成编号。');
            continue;
        }
        if (!nodeOk(ctx, ref)) bad(label, `「${ref.slice(0, 32)}」既不是树上的节点，也不是这一局的新枝（枝N）。`);
        else if (!out.includes(ref)) out.push(ref);
    }
    return out;
}

// ---------- 组件 ----------

// 读一件组件：独立传的与设计里带的同一个读法。不合规矩的记一笔；设计器都不认得时返回 null。
function readComponent(raw, ctx, bad, label) {
    if (!isObject(raw)) {
        bad(label, '组件要写成对象。');
        return null;
    }
    const designer = designerOf(ctx, raw.designer);
    if (!designer) {
        bad(label, `设计器只能是${DESIGNER_LIST}之一。`);
        return null;
    }
    const ship = designer.id === 'ship';
    const id = typeof raw.id === 'string' ? raw.id : '';
    if (!LOCAL_ID.test(id)) bad(label, '编号只能是 1 到 40 位小写字母、数字与连字符，并以字母或数字起头。');
    const name = line(raw.name, ship ? LIMITS.equipmentName : LIMITS.componentName, `${label}的名字`, bad);
    const summary = line(raw.summary, LIMITS.summary, `${label}的简介`, bad, true);
    if (ship && name && /^\/.*\/[a-z]*$/iu.test(name)) bad(`${label}的名字`, '不能写成斜杠围起来的样子。');

    // 用在哪：舰装是它所属的系统；其余是该设计器里的一个部位。
    const slot = String(raw.slot ?? '');
    let equipment = null;
    if (ship) {
        const categories = ctx?.ships?.categories ?? [];
        if (!categories.includes(slot)) bad(label, `舰装的类别只能是${categories.join('、')}。`);
        const gear = isObject(raw.equipment) ? raw.equipment : {};
        const stats = {};
        for (const field of ['load', 'heat', 'capacity']) {
            const value = gear[field];
            if (!Number.isInteger(value) || value < 0 || value > LIMITS.stat) bad(label, `${STAT_NAMES[field]}要是 0 到 ${LIMITS.stat} 的整数。`);
            else stats[field] = value;
        }
        equipment = { category: slot, ...stats, effect: passage(gear.effect, LIMITS.effect, LIMITS.effect, `${label}的原创设定`, bad) };
    } else if (!slotOf(designer, slot)) {
        bad(label, `「${slot || '（空）'}」不是${designer.name}设计器里的部位。`);
    }
    return { id, name, summary, designer: designer.id, slot, requires: requiresOf(raw.requires, label, bad, ctx), equipment };
}

// 逐项核对一件组件。返回毛病清单（空数组表示合格）、规范化后的组件与它的几项简介。
export function checkComponent(pkg, ctx) {
    const problems = [];
    // 记一笔：写成「位置：缘由」；文字栏那几句已经是整句，原样记。
    const bad = (where, why) => problems.push(why === undefined ? where : `${where}：${why}`);
    const result = { problems, component: null, meta: {} };
    const stop = why => { problems.push(why); return result; };
    if (!isObject(pkg) || pkg.format !== COMPONENT_FORMAT) return stop('这不是一件工坊组件：缺少格式标记。');
    if (pkg.schema !== COMPONENT_SCHEMA) return stop(`组件的格式版本是 ${String(pkg.schema)}，这一版只认 ${COMPONENT_SCHEMA}。`);
    if (!isObject(ctx?.designers)) return stop('还没有设计器定义，核对不了。');
    if (JSON.stringify(pkg).length > LIMITS.payload) bad('组件', `整件组件至多 ${LIMITS.payload / 1000} KB。`);
    const meta = isObject(pkg.meta) ? pkg.meta : {};
    if (!isObject(pkg.component)) return stop('组件包里没有组件。');
    const author = line(meta.author, LIMITS.author, '作者名', bad);
    // 独立传的组件，名字与简介写在 meta 里；设计里带的写在组件自己身上。
    const component = readComponent({ ...pkg.component, name: pkg.component.name ?? meta.name, summary: pkg.component.summary ?? meta.summary }, ctx, bad, '组件');
    if (!component) return result;
    const designer = designerOf(ctx, component.designer);
    result.meta = { name: component.name, summary: component.summary, author };
    result.component = { ...component, designerName: designer.name, slotName: component.designer === 'ship' ? SHIP_SLOTS[component.slot] ?? component.slot : slotOf(designer, component.slot)?.name ?? component.slot };
    result.problems = [...new Set(problems)];
    return result;
}

// ---------- 设计 ----------

// 逐项核对一件设计。返回毛病清单（空数组表示合格）、规范化后的设计、它的几项简介与所属的设计器。
export function checkDesign(pkg, ctx) {
    const problems = [];
    // 记一笔：写成「位置：缘由」；文字栏那几句已经是整句，原样记。
    const bad = (where, why) => problems.push(why === undefined ? where : `${where}：${why}`);
    const result = { problems, design: null, meta: {}, designer: null };
    const stop = why => { problems.push(why); return finish(result, problems); };
    if (!isObject(pkg) || pkg.format !== DESIGN_FORMAT) return stop('这不是一件工坊设计：缺少格式标记。');
    if (pkg.schema !== DESIGN_SCHEMA) return stop(`设计的格式版本是 ${String(pkg.schema)}，这一版只认 ${DESIGN_SCHEMA}。`);
    if (!isObject(pkg.design)) return stop('设计包里没有设计。');
    if (!isObject(ctx?.designers)) return stop('还没有设计器定义，核对不了。');
    if (JSON.stringify(pkg).length > LIMITS.payload) bad('设计', `整件设计至多 ${LIMITS.payload / 1000} KB。`);

    const raw = pkg.design;
    const designer = designerOf(ctx, raw.designer);
    if (!designer) return stop(`设计器只能是${DESIGNER_LIST}之一。`);
    const ship = designer.id === 'ship';
    result.designer = designer;
    const meta = isObject(pkg.meta) ? pkg.meta : {};
    const made = String(meta.contract ?? '').trim();
    if (made && !ID_PATTERN.test(made)) bad('设计', '制作时对照的目录版本写得不对。');
    const name = line(meta.name, ship ? LIMITS.shipName : LIMITS.name, ship ? '舰级名称' : '名字', bad);
    const where = name ? `「${name}」` : '设计';
    result.meta = {
        name,
        summary: line(meta.summary, LIMITS.summary, '简介', bad, true),
        // 整体说明：奇观与巨构的重点，必写；其余设计器可省。
        description: passage(meta.description, LIMITS.text, LIMITS.description, designer.description ? `${where}的整体说明` : '说明', bad, !designer.description),
        author: line(meta.author, LIMITS.author, '作者名', bad),
        contract: made,
    };

    // 用到的组件：整份带上，编号互不重复。
    const customs = [];
    const byId = new Map();
    const rawCustoms = raw.customs === undefined || raw.customs === null ? [] : raw.customs;
    if (!Array.isArray(rawCustoms)) bad(where, '用到的组件要写成数组。');
    else {
        if (rawCustoms.length > LIMITS.customs) bad(where, `用到的组件至多 ${LIMITS.customs} 件。`);
        rawCustoms.slice(0, LIMITS.customs).forEach((item, at) => {
            const component = readComponent(item, ctx, bad, `第 ${at + 1} 件用到的组件`);
            if (!component) return;
            if (byId.has(component.id)) bad(`第 ${at + 1} 件用到的组件`, '编号与前面的一件重复。');
            else if (ship !== (component.designer === 'ship')) bad(`第 ${at + 1} 件用到的组件`, ship ? '舰船设计里带的组件只能是舰装。' : '这里带的组件不能是舰装。');
            else {
                byId.set(component.id, component);
                customs.push(component);
            }
        });
    }

    // 解锁它的节点。
    const unlock = readNode(raw.unlock, where, '解锁它的节点', bad, ctx);

    if (ship) {
        result.design = readShip(raw, customs, byId, result.meta.name, unlock, ctx, bad, where);
        return finish(result, problems);
    }

    // 题目：有题目的设计器里，要么是已知的题目，要么留空自拟（自拟时名字就是它的名字）；没有题目的设计器不写这一栏。
    const subject = String(raw.subject ?? '').trim();
    if (subject) {
        if (!designer.subjects.length) bad(where, `${designer.name}设计器没有题目，这一栏要留空。`);
        else if (!designer.subjects.some(item => item.name === subject)) bad(where, `「${subject}」不是${designer.name}设计器的题目；自拟的题目这一栏留空。`);
    }

    // 各部位选的样式：定义里的样式、用到的组件顶替，或 default 回到默认的样子。必选的部位不能空着。
    const slots = {};
    for (const [key, value] of Object.entries(isObject(raw.slots) ? raw.slots : {})) {
        const slot = slotOf(designer, key);
        if (!slot) {
            bad(where, `${designer.name}设计器里没有「${key}」这个部位。`);
            continue;
        }
        if (value === '' || value === undefined || value === null) continue;
        if (value === 'default') {
            slots[key] = 'default';
            continue;
        }
        if (typeof value !== 'string') {
            bad(where, `「${slot.name}」选的样式要写成编号。`);
            continue;
        }
        const custom = byId.get(value);
        if (custom) {
            if (custom.slot !== slot.id) bad(where, `组件「${custom.name || value}」不能用在「${slot.name}」上：它是用在别的部位上的。`);
            else slots[key] = value;
            continue;
        }
        const style = styleOf(slot, value);
        // 写着任选的父样式不直接选：选的是它的子样式。
        const parentOnly = style && !style.parent && slot.styles.some(item => item.parent === value);
        if (!style || parentOnly) bad(where, `「${value}」不是「${slot.name}」里能选的样式。`);
        else slots[key] = value;
    }
    for (const slot of designer.slots) {
        if (!slot.optional && !(slot.id in slots)) bad(where, `「${slot.name}」还没有选。`);
    }

    // 颜色：每条通道一至三个颜色名，都要在这条通道的颜色表里。
    const colors = {};
    for (const [key, value] of Object.entries(isObject(raw.colors) ? raw.colors : {})) {
        const channel = designer.channels.find(item => item.id === key);
        if (!channel) {
            bad(where, `${designer.name}设计器里没有「${key}」这条颜色通道。`);
            continue;
        }
        const names = Array.isArray(value) ? value : [value];
        if (!names.length) continue;
        if (names.length > LIMITS.colors) bad(where, `「${channel.name}」至多选 ${LIMITS.colors} 个颜色。`);
        const kept = [];
        for (const name of names.slice(0, LIMITS.colors)) {
            if (typeof name !== 'string' || !name.trim() || name.trim().length > LIMITS.colorName) bad(where, `「${channel.name}」的颜色「${String(name).slice(0, 12)}」要是不超过 ${LIMITS.colorName} 个字的颜色名。`);
            else if (!(designer.colors[channel.id] ?? []).includes(name.trim())) bad(where, `「${channel.name}」的颜色表里没有「${name.trim()}」。`);
            else if (!kept.includes(name.trim())) kept.push(name.trim());
        }
        if (kept.length) colors[key] = kept;
    }

    // 各设计器自己的文字栏：标了必写的不能空着，整栏没写也一样报。
    const text = {};
    const writtenText = isObject(raw.text) ? raw.text : {};
    for (const [key, value] of Object.entries(writtenText)) {
        const field = designer.text.find(item => item.id === key);
        if (!field) bad(where, `${designer.name}设计器里没有「${key}」这一栏文字。`);
        else {
            const written = line(value, Math.min(field.max, LIMITS.text), field.required ? `${where}的${field.name}` : field.name, bad, !field.required);
            if (written) text[key] = written;
        }
    }
    for (const field of designer.text) {
        if (field.required && !(field.id in writtenText)) bad(`${where}的${field.name}：还没有写。`);
    }

    // 加成：奇观与巨构才有。词条取设计器给出的那一张表，一项一个词条、不重复，幅度三档；项数与合计都有上限。
    const effects = [];
    if (designer.effects) {
        const table = designer.effects;
        if (!Array.isArray(raw.effects)) bad(where, '加成要写成数组：一项一项，每项写着词条与幅度。');
        else {
            if (!raw.effects.length) bad(where, '还没有写加成：至少一项。');
            if (raw.effects.length > table.max) bad(where, `加成至多 ${table.max} 项。`);
            const seen = new Set();
            let total = 0;
            raw.effects.slice(0, table.max).forEach((item, at) => {
                const spot = `第 ${at + 1} 项加成`;
                if (!isObject(item)) return bad(spot, '要写成 { term 词条, size 幅度 }。');
                const term = String(item.term ?? '').trim();
                const size = String(item.size ?? '').trim();
                if (!table.terms.some(entry => entry.name === term)) {
                    return bad(spot, `「${term || '（空）'}」不在加成的词表里：${table.terms.map(entry => entry.name).join('、')}。`);
                }
                if (!Object.hasOwn(table.grades, size)) return bad(spot, '幅度只能是小、中、大。');
                if (seen.has(term)) return bad(spot, `「${term}」重复了。`);
                seen.add(term);
                total += table.grades[size];
                effects.push({ term, size });
            });
            if (total > table.budget) bad(where, `加成的合计超了：小计 1、中计 2、大计 4，合计至多 ${table.budget}，现在 ${total}。`);
        }
        // 加成不能白给：写明由哪个节点解锁，或者选一个已知题目（题目自己的解锁节点就是门槛）。
        // 题目写得认不得的另有那一笔，这里不重复报。
        const known = designer.subjects.find(item => item.name === subject);
        if (!unlock && !(subject && !known) && !known?.unlock?.length) bad(where, '带加成的设计要写明 unlock（解锁它的节点），或者选一个已知题目。');
    }

    result.design = { ...filled({ designer: designer.id, subject, unlock, slots, colors, text, effects }), customs };
    return finish(result, problems);
}

function finish(result, problems) {
    result.problems = [...new Set(problems)];
    return result;
}

// 舰船：舰体、舰装行与舰装里的自建设备。舰装行与舰船设计器同一个写法：舰装的编号、规格与数量；自建设备写着组件的编号。
function readShip(raw, customs, byId, name, unlock, ctx, bad, where) {
    const ships = ctx?.ships ?? { hulls: [], equipment: {} };
    const hull = String(raw.hull ?? raw.hullId ?? '');
    if (!(ships.hulls ?? []).includes(hull)) bad(where, `「${hull || '（空）'}」不是已有的舰体。`);
    if (name && /^\/.*\/[a-z]*$/iu.test(name)) bad(where, '舰级名称不能写成斜杠围起来的样子。');
    const parts = [];
    const rawParts = raw.parts === undefined || raw.parts === null ? [] : raw.parts;
    if (!Array.isArray(rawParts)) bad(where, '舰装要写成数组。');
    else {
        if (rawParts.length > LIMITS.shipParts) bad(where, `舰装至多 ${LIMITS.shipParts} 行。`);
        rawParts.slice(0, LIMITS.shipParts).forEach((row, at) => {
            const spot = `第 ${at + 1} 行舰装`;
            if (!isObject(row)) return bad(spot, '不是一个对象。');
            if (!Number.isInteger(row.quantity) || row.quantity < 1 || row.quantity > LIMITS.quantity) bad(spot, `数量要是 1 到 ${LIMITS.quantity} 的整数。`);
            const quantity = Number.isInteger(row.quantity) ? row.quantity : 1;
            const size = String(row.size ?? '');
            if (row.customEquipment !== undefined) {
                const custom = byId.get(String(row.customEquipment));
                if (!custom) bad(spot, `用到的组件里没有「${String(row.customEquipment)}」这一件。`);
                else if (size) bad(spot, '自建设备没有规格。');
                parts.push({ customEquipment: String(row.customEquipment), size: '', quantity });
                return;
            }
            const id = String(row.id ?? '');
            const sizes = ships.equipment[id];
            if (!sizes) bad(spot, `「${id || '（空）'}」不是已有的舰装。`);
            else if (!sizes.includes(size)) bad(spot, `「${id}」没有 ${size || '（空）'} 这一档规格。`);
            parts.push({ id, size, quantity });
        });
    }
    return { ...filled({ designer: 'ship', hull, unlock }), parts, customs };
}

// ---------- 存下来的样子 ----------

// 留下几栏里写了的：空串、空对象、空数组不带。keys 省了就是全部的栏。
const filled = (raw, keys = Object.keys(raw)) => Object.fromEntries(keys.filter(key => raw[key] && (typeof raw[key] !== 'object' || Object.keys(raw[key]).length)).map(key => [key, raw[key]]));
const copy = value => JSON.parse(JSON.stringify(value));

// 一件组件的各项：独立传的与设计里带的同一个写法，只是名字与简介放的地方不同。
const bodyOf = (component, named) => ({
    id: component.id, designer: component.designer, slot: component.slot, requires: [...component.requires],
    ...(component.equipment ? { equipment: { ...component.equipment } } : {}),
    ...(named ? { name: component.name, ...filled(component, ['summary']) } : {}),
});

// 核对过的组件存下来的样子。存它而不是交来的原件：没认的字段一概不进库，传下去的永远是一件合格的组件。
// 独立传的组件把名字与简介写在 meta 里。核对下来有毛病的不打包（交上来不合格的东西存不进去）。
export function packageOfComponent(checked) {
    const component = checked?.component;
    if (!component || checked.problems?.length) return null;
    return {
        format: COMPONENT_FORMAT, schema: COMPONENT_SCHEMA,
        meta: { name: checked.meta.name, summary: checked.meta.summary, author: checked.meta.author },
        component: bodyOf(component, false),
    };
}

// 核对过的设计存下来的样子：用到的组件整份带上（名字写在组件自己身上），别人下载了能接着改。
// 核对下来有毛病的不打包：存进设计库、传到工坊、编入这一局都只认合格的（界面拿这个当判据）。
export function packageOfDesign(checked) {
    const design = checked?.design;
    if (!design || checked.problems?.length) return null;
    return {
        format: DESIGN_FORMAT, schema: DESIGN_SCHEMA,
        meta: {
            name: checked.meta.name, summary: checked.meta.summary, ...filled(checked.meta, ['description']),
            author: checked.meta.author, ...filled(checked.meta, ['contract']),
        },
        design: {
            ...filled(design, ['designer', 'subject', 'unlock', 'hull', 'effects', 'slots', 'colors', 'text']),
            parts: copy(design.parts ?? []), customs: design.customs.map(component => bodyOf(component, true)),
        },
    };
}

// ---------- 门槛 ----------

// 这一件设计编入这一局要哪些节点：all 是每一样都要的，any 是组内任选其一（已知题目的解锁节点），各自带着一句说明。
// 限定起源环境的样式（厚毛、硬鳞）记在 origins 里。
export function needsOf(checked, ctx) {
    const design = checked.design;
    const designer = checked.designer;
    const needs = { all: [], any: [], origins: [] };
    if (!design || !designer) return needs;
    const seen = new Set();
    const add = (ref, why) => {
        if (!ref || seen.has(ref)) return;
        seen.add(ref);
        needs.all.push({ ref, why, name: nodeName(ctx, ref) });
    };
    if (design.unlock) add(design.unlock, '设计写明由它解锁');
    const subject = design.subject && designer.subjects.find(item => item.name === design.subject);
    if (subject?.unlock?.length) needs.any.push({ refs: [...subject.unlock], why: `题目「${subject.name}」`, names: subject.unlock.map(ref => nodeName(ctx, ref)) });
    const uses = custom => (designer.id === 'ship'
        ? design.parts.some(part => part.customEquipment === custom.id)
        : Object.values(design.slots ?? {}).includes(custom.id));
    for (const custom of design.customs) {
        if (uses(custom)) for (const ref of custom.requires ?? []) add(ref, `自建的「${custom.name || custom.id}」`);
    }
    if (designer.id === 'ship') return needs;
    for (const [key, value] of Object.entries(design.slots ?? {})) {
        const slot = slotOf(designer, key);
        const style = styleOf(slot, value);
        if (!style) continue;
        for (const ref of style.requires ?? []) add(ref, `「${style.name}」`);
        // 限定起源环境的样式：报的时候写起源环境的名字。
        if (style.environments?.length) {
            const names = (designer.palettes ?? []).map(item => [item.id, item.name]);
            needs.origins.push({ style: style.name, environments: [...style.environments], names: style.environments.map(id => names.find(([key]) => key === id)?.[1] ?? id) });
        }
    }
    return needs;
}

// 还缺哪些：mastered 是这一局已掌握的节点（与长成的新枝）的集合，origin 是这一局的起源环境。返回一句句说明，空数组表示都齐了。
export function unmetOf(needs, mastered, origin = '') {
    const has = ref => mastered.has(ref);
    const out = [];
    for (const item of needs.all) if (!has(item.ref)) out.push(`${item.why}要「${item.name || item.ref}」`);
    for (const group of needs.any) {
        if (group.refs.some(has)) continue;
        const names = group.names.filter(Boolean);
        out.push(names.length > 1 ? `${group.why}要${names.map(name => `「${name}」`).join('')}之一` : `${group.why}要「${names[0] || group.refs[0]}」`);
    }
    for (const item of needs.origins) {
        // 这一局的起源环境写成编号或名字都认。
        if (origin && ![...item.environments, ...(item.names ?? [])].includes(origin)) out.push(`${item.why ?? `「${item.style}」`}只在${(item.names ?? item.environments).join('、')}才有`);
    }
    return out;
}

// ---------- 样貌与列表 ----------

// 一个部位选的是什么：定义里的样式（名字，种族取写进样貌的那个本名）、自建的组件，或 default 回到默认的样子。
// 没选返回 null。
function choiceOf(design, designer, key) {
    const value = design.slots?.[key];
    if (value === undefined) return null;
    const slot = slotOf(designer, key);
    if (!slot) return null;
    if (value === 'default') return { slot, style: null, custom: null, name: slot.toggle ? '' : slot.default ?? '', text: slot.toggle ? '' : slot.default ?? '' };
    const custom = design.customs.find(item => item.id === value);
    if (custom) return { slot, style: null, custom, name: custom.name, text: custom.name };
    const style = styleOf(slot, value);
    if (!style) return null;
    return { slot, style, custom: null, name: style.name, text: style.text ?? style.name };
}

// 样貌里每一格至多这么多字：与开局时向导写进去的那一份同一个上限。
export const LOOK_LIMIT = 60;

// 一件种族设计写进 种族.样貌 的那一份：{ 槽位: 文字 }。槽位是变量树里的叫法（耳、眼、角、尾、翼、手、肤纹、体格、色域、声香），
// 每一格至多 60 个字。没选的部位不动它（叙事写过的不被盖掉）；槽外的附加特征（蹼指、颈侧鳃裂、彩羽）并到它附着的那个槽上。
export function lookOf(checked) {
    const design = checked.design;
    const designer = checked.designer;
    if (!design || designer?.id !== 'species') return {};
    const out = {};
    const put = (key, text) => {
        if (!key || !text) return;
        out[key] = out[key] ? `${out[key]}、${text}` : text;
    };
    for (const key of Object.keys(design.slots ?? {})) {
        const choice = choiceOf(design, designer, key);
        if (choice) put(choice.slot.look, choice.text);
    }
    for (const key of Object.keys(out)) {
        if (out[key].length > LOOK_LIMIT) out[key] = out[key].slice(0, LOOK_LIMIT);
    }
    const palette = colorText(designer, design);
    if (palette) out.色域 = palette;
    if (design.text?.voice) out.声香 = design.text.voice;
    return out;
}

// 颜色写成一句话：毛色雪白、银灰；发色银灰……
function colorText(designer, design) {
    return designer.channels
        .map(channel => (design.colors?.[channel.id]?.length ? `${channel.name}${design.colors[channel.id].join('、')}` : ''))
        .filter(Boolean).join('；');
}

// 一件设计逐项列成的几行：[{ name, value }]。部位（没选的可选部位不列）、颜色、文字栏。舰船只有舰体与舰装另行列表，这里给空数组。
export function linesOf(checked) {
    const design = checked.design;
    const designer = checked.designer;
    if (!design || !designer || designer.id === 'ship') return [];
    const rows = [];
    for (const slot of designer.slots) {
        const choice = choiceOf(design, designer, slot.id);
        if (choice && (choice.text || choice.name)) rows.push({ name: slot.name, value: choice.text || choice.name });
    }
    for (const channel of designer.channels) {
        const names = design.colors?.[channel.id] ?? [];
        if (names.length) rows.push({ name: channel.name, value: names.join('、') });
    }
    for (const field of designer.text) {
        if (design.text?.[field.id]) rows.push({ name: field.name, value: design.text[field.id] });
    }
    return rows;
}

// 一件奇观或巨构设计的加成逐项列成的几行：[{ term, size, value }]。value 是折成的百分比（最小一档的 1、2、4 倍）。
// 其余设计器没有加成，给空数组。
export function effectsOf(checked) {
    const table = checked?.designer?.effects;
    if (!table || !checked.design?.effects?.length) return [];
    return checked.design.effects.map(item => ({ term: item.term, size: item.size, value: table.unit * table.grades[item.size] }));
}

// ---------- 封面 ----------

// 传上工坊的封面是两张图：cover 是封面本身（详情页上那一张大图），thumb 是列表里用的缩略图。
// 都是图片本身，不是地址：PNG、WebP、JPEG。不收 SVG 与 GIF：前者带得下脚本，后者会动。
export const COVER_LIMITS = { bytes: 200000, side: 4096, thumbBytes: 64000, thumbSide: 1280 };
const IMAGE_TYPES = { png: 'image/png', jpeg: 'image/jpeg', webp: 'image/webp' };
const ASCII = (bytes, at, text) => text.split('').every((char, step) => bytes[at + step] === char.charCodeAt(0));

// 读一张图的头。认得出来的是 PNG、JPEG、WebP：返回 { type, width, height }，认不出（或是坏了的图）返回 null。
// 只看文件头里写的尺寸，不解码：真解码是浏览器的事，这里只管拦下认不出的东西与过大的尺寸。
export function readImage(raw) {
    if (!(raw instanceof Uint8Array)) return null;
    const bytes = raw;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const size = bytes.length;
    if (size < 24) return null;

    // PNG：八位的签名，接着是 IHDR 那一块，宽与高各占四个字节。
    if (ASCII(bytes, 0, '\x89PNG') && ASCII(bytes, 12, 'IHDR')) {
        return { type: IMAGE_TYPES.png, width: view.getUint32(16), height: view.getUint32(20) };
    }
    // JPEG：从 FFD8 起头，一段一段往后找，头一个写尺寸的段（SOF）里高在前、宽在后。
    if (bytes[0] === 0xff && bytes[1] === 0xd8) {
        for (let at = 2; at + 4 <= size;) {
            if (bytes[at] !== 0xff) {
                at++;
                continue;
            }
            const marker = bytes[at + 1];
            if (marker === 0xff) {
                at++;
                continue;
            }
            // 前后夹板的 DD 到 D9 不带长度；D9 是末尾，DA 之后是图像数据。
            if (marker === 0xd9 || marker === 0xda) break;
            if (marker >= 0xd0 && marker <= 0xd9 || marker === 0x01) {
                at += 2;
                continue;
            }
            const length = view.getUint16(at + 2);
            // SOF0 到 SOF15 里 C4、C8、CC 是别的段。
            if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc && length >= 7 && at + 9 <= size) {
                return { type: IMAGE_TYPES.jpeg, width: view.getUint16(at + 7), height: view.getUint16(at + 5) };
            }
            at += 2 + length;
        }
        return null;
    }
    // WebP：RIFF 的壳，里头 VP8（有损）、VP8L（无损）、VP8X（扩展）三种起头。
    if (ASCII(bytes, 0, 'RIFF') && ASCII(bytes, 8, 'WEBP')) {
        if (size < 30) return null;
        if (ASCII(bytes, 12, 'VP8X')) {
            return { type: IMAGE_TYPES.webp, width: 1 + (bytes[24] | bytes[25] << 8 | bytes[26] << 16), height: 1 + (bytes[27] | bytes[28] << 8 | bytes[29] << 16) };
        }
        if (ASCII(bytes, 12, 'VP8L') && bytes[20] === 0x2f) {
            const bits = view.getUint32(21, true);
            return { type: IMAGE_TYPES.webp, width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
        }
        if (ASCII(bytes, 12, 'VP8 ') && bytes[23] === 0x9d && bytes[24] === 0x01 && bytes[25] === 0x2a) {
            return { type: IMAGE_TYPES.webp, width: view.getUint16(26, true) & 0x3fff, height: view.getUint16(28, true) & 0x3fff };
        }
    }
    return null;
}

// 图片写成 data URL（data:image/png;base64,…）：拆出图片本身的那一串字节。头上标的是哪一种图不管，认不认得由 readImage 看图片本身说话。
// 写得不对的（不是这个写法、不是 base64）返回 null。
export function readDataUrl(text) {
    if (typeof text !== 'string') return null;
    const at = text.indexOf(',');
    if (at < 0 || !/^data:image\/[a-z0-9.+-]+;base64$/.test(text.slice(0, at))) return null;
    const body = text.slice(at + 1);
    if (body.length % 4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(body)) return null;
    let binary;
    try {
        binary = atob(body);
    } catch {
        return null;
    }
    return Uint8Array.from(binary, char => char.charCodeAt(0));
}

// 一张封面：{ cover, thumb } 是两张图的 data URL。逐项核对，返回毛病清单（空数组表示合格）与读出来的两张图
// { type, bytes, width, height }；哪一张不合格它就是 null。上传之前与服务端收下时核对的是同一个它。
export function checkCover(raw, where = '封面') {
    const problems = [];
    const out = { problems, cover: null, thumb: null };
    if (!isObject(raw)) return { ...out, problems: [`${where}：要写成 { cover, thumb }，两张图的 data URL。`] };
    const one = (value, label, most, side) => {
        const bytes = readDataUrl(value);
        if (!bytes) {
            problems.push(`${where}：${label}要写成 data:image/…;base64,… 的图片（PNG、WebP、JPEG）。`);
            return null;
        }
        const image = readImage(bytes);
        if (!image) {
            problems.push(`${where}：${label}只认 PNG、WebP、JPEG。`);
            return null;
        }
        if (bytes.length > most) problems.push(`${where}：${label}至多 ${most / 1000} KB，现在 ${Math.ceil(bytes.length / 1000)} KB。`);
        if (!image.width || !image.height) problems.push(`${where}：${label}的尺寸写得不对。`);
        else if (image.width > side || image.height > side) problems.push(`${where}：${label}的边长至多 ${side} 像素，现在是 ${image.width}×${image.height}。`);
        return { ...image, bytes };
    };
    out.cover = one(raw.cover, '封面', COVER_LIMITS.bytes, COVER_LIMITS.side);
    out.thumb = one(raw.thumb, '缩略图', COVER_LIMITS.thumbBytes, COVER_LIMITS.thumbSide);
    return out;
}
