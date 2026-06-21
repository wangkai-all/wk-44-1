import { create } from 'zustand';
import type { ToolMode } from './types';

export interface UIState {
  tool: ToolMode;
  gridVisible: boolean;
  snapEnabled: boolean;
  leftPanelCollapsed: boolean;
  rightPanelCollapsed: boolean;
  compareModalOpen: boolean;
  exportMenuOpen: boolean;
  importWizard: { open: boolean; type: 'json' | 'dxf' | null };
  setTool: (m: ToolMode) => void;
  toggleGrid: () => void;
  toggleSnap: () => void;
  toggleLeftPanel: () => void;
  toggleRightPanel: () => void;
  openCompare: () => void;
  closeCompare: () => void;
  openExport: () => void;
  closeExport: () => void;
  openImport: (t: 'json' | 'dxf') => void;
  closeImport: () => void;
}

export const useUI = create<UIState>((set) => ({
  tool: 'select',
  gridVisible: true,
  snapEnabled: true,
  leftPanelCollapsed: false,
  rightPanelCollapsed: false,
  compareModalOpen: false,
  exportMenuOpen: false,
  importWizard: { open: false, type: null },
  setTool: (m) => set({ tool: m }),
  toggleGrid: () => set((s) => ({ gridVisible: !s.gridVisible })),
  toggleSnap: () => set((s) => ({ snapEnabled: !s.snapEnabled })),
  toggleLeftPanel: () => set((s) => ({ leftPanelCollapsed: !s.leftPanelCollapsed })),
  toggleRightPanel: () => set((s) => ({ rightPanelCollapsed: !s.rightPanelCollapsed })),
  openCompare: () => set({ compareModalOpen: true }),
  closeCompare: () => set({ compareModalOpen: false }),
  openExport: () => set({ exportMenuOpen: true }),
  closeExport: () => set({ exportMenuOpen: false }),
  openImport: (t) => set({ importWizard: { open: true, type: t } }),
  closeImport: () => set({ importWizard: { open: false, type: null } }),
}));
