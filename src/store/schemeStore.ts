import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import type { Scheme } from '../core/types';
import {
  saveScheme,
  loadAllSchemes,
  deleteScheme as dbDelete,
  loadScheme,
} from '../storage/schemeDB';
import { patchPrefs } from '../storage/prefs';
import { useEditor } from './editorStore';
import { useHistory, pushHistory } from './historyStore';

type SchemeSummary = Pick<
  Scheme,
  'id' | 'name' | 'note' | 'thumbnail' | 'createdAt' | 'updatedAt'
>;

export interface SchemesState {
  schemes: SchemeSummary[];
  activeId: string | null;
  loading: boolean;
  init: () => Promise<void>;
  create: (name: string, fromScheme?: Scheme) => Promise<string>;
  rename: (id: string, name: string) => Promise<void>;
  duplicate: (id: string, newName: string) => Promise<string>;
  remove: (id: string) => Promise<void>;
  saveCurrent: (scheme: Scheme, thumbnail?: string) => Promise<void>;
  load: (id: string) => Promise<Scheme | null>;
  loadAndActivate: (id: string) => Promise<Scheme | null>;
}

function deepCloneScheme(s: Scheme): Scheme {
  return JSON.parse(JSON.stringify(s)) as Scheme;
}

function generateLayerId(): string {
  return uuidv4();
}

export const useSchemes = create<SchemesState>((set, get) => ({
  schemes: [],
  activeId: null,
  loading: false,

  async init() {
    set({ loading: true });
    try {
      const all = await loadAllSchemes();
      set({ schemes: all });
    } finally {
      set({ loading: false });
    }
  },

  async create(name: string, fromScheme?: Scheme): Promise<string> {
    const now = Date.now();
    const layerId = generateLayerId();
    const newId = uuidv4();

    let newScheme: Scheme;
    if (fromScheme) {
      const cloned = deepCloneScheme(fromScheme);
      newScheme = {
        ...cloned,
        id: newId,
        name,
        createdAt: now,
        updatedAt: now,
      };
      newScheme.entities = cloned.entities.map((e) => ({
        ...e,
        id: uuidv4(),
        createdAt: now,
        updatedAt: now,
      }));
      newScheme.joins = cloned.joins.map((j) => ({
        ...j,
        id: uuidv4(),
      }));
    } else {
      newScheme = {
        id: newId,
        name,
        createdAt: now,
        updatedAt: now,
        version: 1,
        settings: {
          gridSize: 50,
          snapPrecision: 10,
          wallThickness: 24,
          floorHeight: 2.8,
          unit: 'cm',
          backgroundColor: '#FFFFFF',
        },
        entities: [],
        joins: [],
        layers: [
          {
            id: layerId,
            name: '默认图层',
            color: '#333333',
            visible: true,
            locked: false,
            order: 0,
          },
        ],
      };
    }

    await saveScheme(newScheme);
    const summary: SchemeSummary = {
      id: newScheme.id,
      name: newScheme.name,
      note: newScheme.note,
      thumbnail: newScheme.thumbnail,
      createdAt: newScheme.createdAt,
      updatedAt: newScheme.updatedAt,
    };
    set((s) => ({
      schemes: [summary, ...s.schemes],
      activeId: newId,
    }));
    patchPrefs({ recentSchemeId: newId });
    return newId;
  },

  async rename(id: string, name: string): Promise<void> {
    const existing = await loadScheme(id);
    if (!existing) return;
    const updated = { ...existing, name, updatedAt: Date.now() };
    await saveScheme(updated, updated.thumbnail);
    set((s) => ({
      schemes: s.schemes.map((x) =>
        x.id === id ? { ...x, name, updatedAt: updated.updatedAt } : x
      ),
    }));
  },

  async duplicate(id: string, newName: string): Promise<string> {
    const original = await loadScheme(id);
    if (!original) {
      throw new Error(`Scheme ${id} not found`);
    }
    return get().create(newName, original);
  },

  async remove(id: string): Promise<void> {
    await dbDelete(id);
    set((s) => {
      const newSchemes = s.schemes.filter((x) => x.id !== id);
      const newActive = s.activeId === id ? (newSchemes[0]?.id ?? null) : s.activeId;
      return { schemes: newSchemes, activeId: newActive };
    });
  },

  async saveCurrent(scheme: Scheme, thumbnail?: string): Promise<void> {
    const toSave = thumbnail ? { ...scheme, thumbnail: undefined } : scheme;
    await saveScheme(toSave, thumbnail);
    const summary: SchemeSummary = {
      id: scheme.id,
      name: scheme.name,
      note: scheme.note,
      thumbnail: thumbnail ?? scheme.thumbnail,
      createdAt: scheme.createdAt,
      updatedAt: scheme.updatedAt,
    };
    set((s) => {
      const idx = s.schemes.findIndex((x) => x.id === scheme.id);
      if (idx === -1) {
        return { schemes: [summary, ...s.schemes], activeId: scheme.id };
      }
      const newSchemes = [...s.schemes];
      newSchemes[idx] = summary;
      newSchemes.sort((a, b) => b.updatedAt - a.updatedAt);
      return { schemes: newSchemes, activeId: scheme.id };
    });
    patchPrefs({ recentSchemeId: scheme.id });
  },

  async load(id: string): Promise<Scheme | null> {
    return loadScheme(id);
  },

  async loadAndActivate(id: string): Promise<Scheme | null> {
    const scheme = await loadScheme(id);
    if (!scheme) return null;

    set({ activeId: id });
    patchPrefs({ recentSchemeId: id });

    useHistory.getState().clear();
    useEditor.setState({
      scheme,
      selectedIds: [],
      drawingPath: null,
      schemeDirty: false,
    });

    pushHistory(scheme);

    return scheme;
  },
}));
