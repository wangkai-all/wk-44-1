import { useState, useRef, useEffect } from 'react';
import {
  Layers,
  Plus,
  X,
  Image as ImageIcon,
  Pencil,
  Copy,
  Trash2,
  Loader2,
  MoreVertical,
  Upload,
  FolderOpen,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUI, useSchemes } from '@/store';

type ViewMode = 'list' | 2 | 3 | 4;

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const sec = Math.floor(diff / 1000);
  const min = Math.floor(sec / 60);
  const hr = Math.floor(min / 60);
  const day = Math.floor(hr / 24);
  const week = Math.floor(day / 7);
  const month = Math.floor(day / 30);
  const year = Math.floor(day / 365);

  if (sec < 60) return '刚刚';
  if (min < 60) return `${min}分钟前`;
  if (hr < 24) return `${hr}小时前`;
  if (day < 7) return `${day}天前`;
  if (week < 5) return `${week}周前`;
  if (month < 12) return `${month}个月前`;
  return `${year}年前`;
}

function Spinner({ className }: { className?: string }) {
  return <Loader2 size={16} className={cn('animate-spin', className)} />;
}

function Thumbnail({ src }: { src?: string }) {
  if (src) {
    return (
      <img
        src={src}
        alt=""
        className="w-full h-full object-cover"
        onError={(e) => {
          (e.target as HTMLImageElement).style.display = 'none';
        }}
      />
    );
  }
  return (
    <div className="w-full h-full flex items-center justify-center bg-[linear-gradient(45deg,#f8fafc_25%,transparent_25%),linear-gradient(-45deg,#f8fafc_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#f8fafc_75%),linear-gradient(-45deg,transparent_75%,#f8fafc_75%)] bg-[length:8px_8px] bg-[position:0_0,0_4px,4px_-4px,-4px_0px]">
      <ImageIcon size={24} className="text-slate-300" />
    </div>
  );
}

function EditableName({
  value,
  onSave,
  className,
}: {
  value: string;
  onSave: (v: string) => void;
  className?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const commit = () => {
    const v = draft.trim() || value;
    setDraft(v);
    onSave(v);
    setEditing(false);
  };

  if (editing) {
    return (
      <input
        ref={inputRef}
        className={cn(
          'bg-white border border-accent rounded px-2 py-0.5 text-sm outline-none w-full',
          className
        )}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit();
          if (e.key === 'Escape') {
            setDraft(value);
            setEditing(false);
          }
        }}
      />
    );
  }

  return (
    <span
      className={cn('cursor-pointer select-none', className)}
      onDoubleClick={() => setEditing(true)}
      title="双击重命名"
    >
      {value}
    </span>
  );
}

export function CompareModal() {
  const open = useUI((s) => s.compareModalOpen);
  const closeCompare = useUI((s) => s.closeCompare);
  const schemesState = useSchemes();
  const { schemes, activeId, loading, create, rename, duplicate, remove, loadAndActivate } =
    schemesState;

  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string>('');
  const [creating, setCreating] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      schemesState.init();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (openMenuId && !(e.target as HTMLElement).closest('[data-menu]')) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open, openMenuId]);

  if (!open) return null;

  const runAction = async (id: string, action: string, fn: () => Promise<unknown>) => {
    setBusyId(id);
    setBusyAction(action);
    try {
      await fn();
    } finally {
      setBusyId(null);
      setBusyAction('');
    }
  };

  const handleCreate = async () => {
    if (creating) return;
    setCreating(true);
    try {
      const idx = schemes.length + 1;
      await create(`新方案 ${idx}`);
    } finally {
      setCreating(false);
    }
  };

  const handleLoad = async (id: string) => {
    await runAction(id, '加载', async () => {
      await loadAndActivate(id);
      closeCompare();
    });
  };

  const handleRename = async (id: string, name: string) => {
    await runAction(id, '重命名', async () => {
      await rename(id, name);
    });
  };

  const handleDuplicate = async (id: string, oldName: string) => {
    setOpenMenuId(null);
    await runAction(id, '复制', async () => {
      await duplicate(id, `${oldName} 副本`);
    });
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`确定要删除方案「${name}」吗？此操作不可恢复。`)) return;
    setOpenMenuId(null);
    await runAction(id, '删除', async () => {
      await remove(id);
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/50 backdrop-blur-sm"
      onClick={closeCompare}
    >
      <div
        className="bg-white rounded-2xl shadow-floating w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-stroke shrink-0">
          <div className="flex items-center gap-2">
            <Layers size={20} className="text-brand" />
            <h2 className="font-bold text-base">方案对比与管理</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              className={cn(
                'rounded-lg px-3 py-1.5 bg-brand hover:bg-brand-light text-white text-sm flex items-center gap-1.5 disabled:opacity-60'
              )}
              onClick={handleCreate}
              disabled={creating}
            >
              {creating ? <Spinner /> : <Plus size={14} />}
              新建方案
            </button>
            <button
              onClick={closeCompare}
              className="p-1 hover:bg-slate-100 rounded text-slate-500"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3 px-5 py-2.5 bg-slate-50 border-b border-stroke shrink-0">
          <span className="text-xs text-slate-500">视图:</span>
          <div className="flex border border-stroke rounded overflow-hidden">
            {(['list', 2, 3, 4] as const).map((mode) => (
              <button
                key={String(mode)}
                onClick={() => setViewMode(mode)}
                className={cn(
                  'px-3 py-1 text-xs transition-colors',
                  viewMode === mode
                    ? 'bg-brand text-white'
                    : 'bg-white text-slate-600 hover:bg-slate-100'
                )}
              >
                {mode === 'list' ? '列表' : `${mode}宫格`}
              </button>
            ))}
          </div>
          <span className="text-xs text-slate-400 ml-auto">
            {loading ? '加载中...' : `${schemes.length} 个方案`}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center h-48 text-slate-400 text-sm">
              <Spinner className="mr-2" /> 加载方案列表...
            </div>
          ) : schemes.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-slate-400 text-sm gap-3">
              <FolderOpen size={40} className="text-slate-300" />
              <div>暂无方案，点击「新建方案」开始创作</div>
            </div>
          ) : viewMode === 'list' ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-xs">
                  <th className="text-left font-medium px-3 py-2 rounded-l">缩略图</th>
                  <th className="text-left font-medium px-3 py-2">名称</th>
                  <th className="text-left font-medium px-3 py-2">更新时间</th>
                  <th className="text-right font-medium px-3 py-2 rounded-r">操作</th>
                </tr>
              </thead>
              <tbody>
                {schemes.map((s) => (
                  <tr
                    key={s.id}
                    className={cn(
                      'border-b border-stroke last:border-0 align-middle transition-colors',
                      s.id === activeId && 'bg-accent/10'
                    )}
                  >
                    <td className="px-3 py-2">
                      <div className="w-24 h-16 bg-slate-100 rounded border overflow-hidden shrink-0">
                        <Thumbnail src={s.thumbnail} />
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <EditableName
                          value={s.name}
                          onSave={(v) => handleRename(s.id, v)}
                          className={cn('font-medium', s.id === activeId && 'text-brand')}
                        />
                        {s.id === activeId && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-accent/20 text-accent font-semibold">
                            当前
                          </span>
                        )}
                        {busyId === s.id && (
                          <span className="text-xs text-slate-400 flex items-center gap-1">
                            <Spinner /> {busyAction}中...
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-slate-500 text-xs">
                      {timeAgo(s.updatedAt)}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center justify-end gap-1" data-menu>
                        <button
                          onClick={() => handleLoad(s.id)}
                          disabled={busyId === s.id || s.id === activeId}
                          className={cn(
                            'hover:bg-slate-100 rounded px-2 py-1 text-xs',
                            s.id === activeId && 'opacity-40 cursor-not-allowed'
                          )}
                          title="加载到编辑器"
                        >
                          打开
                        </button>
                        <button
                          className="p-1.5 hover:bg-slate-100 rounded text-slate-500"
                          onClick={() => handleRename(s.id, s.name)}
                          title="重命名"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          className="p-1.5 hover:bg-slate-100 rounded text-slate-500"
                          onClick={() => handleDuplicate(s.id, s.name)}
                          title="复制"
                          disabled={busyId === s.id}
                        >
                          <Copy size={14} />
                        </button>
                        <button
                          className="p-1.5 hover:bg-red-50 hover:text-red-500 rounded text-slate-500"
                          onClick={() => handleDelete(s.id, s.name)}
                          title="删除"
                          disabled={busyId === s.id}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div
              className={cn(
                'grid gap-4',
                viewMode === 2 && 'grid-cols-2',
                viewMode === 3 && 'grid-cols-3',
                viewMode === 4 && 'grid-cols-4'
              )}
            >
              {schemes.map((s) => (
                <div
                  key={s.id}
                  className={cn(
                    'relative rounded-xl border-2 overflow-hidden bg-white aspect-[4/3] transition-all',
                    s.id === activeId ? 'border-accent' : 'border-stroke hover:border-accent'
                  )}
                >
                  <div className="absolute top-2 right-2 z-10" data-menu>
                    <div className="relative">
                      <button
                        onClick={() =>
                          setOpenMenuId(openMenuId === s.id ? null : s.id)
                        }
                        className="w-7 h-7 flex items-center justify-center rounded-md bg-white/90 hover:bg-white shadow text-slate-600"
                      >
                        <MoreVertical size={14} />
                      </button>
                      {openMenuId === s.id && (
                        <div className="absolute right-0 top-8 bg-white rounded-lg shadow-floating border border-stroke py-1 w-28 overflow-hidden">
                          <button
                            onClick={() => handleDuplicate(s.id, s.name)}
                            disabled={busyId === s.id}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
                          >
                            <Copy size={12} /> 复制
                          </button>
                          <button
                            onClick={() => handleDelete(s.id, s.name)}
                            disabled={busyId === s.id}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
                          >
                            <Trash2 size={12} /> 删除
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {s.id === activeId && (
                    <div className="absolute top-2 left-2 z-10">
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent text-white font-semibold">
                        当前
                      </span>
                    </div>
                  )}

                  <div className="h-[70%] bg-[linear-gradient(45deg,#f8fafc_25%,transparent_25%),linear-gradient(-45deg,#f8fafc_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#f8fafc_75%),linear-gradient(-45deg,transparent_75%,#f8fafc_75%)] bg-[length:12px_12px] bg-[position:0_0,0_6px,6px_-6px,-6px_0px]">
                    {s.thumbnail && (
                      <img
                        src={s.thumbnail}
                        alt={s.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    )}
                  </div>
                  <div className="h-[30%] px-3 flex items-center justify-between border-t border-stroke bg-white">
                    <div className="flex-1 min-w-0">
                      <EditableName
                        value={s.name}
                        onSave={(v) => handleRename(s.id, v)}
                        className="text-xs font-medium text-slate-700 block truncate"
                      />
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {timeAgo(s.updatedAt)}
                      </div>
                    </div>
                    <button
                      onClick={() => handleLoad(s.id)}
                      disabled={busyId === s.id || s.id === activeId}
                      className={cn(
                        'ml-2 shrink-0 rounded-lg px-2.5 py-1 bg-brand hover:bg-brand-light text-white text-[11px] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1',
                        s.id === activeId && 'bg-slate-300 hover:bg-slate-300'
                      )}
                    >
                      {busyId === s.id ? <Spinner /> : <Upload size={10} />}
                      {s.id === activeId ? '已加载' : '加载'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
