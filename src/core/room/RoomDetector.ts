import type { Point, Wall } from '../types';
import { equals } from '../geometry/point';
import { shoelaceArea, polygonAreaM2 } from '../geometry/polygon';

export interface DetectedRoom {
  polygon: Point[];
  wallIds: string[];
  isExternal: boolean;
}

interface HalfEdge {
  wallId: string;
  startIdx: number;
  endIdx: number;
  start: Point;
  end: Point;
  twin: number;
  next: number;
  visited: boolean;
}

export function detectAllRooms(walls: Wall[]): DetectedRoom[] {
  if (walls.length < 3) return [];

  const uniquePoints: Point[] = [];
  const pointIndexMap = new Map<string, number>();
  const EPS = 1e-2;

  const getPointIndex = (p: Point): number => {
    const key = `${Math.round(p.x / EPS) * EPS}_${Math.round(p.y / EPS) * EPS}`;
    if (pointIndexMap.has(key)) {
      return pointIndexMap.get(key)!;
    }
    const existingIdx = uniquePoints.findIndex((up) => equals(up, p, EPS * 10));
    if (existingIdx >= 0) {
      pointIndexMap.set(key, existingIdx);
      return existingIdx;
    }
    const idx = uniquePoints.length;
    uniquePoints.push({ ...p });
    pointIndexMap.set(key, idx);
    return idx;
  };

  for (const w of walls) {
    getPointIndex(w.start);
    getPointIndex(w.end);
  }

  const halfEdges: HalfEdge[] = [];
  const adjacency: Map<number, number[]> = new Map();

  const addEdge = (wallId: string, sIdx: number, eIdx: number): number => {
    const start = uniquePoints[sIdx];
    const end = uniquePoints[eIdx];
    const idx = halfEdges.length;
    halfEdges.push({
      wallId,
      startIdx: sIdx,
      endIdx: eIdx,
      start,
      end,
      twin: -1,
      next: -1,
      visited: false,
    });
    if (!adjacency.has(sIdx)) adjacency.set(sIdx, []);
    adjacency.get(sIdx)!.push(idx);
    return idx;
  };

  for (const w of walls) {
    const sIdx = getPointIndex(w.start);
    const eIdx = getPointIndex(w.end);
    const fwd = addEdge(w.id, sIdx, eIdx);
    const rev = addEdge(w.id, eIdx, sIdx);
    halfEdges[fwd].twin = rev;
    halfEdges[rev].twin = fwd;
  }

  for (const [vIdx, edgesOut] of adjacency.entries()) {
    const v = uniquePoints[vIdx];
    edgesOut.sort((aIdx, bIdx) => {
      const a = halfEdges[aIdx];
      const b = halfEdges[bIdx];
      const angA = Math.atan2(a.end.y - v.y, a.end.x - v.x);
      const angB = Math.atan2(b.end.y - v.y, b.end.x - v.x);
      return angA - angB;
    });

    for (let i = 0; i < edgesOut.length; i++) {
      const currEdgeIdx = edgesOut[i];
      const prevEdgeIdx = edgesOut[(i + 1) % edgesOut.length];
      const twinPrev = halfEdges[prevEdgeIdx].twin;
      if (twinPrev >= 0) {
        halfEdges[twinPrev].next = currEdgeIdx;
      }
    }
  }

  for (let i = 0; i < halfEdges.length; i++) {
    if (halfEdges[i].next < 0) {
      const endPointIdx = halfEdges[i].endIdx;
      const outgoing = adjacency.get(endPointIdx);
      if (outgoing && outgoing.length > 0) {
        halfEdges[i].next = halfEdges[halfEdges[i].twin].next >= 0
          ? halfEdges[halfEdges[i].twin].next
          : outgoing[0];
      }
    }
  }

  const faces: DetectedRoom[] = [];
  const seenPolygons = new Set<string>();

  for (let startEdge = 0; startEdge < halfEdges.length; startEdge++) {
    if (halfEdges[startEdge].visited) continue;

    const polygon: Point[] = [];
    const wallIdSet: Set<string> = new Set();
    const edgePath: number[] = [];
    let curr = startEdge;
    let steps = 0;
    const maxSteps = halfEdges.length * 2;

    while (!halfEdges[curr].visited && steps < maxSteps) {
      steps++;
      halfEdges[curr].visited = true;
      edgePath.push(curr);
      wallIdSet.add(halfEdges[curr].wallId);
      polygon.push({ ...halfEdges[curr].start });

      const nextEdge = halfEdges[curr].next;
      if (nextEdge < 0) break;
      if (halfEdges[nextEdge].endIdx === halfEdges[startEdge].startIdx) {
        halfEdges[nextEdge].visited = true;
        edgePath.push(nextEdge);
        wallIdSet.add(halfEdges[nextEdge].wallId);
        polygon.push({ ...halfEdges[nextEdge].start });
        break;
      }
      curr = nextEdge;
    }

    if (polygon.length < 3) continue;

    const area = shoelaceArea(polygon);
    const areaM2 = polygonAreaM2(polygon);
    if (areaM2 < 0.1) continue;

    const polyKey = polygon
      .map((p) => `${p.x.toFixed(1)}_${p.y.toFixed(1)}`)
      .join('|');
    if (seenPolygons.has(polyKey)) continue;
    seenPolygons.add(polyKey);

    const isExternal = area > 0;

    faces.push({
      polygon,
      wallIds: Array.from(wallIdSet),
      isExternal,
    });
  }

  if (faces.length === 0) return [];

  const hasExternal = faces.some((f) => f.isExternal);
  if (!hasExternal && faces.length > 0) {
    let maxArea = 0;
    let maxIdx = 0;
    for (let i = 0; i < faces.length; i++) {
      const a = polygonAreaM2(faces[i].polygon);
      if (a > maxArea) {
        maxArea = a;
        maxIdx = i;
      }
    }
    faces[maxIdx].isExternal = true;
  }

  return faces;
}
