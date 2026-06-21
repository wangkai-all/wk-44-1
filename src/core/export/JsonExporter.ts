import type { Scheme } from '../types';

export function exportToJSON(scheme: Scheme, pretty = true): string {
  if (pretty) {
    return JSON.stringify(scheme, null, 2);
  }
  return JSON.stringify(scheme);
}

function isValidPoint(p: unknown): p is { x: number; y: number } {
  return (
    typeof p === 'object' &&
    p !== null &&
    typeof (p as { x: unknown }).x === 'number' &&
    typeof (p as { y: unknown }).y === 'number'
  );
}

function isValidSize(s: unknown): s is { w: number; h: number } {
  return (
    typeof s === 'object' &&
    s !== null &&
    typeof (s as { w: unknown }).w === 'number' &&
    typeof (s as { h: unknown }).h === 'number'
  );
}

function validateWall(w: unknown, errors: string[]): boolean {
  if (typeof w !== 'object' || w === null) {
    errors.push('wall 不是对象');
    return false;
  }
  const wall = w as Record<string, unknown>;
  if (!isValidPoint(wall.start)) {
    errors.push('wall.start 格式错误');
    return false;
  }
  if (!isValidPoint(wall.end)) {
    errors.push('wall.end 格式错误');
    return false;
  }
  if (typeof wall.thickness !== 'number') {
    errors.push('wall.thickness 不是数字');
    return false;
  }
  return true;
}

function validateFurniture(f: unknown, errors: string[]): boolean {
  if (typeof f !== 'object' || f === null) {
    errors.push('furniture 不是对象');
    return false;
  }
  const furn = f as Record<string, unknown>;
  if (typeof furn.type !== 'string') {
    errors.push('furniture.type 不是字符串');
    return false;
  }
  if (!isValidPoint(furn.pos)) {
    errors.push('furniture.pos 格式错误');
    return false;
  }
  if (!isValidSize(furn.size)) {
    errors.push('furniture.size 格式错误');
    return false;
  }
  if (typeof furn.rotation !== 'number') {
    errors.push('furniture.rotation 不是数字');
    return false;
  }
  if (typeof furn.color !== 'string') {
    errors.push('furniture.color 不是字符串');
    return false;
  }
  if (typeof furn.name !== 'string') {
    errors.push('furniture.name 不是字符串');
    return false;
  }
  return true;
}

function validateRoom(r: unknown, errors: string[]): boolean {
  if (typeof r !== 'object' || r === null) {
    errors.push('room 不是对象');
    return false;
  }
  const room = r as Record<string, unknown>;
  if (!Array.isArray(room.polygon)) {
    errors.push('room.polygon 不是数组');
    return false;
  }
  for (let i = 0; i < room.polygon.length; i++) {
    if (!isValidPoint(room.polygon[i])) {
      errors.push(`room.polygon[${i}] 格式错误`);
      return false;
    }
  }
  return true;
}

function validateOpening(o: unknown, errors: string[]): boolean {
  if (typeof o !== 'object' || o === null) {
    errors.push('opening 不是对象');
    return false;
  }
  const op = o as Record<string, unknown>;
  if (op.type !== 'door' && op.type !== 'window') {
    errors.push('opening.type 必须是 door 或 window');
    return false;
  }
  if (typeof op.wallId !== 'string') {
    errors.push('opening.wallId 不是字符串');
    return false;
  }
  if (typeof op.offsetAlongWall !== 'number') {
    errors.push('opening.offsetAlongWall 不是数字');
    return false;
  }
  if (typeof op.width !== 'number') {
    errors.push('opening.width 不是数字');
    return false;
  }
  return true;
}

function validateDimension(d: unknown, errors: string[]): boolean {
  if (typeof d !== 'object' || d === null) {
    errors.push('dimension 不是对象');
    return false;
  }
  const dim = d as Record<string, unknown>;
  if (!isValidPoint(dim.start)) {
    errors.push('dimension.start 格式错误');
    return false;
  }
  if (!isValidPoint(dim.end)) {
    errors.push('dimension.end 格式错误');
    return false;
  }
  if (typeof dim.offset !== 'number') {
    errors.push('dimension.offset 不是数字');
    return false;
  }
  return true;
}

export function importFromJSON(
  json: string
): { scheme: Scheme } | { errors: string[] } {
  const errors: string[] = [];
  let parsed: unknown;

  try {
    parsed = JSON.parse(json);
  } catch (e) {
    return { errors: [`JSON 解析失败: ${(e as Error).message}`] };
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return { errors: ['根对象无效'] };
  }

  const obj = parsed as Record<string, unknown>;

  if (obj.version !== 1) {
    errors.push(`scheme.version 必须为 1，实际为 ${obj.version}`);
  }

  if (!Array.isArray(obj.entities)) {
    errors.push('缺少 entities 字段或不是数组');
  }

  if (typeof obj.settings !== 'object' || obj.settings === null) {
    errors.push('缺少 settings 字段或格式错误');
  }

  if (!Array.isArray(obj.layers)) {
    errors.push('缺少 layers 字段或不是数组');
  }

  if (!Array.isArray(obj.joins)) {
    errors.push('缺少 joins 字段或不是数组');
  }

  if (errors.length > 0) {
    return { errors };
  }

  const entities = obj.entities as unknown[];

  for (let i = 0; i < entities.length; i++) {
    const e = entities[i] as Record<string, unknown>;
    const prefix = `entities[${i}]`;

    if (typeof e !== 'object' || e === null) {
      errors.push(`${prefix}: 不是对象`);
      continue;
    }

    if (typeof e.id !== 'string') {
      errors.push(`${prefix}: id 不是字符串`);
      continue;
    }

    if (typeof e.type !== 'string') {
      errors.push(`${prefix}: type 不是字符串`);
      continue;
    }

    switch (e.type) {
      case 'wall':
        if (!validateWall(e, errors)) {
          errors[errors.length - 1] = `${prefix}: ${errors[errors.length - 1]}`;
        }
        break;
      case 'furniture':
        if (!validateFurniture(e, errors)) {
          errors[errors.length - 1] = `${prefix}: ${errors[errors.length - 1]}`;
        }
        break;
      case 'room':
        if (!validateRoom(e, errors)) {
          errors[errors.length - 1] = `${prefix}: ${errors[errors.length - 1]}`;
        }
        break;
      case 'door':
      case 'window':
        if (!validateOpening(e, errors)) {
          errors[errors.length - 1] = `${prefix}: ${errors[errors.length - 1]}`;
        }
        break;
      case 'dimension':
        if (!validateDimension(e, errors)) {
          errors[errors.length - 1] = `${prefix}: ${errors[errors.length - 1]}`;
        }
        break;
      default:
        errors.push(`${prefix}: 未知的 entity type: ${e.type}`);
    }
  }

  if (errors.length > 0) {
    return { errors };
  }

  return { scheme: parsed as Scheme };
}
