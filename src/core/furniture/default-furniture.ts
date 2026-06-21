import { furnitureLibrary } from './FurnitureLibrary';
import type { FurnitureRegistration } from './contracts';

const defaultFurniture: FurnitureRegistration[] = [
  {
    type: 'bed_single',
    category: 'bedroom',
    displayName: '单人床',
    defaultSize: { w: 100, h: 200, unit: 'cm' },
    color: '#4ECDC4',
    rotatable: true,
    resizable: true,
    tags: ['床', '卧室', '单人'],
    iconSvg:
      '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="8" y="12" width="48" height="44" rx="3" fill="#4ECDC4"/>' +
      '<rect x="12" y="16" width="40" height="10" rx="2" fill="#ffffff" fill-opacity="0.6"/>' +
      '<rect x="8" y="50" width="48" height="6" fill="#3a9d97"/>' +
      '</svg>',
  },
  {
    type: 'bed_double',
    category: 'bedroom',
    displayName: '双人床',
    defaultSize: { w: 180, h: 200, unit: 'cm' },
    color: '#4ECDC4',
    rotatable: true,
    resizable: true,
    tags: ['床', '卧室', '双人'],
    iconSvg:
      '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="4" y="12" width="56" height="44" rx="3" fill="#4ECDC4"/>' +
      '<rect x="10" y="16" width="18" height="10" rx="2" fill="#ffffff" fill-opacity="0.6"/>' +
      '<rect x="36" y="16" width="18" height="10" rx="2" fill="#ffffff" fill-opacity="0.6"/>' +
      '<rect x="4" y="50" width="56" height="6" fill="#3a9d97"/>' +
      '</svg>',
  },
  {
    type: 'wardrobe',
    category: 'bedroom',
    displayName: '衣柜',
    defaultSize: { w: 180, h: 60, unit: 'cm' },
    color: '#48B8B0',
    rotatable: true,
    resizable: true,
    tags: ['衣柜', '卧室', '收纳'],
    iconSvg:
      '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="8" y="6" width="48" height="52" rx="2" fill="#48B8B0"/>' +
      '<line x1="32" y1="6" x2="32" y2="58" stroke="#3a9d97" stroke-width="2"/>' +
      '<circle cx="28" cy="32" r="1.5" fill="#2d7a75"/>' +
      '<circle cx="36" cy="32" r="1.5" fill="#2d7a75"/>' +
      '</svg>',
  },
  {
    type: 'nightstand',
    category: 'bedroom',
    displayName: '床头柜',
    defaultSize: { w: 50, h: 45, unit: 'cm' },
    color: '#48B8B0',
    rotatable: true,
    resizable: true,
    tags: ['床头柜', '卧室'],
    iconSvg:
      '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="14" y="12" width="36" height="44" rx="2" fill="#48B8B0"/>' +
      '<line x1="14" y1="28" x2="50" y2="28" stroke="#3a9d97" stroke-width="2"/>' +
      '<line x1="14" y1="42" x2="50" y2="42" stroke="#3a9d97" stroke-width="2"/>' +
      '<circle cx="32" cy="20" r="1.5" fill="#2d7a75"/>' +
      '<circle cx="32" cy="35" r="1.5" fill="#2d7a75"/>' +
      '</svg>',
  },
  {
    type: 'sofa_3',
    category: 'living',
    displayName: '三人沙发',
    defaultSize: { w: 220, h: 90, unit: 'cm' },
    color: '#45B7D1',
    rotatable: true,
    resizable: true,
    tags: ['沙发', '客厅', '三人'],
    iconSvg:
      '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="4" y="22" width="56" height="30" rx="4" fill="#45B7D1"/>' +
      '<rect x="4" y="14" width="56" height="14" rx="4" fill="#3798b0"/>' +
      '<rect x="8" y="46" width="8" height="10" fill="#2a7a8f"/>' +
      '<rect x="48" y="46" width="8" height="10" fill="#2a7a8f"/>' +
      '</svg>',
  },
  {
    type: 'coffee_table',
    category: 'living',
    displayName: '茶几',
    defaultSize: { w: 120, h: 60, unit: 'cm' },
    color: '#45B7D1',
    rotatable: true,
    resizable: true,
    tags: ['茶几', '客厅'],
    iconSvg:
      '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="6" y="20" width="52" height="24" rx="4" fill="#45B7D1"/>' +
      '<rect x="10" y="44" width="6" height="14" fill="#3798b0"/>' +
      '<rect x="48" y="44" width="6" height="14" fill="#3798b0"/>' +
      '</svg>',
  },
  {
    type: 'tv_cabinet',
    category: 'living',
    displayName: '电视柜',
    defaultSize: { w: 180, h: 45, unit: 'cm' },
    color: '#45B7D1',
    rotatable: true,
    resizable: true,
    tags: ['电视柜', '客厅'],
    iconSvg:
      '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="4" y="36" width="56" height="20" rx="2" fill="#45B7D1"/>' +
      '<rect x="12" y="8" width="40" height="28" rx="2" fill="#3798b0"/>' +
      '<rect x="16" y="12" width="32" height="20" fill="#2a7a8f"/>' +
      '<line x1="32" y1="36" x2="32" y2="36" stroke="none"/>' +
      '</svg>',
  },
  {
    type: 'dining_table',
    category: 'living',
    displayName: '餐桌',
    defaultSize: { w: 140, h: 80, unit: 'cm' },
    color: '#3FA4BE',
    rotatable: true,
    resizable: true,
    tags: ['餐桌', '客厅', '餐厅'],
    iconSvg:
      '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="4" y="16" width="56" height="12" rx="2" fill="#3FA4BE"/>' +
      '<rect x="10" y="28" width="6" height="28" fill="#308098"/>' +
      '<rect x="48" y="28" width="6" height="28" fill="#308098"/>' +
      '</svg>',
  },
  {
    type: 'cabinet',
    category: 'kitchen',
    displayName: '橱柜',
    defaultSize: { w: 60, h: 180, unit: 'cm' },
    color: '#E8833A',
    rotatable: true,
    resizable: true,
    tags: ['橱柜', '厨房'],
    iconSvg:
      '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="14" y="4" width="36" height="56" rx="2" fill="#E8833A"/>' +
      '<line x1="14" y1="22" x2="50" y2="22" stroke="#c96b25" stroke-width="2"/>' +
      '<line x1="14" y1="40" x2="50" y2="40" stroke="#c96b25" stroke-width="2"/>' +
      '<circle cx="44" cy="13" r="1.5" fill="#a8591a"/>' +
      '<circle cx="44" cy="31" r="1.5" fill="#a8591a"/>' +
      '<circle cx="44" cy="50" r="1.5" fill="#a8591a"/>' +
      '</svg>',
  },
  {
    type: 'stove',
    category: 'kitchen',
    displayName: '灶台',
    defaultSize: { w: 80, h: 60, unit: 'cm' },
    color: '#E8833A',
    rotatable: true,
    resizable: true,
    tags: ['灶台', '厨房', '炉具'],
    iconSvg:
      '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="4" y="14" width="56" height="36" rx="3" fill="#E8833A"/>' +
      '<circle cx="20" cy="26" r="5" fill="#c96b25"/>' +
      '<circle cx="20" cy="26" r="2.5" fill="#a8591a"/>' +
      '<circle cx="44" cy="26" r="5" fill="#c96b25"/>' +
      '<circle cx="44" cy="26" r="2.5" fill="#a8591a"/>' +
      '<circle cx="20" cy="42" r="5" fill="#c96b25"/>' +
      '<circle cx="20" cy="42" r="2.5" fill="#a8591a"/>' +
      '<circle cx="44" cy="42" r="5" fill="#c96b25"/>' +
      '<circle cx="44" cy="42" r="2.5" fill="#a8591a"/>' +
      '</svg>',
  },
  {
    type: 'sink',
    category: 'kitchen',
    displayName: '水槽',
    defaultSize: { w: 80, h: 50, unit: 'cm' },
    color: '#F6A465',
    rotatable: true,
    resizable: true,
    tags: ['水槽', '厨房'],
    iconSvg:
      '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="6" y="18" width="52" height="30" rx="6" fill="#F6A465"/>' +
      '<rect x="12" y="24" width="40" height="18" rx="4" fill="#e89250"/>' +
      '<circle cx="32" cy="42" r="2" fill="#c96b25"/>' +
      '</svg>',
  },
  {
    type: 'fridge',
    category: 'kitchen',
    displayName: '冰箱',
    defaultSize: { w: 70, h: 70, unit: 'cm' },
    color: '#F6A465',
    rotatable: true,
    resizable: true,
    tags: ['冰箱', '厨房'],
    iconSvg:
      '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="14" y="4" width="36" height="56" rx="3" fill="#F6A465"/>' +
      '<line x1="14" y1="24" x2="50" y2="24" stroke="#e89250" stroke-width="2"/>' +
      '<rect x="44" y="12" width="3" height="8" rx="1" fill="#c96b25"/>' +
      '<rect x="44" y="32" width="3" height="14" rx="1" fill="#c96b25"/>' +
      '</svg>',
  },
  {
    type: 'toilet',
    category: 'bathroom',
    displayName: '马桶',
    defaultSize: { w: 45, h: 70, unit: 'cm' },
    color: '#9CABAB',
    rotatable: true,
    resizable: false,
    tags: ['马桶', '卫浴'],
    iconSvg:
      '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="20" y="4" width="24" height="18" rx="3" fill="#9CABAB"/>' +
      '<path d="M20 22 L16 44 Q16 56 32 56 Q48 56 48 44 L44 22 Z" fill="#8a9898"/>' +
      '<ellipse cx="32" cy="48" rx="12" ry="8" fill="#7d8a8a"/>' +
      '<ellipse cx="32" cy="48" rx="8" ry="5" fill="#6d7878"/>' +
      '</svg>',
  },
  {
    type: 'vanity',
    category: 'bathroom',
    displayName: '洗手台',
    defaultSize: { w: 80, h: 50, unit: 'cm' },
    color: '#9CABAB',
    rotatable: true,
    resizable: true,
    tags: ['洗手台', '卫浴'],
    iconSvg:
      '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="4" y="20" width="56" height="34" rx="2" fill="#9CABAB"/>' +
      '<ellipse cx="32" cy="34" rx="18" ry="10" fill="#8a9898"/>' +
      '<circle cx="32" cy="42" r="2" fill="#6d7878"/>' +
      '<rect x="30" y="8" width="4" height="14" rx="2" fill="#7d8a8a"/>' +
      '<rect x="26" y="18" width="12" height="4" rx="1" fill="#7d8a8a"/>' +
      '</svg>',
  },
  {
    type: 'bathtub',
    category: 'bathroom',
    displayName: '浴缸',
    defaultSize: { w: 170, h: 75, unit: 'cm' },
    color: '#B4C0C0',
    rotatable: true,
    resizable: true,
    tags: ['浴缸', '卫浴'],
    iconSvg:
      '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="2" y="16" width="60" height="36" rx="10" fill="#B4C0C0"/>' +
      '<rect x="8" y="22" width="48" height="24" rx="6" fill="#9dadad"/>' +
      '<rect x="2" y="14" width="60" height="4" rx="2" fill="#8a9898"/>' +
      '</svg>',
  },
  {
    type: 'shower',
    category: 'bathroom',
    displayName: '淋浴区',
    defaultSize: { w: 100, h: 100, unit: 'cm' },
    color: '#B4C0C0',
    rotatable: true,
    resizable: true,
    tags: ['淋浴', '卫浴'],
    iconSvg:
      '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="8" y="8" width="48" height="48" rx="4" fill="none" stroke="#B4C0C0" stroke-width="3"/>' +
      '<circle cx="32" cy="16" r="5" fill="#9dadad"/>' +
      '<line x1="32" y1="21" x2="32" y2="28" stroke="#9dadad" stroke-width="2"/>' +
      '<circle cx="28" cy="36" r="1.5" fill="#8a9898"/>' +
      '<circle cx="32" cy="40" r="1.5" fill="#8a9898"/>' +
      '<circle cx="36" cy="36" r="1.5" fill="#8a9898"/>' +
      '<circle cx="30" cy="46" r="1.5" fill="#8a9898"/>' +
      '<circle cx="34" cy="46" r="1.5" fill="#8a9898"/>' +
      '</svg>',
  },
];

for (const def of defaultFurniture) {
  furnitureLibrary.register(def);
}

export { defaultFurniture };
