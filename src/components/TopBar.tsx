import {
  Home,
  MousePointer2,
  SquarePen,
  LayoutGrid,
  DoorOpen,
  Frame,
  Ruler,
  PaintBucket,
  Undo2,
  Redo2,
  Trash2,
  Grid3X3,
  Magnet,
  ZoomIn,
  ZoomOut,
  Scan,
  Save,
  Layers,
  Download,
  Upload,
} from 'lucide-react';
import { useUI } from '@/store/uiStore';
import { useHistory } from '@/store/historyStore';
import { useEditor } from '@/store/editorStore';
import { useSchemes } from '@/store/schemeStore';
import { cn } from '@/lib/utils';
import { useState } from 'react';

type ToolMode = 'select' | 'wall' | 'rect_room' | 'door' | 'window' | 'dimension' | 'partition';

interface ToolButtonProps {
  icon: React.ReactNode;
  label: string;
  tooltip: string;
  active?: boolean;
  onClick?: () => void;
  disabled?: boolean;
}

function ToolButton({ icon, label, tooltip, active, onClick, disabled }: ToolButtonProps) {
  return (
    <div className="relative group">
      <button
        onClick={onClick}
        disabled={disabled}
        className={cn(
          'h-8 rounded px-2 flex items-center gap-1.5 text-[13px] text-white/85 hover:bg-white/10 transition-colors border border-transparent',
          active && 'bg-accent text-white hover:bg-accent-hover border-accent',
          disabled && 'opacity-40 cursor-not-allowed'
        )}
      >
        {icon}
        <span>{label}</span>
      </button>
      <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 px-2 py-1 bg-slate-900 text-white text-xs rounded whitespace-nowrap opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 pointer-events-none">
        {tooltip}
        <div className="absolute left-1/2 -translate-x-1/2 -top-1 w-2 h-2 bg-slate-900 rotate-45" />
      </div>
    </div>
  );
}

interface IconButtonProps {
  icon: React.ReactNode;
  tooltip: string;
  active?: boolean;
  activeVariant?: 'accent' | 'accent-outline';
  onClick?: () => void;
  disabled?: boolean;
  label?: string;
}

function IconButton({ icon, tooltip, active, activeVariant = 'accent', onClick, disabled, label }: IconButtonProps) {
  return (
    <div className="relative group">
      <button
        onClick={onClick}
        disabled={disabled}
        className={cn(
          'h-8 rounded px-2 flex items-center gap-1.5 text-[13px] text-white/85 hover:bg-white/10 transition-colors border border-transparent',
          active && activeVariant === 'accent' && 'bg-accent text-white hover:bg-accent-hover border-accent',
          active && activeVariant === 'accent-outline' && 'bg-accent/20 text-accent border border-accent/50 hover:bg-accent/25',
          disabled && 'opacity-40 cursor-not-allowed'
        )}
      >
        {icon}
        {label && <span>{label}</span>}
      </button>
      <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 px-2 py-1 bg-slate-900 text-white text-xs rounded whitespace-nowrap opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 pointer-events-none">
        {tooltip}
        <div className="absolute left-1/2 -translate-x-1/2 -top-1 w-2 h-2 bg-slate-900 rotate-45" />
      </div>
    </div>
  );
}

interface DropdownMenuProps {
  trigger: React.ReactNode;
  triggerLabel: string;
  items: Array<{ label: string; onClick: () => void }>;
}

function DropdownMenu({ trigger, triggerLabel, items }: DropdownMenuProps) {
  return (
    <div className="relative group">
      <button className="h-8 rounded px-2 flex items-center gap-1.5 text-[13px] text-white/85 hover:bg-white/10 transition-colors border border-transparent">
        {trigger}
        <span>{triggerLabel}</span>
      </button>
      <div className="absolute right-0 top-full mt-1 min-w-[120px] bg-white border border-slate-200 rounded-md shadow-floating py-1 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
        {items.map((item, idx) => (
          <button
            key={idx}
            onClick={item.onClick}
            className="w-full px-3 py-1.5 text-left text-sm text-slate-700 hover:bg-slate-50 transition-colors"
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function TopBar() {
  const { tool, setTool, gridVisible, snapEnabled, toggleGrid, toggleSnap, openCompare } = useUI();
  const { canUndo, canRedo } = useHistory();
  const { scheme, setSetting, zoomBy, setTransform, clearAll } = useEditor();
  const { saveCurrent } = useSchemes();
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const tools: { mode: ToolMode; icon: React.ReactNode; label: string; tooltip: string; shortcut: string }[] = [
    { mode: 'select', icon: <MousePointer2 size={16} />, label: '选择', tooltip: '选择工具 (V)', shortcut: 'V' },
    { mode: 'wall', icon: <SquarePen size={16} />, label: '墙体', tooltip: '墙体工具 (W)', shortcut: 'W' },
    { mode: 'rect_room', icon: <LayoutGrid size={16} />, label: '矩形房间', tooltip: '矩形房间 (R)', shortcut: 'R' },
    { mode: 'door', icon: <DoorOpen size={16} />, label: '门', tooltip: '放置门 (D)', shortcut: 'D' },
    { mode: 'window', icon: <Frame size={16} />, label: '窗', tooltip: '放置窗 (N)', shortcut: 'N' },
    { mode: 'dimension', icon: <Ruler size={16} />, label: '标注', tooltip: '尺寸标注 (M)', shortcut: 'M' },
    { mode: 'partition', icon: <PaintBucket size={16} />, label: '分区', tooltip: '房间分区 (P)', shortcut: 'P' },
  ];

  const snapOptions = [1, 5, 10, 20, 50];

  const handleClear = () => {
    if (window.confirm('确定要清空画布吗？此操作不可撤销。')) {
      clearAll();
    }
    setClearConfirmOpen(false);
  };

  const handleSave = () => {
    void saveCurrent(scheme);
  };

  const handleExport = (type: 'png' | 'svg' | 'json') => {
    console.log('Export:', type);
  };

  const handleImport = (type: 'json' | 'dxf') => {
    console.log('Import:', type);
  };

  return (
    <header className="h-14 bg-brand flex items-center justify-between border-b border-white/10 shrink-0">
      <div className="flex items-center gap-2 px-4 h-14">
        <Home size={20} className="text-accent" />
        <span className="font-bold tracking-wide text-white text-[15px]">FloorPlan Studio</span>
        <span className="ml-2 text-[10px] text-white/50 border border-white/15 rounded px-1.5 py-0.5">户型布局编辑器</span>
      </div>

      <div className="flex justify-center items-center gap-1">
        {tools.map((t) => (
          <ToolButton
            key={t.mode}
            icon={t.icon}
            label={t.label}
            tooltip={t.tooltip}
            active={tool === t.mode}
            onClick={() => setTool(t.mode)}
          />
        ))}

        <div className="w-px h-6 bg-white/15 mx-2" />

        <IconButton
          icon={<Undo2 size={16} />}
          tooltip="撤销 Ctrl+Z"
          onClick={() => useEditor.getState().undoAction()}
          disabled={!canUndo}
        />
        <IconButton
          icon={<Redo2 size={16} />}
          tooltip="重做 Ctrl+Y"
          onClick={() => useEditor.getState().redoAction()}
          disabled={!canRedo}
        />

        <div className="w-px h-6 bg-white/15 mx-2" />

        <IconButton
          icon={<Trash2 size={16} />}
          tooltip="清空画布"
          onClick={() => setClearConfirmOpen(true)}
        />

        <div className="w-px h-6 bg-white/15 mx-2" />

        <IconButton
          icon={<Grid3X3 size={16} />}
          tooltip="网格 (G)"
          active={gridVisible}
          activeVariant="accent-outline"
          onClick={toggleGrid}
        />
        <IconButton
          icon={<Magnet size={16} />}
          tooltip="吸附 (S)"
          active={snapEnabled}
          activeVariant="accent-outline"
          onClick={toggleSnap}
        />

        <select
          className="bg-white/10 text-white border border-white/15 rounded px-2 py-1 text-xs h-8 cursor-pointer focus:outline-none focus:ring-1 focus:ring-accent"
          value={scheme.settings.snapPrecision}
          onChange={(e) => setSetting('snapPrecision', Number(e.target.value))}
        >
          {snapOptions.map((val) => (
            <option key={val} value={val} className="bg-slate-800 text-white">
              {val} cm
            </option>
          ))}
        </select>

        <div className="w-px h-6 bg-white/15 mx-2" />

        <IconButton
          icon={<ZoomIn size={16} />}
          tooltip="放大"
          onClick={() => zoomBy(1.2)}
        />
        <IconButton
          icon={<ZoomOut size={16} />}
          tooltip="缩小"
          onClick={() => zoomBy(1 / 1.2)}
        />
        <IconButton
          icon={<Scan size={16} />}
          tooltip="重置视图"
          onClick={() => setTransform({ x: 0, y: 0, scale: 1 })}
        />
      </div>

      <div className="flex items-center gap-2 pr-4">
        <button
          onClick={handleSave}
          className="h-8 rounded px-2 flex items-center gap-1.5 text-[13px] text-white/85 hover:bg-white/10 transition-colors border border-transparent"
        >
          <Save size={16} />
          <span>保存</span>
        </button>

        <button
          onClick={openCompare}
          className="h-8 rounded px-2 flex items-center gap-1.5 text-[13px] text-white/85 hover:bg-white/10 transition-colors border border-transparent"
        >
          <Layers size={16} />
          <span>方案</span>
        </button>

        <DropdownMenu
          trigger={<Download size={16} />}
          triggerLabel="导出"
          items={[
            { label: '导出 PNG', onClick: () => handleExport('png') },
            { label: '导出 SVG', onClick: () => handleExport('svg') },
            { label: '导出 JSON', onClick: () => handleExport('json') },
          ]}
        />

        <DropdownMenu
          trigger={<Upload size={16} />}
          triggerLabel="导入"
          items={[
            { label: '导入 JSON', onClick: () => handleImport('json') },
            { label: '导入 DXF', onClick: () => handleImport('dxf') },
          ]}
        />
      </div>

      {clearConfirmOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-[100]">
          <div className="bg-white rounded-lg p-6 shadow-floating max-w-sm w-full mx-4">
            <h3 className="text-lg font-semibold text-slate-800 mb-2">清空画布</h3>
            <p className="text-sm text-slate-600 mb-4">确定要清空画布吗？此操作将删除所有实体，且不可撤销。</p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setClearConfirmOpen(false)}
                className="px-4 py-1.5 rounded border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleClear}
                className="px-4 py-1.5 rounded bg-accent text-white hover:bg-accent-hover text-sm transition-colors"
              >
                确定清空
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
