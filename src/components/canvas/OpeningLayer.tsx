import React, { useMemo } from 'react';
import { useEditor } from '../../store/editorStore';
import type { Opening, Wall } from '../../core/types';
import { distance, normalize, sub, add, scale } from '../../core/geometry/point';

export const OpeningLayer: React.FC = () => {
  const entities = useEditor((s) => s.scheme.entities);
  const { transform } = useTransformInternal();

  const wallsMap = useMemo(() => {
    const map = new Map<string, Wall>();
    entities.forEach((e) => {
      if (e.type === 'wall') map.set(e.id, e as Wall);
    });
    return map;
  }, [entities]);

  const openings = useMemo(
    () => entities.filter((e): e is Opening => (e.type === 'door' || e.type === 'window') && e.visible),
    [entities]
  );

  const scaleVal = transform.scale;
  const strokeWidth = 2 / scaleVal;
  const fontSize = 12 / scaleVal;

  return (
    <g>
      {openings.map((op) => {
        const wall = wallsMap.get(op.wallId);
        if (!wall) return null;

        const wallVec = sub(wall.end, wall.start);
        const wallLen = distance(wall.start, wall.end);
        const u = normalize(wallVec);
        const perp = { x: -u.y, y: u.x };
        const offset = Math.max(0, Math.min(wallLen - op.width, op.offsetAlongWall));
        const center = add(wall.start, scale(u, offset + op.width / 2));
        const halfW = op.width / 2;
        const halfT = wall.thickness / 2;

        if (op.type === 'door') {
          const p0 = add(center, scale(u, -halfW));
          const p1 = add(center, scale(u, halfW));
          const rectP0 = add(p0, scale(perp, -halfT));
          const rectP1 = add(p1, scale(perp, halfT));
          const rectW = distance(rectP0, rectP1);
          const angle = Math.atan2(u.y, u.x) * (180 / Math.PI);
          const arcR = op.width;
          const arcCenter = add(p0, scale(perp, halfT));
          const arcStart = add(arcCenter, scale(u, arcR));
          const arcEnd = add(arcCenter, scale(perp, -arcR));

          return (
            <g key={op.id} data-entity-id={op.id} data-entity-type="door">
              <g transform={`translate(${center.x},${center.y}) rotate(${angle})`}>
                <rect
                  x={-halfW}
                  y={-halfT}
                  width={op.width}
                  height={wall.thickness}
                  fill="#FFFFFF"
                  style={{ pointerEvents: 'none' }}
                />
                <line
                  x1={-halfW}
                  y1={-halfT}
                  x2={halfW}
                  y2={-halfT}
                  stroke="#FFFFFF"
                  strokeWidth={strokeWidth * 2}
                  style={{ pointerEvents: 'none' }}
                />
                <line
                  x1={-halfW}
                  y1={halfT}
                  x2={halfW}
                  y2={halfT}
                  stroke="#FFFFFF"
                  strokeWidth={strokeWidth * 2}
                  style={{ pointerEvents: 'none' }}
                />
              </g>
              <path
                d={`M ${arcEnd.x} ${arcEnd.y} A ${arcR} ${arcR} 0 0 0 ${arcStart.x} ${arcStart.y}`}
                stroke="#45B7D1"
                strokeWidth={strokeWidth}
                fill="none"
                style={{ pointerEvents: 'none' }}
              />
              <line
                x1={p0.x}
                y1={p0.y}
                x2={add(p0, scale(perp, halfT)).x}
                y2={add(p0, scale(perp, halfT)).y}
                stroke="#45B7D1"
                strokeWidth={strokeWidth}
                style={{ pointerEvents: 'none' }}
              />
              <text
                x={center.x}
                y={center.y - halfT - 6 / scaleVal}
                fontFamily="sans-serif"
                fontSize={fontSize}
                fill="#45B7D1"
                textAnchor="middle"
                style={{ pointerEvents: 'none' }}
              >
                门 {op.width}cm
              </text>
            </g>
          );
        }

        if (op.type === 'window') {
          const angle = Math.atan2(u.y, u.x) * (180 / Math.PI);
          return (
            <g key={op.id} data-entity-id={op.id} data-entity-type="window">
              <g transform={`translate(${center.x},${center.y}) rotate(${angle})`}>
                <rect
                  x={-halfW}
                  y={-halfT}
                  width={op.width}
                  height={wall.thickness}
                  fill="#FFFFFF"
                  style={{ pointerEvents: 'none' }}
                />
                <line
                  x1={-halfW}
                  y1={-halfT}
                  x2={halfW}
                  y2={-halfT}
                  stroke="#FFFFFF"
                  strokeWidth={strokeWidth * 2}
                  style={{ pointerEvents: 'none' }}
                />
                <line
                  x1={-halfW}
                  y1={halfT}
                  x2={halfW}
                  y2={halfT}
                  stroke="#FFFFFF"
                  strokeWidth={strokeWidth * 2}
                  style={{ pointerEvents: 'none' }}
                />
                <line
                  x1={-halfW}
                  y1={0}
                  x2={halfW}
                  y2={0}
                  stroke="#45B7D1"
                  strokeWidth={strokeWidth}
                  style={{ pointerEvents: 'none' }}
                />
                <line
                  x1={-halfW}
                  y1={-halfT * 0.6}
                  x2={halfW}
                  y2={-halfT * 0.6}
                  stroke="#45B7D1"
                  strokeWidth={strokeWidth}
                  style={{ pointerEvents: 'none' }}
                />
                <line
                  x1={-halfW}
                  y1={halfT * 0.6}
                  x2={halfW}
                  y2={halfT * 0.6}
                  stroke="#45B7D1"
                  strokeWidth={strokeWidth}
                  style={{ pointerEvents: 'none' }}
                />
              </g>
              <text
                x={center.x}
                y={center.y - halfT - 6 / scaleVal}
                fontFamily="sans-serif"
                fontSize={fontSize}
                fill="#45B7D1"
                textAnchor="middle"
                style={{ pointerEvents: 'none' }}
              >
                窗 {op.width}cm
              </text>
            </g>
          );
        }

        return null;
      })}
    </g>
  );
};

function useTransformInternal() {
  const transform = useEditor((s) => s.transform);
  return { transform };
}

export default OpeningLayer;
