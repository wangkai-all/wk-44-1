import type { ImportResult } from './types';

const DEFAULT_WALL_THICKNESS = 10;

type DxfState = {
  inSection: boolean;
  sectionName: string | null;
  inEntities: boolean;
  currentEntity: string | null;
  entityData: Record<string, unknown>;
};

function createState(): DxfState {
  return {
    inSection: false,
    sectionName: null,
    inEntities: false,
    currentEntity: null,
    entityData: {},
  };
}

function flushEntity(
  state: DxfState,
  result: ImportResult
): void {
  if (!state.currentEntity) return;
  const data = state.entityData;
  const type = state.currentEntity;

  if (type === 'LINE') {
    const x1 = Number(data['10'] ?? 0);
    const y1 = Number(data['20'] ?? 0);
    const x2 = Number(data['11'] ?? 0);
    const y2 = Number(data['21'] ?? 0);
    if (![x1, y1, x2, y2].some(isNaN)) {
      result.walls.push({
        start: { x: x1, y: y1 },
        end: { x: x2, y: y2 },
        thickness: DEFAULT_WALL_THICKNESS,
      });
    }
  } else if (type === 'LWPOLYLINE') {
    const count = Number(data['90'] ?? 0);
    const xs = (data['10'] as number[]) || [];
    const ys = (data['20'] as number[]) || [];
    if (count >= 2 && xs.length >= 2 && ys.length >= 2) {
      for (let i = 0; i < count - 1; i++) {
        const x1 = Number(xs[i]);
        const y1 = Number(ys[i]);
        const x2 = Number(xs[i + 1]);
        const y2 = Number(ys[i + 1]);
        if (![x1, y1, x2, y2].some(isNaN)) {
          result.walls.push({
            start: { x: x1, y: y1 },
            end: { x: x2, y: y2 },
            thickness: DEFAULT_WALL_THICKNESS,
          });
        }
      }
      const closed = Number(data['70'] ?? 0) & 1;
      if (closed && count >= 2) {
        const x1 = Number(xs[count - 1]);
        const y1 = Number(ys[count - 1]);
        const x2 = Number(xs[0]);
        const y2 = Number(ys[0]);
        if (![x1, y1, x2, y2].some(isNaN)) {
          result.walls.push({
            start: { x: x1, y: y1 },
            end: { x: x2, y: y2 },
            thickness: DEFAULT_WALL_THICKNESS,
          });
        }
      }
    }
  } else if (type === 'CIRCLE') {
    const cx = Number(data['10'] ?? 0);
    const cy = Number(data['20'] ?? 0);
    const r = Number(data['40'] ?? 0);
    if (![cx, cy, r].some(isNaN) && r > 0) {
      const size = r * 2;
      result.furniture.push({
        type: 'circular_fixture',
        pos: { x: cx, y: cy },
        size: { w: size, h: size },
        rotation: 0,
        color: '#DDA0DD',
        name: '圆形构件',
      });
    }
  } else if (type === 'ARC') {
    result.warnings.push(`忽略图元 ARC（暂不支持）`);
  } else {
    result.warnings.push(`忽略未知图元 ${type}`);
  }

  state.currentEntity = null;
  state.entityData = {};
}

function accumulateValue(data: Record<string, unknown>, code: string, value: string): void {
  if (code === '10' || code === '20' || code === '30' || code === '11' || code === '21') {
    const existing = data[code];
    const num = Number(value);
    if (Array.isArray(existing)) {
      existing.push(num);
    } else if (existing !== undefined) {
      data[code] = [existing as number, num];
    } else {
      data[code] = num;
    }
  } else {
    data[code] = value;
  }
}

export function importDXF(dxfText: string): ImportResult {
  const result: ImportResult = {
    walls: [],
    furniture: [],
    warnings: [],
    errors: [],
  };

  if (!dxfText || typeof dxfText !== 'string') {
    result.errors.push('DXF 内容为空或格式无效');
    return result;
  }

  const lines = dxfText.split(/\r\n|\n|\r/).map((l) => l.trim());
  if (lines.length < 2) {
    result.errors.push('DXF 文件行数不足');
    return result;
  }

  const state = createState();
  let groupCode: string | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line === '') continue;

    if (groupCode === null) {
      groupCode = line;
      continue;
    }

    const value = line;
    const code = groupCode;
    groupCode = null;

    if (code === '0' && value === 'SECTION') {
      if (state.currentEntity) {
        flushEntity(state, result);
      }
      state.inSection = true;
      state.sectionName = null;
      continue;
    }

    if (code === '0' && value === 'ENDSEC') {
      if (state.currentEntity) {
        flushEntity(state, result);
      }
      state.inSection = false;
      if (state.sectionName === 'ENTITIES') {
        state.inEntities = false;
      }
      state.sectionName = null;
      continue;
    }

    if (state.inSection && state.sectionName === null) {
      if (code === '2') {
        state.sectionName = value;
        if (value === 'ENTITIES') {
          state.inEntities = true;
        }
      }
      continue;
    }

    if (code === '0' && state.inEntities) {
      if (state.currentEntity) {
        flushEntity(state, result);
      }
      state.currentEntity = value;
      continue;
    }

    if (state.currentEntity) {
      accumulateValue(state.entityData, code, value);
    }
  }

  if (state.currentEntity) {
    flushEntity(state, result);
  }

  if (result.walls.length === 0 && result.furniture.length === 0) {
    result.warnings.push('未解析到任何墙或家具数据，DXF 可能为空或不包含支持的图元');
  }

  return result;
}
