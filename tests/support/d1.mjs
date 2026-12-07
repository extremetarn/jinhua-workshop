// D1 的接口，搭在 node:sqlite 上，给测试用。
// 只做了服务端用到的那几个：prepare().bind().first()/run()/all() 与 batch()。参数写多写少都会报错，和真的 D1 一样。

import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

export async function createD1(schemaUrl) {
    const db = new DatabaseSync(':memory:');
    db.exec(readFileSync(schemaUrl, 'utf8'));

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
            return db.prepare(this.sql).get(...this.params) ?? null;
        }

        async all() {
            return { success: true, results: db.prepare(this.sql).all(...this.params), meta: {} };
        }
    }

    return {
        prepare: sql => new Statement(sql),
        batch: async statements => Promise.all(statements.map(item => item.run())),
        close: () => db.close(),
    };
}
