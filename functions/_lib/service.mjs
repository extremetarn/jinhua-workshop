// 进化长征 · 创意工坊 · 服务
//
// 工坊的数据与规矩都在这里，不碰 HTTP：外面那层（http.mjs）只管把请求翻成对这里的调用、把结果翻成应答。
//
//   浏览   列表（搜索、类别、排序、分页）与详情
//   上传   与插件同一套校验（branch.mjs 是从插件同步来的同一份源码）；作者密钥只存散列
//   撤下   作者凭密钥撤下自己传的分支
//   举报   玩家举报不合规矩的分支，管理员处理
//   管理   读一支分支的内容（隐藏着的也读得到）、隐藏、删除、处理举报
//   限流   按来访地址（散列后）计次，上传与举报有上限；读不限
//
// 数据在 D1（一张 SQLite）：branches 每支一行、只留最新一版；reports 举报；buckets 限流的计数。建表的语句在 schema.sql。

import { BRANCH_FORMAT, BRANCH_SCHEMA, checkBranch } from './branch.js';

// 一页至多列这么多支。
export const PAGE_SIZE = 20;
// 工坊至多收这么多支分支：再多的要到数据库的存储上限了。
export const MAX_BRANCHES = 5000;
// 上传与撤下时带的作者密钥：48 位小写十六进制（插件与本站编辑器起的都是这个样子）。
const KEY = /^[0-9a-f]{48}$/;
const BRANCH = /^[a-z0-9]{12}$/;
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const SORTS = {
    new: 'updated DESC, id ASC',
    downloads: 'downloads DESC, updated DESC, id ASC',
    name: 'name ASC, id ASC',
};
const KINDS = ['tech', 'part', 'thought', 'mixed'];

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
    const publicOf = row => ({
        id: row.id, name: row.name, kind: row.kind, author: row.author, summary: row.summary,
        version: row.version, nodes: row.nodes, size: row.size, downloads: row.downloads, created: row.created, updated: row.updated,
        spread: typeof row.spread === 'string' ? JSON.parse(row.spread) : { eras: [], acts: {} },
    });
    const rowOf = id => db.prepare('SELECT * FROM branches WHERE id = ?').bind(id).first();
    // 来访地址只存散列：加上管理密钥当料，散列没法反推回地址。
    const tag = async ip => (await sha256(`${salt}:${ip}`)).slice(0, 32);
    const needKey = key => {
        if (!KEY.test(String(key ?? ''))) throw new Refused(401, '要带作者密钥：48 位的字母数字。头一回上传时记下它，往后改这一支、撤下它都要它。');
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

    async function erase(id) {
        await db.batch([
            db.prepare('DELETE FROM reports WHERE branch_id = ?').bind(id),
            db.prepare('DELETE FROM branches WHERE id = ?').bind(id),
        ]);
    }

    return {
        contract: () => contract,

        async list({ q = '', kind = '', sort = 'new', page = '1' } = {}) {
            if (sort && !SORTS[sort]) throw new Refused(400, '排序只认 new（最近更新）、downloads（最多下载）、name（名称）。');
            if (kind && !KINDS.includes(kind)) throw new Refused(400, '类别只认 tech（科技）、part（进化部件）、thought（思想）、mixed（混合）。');
            const where = ['hidden = 0'];
            const params = [];
            if (kind) {
                where.push('kind = ?');
                params.push(kind);
            }
            const words = String(q ?? '').trim().slice(0, 40);
            if (words) {
                const like = `%${literal(words.toLowerCase())}%`;
                where.push("(name LIKE ? ESCAPE '\\' OR summary LIKE ? ESCAPE '\\' OR author LIKE ? ESCAPE '\\' OR terms LIKE ? ESCAPE '\\')");
                params.push(like, like, like, like);
            }
            const total = (await db.prepare(`SELECT COUNT(*) AS total FROM branches WHERE ${where.join(' AND ')}`).bind(...params).first()).total;
            const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
            const wanted = Math.floor(Number(page)) || 1;
            const current = Math.max(1, Math.min(wanted, pages));
            const { results } = await db.prepare(
                `SELECT id, name, kind, author, summary, version, nodes, size, downloads, created, updated, spread FROM branches
                 WHERE ${where.join(' AND ')} ORDER BY ${SORTS[sort || 'new']} LIMIT ? OFFSET ?`,
            ).bind(...params, PAGE_SIZE, (current - 1) * PAGE_SIZE).all();
            return { items: results.map(publicOf), page: current, pages, total, page_size: PAGE_SIZE };
        },

        // 详情。取一次算下载一次。
        async detail(id) {
            const row = await db.prepare('SELECT * FROM branches WHERE id = ? AND hidden = 0').bind(id).first();
            if (!row) throw new Refused(404, '工坊里没有这一支分支。');
            await db.prepare('UPDATE branches SET downloads = downloads + 1 WHERE id = ?').bind(id).run();
            return { branch: publicOf({ ...row, downloads: row.downloads + 1 }), pkg: JSON.parse(row.pkg) };
        },

        // 上传一支分支。id 写着的时候是给那一支传新版本：要带它原作者的密钥。版本号由工坊记，每次加一。
        // 被管理员隐藏的那一支照样能传新版本，传完还是隐藏的，要等管理员放开。
        async upload({ pkg, id = '', key, ip }) {
            needKey(key);
            const who = await tag(ip);
            if (!(await allow(`up:${who}`, 10, HOUR)) || !(await allow(`up:${who}`, 50, DAY))) throw new Refused(429, '传得太勤了，过一会儿再来。');
            const checked = checkBranch(pkg, contract);
            if (checked.problems.length) throw new Refused(400, `这支分支有 ${checked.problems.length} 处不合格，传不上来。`, checked.problems);
            const hash = await sha256(String(key));
            const text = JSON.stringify(packageOf(checked));
            const at = stamp();
            // 表里各列的次序：名字、类型、作者、简介、节点数、字数、分支包、搜索的词、长在哪一段。
            const fields = [checked.meta.name, checked.kind, checked.meta.author, checked.meta.summary, checked.nodes.length, text.length, text, termsOf(checked), spreadOf(checked, contract)];
            const target = String(id ?? '');
            if (target) {
                if (!BRANCH.test(target)) throw new Refused(400, '分支的编号不对。');
                const row = await rowOf(target);
                if (!row) throw new Refused(404, '工坊里没有这一支分支。');
                if (row.key_hash !== hash) throw new Refused(403, '作者密钥不对：这一支不是这把密钥传的。');
                await db.prepare(
                    'UPDATE branches SET name = ?, kind = ?, author = ?, summary = ?, nodes = ?, size = ?, pkg = ?, terms = ?, spread = ?, updated = ?, version = version + 1 WHERE id = ?',
                ).bind(...fields, at, target).run();
                const next = await rowOf(target);
                return { id: target, version: next.version, created: false, branch: publicOf(next) };
            }
            const total = (await db.prepare('SELECT COUNT(*) AS total FROM branches').first()).total;
            if (total >= MAX_BRANCHES) throw new Refused(503, '工坊装满了，暂时收不下新的分支。');
            // 编号是随手起的，万一撞上就再起一个。
            for (let attempt = 0; attempt < 5; attempt++) {
                const made = fresh();
                try {
                    await db.prepare(
                        `INSERT INTO branches (id, name, kind, author, summary, version, nodes, size, pkg, terms, spread, key_hash, downloads, hidden, created, updated)
                         VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?)`,
                    ).bind(made, ...fields, hash, at, at).run();
                } catch (error) {
                    if (attempt < 4 && /UNIQUE/i.test(String(error?.message ?? error))) continue;
                    throw error;
                }
                return { id: made, version: 1, created: true, branch: publicOf(await rowOf(made)) };
            }
            throw new Refused(503, '编号发重了，再试一次。');
        },

        // 作者撤下自己传的分支：连它的举报一起。
        async remove(id, key) {
            needKey(key);
            const row = await rowOf(id);
            if (!row) throw new Refused(404, '工坊里没有这一支分支。');
            if (row.key_hash !== await sha256(String(key))) throw new Refused(403, '作者密钥不对：这一支不是这把密钥传的。');
            await erase(id);
            return { ok: true };
        },

        async report(id, text, ip) {
            const said = String(text ?? '').replace(/[\u0000-\u0009\u000b\u000c\u000e-\u001f\u007f]/g, '').trim();
            if (said.length < 2 || said.length > 300) throw new Refused(400, '举报要写 2 到 300 字，说清哪里不合规矩。');
            if (!(await allow(`rp:${await tag(ip)}`, 20, DAY))) throw new Refused(429, '举报提得太勤了，过一会儿再来。');
            // 隐藏的那一支玩家已经看不见，不必再举报。
            if (!(await db.prepare('SELECT id FROM branches WHERE id = ? AND hidden = 0').bind(id).first())) throw new Refused(404, '工坊里没有这一支分支。');
            await db.prepare('INSERT INTO reports (branch_id, text, created) VALUES (?, ?, ?)').bind(id, said, stamp()).run();
            return { ok: true };
        },

        admin: {
            async overview() {
                const { results } = await db.prepare(
                    `SELECT b.*, (SELECT COUNT(*) FROM reports r WHERE r.branch_id = b.id AND r.resolved = 0) AS open
                     FROM branches b ORDER BY b.updated DESC, b.id ASC`,
                ).all();
                const notes = await db.prepare(
                    `SELECT r.id, r.branch_id, r.text, r.created, b.name AS branch_name FROM reports r
                     LEFT JOIN branches b ON b.id = r.branch_id WHERE r.resolved = 0 ORDER BY r.created DESC LIMIT 200`,
                ).all();
                return {
                    branches: results.map(row => ({ ...publicOf(row), hidden: row.hidden === 1, reports: row.open })),
                    reports: notes.results.map(row => ({ id: row.id, branch_id: row.branch_id, branch_name: row.branch_name, text: row.text, created: row.created })),
                };
            },
            // 读一支分支的内容：隐藏着的也读得到，不算下载。管理页审读用。
            async detail(id) {
                const row = await rowOf(id);
                if (!row) throw new Refused(404, '工坊里没有这一支分支。');
                return { branch: { ...publicOf(row), hidden: row.hidden === 1 }, pkg: JSON.parse(row.pkg) };
            },
            // 隐藏的分支不列出来、也取不到；作者的密钥照旧能传新版本。
            async hide(id, hidden) {
                if (!(await rowOf(id))) throw new Refused(404, '工坊里没有这一支分支。');
                await db.prepare('UPDATE branches SET hidden = ? WHERE id = ?').bind(hidden ? 1 : 0, id).run();
                return { ok: true, hidden: Boolean(hidden) };
            },
            async remove(id) {
                if (!(await rowOf(id))) throw new Refused(404, '工坊里没有这一支分支。');
                await erase(id);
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
