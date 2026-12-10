// 创意工坊 · 卡片上的图：组件与设计在卡片上画什么。
// 有封面的画封面；没有的画一件线描的记号，按设计器各一样。

import { h } from './ui.js';

// 各设计器的线描记号：画在 160×90 的格子里，细线，跟着文字的颜色走。
const MARKS = {
    species: '<path d="M60 76V54M100 76V54"/><path d="M58 64c0-22 9-34 22-34s22 12 22 34"/><path d="M62 44L50 14l22 14M98 44l12-30-22 14"/><path d="M70 58h6M84 58h6M75 69c3 3 7 3 10 0"/><path d="M48 76h64"/>',
    building: '<path d="M22 78h116"/><path d="M40 78V66h80v12"/><path d="M56 66V38h48v28"/><path d="M46 38L80 16l34 22"/><path d="M72 66V50h16v16"/><path d="M62 44v22M98 44v22"/><path d="M80 8v8"/>',
    wonder: '<path d="M28 82h104"/><path d="M42 82v-8h76v8"/><path d="M52 74V46h56v28"/><path d="M58 46c0-17 10-28 22-28s22 11 22 28"/><path d="M62 74V54M74 74V54M86 74V54M98 74V54"/><path d="M80 8v10M72 18h16"/>',
    festival: '<path d="M80 6v14"/><path d="M66 20h28"/><path d="M64 20c-9 9-9 34 0 43h32c9-9 9-34 0-43z"/><path d="M72 20c-4 9-4 34 0 43M88 20c4 9 4 34 0 43M80 20v43"/><path d="M68 63h24"/><path d="M80 63v11M74 74h12"/>',
    megastructure: '<circle cx="80" cy="46" r="32"/><circle cx="80" cy="46" r="13"/><path d="M80 14v19M80 59v19M48 46h19M93 46h19"/><circle cx="80" cy="14" r="3"/><circle cx="80" cy="78" r="3"/><circle cx="48" cy="46" r="3"/><circle cx="112" cy="46" r="3"/>',
    ship: '<path d="M18 50l28-10h66l18 10-18 12H46z"/><path d="M68 40V28h18v12"/><path d="M18 44v12M10 50h8"/><path d="M52 56h40"/>',
    device: '<path d="M80 22l23 13v26L80 74 57 61V35z"/><circle cx="80" cy="48" r="9"/><path d="M80 8v8M80 80v8M42 26l7 4M111 66l7 4M118 26l-7 4M49 66l-7 4"/>',
    // 还没有配封面的那块地方：一张相框的线描。
    cover: '<rect x="34" y="16" width="92" height="56" rx="4"/><path d="M34 60l24-22 18 16 12-10 20 18"/><circle cx="60" cy="31" r="5"/><path d="M66 82h28M76 72v10"/>',
};
// 设计器的记号；没有专门画过的用舰装的那一件。
export const markOf = designer => MARKS[designer] ?? MARKS.device;

const glyph = mark => `<svg class="art-mark" viewBox="0 0 160 90" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${markOf(mark)}</svg>`;

// 一张蓝图底的图。cover 是取图的地址（{ image, thumb }），mark 是没有封面时画的记号。
// large 用在详情页上：画封面本身，不用缩略图。
export function art({ cover = null, mark = 'device', large = false } = {}) {
    const frame = h('figure', { class: 'art' + (large ? ' art-large' : '') });
    if (!cover) {
        frame.innerHTML = glyph(mark);
        // 没有封面的大图只是一个记号：收成一条横幅，不占满一幅封面的地方。
        if (large) frame.classList.add('art-plain');
        return frame;
    }
    const image = h('img', { src: large ? cover.image : cover.thumb ?? cover.image, alt: '', width: 640, height: 360, loading: 'lazy', decoding: 'async' });
    // 图取不到（刚换过封面、或者是坏的）就退回记号，不留一块空的。
    image.addEventListener('error', () => { frame.innerHTML = glyph(mark); });
    frame.append(image);
    return frame;
}
