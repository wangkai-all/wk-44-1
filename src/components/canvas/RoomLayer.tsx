import React, { useMemo } from 'react';
import { useEditor } from '../../store/editorStore';
import type { Room } from '../../core/types';
import { polygonCentroid } from '../../core/geometry/point';

export const RoomLayer: React.FC = () => {
  const entities = useEditor((s) => s.scheme.entities);
  const { transform } = useTransformInternal();

  const rooms = useMemo(
    () => entities.filter((e): e is Room => e.type === 'room' && e.visible),
    [entities]
  );

  return (
    <g style={{ pointerEvents: 'none' }}>
      {rooms.map((room) => {
        const points = room.polygon.map((p) => `${p.x},${p.y}`).join(' ');
        const centroid = polygonCentroid(room.polygon);
        const fontSize = 14 / transform.scale;
        return (
          <g key={room.id}>
            <polygon
              points={points}
              fill={room.fillColor}
              fillOpacity={0.35}
              stroke={room.fillColor}
              strokeOpacity={0.5}
              strokeWidth={0.5 / transform.scale}
            />
            <text
              x={centroid.x}
              y={centroid.y}
              fontFamily="sans-serif"
              fontSize={fontSize}
              fill="#475569"
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {room.name} {room.area.toFixed(1)}m²
            </text>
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

export default RoomLayer;
