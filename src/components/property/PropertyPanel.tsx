import { useState } from 'react';
import {
  MousePointerClick,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Plus,
  Square,
  Settings,
  BarChart3,
  Layers,
  Move3D,
} from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import CollapsibleSection from './CollapsibleSection';
import Label from './Label';
import NumberInput from './NumberInput';
import { useEditor } from '@/store/editorStore';
import { distance } from '@/core/geometry/point';
import { cn } from '@/lib/utils';
import type { Scheme, Wall, Opening, Furniture, Room as RoomEntity, Dimension, Layer } from '@/core/types';
import { furnitureLibrary } from '@/core/furniture/FurnitureLibrary';

interface EmptyStateProps {
  text: string;
  icon: React.ReactNode;
}

function EmptyState({ text, icon }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-8 text-slate-400">
      <div className="mb-2">{icon}</div>
      <p className="text-sm">{text}</p>
    </div>
  );
}

interface ChipProps {
  active?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}

function Chip({ active, onClick, children }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'h-7 px-2 rounded text-xs border transition-colors',
        active
          ? 'bg-accent text-white border-accent'
          : 'bg-white text-slate-600 border-slate-300 hover:border-slate-400'
      )}
    >
      {children}
    </button>
  );
}

type AnchorPos = 'tl' | 'tc' | 'tr' | 'cl' | 'cc' | 'cr' | 'bl' | 'bc' | 'br';

interface AnchorGridProps {
  value: AnchorPos;
  onChange: (v: AnchorPos) => void;
}

function AnchorGrid({ value, onChange }: AnchorGridProps) {
  const positions: AnchorPos[] = ['tl', 'tc', 'tr', 'cl', 'cc', 'cr', 'bl', 'bc', 'br'];
  return (
    <div className="grid grid-cols-3 gap-1 w-fit">
      {positions.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onChange(p)}
          className={cn(
            'w-7 h-7 rounded border flex items-center justify-center transition-colors',
            value === p
              ? 'bg-accent text-white border-accent'
              : 'bg-white text-slate-400 border-slate-300 hover:border-slate-400'
          )}
        >
          <Square size={10} className="fill-current" />
        </button>
      ))}
    </div>
  );
}

export default function PropertyPanel() {
  const { scheme, selectedIds, setSelected, updateEntity, setSetting } = useEditor();
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const [editingLayerName, setEditingLayerName] = useState('');

  const selectedEntities = scheme.entities.filter((e) => selectedIds.includes(e.id));
  const rooms = scheme.entities.filter((e) => e.type === 'room') as RoomEntity[];
  const totalArea = rooms.reduce((sum, r) => sum + r.area, 0);

  const layers = scheme.layers;

  const updateLayer = (layerId: string, patch: Partial<Layer>) => {
    const newLayers = layers.map((l) =>
      l.id === layerId ? { ...l, ...patch } : l
    );
    useEditor.setState((s) => ({
      scheme: { ...s.scheme, layers: newLayers, updatedAt: Date.now() },
    }));
  };

  const addLayer = () => {
    const newLayer: Layer = {
      id: uuidv4(),
      name: `图层 ${layers.length + 1}`,
      color: '#666666',
      visible: true,
      locked: false,
      order: layers.length,
    };
    useEditor.setState((s) => ({
      scheme: {
        ...s.scheme,
        layers: [...s.scheme.layers, newLayer],
        updatedAt: Date.now(),
      },
    }));
  };

  const startEditLayerName = (layer: Layer) => {
    setEditingLayerId(layer.id);
    setEditingLayerName(layer.name);
  };

  const commitLayerName = () => {
    if (editingLayerId && editingLayerName.trim()) {
      updateLayer(editingLayerId, { name: editingLayerName.trim() });
    }
    setEditingLayerId(null);
  };

  const renderSelectedSection = () => {
    if (selectedIds.length === 0) {
      return <EmptyState text="未选中任何对象" icon={<MousePointerClick size={32} />} />;
    }

    if (selectedIds.length > 1) {
      return (
        <div className="py-4 text-center">
          <p className="text-sm text-slate-500">已选中 {selectedIds.length} 个对象</p>
          <button
            onClick={() => setSelected([])}
            className="mt-2 text-xs text-accent hover:underline"
          >
            取消选择
          </button>
        </div>
      );
    }

    const entity = selectedEntities[0];

    switch (entity.type) {
      case 'wall':
        return <WallEditor wall={entity as Wall} updateEntity={updateEntity} layers={layers} />;
      case 'door':
      case 'window':
        return <OpeningEditor opening={entity as Opening} updateEntity={updateEntity} layers={layers} scheme={scheme} />;
      case 'furniture':
        return <FurnitureEditor furniture={entity as Furniture} updateEntity={updateEntity} layers={layers} />;
      case 'room':
        return <RoomEditor room={entity as RoomEntity} updateEntity={updateEntity} layers={layers} />;
      case 'dimension':
        return <DimensionEditor dimension={entity as Dimension} updateEntity={updateEntity} layers={layers} />;
      default:
        return <EmptyState text="未知对象类型" icon={<MousePointerClick size={32} />} />;
    }
  };

  return (
    <aside className="w-[280px] bg-white border-l border-stroke flex flex-col shrink-0 overflow-hidden">
      <div className="flex-1 overflow-y-auto">
        <CollapsibleSection
          title="选中对象"
          icon={<Move3D size={14} />}
          count={selectedIds.length > 0 ? selectedIds.length : undefined}
          defaultOpen
        >
          {renderSelectedSection()}
        </CollapsibleSection>

        <CollapsibleSection title="全局设置" icon={<Settings size={14} />} defaultOpen>
          <div className="space-y-3">
            <div>
              <Label>默认墙厚</Label>
              <div className="flex items-center gap-2">
                <NumberInput
                  unit="cm"
                  min={6}
                  max={100}
                  step={1}
                  value={scheme.settings.wallThickness}
                  onChange={(e) => setSetting('wallThickness', Number(e.target.value))}
                />
              </div>
              <div className="flex gap-1 mt-1.5">
                {[12, 24, 36].map((v) => (
                  <Chip
                    key={v}
                    active={scheme.settings.wallThickness === v}
                    onClick={() => setSetting('wallThickness', v)}
                  >
                    {v}
                  </Chip>
                ))}
              </div>
            </div>

            <div>
              <Label>层高</Label>
              <NumberInput
                unit="m"
                min={2}
                max={5}
                step={0.1}
                value={scheme.settings.floorHeight}
                onChange={(e) => setSetting('floorHeight', Number(e.target.value))}
              />
              <p className="text-[10px] text-slate-400 mt-1">
                层高用于 3D 预览和体积计算参考
              </p>
            </div>

            <div>
              <Label>网格大小</Label>
              <select
                className="w-full h-8 px-2 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent text-slate-800"
                value={scheme.settings.gridSize}
                onChange={(e) => setSetting('gridSize', Number(e.target.value))}
              >
                <option value={25}>25 cm</option>
                <option value={50}>50 cm</option>
                <option value={100}>100 cm</option>
              </select>
            </div>

            <div>
              <Label>长度单位</Label>
              <div className="h-8 px-2 flex items-center text-sm text-slate-500 bg-slate-50 border border-slate-200 rounded">
                厘米 (cm)
              </div>
            </div>
          </div>
        </CollapsibleSection>

        <CollapsibleSection
          title="面积统计"
          icon={<BarChart3 size={14} />}
          count={rooms.length}
          defaultOpen
        >
          <div className="mb-3 p-3 bg-accent/5 rounded-lg border border-accent/20">
            <div className="text-[10px] text-slate-500 mb-0.5">总面积 Total Area</div>
            <div className="text-3xl font-bold text-accent leading-tight">
              {totalArea.toFixed(2)}
              <span className="text-sm font-normal ml-1">m²</span>
            </div>
          </div>

          {rooms.length === 0 ? (
            <EmptyState text="暂无房间" icon={<BarChart3 size={24} />} />
          ) : (
            <div className="space-y-1">
              {rooms.map((room) => (
                <button
                  key={room.id}
                  onClick={() => setSelected([room.id])}
                  className={cn(
                    'w-full flex items-center gap-2 px-2 py-1.5 rounded text-sm transition-colors text-left',
                    selectedIds.includes(room.id)
                      ? 'bg-accent/10 border border-accent/30'
                      : 'hover:bg-slate-100 border border-transparent'
                  )}
                >
                  <span
                    className="w-3 h-3 rounded-sm shrink-0 border border-black/10"
                    style={{ backgroundColor: room.fillColor }}
                  />
                  <span className="flex-1 text-slate-700 truncate">{room.name}</span>
                  <span className="text-slate-500 font-mono text-xs shrink-0">
                    {room.area.toFixed(1)} m²
                  </span>
                </button>
              ))}
            </div>
          )}
        </CollapsibleSection>

        <CollapsibleSection
          title="图层管理"
          icon={<Layers size={14} />}
          count={layers.length}
          defaultOpen
        >
          <div className="space-y-1 mb-2">
            {layers.map((layer) => (
              <div
                key={layer.id}
                className="flex items-center gap-1.5 px-2 py-1.5 rounded hover:bg-slate-50 group"
              >
                <button
                  onClick={() => updateLayer(layer.id, { visible: !layer.visible })}
                  className="p-1 rounded hover:bg-slate-200 text-slate-500 shrink-0"
                  title={layer.visible ? '隐藏图层' : '显示图层'}
                >
                  {layer.visible ? <Eye size={14} /> : <EyeOff size={14} />}
                </button>
                <button
                  onClick={() => updateLayer(layer.id, { locked: !layer.locked })}
                  className="p-1 rounded hover:bg-slate-200 text-slate-500 shrink-0"
                  title={layer.locked ? '解锁图层' : '锁定图层'}
                >
                  {layer.locked ? <Lock size={14} /> : <Unlock size={14} />}
                </button>
                {editingLayerId === layer.id ? (
                  <input
                    autoFocus
                    value={editingLayerName}
                    onChange={(e) => setEditingLayerName(e.target.value)}
                    onBlur={commitLayerName}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitLayerName();
                      if (e.key === 'Escape') setEditingLayerId(null);
                    }}
                    className="flex-1 h-6 px-1.5 text-sm border border-accent rounded focus:outline-none bg-white"
                  />
                ) : (
                  <span
                    onDoubleClick={() => startEditLayerName(layer)}
                    className="flex-1 text-sm text-slate-700 truncate cursor-text select-none"
                    title="双击重命名"
                  >
                    {layer.name}
                  </span>
                )}
              </div>
            ))}
          </div>
          <button
            onClick={addLayer}
            className="w-full h-8 flex items-center justify-center gap-1 text-sm text-slate-600 border border-dashed border-slate-300 rounded hover:bg-slate-50 hover:border-slate-400 transition-colors"
          >
            <Plus size={14} />
            新建图层
          </button>
        </CollapsibleSection>
      </div>
    </aside>
  );
}

interface WallEditorProps {
  wall: Wall;
  updateEntity: (id: string, patch: Partial<Wall>) => void;
  layers: Layer[];
}

function WallEditor({ wall, updateEntity, layers }: WallEditorProps) {
  const lineLength = distance(wall.start, wall.end);

  return (
    <div className="space-y-3">
      <div>
        <Label>厚度 Thickness</Label>
        <NumberInput
          unit="cm"
          min={6}
          max={100}
          step={1}
          value={wall.thickness}
          onChange={(e) => updateEntity(wall.id, { thickness: Number(e.target.value) })}
        />
        <div className="flex gap-1 mt-1.5">
          {[12, 24, 36].map((v) => (
            <Chip
              key={v}
              active={wall.thickness === v}
              onClick={() => updateEntity(wall.id, { thickness: v })}
            >
              {v}
            </Chip>
          ))}
        </div>
      </div>

      <div>
        <label className="flex items-center gap-2 cursor-pointer text-sm text-slate-700">
          <input
            type="checkbox"
            checked={wall.isBearing}
            onChange={(e) => updateEntity(wall.id, { isBearing: e.target.checked })}
            className="w-4 h-4 rounded border-slate-300 text-accent focus:ring-accent"
          />
          <span>标记为承重墙</span>
        </label>
        <p className="text-[10px] text-slate-400 mt-1 ml-6">
          承重墙将以珊瑚红斜纹样式显示
        </p>
      </div>

      <div>
        <Label>长度（只读）</Label>
        <div className="h-8 px-2.5 flex items-center text-sm text-slate-500 bg-slate-50 border border-slate-200 rounded font-mono">
          {(Math.round(lineLength * 10) / 10).toFixed(1)} cm
        </div>
      </div>

      <div>
        <Label>图层</Label>
        <select
          className="w-full h-8 px-2 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent text-slate-800"
          value={wall.layerId}
          onChange={(e) => updateEntity(wall.id, { layerId: e.target.value })}
        >
          {layers.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

interface OpeningEditorProps {
  opening: Opening;
  updateEntity: (id: string, patch: Partial<Opening>) => void;
  layers: Layer[];
  scheme: Scheme;
}

function OpeningEditor({ opening, updateEntity, layers, scheme }: OpeningEditorProps) {
  const wall = scheme.entities.find(
    (e) => e.type === 'wall' && e.id === opening.wallId
  ) as Wall | undefined;
  const wallLength = wall ? distance(wall.start, wall.end) : 0;
  const isDoor = opening.type === 'door';

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 px-2 py-1 bg-slate-50 rounded text-xs text-slate-500">
        <span>{isDoor ? '门' : '窗'}</span>
      </div>

      <div>
        <Label>宽度</Label>
        <NumberInput
          unit="cm"
          min={30}
          max={300}
          step={1}
          value={opening.width}
          onChange={(e) => updateEntity(opening.id, { width: Number(e.target.value) })}
        />
      </div>

      <div>
        <Label>高度（参考）</Label>
        <NumberInput
          unit="cm"
          min={50}
          max={400}
          step={1}
          value={opening.height ?? (isDoor ? 210 : 150)}
          onChange={(e) => updateEntity(opening.id, { height: Number(e.target.value) })}
        />
      </div>

      {isDoor && (
        <div>
          <Label>
            开启角度{' '}
            <span className="text-slate-400">
              ({opening.swingAngle ?? 90}°)
            </span>
          </Label>
          <input
            type="range"
            min={0}
            max={180}
            step={1}
            value={opening.swingAngle ?? 90}
            onChange={(e) =>
              updateEntity(opening.id, { swingAngle: Number(e.target.value) })
            }
            className="w-full accent-accent"
          />
        </div>
      )}

      <div>
        <Label>
          沿墙位置{' '}
          <span className="text-slate-400">
            ({Math.round(opening.offsetAlongWall)} cm)
          </span>
        </Label>
        <input
          type="range"
          min={0}
          max={Math.max(0, wallLength - opening.width)}
          step={1}
          value={Math.min(opening.offsetAlongWall, Math.max(0, wallLength - opening.width))}
          onChange={(e) =>
            updateEntity(opening.id, { offsetAlongWall: Number(e.target.value) })
          }
          className="w-full accent-accent"
        />
      </div>

      <div>
        <Label>图层</Label>
        <select
          className="w-full h-8 px-2 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent text-slate-800"
          value={opening.layerId}
          onChange={(e) => updateEntity(opening.id, { layerId: e.target.value })}
        >
          {layers.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

interface FurnitureEditorProps {
  furniture: Furniture;
  updateEntity: (id: string, patch: Partial<Furniture>) => void;
  layers: Layer[];
}

function FurnitureEditor({ furniture, updateEntity, layers }: FurnitureEditorProps) {
  const def = furnitureLibrary.get(furniture.furnitureType);
  const resizable = def?.resizable ?? true;
  const rotatable = def?.rotatable ?? true;
  const [anchor, setAnchor] = useState<AnchorPos>('cc');

  return (
    <div className="space-y-3">
      <div>
        <Label>名称</Label>
        <input
          type="text"
          value={furniture.name}
          onChange={(e) => updateEntity(furniture.id, { name: e.target.value })}
          className="w-full h-8 px-2.5 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent text-slate-800"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label>位置 X</Label>
          <NumberInput
            unit="cm"
            step={1}
            value={Math.round(furniture.pos.x)}
            onChange={(e) =>
              updateEntity(furniture.id, { pos: { ...furniture.pos, x: Number(e.target.value) } })
            }
          />
        </div>
        <div>
          <Label>位置 Y</Label>
          <NumberInput
            unit="cm"
            step={1}
            value={Math.round(furniture.pos.y)}
            onChange={(e) =>
              updateEntity(furniture.id, { pos: { ...furniture.pos, y: Number(e.target.value) } })
            }
          />
        </div>
      </div>

      {resizable && (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label>宽度 W</Label>
            <NumberInput
              unit="cm"
              min={def?.minSize?.w ?? 10}
              max={def?.maxSize?.w ?? 1000}
              step={1}
              value={furniture.size.w}
              onChange={(e) =>
                updateEntity(furniture.id, {
                  size: { ...furniture.size, w: Number(e.target.value) },
                })
              }
            />
          </div>
          <div>
            <Label>高度 H</Label>
            <NumberInput
              unit="cm"
              min={def?.minSize?.h ?? 10}
              max={def?.maxSize?.h ?? 1000}
              step={1}
              value={furniture.size.h}
              onChange={(e) =>
                updateEntity(furniture.id, {
                  size: { ...furniture.size, h: Number(e.target.value) },
                })
              }
            />
          </div>
        </div>
      )}

      {rotatable && (
        <div>
          <Label>
            旋转 Rotation <span className="text-slate-400">({furniture.rotation}°)</span>
          </Label>
          <input
            type="range"
            min={-180}
            max={180}
            step={1}
            value={furniture.rotation}
            onChange={(e) =>
              updateEntity(furniture.id, { rotation: Number(e.target.value) })
            }
            className="w-full accent-accent"
          />
        </div>
      )}

      <div>
        <Label>颜色</Label>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={furniture.color}
            onChange={(e) => updateEntity(furniture.id, { color: e.target.value })}
            className="w-10 h-8 rounded border border-slate-300 cursor-pointer bg-transparent p-0.5"
          />
          <input
            type="text"
            value={furniture.color}
            onChange={(e) => updateEntity(furniture.id, { color: e.target.value })}
            className="flex-1 h-8 px-2 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent text-slate-800 font-mono"
          />
        </div>
      </div>

      <div>
        <Label>锚点对齐</Label>
        <AnchorGrid value={anchor} onChange={setAnchor} />
      </div>

      <div>
        <Label>图层</Label>
        <select
          className="w-full h-8 px-2 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent text-slate-800"
          value={furniture.layerId}
          onChange={(e) => updateEntity(furniture.id, { layerId: e.target.value })}
        >
          {layers.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

interface RoomEditorProps {
  room: RoomEntity;
  updateEntity: (id: string, patch: Partial<RoomEntity>) => void;
  layers: Layer[];
}

function RoomEditor({ room, updateEntity, layers }: RoomEditorProps) {
  return (
    <div className="space-y-3">
      <div>
        <Label>名称</Label>
        <input
          type="text"
          value={room.name}
          onChange={(e) => updateEntity(room.id, { name: e.target.value })}
          className="w-full h-8 px-2.5 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent text-slate-800"
        />
      </div>

      <div>
        <Label>填充色</Label>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={room.fillColor}
            onChange={(e) => updateEntity(room.id, { fillColor: e.target.value })}
            className="w-10 h-8 rounded border border-slate-300 cursor-pointer bg-transparent p-0.5"
          />
          <input
            type="text"
            value={room.fillColor}
            onChange={(e) => updateEntity(room.id, { fillColor: e.target.value })}
            className="flex-1 h-8 px-2 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent text-slate-800 font-mono"
          />
        </div>
      </div>

      <div>
        <Label>面积（只读）</Label>
        <div className="p-3 bg-accent/5 rounded-lg border border-accent/20">
          <span className="text-2xl font-bold text-amber-600">
            {room.area.toFixed(2)}
          </span>
          <span className="text-sm text-amber-600 ml-1">m²</span>
        </div>
      </div>

      <div>
        <Label>图层</Label>
        <select
          className="w-full h-8 px-2 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent text-slate-800"
          value={room.layerId}
          onChange={(e) => updateEntity(room.id, { layerId: e.target.value })}
        >
          {layers.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

interface DimensionEditorProps {
  dimension: Dimension;
  updateEntity: (id: string, patch: Partial<Dimension>) => void;
  layers: Layer[];
}

function DimensionEditor({ dimension, updateEntity, layers }: DimensionEditorProps) {
  const lineLength = distance(dimension.start, dimension.end);

  return (
    <div className="space-y-3">
      <div>
        <Label>自定义文字</Label>
        <input
          type="text"
          placeholder="留空则自动显示距离"
          value={dimension.text ?? ''}
          onChange={(e) => updateEntity(dimension.id, { text: e.target.value })}
          className="w-full h-8 px-2.5 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent text-slate-800"
        />
        {!dimension.text && (
          <p className="text-[10px] text-slate-400 mt-1">
            自动: {(Math.round(lineLength * 10) / 10).toFixed(1)} cm
          </p>
        )}
      </div>

      <div>
        <Label>
          偏移 Offset <span className="text-slate-400">({dimension.offset} cm)</span>
        </Label>
        <input
          type="range"
          min={-200}
          max={200}
          step={1}
          value={dimension.offset}
          onChange={(e) =>
            updateEntity(dimension.id, { offset: Number(e.target.value) })
          }
          className="w-full accent-accent"
        />
      </div>

      <div>
        <Label>图层</Label>
        <select
          className="w-full h-8 px-2 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent text-slate-800"
          value={dimension.layerId}
          onChange={(e) => updateEntity(dimension.id, { layerId: e.target.value })}
        >
          {layers.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
