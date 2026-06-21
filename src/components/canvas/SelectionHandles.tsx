import React, { useMemo } from 'react';
import { useEditor } from '../../store/editorStore';
import type { Rect, Furniture, Wall, Dimension, Room, Opening } from '../../core/types';
import { distance, sub, add, scale } from '../../core/geometry/point';
import { polygonBounds } from '../../core/geometry/polygon';
import { offsetLine } from '../../core/geometry/line';

export type HandleType = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'rotate';

export interface SelectionHandlesProps {
  onHandleDragStart?: (handle: HandleType, worldPos: { x: number; y: number }) => void;
}

function computeFurnitureAABB(f: Furniture): Rect {
  const cos = Math.cos(f.rotation);
  const sin = Math.sin(f.rotation);
  const corners = [
    { x: -f.size.w / 2, y: -f.size.h / 2 },
    { x: f.size.w / 2, y: -f.size.h / 2 },
    { x: f.size.w / 2, y: f.size.h / 2 },
    { x: -f.size.w / 2, y: f.size.h / 2 },
  ];
  const rotated = corners.map((c) => ({
    x: f.pos.x + c.x * cos - c.y * sin,
    y: f.pos.y + c.x * sin + c.y * cos,
  }));
  const xs = rotated.map((p) => p.x);
  const ys = rotated.map((p) => p.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  return { x: minX, y: minY, w: Math.max(...xs) - minX, h: Math.max(...ys) - minY };
}

function computeWallAABB(w: Wall): Rect {
  const halfT = w.thickness / 2;
  const off1 = offsetLine(w.start, w.end, halfT);
  const off2 = offsetLine(w.start, w.end, -halfT);
  const pts = [off1.s, off1.e, off2.e, off2.s];
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  return { x: minX, y: minY, w: Math.max(...xs) - minX, h: Math.max(...ys) - minY };
}

function computeDimensionAABB(d: Dimension): Rect {
  const xs = [d.start.x, d.end.x];
  const ys = [d.start.y, d.end.y];
  const offsetSign = d.offset >= 0 ? 1 : -1;
  const perp = {
    x: -Math.sign(d.end.y - d.start.y) * offsetSign * 50,
    y: Math.sign(d.end.x - d.start.x) * offsetSign * 50,
  };
  xs.push(d.start.x + perp.x, d.end.x + perp.x);
  ys.push(d.start.y + perp.y, d.end.y + perp.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  return { x: minX, y: minY, w: Math.max(...xs) - minX, h: Math.max(...ys) - minY };
}

function computeAABBFromEntities(
  entities: Array<Furniture | Wall | Dimension | Room | Opening>
): Rect | null {
  if (entities.length === 0) return null;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const e of entities) {
    let r: Rect | null = null;
    if (e.type === 'furniture') r = computeFurnitureAABB(e as Furniture);
    else if (e.type === 'wall') r = computeWallAABB(e as Wall);
    else if (e.type === 'dimension') r = computeDimensionAABB(e as Dimension);
    else if (e.type === 'room') r = polygonBounds((e as Room).polygon);
    else if (e.type === 'door' || e.type === 'window') {
      const op = e as Opening;
      r = {
        x: 0,
        y: 0,
        w: op.width + 20,
        h: 50,
      };
    }
    if (!r) continue;
    minX = Math.min(minX, r.x);
    minY = Math.min(minY, r.y);
    maxX = Math.max(maxX, r.x + r.w);
    maxY = Math.max(maxY, r.y + r.h);
  }

  if (minX === Infinity) return null;
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

export const SelectionHandles: React.FC<SelectionHandlesProps> = ({ onHandleDragStart }) => {
  const entities = useEditor((s) => s.scheme.entities);
  const selectedIds = useEditor((s) => s.selectedIds);
  const { transform } = useTransformInternal();

  const aabb = useMemo(() => {
    const selected = entities.filter((e) => selectedIds.includes(e.id));
    if (selected.length === 0) return null;
    return computeAABBFromEntities(selected as any);
  }, [entities, selectedIds]);

  if (!aabb) return null;

  const scale = transform.scale;
  const handleSize = 6 / scale;
  const halfHandle = handleSize / 2;
  const rotateOffset = 20 / scale;
  const rotateSize = 10 / scale;
  const outlineWidth = 1.5 / scale;

  const { x, y, w, h } = aabb;

  const handles: Array<{ type: HandleType; hx: number; hy: number; cursor: string }> = [
    { type: 'nw', hx: x - halfHandle, hy: y - halfHandle, cursor: 'nw-resize' },
    { type: 'n', hx: x + w / 2 - halfHandle, hy: y - halfHandle, cursor: 'n-resize' },
    { type: 'ne', hx: x + w - halfHandle, hy: y - halfHandle, cursor: 'ne-resize' },
    { type: 'e', hx: x + w - halfHandle, hy: y + h / 2 - halfHandle, cursor: 'e-resize' },
    { type: 'se', hx: x + w - halfHandle, hy: y + h - halfHandle, cursor: 'se-resize' },
    { type: 's', hx: x + w / 2 - halfHandle, hy: y + h - halfHandle, cursor: 's-resize' },
    { type: 'sw', hx: x - halfHandle, hy: y + h - halfHandle, cursor: 'sw-resize' },
    { type: 'w', hx: x - halfHandle, hy: y + h / 2 - halfHandle, cursor: 'w-resize' },
  ];

  return (
    <g style={{ pointerEvents: 'none' }}>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        fill="none"
        stroke="#E8833A"
        strokeWidth={outlineWidth}
        strokeDasharray={`${4 / scale},${4 / scale}`}
      />
      <line
        x1={x + w / 2}
        y1={y}
        x2={x + w / 2}
        y2={y - rotateOffset}
        stroke="#E8833A"
        strokeWidth={outlineWidth}
      />
      <circle
        cx={x + w / 2}
        cy={y - rotateOffset}
        r={rotateSize / 2}
        fill="white"
        stroke="#E8833A"
        strokeWidth={1.5 / scale}
        style={{ cursor: 'grab', pointerEvents: 'auto' }}
        onPointerDown={(e) => {
          e.stopPropagation();
          if (onHandleDragStart) {
            const worldPos = { x: x + w / 2, y: y - rotateOffset };
            onHandleDragStart('rotate', worldPos);
          }
        }}
      />
      {handles.map((h) => (
        <rect
          key={h.type}
          x={h.hx}
          y={h.hy}
          width={handleSize}
          height={handleSize}
          fill="white"
          stroke="#E8833A"
          strokeWidth={1.5 / scale}
          style={{ cursor: h.cursor, pointerEvents: 'auto' }}
          onPointerDown={(e) => {
            e.stopPropagation();
            if (onHandleDragStart) {
              const worldPos = { x: h.hx + halfHandle, y: h.hy + halfHandle };
              onHandleDragStart(h.type, worldPos);
            }
          }}
        />
      ))}
    </g>
  );
};

function useTransformInternal() {
  const transform = useEditor((s) => s.transform);
  return { transform };
}

export default SelectionHandles;
