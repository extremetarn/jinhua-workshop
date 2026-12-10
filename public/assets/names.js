// 创意工坊 · 名字：把设计包与组件包里的编号写成人读得懂的名字。
// 设计器定义与舰装索引都是从插件同步来的（/lib/），与核对用的是同一份。

import designers from '/lib/designers.js';
import ships from '/lib/ship-index.js';

export const DESIGNER_NAMES = Object.fromEntries(designers.designers.map(item => [item.id, item.name]));
export const designerOf = id => designers.designers.find(item => item.id === id) ?? null;
// 舰装所属的系统。
export const SYSTEM_NAMES = { power: '供能', weapon: '武器', armor: '装甲', shield: '护盾', device: '设备' };

// 部位的名字。组件用的部位是设计器里的一个；舰装的是它所属的系统。
export function slotName(designer, slot) {
    if (designer?.id === 'ship' || !designer) return SYSTEM_NAMES[slot] ?? slot;
    return designer.slots.find(item => item.id === slot)?.name ?? slot;
}

// 部位里选的样式的名字：在设计器定义里查；对不上返回空串，由调用的一方拿编号顶上。
export const styleName = (designer, slot, style) => designer?.slots.find(item => item.id === slot)?.styles.find(item => item.id === style)?.name ?? '';

export const hullName = id => ships.hullNames?.[id] ?? id;
export const gearName = id => ships.names?.[id] ?? id;
