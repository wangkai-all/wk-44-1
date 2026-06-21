import type { Point } from '../types';
import { distance, equals } from '../geometry/point';

export interface PathEdge {
  wallId: string;
  start: Point;
  end: Point;
  reverse?: boolean;
}

export function detectClosedLoop(
  drawingPath: PathEdge[],
  tolerance: number
): { edges: PathEdge[]; polygon: Point[] } | null {
  if (drawingPath.length < 3) return null;

  const first = drawingPath[0];
  const last = drawingPath[drawingPath.length - 1];

  const firstStart = first.reverse ? first.end : first.start;
  const lastEnd = last.reverse ? last.start : last.end;

  if (distance(firstStart, lastEnd) > tolerance) {
    return null;
  }

  for (let i = 0; i < drawingPath.length - 1; i++) {
    const curr = drawingPath[i];
    const next = drawingPath[i + 1];
    const currEnd = curr.reverse ? curr.start : curr.end;
    const nextStart = next.reverse ? next.end : next.start;
    if (distance(currEnd, nextStart) > tolerance) {
      return null;
    }
  }

  const polygon = buildPolygonFromEdges(drawingPath);
  return { edges: [...drawingPath], polygon };
}

export function buildPolygonFromEdges(edges: PathEdge[]): Point[] {
  const points: Point[] = [];

  for (let i = 0; i < edges.length; i++) {
    const edge = edges[i];
    const startPt = edge.reverse ? { ...edge.end } : { ...edge.start };
    if (i === 0) {
      points.push(startPt);
    } else {
      const prev = points[points.length - 1];
      if (!equals(prev, startPt, 1e-6)) {
        points.push(startPt);
      }
    }
  }

  if (points.length > 0) {
    const lastEdge = edges[edges.length - 1];
    const lastPt = lastEdge.reverse ? { ...lastEdge.start } : { ...lastEdge.end };
    const firstPt = points[0];
    if (equals(lastPt, firstPt, 1e-6)) {
      if (points.length > 1 && equals(points[points.length - 1], firstPt, 1e-6)) {
      } else {
        points.push({ ...firstPt });
      }
    } else if (!equals(points[points.length - 1], lastPt, 1e-6)) {
      points.push(lastPt);
    }
  }

  return points;
}
