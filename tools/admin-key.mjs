// 给工坊设管理密钥：起一把新的随机密钥，送进站点的机密，让站点带着它重新上线，核对过了才显示这一次。
// 它不写进任何文件。收好它：管理页（/admin.html）要用。重跑会换一把新的，旧的立刻作废。
// 在 07-创意工坊 下跑（先跑过 npm run deploy，站点已经在了）：npm run admin-key
//
// 设完要再部署一次：wrangler 给 Pages 设密钥只改项目的生产配置（留给往后的部署），正在跑的那一个部署不会自己带上它。

import { fileURLToPath } from 'node:url';

import { wrangler } from './wrangler.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const NAME = 'jinhua-workshop';
const SITE = `https://${NAME}.pages.dev`;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const key = [...crypto.getRandomValues(new Uint8Array(24))].map(byte => byte.toString(16).padStart(2, '0')).join('');

const call = (args, options) => {
    const { ok, text } = wrangler(args, { cwd: root, ...options });
    // 出错时只留最后几行。
    return { ok, text: text.trim().split('\n').slice(-8).join('\n') };
};

// 线上的管理接口认不认这把钥匙：认了、还不认、连不上。
async function askSite() {
    try {
        const response = await fetch(SITE + '/api/admin', { headers: { 'X-Admin-Key': key }, signal: AbortSignal.timeout(15000) });
        return response.status === 200 ? 'yes' : 'no';
    } catch (error) {
        return 'unreachable';
    }
}

async function main() {
    const put = call(['pages', 'secret', 'put', 'ADMIN_KEY', '--project-name', NAME], { input: key + '\n' });
    if (!put.ok) throw new Error(`密钥没有送进站点（要先跑过 npm run deploy，站点在了才设得了）：\n${put.text}`);

    const deploy = call(['pages', 'deploy', '--commit-dirty=true']);
    if (!deploy.ok) throw new Error(`站点没能带着新密钥重新上线。这一把不显示了：查清缘由之后跑 npm run deploy，再跑一次 npm run admin-key 换一把。\n${deploy.text}`);

    // 刚上线要缓一缓才认。连不上的照实说，不冒认。
    let verdict = 'unreachable';
    for (let attempt = 0; attempt < 6; attempt++) {
        verdict = await askSite();
        if (verdict !== 'no') break;
        await sleep(4000);
    }
    const said = { yes: '，线上已经认它', no: '；线上暂时还不认它，过一会儿到管理页试一下，不行就再跑一次 npm run deploy', unreachable: '；没能连上线上核对，到管理页试一下' }[verdict];
    console.log(`管理密钥设好了${said}。它只显示这一次，不保存在任何文件里，请自己收好：\n\n    ${key}\n`);
}

main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
