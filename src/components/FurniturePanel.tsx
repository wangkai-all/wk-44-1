import { useState, useRef } from 'react';
import { ChevronLeft, ChevronRight, Search, Sofa, Bed, ChefHat, Bath, Boxes } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUI } from '@/store';
import { furnitureLibrary } from '@/core/furniture/FurnitureLibrary';
import type { FurnitureRegistration, FurnitureCategory } from '@/core/furniture/contracts';

const categoryLabels: Record<FurnitureCategory, string> = {
  bedroom: '卧室',
  living: '客厅',
  kitchen: '厨房',
  bathroom: '卫浴',
  custom: '自定义',
};

const categoryIcons: Record<FurnitureCategory, typeof Sofa> = {
  bedroom: Bed,
  living: Sofa,
  kitchen: ChefHat,
  bathroom: Bath,
  custom: Boxes,
};

export const draggingFurnitureRef: { current: string | null } = { current: null };

const transparentImg = (() => {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  return canvas.toDataURL();
})();

function FurnitureItem({ def }: { def: FurnitureRegistration }) {
  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('application/fp-furniture', def.type);
    const img = new Image();
    img.src = transparentImg;
    e.dataTransfer.setDragImage(img, 0, 0);
    e.dataTransfer.effectAllowed = 'copy';
    draggingFurnitureRef.current = def.type;
  };

  const handleDragEnd = () => {
    draggingFurnitureRef.current = null;
  };

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      className={cn(
        'group relative rounded border border-slate-200 hover:border-accent hover:shadow-panel bg-white p-2 cursor-grab active:cursor-grabbing transition-all overflow-hidden'
      )}
    >
      <div className="absolute left-0 top-0 bottom-0 w-0 group-hover:w-[3px] bg-accent transition-all" />
      <div
        className="aspect-square flex items-center justify-center"
        dangerouslySetInnerHTML={{ __html: def.iconSvg }}
      />
      <div className="text-center text-[11px] mt-1.5 text-slate-700 truncate">
        {def.displayName}
      </div>
      <div className="text-center text-[10px] text-slate-400 font-mono">
        {def.defaultSize.w}×{def.defaultSize.h}
      </div>
    </div>
  );
}

function CategorySection({
  category,
  items,
}: {
  category: string;
  items: FurnitureRegistration[];
}) {
  const [open, setOpen] = useState(true);
  const label = categoryLabels[category as FurnitureCategory] ?? category;

  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between tracking-wider font-bold text-[10px] text-slate-500 px-3 py-2.5 bg-slate-50/60 hover:bg-slate-100/60 transition-colors"
      >
        <span className="uppercase">{label}</span>
        <span className="flex items-center gap-1">
          <span className="text-slate-400 font-normal">×{items.length}</span>
          <ChevronRight
            size={12}
            className={cn('transition-transform', open && 'rotate-90')}
          />
        </span>
      </button>
      {open && (
        <div className="grid grid-cols-2 gap-2 p-2">
          {items.map((item) => (
            <FurnitureItem key={item.type} def={item} />
          ))}
        </div>
      )}
    </div>
  );
}

function CollapsedPanel() {
  const toggleLeftPanel = useUI((s) => s.toggleLeftPanel);
  const categories: FurnitureCategory[] = ['bedroom', 'living', 'kitchen', 'bathroom', 'custom'];

  return (
    <div className="w-12 h-full bg-white border-r border-stroke flex flex-col items-center">
      <div className="h-12 flex items-center justify-center border-b border-stroke w-full">
        <button
          onClick={toggleLeftPanel}
          className="p-1.5 hover:bg-slate-100 rounded"
          title="展开面板"
        >
          <ChevronRight size={16} className="text-slate-600" />
        </button>
      </div>
      <div className="flex-1 py-2 flex flex-col gap-1">
        {categories.map((cat) => {
          const Icon = categoryIcons[cat];
          const items = furnitureLibrary.listByCategory()[cat] ?? [];
          if (items.length === 0) return null;
          return (
            <button
              key={cat}
              onClick={toggleLeftPanel}
              title={categoryLabels[cat]}
              className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-600 hover:text-accent transition-colors relative group"
            >
              <Icon size={18} />
              <span className="absolute left-full ml-2 px-2 py-1 bg-slate-800 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                {categoryLabels[cat]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function FurniturePanel() {
  const collapsed = useUI((s) => s.leftPanelCollapsed);
  const toggleLeftPanel = useUI((s) => s.toggleLeftPanel);
  const [keyword, setKeyword] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  if (collapsed) {
    return <CollapsedPanel />;
  }

  const byCategory = furnitureLibrary.listByCategory();
  const filtered = keyword.trim()
    ? furnitureLibrary.search(keyword.trim())
    : null;

  return (
    <div className="w-[240px] h-full bg-white border-r border-stroke flex flex-col shrink-0">
      <div className="flex items-center justify-between h-12 px-3 border-b border-stroke shrink-0">
        <div className="flex items-center gap-2">
          <Sofa className="text-brand" size={18} />
          <span className="font-semibold text-[13px] text-slate-700">家具库</span>
        </div>
        <button
          onClick={toggleLeftPanel}
          className="p-1 hover:bg-slate-100 rounded"
          title="折叠面板"
        >
          <ChevronLeft size={16} />
        </button>
      </div>

      <div className="p-2 border-b border-stroke shrink-0">
        <div className="flex items-center gap-1.5 bg-slate-50 rounded px-2 py-1.5 border border-slate-200 focus-within:border-accent transition-colors">
          <Search size={14} className="text-slate-400 shrink-0" />
          <input
            ref={searchRef}
            placeholder="搜索家具..."
            className="bg-transparent outline-none w-full text-xs placeholder:text-slate-400"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {filtered ? (
          <div className="grid grid-cols-2 gap-2 p-2">
            {filtered.length === 0 ? (
              <div className="col-span-2 text-center text-xs text-slate-400 py-8">
                未找到匹配的家具
              </div>
            ) : (
              filtered.map((item) => (
                <FurnitureItem key={item.type} def={item} />
              ))
            )}
          </div>
        ) : (
          Object.entries(byCategory).map(([cat, items]) => (
            <CategorySection key={cat} category={cat} items={items} />
          ))
        )}
      </div>
    </div>
  );
}
