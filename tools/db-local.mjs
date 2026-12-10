// 本机预览的那份数据建表，并给早就建了表的库补上缺的列。在 07-创意工坊 下：npm run db:local
//
// 数据落在 .wrangler/state/ 里，与线上无关。头一回起 wrangler pages dev 之前先跑它：不建表，分支的列表与上传都报错。

import { fileURLToPath } from 'node:url';

import { upgrade } from './upgrade.mjs';
import { wrangler } from './wrangler.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

const schema = wrangler(['d1', 'execute', 'jinhua-workshop', '--local', '--file', 'schema.sql'], { cwd: root });
if (!schema.ok) {
    console.error('本机的那份数据没有建成表：\n' + schema.text.trim().split('\n').slice(-6).join('\n'));
    process.exitCode = 1;
} else {
    console.log('本机的那份数据：表建好了。');
    const noted = upgrade('local');
    if (noted) console.log(noted);
}
