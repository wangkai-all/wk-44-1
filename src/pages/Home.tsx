import { useEffect } from 'react';
import TopBar from '@/components/TopBar';
import { FurniturePanel } from '@/components/FurniturePanel';
import PropertyPanel from '@/components/property/PropertyPanel';
import { CanvasView } from '@/components/canvas';
import { CompareModal } from '@/components/CompareModal';
import { ImportExportMenu } from '@/components/ImportExportMenu';
import { useUI } from '@/store/uiStore';
import { useSchemes } from '@/store/schemeStore';
import { useEditor } from '@/store/editorStore';
import '@/core/furniture/default-furniture';

export default function Home() {
  const leftCollapsed = useUI(s => s.leftPanelCollapsed);
  const rightCollapsed = useUI(s => s.rightPanelCollapsed);
  const compareOpen = useUI(s => s.compareModalOpen);
  const exportOpen = useUI(s => s.exportMenuOpen);
  const importOpen = useUI(s => s.importWizard.open);

  const initSchemes = useSchemes(s => s.init);
  const setTransform = useEditor(s => s.setTransform);

  useEffect(() => {
    initSchemes();
    const timer = setTimeout(() => {
      const w = window.innerWidth - 240 - 280;
      const h = window.innerHeight - 56;
      const scale = Math.min(1, (w * 0.7) / 800, (h * 0.7) / 600);
      setTransform({
        x: (window.innerWidth - 240 - 280) / 2,
        y: h / 2,
        scale,
      });
    }, 30);
    return () => clearTimeout(timer);
  }, [initSchemes, setTransform]);

  return (
    <div className="flex flex-col h-screen w-screen bg-slate-100 overflow-hidden no-select">
      <TopBar />

      <div className="flex flex-1 overflow-hidden relative">
        <aside
          className={`bg-white border-r border-stroke h-full flex-shrink-0 transition-all duration-200 ${
            leftCollapsed ? 'w-12' : 'w-[240px]'
          }`}
        >
          <FurniturePanel />
        </aside>

        <main className="flex-1 relative overflow-hidden bg-white">
          <CanvasView />
        </main>

        <aside
          className={`bg-white border-l border-stroke h-full flex-shrink-0 transition-all duration-200 ${
            rightCollapsed ? 'w-0 overflow-hidden' : 'w-[280px]'
          }`}
        >
          <PropertyPanel />
        </aside>
      </div>

      {compareOpen && <CompareModal />}
      {(exportOpen || importOpen) && <ImportExportMenu />}
    </div>
  );
}
