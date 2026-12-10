// 工坊网页的单元测试：node --test tests/*.test.mjs
//
// 页面的脚本不在 Node 里跑（它们一上来就碰 document）。这里对三个页面的静态部分把好关：
//   模块图   每一页的脚本真连一遍：每个 import 都找得到文件、对得上 export。写错一个名字整页的脚本就起不来，
//            而 node --check 只看语法、看不出来。连上了之后才开始求值，撞上浏览器才有的全局才停。
//   图标     页面里用到的每个图标名字都在图标表里：写错的名字画出来是一格空白，看着像是漏画了。
//   引用     三个页面引到的脚本与样式都在。

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { icon } from '../public/assets/ui.js';

const publicDir = fileURLToPath(new URL('../public/', import.meta.url));
const assets = path.join(publicDir, 'assets');

test('每一页的模块图连得上：import 都找得到文件、对得上 export', async t => {
    if (typeof registerHooks !== 'function') return t.skip('这一版 Node 没有 module.registerHooks（要 22.15 以上），这一项测不了。');
    const hooks = registerHooks({
        resolve(specifier, context, nextResolve) {
            // 页面里写的是站内绝对路径（/lib/contract.js）：换成 public/ 下的文件。
            if (specifier.startsWith('/')) return { url: pathToFileURL(path.join(publicDir, specifier)).href, shortCircuit: true };
            return nextResolve(specifier, context);
        },
    });
    try {
        for (const page of ['index', 'admin', 'editor']) {
            const stopped = await import(pathToFileURL(path.join(assets, page + '.js')).href).then(() => null, error => error);
            assert.ok(stopped, `${page}.js 在 Node 里一路跑到底了：它一上来就该碰 document`);
            assert.ok(!(stopped instanceof SyntaxError), `${page}.js 的模块图有断的：${stopped.message}`);
            assert.ok(stopped instanceof ReferenceError, `${page}.js 没连上就停了：${stopped.message}`);
        }
    } finally {
        hooks.deregister();
    }
});

test('页面里用到的图标都在图标表里', () => {
    const used = new Set();
    for (const name of readdirSync(assets).filter(name => name.endsWith('.js'))) {
        for (const [, call] of readFileSync(path.join(assets, name), 'utf8').matchAll(/\bicon\(([^()]*)\)/g)) {
            for (const [, word] of call.matchAll(/'([a-z]+)'/g)) used.add(word);
        }
    }
    assert.ok(used.size >= 15, `只找到 ${used.size} 个图标名字，找法多半不对`);
    for (const name of used) assert.match(icon(name), /<(?:path|circle|rect)\b/, `图标「${name}」不在图标表里，画出来是空白`);
});

test('三个页面引到的脚本与样式都在', () => {
    for (const page of ['index', 'admin', 'editor']) {
        const source = readFileSync(path.join(publicDir, page + '.html'), 'utf8');
        // 站内绝对路径里，指着文件的是 /assets/…；其余是站内的页面。
        for (const [, url] of source.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) {
            assert.ok(existsSync(path.join(publicDir, url)), `${page}.html 引到的 ${url} 不在`);
        }
        assert.match(source, /name="viewport" content="width=device-width, initial-scale=1"/, `${page}.html 少了 viewport`);
        assert.match(source, /<html lang="zh-CN">/, `${page}.html 少了 lang`);
    }
});
