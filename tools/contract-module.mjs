// 契约包成 ES 模块的写法：服务端的打包、网页的 <script type="module">、测试里的 import 都直接认。
// 同步脚本（tools/sync.mjs）写出来的是它，测试（tests/server.test.mjs）核对时用的也是它：两处不会走样。

export function contractModule(contract) {
    return `// 这一份由 tools/sync.mjs 从插件的数据（06-插件源码/data/contract.json）生成，不要手改：改了卡就重新组卡（build_all.py 会顺手同步）。\nexport default ${contract.trim()};\n`;
}
