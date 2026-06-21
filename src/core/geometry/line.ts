import type { Point } from '../types';
import { distance, equals, sub, add, scale } from './point';

export function lineLength(start: Point, end: Point): number {
  return distance(start, end);
}

export function pointOnLine(p: Point, a: Point, b: Point, eps: number = 1e-3): boolean {
  const d1 = distance(p, a);
  const d2 = distance(p, b);
  const lineLen = distance(a, b);
  return Math.abs(d1 + d2 - lineLen) <= eps;
}

export function pointToLineDistance(
  p: Point,
  a: Point,
  b: Point
): { dist: number; foot: Point; t: number } {
  const ab = sub(b, a);
  const ap = sub(p, a);
  const abLenSq = ab.x * ab.x + ab.y * ab.y;

  if (abLenSq === 0) {
    return { dist: distance(p, a), foot: { ...a }, t: 0 };
  }

  let t = (ap.x * ab.x + ap.y * ab.y) / abLenSq;
  t = Math.max(0, Math.min(1, t));

  const foot = add(a, scale(ab, t));
  const dist = distance(p, foot);

  return { dist, foot, t };
}

export function linesIntersect(
  p1: Point,
  p2: Point,
  p3: Point,
  p4: Point
): Point | null {
  const denom = (p4.y - p3.y) * (p2.x - p1.x) - (p4.x - p3.x) * (p2.y - p1.y);
  if (Math.abs(denom) < 1e-12) return null;

  const ua = ((p4.x - p3.x) * (p1.y - p3.y) - (p4.y - p3.y) * (p1.x - p3.x)) / denom;
  const ub = ((p2.x - p1.x) * (p1.y - p3.y) - (p2.y - p1.y) * (p1.x - p3.x)) / denom;

  if (ua <= 0 || ua >= 1 || ub <= 0 || ub >= 1) return null;

  return {
    x: p1.x + ua * (p2.x - p1.x),
    y: p1.y + ua * (p2.y - p1.y),
  };
}

export function projectPointOnSegment(p: Point, a: Point, b: Point): Point {
  const ab = sub(b, a);
  const ap = sub(p, a);
  const abLenSq = ab.x * ab.x + ab.y * ab.y;

  if (abLenSq === 0) return { ...a };

  let t = (ap.x * ab.x + ap.y * ab.y) / abLenSq;
  t = Math.max(0, Math.min(1, t));

  return add(a, scale(ab, t));
}

export function offsetLine(
  start: Point,
  end: Point,
  distance: number
): { s: Point; e: Point } {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len === 0) {
    return { s: { ...start }, e: { ...end } };
  }
  const nx = -dy / len;
  const ny = dx / len;
  return {
    s: { x: start.x + nx * distance, y: start.y + ny * distance },
    e: { x: end.x + nx * distance, y: end.y + ny * distance },
  };
}

export function splitLineAtPoint(
  a: Point,
  b: Point,
  split: Point
): [Point, Point][] | null {
  if (!pointOnLine(split, a, b)) return null;
  if (equals(split, a) || equals(split, b)) return null;
  return [
    [{ ...a }, { ...split }],
    [{ ...split }, { ...b }],
  ];
}
