// 给早就建了表的库补上缺的列。线上那份由部署脚本顺手跑（npm run deploy），本机预览的那份是 npm run db:local（tools/db-local.mjs）。
//
// schema.sql 只管建表：表已经在的，它一个字不动。所以表建好之后新加的列要在这里补——
// 先探一下那一列在不在，不在才补，补过了再跑什么都不做。

import { fileURLToPath } from 'node:url';

import { wrangler } from './wrangler.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const NAME = 'jinhua-workshop';

// 要补的列：表、列、补列的那一句、探它在不在的那一句。语句经 shell 交给 wrangler，所以外头裹一层双引号；里头只有单引号。
const COLUMNS = [
    ['reports', 'kind', "ALTER TABLE reports ADD COLUMN kind TEXT NOT NULL DEFAULT 'branch'", 'SELECT kind FROM reports LIMIT 0'],
];

// place 是 remote（线上）或 local（本机预览）。返回一句话说明补了什么，什么都不用补时是空串。
export function upgrade(place) {
    const flag = place === 'remote' ? '--remote' : '--local';
    for (const [table, column, statement, probe] of COLUMNS) {
        const look = wrangler(['d1', 'execute', NAME, flag, '--json', '--command', `"${probe}"`], { cwd: root });
        if (look.ok) continue;
        // 只认“没有这一列”：别的毛病（连不上、没登录）原样报出来，不去动表。
        if (!new RegExp(`no such column:\\s*${column}`, 'i').test(look.text)) {
            throw new Error(`查 ${table} 表里有没有 ${column} 这一列时没有做成：\n${look.text.trim().split('\n').slice(-6).join('\n')}`);
        }
        const done = wrangler(['d1', 'execute', NAME, flag, '--yes', '--command', `"${statement}"`], { cwd: root });
        if (!done.ok) throw new Error(`给 ${table} 表补 ${column} 这一列没有做成：\n${done.text.trim().split('\n').slice(-6).join('\n')}`);
        return `${table} 表补上了 ${column} 这一列。`;
    }
    return '';
}
