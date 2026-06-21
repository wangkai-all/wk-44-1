import React, { useMemo } from 'react';
import { useEditor } from '../../store/editorStore';
import { useUI } from '../../store/uiStore';
import type { Point } from '../../core/types';
import { offsetLine } from '../../core/geometry/line';
import { computeDimension } from '../../core/dimension/DimensionRenderer';

export interface DrawingPreviewProps {
  drawingDimension?: {
    start: Point;
  } | null;
}

export const DrawingPreview: React.FC<DrawingPreviewProps> = () => {
  const drawingPath = useEditor((s) => s.drawingPath);
  const mouse = useEditor((s) => s.mouse);
  const wallThickness = useEditor((s) => s.scheme.settings.wallThickness);
  const { transform } = useTransformInternal();
  const tool = useUI((s) => s.tool);

  const drawingDimension = useEditor((s) => {
    if ((s as any).drawingDimensionStart) {
      return { start: (s as any).drawingDimensionStart as Point };
    }
    return null;
  });

  const scale = transform.scale;
  const strokeWidth = 2 / scale;
  const extStrokeWidth = 1 / scale;
  const dimStrokeWidth = 1.2 / scale;
  const fontSize = 12 / scale;

  const pathSegments = useMemo(() => {
    if (!drawingPath || drawingPath.length === 0) return null;

    const polys: JSX.Element[] = [];
    drawingPath.forEach((seg, idx) => {
      if (idx === drawingPath.length - 1 && seg.start.x === seg.end.x && seg.start.y === seg.end.y) {
        return;
      }
      if ((seg.start.x === seg.end.x && seg.start.y === seg.end.y)) return;
      const halfT = wallThickness / 2;
      const off1 = offsetLine(seg.start, seg.end, halfT);
      const off2 = offsetLine(seg.start, seg.end, -halfT);
      const points = [
        `${off1.s.x},${off1.s.y}`,
        `${off1.e.x},${off1.e.y}`,
        `${off2.e.x},${off2.e.y}`,
        `${off2.s.x},${off2.s.y}`,
      ].join(' ');
      polys.push(
        <polygon
          key={`dp-seg-${idx}`}
          points={points}
          fill="#2D3748"
          fillOpacity={0.45}
          stroke="#1A202C"
          strokeWidth={strokeWidth}
          strokeDasharray={`${5 / scale},${5 / scale}`}
        />
      );
    });

    return polys;
  }, [drawingPath, wallThickness, strokeWidth, scale]);

  const hoverLine = useMemo(() => {
    if (!drawingPath || drawingPath.length === 0 || !mouse) return null;
    const lastSeg = drawingPath[drawingPath.length - 1];
    const startPt = lastSeg.end;
    if (startPt.x === mouse.x && startPt.y === mouse.y) return null;

    const halfT = wallThickness / 2;
    const off1 = offsetLine(startPt, mouse, halfT);
    const off2 = offsetLine(startPt, mouse, -halfT);
    const points = [
      `${off1.s.x},${off1.s.y}`,
      `${off1.e.x},${off1.e.y}`,
      `${off2.e.x},${off2.e.y}`,
      `${off2.s.x},${off2.s.y}`,
    ].join(' ');

    return (
      <polygon
        points={points}
        fill="#3B82F6"
        fillOpacity={0.3}
        stroke="#2563EB"
        strokeWidth={strokeWidth}
        strokeDasharray={`${5 / scale},${5 / scale}`}
        opacity={0.6}
      />
    );
  }, [drawingPath, mouse, wallThickness, strokeWidth, scale]);

  const dimPreview = useMemo(() => {
    if (tool !== 'dimension') return null;
    if (!drawingDimension || !drawingDimension.start) return null;
    if (!mouse) return null;
    const start = drawingDimension.start;
    if (start.x === mouse.x && start.y === mouse.y) return null;

    try {
      const data = computeDimension(start, mouse, 30);
      const extLine1 = data.polylinePoints.slice(0, 3);
      const extLine2 = data.polylinePoints.slice(3);
      const dimLine = [data.polylinePoints[2], data.polylinePoints[3]];
      const textAngleDeg = (data.textAngle * 180) / Math.PI;

      return (
        <g opacity={0.65} style={{ pointerEvents: 'none' }}>
          <polyline
            points={extLine1.map((p) => `${p.x},${p.y}`).join(' ')}
            fill="none"
            stroke="#9CABAB"
            strokeWidth={extStrokeWidth}
            strokeDasharray={`${4 / scale},${4 / scale}`}
          />
          <polyline
            points={extLine2.map((p) => `${p.x},${p.y}`).join(' ')}
            fill="none"
            stroke="#9CABAB"
            strokeWidth={extStrokeWidth}
            strokeDasharray={`${4 / scale},${4 / scale}`}
          />
          <line
            x1={dimLine[0].x}
            y1={dimLine[0].y}
            x2={dimLine[1].x}
            y2={dimLine[1].y}
            stroke="#9CABAB"
            strokeWidth={dimStrokeWidth}
            strokeDasharray={`${4 / scale},${4 / scale}`}
          />
          <polygon
            points={data.arrow1.map((p) => `${p.x},${p.y}`).join(' ')}
            fill="#9CABAB"
            opacity={0.8}
          />
          <polygon
            points={data.arrow2.map((p) => `${p.x},${p.y}`).join(' ')}
            fill="#9CABAB"
            opacity={0.8}
          />
          <g transform={`translate(${data.textPos.x},${data.textPos.y}) rotate(${textAngleDeg})`}>
            <text
              fontFamily="monospace"
              fontSize={fontSize}
              fill="#475569"
              textAnchor="middle"
              dominantBaseline="middle"
              opacity={0.8}
            >
              {data.text}
            </text>
          </g>
        </g>
      );
    } catch {
      return null;
    }
  }, [tool, drawingDimension, mouse, scale, extStrokeWidth, dimStrokeWidth, fontSize]);

  return (
    <g style={{ pointerEvents: 'none' }}>
      {pathSegments}
      {hoverLine}
      {dimPreview}
    </g>
  );
};

function useTransformInternal() {
  const transform = useEditor((s) => s.transform);
  return { transform };
}

export default DrawingPreview;
