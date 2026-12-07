// 给工坊设管理密钥：起一把新的随机密钥，直接送进站点的机密里，只在终端里显示这一次。
// 它不写进任何文件。收好它：管理页（/admin.html）要用。重跑会换一把新的，旧的立刻作废。
// 在 07-创意工坊 下跑：npm run admin-key

import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const key = [...crypto.getRandomValues(new Uint8Array(24))].map(byte => byte.toString(16).padStart(2, '0')).join('');

const result = spawnSync('wrangler', ['pages', 'secret', 'put', 'ADMIN_KEY', '--project-name', 'jinhua-workshop'], {
    cwd: root, input: key + '\n', encoding: 'utf8', shell: process.platform === 'win32',
    env: { ...process.env, WRANGLER_SEND_METRICS: 'false' },
});
if (result.status !== 0) {
    console.error('没有设成：\n' + `${result.stdout ?? ''}${result.stderr ?? ''}`.trim().split('\n').slice(-8).join('\n'));
    process.exitCode = 1;
} else {
    console.log(`管理密钥设好了。它只显示这一次，不保存在任何文件里，请自己收好：\n\n    ${key}\n`);
}
