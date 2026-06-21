import type { Scheme, Entity, Wall, Furniture, Dimension, Opening, Layer, Point } from '../core/types';

export type ToolMode = 'select' | 'wall' | 'rect_room' | 'door' | 'window' | 'dimension' | 'partition';

export interface EditorState {
  scheme: Scheme;
  selectedIds: string[];
  hoveredId: string | null;
  drawingPath: Array<{
    wallId?: string;
    start: Point;
    end: Point;
  }> | null;
  mouse: Point | null;
  transform: { x: number; y: number; scale: number };
  schemeDirty: boolean;
}

export interface EditorActions {
  setTool(m: ToolMode): void;
  setSelected(ids: string[]): void;
  addEntity(e: Entity): void;
  updateEntity(id: string, patch: Partial<Entity>): void;
  removeEntity(ids: string[]): void;
  clearAll(): void;
  submitWallPoint(p: Point): void;
  cancelDrawing(): void;
  setMouse(p: Point | null): void;
  setTransform(t: EditorState['transform']): void;
  zoomBy(factor: number, anchorPx?: { x: number; y: number }): void;
  panBy(dx: number, dy: number): void;
  placeFurniture(furnitureType: string, pos: Point): void;
  placeDoor(wallId: string, offsetAlongWall: number, width: number): void;
  placeWindow(wallId: string, offsetAlongWall: number, width: number): void;
  placeDimension(start: Point, end: Point): void;
  setSetting<K extends keyof Scheme['settings']>(k: K, v: Scheme['settings'][K]): void;
}

export type { Scheme, Entity, Wall, Furniture, Dimension, Opening, Layer, Point };
