import type { Point, Wall } from '../types';
import { snapToGrid, distance, equals } from '../geometry/point';
import { pointToLineDistance } from '../geometry/line';

export function snapPointToGrid(p: Point, prec: number): Point {
  return snapToGrid(p, prec);
}

export function snapPointToWallEndpoints(
  p: Point,
  walls: Wall[],
  prec: number
): { point: Point; wallId?: string; isStart?: boolean } | null {
  let best: { point: Point; wallId?: string; isStart?: boolean; dist: number } | null = null;

  for (const wall of walls) {
    const dStart = distance(p, wall.start);
    if (dStart <= prec && (!best || dStart < best.dist)) {
      best = { point: { ...wall.start }, wallId: wall.id, isStart: true, dist: dStart };
    }
    const dEnd = distance(p, wall.end);
    if (dEnd <= prec && (!best || dEnd < best.dist)) {
      best = { point: { ...wall.end }, wallId: wall.id, isStart: false, dist: dEnd };
    }
  }

  if (!best) return null;
  const { dist: _dist, ...result } = best;
  return result;
}

export function snapPointToWallBody(
  p: Point,
  walls: Wall[],
  prec: number
): { point: Point; wallId: string } | null {
  let best: { point: Point; wallId: string; dist: number } | null = null;

  for (const wall of walls) {
    const result = pointToLineDistance(p, wall.start, wall.end);
    if (result.t > 0 && result.t < 1 && result.dist <= prec) {
      if (!best || result.dist < best.dist) {
        best = { point: result.foot, wallId: wall.id, dist: result.dist };
      }
    }
  }

  if (!best) return null;
  const { dist: _dist, ...result } = best;
  return result;
}

export interface SnapResult {
  snapped: Point;
  meta?: any;
}

export function snapPoint(
  p: Point,
  ctx: { walls: Wall[]; snapEnabled: boolean; snapPrec: number; gridSize: number }
): SnapResult {
  if (!ctx.snapEnabled) {
    return { snapped: { ...p } };
  }

  let result: SnapResult = { snapped: snapToGrid(p, ctx.gridSize) };
  let minDist = distance(p, result.snapped);

  const endpointSnap = snapPointToWallEndpoints(p, ctx.walls, ctx.snapPrec);
  if (endpointSnap) {
    const d = distance(p, endpointSnap.point);
    if (d <= ctx.snapPrec && d < minDist) {
      minDist = d;
      result = { snapped: endpointSnap.point, meta: { type: 'endpoint', wallId: endpointSnap.wallId, isStart: endpointSnap.isStart } };
    }
  }

  const bodySnap = snapPointToWallBody(p, ctx.walls, ctx.snapPrec);
  if (bodySnap) {
    const d = distance(p, bodySnap.point);
    if (d <= ctx.snapPrec && d < minDist) {
      result = { snapped: bodySnap.point, meta: { type: 'body', wallId: bodySnap.wallId } };
    }
  }

  return result;
}
