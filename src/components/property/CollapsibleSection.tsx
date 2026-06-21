import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CollapsibleSectionProps {
  title: string;
  defaultOpen?: boolean;
  count?: number;
  children: React.ReactNode;
  icon?: React.ReactNode;
}

export default function CollapsibleSection({
  title,
  defaultOpen = true,
  count,
  children,
  icon,
}: CollapsibleSectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-slate-200">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-3 py-2.5 bg-slate-50 border-b border-slate-200 cursor-pointer select-none hover:bg-slate-100 transition-colors"
      >
        {icon && <span className="text-slate-500">{icon}</span>}
        <span className="font-semibold text-sm text-slate-700 flex-1 text-left">{title}</span>
        {typeof count === 'number' && (
          <span className="rounded-full bg-slate-200 text-xs text-slate-600 px-1.5 py-0.5 min-w-[20px] text-center">
            {count}
          </span>
        )}
        <ChevronDown
          size={16}
          className={cn(
            'text-slate-500 transition-transform duration-200',
            !open && '-rotate-90'
          )}
        />
      </button>
      <div
        className={cn(
          'overflow-hidden transition-all duration-200',
          open ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0'
        )}
      >
        <div className="p-3">{children}</div>
      </div>
    </div>
  );
}
