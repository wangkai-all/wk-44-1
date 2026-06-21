import React, { createContext, useContext, useMemo, useState, useCallback, useEffect } from 'react';
import type { Point } from '../../core/types';
import { useEditor } from '../../store/editorStore';

export interface Transform {
  x: number;
  y: number;
  scale: number;
}

export interface TransformCtxValue {
  transform: Transform;
  setTransform: (t: Transform) => void;
  w2p: (wx: number, wy: number) => { x: number; y: number };
  p2w: (px: number, py: number) => { x: number; y: number };
}

export const TransformCtx = createContext<TransformCtxValue | null>(null);

export function TransformProvider({ children }: { children: React.ReactNode }) {
  const storeTransform = useEditor((s) => s.transform);
  const setStoreTransform = useEditor((s) => s.setTransform);

  const [transform, setTransformState] = useState<Transform>(storeTransform);

  useEffect(() => {
    setTransformState(storeTransform);
  }, [storeTransform]);

  const setTransform = useCallback(
    (t: Transform) => {
      setTransformState(t);
      setStoreTransform(t);
    },
    [setStoreTransform]
  );

  const w2p = useCallback(
    (wx: number, wy: number) => ({
      x: wx * transform.scale + transform.x,
      y: wy * transform.scale + transform.y,
    }),
    [transform]
  );

  const p2w = useCallback(
    (px: number, py: number) => ({
      x: (px - transform.x) / transform.scale,
      y: (py - transform.y) / transform.scale,
    }),
    [transform]
  );

  const value = useMemo(
    () => ({ transform, setTransform, w2p, p2w }),
    [transform, setTransform, w2p, p2w]
  );

  return <TransformCtx.Provider value={value}>{children}</TransformCtx.Provider>;
}

export function useTransform() {
  const ctx = useContext(TransformCtx);
  if (!ctx) {
    throw new Error('useTransform must be used within TransformProvider');
  }
  return ctx;
}

export function pointW2p(p: Point, t: Transform): Point {
  return { x: p.x * t.scale + t.x, y: p.y * t.scale + t.y };
}

export function pointP2w(p: Point, t: Transform): Point {
  return { x: (p.x - t.x) / t.scale, y: (p.y - t.y) / t.scale };
}
