export const SAVE_KEY = 'seabreeze-town-save-v1';
export const PRODUCTS = {
  fruit: { name: '海岛水果', icon: '🍊', price: 12, buyCost: 36, buyQty: 6 },
  bread: { name: '手作面包', icon: '🥖', price: 18, buyCost: 48, buyQty: 4 },
  milk:  { name: '鲜牛奶', icon: '🥛', price: 14, buyCost: 42, buyQty: 3 },
};

export const ORDERS = {
  lighthouse: {
    id: 'lighthouse', title: '灯塔管理员的茶点', person: '灯塔管理员 · 林叔', icon: '🗼',
    description: '送两份手作面包和一瓶鲜牛奶到灯塔湾。',
    items: { bread: 2, milk: 1 }, reward: 112, reputation: 2,
    destination: '灯塔湾', distance: '海岸公路 · 约 2 分钟', route: 'lighthouse',
  },
  harbor: {
    id: 'harbor', title: '渔港早餐篮', person: '渔港摊主 · 阿澄', icon: '⚓',
    description: '把三份水果和一瓶鲜牛奶送到渔港。',
    items: { fruit: 3, milk: 1 }, reward: 136, reputation: 2,
    destination: '小渔港', distance: '海湾环线 · 约 3 分钟', route: 'harbor', unlockRep: 2,
  },
  forest: {
    id: 'forest', title: '森林小屋的补给', person: '自然观察员 · 小满', icon: '🌲',
    description: '把一份面包和两份水果送到森林边的小屋。',
    items: { bread: 1, fruit: 2 }, reward: 158, reputation: 3,
    destination: '雾林小屋', distance: '林间公路 · 约 4 分钟', route: 'forest', unlockRep: 4,
  },
};

export function freshSave() {
  return {
    version: 1,
    cash: 260,
    reputation: 0,
    day: 1,
    customers: 0,
    shopLevel: 1,
    inventory: { fruit: 6, bread: 3, milk: 3 },
    upgrades: [],
    completedOrders: [],
    dailyCompleted: [],
    activeOrder: null,
    servedDay: 0,
    salesTotal: 0,
    lastSale: null,
    quality: 'auto',
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return freshSave();
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 1 || typeof parsed.cash !== 'number') return freshSave();
    const base = freshSave();
    return {
      ...base,
      ...parsed,
      inventory: { ...base.inventory, ...(parsed.inventory || {}) },
      upgrades: Array.isArray(parsed.upgrades) ? parsed.upgrades : [],
      completedOrders: Array.isArray(parsed.completedOrders) ? parsed.completedOrders : [],
      dailyCompleted: Array.isArray(parsed.dailyCompleted) ? parsed.dailyCompleted : [],
    };
  } catch {
    return freshSave();
  }
}

export function saveGame(state) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); }
  catch (error) { console.warn('Save failed:', error); }
}

export function canAffordOrder(state, order) {
  return Object.entries(order.items).every(([key, qty]) => (state.inventory[key] || 0) >= qty);
}

export function unlockedOrder(state, order) {
  return state.reputation >= (order.unlockRep || 0) && !(state.dailyCompleted || []).includes(order.id);
}
