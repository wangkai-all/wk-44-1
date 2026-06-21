import React, { useMemo } from 'react';
import { useUI } from '../../store/uiStore';
import { useEditor } from '../../store/editorStore';
import { useTransform } from './TransformContext';

export interface GridLayerProps {
  gridSize?: number;
  visible?: boolean;
  viewBoxW?: number;
  viewBoxH?: number;
}

export const GridLayer: React.FC<GridLayerProps> = () => {
  const gridVisible = useUI((s) => s.gridVisible);
  const settings = useEditor((s) => s.scheme.settings);
  const { transform } = useTransform();

  const gridSize = settings.gridSize;
  const majorSize = gridSize * 5;
  const scale = transform.scale;

  const visible = gridVisible;

  const patternId = useMemo(() => `gridPtn_${gridSize}_${Math.random().toString(36).slice(2, 8)}`, [gridSize]);

  if (!visible) return null;

  const minorStroke = 0.8 / scale;
  const majorStroke = 1.4 / scale;

  return (
    <g style={{ pointerEvents: 'none' }}>
      <defs>
        <pattern
          id={patternId}
          x="0"
          y="0"
          width={majorSize}
          height={majorSize}
          patternUnits="userSpaceOnUse"
        >
          {Array.from({ length: 4 }).map((_, i) => (
            <line
              key={`v-minor-${i}`}
              x1={(i + 1) * gridSize}
              y1={0}
              x2={(i + 1) * gridSize}
              y2={majorSize}
              stroke="#F1F5F9"
              strokeWidth={minorStroke}
            />
          ))}
          {Array.from({ length: 4 }).map((_, i) => (
            <line
              key={`h-minor-${i}`}
              x1={0}
              y1={(i + 1) * gridSize}
              x2={majorSize}
              y2={(i + 1) * gridSize}
              stroke="#F1F5F9"
              strokeWidth={minorStroke}
            />
          ))}
          <line x1={0} y1={0} x2={majorSize} y2={0} stroke="#E2E8F0" strokeWidth={majorStroke} />
          <line x1={0} y1={0} x2={0} y2={majorSize} stroke="#E2E8F0" strokeWidth={majorStroke} />
          <line x1={majorSize} y1={0} x2={majorSize} y2={majorSize} stroke="#E2E8F0" strokeWidth={majorStroke} />
          <line x1={0} y1={majorSize} x2={majorSize} y2={majorSize} stroke="#E2E8F0" strokeWidth={majorStroke} />
        </pattern>
      </defs>
      <rect
        x={-50000}
        y={-50000}
        width={200000}
        height={200000}
        fill={`url(#${patternId})`}
      />
    </g>
  );
};

export default GridLayer;
