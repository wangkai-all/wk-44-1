import React, { useMemo } from 'react';
import { useEditor } from '../../store/editorStore';
import type { Furniture } from '../../core/types';

export const FurnitureLayer: React.FC = () => {
  const entities = useEditor((s) => s.scheme.entities);
  const selectedIds = useEditor((s) => s.selectedIds);
  const { transform } = useTransformInternal();

  const furniture = useMemo(
    () => entities.filter((e): e is Furniture => e.type === 'furniture' && e.visible),
    [entities]
  );

  const scale = transform.scale;
  const strokeWidth = 1.2 / scale;
  const rx = 2 / scale;
  const fontSize = 10 / scale;

  return (
    <g>
      {furniture.map((f) => {
        const rotDeg = (f.rotation * 180) / Math.PI;
        const isSelected = selectedIds.includes(f.id);
        const halfW = f.size.w / 2;
        const halfH = f.size.h / 2;
        return (
          <g
            key={f.id}
            data-entity-id={f.id}
            data-entity-type="furniture"
            transform={`translate(${f.pos.x},${f.pos.y}) rotate(${rotDeg})`}
            style={{ filter: isSelected ? 'url(#selectedGlow)' : undefined }}
          >
            <rect
              x={-halfW}
              y={-halfH}
              width={f.size.w}
              height={f.size.h}
              fill={f.color}
              fillOpacity={0.55}
              stroke={f.color}
              strokeWidth={isSelected ? strokeWidth * 1.8 : strokeWidth}
              rx={rx}
            />
            <g transform={`rotate(${-rotDeg})`}>
              <text
                x={0}
                y={-halfH - 4 / scale}
                fontFamily="sans-serif"
                fontSize={fontSize}
                fill={f.color}
                textAnchor="middle"
                dominantBaseline="middle"
                style={{ pointerEvents: 'none' }}
              >
                {f.name}
              </text>
            </g>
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

export default FurnitureLayer;
