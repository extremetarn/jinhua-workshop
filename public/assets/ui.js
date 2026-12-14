// 三个页面共用的小零件：搭元素、格式化、图标、枝形图。

export const KIND_NAMES = { tech: '科技', part: '进化部件', thought: '思想', mixed: '混合' };
// 工坊里的三样东西：地址栏里的那一段（也是接口路径的最后一段）、单篇详情时地址栏里的名字、量词。
export const SHELVES = {
    packs: { one: 'pack', key: 'pack', unit: '个', label: '整合包' },
    branches: { one: 'branch', key: 'id', unit: '支', label: '分支' },
    components: { one: 'component', key: 'component', unit: '件', label: '组件' },
    designs: { one: 'design', key: 'design', unit: '件', label: '设计' },
};
// 五幕在故事里的先后：枝形图的底线按这个次序排。飞升不能挂东西，只留一个刻度。
const ACT_ORDER = ['germination', 'prehistory', 'civilization', 'wasteland', 'stars', 'ascension'];

// 搭一个元素。attrs 里 class、text、html（只放自己拼的 SVG）、on* 与普通的属性；孩子们可以是元素、文字， falsy 的跳过。
export function h(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
        if (value === undefined || value === null || value === false) continue;
        if (key === 'class') node.className = value;
        else if (key === 'text') node.textContent = value;
        else if (key === 'html') node.innerHTML = value;
        else if (key === 'dataset') Object.assign(node.dataset, value);
        else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2).toLowerCase(), value);
        else if (value === true) node.setAttribute(key, '');
        else node.setAttribute(key, String(value));
    }
    // icon() 给出来的是一段 <svg …>：当成图标放进去；别的字符串一律当文字。
    const put = child => {
        if (typeof child !== 'string' || !child.startsWith('<svg')) return node.append(child instanceof Node ? child : document.createTextNode(String(child)));
        const holder = document.createElement('span');
        holder.innerHTML = child;
        node.append(holder);
    };
    for (const child of children.flat(Infinity)) {
        if (child === undefined || child === null || child === false) continue;
        put(child);
    }
    return node;
}

export const number = value => Number(value).toLocaleString('en-US');

export function when(ms) {
    const date = new Date(Number(ms));
    if (Number.isNaN(date.getTime())) return '—';
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

// 图标：24 格，细线，跟着文字的颜色走。
const PATHS = {
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    upload: '<path d="M12 15V4M7.5 8.5L12 4l4.5 4.5"/><path d="M4.5 14.5v4a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-4"/>',
    download: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5"/><path d="M4.5 14.5v4a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-4"/>',
    flag: '<path d="M5.5 21V4"/><path d="M5.5 5h12.5l-2.5 4 2.5 4H5.5"/>',
    back: '<path d="M19 12H5M10.5 6.5L5 12l5.5 5.5"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    key: '<circle cx="8" cy="15.5" r="4.5"/><path d="M11.5 12.5L20 4M16.5 7.5l3 3M13.5 10.5l2 2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M5 7h14M9.5 7V4.5h5V7M7 7l1 13h8l1-13M10 10.5v6M14 10.5v6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17.2v.3"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="1.5"/><path d="M5.5 15.5h-1a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
    left: '<path d="M14.5 6L8.5 12l6 6"/>',
    right: '<path d="M9.5 6l6 6-6 6"/>',
    hide: '<path d="M3 3l18 18M10.6 6.2A9.6 9.6 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3 3.6M6.2 7.7A16.6 16.6 0 0 0 2.5 12S6 18 12 18a9.3 9.3 0 0 0 4-1"/>',
    show: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    file: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>',
    refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4"/>',
    pin: '<path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.5"/>',
    lock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="1.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    image: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M3.5 15.5l5-5 4.5 4.5 3-3 4.5 4.5"/><circle cx="9" cy="9.5" r="1.5"/>',
    pen: '<path d="M4 20l4.5-1L20 7.5a2.1 2.1 0 0 0-3-3L5.5 16z"/><path d="M14.5 7l3 3"/>',
};

export const escapeHtml = text => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

// 把一段文字放进剪贴板。成了回 true；浏览器不让放时回 false，由调用的一方另想办法。
export const copyText = async text => {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch (error) {
        return false;
    }
};

export const icon = (name, label = '') =>
    `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"${label ? ` role="img" aria-label="${label}"` : ''} fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${PATHS[name] ?? ''}</svg>`;

export function actOrder(contract) {
    return ACT_ORDER.filter(id => contract.acts.some(act => act.id === id));
}

export const actOf = (contract, eraId) => contract.eras.find(era => era.id === eraId)?.act ?? '';
export const eraName = (contract, eraId) => contract.eras.find(era => era.id === eraId)?.name ?? eraId;
export const laneName = (contract, code) => contract.lanes[code]?.name ?? code;
export const nodeName = (contract, id) => contract.nodes[id]?.[0] ?? id;

// 各幕上有多少节点、是哪些类型：{ 幕: [数目, 类型…] }。给一支分支的节点，或者工坊列表里算好的 spread。
export function actsOf(source, contract) {
    if (source?.acts) return source.acts;
    const acts = {};
    for (const node of source ?? []) {
        const act = actOf(contract, node.era);
        if (!act) continue;
        acts[act] ??= [0, new Set()];
        acts[act][0]++;
        acts[act][1].add(node.type);
    }
    return Object.fromEntries(Object.entries(acts).map(([act, [count, kinds]]) => [act, [count, [...kinds]]]));
}

// 枝形图：一条底线上按故事的先后排着几幕，哪一幕有节点就抽出一根枝，枝头圆点的大小是这一幕的节点数，
// 颜色是节点的类型（不止一类就是混合）。给人一眼看出这支分支长在树的哪一段；文字说明另给，所以图本身对读屏隐藏。
// 要幕名的时候，名字排在图的下面，一幕一格，格心正对枝的位置。图会跟着容器的宽窄缩放，名字不放进图里：
// 放进去会跟着缩到看不清。
export function twig(source, contract, { width = 240, labels = false } = {}) {
    const acts = actOrder(contract);
    const has = actsOf(source, contract);
    const slot = width / Math.max(1, acts.length);
    const base = 22;
    const height = 32;
    const parts = [`<line x1="4" y1="${base}" x2="${width - 4}" y2="${base}"/>`];
    acts.forEach((act, at) => {
        const x = Math.round(slot * (at + 0.5));
        const found = has[act];
        if (found?.[0]) {
            const r = 3 + Math.min(found[0], 8) * 0.7;
            const top = base - 6 - r;
            const kind = found[1].length === 1 ? found[1][0] : 'mixed';
            parts.push(`<line class="stem" x1="${x}" y1="${base}" x2="${x}" y2="${top + r}"/>`,
                `<circle cx="${x}" cy="${top.toFixed(1)}" r="${r.toFixed(1)}" style="fill: var(--kind-${kind})"/>`);
        } else {
            parts.push(`<circle cx="${x}" cy="${base}" r="1.5"/>`);
        }
    });
    const svg = `<svg class="twig" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true" focusable="false">${parts.join('')}</svg>`;
    if (!labels) return svg;
    const names = acts.map(act => `<span>${escapeHtml(contract.acts.find(item => item.id === act)?.name ?? act)}</span>`);
    return `<div class="twig-figure" aria-hidden="true">${svg}<div class="twig-labels" style="--slots: ${acts.length}">${names.join('')}</div></div>`;
}

// 品牌记号：一粒种子抽出的两根枝。
export const BRAND = '<svg viewBox="0 0 22 30" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M11 28V14"/><path d="M11 19C11 13 7 11 3 10c0 6 3 9 8 9z"/><path d="M11 14c0-6 4-8 8-9 0 6-3 9-8 9z"/><path d="M11 28c-3 0-5-1.4-6-3M11 28c3 0 5-1.4 6-3"/></svg>';
