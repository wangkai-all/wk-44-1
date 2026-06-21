## 1. 架构设计

本项目为纯前端单页应用，采用「模块化分层架构」，将几何运算、业务规则、UI 渲染、数据持久化严格解耦。核心思想：**SVG 负责视觉呈现，自定义几何内核负责所有 2D 运算，状态管理采用 Immer + useReducer 模式，本地存储用 IndexedDB（方案大体积）+ localStorage（偏好设置）**。

```mermaid
graph TD
    subgraph "Presentation Layer 表现层"
        A1["App.tsx 根布局"]
        A2["TopBar 顶部工具栏"]
        A3["FurniturePanel 家具库面板"]
        A4["CanvasView SVG 画布视图"]
        A5["PropertyPanel 属性面板"]
        A6["CompareModal 方案对比模态框"]
        A7["ExportMenu 导入导出菜单"]
    end
    subgraph "State Layer 状态层"
        B1["editorStore (Zustand) 全局编辑器状态"]
        B2["historyStore 撤销/重做历史栈"]
        B3["schemeStore 多方案管理"]
        B4["uiStore UI 开关与偏好"]
    end
    subgraph "Domain Layer 领域层"
        C1["GeometryKernel 几何内核\n(点/线/多边形运算)"]
        C2["WallJoiner 墙体连接规则引擎\n(T型/L型/十字闭合)"]
        C3["FurnitureLibrary 家具注册中心"]
        C4["DimensionRenderer 尺寸标注渲染器"]
        C5["RoomDetector 房间闭合检测与面积计算"]
    end
    subgraph "Adapter Layer 适配层"
        D1["PNGExporter (canvg + html2canvas)"]
        D2["SVGExporter (原生 SVG serialize)"]
        D3["JSONExporter/Importer"]
        D4["DXFImporter 子集解析器\n(LINE/LWPOLYLINE/CIRCLE/ARC)"]
    end
    subgraph "Infrastructure Layer 基础设施"
        E1["IndexedDB 方案存储 (idb)"]
        E2["localStorage 偏好设置"]
        E3["localStorage 自动草稿保存"]
    end
    A1 --> B1
    A2 --> B1 & B4
    A3 --> B1 & C3
    A4 --> B1 & C1 & C2 & C4
    A5 --> B1
    A6 --> B3
    A7 --> D1 & D2 & D3 & D4
    B1 --> C1 & C2 & C3 & C4 & C5
    B2 --> B1
    B3 --> E1
    D4 --> C1
```

---

## 2. 技术选型说明

| 类别 | 技术栈 | 选型理由 |
|------|--------|----------|
| 前端框架 | React 18 + TypeScript 5 | 强类型保证复杂几何运算正确性，JSX 适合 SVG 声明式渲染 |
| 构建工具 | Vite 5 | HMR 极速，开箱即用 TS/SVG 支持 |
| 样式方案 | Tailwind CSS 3 | 快速实现精细 UI，8px 栅格工具类完美贴合 CAD 布局 |
| 状态管理 | Zustand 4 + Immer | 轻量，支持 time-travel（撤销/重做），中大型编辑器友好 |
| 图形渲染 | 原生 SVG 1.1 + CSS3 | 矢量无损，导出 SVG 直接复用渲染节点，无需额外 canvas 库 |
| 几何运算 | 自研 GeometryKernel（基于 turf.js 子集） | 处理点吸附、线段相交、多边形闭合、Shoelace 面积 |
| 本地存储 | idb 8 + localStorage | IndexedDB 存方案大图，localStorage 存偏好与自动草稿 |
| 导出 PNG | canvg + html2canvas | SVG → Canvas → PNG，高清 DPI 支持 |
| 导入 DXF | 自研轻量 DXF Parser | 仅解析 ENTITIES 段的 4 种基础图元，忽略其余 |
| 拖拽交互 | 原生 HTML5 Drag API + 自定义指针事件 | 家具库 Drag，画布内移动用 pointermove 保证流畅 |

**初始化命令**：`npm create vite@latest floorplan-editor -- --template react-ts`

---

## 3. 路由定义（单页 + 哈希锚点）
| Route | 用途 |
|-------|------|
| `/` | 主编辑器（默认画布） |
| `/#/compare` | 多方案对比视图（从模态框独立到路由可分享） |
| `/#/import/dxf` | DXF 导入向导页 |

---

## 4. 核心数据模型定义

```typescript
// ---------- 几何基础 ----------
interface Point { x: number; y: number }  // 单位：cm，浮点数
interface Size { w: number; h: number }
interface Rect { x: number; y: number; w: number; h: number }

// ---------- 画布实体基类 ----------
interface Entity {
  id: string;                    // uuid v4
  type: 'wall' | 'door' | 'window' | 'furniture' | 'room' | 'dimension';
  layerId: string;               // 图层引用
  visible: boolean;
  locked: boolean;
  createdAt: number;
  updatedAt: number;
}

// ---------- 墙体 ----------
interface Wall extends Entity {
  type: 'wall';
  start: Point;
  end: Point;
  thickness: number;             // 厚度 cm，默认 24
  isBearing: boolean;            // 承重墙标记
  joinIds: string[];             // 连接到的 Join 节点
}

// ---------- 连接节点（墙体相交处） ----------
interface WallJoin {
  id: string;
  pos: Point;
  wallIds: string[];             // 交汇墙体
  joinType: 'L' | 'T' | 'X' | 'END';
}

// ---------- 门 / 窗 ----------
interface Opening extends Entity {
  type: 'door' | 'window';
  wallId: string;                // 所属墙体
  offsetAlongWall: number;       // 沿墙方向偏移（cm，从墙起点）
  width: number;                 // 宽度 cm
  height?: number;               // 高度 cm（仅影响属性，不渲染）
  swingAngle?: number;           // 门开启角度 0-180
}

// ---------- 家具占位块 ----------
interface Furniture extends Entity {
  type: 'furniture';
  furnitureType: string;         // 对应 FurnitureRegistration.type
  pos: Point;                    // 中心点
  size: Size;
  rotation: number;              // 弧度
  color: string;
  name: string;                  // 自定义名称
}

// ---------- 房间分区 ----------
interface Room extends Entity {
  type: 'room';
  polygon: Point[];              // 闭合多边形点列（逆时针）
  name: string;                  // 如 "主卧"
  fillColor: string;
  area: number;                  // m²，自动计算，缓存
  wallIds: string[];             // 构成房间的墙段
}

// ---------- 尺寸标注 ----------
interface Dimension extends Entity {
  type: 'dimension';
  start: Point;
  end: Point;
  offset: number;                // 标注线偏移距离
  text?: string;                 // 自定义覆盖默认距离
}

// ---------- 图层 ----------
interface Layer {
  id: string;
  name: string;
  color?: string;
  visible: boolean;
  locked: boolean;
  order: number;
}

// ---------- 方案 ----------
interface Scheme {
  id: string;
  name: string;
  note?: string;
  thumbnail?: string;            // PNG base64
  createdAt: number;
  updatedAt: number;
  version: 1;
  settings: {
    gridSize: number;            // 网格 cm
    snapPrecision: number;       // 吸附精度 cm
    wallThickness: number;       // 默认墙厚
    floorHeight: number;         // 层高 m
  };
  entities: Entity[];
  joins: WallJoin[];
  layers: Layer[];
}
```

---

## 5. 几何内核与墙体连接规则模块拆分

### 5.1 模块文件结构
```
src/core/
├── geometry/
│   ├── point.ts          # 点运算：距离、角度、吸附到网格、吸附到线段
│   ├── line.ts           # 线段：相交判定、垂足、T型拆分、偏移平行
│   ├── polygon.ts        # 多边形：Shoelace 面积、even-odd 包含、闭合检测
│   └── rect.ts           # 矩形：AABB、相交、包含
├── wall-joiner/
│   ├── WallJoiner.ts     # 规则引擎：入口
│   ├── snap-rules.ts     # 吸附规则：端点→端点/端点→线段中点/端点→网格
│   ├── join-solver.ts    # 连接求解：L/T/X 类型判定与墙段拆分
│   └── auto-closer.ts    # 闭合检测：路径首尾相连时生成 Room
├── furniture/
│   ├── FurnitureLibrary.ts   # 注册中心 + 默认家具
│   └── contracts.ts          # FurnitureRegistration 契约定义
├── dimension/
│   └── DimensionRenderer.ts  # 计算尺寸线端点、箭头、文字位置
├── export/
│   ├── PngExporter.ts
│   ├── SvgExporter.ts
│   ├── JsonExporter.ts
│   └── DxfImporter.ts        # 子集：LINE/LWPOLYLINE/CIRCLE/ARC → Wall/Furniture
└── room/
    └── RoomDetector.ts       # 基于墙体图的环检测算法，生成 Room 多边形
```

### 5.2 墙体自动闭合契约
```typescript
// src/core/wall-joiner/types.ts
export interface WallJoinResult {
  newWalls: Wall[];                 // 修改/新增的墙段
  modifiedWallIds: string[];        // 被拆分的旧墙（前端需替换）
  newJoins: WallJoin[];             // 新增连接节点
  closedRoom?: {                    // 若触发闭合
    polygon: Point[];
    areaM2: number;
    enclosedWallIds: string[];
  };
}

export interface IWallJoiner {
  /** 提交一个新墙段，返回连接结果（含自动闭合） */
  submitWall(candidate: Omit<Wall, 'id' | 'joinIds'>): Promise<WallJoinResult>;
  /** 删除墙段后的拓扑修复 */
  removeWall(wallId: string): Promise<WallJoinResult>;
  /** 修改墙端点后的重算 */
  updateWallEndpoint(wallId: string, which: 'start' | 'end', newPos: Point): Promise<WallJoinResult>;
}
```

### 5.3 家具注册契约（实现）
```typescript
// src/core/furniture/contracts.ts
export interface FurnitureRegistration {
  type: string;
  category: 'bedroom' | 'living' | 'kitchen' | 'bathroom' | 'custom';
  displayName: string;
  defaultSize: { w: number; h: number; unit: 'cm' };
  color: string;
  iconSvg: string;           // 完整 <svg>...</svg> 字符串
  rotatable: boolean;
  resizable: boolean;
  minSize?: { w: number; h: number };
  maxSize?: { w: number; h: number };
  anchorPoints?: Array<{ x: number; y: number; label?: string }>;
  tags?: string[];
}

export interface IFurnitureLibrary {
  register(def: FurnitureRegistration): void;           // 幂等，重复 type 覆盖
  unregister(type: string): void;
  get(type: string): FurnitureRegistration | undefined;
  listByCategory(): Record<string, FurnitureRegistration[]>;
  listAll(): FurnitureRegistration[];
  search(keyword: string): FurnitureRegistration[];
}
```

---

## 6. 存储方案

**方案存储**（IndexedDB，数据库名 `floorplan_editor`）：
| Object Store | Key | 说明 |
|--------------|-----|------|
| `schemes` | `id` (string) | 完整 Scheme 对象，thumbnail 单独字段避免过大 |
| `thumbnails` | `schemeId` | 单独存 200px 缩略图 PNG base64 |
| `autosave` | key = `draft_{schemeId}` | 每 30s 自动保存草稿快照 |

**偏好设置**（localStorage，key = `fp_editor_prefs`）：
- `snapPrecision`、`gridVisible`、`snapEnabled`、`defaultWallThickness`
- `recentSchemeId`、`leftPanelCollapsed`、`rightPanelCollapsed`

---

## 7. 性能优化策略
1. **SVG 虚拟化**：实体数量 > 500 时，视口外的 Room 填充区域不渲染
2. **几何缓存**：多边形面积、AABB 计算结果挂到 Entity._cache，更新时失效
3. **批量重绘**：Immer produce 结束后一次性 setState，Zustand selector 精确订阅
4. **缩略图节流**：画布内容变化 5s 防抖后才生成 PNG 缩略图写入 IndexedDB
5. **撤销/重做限制**：历史栈最多 100 步，超出 LRU 淘汰
