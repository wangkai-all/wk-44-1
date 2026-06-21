import type { FurnitureRegistration, IFurnitureLibrary } from './contracts';

class FurnitureLibraryImpl implements IFurnitureLibrary {
  private registry: Map<string, FurnitureRegistration> = new Map();

  register(def: FurnitureRegistration): void {
    this.registry.set(def.type, def);
  }

  unregister(type: string): void {
    this.registry.delete(type);
  }

  get(type: string): FurnitureRegistration | undefined {
    return this.registry.get(type);
  }

  listByCategory(): Record<string, FurnitureRegistration[]> {
    const result: Record<string, FurnitureRegistration[]> = {};
    for (const f of this.registry.values()) {
      if (!result[f.category]) result[f.category] = [];
      result[f.category].push(f);
    }
    return result;
  }

  listAll(): FurnitureRegistration[] {
    return Array.from(this.registry.values());
  }

  search(keyword: string): FurnitureRegistration[] {
    const kw = keyword.toLowerCase();
    return this.listAll().filter(
      (f) =>
        f.displayName.toLowerCase().includes(kw) ||
        f.type.toLowerCase().includes(kw) ||
        f.tags?.some((t) => t.toLowerCase().includes(kw))
    );
  }
}

export const furnitureLibrary = new FurnitureLibraryImpl();
