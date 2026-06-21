import React, { useMemo } from 'react';
import { useEditor } from '../../store/editorStore';
import type { Wall } from '../../core/types';
import { offsetLine } from '../../core/geometry/line';

export const WallLayer: React.FC = () => {
  const entities = useEditor((s) => s.scheme.entities);
  const { transform } = useTransformInternal();

  const walls = useMemo(
    () => entities.filter((e): e is Wall => e.type === 'wall' && e.visible),
    [entities]
  );

  const scale = transform.scale;
  const strokeWidth = 2 / scale;
  const anchorSize = 5 / scale;

  return (
    <g>
      {walls.map((wall) => {
        const halfT = wall.thickness / 2;
        const off1 = offsetLine(wall.start, wall.end, halfT);
        const off2 = offsetLine(wall.start, wall.end, -halfT);
        const polyPoints = [
          `${off1.s.x},${off1.s.y}`,
          `${off1.e.x},${off1.e.y}`,
          `${off2.e.x},${off2.e.y}`,
          `${off2.s.x},${off2.s.y}`,
        ].join(' ');

        const fill = wall.isBearing ? 'url(#bearingPat)' : '#2D3748';

        return (
          <g key={wall.id} data-entity-id={wall.id} data-entity-type="wall">
            <polygon
              points={polyPoints}
              fill={fill}
              stroke="#1A202C"
              strokeWidth={strokeWidth}
              strokeLinejoin="round"
            />
            <rect
              x={wall.start.x - anchorSize / 2}
              y={wall.start.y - anchorSize / 2}
              width={anchorSize}
              height={anchorSize}
              fill="#1A202C"
              style={{ pointerEvents: 'none' }}
            />
            <rect
              x={wall.end.x - anchorSize / 2}
              y={wall.end.y - anchorSize / 2}
              width={anchorSize}
              height={anchorSize}
              fill="#1A202C"
              style={{ pointerEvents: 'none' }}
            />
          </g>
        );
      })}
    </g>
  );
};

function useTransformInternal() {
  const transform = useEditor((s) => s.transform);
  return { transform };
}

export default WallLayer;
