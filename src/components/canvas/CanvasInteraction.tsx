import React, { useRef, useEffect, useCallback, useState } from 'react';
import { useEditor } from '../../store/editorStore';
import { useUI } from '../../store/uiStore';
import type { Point, Furniture, Wall, Dimension, Entity } from '../../core/types';
import { pointToLineDistance } from '../../core/geometry/line';
import { distance, sub, add, scale, normalize } from '../../core/geometry/point';
import { useTransform } from './TransformContext';
import type { HandleType } from './SelectionHandles';

type DragState =
  | { kind: 'pan'; startPx: Point; startTransform: { x: number; y: number; scale: number } }
  | {
      kind: 'move';
      ids: string[];
      origWorld: Map<string, Point>;
      startWorld: Point;
    }
  | {
      kind: 'handle';
      ids: string[];
      handle: HandleType;
      startHandleWorld: Point;
      origEntities: Map<string, Entity>;
    }
  | { kind: 'dim-start' }
  | null;

export interface CanvasInteractionProps {
  svgRef: React.RefObject<SVGSVGElement>;
  worldGroupRef: React.RefObject<SVGGElement>;
}

function hitTestFurniture(p: Point, f: Furniture): boolean {
  const cos = Math.cos(-f.rotation);
  const sin = Math.sin(-f.rotation);
  const dx = p.x - f.pos.x;
  const dy = p.y - f.pos.y;
  const lx = dx * cos - dy * sin;
  const ly = dx * sin + dy * cos;
  return (
    Math.abs(lx) <= f.size.w / 2 + 2 &&
    Math.abs(ly) <= f.size.h / 2 + 2
  );
}

function hitTestWall(p: Point, w: Wall): boolean {
  const res = pointToLineDistance(p, w.start, w.end);
  const threshold = w.thickness / 2 + 4;
  return res.dist <= threshold;
}

function hitTestDimension(p: Point, d: Dimension): boolean {
  const res = pointToLineDistance(p, d.start, d.end);
  return res.dist <= 8;
}

export const CanvasInteraction: React.FC<CanvasInteractionProps> = ({ svgRef, worldGroupRef }) => {
  const editor = useEditor();
  const uiTool = useUI((s) => s.tool);
  const { p2w } = useTransform();
  const dragStateRef = useRef<DragState>(null);
  const isPanningButtonRef = useRef(false);
  const [dimStart, setDimStart] = useState<Point | null>(null);

  const pointerToWorld = useCallback(
    (e: React.PointerEvent): Point => {
      const svg = svgRef.current;
      if (!svg) return { x: 0, y: 0 };
      const rect = svg.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      return p2w(px, py);
    },
    [svgRef, p2w]
  );

  const hitTestEntity = useCallback(
    (p: Point, e: Entity): boolean => {
      if (!e.visible) return false;
      switch (e.type) {
        case 'furniture':
          return hitTestFurniture(p, e as Furniture);
        case 'wall':
          return hitTestWall(p, e as Wall);
        case 'dimension':
          return hitTestDimension(p, e as Dimension);
        default:
          return false;
      }
    },
    []
  );

  const findTopMostHit = useCallback(
    (p: Point, types: Array<Entity['type']>): Entity | null => {
      const entities = editor.scheme.entities;
      for (let i = entities.length - 1; i >= 0; i--) {
        const e = entities[i];
        if (!types.includes(e.type)) continue;
        if (hitTestEntity(p, e)) return e;
      }
      return null;
    },
    [editor.scheme.entities, hitTestEntity]
  );

  const findWallForOpening = useCallback(
    (p: Point): { wall: Wall; offset: number } | null => {
      const entities = editor.scheme.entities;
      let best: { wall: Wall; offset: number; dist: number } | null = null;
      for (const e of entities) {
        if (e.type !== 'wall' || !e.visible) continue;
        const w = e as Wall;
        const res = pointToLineDistance(p, w.start, w.end);
        if (res.dist <= w.thickness / 2 + 10) {
          if (!best || res.dist < best.dist) {
            const wallLen = distance(w.start, w.end);
            best = { wall: w, offset: res.t * wallLen, dist: res.dist };
          }
        }
      }
      if (!best) return null;
      return { wall: best.wall, offset: best.offset };
    },
    [editor.scheme.entities]
  );

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      const isMiddle = e.button === 1;
      const isRight = e.button === 2;
      const isPanButton = isMiddle || e.shiftKey || isRight;
      isPanningButtonRef.current = isPanButton;

      if (isPanButton) {
        e.preventDefault();
        const svg = svgRef.current;
        if (!svg) return;
        const rect = svg.getBoundingClientRect();
        const startPx = { x: e.clientX - rect.left, y: e.clientY - rect.top };
        dragStateRef.current = {
          kind: 'pan',
          startPx,
          startTransform: { ...editor.transform },
        };
        (e.target as Element).setPointerCapture?.(e.pointerId);
        return;
      }

      if (e.button !== 0) return;

      const worldP = pointerToWorld(e);
      const tool = uiTool;

      if (tool === 'select') {
        const hit = findTopMostHit(worldP, ['furniture', 'wall', 'dimension']);
        if (hit) {
          if (!e.shiftKey && !editor.selectedIds.includes(hit.id)) {
            editor.setSelected([hit.id]);
          } else if (e.shiftKey) {
            if (editor.selectedIds.includes(hit.id)) {
              editor.setSelected(editor.selectedIds.filter((id) => id !== hit.id));
            } else {
              editor.setSelected([...editor.selectedIds, hit.id]);
            }
            return;
          }
          if (hit.type === 'furniture') {
            const ids = editor.selectedIds.length > 0 ? editor.selectedIds : [hit.id];
            const origWorld = new Map<string, Point>();
            for (const id of ids) {
              const ent = editor.scheme.entities.find((en) => en.id === id);
              if (ent && ent.type === 'furniture') {
                origWorld.set(id, { ...(ent as Furniture).pos });
              }
            }
            dragStateRef.current = {
              kind: 'move',
              ids,
              origWorld,
              startWorld: worldP,
            };
          }
          (e.target as Element).setPointerCapture?.(e.pointerId);
        } else {
          if (!e.shiftKey) editor.setSelected([]);
          const svg = svgRef.current;
          if (!svg) return;
          const rect = svg.getBoundingClientRect();
          const startPx = { x: e.clientX - rect.left, y: e.clientY - rect.top };
          dragStateRef.current = {
            kind: 'pan',
            startPx,
            startTransform: { ...editor.transform },
          };
          (e.target as Element).setPointerCapture?.(e.pointerId);
        }
        return;
      }

      if (tool === 'wall') {
        editor.submitWallPoint(worldP);
        return;
      }

      if (tool === 'dimension') {
        if (!dimStart) {
          setDimStart(worldP);
          dragStateRef.current = { kind: 'dim-start' };
        } else {
          editor.placeDimension(dimStart, worldP);
          setDimStart(null);
          dragStateRef.current = null;
        }
        return;
      }

      if (tool === 'door' || tool === 'window') {
        const res = findWallForOpening(worldP);
        if (res) {
          const defaultWidth = tool === 'door' ? 90 : 150;
          const offset = Math.max(
            0,
            Math.min(distance(res.wall.start, res.wall.end) - defaultWidth, res.offset - defaultWidth / 2)
          );
          if (tool === 'door') {
            editor.placeDoor(res.wall.id, offset, defaultWidth);
          } else {
            editor.placeWindow(res.wall.id, offset, defaultWidth);
          }
        }
        return;
      }
    },
    [editor, uiTool, pointerToWorld, findTopMostHit, findWallForOpening, svgRef, dimStart]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      const worldP = pointerToWorld(e);
      editor.setMouse(worldP);

      const drag = dragStateRef.current;
      if (!drag) return;

      if (drag.kind === 'pan') {
        const svg = svgRef.current;
        if (!svg) return;
        const rect = svg.getBoundingClientRect();
        const curPx = { x: e.clientX - rect.left, y: e.clientY - rect.top };
        const dx = curPx.x - drag.startPx.x;
        const dy = curPx.y - drag.startPx.y;
        editor.setTransform({
          x: drag.startTransform.x + dx,
          y: drag.startTransform.y + dy,
          scale: drag.startTransform.scale,
        });
        return;
      }

      if (drag.kind === 'move') {
        const dWorld = sub(worldP, drag.startWorld);
        for (const id of drag.ids) {
          const orig = drag.origWorld.get(id);
          if (!orig) continue;
          const ent = editor.scheme.entities.find((en) => en.id === id);
          if (!ent || ent.type !== 'furniture') continue;
          const newPos = add(orig, dWorld);
          editor.updateEntity(id, { pos: newPos } as Partial<Entity>);
        }
        return;
      }
    },
    [editor, pointerToWorld, svgRef]
  );

  const onPointerUp = useCallback(
    (e: React.PointerEvent) => {
      dragStateRef.current = null;
      isPanningButtonRef.current = false;
    },
    []
  );

  const onWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const factor = Math.exp(-e.deltaY * 0.001);
      editor.zoomBy(factor, { x: px, y: py });
    },
    [editor, svgRef]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        editor.cancelDrawing();
        setDimStart(null);
        if (!uiTool.startsWith('select')) {
          useUI.getState().setTool('select');
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (
          (e.target as HTMLElement)?.tagName === 'INPUT' ||
          (e.target as HTMLElement)?.tagName === 'TEXTAREA'
        ) {
          return;
        }
        if (editor.selectedIds.length > 0) {
          editor.removeEntity(editor.selectedIds);
        }
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) {
        if (e.shiftKey) {
          editor.redoAction();
        } else {
          editor.undoAction();
        }
        e.preventDefault();
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || e.key === 'Y')) {
        editor.redoAction();
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editor, uiTool]);

  useEffect(() => {
    if (uiTool !== 'dimension') {
      setDimStart(null);
    }
  }, [uiTool]);

  const handleHandleDragStart = useCallback(
    (handle: HandleType, worldPos: Point) => {
      const ids = editor.selectedIds;
      if (ids.length === 0) return;
      const origEntities = new Map<string, Entity>();
      for (const id of ids) {
        const ent = editor.scheme.entities.find((e) => e.id === id);
        if (ent) origEntities.set(id, JSON.parse(JSON.stringify(ent)));
      }
      dragStateRef.current = {
        kind: 'handle',
        ids,
        handle,
        startHandleWorld: worldPos,
        origEntities,
      };
    },
    [editor]
  );

  return (
    <g>
      <rect
        x={-50000}
        y={-50000}
        width={200000}
        height={200000}
        fill="transparent"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
        onContextMenu={(e) => e.preventDefault()}
        style={{ cursor: isPanningButtonRef.current ? 'grabbing' : uiTool === 'select' ? 'default' : 'crosshair' }}
      />
    </g>
  );
};

export default CanvasInteraction;
