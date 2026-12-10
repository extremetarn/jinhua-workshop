// D1 的接口，搭在 node:sqlite 上，给测试用。
// 只做了服务端用到的那几个：prepare().bind().first()/run()/all() 与 batch()。参数写多写少都会报错，和真的 D1 一样。

import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

export async function createD1(schemaUrl, { blobs = 'uint8' } = {}) {
    const db = new DatabaseSync(':memory:');
    db.exec(readFileSync(schemaUrl, 'utf8'));

    // 图片从库里读出来时长什么样，照 D1 在不同地方给的写法：'uint8' 是 Uint8Array（node:sqlite 原样给的），
    // 'array' 是字节数组（本机预览里的 D1 给的），'buffer' 是 ArrayBuffer（线上的 D1 给的）。服务端三种都得认。
    const shape = row => {
        if (!row || typeof row !== 'object' || blobs === 'uint8') return row;
        return Object.fromEntries(Object.entries(row).map(([key, value]) => {
            if (!ArrayBuffer.isView(value)) return [key, value];
            const bytes = new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
            return [key, blobs === 'array' ? [...bytes] : bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)];
        }));
    };

    class Statement {
        constructor(sql, params = []) {
            this.sql = sql;
            this.params = params;
        }

        bind(...params) {
            return new Statement(this.sql, params);
        }

        async run() {
            const { changes, lastInsertRowid } = db.prepare(this.sql).run(...this.params);
            return { success: true, results: [], meta: { changes: Number(changes), last_row_id: Number(lastInsertRowid) } };
        }

        async first() {
            return shape(db.prepare(this.sql).get(...this.params) ?? null);
        }

        async all() {
            return { success: true, results: db.prepare(this.sql).all(...this.params).map(shape), meta: {} };
        }
    }

    return {
        prepare: sql => new Statement(sql),
        batch: async statements => Promise.all(statements.map(item => item.run())),
        close: () => db.close(),
    };
}
