// 调 wrangler：Windows 上 npm 装出来的是 wrangler.cmd，要经 shell 才起得来。
// 参数都是各个脚本里写死的（项目名、文件名这一类），拼成一整句交给 shell，不另带参数表。
// 返回成没成、退出码、两股输出与合在一起的全文。wrangler 的输出里带着账号的信息，要给人看的由调用的一方挑着留。
// 提示（走了代理之类）走错误那一股，`--json` 的结果在标准输出里，两股分着给。

import { spawnSync } from 'node:child_process';

export function wrangler(args, { cwd, input } = {}) {
    const result = spawnSync(['wrangler', ...args].join(' '), {
        cwd, input, encoding: 'utf8', shell: true,
        env: { ...process.env, WRANGLER_SEND_METRICS: 'false' },
    });
    const stdout = result.stdout ?? '';
    const stderr = result.stderr ?? '';
    return { ok: result.status === 0, status: result.status, stdout, stderr, text: stdout + stderr };
}
