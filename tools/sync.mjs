// 把插件里的东西同步到工坊：两份校验（06-插件源码/branch.mjs 分支的、design.mjs 设计与组件的）与它们核对时对着的数据
// （06-插件源码/data/ 下的契约、设计器定义、舰装索引）。
// 服务端核对上传用一份（functions/_lib），网页用一份（public/lib），加上插件自己那份，同出一源。
// 单独改了插件就跑一次：npm run sync。组卡（04-组装与校验/build_all.py）每回都会顺手跑它，并在终验里核对。
// tests/server.test.mjs 钉住各处逐字相同。
//
// 这份工坊单独拷下来自己搭的时候，旁边没有插件的源码：生成件已经带着，不必同步，脚本说一声就走。

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { jsonModule } from './json-module.mjs';

const plugin = new URL('../../06-插件源码/', import.meta.url);
const root = new URL('../', import.meta.url);
const place = path => fileURLToPath(new URL(path, root));
// 读文字，换行一律写成 LF：检出的机器换行符可能不同，生成件不跟着变。
const text = url => readFileSync(url, 'utf8').replace(/\r\n/g, '\n');

if (!existsSync(new URL('branch.mjs', plugin)) || !existsSync(new URL('data/contract.json', plugin))) {
    console.log('旁边没有 06-插件源码：这份工坊是单独拷下来的，生成件已经带着，不必同步。');
    process.exit(0);
}

mkdirSync(place('functions/_lib'), { recursive: true });
mkdirSync(place('public/lib'), { recursive: true });

// 插件里的源文件、它是什么、拷到工坊的哪几处、是照抄还是包成模块。每行的第一处给服务端，第二处给网页。
// 网页拿校验在传之前先核一遍，拿几份索引把设计写成读得懂的样子：样式的名字、舰体与舰装的名字、部位的名字。
const sources = [
    ['branch.mjs', '分支的校验', ['functions/_lib/branch.js', 'public/lib/branch.js'], false],
    ['design.mjs', '设计与组件的校验', ['functions/_lib/design.js', 'public/lib/design.js'], false],
    ['data/contract.json', '契约', ['functions/_lib/contract.js', 'public/lib/contract.js'], true],
    ['data/designers.json', '设计器定义', ['functions/_lib/designers.js', 'public/lib/designers.js'], true],
    ['data/ship-index.json', '舰装索引', ['functions/_lib/ship-index.js', 'public/lib/ship-index.js'], true],
];

const said = [];
for (const [source, name, targets, packed] of sources) {
    if (!existsSync(new URL(source, plugin))) throw new Error(`插件里没有 ${source}：插件与这份工坊的版本对不上。`);
    const raw = text(new URL(source, plugin));
    for (const target of targets) writeFileSync(place(target), packed ? jsonModule(raw, source) : raw, 'utf8');
    said.push(`${name}（${source}）`);
}

const made = name => JSON.parse(text(new URL(`data/${name}`, plugin)));
const contract = made('contract.json');
const designers = made('designers.json').designers;
const styles = designers.reduce((sum, item) => sum + item.slots.reduce((count, slot) => count + (slot.styles?.length ?? 0), 0), 0);
const ships = made('ship-index.json');
console.log(`已同步：${said.join('、')}。`);
console.log(`契约的目录版本 ${contract.build}，${Object.keys(contract.nodes).length} 个节点，${contract.reserved.length} 个已有的名字；`
    + `设计器 ${designers.length} 件、${styles} 个样式；舰装索引 ${ships.hulls.length} 种舰体、${Object.keys(ships.equipment).length} 件舰装。`);
