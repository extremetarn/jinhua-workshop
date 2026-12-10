// 进化长征 · 创意工坊 · /api 下的一切
//
// 路由与应答在 _lib/http.mjs，规矩与数据在 _lib/service.mjs，分支的校验在 _lib/branch.mjs、设计与组件的校验在 _lib/design.mjs
// （两份都与插件是同一份源码）；核对时对着的数据——契约、设计器定义、舰装索引——也在 _lib 下，同是从插件同步来的。
// 每个请求现建一个服务：它不带状态，绑上这一回的数据库与管理密钥就行。

import contract from '../_lib/contract.js';
import { handle } from '../_lib/http.mjs';
import { createService } from '../_lib/service.mjs';

export async function onRequest(context) {
    return handle(context.request, context.env, createService({ db: context.env.DB, contract, salt: context.env.ADMIN_KEY ?? '' }));
}
