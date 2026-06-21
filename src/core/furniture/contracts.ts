export type FurnitureCategory = 'bedroom' | 'living' | 'kitchen' | 'bathroom' | 'custom';

export interface FurnitureRegistration {
  type: string;
  category: FurnitureCategory;
  displayName: string;
  defaultSize: { w: number; h: number; unit: 'cm' };
  color: string;
  iconSvg: string;
  rotatable: boolean;
  resizable: boolean;
  minSize?: { w: number; h: number };
  maxSize?: { w: number; h: number };
  anchorPoints?: Array<{ x: number; y: number; label?: string }>;
  tags?: string[];
}

export interface IFurnitureLibrary {
  register(def: FurnitureRegistration): void;
  unregister(type: string): void;
  get(type: string): FurnitureRegistration | undefined;
  listByCategory(): Record<string, FurnitureRegistration[]>;
  listAll(): FurnitureRegistration[];
  search(keyword: string): FurnitureRegistration[];
}
