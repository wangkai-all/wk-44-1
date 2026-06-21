export { WallJoiner } from './WallJoiner';
export type { IWallJoiner } from '../types';
export {
  snapPoint as snapPointWJ,
  snapPointToGrid,
  snapPointToWallEndpoints,
  snapPointToWallBody,
} from './snap-rules';
export type { SnapResult as SnapResultWJ } from './snap-rules';
export { classifyJoin, rebuildWallAfterSplit, createOrMergeJoin } from './join-solver';
export { detectClosedLoop, buildPolygonFromEdges } from './auto-closer';
export type { PathEdge } from './auto-closer';
