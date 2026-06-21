import type {
  Point,
  Wall,
  WallJoin,
  WallJoinResult,
  IWallJoiner,
  ClosedRoomInfo,
} from '../types';
import { snapPoint } from './snap-rules';
import { equals, distance } from '../geometry/point';
import { pointToLineDistance, splitLineAtPoint, linesIntersect } from '../geometry/line';
import { polygonAreaM2 } from '../geometry/polygon';
import { rebuildWallAfterSplit, createOrMergeJoin } from './join-solver';
import { detectClosedLoop, type PathEdge } from './auto-closer';

function generateId(): string {
  return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9);
}

export class WallJoiner implements IWallJoiner {
  submitWall(
    candidate: Omit<Wall, 'id' | 'joinIds'>,
    ctx: {
      walls: Wall[];
      joins: WallJoin[];
      settings: { snapPrecision: number; gridSize: number };
    }
  ): WallJoinResult {
    const result: WallJoinResult = {
      newWalls: [],
      modifiedWallIds: [],
      newJoins: [],
    };

    const startSnap = snapPoint(candidate.start, {
      walls: ctx.walls,
      snapEnabled: true,
      snapPrec: ctx.settings.snapPrecision,
      gridSize: ctx.settings.gridSize,
    });

    const endSnap = snapPoint(candidate.end, {
      walls: ctx.walls,
      snapEnabled: true,
      snapPrec: ctx.settings.snapPrecision,
      gridSize: ctx.settings.gridSize,
    });

    const now = Date.now();
    const newWall: Wall = {
      ...candidate,
      id: generateId(),
      type: 'wall',
      layerId: candidate.layerId,
      visible: true,
      locked: false,
      createdAt: now,
      updatedAt: now,
      start: startSnap.snapped,
      end: endSnap.snapped,
      thickness: candidate.thickness,
      isBearing: candidate.isBearing ?? false,
      joinIds: [],
    };

    const wallsToProcess: Wall[] = [...ctx.walls];
    const wallsToRemove: Set<string> = new Set();
    const newWallsFromSplit: Wall[] = [];

    const endpoints: Point[] = [newWall.start, newWall.end];
    for (const ep of endpoints) {
      for (let i = 0; i < wallsToProcess.length; i++) {
        const w = wallsToProcess[i];
        if (wallsToRemove.has(w.id)) continue;
        if (w.id === newWall.id) continue;

        if (equals(ep, w.start, 1e-3) || equals(ep, w.end, 1e-3)) continue;

        const proj = pointToLineDistance(ep, w.start, w.end);
        if (proj.t > 0.001 && proj.t < 0.999 && proj.dist <= ctx.settings.snapPrecision) {
          const split = splitLineAtPoint(w.start, w.end, ep);
          if (split) {
            const [w1, w2] = rebuildWallAfterSplit(w, ep);
            wallsToRemove.add(w.id);
            result.modifiedWallIds.push(w.id);
            newWallsFromSplit.push(w1, w2);
            wallsToProcess.push(w1, w2);
          }
        }
      }
    }

    for (const w of wallsToProcess) {
      if (wallsToRemove.has(w.id)) continue;
      if (w.id === newWall.id) continue;

      const intersection = linesIntersect(newWall.start, newWall.end, w.start, w.end);
      if (intersection) {
        const splitNew = splitLineAtPoint(newWall.start, newWall.end, intersection);
        if (splitNew) {
          const splitOld = splitLineAtPoint(w.start, w.end, intersection);
          if (splitOld) {
            const [w1, w2] = rebuildWallAfterSplit(w, intersection);
            wallsToRemove.add(w.id);
            result.modifiedWallIds.push(w.id);
            newWallsFromSplit.push(w1, w2);
          }
        }
      }
    }

    result.newWalls = newWallsFromSplit;
    result.newWalls.push(newWall);

    const allWalls = [
      ...ctx.walls.filter((w) => !wallsToRemove.has(w.id)),
      ...newWallsFromSplit,
      newWall,
    ];

    result.newJoins = this._buildJoinsForWall(newWall, allWalls, ctx.joins);

    const roomInfo = this._tryDetectRoom(newWall, allWalls, ctx.settings.snapPrecision);
    if (roomInfo) {
      result.closedRoom = roomInfo;
    }

    return result;
  }

  removeWall(
    wallId: string,
    ctx: { walls: Wall[]; joins: WallJoin[] }
  ): WallJoinResult {
    const result: WallJoinResult = {
      newWalls: [],
      modifiedWallIds: [wallId],
      newJoins: [],
    };

    return result;
  }

  updateWallEndpoint(
    wallId: string,
    which: 'start' | 'end',
    newPos: Point,
    ctx: {
      walls: Wall[];
      joins: WallJoin[];
      settings: { snapPrecision: number; gridSize: number };
    }
  ): WallJoinResult {
    const result: WallJoinResult = {
      newWalls: [],
      modifiedWallIds: [wallId],
      newJoins: [],
    };

    const targetWall = ctx.walls.find((w) => w.id === wallId);
    if (!targetWall) return result;

    const snap = snapPoint(newPos, {
      walls: ctx.walls.filter((w) => w.id !== wallId),
      snapEnabled: true,
      snapPrec: ctx.settings.snapPrecision,
      gridSize: ctx.settings.gridSize,
    });

    const updatedWall: Wall = {
      ...targetWall,
      [which]: snap.snapped,
      updatedAt: Date.now(),
      joinIds: [],
    };

    result.newWalls.push(updatedWall);

    const allWalls = [
      ...ctx.walls.filter((w) => w.id !== wallId),
      updatedWall,
    ];

    result.newJoins = this._buildJoinsForWall(updatedWall, allWalls, ctx.joins);

    const roomInfo = this._tryDetectRoom(updatedWall, allWalls, ctx.settings.snapPrecision);
    if (roomInfo) {
      result.closedRoom = roomInfo;
    }

    return result;
  }

  private _buildJoinsForWall(
    wall: Wall,
    allWalls: Wall[],
    existingJoins: WallJoin[]
  ): WallJoin[] {
    const joins: WallJoin[] = [];
    const processedPositions: Point[] = [];
    const EPS = 1e-3;

    const endpoints: Point[] = [wall.start, wall.end];

    for (const ep of endpoints) {
      let alreadyProcessed = false;
      for (const pp of processedPositions) {
        if (equals(ep, pp, EPS)) {
          alreadyProcessed = true;
          break;
        }
      }
      if (alreadyProcessed) continue;

      const wallsAtPoint: string[] = [wall.id];
      for (const w of allWalls) {
        if (w.id === wall.id) continue;
        if (equals(ep, w.start, EPS) || equals(ep, w.end, EPS)) {
          wallsAtPoint.push(w.id);
        }
      }

      if (wallsAtPoint.length >= 2) {
        const join = createOrMergeJoin(existingJoins, ep, wallsAtPoint);
        joins.push(join);
        processedPositions.push(ep);
      }
    }

    return joins;
  }

  private _tryDetectRoom(
    newWall: Wall,
    allWalls: Wall[],
    tolerance: number
  ): ClosedRoomInfo | undefined {
    const graph = new Map<string, Array<{ wallId: string; point: Point }>>();

    const pointKey = (p: Point): string => `${p.x.toFixed(2)}_${p.y.toFixed(2)}`;

    for (const w of allWalls) {
      const sk = pointKey(w.start);
      const ek = pointKey(w.end);
      if (!graph.has(sk)) graph.set(sk, []);
      if (!graph.has(ek)) graph.set(ek, []);
      graph.get(sk)!.push({ wallId: w.id, point: w.end });
      graph.get(ek)!.push({ wallId: w.id, point: w.start });
    }

    for (const entry of graph.values()) {
      entry.sort((a, b) => {
        const ref = entry[0].point;
        const angA = Math.atan2(a.point.y - ref.y, a.point.x - ref.x);
        const angB = Math.atan2(b.point.y - ref.y, b.point.x - ref.x);
        return angA - angB;
      });
    }

    const visitedHalfEdges = new Set<string>();

    for (const w of allWalls) {
      for (const dir of [0, 1] as const) {
        const startP = dir === 0 ? w.start : w.end;
        const endP = dir === 0 ? w.end : w.start;
        const halfEdgeKey = `${w.id}_${dir === 0 ? 'fwd' : 'rev'}`;
        if (visitedHalfEdges.has(halfEdgeKey)) continue;

        const path: PathEdge[] = [];
        let currentWall: Wall = w;
        let currentIsFwd = dir === 0;
        let currentStart = startP;
        let currentEnd = endP;
        let safety = 0;
        const maxSteps = allWalls.length * 4;

        while (safety < maxSteps) {
          safety++;
          const key = `${currentWall.id}_${currentIsFwd ? 'fwd' : 'rev'}`;
          if (visitedHalfEdges.has(key)) break;
          visitedHalfEdges.add(key);

          path.push({
            wallId: currentWall.id,
            start: { ...currentStart },
            end: { ...currentEnd },
            reverse: !currentIsFwd,
          });

          if (path.length > 1 && equals(currentEnd, path[0].start, tolerance)) {
            break;
          }

          const nextKey = pointKey(currentEnd);
          const adj = graph.get(nextKey);
          if (!adj || adj.length < 2) break;

          let nextEntry: { wallId: string; point: Point } | undefined;
          const incomingAngle = Math.atan2(
            currentEnd.y - currentStart.y,
            currentEnd.x - currentStart.x
          );

          let bestAngleDiff = Infinity;
          for (const entry of adj) {
            if (entry.wallId === currentWall.id && equals(entry.point, currentStart, tolerance)) {
              continue;
            }
            const outgoingAngle = Math.atan2(
              entry.point.y - currentEnd.y,
              entry.point.x - currentEnd.x
            );
            let diff = outgoingAngle - incomingAngle;
            while (diff <= 0) diff += 2 * Math.PI;
            while (diff > 2 * Math.PI) diff -= 2 * Math.PI;
            if (diff < bestAngleDiff) {
              bestAngleDiff = diff;
              nextEntry = entry;
            }
          }

          if (!nextEntry) break;

          const nextWall = allWalls.find((ww) => ww.id === nextEntry!.wallId);
          if (!nextWall) break;

          currentWall = nextWall;
          const nextStartsAtCurrent = equals(nextWall.start, currentEnd, tolerance);
          currentIsFwd = nextStartsAtCurrent;
          currentStart = currentEnd;
          currentEnd = nextStartsAtCurrent ? nextWall.end : nextWall.start;
        }

        if (path.length >= 3) {
          const loop = detectClosedLoop(path, tolerance);
          if (loop && loop.polygon.length >= 3) {
            const areaM2 = polygonAreaM2(loop.polygon);
            if (areaM2 > 0.5) {
              const wallIds = Array.from(new Set(path.map((e) => e.wallId)));
              return {
                polygon: loop.polygon,
                areaM2,
                enclosedWallIds: wallIds,
              };
            }
          }
        }
      }
    }

    return undefined;
  }
}
