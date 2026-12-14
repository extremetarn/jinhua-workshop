// 进化长征 · 创意工坊 · 服务
//
// 工坊的数据与规矩都在这里，不碰 HTTP：外面那层（http.mjs）只管把请求翻成对这里的调用、把结果翻成应答。
//
//   浏览   列表（搜索、类别、排序、分页）与详情。三样东西各一套、写法相同：分支、组件、设计
//   上传   与插件同一套校验（branch.mjs、design.mjs 是从插件同步来的同一份源码）；作者密钥只存散列
//   封面   三样都可以带一张封面与一张缩略图：存的是图片本身，另走一个接口取
//   撤下   作者凭密钥撤下自己传的
//   举报   玩家举报不合规矩的东西，管理员处理
//   管理   读一样东西的内容（隐藏着的也读得到）、隐藏、删除、处理举报
//   限流   按来访地址（散列后）计次，上传与举报有上限；读不限
//
// 数据在 D1（一张 SQLite）：branches 分支、works 组件与设计、covers 封面、reports 举报、buckets 限流的计数。
// 传上来的东西都只留最新一版。建表的语句在 schema.sql。

import { BRANCH_FORMAT, BRANCH_SCHEMA, checkBranch } from './branch.js';
import { DESIGNER_NAMES, KIND_NAMES, checkComponent, checkCover, checkDesign, packageOfComponent, packageOfDesign } from './design.js';
import designers from './designers.js';
import ships from './ship-index.js';

// 一页至多列这么多。
export const PAGE_SIZE = 20;
// 工坊至多收这么多：分支按支数，组件与设计各按件数。再多的要到数据库的存储上限了。
export const MAX_BRANCHES = 5000;
export const MAX_WORKS = 5000;
// 上传与撤下时带的作者密钥：48 位小写十六进制（插件与本站编辑器起的都是这个样子）。
const KEY = /^[0-9a-f]{48}$/;
// 工坊发的编号：12 位小写字母数字。
const ID = /^[a-z0-9]{12}$/;
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const SORTS = {
    new: 'updated DESC, id ASC',
    downloads: 'downloads DESC, updated DESC, id ASC',
    name: 'name ASC, id ASC',
};
// 搜索比的是这几列；LIKE 的通配符前头加了转义。
const SEARCH = "(name LIKE ? ESCAPE '\\' OR summary LIKE ? ESCAPE '\\' OR author LIKE ? ESCAPE '\\' OR terms LIKE ? ESCAPE '\\')";
// 类别的写法：管理操作里指明是哪一类；写错了这样说。
export const KIND_MESSAGE = `类别只认 ${Object.entries(KIND_NAMES).map(([id, name]) => `${id}（${name}）`).join('、')}，不写是分支。`;

// 这一趟做不成：status 是给客户端的状态码，message 是给玩家看的一句话，problems 是逐条的毛病，headers 是随应答带回去的头。
export class Refused extends Error {
    constructor(status, message, problems = [], headers = {}) {
        super(message);
        this.name = 'Refused';
        this.status = status;
        this.problems = problems;
        this.headers = headers;
    }
}

const sha256 = async text => {
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(hash)].map(byte => byte.toString(16).padStart(2, '0')).join('');
};

// SQL 里 LIKE 的通配符原样当字面：搜索词里的 % 与 _ 不该起作用。
const literal = text => text.replace(/[\\%_]/g, char => '\\' + char);

// 库里读出来的图片，归成 Uint8Array。D1 给的写法不止一种：线上是 ArrayBuffer，本机预览（wrangler dev）里是字节数组，
// 测试里（node:sqlite）是 Uint8Array。认错了一种，取到的就是一张空图。
const bytesOf = value => {
    if (value instanceof ArrayBuffer) return new Uint8Array(value);
    if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
    if (Array.isArray(value)) return Uint8Array.from(value, Number);
    return value;
};

// 一支分支存下来的样子：核对时规范化过的那一份。存它而不是作者交来的原件，下载到的永远是一支合格的分支。
export function packageOf(checked) {
    const some = (raw, key) => (raw[key]?.length ? { [key]: raw[key] } : {});
    return {
        format: BRANCH_FORMAT, schema: BRANCH_SCHEMA,
        meta: {
            name: checked.meta.name, summary: checked.meta.summary, author: checked.meta.author,
            ...some(checked.meta, 'description'), ...some(checked.meta, 'contract'),
        },
        lore: checked.lore.map(item => ({ keys: [...item.keys], text: item.text })),
        nodes: checked.nodes.map(node => ({
            id: node.id, name: node.name, type: node.type, ...some(node, 'subtype'), era: node.era, lane: node.lane, cost: node.cost,
            requires: node.requires.map(group => [...group]), effects: { ...node.effects }, summary: node.summary,
            ...some(node, 'aliases'), ...some(node, 'entry'),
            ...(node.unlock.length ? { unlock: node.unlock.map(thing => ({ name: thing.name, ...some(thing, 'aliases'), text: thing.text })) } : {}),
        })),
    };
}

// 搜得到这支分支的词：分支名、简介、作者以外，还有节点的名字与别名、解锁出来的东西的名字与别名、自带条目的触发词。
// 一律存成小写：搜索时也转成小写再比，英文的名字才搜得着。
function termsOf(checked) {
    const words = [checked.meta.name, checked.meta.summary, checked.meta.author];
    for (const node of checked.nodes) words.push(node.name, ...node.aliases, ...node.unlock.flatMap(thing => [thing.name, ...thing.aliases]));
    for (const item of checked.lore) words.push(...item.keys);
    return [...new Set(words.filter(Boolean))].join('\n').toLowerCase();
}

// 这支分支长在树的哪一段：各时代的节点数（按树上的先后）、各幕的节点数与类型。列表页画枝形图、写“挂在……”用。
function spreadOf(checked, contract) {
    const eras = new Map();
    const acts = new Map();
    for (const node of checked.nodes) {
        eras.set(node.era, (eras.get(node.era) ?? 0) + 1);
        const act = contract.eras.find(era => era.id === node.era)?.act ?? '';
        if (!acts.has(act)) acts.set(act, [0, new Set()]);
        acts.get(act)[0]++;
        acts.get(act)[1].add(node.type);
    }
    const order = new Map(contract.eras.map((era, at) => [era.id, at]));
    return JSON.stringify({
        eras: [...eras].sort((one, two) => (order.get(one[0]) ?? 99) - (order.get(two[0]) ?? 99)),
        acts: Object.fromEntries([...acts].map(([act, [count, kinds]]) => [act, [count, [...kinds].sort()]])),
    });
}

// db 是 D1 的接口（prepare().bind().first()/run()/all() 与 batch()）；contract 是这棵树的契约；
// now 与 random 留给测试替换；salt 是给来访地址再加一道料的密钥（拿管理密钥充当，不另存）。
export function createService({ db, contract, now = Date.now, random = Math.random, salt = '' }) {
    const stamp = () => Math.floor(now());
    const fresh = () => [...crypto.getRandomValues(new Uint8Array(6))].map(byte => byte.toString(16).padStart(2, '0')).join('');
    // 来访地址只存散列：加上管理密钥当料，散列没法反推回地址。
    const tag = async ip => (await sha256(`${salt}:${ip}`)).slice(0, 32);
    const needKey = key => {
        if (!KEY.test(String(key ?? ''))) throw new Refused(401, '要带作者密钥：48 位的字母数字。头一回上传时记下它，往后改这一件、撤下它都要它。');
        return String(key);
    };

    // 限流：同一个名字在一个窗口里至多 most 次。数过了上限的这一次也计在内。
    async function allow(name, most, span) {
        const at = stamp();
        const bucket = `${name}:${Math.floor(at / span)}`;
        await db.prepare('INSERT INTO buckets (name, count, touched) VALUES (?, 1, ?) ON CONFLICT(name) DO UPDATE SET count = count + 1, touched = excluded.touched')
            .bind(bucket, at).run();
        const row = await db.prepare('SELECT count FROM buckets WHERE name = ?').bind(bucket).first();
        // 偶尔顺手清掉两天前的窗口，这一张表才不会一直涨。
        if (random() < 0.05) await db.prepare('DELETE FROM buckets WHERE touched < ?').bind(at - 2 * DAY).run();
        return row.count <= most;
    }

    // 传东西的限流：上传与换封面都算。一个地址一个钟头至多 10 次、一天至多 50 次。
    const gently = async ip => {
        const who = await tag(ip);
        if (!(await allow(`up:${who}`, 10, HOUR)) || !(await allow(`up:${who}`, 50, DAY))) throw new Refused(429, '传得太勤了，过一会儿再来。');
    };

    // 核对设计与组件时对着的东西：契约、设计器定义、舰装的索引（都是从插件同步来的）。
    const context = { contract, designers, ships };
    const designed = id => designers.designers.find(item => item.id === id) ?? null;
    const listNames = (items, nameOf) => items.map(item => `${nameOf(item)}（${item.id}）`).join('、');
    const designerIds = Object.keys(DESIGNER_NAMES);
    const slots = designers.designers.flatMap(item => item.slots.map(slot => slot.id));

    // 一件组件或设计搜得着的词：名字、简介、作者、它所属的设计器的名字以外，组件还有部位的名字与舰装的原创设定；
    // 设计还有题目、长说明、加成的词条与幅度、各文字栏、各部位选的样式的名字、各条颜色通道的颜色名、用到的组件的名字。
    function workTerms(kind, checked) {
        const made = kind === 'component' ? checked.component : checked.design;
        const designer = designed(made.designer);
        const words = [checked.meta.name, checked.meta.summary, checked.meta.author];
        if (designer) words.push(designer.name);
        if (kind === 'component') words.push(checked.component.slotName, made.equipment?.effect);
        else {
            words.push(made.subject, checked.meta.description, ...Object.values(made.text ?? {}));
            words.push(...(made.effects ?? []).flatMap(item => [item.term, item.size]));
            for (const [key, value] of Object.entries(made.slots ?? {})) {
                words.push(designer?.slots.find(slot => slot.id === key)?.styles.find(style => style.id === value)?.name ?? value);
            }
            words.push(...Object.values(made.colors ?? {}).flat(), ...made.customs.map(item => item.name));
        }
        return [...new Set(words.filter(Boolean))].join('\n').toLowerCase();
    }

    // 组件与设计各是一个架子，写法全同，只是称呼与核对的那一份不同。
    const work = (kind, unit) => ({
        kind, table: 'works', alias: 'w', plural: `${kind}s`, label: KIND_NAMES[kind], unit,
        this: `这一${unit}${KIND_NAMES[kind]}`, that: `这${unit}${KIND_NAMES[kind]}`, key: 'item', most: MAX_WORKS, scoped: true,
        check: pkg => (kind === 'component' ? checkComponent : checkDesign)(pkg, context),
        stored: checked => (kind === 'component' ? packageOfComponent : packageOfDesign)(checked),
        fields: (checked, text) => {
            const made = kind === 'component' ? checked.component : checked.design;
            return {
                // 类别一列：组件记它用在哪（部位或舰装的系统），设计记它所属的设计器。
                kind, name: checked.meta.name, designer: made.designer, category: kind === 'component' ? made.slot : made.designer,
                author: checked.meta.author, summary: checked.meta.summary, size: text.length, pkg: text,
                terms: workTerms(kind, checked),
            };
        },
        light: 'w.id, w.name, w.author, w.summary, w.designer, w.category, w.version, w.size, w.downloads, w.created, w.updated',
        shown: row => ({
            id: row.id, kind, name: row.name, author: row.author, summary: row.summary, designer: row.designer, category: row.category,
            version: row.version, size: row.size, downloads: row.downloads, created: row.created, updated: row.updated,
        }),
        filters: kind === 'component'
            ? [['designer', 'designer', designerIds, `设计器只认${listNames(designers.designers, item => item.name)}。`],
                ['slot', 'category', [...slots, ...ships.categories], `没有这个部位：写设计器定义里的部位编号（如 ear、roof），舰装的写它所属的系统（${ships.categories.join('、')}）。`]]
            // 一件设计器就是一类，设计的类别不必另筛。
            : [['designer', 'designer', designerIds, `设计器只认${listNames(designers.designers, item => item.name)}。`]],
    });

    // 三样东西各在哪张表、怎么称呼、怎么核对、存进哪几列、列表里怎么写。
    // 语句里拼进去的表名、列名、类别都是这里写死的字面，没有一样来自来访的东西。
    // 整合包只保存清单。成员必须来自同一工坊的公开版本，不能递归引用整合包。
    // 用 SQLite 的 json_each 逐项关联，两张来源表均按主键查，避免每个成员一次 D1 请求。
    async function resolveMembers(items) {
        const { results } = await db.prepare(`
            SELECT j.key AS idx, coalesce(b.name, w.name) AS name, coalesce(b.author, w.author) AS author,
                   coalesce(b.version, w.version) AS current
            FROM json_each(?) j
            LEFT JOIN branches b ON j.value ->> '$.kind' = 'branch' AND b.id = j.value ->> '$.id' AND b.hidden = 0
            LEFT JOIN works w ON w.kind = j.value ->> '$.kind' AND w.id = j.value ->> '$.id' AND w.hidden = 0
            ORDER BY j.key`).bind(JSON.stringify(items)).all();
        return results.map(({ idx, name, author, current }) => ({ ...items[idx], name, author, current }));
    }

    async function checkPack(pkg) {
        if (pkg?.format !== 'jinhua-pack' || pkg.schema !== 1 || !Array.isArray(pkg.items) || !pkg.items.length)
            throw new Refused(400, '整合包必须包含至少一件工坊作品。');
        const meta = {};
        for (const [field, label, max] of [['name', '包名', 24], ['author', '作者', 24], ['summary', '简介', 120]]) {
            const value = pkg.meta?.[field];
            if (typeof value !== 'string' || !value.trim() || value.length > max || /[<>\x00-\x1f\x7f]|\{\{|\}\}/u.test(value))
                throw new Refused(400, label + '须为 1 至 ' + max + ' 字的纯文本。');
            meta[field] = value.trim();
        }
        const seen = new Set();
        const items = pkg.items.map((entry, i) => {
            const { kind, id, version } = entry ?? {};
            if (!['branch', 'component', 'design'].includes(kind) || typeof id !== 'string' || !ID.test(id)
                || !Number.isSafeInteger(version) || version < 1) throw new Refused(400, '第 ' + (i + 1) + ' 件的类别、编号或版本无效。');
            const key = kind + ':' + id;
            if (seen.has(key)) throw new Refused(400, '重复收录了 ' + key);
            seen.add(key);
            return { kind, id, version };
        });
        const members = await resolveMembers(items);
        const outdated = members.filter(m => m.current !== m.version);
        if (outdated.length) throw new Refused(409, '有作品已更新或下架，请重新选取。', outdated.map(m => m.name || m.id));
        return { problems: [], pkg: { format: 'jinhua-pack', schema: 1, meta, items } };
    }

    const shelves = {
        pack: {
            ...work('pack', '个'), label: '整合包', this: '这个整合包', that: '这个整合包', filters: [],
            check: checkPack, stored: checked => checked.pkg,
            fields: ({ pkg }, text) => ({ kind: 'pack', ...pkg.meta, designer: '', category: String(pkg.items.length),
                pkg: text, size: text.length, terms: pkg.items.map(m => m.id).join(' ') }),
        },
        branch: {
            kind: 'branch', table: 'branches', alias: 'b', plural: 'branches', label: '分支', unit: '支',
            this: '这一支分支', that: '这支分支', key: 'branch', most: MAX_BRANCHES, scoped: false,
            check: pkg => checkBranch(pkg, contract),
            stored: packageOf,
            fields: (checked, text) => ({
                name: checked.meta.name, kind: checked.kind, author: checked.meta.author, summary: checked.meta.summary, nodes: checked.nodes.length,
                size: text.length, pkg: text, terms: termsOf(checked), spread: spreadOf(checked, contract),
            }),
            light: 'b.id, b.name, b.kind, b.author, b.summary, b.version, b.nodes, b.size, b.downloads, b.created, b.updated, b.spread',
            shown: row => ({
                id: row.id, name: row.name, kind: row.kind, author: row.author, summary: row.summary,
                version: row.version, nodes: row.nodes, size: row.size, downloads: row.downloads, created: row.created, updated: row.updated,
                spread: typeof row.spread === 'string' ? JSON.parse(row.spread) : { eras: [], acts: {} },
            }),
            // 筛选的每一项：地址栏里的名字、比的是哪一列、认哪些取值、写错了怎么说。
            filters: [['kind', 'kind', ['tech', 'part', 'thought', 'mixed'], '类别只认 tech（科技）、part（进化部件）、thought（思想）、mixed（混合）。']],
        },
        component: work('component', '件'),
        design: work('design', '件'),
    };
    const shelfOf = kind => {
        const shelf = Object.hasOwn(shelves, kind) && shelves[kind];
        if (!shelf) throw new Refused(400, KIND_MESSAGE);
        return shelf;
    };

    // 组件与设计同在一张表里：只看属于这一类的行。分支独占一张表，不必筛。
    const scoped = shelf => (shelf.scoped ? { sql: `${shelf.alias}.kind = ?`, params: [shelf.kind] } : { sql: '', params: [] });
    // 这一类里编号是 id 的那一行：columns 是要取的列，more 是后面再接的条件。没有返回 null。
    const find = async (shelf, columns, id, more = '') => {
        const scope = scoped(shelf);
        return db.prepare(`SELECT ${columns} FROM ${shelf.table} ${shelf.alias} WHERE ${scope.sql ? `${scope.sql} AND ` : ''}id = ?${more}`)
            .bind(...scope.params, id).first();
    };
    // 这一件有没有封面、是哪一版：从 covers 表里捎带出来，列表与详情不必再查一回。
    const stampOf = shelf => `(SELECT c.stamp FROM covers c WHERE c.kind = '${shelf.kind}' AND c.item_id = ${shelf.alias}.id)`;
    // 一样东西在库里的那一行（带着它的封面的版本号），没有返回 null。
    const rowOf = (shelf, id) => find(shelf, `*, ${stampOf(shelf)} AS cover`, id);
    // 封面在列表里的写法：没有封面是 null；有的话带着版本号与两处取图的地址（站内相对路径）。
    const coverShown = (shelf, id, mark) => (mark ? {
        v: mark,
        image: `/api/${shelf.plural}/${id}/cover?v=${mark}`,
        thumb: `/api/${shelf.plural}/${id}/cover/thumb?v=${mark}`,
    } : null);
    const publicOf = (row, shelf) => ({ ...shelf.shown(row), cover: coverShown(shelf, row.id, row.cover) });

    // 存一张封面。版本号只升不降：同一个毫秒里连换两回，取图的地址也不重样。
    async function keepCover(shelf, id, picture, at) {
        const old = (await db.prepare('SELECT stamp FROM covers WHERE kind = ? AND item_id = ?').bind(shelf.kind, id).first())?.stamp ?? 0;
        const mark = Math.max(at, Number(old) + 1);
        await db.prepare(
            `INSERT INTO covers (kind, item_id, type, width, height, data, thumb_type, thumb, stamp) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(kind, item_id) DO UPDATE SET type = excluded.type, width = excluded.width, height = excluded.height, data = excluded.data,
                 thumb_type = excluded.thumb_type, thumb = excluded.thumb, stamp = excluded.stamp`,
        ).bind(shelf.kind, id, picture.cover.type, picture.cover.width, picture.cover.height, picture.cover.bytes, picture.thumb.type, picture.thumb.bytes, mark).run();
        return mark;
    }

    // 删掉一样东西：连它的封面与举报一起。
    async function erase(shelf, id) {
        await db.batch([
            db.prepare('DELETE FROM covers WHERE kind = ? AND item_id = ?').bind(shelf.kind, id),
            db.prepare('DELETE FROM reports WHERE kind = ? AND branch_id = ?').bind(shelf.kind, id),
            db.prepare(`DELETE FROM ${shelf.table} WHERE id = ?`).bind(id),
        ]);
    }

    async function listed(shelf, { q = '', sort = 'new', page = '1', ...rest } = {}) {
        if (sort && !SORTS[sort]) throw new Refused(400, '排序只认 new（最近更新）、downloads（最多下载）、name（名称）。');
        const scope = scoped(shelf);
        const params = [...scope.params];
        // 条件句：先是这一类的行（分支独占一张表，没有这一条），再是没被隐藏的。
        const terms = ['hidden = 0'];
        if (scope.sql) terms.unshift(scope.sql);
        for (const [name, column, known, message] of shelf.filters) {
            const value = String(rest[name] ?? '');
            if (!value) continue;
            if (!known.includes(value)) throw new Refused(400, message);
            terms.push(`${column} = ?`);
            params.push(value);
        }
        const words = String(q ?? '').trim().slice(0, 40);
        if (words) {
            const like = `%${literal(words.toLowerCase())}%`;
            if (shelf.kind === 'pack') { terms.push('(' + SEARCH + ' OR w.id = ?)'); }
            else terms.push(SEARCH);
            params.push(like, like, like, like);
            if (shelf.kind === 'pack') params.push(words.toLowerCase());
        }
        const joined = terms.join(' AND ');
        const total = (await db.prepare(`SELECT COUNT(*) AS total FROM ${shelf.table} ${shelf.alias} WHERE ${joined}`).bind(...params).first()).total;
        const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
        const wanted = Math.floor(Number(page)) || 1;
        const current = Math.max(1, Math.min(wanted, pages));
        const { results } = await db.prepare(
            `SELECT ${shelf.light}, ${stampOf(shelf)} AS cover FROM ${shelf.table} ${shelf.alias}
             WHERE ${joined} ORDER BY ${SORTS[sort || 'new']} LIMIT ? OFFSET ?`,
        ).bind(...params, PAGE_SIZE, (current - 1) * PAGE_SIZE).all();
        return { items: results.map(row => publicOf(row, shelf)), page: current, pages, total, page_size: PAGE_SIZE };
    }

    // 详情。取一次算下载一次。tally 传 false 是不算下载的读法：编辑器对着编号看这一支现在带着什么封面时用。
    async function detail(shelf, id, tally = true) {
        const row = await find(shelf, `*, ${stampOf(shelf)} AS cover`, id, ' AND hidden = 0');
        if (!row) throw new Refused(404, `工坊里没有${shelf.this}。`);
        if (tally) await db.prepare(`UPDATE ${shelf.table} SET downloads = downloads + 1 WHERE id = ?`).bind(id).run();
        const pkg = JSON.parse(row.pkg);
        const members = shelf.kind === 'pack' ? await resolveMembers(pkg.items) : undefined;
        return { [shelf.key]: publicOf(tally ? { ...row, downloads: row.downloads + 1 } : row, shelf), pkg, ...(members ? { members } : {}) };
    }

    // 上传一样东西。id 写着的时候是给那一件传新版本：要带它原作者的密钥。版本号由工坊记，每次加一。
    // cover 写着的时候连封面一起换（不写是保留原来的）。
    // 被管理员隐藏的那一件照样能传新版本，传完还是隐藏的，要等管理员放开。
    async function upload(shelf, { pkg, id = '', key, ip, cover = null }) {
        needKey(key);
        await gently(ip);
        const checked = await shelf.check(pkg);
        if (checked.problems.length) throw new Refused(400, `${shelf.that}有 ${checked.problems.length} 处不合格，传不上来。`, checked.problems);
        const picture = cover === null ? null : checkCover(cover);
        if (picture?.problems.length) throw new Refused(400, `${shelf.that}的封面有 ${picture.problems.length} 处不合格，传不上来。`, picture.problems);
        const hash = await sha256(String(key));
        const text = JSON.stringify(shelf.stored(checked));
        const at = stamp();
        // 存进各列的值（编号、版本号、密钥的散列、下载数、隐藏、时间这几列另算）。
        const fields = shelf.fields(checked, text);
        const columns = Object.keys(fields);
        const values = Object.values(fields);
        const target = String(id ?? '');
        if (target) {
            if (!ID.test(target)) throw new Refused(400, `${shelf.label}的编号不对。`);
            const row = await rowOf(shelf, target);
            if (!row) throw new Refused(404, `工坊里没有${shelf.this}。`);
            if (row.key_hash !== hash) throw new Refused(403, `作者密钥不对：这一${shelf.unit}不是这把密钥传的。`);
            await db.prepare(`UPDATE ${shelf.table} SET ${columns.map(column => `${column} = ?`).join(', ')}, updated = ?, version = version + 1 WHERE id = ?`)
                .bind(...values, at, target).run();
            if (picture) await keepCover(shelf, target, picture, at);
            const next = await rowOf(shelf, target);
            return { id: target, version: next.version, created: false, [shelf.key]: publicOf(next, shelf) };
        }
        const scope = scoped(shelf);
        const total = (await db.prepare(`SELECT COUNT(*) AS total FROM ${shelf.table} ${shelf.alias}${scope.sql ? ` WHERE ${scope.sql}` : ''}`).bind(...scope.params).first()).total;
        if (total >= shelf.most) throw new Refused(503, `工坊装满了，暂时收不下新的${shelf.label}。`);
        // 编号是随手起的，万一撞上就再起一个。
        for (let attempt = 0; attempt < 5; attempt++) {
            const made = fresh();
            try {
                await db.prepare(
                    `INSERT INTO ${shelf.table} (id, ${columns.join(', ')}, version, key_hash, downloads, hidden, created, updated)
                     VALUES (?, ${columns.map(() => '?').join(', ')}, 1, ?, 0, 0, ?, ?)`,
                ).bind(made, ...values, hash, at, at).run();
            } catch (error) {
                if (attempt < 4 && /UNIQUE/i.test(String(error?.message ?? error))) continue;
                throw error;
            }
            if (picture) await keepCover(shelf, made, picture, at);
            return { id: made, version: 1, created: true, [shelf.key]: publicOf(await rowOf(shelf, made), shelf) };
        }
        throw new Refused(503, '编号发重了，再试一次。');
    }

    // 作者撤下自己传的：连它的封面与举报一起。
    async function remove(shelf, id, key) {
        needKey(key);
        await own(shelf, id, await sha256(String(key)));
        await erase(shelf, id);
        return { ok: true };
    }

    async function report(shelf, id, text, ip) {
        const said = String(text ?? '').replace(/[\u0000-\u0009\u000b\u000c\u000e-\u001f\u007f]/g, '').trim();
        if (said.length < 2 || said.length > 300) throw new Refused(400, '举报要写 2 到 300 字，说清哪里不合规矩。');
        if (!(await allow(`rp:${await tag(ip)}`, 20, DAY))) throw new Refused(429, '举报提得太勤了，过一会儿再来。');
        // 隐藏的那一件玩家已经看不见，不必再举报。
        if (!(await find(shelf, 'id', id, ' AND hidden = 0'))) throw new Refused(404, `工坊里没有${shelf.this}。`);
        await db.prepare('INSERT INTO reports (kind, branch_id, text, created) VALUES (?, ?, ?, ?)').bind(shelf.kind, id, said, stamp()).run();
        return { ok: true };
    }

    // 一张封面或缩略图本身。这一件还没有封面的取不到。
    async function imageOf(shelf, id, thumb) {
        const row = await db.prepare(`SELECT ${thumb ? 'thumb_type AS type, thumb AS data' : 'type, data'}, stamp FROM covers WHERE kind = ? AND item_id = ?`)
            .bind(shelf.kind, id).first();
        if (!row) throw new Refused(404, `${shelf.this}还没有封面。`);
        return { type: row.type, bytes: bytesOf(row.data), stamp: row.stamp };
    }
    // 玩家取封面：隐藏着的与没有的都取不到（管理页另有 admin.cover）。
    async function cover(shelf, id, thumb = false) {
        const row = await rowOf(shelf, id);
        if (!row || row.hidden === 1) throw new Refused(404, `工坊里没有${shelf.this}。`);
        return imageOf(shelf, id, thumb);
    }

    // 封面是作者的：换与去掉都要对上作者的密钥。hash 是那把密钥的散列。
    async function own(shelf, id, hash) {
        const row = await rowOf(shelf, id);
        if (!row) throw new Refused(404, `工坊里没有${shelf.this}。`);
        if (row.key_hash !== hash) throw new Refused(403, `作者密钥不对：这一${shelf.unit}不是这把密钥传的。`);
    }

    // 换封面：只改封面，不算新版本，不动它自己那几列。
    async function setCover(shelf, { id, key, cover, ip }) {
        needKey(key);
        await gently(ip);
        await own(shelf, id, await sha256(String(key)));
        const picture = checkCover(cover);
        if (picture.problems.length) throw new Refused(400, `${shelf.that}的封面有 ${picture.problems.length} 处不合格，传不上来。`, picture.problems);
        const mark = await keepCover(shelf, id, picture, stamp());
        return { ok: true, cover: coverShown(shelf, id, mark) };
    }

    // 去掉封面：这一件回到没有封面的样子。
    async function dropCover(shelf, { id, key }) {
        needKey(key);
        await own(shelf, id, await sha256(String(key)));
        await db.prepare('DELETE FROM covers WHERE kind = ? AND item_id = ?').bind(shelf.kind, id).run();
        return { ok: true, cover: null };
    }

    // 对外的几个口子：都写成异步的，类别写错了这类规矩上的拒绝也走成被拒的 Promise，调用的一方只接一种。
    return {
        contract: () => contract,

        list: async (kind, query) => listed(shelfOf(kind), query),
        detail: async (kind, id, tally = true) => detail(shelfOf(kind), id, tally),
        upload: async (kind, args) => upload(shelfOf(kind), args),
        remove: async (kind, id, key) => remove(shelfOf(kind), id, key),
        report: async (kind, id, text, ip) => report(shelfOf(kind), id, text, ip),
        cover: async (kind, id, thumb = false) => cover(shelfOf(kind), id, thumb),
        coverSet: async (kind, args) => setCover(shelfOf(kind), args),
        coverDrop: async (kind, args) => dropCover(shelfOf(kind), args),

        admin: {
            async overview() {
                const { results: found } = await db.prepare(
                    `SELECT b.*, (SELECT COUNT(*) FROM reports r WHERE r.kind = 'branch' AND r.branch_id = b.id AND r.resolved = 0) AS open, ${stampOf(shelves.branch)} AS cover
                     FROM branches b ORDER BY b.updated DESC, b.id ASC`,
                ).all();
                const { results: made } = await db.prepare(
                    `SELECT w.*, (SELECT COUNT(*) FROM reports r WHERE r.kind = w.kind AND r.branch_id = w.id AND r.resolved = 0) AS open,
                            (SELECT c.stamp FROM covers c WHERE c.kind = w.kind AND c.item_id = w.id) AS cover
                     FROM works w ORDER BY w.updated DESC, w.id ASC`,
                ).all();
                const notes = await db.prepare(
                    `SELECT r.id, r.kind, r.branch_id, r.text, r.created, b.name AS branch_name, w.name AS work_name FROM reports r
                     LEFT JOIN branches b ON r.kind = 'branch' AND b.id = r.branch_id
                     LEFT JOIN works w ON r.kind <> 'branch' AND w.id = r.branch_id
                     WHERE r.resolved = 0 ORDER BY r.created DESC LIMIT 200`,
                ).all();
                const named = row => row.branch_name ?? row.work_name ?? '';
                return {
                    branches: found.map(row => ({ ...publicOf(row, shelves.branch), hidden: row.hidden === 1, reports: row.open })),
                    works: made.map(row => ({ ...publicOf(row, shelves[row.kind] ?? shelves.component), hidden: row.hidden === 1, reports: row.open })),
                    // 那一件要是已经不在库里了（老库里留下的举报），名字留空串。
                    reports: notes.results.map(row => ({
                        id: row.id, kind: row.kind, target_id: row.branch_id, name: named(row), text: row.text, created: row.created,
                        branch_id: row.branch_id, branch_name: named(row),
                    })),
                };
            },
            // 读一样东西的内容：隐藏着的也读得到，不算下载。管理页审读用。
            async detail(id, kind = 'branch') {
                const shelf = shelfOf(kind);
                const row = await rowOf(shelf, id);
                if (!row) throw new Refused(404, `工坊里没有${shelf.this}。`);
                return { [shelf.key]: { ...publicOf(row, shelf), hidden: row.hidden === 1 }, pkg: JSON.parse(row.pkg) };
            },
            // 管理页看封面：隐藏着的也看得到。
            async cover(kind, id, thumb = false) {
                return imageOf(shelfOf(kind), id, thumb);
            },
            // 隐藏的东西不列出来、也取不到；作者的密钥照旧能传新版本。
            async hide(id, hidden, kind = 'branch') {
                const shelf = shelfOf(kind);
                if (!(await rowOf(shelf, id))) throw new Refused(404, `工坊里没有${shelf.this}。`);
                await db.prepare(`UPDATE ${shelf.table} SET hidden = ? WHERE id = ?`).bind(hidden ? 1 : 0, id).run();
                return { ok: true, hidden: Boolean(hidden) };
            },
            async remove(id, kind = 'branch') {
                const shelf = shelfOf(kind);
                if (!(await rowOf(shelf, id))) throw new Refused(404, `工坊里没有${shelf.this}。`);
                await erase(shelf, id);
                return { ok: true };
            },
            async resolve(reportId) {
                if (!(await db.prepare('SELECT id FROM reports WHERE id = ?').bind(reportId).first())) throw new Refused(404, '没有这一条举报。');
                await db.prepare('UPDATE reports SET resolved = 1 WHERE id = ?').bind(reportId).run();
                return { ok: true };
            },
        },
    };
}
