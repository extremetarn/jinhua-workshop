// 创意工坊 · 分支的详情页：把存下来的那一份分支包写成人读得懂的样子。首页与管理页的「看内容」用的都是它。

import contract from '/lib/contract.js';
import { art } from './art.js';
import { identity } from './design-view.js';
import { KIND_NAMES, eraName, h, icon, laneName, nodeName, number, twig, when } from './ui.js';

const effectText = effects => Object.entries(effects ?? {}).map(([name, value]) => {
    const term = contract.terms.find(item => item.name === name);
    return `${name} ${Number(value) >= 0 ? '+' : ''}${value}${term?.kind === '百分比' ? '%' : ''}`;
}).join('、');

// 前置里的一个编号：分支里的节点写它的名字，树上原有的节点也写名字，后面都跟着编号。
const reference = (pkg, id) => {
    const own = pkg.nodes.find(node => node.id === id);
    return `${own?.name ?? nodeName(contract, id)}〔${id}〕`;
};

// 这一支挂在哪些时代：名字后面括号里是这一时代的节点数（只有一个时不写）。
export const where = spread => spread.eras
    .map(([era, count]) => eraName(contract, era) + (count > 1 ? `（${count} 个）` : ''))
    .join('、');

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

// 一支分支的详情页。actions 是下载与举报两颗按钮（管理页看内容时不带）；
// back 是返回列表的地址：不写是分支列表，空串是不放返回（管理页的对话框自己有关闭）。
export function branchDetail({ branch, pkg }, actions, back = '/') {
    const made = String(pkg.meta.contract ?? '');
    const madeFor = made === contract.build
        ? `照着现在这棵树写的（目录版本 ${contract.build}）。`
        : made
            ? `照着另一版树写的（目录版本 ${made}）：个别前置或词条可能对不上，启用时插件会再核对一遍。`
            : '没有记是对着哪一版树写的：启用时插件会核对一遍。';
    return h('div', { class: 'detail' },
        back ? h('a', { class: 'back', href: back }, h('span', { html: icon('back') }), '返回列表') : null,
        branch.cover ? art({ cover: branch.cover, large: true }) : null,
        h('div', { class: 'detail-head' },
            h('div', { class: 'detail-title' }, h('h1', { text: branch.name }), h('span', { class: 'kind kind-' + branch.kind, text: KIND_NAMES[branch.kind] ?? branch.kind })),
            h('p', { class: 'byline', text: `${branch.author} · 第 ${branch.version} 版 · ${branch.nodes} 个节点 · 下载 ${number(branch.downloads)} · 更新于 ${when(branch.updated)}` }),
            identity(branch.id),
            h('p', { class: 'detail-summary', text: branch.summary }),
            pkg.meta.description ? h('div', { class: 'rich detail-description', text: pkg.meta.description }) : null,
            actions.length ? h('div', { class: 'row detail-actions' }, ...actions) : null,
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
