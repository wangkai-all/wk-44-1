import type { Point, Wall, WallJoin, JoinType } from '../types';
import { angleBetween, equals } from '../geometry/point';

function generateId(): string {
  return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9);
}

export function classifyJoin(wallIds: string[], positions: Point[]): JoinType {
  const n = wallIds.length;

  if (n === 1) return 'END';
  if (n === 2) return 'L';

  const angles: number[] = [];
  const center = positions[0];
  for (let i = 0; i < positions.length; i++) {
    angles.push(angleBetween(center, positions[i]));
  }
  angles.sort((a, b) => a - b);

  let maxGap = 0;
  for (let i = 0; i < angles.length; i++) {
    const a1 = angles[i];
    const a2 = angles[(i + 1) % angles.length];
    let gap = a2 - a1;
    if (i === angles.length - 1) gap += 2 * Math.PI;
    maxGap = Math.max(maxGap, gap);
  }

  if (n >= 4) return 'X';
  if (maxGap > Math.PI * 0.8) return 'T';
  return 'X';
}

export function rebuildWallAfterSplit(wall: Wall, splitPoint: Point): [Wall, Wall] {
  const now = Date.now();

  const wall1: Wall = {
    ...wall,
    id: generateId(),
    start: { ...wall.start },
    end: { ...splitPoint },
    joinIds: [],
    createdAt: now,
    updatedAt: now,
  };

  const wall2: Wall = {
    ...wall,
    id: generateId(),
    start: { ...splitPoint },
    end: { ...wall.end },
    joinIds: [],
    createdAt: now,
    updatedAt: now,
  };

  return [wall1, wall2];
}

export function createOrMergeJoin(
  existingJoins: WallJoin[],
  pos: Point,
  wallIdsToAdd: string[]
): WallJoin {
  const EPS = 1e-3;

  for (const join of existingJoins) {
    if (equals(join.pos, pos, EPS)) {
      const mergedWallIds = [...join.wallIds];
      for (const wid of wallIdsToAdd) {
        if (!mergedWallIds.includes(wid)) {
          mergedWallIds.push(wid);
        }
      }
      const positions: Point[] = [];
      return {
        ...join,
        wallIds: mergedWallIds,
        joinType: classifyJoin(mergedWallIds, positions.length > 0 ? positions : [pos]),
      };
    }
  }

  return {
    id: generateId(),
    pos: { ...pos },
    wallIds: [...wallIdsToAdd],
    joinType: classifyJoin(wallIdsToAdd, [pos]),
  };
}
