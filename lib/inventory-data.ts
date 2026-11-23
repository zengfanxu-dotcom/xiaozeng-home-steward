export type InventoryMode = 'count' | 'level';
export type InventoryLevel = 'full' | 'half' | 'low' | 'almost-empty' | 'empty';
export type ViewId =
  | 'twin'
  | 'dashboard'
  | 'items'
  | 'locations'
  | 'restock'
  | 'settings';

export type InventoryItem = {
  id: string;
  name: string;
  categoryId: string;
  subCategory: string;
  locationId: string;
  mode: InventoryMode;
  quantity: number;
  unit: string;
  level: InventoryLevel;
  threshold: number;
  expiry: string;
  expiryPrecision?: 'month' | 'day';
  aliases: string;
  notes: string;
  updatedAt: string;
};

export type Location = {
  id: string;
  name: string;
  parentId: string;
  path: string;
  photo?: string;
};

export const CATEGORIES = [
  { id: 'medicine', name: '家庭药品', color: '#c47668', surface: '#f3dfdb' },
  { id: 'wellness', name: '保健品', color: '#9a7d4f', surface: '#eee6d7' },
  { id: 'kitchen', name: '烹饪调料', color: '#d6a855', surface: '#eee5ce' },
  { id: 'cookware', name: '厨具', color: '#657d72', surface: '#dfe7e2' },
  {
    id: 'kitchen-supply',
    name: '厨房耗材',
    color: '#ae824f',
    surface: '#f0e4d5',
  },
  { id: 'daily', name: '日用耗材', color: '#61a59c', surface: '#dcebe8' },
  { id: 'pet', name: '宠物用品', color: '#8e75a6', surface: '#e8e0ee' },
  { id: 'other', name: '其他物品', color: '#758079', surface: '#e4e7e2' },
] as const;

export const LOCATIONS: Location[] = [
  {
    id: 'sink-a-medicine-box',
    name: 'A区 · 常备收纳盒',
    parentId: 'kitchen',
    path: '厨房 / 水槽下柜 / A区 · 常备收纳盒',
  },
  {
    id: 'sink-b-hooks',
    name: 'B区 · 挂钩收纳',
    parentId: 'kitchen',
    path: '厨房 / 水槽下柜 / B区 · 挂钩收纳',
  },
  {
    id: 'sink-c-left',
    name: 'C区 · 左侧储物',
    parentId: 'kitchen',
    path: '厨房 / 水槽下柜 / C区 · 左侧储物',
  },
  {
    id: 'stove-lower-cabinet',
    name: '烹饪下柜',
    parentId: 'kitchen',
    path: '厨房 / 烹饪下柜',
  },
];

export const LEVELS: { value: InventoryLevel; label: string; score: number }[] =
  [
    { value: 'full', label: '充足', score: 4 },
    { value: 'half', label: '一半', score: 3 },
    { value: 'low', label: '较少', score: 2 },
    { value: 'almost-empty', label: '即将用完', score: 1 },
    { value: 'empty', label: '已用完', score: 0 },
  ];

const demoUpdatedAt = '2026-01-01T00:00:00.000Z';
function record(
  id: string,
  name: string,
  categoryId: string,
  subCategory: string,
  locationId: string,
  quantity: number,
  unit: string,
  expiry = '',
  threshold = 0,
): InventoryItem {
  return {
    id,
    name,
    categoryId,
    subCategory,
    locationId,
    quantity,
    unit,
    expiry,
    threshold,
    mode: 'count',
    level: 'full',
    expiryPrecision: expiry ? 'month' : undefined,
    aliases: '',
    notes: '公开演示数据，不对应真实家庭库存。',
    updatedAt: demoUpdatedAt,
  };
}

const A = 'sink-a-medicine-box';
const B = 'sink-b-hooks';
const C = 'sink-c-left';
const D = 'stove-lower-cabinet';

/** 公开仓库专用的虚构示例库存。请在实际部署时使用自己的本地数据。 */
export const SEED_ITEMS: InventoryItem[] = [
  record(
    'demo-first-aid',
    '应急护理包',
    'medicine',
    '应急护理',
    A,
    1,
    '盒',
    '2028-06-30',
  ),
  record(
    'demo-bandage',
    '无菌敷料',
    'medicine',
    '应急护理',
    A,
    12,
    '片',
    '2028-11-30',
  ),
  record('demo-thermometer', '电子体温计', 'medicine', '健康监测', A, 1, '支'),
  record(
    'demo-vitamin',
    '复合维生素',
    'wellness',
    '营养补充',
    A,
    1,
    '瓶',
    '2027-09-30',
  ),
  record('demo-gloves', '清洁手套', 'daily', '清洁防护', B, 2, '包'),
  record('demo-wipes', '消毒湿巾', 'daily', '清洁防护', B, 1, '包', '', 1),
  record('demo-bags', '收纳密封袋', 'daily', '一次性用品', B, 1, '盒'),
  record('demo-pet-wipes', '宠物湿巾', 'pet', '宠物护理', B, 1, '包'),
  record(
    'demo-tea',
    '花草茶',
    'wellness',
    '营养补充',
    C,
    2,
    '盒',
    '2027-05-31',
  ),
  record(
    'demo-storage-bags',
    '保鲜袋',
    'kitchen-supply',
    '厨房耗材',
    C,
    3,
    '盒',
    '',
    1,
  ),
  record('demo-lightbulbs', '备用灯泡', 'other', '家居备用', C, 2, '个'),
  record('demo-stock-pot', '汤锅', 'cookware', '锅具', D, 1, '个'),
  record('demo-frying-pan', '平底锅', 'cookware', '锅具', D, 1, '个'),
  record('demo-oil', '食用油', 'kitchen', '烹饪调料', D, 1, '瓶', '', 1),
  record('demo-sauce', '调味酱', 'kitchen', '烹饪调料', D, 2, '瓶'),
  record(
    'demo-paper',
    '厨房纸巾',
    'kitchen-supply',
    '厨房耗材',
    D,
    2,
    '包',
    '',
    1,
  ),
];

export function categoryFor(id: string) {
  return (
    CATEGORIES.find((category) => category.id === id) ??
    CATEGORIES[CATEGORIES.length - 1]
  );
}

export function locationFor(id: string, locations = LOCATIONS) {
  return (
    locations.find((location) => location.id === id) ?? {
      id: '',
      name: '未设置',
      parentId: '',
      path: '未设置位置',
    }
  );
}

export function stockLabel(item: InventoryItem) {
  if (item.mode === 'count') return `${item.quantity} ${item.unit}`;
  return LEVELS.find((level) => level.value === item.level)?.label ?? '未确认';
}

export function formatExpiry(item: InventoryItem) {
  if (!item.expiry) return '未设置';
  if (item.expiryPrecision === 'month') {
    const [year, month] = item.expiry.split('-');
    return `${year}年${Number(month)}月`;
  }
  return item.expiry;
}

export function isLow(item: InventoryItem) {
  if (item.mode === 'count') return item.quantity <= item.threshold;
  return (LEVELS.find((level) => level.value === item.level)?.score ?? 4) <= 2;
}

export function daysUntil(date: string) {
  if (!date) return null;
  const target = new Date(`${date}T00:00:00`).getTime();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.ceil((target - today.getTime()) / 86_400_000);
}

export function isExpiring(item: InventoryItem) {
  const days = daysUntil(item.expiry);
  const lead = item.categoryId === 'medicine' ? 90 : 30;
  return days !== null && days <= lead;
}
