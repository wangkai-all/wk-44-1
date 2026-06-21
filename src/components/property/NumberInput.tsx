import { cn } from '@/lib/utils';

interface NumberInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  unit?: string;
  wrapperClassName?: string;
}

export default function NumberInput({
  unit,
  wrapperClassName,
  className,
  ...props
}: NumberInputProps) {
  return (
    <div className={cn('relative', wrapperClassName)}>
      <input
        type="number"
        className={cn(
          'w-full h-8 px-2.5 pr-10 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent text-slate-800',
          className
        )}
        {...props}
      />
      {unit && (
        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-400 pointer-events-none">
          {unit}
        </span>
      )}
    </div>
  );
}
