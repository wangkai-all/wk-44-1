import { useState, useRef } from 'react';
import {
  Upload,
  X,
  Download,
  FileJson,
  FileImage,
  FileCode2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Eye,
  Info,
} from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { cn } from '@/lib/utils';
import { useUI, useEditor } from '@/store';
import type { ExportOptions } from '@/core/export/types';
import {
  exportToJSON,
  importFromJSON,
  importDXF,
  exportToSVG,
  exportToPNG,
} from '@/core/export';
import type { Scheme, Entity, Wall, Furniture, Opening, Dimension } from '@/core/types';
import { pushHistory } from '@/store/historyStore';

type ImportType = 'json' | 'dxf';
type ExportFormat = 'png' | 'svg' | 'json';

function Spinner({ className }: { className?: string }) {
  return <Loader2 size={16} className={cn('animate-spin', className)} />;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadText(text: string, filename: string, mime: string) {
  const blob = new Blob([text], { type: mime });
  downloadBlob(blob, filename);
}

function ImportWizard() {
  const wizard = useUI((s) => s.importWizard);
  const closeImport = useUI((s) => s.closeImport);
  const editor = useEditor();
  const type: ImportType = wizard.type ?? 'json';

  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [success, setSuccess] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  if (!wizard.open) return null;

  const reset = () => {
    setFile(null);
    setErrors([]);
    setWarnings([]);
    setSuccess(null);
    setIsDragging(false);
  };

  const handleClose = () => {
    reset();
    closeImport();
  };

  const readFile = (f: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error);
      reader.readAsText(f);
    });
  };

  const handleFile = async (f: File) => {
    setFile(f);
    setErrors([]);
    setWarnings([]);
    setSuccess(null);
  };

  const confirmImport = async () => {
    if (!file) return;
    setLoading(true);
    setErrors([]);
    setWarnings([]);
    setSuccess(null);
    try {
      const text = await readFile(file);

      if (type === 'json') {
        const result = importFromJSON(text);
        if ('errors' in result) {
          setErrors(result.errors);
          return;
        }
        const imported = result.scheme;
        const current = editor.scheme;
        const now = Date.now();
        const idMap = new Map<string, string>();

        const importedEntities: Entity[] = imported.entities.map((e) => {
          const newId = uuidv4();
          idMap.set(e.id, newId);
          return {
            ...e,
            id: newId,
            layerId: current.layers[0].id,
            createdAt: now,
            updatedAt: now,
          } as Entity;
        });

        for (const e of importedEntities) {
          if (e.type === 'door' || e.type === 'window') {
            const op = e as Opening;
            const mapped = idMap.get(op.wallId);
            if (mapped) (e as Opening).wallId = mapped;
          }
        }

        const wallCount = importedEntities.filter((e) => e.type === 'wall').length;
        const furnitureCount = importedEntities.filter((e) => e.type === 'furniture').length;

        const newScheme: Scheme = {
          ...current,
          entities: [...current.entities, ...importedEntities],
          updatedAt: now,
        };

        useEditor.setState({ scheme: newScheme, schemeDirty: true, selectedIds: [] });
        pushHistory(newScheme);
        setSuccess(`成功导入 ${wallCount} 墙体 ${furnitureCount} 家具`);
      } else {
        const result = importDXF(text);
        if (result.errors.length > 0) {
          setErrors(result.errors);
          return;
        }
        if (result.warnings.length > 0) {
          setWarnings(result.warnings);
        }

        const now = Date.now();
        const layerId = editor.scheme.layers[0].id;
        const newEntities: Entity[] = [];

        for (const w of result.walls) {
          newEntities.push({
            id: uuidv4(),
            type: 'wall',
            layerId,
            visible: true,
            locked: false,
            createdAt: now,
            updatedAt: now,
            start: w.start,
            end: w.end,
            thickness: w.thickness,
            isBearing: false,
            joinIds: [],
          } as Wall);
        }

        for (const f of result.furniture) {
          newEntities.push({
            id: uuidv4(),
            type: 'furniture',
            layerId,
            visible: true,
            locked: false,
            createdAt: now,
            updatedAt: now,
            furnitureType: f.type,
            pos: f.pos,
            size: f.size,
            rotation: f.rotation,
            color: f.color,
            name: f.name,
          } as Furniture);
        }

        const wallCount = result.walls.length;
        const furnitureCount = result.furniture.length;

        const newScheme: Scheme = {
          ...editor.scheme,
          entities: [...editor.scheme.entities, ...newEntities],
          updatedAt: now,
        };
        useEditor.setState({ scheme: newScheme, schemeDirty: true, selectedIds: [] });
        pushHistory(newScheme);
        setSuccess(`成功导入 ${wallCount} 墙体 ${furnitureCount} 家具`);
      }
    } catch (e) {
      setErrors([`读取文件失败: ${(e as Error).message}`]);
    } finally {
      setLoading(false);
    }
  };

  const title = type === 'json' ? '导入 JSON' : '导入 DXF';
  const accept = type === 'json' ? '.json,application/json' : '.dxf';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div
        className="bg-white rounded-xl shadow-floating w-[480px] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-stroke">
          <div className="flex items-center gap-2">
            {type === 'json' ? (
              <FileJson size={18} className="text-brand" />
            ) : (
              <FileCode2 size={18} className="text-brand" />
            )}
            <h2 className="font-bold text-sm">{title}</h2>
          </div>
          <button
            onClick={handleClose}
            className="p-1 hover:bg-slate-100 rounded text-slate-500"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mx-5 my-4">
          <div
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const f = e.dataTransfer.files?.[0];
              if (f) handleFile(f);
            }}
            className={cn(
              'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors',
              isDragging
                ? 'border-accent bg-accent/5'
                : 'border-slate-300 hover:border-accent'
            )}
          >
            <Upload size={36} className="mx-auto text-slate-400 mb-3" />
            <div className="text-sm text-slate-700 font-medium mb-1">
              {file ? file.name : '拖拽文件到此处或点击选择'}
            </div>
            <div className="text-xs text-slate-400">
              {type === 'json' ? '支持 .json 格式' : '支持 .dxf 格式'}
            </div>
            <input
              ref={inputRef}
              type="file"
              accept={accept}
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
                e.target.value = '';
              }}
            />
          </div>
        </div>

        <div className="mx-5 mb-4 space-y-2 text-xs text-slate-500">
          {type === 'json' ? (
            <div className="flex gap-2 p-3 rounded-lg bg-slate-50">
              <Info size={14} className="shrink-0 text-brand mt-0.5" />
              <div>
                <div className="font-medium text-slate-700 mb-0.5">JSON 恢复完整方案</div>
                <div>包含墙体、家具、尺寸、房间、门窗全部内容，可完整还原之前的设计状态</div>
              </div>
            </div>
          ) : (
            <div className="flex gap-2 p-3 rounded-lg bg-slate-50">
              <Info size={14} className="shrink-0 text-brand mt-0.5" />
              <div>
                <div className="font-medium text-slate-700 mb-0.5">DXF 子集导入</div>
                <div>仅识别并导入以下图元：LINE、LWPOLYLINE、CIRCLE、ARC；其余图元会被忽略</div>
              </div>
            </div>
          )}
        </div>

        {errors.length > 0 && (
          <div className="mx-5 mb-4 p-3 rounded-lg border border-red-200 bg-red-50">
            <div className="flex items-start gap-2">
              <AlertCircle size={14} className="text-red-500 shrink-0 mt-0.5" />
              <div className="flex-1">
                <div className="text-xs font-medium text-red-700 mb-1">导入失败</div>
                <ul className="text-[11px] text-red-600 space-y-0.5 list-disc pl-4">
                  {errors.slice(0, 8).map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                  {errors.length > 8 && (
                    <li>...还有 {errors.length - 8} 条错误</li>
                  )}
                </ul>
              </div>
            </div>
          </div>
        )}

        {warnings.length > 0 && (
          <div className="mx-5 mb-4 p-3 rounded-lg border border-amber-200 bg-amber-50">
            <div className="flex items-start gap-2">
              <AlertCircle size={14} className="text-amber-500 shrink-0 mt-0.5" />
              <div className="flex-1">
                <div className="text-xs font-medium text-amber-700 mb-1">警告</div>
                <ul className="text-[11px] text-amber-600 space-y-0.5 list-disc pl-4">
                  {warnings.slice(0, 5).map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                  {warnings.length > 5 && (
                    <li>...还有 {warnings.length - 5} 条警告</li>
                  )}
                </ul>
              </div>
            </div>
          </div>
        )}

        {success && (
          <div className="mx-5 mb-4 p-3 rounded-lg border border-green-200 bg-green-50">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={14} className="text-green-500" />
              <div className="text-xs font-medium text-green-700">{success}</div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-stroke bg-slate-50">
          <button
            onClick={handleClose}
            className="hover:bg-slate-200 rounded-lg px-3 py-1.5 text-sm text-slate-600 transition-colors"
          >
            {success ? '关闭' : '取消'}
          </button>
          <button
            onClick={confirmImport}
            disabled={!file || loading || !!success}
            className={cn(
              'rounded-lg px-3 py-1.5 bg-brand hover:bg-brand-light text-white text-sm flex items-center gap-1.5 transition-colors',
              'disabled:opacity-50 disabled:cursor-not-allowed'
            )}
          >
            {loading && <Spinner />}
            {success ? <CheckCircle2 size={14} /> : <Upload size={14} />}
            {loading ? '导入中...' : success ? '已完成' : '确认导入'}
          </button>
        </div>
      </div>
    </div>
  );
}

function ExportMenu() {
  const open = useUI((s) => s.exportMenuOpen);
  const closeExport = useUI((s) => s.closeExport);
  const scheme = useEditor((s) => s.scheme);

  const [format, setFormat] = useState<ExportFormat>('png');
  const [includeFurniture, setIncludeFurniture] = useState(true);
  const [includeAnnotations, setIncludeAnnotations] = useState(true);
  const [includeGrid, setIncludeGrid] = useState(false);
  const [transparentBg, setTransparentBg] = useState(false);
  const [scale, setScale] = useState<1 | 2 | 4>(2);
  const [loading, setLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  if (!open) return null;

  const opts: Partial<ExportOptions> = {
    includeFurniture,
    includeAnnotations,
    includeGrid,
    transparentBg,
    scale,
  };

  const genPreview = async () => {
    try {
      const { url } = await exportToPNG(scheme, { ...opts, scale: 1 });
      setPreviewUrl(url);
    } catch {
      setPreviewUrl(null);
    }
  };

  const handleDownload = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const safeName = scheme.name || '未命名方案';
      if (format === 'json') {
        const text = exportToJSON(scheme);
        downloadText(text, `${safeName}.json`, 'application/json');
      } else if (format === 'svg') {
        const svg = exportToSVG(scheme, opts);
        downloadText(svg, `${safeName}.svg`, 'image/svg+xml');
      } else {
        const { blob } = await exportToPNG(scheme, opts);
        downloadBlob(blob, `${safeName}.png`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm"
      onClick={closeExport}
    >
      <div
        className="bg-white rounded-xl shadow-floating w-[640px] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-stroke">
          <div className="flex items-center gap-2">
            <Download size={18} className="text-brand" />
            <h2 className="font-bold text-sm">导出方案</h2>
          </div>
          <button
            onClick={closeExport}
            className="p-1 hover:bg-slate-100 rounded text-slate-500"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex">
          <div className="flex-1 p-5 space-y-4">
            <div>
              <div className="text-xs font-medium text-slate-500 mb-2">格式</div>
              <div className="flex border border-stroke rounded-lg overflow-hidden">
                {([
                  ['png', 'PNG', FileImage],
                  ['svg', 'SVG', FileCode2],
                  ['json', 'JSON', FileJson],
                ] as const).map(([key, label, Icon]) => (
                  <button
                    key={key}
                    onClick={() => setFormat(key)}
                    className={cn(
                      'flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs transition-colors',
                      format === key
                        ? 'bg-brand text-white'
                        : 'bg-white text-slate-600 hover:bg-slate-50'
                    )}
                  >
                    <Icon size={14} />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-500 mb-2">通用选项</div>
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm cursor-pointer hover:bg-slate-50 p-2 -mx-2 rounded">
                  <input
                    type="checkbox"
                    checked={includeFurniture}
                    onChange={(e) => setIncludeFurniture(e.target.checked)}
                    className="accent-brand w-4 h-4"
                  />
                  <span className="text-slate-700">包含家具</span>
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer hover:bg-slate-50 p-2 -mx-2 rounded">
                  <input
                    type="checkbox"
                    checked={includeAnnotations}
                    onChange={(e) => setIncludeAnnotations(e.target.checked)}
                    className="accent-brand w-4 h-4"
                  />
                  <span className="text-slate-700">包含尺寸标注</span>
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer hover:bg-slate-50 p-2 -mx-2 rounded">
                  <input
                    type="checkbox"
                    checked={includeGrid}
                    onChange={(e) => setIncludeGrid(e.target.checked)}
                    className="accent-brand w-4 h-4"
                  />
                  <span className="text-slate-700">包含网格</span>
                </label>
                <label
                  className={cn(
                    'flex items-center gap-2 text-sm cursor-pointer p-2 -mx-2 rounded transition-colors',
                    format !== 'png'
                      ? 'opacity-40 cursor-not-allowed'
                      : 'hover:bg-slate-50'
                  )}
                >
                  <input
                    type="checkbox"
                    checked={transparentBg}
                    onChange={(e) => setTransparentBg(e.target.checked)}
                    disabled={format !== 'png'}
                    className="accent-brand w-4 h-4"
                  />
                  <span className="text-slate-700">
                    透明背景
                    <span className="text-slate-400 ml-1">（仅 PNG）</span>
                  </span>
                </label>
              </div>
            </div>

            {format === 'png' && (
              <div>
                <div className="text-xs font-medium text-slate-500 mb-2">分辨率</div>
                <div className="flex border border-stroke rounded-lg overflow-hidden">
                  {([1, 2, 4] as const).map((s) => (
                    <button
                      key={s}
                      onClick={() => setScale(s)}
                      className={cn(
                        'flex-1 px-3 py-2 text-xs transition-colors',
                        scale === s
                          ? 'bg-brand text-white'
                          : 'bg-white text-slate-600 hover:bg-slate-50'
                      )}
                    >
                      {s}×
                    </button>
                  ))}
                </div>
              </div>
            )}

            {format === 'json' && (
              <div className="flex gap-2 p-3 rounded-lg bg-slate-50">
                <Info size={14} className="shrink-0 text-brand mt-0.5" />
                <div className="text-xs text-slate-500">
                  <div className="font-medium text-slate-700 mb-0.5">关于 JSON 格式</div>
                  <div>JSON 文件包含完整的方案数据，可在后续通过「导入 JSON」完整恢复该方案。</div>
                </div>
              </div>
            )}
          </div>

          <div className="w-56 p-5 border-l border-stroke bg-slate-50 flex flex-col">
            <div className="text-xs font-medium text-slate-500 mb-2 flex items-center gap-1">
              <Eye size={12} /> 预览
            </div>
            <div className="flex-1 rounded-lg border border-stroke bg-white overflow-hidden aspect-square mb-3 flex items-center justify-center">
              {format === 'json' ? (
                <div className="text-center text-xs text-slate-400 p-4">
                  <FileJson size={28} className="mx-auto mb-2 text-slate-300" />
                  JSON 为数据文件，无预览
                </div>
              ) : previewUrl ? (
                <img src={previewUrl} alt="预览" className="w-full h-full object-contain" />
              ) : (
                <button
                  onClick={genPreview}
                  className="text-xs text-brand hover:underline flex items-center gap-1"
                >
                  <Eye size={12} /> 生成预览
                </button>
              )}
            </div>

            <div className="text-[10px] text-slate-400 space-y-0.5 mb-3">
              <div>文件名: {scheme.name || '未命名方案'}.{format}</div>
              {format === 'png' && <div>分辨率倍率: {scale}×</div>}
            </div>

            <button
              onClick={handleDownload}
              disabled={loading}
              className={cn(
                'w-full rounded-lg px-3 py-2 bg-brand hover:bg-brand-light text-white text-sm flex items-center justify-center gap-1.5 transition-colors',
                'disabled:opacity-50 disabled:cursor-not-allowed'
              )}
            >
              {loading ? <Spinner /> : <Download size={14} />}
              {loading ? '导出中...' : '下载'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ImportExportMenu() {
  return (
    <>
      <ImportWizard />
      <ExportMenu />
    </>
  );
}
