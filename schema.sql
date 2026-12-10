-- 进化长征 · 创意工坊 的数据表。首次部署与每次改表后执行一次：
--   wrangler d1 execute jinhua-workshop --remote --file=schema.sql
-- 语句都带 IF NOT EXISTS，重复执行不会出错。表建好之后再往里加的列这里补不上（表已经在的它不动），
-- 那是 tools/upgrade.mjs 的事：npm run deploy 与 npm run db:local 都会顺手跑它。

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

-- 作品：设计器里做出来的组件与设计，每件一行，只留最新一版。kind 分是哪一类（component 组件、design 设计）。
--   designer   属于哪件设计器（species 种族、building 建筑、wonder 奇观、festival 节日、megastructure 巨构、ship 舰船）
--   category   组件记它用在哪（部位的编号，舰装的写它所属的系统）；设计记它所属的设计器
--   pkg        规范化后存下来的那一份：设计里用到的组件整份带着
--   terms      搜得到它的词：名字、简介、作者、设计器的名字，组件另有部位与舰装的原创设定，设计另有题目、文字栏、样式、颜色与组件的名字
--   其余各列与 branches 相同
CREATE TABLE IF NOT EXISTS works (
    id          TEXT PRIMARY KEY,
    kind        TEXT NOT NULL,
    name        TEXT NOT NULL,
    designer    TEXT NOT NULL,
    category    TEXT NOT NULL,
    author      TEXT NOT NULL,
    summary     TEXT NOT NULL,
    version     INTEGER NOT NULL,
    size        INTEGER NOT NULL,
    pkg         TEXT NOT NULL,
    terms       TEXT NOT NULL,
    key_hash    TEXT NOT NULL,
    downloads   INTEGER NOT NULL DEFAULT 0,
    hidden      INTEGER NOT NULL DEFAULT 0,
    created     INTEGER NOT NULL,
    updated     INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS works_listed ON works (kind, hidden, updated DESC);
CREATE INDEX IF NOT EXISTS works_downloads ON works (kind, hidden, downloads DESC);
CREATE INDEX IF NOT EXISTS works_name ON works (kind, name);
CREATE INDEX IF NOT EXISTS works_designer ON works (kind, designer);

-- 封面：分支、组件、设计都可以带一张。存的是图片本身（PNG、WebP、JPEG）：data 是封面，thumb 是列表里用的缩略图。
--   kind 与 item_id 合起来指明是哪一件的。
--   stamp  换封面的时候记下的数，只升不降：取图的地址带着它，换了封面不会拿到旧的。
CREATE TABLE IF NOT EXISTS covers (
    kind        TEXT NOT NULL,
    item_id     TEXT NOT NULL,
    type        TEXT NOT NULL,
    width       INTEGER NOT NULL,
    height      INTEGER NOT NULL,
    data        BLOB NOT NULL,
    thumb_type  TEXT NOT NULL,
    thumb       BLOB NOT NULL,
    stamp       INTEGER NOT NULL,
    PRIMARY KEY (kind, item_id)
);

-- 举报：玩家说哪一样东西哪里不合规矩。resolved 为 1 是管理员处理过的。
--   kind       它是哪一类：branch 分支、component 组件、design 设计
--   branch_id  被举报的那一件的编号（三类都用这一列，列名沿用）
CREATE TABLE IF NOT EXISTS reports (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    kind        TEXT NOT NULL DEFAULT 'branch',
    branch_id   TEXT NOT NULL,
    text        TEXT NOT NULL,
    created     INTEGER NOT NULL,
    resolved    INTEGER NOT NULL DEFAULT 0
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
