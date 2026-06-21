export {
  equals, add, sub, scale, dot, cross, length, normalize,
  angleBetween, angleOf, rotate,
  distance, distanceSq, projectToSegment, snapToGrid, snapPoint,
  polygonShoelaceArea, polygonAreaCm2, polygonAreaM2, polygonCentroid,
  lerp,
} from './point';

export type { SnapContext, SnapResult } from './point';

export {
  lineLength,
  pointOnLine,
  pointToLineDistance,
  linesIntersect,
  projectPointOnSegment,
  offsetLine,
  splitLineAtPoint,
} from './line';

export {
  shoelaceArea,
  isPolygonClosed,
  closePolygon,
  pointInPolygon,
  polygonBounds,
  simplifyPolygon,
} from './polygon';
