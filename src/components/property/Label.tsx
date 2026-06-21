interface LabelProps {
  children: React.ReactNode;
  className?: string;
}

export default function Label({ children, className }: LabelProps) {
  return (
    <label className={`block text-xs text-slate-500 mb-1 ${className ?? ''}`}>
      {children}
    </label>
  );
}
