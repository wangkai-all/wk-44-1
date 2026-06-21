import { create } from 'zustand';
import type { Scheme } from '../core/types';

const MAX_HISTORY = 100;

export interface HistoryState {
  past: string[];
  future: string[];
  canUndo: boolean;
  canRedo: boolean;
  push: (snapshot: string) => void;
  undo: () => string | null;
  redo: () => string | null;
  clear: () => void;
}

export const useHistory = create<HistoryState>((set, get) => ({
  past: [],
  future: [],
  canUndo: false,
  canRedo: false,

  push(snap) {
    const p = [...get().past, snap].slice(-MAX_HISTORY);
    set({
      past: p,
      future: [],
      canUndo: p.length > 1,
      canRedo: false,
    });
  },

  undo() {
    const { past, future } = get();
    if (past.length < 2) return null;
    const current = past[past.length - 1];
    const prev = past[past.length - 2];
    const newPast = past.slice(0, -1);
    set({
      past: newPast,
      future: [current, ...future],
      canUndo: newPast.length > 1,
      canRedo: true,
    });
    return prev;
  },

  redo() {
    const { past, future } = get();
    if (future.length === 0) return null;
    const next = future[0];
    const newFuture = future.slice(1);
    const newPast = [...past, next];
    set({
      past: newPast,
      future: newFuture,
      canUndo: newPast.length > 1,
      canRedo: newFuture.length > 0,
    });
    return next;
  },

  clear() {
    set({
      past: [],
      future: [],
      canUndo: false,
      canRedo: false,
    });
  },
}));

export function pushHistory(scheme: Scheme): void {
  const snap = JSON.stringify(scheme);
  useHistory.getState().push(snap);
}

export function applyHistorySnapshot(snapshot: string | null): Scheme | null {
  if (!snapshot) return null;
  try {
    return JSON.parse(snapshot) as Scheme;
  } catch {
    return null;
  }
}
