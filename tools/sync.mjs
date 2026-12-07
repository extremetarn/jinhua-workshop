// 把插件里的两样东西同步到工坊：分支的校验（06-插件源码/branch.mjs）与这棵树的契约（06-插件源码/data/contract.json）。
// 服务端核对上传用一份（functions/_lib），网页编辑器核对用一份（public/lib），加上插件自己那份，三处同出一源。
// 单独改了插件就跑一次：npm run sync。组卡（04-组装与校验/build_all.py）每回都会顺手跑它，并在终验里核对。
// tests/server.test.mjs 钉住三处逐字相同。
//
// 这份工坊单独拷下来自己搭的时候，旁边没有插件的源码：生成件已经带着，不必同步，脚本说一声就走。

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { contractModule } from './contract-module.mjs';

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

const branch = text(new URL('branch.mjs', plugin));
for (const target of ['functions/_lib/branch.js', 'public/lib/branch.js']) writeFileSync(place(target), branch, 'utf8');
const contract = text(new URL('data/contract.json', plugin));
const moduleText = contractModule(contract);
for (const target of ['functions/_lib/contract.js', 'public/lib/contract.js']) writeFileSync(place(target), moduleText, 'utf8');

const made = JSON.parse(contract);
console.log(`已同步：分支校验 branch.mjs、契约（目录版本 ${made.build}，${Object.keys(made.nodes).length} 个节点，${made.reserved.length} 个已有的名字）。`);
