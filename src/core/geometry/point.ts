import type { Point, Wall } from '../types';

export interface SnapContext {
  walls: Wall[];
  snapEnabled: boolean;
  snapPrec: number;
  gridSize: number;
}

export interface SnapResult {
  snapped: Point;
  snappedTo: 'grid' | 'endpoint' | 'midpoint' | 'none';
  targetWallId?: string;
}

export function equals(a: Point, b: Point, eps = 1e-6): boolean {
  return Math.abs(a.x - b.x) < eps && Math.abs(a.y - b.y) < eps;
}

export function add(a: Point, b: Point): Point {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function sub(a: Point, b: Point): Point {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function scale(a: Point, s: number): Point {
  return { x: a.x * s, y: a.y * s };
}

export function dot(a: Point, b: Point): number {
  return a.x * b.x + a.y * b.y;
}

export function cross(a: Point, b: Point): number {
  return a.x * b.y - a.y * b.x;
}

export function length(a: Point): number {
  return Math.sqrt(a.x * a.x + a.y * a.y);
}

export function normalize(a: Point): Point {
  const l = length(a) || 1;
  return { x: a.x / l, y: a.y / l };
}

export function angleBetween(a: Point, b: Point): number {
  const da = length(a);
  const db = length(b);
  if (da === 0 || db === 0) return 0;
  const cos = dot(a, b) / (da * db);
  return Math.acos(Math.max(-1, Math.min(1, cos)));
}

export function angleOf(a: Point): number {
  return Math.atan2(a.y, a.x);
}

export function rotate(p: Point, angle: number, origin: Point = { x: 0, y: 0 }): Point {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const dx = p.x - origin.x;
  const dy = p.y - origin.y;
  return {
    x: origin.x + dx * cos - dy * sin,
    y: origin.y + dx * sin + dy * cos,
  };
}

export function snapPoint(p: Point, ctx: SnapContext): SnapResult {
  if (!ctx.snapEnabled) {
    return { snapped: p, snappedTo: 'none' };
  }

  let best: SnapResult = { snapped: snapToGrid(p, ctx.gridSize), snappedTo: 'grid' };
  let bestDist = distance(p, best.snapped);
  const threshold = ctx.snapPrec;

  for (const wall of ctx.walls) {
    const endpoints = [wall.start, wall.end];
    for (let i = 0; i < endpoints.length; i++) {
      const ep = endpoints[i];
      const d = distance(p, ep);
      if (d < threshold && d < bestDist) {
        bestDist = d;
        best = { snapped: ep, snappedTo: 'endpoint', targetWallId: wall.id };
      }
    }

    const midpoint = {
      x: (wall.start.x + wall.end.x) / 2,
      y: (wall.start.y + wall.end.y) / 2,
    };
    const dm = distance(p, midpoint);
    if (dm < threshold && dm < bestDist) {
      bestDist = dm;
      best = { snapped: midpoint, snappedTo: 'midpoint', targetWallId: wall.id };
    }

    const proj = projectToSegment(p, wall.start, wall.end);
    if (proj.onSegment) {
      const dp = distance(p, proj.point);
      if (dp < threshold && dp < bestDist) {
        bestDist = dp;
        best = { snapped: proj.point, snappedTo: 'endpoint', targetWallId: wall.id };
      }
    }
  }

  return best;
}

export function snapToGrid(p: Point, gridSize: number): Point {
  return {
    x: Math.round(p.x / gridSize) * gridSize,
    y: Math.round(p.y / gridSize) * gridSize,
  };
}

export function distance(a: Point, b: Point): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export function distanceSq(a: Point, b: Point): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

export function projectToSegment(
  p: Point,
  a: Point,
  b: Point
): { point: Point; onSegment: boolean; t: number } {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const apx = p.x - a.x;
  const apy = p.y - a.y;
  const ab2 = abx * abx + aby * aby || 1;
  let t = (apx * abx + apy * aby) / ab2;
  t = Math.max(0, Math.min(1, t));
  const point = { x: a.x + t * abx, y: a.y + t * aby };
  return { point, onSegment: t > 0 && t < 1, t };
}

export function polygonShoelaceArea(poly: Point[]): number {
  let area = 0;
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area += poly[i].x * poly[j].y;
    area -= poly[j].x * poly[i].y;
  }
  return area / 2;
}

export function polygonAreaCm2(poly: Point[]): number {
  return Math.abs(polygonShoelaceArea(poly));
}

export function polygonAreaM2(poly: Point[]): number {
  return polygonAreaCm2(poly) / 10000;
}

export function polygonCentroid(poly: Point[]): Point {
  const n = poly.length;
  if (n === 0) return { x: 0, y: 0 };
  let sx = 0;
  let sy = 0;
  for (const p of poly) {
    sx += p.x;
    sy += p.y;
  }
  return { x: sx / n, y: sy / n };
}

export function lerp(a: Point, b: Point, t: number): Point {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  };
}
