// 部署创意工坊。在 07-创意工坊 下跑：npm run deploy
//
//   1. 确认 wrangler 登录着（没登录的先跑 wrangler login，在浏览器里点一次授权）
//   2. 建好 D1 数据库，编号写进 wrangler.toml（只头一回）
//   3. 建表（语句都带 IF NOT EXISTS，重复执行无害）
//   4. 建好 Pages 站点（只头一回）
//   5. 上传 public/ 与 functions/
//   6. 从线上读回契约，核对与本地带的是同一版
//
// 管理密钥另设一把：node tools/admin-key.mjs
// 走代理的话先给环境变量 HTTPS_PROXY（例如 http://127.0.0.1:10090）。

import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import contract from '../functions/_lib/contract.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const NAME = 'jinhua-workshop';
const SITE = `https://${NAME}.pages.dev`;
const PLACEHOLDER = '00000000-0000-0000-0000-000000000000';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function wrangler(args, { input, allow = () => false } = {}) {
    const result = spawnSync('wrangler', args, { cwd: root, input, encoding: 'utf8', shell: process.platform === 'win32', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } });
    const text = `${result.stdout ?? ''}${result.stderr ?? ''}`;
    if (result.status !== 0 && !allow(text)) {
        // wrangler 的输出里带着账号的信息，只留报错那几行。
        throw new Error(`wrangler ${args.join(' ')} 没有做成（退出码 ${result.status}）：\n${text.trim().split('\n').slice(-12).join('\n')}`);
    }
    return text;
}

async function main() {
    if (/not authenticated/i.test(wrangler(['whoami'], { allow: () => true }))) {
        throw new Error('wrangler 还没有登录：先跑 wrangler login，在浏览器里点一次授权，再跑 npm run deploy。');
    }
    console.log('1. wrangler 已登录。');

    let config = readFileSync(root + 'wrangler.toml', 'utf8');
    if (config.includes(PLACEHOLDER)) {
        const made = wrangler(['d1', 'create', NAME, '--location', 'apac'], { allow: text => /already exists/i.test(text) });
        const id = /database_id\s*=\s*"([0-9a-f-]{36})"/.exec(made)?.[1]
            ?? JSON.parse(wrangler(['d1', 'list', '--json'])).find(item => item.name === NAME)?.uuid;
        if (!id) throw new Error('建好了数据库，却没拿到它的编号。');
        config = config.replace(PLACEHOLDER, id);
        writeFileSync(root + 'wrangler.toml', config, 'utf8');
        console.log(`2. 数据库建好了，编号 ${id} 写进了 wrangler.toml。`);
    } else {
        console.log('2. 数据库已经在配置里。');
    }

    wrangler(['d1', 'execute', NAME, '--remote', '--file', 'schema.sql', '--yes']);
    console.log('3. 表建好了。');

    wrangler(['pages', 'project', 'create', NAME, '--production-branch', 'main'], { allow: text => /already exists/i.test(text) });
    console.log('4. 站点有了。');

    wrangler(['pages', 'deploy', '--commit-dirty=true']);
    console.log(`5. 传上去了：${SITE}`);

    // 读回：线上带回来的契约要与本地带的是同一版。刚部署完要缓一缓才读得到。
    let online;
    for (let attempt = 0; attempt < 6 && online?.build !== contract.build; attempt++) {
        await sleep(4000);
        try {
            online = await (await fetch(SITE + '/api/contract', { signal: AbortSignal.timeout(15000) })).json();
        } catch (error) {
            online = { build: '', error: error.message };
        }
    }
    if (online?.build !== contract.build) throw new Error(`线上读回的契约与本地带的对不上：线上是 ${online?.build ?? online?.error}，本地是 ${contract.build}。`);
    console.log(`6. 线上的契约读回来了，目录版本 ${contract.build}，${Object.keys(contract.nodes).length} 个节点。`);

    const admin = await fetch(SITE + '/api/admin', { signal: AbortSignal.timeout(15000) }).then(response => response.json(), () => ({}));
    if (/没有设管理密钥/.test(admin.error ?? '')) console.log('\n管理密钥还没有设：跑 node tools/admin-key.mjs 设一把（只在终端里显示一次）。');
    else console.log('\n管理密钥已经设过。');
}

main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
