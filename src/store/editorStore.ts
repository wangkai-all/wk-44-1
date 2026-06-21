import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import { WallJoiner } from '../core/wall-joiner/WallJoiner';
import { furnitureLibrary } from '../core/furniture/FurnitureLibrary';
import { detectAllRooms } from '../core/room/RoomDetector';
import { snapPoint, polygonAreaM2, distance } from '../core/geometry/point';
import type { Scheme, Entity, Wall, Room as RoomEntity, Furniture, Opening, Dimension, Point } from '../core/types';
import type { EditorState, EditorActions, ToolMode } from './types';
import { useHistory, pushHistory as pushHistoryInternal, applyHistorySnapshot } from './historyStore';
import { useUI } from './uiStore';

function createDefaultScheme(): Scheme {
  const layerId = uuidv4();
  return {
    id: uuidv4(),
    name: '未命名方案',
    createdAt: Date.now(),
    updatedAt: Date.now(),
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

function rebuildRooms(scheme: Scheme): Scheme {
  const walls = scheme.entities.filter((e) => e.type === 'wall') as Wall[];
  const detectedRooms = detectAllRooms(walls);
  const others = scheme.entities.filter((e) => e.type !== 'room');

  if (detectedRooms.length === 0) {
    return { ...scheme, entities: others };
  }

  const internalRooms = detectedRooms.filter((r) => !r.isExternal);
  if (internalRooms.length === 0) {
    let maxArea = -1;
    let externalIdx = -1;
    detectedRooms.forEach((r, i) => {
      const a = polygonAreaM2(r.polygon);
      if (a > maxArea) {
        maxArea = a;
        externalIdx = i;
      }
    });
    const rooms = detectedRooms.filter((_, i) => i !== externalIdx);
    if (rooms.length === 0) {
      return { ...scheme, entities: others };
    }
    return buildRoomsScheme(scheme, others, rooms);
  }

  return buildRoomsScheme(scheme, others, internalRooms);
}

function buildRoomsScheme(
  scheme: Scheme,
  nonRoomEntities: Entity[],
  rooms: Array<{ polygon: Point[]; wallIds: string[] }>
): Scheme {
  const fillColors = ['#E8F4F3', '#FDE9D4', '#FCE4E4', '#E4F2FC', '#F3E8F4', '#E8F3E8'];
  const newRooms: RoomEntity[] = rooms.map((r, idx) => ({
    id: uuidv4(),
    type: 'room',
    layerId: scheme.layers[0].id,
    visible: true,
    locked: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    polygon: r.polygon,
    name: `房间${idx + 1}`,
    fillColor: fillColors[idx % fillColors.length],
    area: polygonAreaM2(r.polygon),
    wallIds: r.wallIds,
  }));
  return { ...scheme, entities: [...nonRoomEntities, ...newRooms] };
}

function pushHistoryAndSet(
  scheme: Scheme,
  set: (state: Partial<EditorState>) => void,
  extra: Partial<EditorState> = {}
): void {
  set({ scheme, schemeDirty: true, ...extra });
  pushHistoryInternal(scheme);
}

export const useEditor = create<EditorState & EditorActions & {
  undoAction: () => void;
  redoAction: () => void;
}>((set, get) => ({
  scheme: createDefaultScheme(),
  selectedIds: [],
  hoveredId: null,
  drawingPath: null,
  mouse: null,
  transform: { x: 0, y: 0, scale: 1 },
  schemeDirty: false,

  setTool(m: ToolMode) {
    const current = useUI.getState().tool;
    if (current === 'wall' && m !== 'wall') {
      set({ drawingPath: null });
    }
    useUI.getState().setTool(m);
  },

  setSelected(ids: string[]) {
    set({ selectedIds: ids });
  },

  addEntity(e: Entity) {
    const s = get().scheme;
    const newScheme = {
      ...s,
      entities: [...s.entities, e],
      updatedAt: Date.now(),
    };
    const finalScheme = e.type === 'wall' ? rebuildRooms(newScheme) : newScheme;
    pushHistoryAndSet(finalScheme, set, { selectedIds: [e.id] });
  },

  updateEntity(id: string, patch: Partial<Entity>) {
    const s = get().scheme;
    const idx = s.entities.findIndex((e) => e.id === id);
    if (idx === -1) return;
    const origType = s.entities[idx].type;
    const updated: Entity = {
      ...s.entities[idx],
      ...patch,
      updatedAt: Date.now(),
    } as Entity;
    const newEntities = [...s.entities];
    newEntities[idx] = updated;
    const newScheme = { ...s, entities: newEntities, updatedAt: Date.now() };
    const finalScheme = origType === 'wall' || updated.type === 'wall'
      ? rebuildRooms(newScheme)
      : newScheme;
    pushHistoryAndSet(finalScheme, set);
  },

  removeEntity(ids: string[]) {
    const s = get().scheme;
    const idSet = new Set(ids);
    const removedEntities = s.entities.filter((e) => idSet.has(e.id));
    const hadWall = removedEntities.some((e) => e.type === 'wall');
    const newEntities = s.entities.filter((e) => !idSet.has(e.id));
    const newScheme = { ...s, entities: newEntities, updatedAt: Date.now() };
    const finalScheme = hadWall ? rebuildRooms(newScheme) : newScheme;
    pushHistoryAndSet(finalScheme, set, { selectedIds: [] });
  },

  clearAll() {
    const newScheme = createDefaultScheme();
    useHistory.getState().clear();
    pushHistoryInternal(newScheme);
    set({
      scheme: newScheme,
      selectedIds: [],
      drawingPath: null,
      schemeDirty: true,
    });
  },

  submitWallPoint(p: Point) {
    const state = get();
    const joiner = new WallJoiner();
    const walls = state.scheme.entities.filter((e) => e.type === 'wall') as Wall[];

    const snapCtx = {
      walls,
      snapEnabled: useUI.getState().snapEnabled,
      snapPrec: state.scheme.settings.snapPrecision,
      gridSize: state.scheme.settings.gridSize,
    };
    const { snapped } = snapPoint(p, snapCtx);

    const drawingPath = state.drawingPath;

    if (!drawingPath || drawingPath.length === 0) {
      set({
        drawingPath: [{ start: snapped, end: snapped }],
      });
      return;
    }

    const lastSeg = drawingPath[drawingPath.length - 1];
    const chainStart = drawingPath[0].start;
    const chainLastEnd = lastSeg.end;

    const isClosing = distance(snapped, chainStart) <= state.scheme.settings.snapPrecision;

    if (isClosing && drawingPath.length >= 2) {
      const candidate = {
        start: chainLastEnd,
        end: chainStart,
        thickness: state.scheme.settings.wallThickness,
        isBearing: false,
        layerId: state.scheme.layers[0].id,
        type: 'wall',
        visible: true,
        locked: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      } as Omit<Wall, 'id' | 'joinIds'>;

      const result = joiner.submitWall(candidate, {
        walls,
        joins: state.scheme.joins,
        settings: {
          snapPrecision: state.scheme.settings.snapPrecision,
          gridSize: state.scheme.settings.gridSize,
        },
      });

      let s = state.scheme;
      for (const modifiedId of result.modifiedWallIds) {
        s = {
          ...s,
          entities: s.entities.filter((e) => e.id !== modifiedId),
        };
      }
      s = {
        ...s,
        entities: [...s.entities, ...result.newWalls],
        joins: [...s.joins.filter((j) => !result.newJoins.some((nj) => nj.id === j.id)), ...result.newJoins],
        updatedAt: Date.now(),
      };
      const finalScheme = rebuildRooms(s);
      pushHistoryAndSet(finalScheme, set, { drawingPath: null, selectedIds: [] });
      return;
    }

    if (distance(snapped, chainLastEnd) <= 0.1) {
      return;
    }

    const candidate = {
      start: chainLastEnd,
      end: snapped,
      thickness: state.scheme.settings.wallThickness,
      isBearing: false,
      layerId: state.scheme.layers[0].id,
      type: 'wall',
      visible: true,
      locked: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    } as Omit<Wall, 'id' | 'joinIds'>;

    const result = joiner.submitWall(candidate, {
      walls,
      joins: state.scheme.joins,
      settings: {
        snapPrecision: state.scheme.settings.snapPrecision,
        gridSize: state.scheme.settings.gridSize,
      },
    });
    const lastWallId = result.newWalls.length > 0 ? result.newWalls[result.newWalls.length - 1].id : undefined;

    const newSeg = {
      wallId: lastWallId,
      start: chainLastEnd,
      end: snapped,
    };
    const newDrawingPath = [...drawingPath, newSeg];

    let s = state.scheme;
    for (const modifiedId of result.modifiedWallIds) {
      s = {
        ...s,
        entities: s.entities.filter((e) => e.id !== modifiedId),
      };
    }
    s = {
      ...s,
      entities: [...s.entities, ...result.newWalls],
      joins: [...s.joins.filter((j) => !result.newJoins.some((nj) => nj.id === j.id)), ...result.newJoins],
      updatedAt: Date.now(),
    };
    const finalScheme = rebuildRooms(s);
    set({
      scheme: finalScheme,
      drawingPath: newDrawingPath,
      schemeDirty: true,
    });
    pushHistoryInternal(finalScheme);
  },

  cancelDrawing() {
    set({ drawingPath: null });
  },

  setMouse(p: Point | null) {
    set({ mouse: p });
  },

  setTransform(t: EditorState['transform']) {
    set({ transform: t });
  },

  zoomBy(factor: number, anchorPx?: { x: number; y: number }) {
    const { transform } = get();
    const newScale = Math.max(0.1, Math.min(10, transform.scale * factor));
    if (anchorPx) {
      const k = (factor - 1) / newScale;
      const nx = transform.x - anchorPx.x * k;
      const ny = transform.y - anchorPx.y * k;
      set({ transform: { x: nx, y: ny, scale: newScale } });
    } else {
      set({ transform: { ...transform, scale: newScale } });
    }
  },

  panBy(dx: number, dy: number) {
    const t = get().transform;
    set({ transform: { ...t, x: t.x + dx, y: t.y + dy } });
  },

  placeFurniture(furnitureType: string, pos: Point) {
    const def = furnitureLibrary.get(furnitureType);
    if (!def) return;
    const s = get().scheme;
    const f: Furniture = {
      id: uuidv4(),
      type: 'furniture',
      layerId: s.layers[0].id,
      visible: true,
      locked: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      furnitureType,
      pos,
      size: { w: def.defaultSize.w, h: def.defaultSize.h },
      rotation: 0,
      color: def.color,
      name: def.displayName,
    };
    const newScheme = {
      ...s,
      entities: [...s.entities, f],
      updatedAt: Date.now(),
    };
    set({
      scheme: newScheme,
      schemeDirty: true,
      selectedIds: [f.id],
    });
    pushHistoryInternal(newScheme);
  },

  placeDoor(wallId: string, offsetAlongWall: number, width: number) {
    const s = get().scheme;
    const wall = s.entities.find((e) => e.id === wallId);
    if (!wall || wall.type !== 'wall') return;
    const door: Opening = {
      id: uuidv4(),
      type: 'door',
      layerId: s.layers[0].id,
      visible: true,
      locked: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      wallId,
      offsetAlongWall,
      width,
      height: 210,
      swingAngle: 90,
    };
    const newScheme = {
      ...s,
      entities: [...s.entities, door],
      updatedAt: Date.now(),
    };
    set({
      scheme: newScheme,
      schemeDirty: true,
      selectedIds: [door.id],
    });
    pushHistoryInternal(newScheme);
  },

  placeWindow(wallId: string, offsetAlongWall: number, width: number) {
    const s = get().scheme;
    const wall = s.entities.find((e) => e.id === wallId);
    if (!wall || wall.type !== 'wall') return;
    const window: Opening = {
      id: uuidv4(),
      type: 'window',
      layerId: s.layers[0].id,
      visible: true,
      locked: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      wallId,
      offsetAlongWall,
      width,
      height: 150,
    };
    const newScheme = {
      ...s,
      entities: [...s.entities, window],
      updatedAt: Date.now(),
    };
    set({
      scheme: newScheme,
      schemeDirty: true,
      selectedIds: [window.id],
    });
    pushHistoryInternal(newScheme);
  },

  placeDimension(start: Point, end: Point) {
    const s = get().scheme;
    const dim: Dimension = {
      id: uuidv4(),
      type: 'dimension',
      layerId: s.layers[0].id,
      visible: true,
      locked: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      start,
      end,
      offset: 30,
    };
    const newScheme = {
      ...s,
      entities: [...s.entities, dim],
      updatedAt: Date.now(),
    };
    set({
      scheme: newScheme,
      schemeDirty: true,
      selectedIds: [dim.id],
    });
    pushHistoryInternal(newScheme);
  },

  setSetting<K extends keyof Scheme['settings']>(k: K, v: Scheme['settings'][K]) {
    const s = get().scheme;
    const newScheme = {
      ...s,
      settings: { ...s.settings, [k]: v },
      updatedAt: Date.now(),
    };
    set({ scheme: newScheme, schemeDirty: true });
    pushHistoryInternal(newScheme);
  },

  undoAction() {
    const snap = useHistory.getState().undo();
    const restored = applyHistorySnapshot(snap);
    if (restored) {
      set({
        scheme: restored,
        selectedIds: [],
        drawingPath: null,
        schemeDirty: true,
      });
    }
  },

  redoAction() {
    const snap = useHistory.getState().redo();
    const restored = applyHistorySnapshot(snap);
    if (restored) {
      set({
        scheme: restored,
        selectedIds: [],
        drawingPath: null,
        schemeDirty: true,
      });
    }
  },
}));

export function initEditorHistory(): void {
  const scheme = useEditor.getState().scheme;
  useHistory.getState().clear();
  pushHistoryInternal(scheme);
}
