export interface Point {
  x: number;
  y: number;
}

export interface Size {
  w: number;
  h: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type JoinType = 'L' | 'T' | 'X' | 'END';

export interface WallJoin {
  id: string;
  pos: Point;
  wallIds: string[];
  joinType: JoinType;
}

export interface ClosedRoomInfo {
  polygon: Point[];
  areaM2: number;
  enclosedWallIds: string[];
}

export interface WallJoinResult {
  newWalls: Wall[];
  modifiedWallIds: string[];
  newJoins: WallJoin[];
  closedRoom?: ClosedRoomInfo;
}

export interface IWallJoiner {
  submitWall(
    candidate: Omit<Wall, 'id' | 'joinIds'>,
    ctx: {
      walls: Wall[];
      joins: WallJoin[];
      settings: { snapPrecision: number; gridSize: number };
    }
  ): WallJoinResult;
  removeWall(
    wallId: string,
    ctx: { walls: Wall[]; joins: WallJoin[] }
  ): WallJoinResult;
  updateWallEndpoint(
    wallId: string,
    which: 'start' | 'end',
    newPos: Point,
    ctx: {
      walls: Wall[];
      joins: WallJoin[];
      settings: { snapPrecision: number; gridSize: number };
    }
  ): WallJoinResult;
}

export interface Entity {
  id: string;
  type: 'wall' | 'door' | 'window' | 'furniture' | 'room' | 'dimension';
  layerId: string;
  visible: boolean;
  locked: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Wall extends Entity {
  type: 'wall';
  start: Point;
  end: Point;
  thickness: number;
  isBearing: boolean;
  joinIds: string[];
}

export interface Opening extends Entity {
  type: 'door' | 'window';
  wallId: string;
  offsetAlongWall: number;
  width: number;
  height?: number;
  swingAngle?: number;
}

export interface Furniture extends Entity {
  type: 'furniture';
  furnitureType: string;
  pos: Point;
  size: Size;
  rotation: number;
  color: string;
  name: string;
}

export interface Room extends Entity {
  type: 'room';
  polygon: Point[];
  name: string;
  fillColor: string;
  area: number;
  wallIds: string[];
}

export interface Dimension extends Entity {
  type: 'dimension';
  start: Point;
  end: Point;
  offset: number;
  text?: string;
}

export interface Layer {
  id: string;
  name: string;
  color?: string;
  visible: boolean;
  locked: boolean;
  order: number;
}

export interface SchemeSettings {
  gridSize: number;
  snapPrecision: number;
  wallThickness: number;
  floorHeight: number;
  unit?: string;
  backgroundColor?: string;
}

export interface Scheme {
  id: string;
  name: string;
  note?: string;
  thumbnail?: string;
  createdAt: number;
  updatedAt: number;
  version: 1;
  settings: SchemeSettings;
  entities: Entity[];
  joins: WallJoin[];
  layers: Layer[];
}
