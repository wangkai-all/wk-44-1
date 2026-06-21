import React, { useMemo } from 'react';
import { useEditor } from '../../store/editorStore';
import type { Dimension } from '../../core/types';
import { computeDimension } from '../../core/dimension/DimensionRenderer';

export const DimensionLayer: React.FC = () => {
  const entities = useEditor((s) => s.scheme.entities);
  const { transform } = useTransformInternal();

  const dimensions = useMemo(
    () => entities.filter((e): e is Dimension => e.type === 'dimension' && e.visible),
    [entities]
  );

  const scale = transform.scale;
  const extStrokeWidth = 1 / scale;
  const dimStrokeWidth = 1.2 / scale;
  const fontSize = 12 / scale;

  return (
    <g style={{ pointerEvents: 'none' }}>
      {dimensions.map((dim) => {
        const data = computeDimension(dim.start, dim.end, dim.offset, dim.text ? parseFloat(dim.text) : undefined);
        const extLine1 = data.polylinePoints.slice(0, 3);
        const extLine2 = data.polylinePoints.slice(3);
        const dimLine = [data.polylinePoints[2], data.polylinePoints[3]];
        const textAngleDeg = (data.textAngle * 180) / Math.PI;

        return (
          <g key={dim.id} data-entity-id={dim.id} data-entity-type="dimension">
            <polyline
              points={extLine1.map((p) => `${p.x},${p.y}`).join(' ')}
              fill="none"
              stroke="#9CABAB"
              strokeWidth={extStrokeWidth}
            />
            <polyline
              points={extLine2.map((p) => `${p.x},${p.y}`).join(' ')}
              fill="none"
              stroke="#9CABAB"
              strokeWidth={extStrokeWidth}
            />
            <line
              x1={dimLine[0].x}
              y1={dimLine[0].y}
              x2={dimLine[1].x}
              y2={dimLine[1].y}
              stroke="#9CABAB"
              strokeWidth={dimStrokeWidth}
            />
            <polygon
              points={data.arrow1.map((p) => `${p.x},${p.y}`).join(' ')}
              fill="#9CABAB"
            />
            <polygon
              points={data.arrow2.map((p) => `${p.x},${p.y}`).join(' ')}
              fill="#9CABAB"
            />
            <g transform={`translate(${data.textPos.x},${data.textPos.y}) rotate(${textAngleDeg})`}>
              <text
                fontFamily="monospace"
                fontSize={fontSize}
                fill="#475569"
                textAnchor="middle"
                dominantBaseline="middle"
              >
                {data.text}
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

export default DimensionLayer;
