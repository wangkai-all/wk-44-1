import type { Point, Rect } from '../types';
import { distance, equals, sub } from './point';

export function shoelaceArea(polygon: Point[]): number {
  if (polygon.length < 3) return 0;
  let area = 0;
  const n = polygon.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area += polygon[i].x * polygon[j].y;
    area -= polygon[j].x * polygon[i].y;
  }
  return area / 2;
}

export function polygonAreaM2(polygon: Point[]): number {
  const areaCm2 = Math.abs(shoelaceArea(polygon));
  return areaCm2 / 10000;
}

export function isPolygonClosed(points: Point[], tolerance: number = 1e-3): boolean {
  if (points.length < 2) return false;
  return distance(points[0], points[points.length - 1]) <= tolerance;
}

export function closePolygon(points: Point[], tolerance: number = 1e-3): Point[] {
  if (points.length === 0) return [];
  if (isPolygonClosed(points, tolerance)) {
    return [...points];
  }
  return [...points, { ...points[0] }];
}

export function pointInPolygon(
  p: Point,
  polygon: Point[],
  rule: 'evenodd' | 'nonzero' = 'evenodd'
): boolean {
  if (polygon.length < 3) return false;

  const n = polygon.length;
  let winding = 0;

  for (let i = 0; i < n; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % n];

    if (a.y <= p.y) {
      if (b.y > p.y) {
        const cross = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
        if (cross > 0) {
          if (rule === 'evenodd') winding++;
          else winding++;
        }
      }
    } else {
      if (b.y <= p.y) {
        const cross = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
        if (cross < 0) {
          if (rule === 'evenodd') winding++;
          else winding--;
        }
      }
    }
  }

  if (rule === 'evenodd') {
    return winding % 2 === 1;
  }
  return winding !== 0;
}

export function polygonBounds(polygon: Point[]): Rect {
  if (polygon.length === 0) {
    return { x: 0, y: 0, w: 0, h: 0 };
  }
  let minX = polygon[0].x;
  let minY = polygon[0].y;
  let maxX = polygon[0].x;
  let maxY = polygon[0].y;
  for (let i = 1; i < polygon.length; i++) {
    minX = Math.min(minX, polygon[i].x);
    minY = Math.min(minY, polygon[i].y);
    maxX = Math.max(maxX, polygon[i].x);
    maxY = Math.max(maxY, polygon[i].y);
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

export function polygonCentroid(polygon: Point[]): Point {
  if (polygon.length < 3) {
    if (polygon.length === 0) return { x: 0, y: 0 };
    if (polygon.length === 1) return { ...polygon[0] };
    return { x: (polygon[0].x + polygon[1].x) / 2, y: (polygon[0].y + polygon[1].y) / 2 };
  }

  let cx = 0;
  let cy = 0;
  let signedArea = 0;
  const n = polygon.length;

  for (let i = 0; i < n; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % n];
    const cross = a.x * b.y - b.x * a.y;
    signedArea += cross;
    cx += (a.x + b.x) * cross;
    cy += (a.y + b.y) * cross;
  }

  signedArea *= 3;
  if (signedArea === 0) {
    return { x: 0, y: 0 };
  }
  return { x: cx / signedArea, y: cy / signedArea };
}

export function simplifyPolygon(points: Point[], tolerance: number = 1e-3): Point[] {
  if (points.length < 3) return [...points];

  const result: Point[] = [];

  for (let i = 0; i < points.length; i++) {
    const prev = points[(i - 1 + points.length) % points.length];
    const curr = points[i];
    const next = points[(i + 1) % points.length];

    if (result.length > 0 && equals(curr, result[result.length - 1], tolerance)) {
      continue;
    }

    const v1 = sub(curr, prev);
    const v2 = sub(next, curr);
    const cross = v1.x * v2.y - v1.y * v2.x;
    const len1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y);
    const len2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y);

    if (len1 === 0 || len2 === 0) continue;

    const sinAngle = Math.abs(cross) / (len1 * len2);
    if (sinAngle > tolerance) {
      result.push({ ...curr });
    }
  }

  if (result.length < 3) return [...points];
  return result;
}
