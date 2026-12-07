-- 进化长征 · 创意工坊 的数据表。首次部署与每次改表后执行一次：
--   wrangler d1 execute jinhua-workshop --remote --file=schema.sql
-- 语句都带 IF NOT EXISTS，重复执行不会出错。

-- 分支：每支一行，只留最新一版。
--   pkg       规范化后的分支包（JSON 文本）；下载到的就是它
--   terms     搜得到这支分支的词（小写，换行分开）：节点的名字与别名、解锁出来的东西的名字与别名、自带条目的触发词
--   spread    这支分支长在树的哪一段（JSON）：各幕的节点数与类型、各时代的节点数。列表页的枝形图与“挂在……”用它，不必取整支分支
--   key_hash  作者密钥的 SHA-256：改这一支、撤下这一支时要对上它。密钥本身不存
--   hidden    被管理员隐藏的不列出来、也取不到
CREATE TABLE IF NOT EXISTS branches (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    kind        TEXT NOT NULL,
    author      TEXT NOT NULL,
    summary     TEXT NOT NULL,
    version     INTEGER NOT NULL,
    nodes       INTEGER NOT NULL,
    size        INTEGER NOT NULL,
    pkg         TEXT NOT NULL,
    terms       TEXT NOT NULL,
    spread      TEXT NOT NULL DEFAULT '{}',
    key_hash    TEXT NOT NULL,
    downloads   INTEGER NOT NULL DEFAULT 0,
    hidden      INTEGER NOT NULL DEFAULT 0,
    created     INTEGER NOT NULL,
    updated     INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS branches_listed ON branches (hidden, updated DESC);
CREATE INDEX IF NOT EXISTS branches_downloads ON branches (hidden, downloads DESC);
CREATE INDEX IF NOT EXISTS branches_name ON branches (name);

-- 举报：玩家说哪一支哪里不合规矩。resolved 为 1 是管理员处理过的。
CREATE TABLE IF NOT EXISTS reports (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    branch_id  TEXT NOT NULL,
    text       TEXT NOT NULL,
    created    INTEGER NOT NULL,
    resolved   INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS reports_open ON reports (resolved, created DESC);
CREATE INDEX IF NOT EXISTS reports_branch ON reports (branch_id);

-- 限流的计数：一行是一个名字的一个窗口（名字里带着窗口的序号），count 是这个窗口里来过几次。
-- 过期的窗口由服务顺手清掉。
CREATE TABLE IF NOT EXISTS buckets (
    name    TEXT PRIMARY KEY,
    count   INTEGER NOT NULL,
    touched INTEGER NOT NULL
);
