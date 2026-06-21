import type { Point } from '../types';

export interface DimensionRenderData {
  polylinePoints: Point[];
  arrow1: Point[];
  arrow2: Point[];
  textPos: Point;
  textAngle: number;
  text: string;
}

function normalize(v: Point): Point {
  const len = Math.sqrt(v.x * v.x + v.y * v.y);
  if (len === 0) return { x: 0, y: 0 };
  return { x: v.x / len, y: v.y / len };
}

function perpendicular(v: Point): Point {
  return { x: -v.y, y: v.x };
}

function add(a: Point, b: Point): Point {
  return { x: a.x + b.x, y: a.y + b.y };
}

function sub(a: Point, b: Point): Point {
  return { x: a.x - b.x, y: a.y - b.y };
}

function mul(a: Point, s: number): Point {
  return { x: a.x * s, y: a.y * s };
}

function dot(a: Point, b: Point): number {
  return a.x * b.x + a.y * b.y;
}

function projectPointOnLine(p: Point, a: Point, b: Point): Point {
  const ab = sub(b, a);
  const len2 = dot(ab, ab);
  if (len2 === 0) return a;
  const t = dot(sub(p, a), ab) / len2;
  return add(a, mul(ab, t));
}

export function computeDimension(
  start: Point,
  end: Point,
  offset: number,
  value?: number
): DimensionRenderData {
  const dir = normalize(sub(end, start));
  const perp = perpendicular(dir);
  const offsetVec = mul(perp, offset);

  const extLen = 15;
  const extStart = add(start, offsetVec);
  const extEnd = add(end, offsetVec);
  const dimStart = add(extStart, mul(dir, -extLen));
  const dimEnd = add(extEnd, mul(dir, extLen));

  const polylinePoints: Point[] = [
    add(start, mul(perp, Math.sign(offset) * 5)),
    extStart,
    dimStart,
    dimEnd,
    extEnd,
    add(end, mul(perp, Math.sign(offset) * 5)),
  ];

  const arrowSize = 8;
  const arrowAngle = Math.PI / 6;

  function makeArrowTip(base: Point, tipDir: Point): Point[] {
    const n = normalize(tipDir);
    const p = perpendicular(n);
    const tip = add(base, mul(n, arrowSize));
    return [
      tip,
      add(base, add(mul(n, arrowSize * 0.2), mul(p, arrowSize * Math.sin(arrowAngle)))),
      add(base, sub(mul(n, arrowSize * 0.2), mul(p, arrowSize * Math.sin(arrowAngle)))),
    ];
  }

  const arrow1 = makeArrowTip(dimStart, dir);
  const arrow2 = makeArrowTip(dimEnd, mul(dir, -1));

  const midPt = {
    x: (dimStart.x + dimEnd.x) / 2,
    y: (dimStart.y + dimEnd.y) / 2,
  };
  const textOffset = mul(perp, Math.sign(offset) * 12);
  const textPos = add(midPt, textOffset);

  let textAngle = Math.atan2(dir.y, dir.x);
  if (textAngle > Math.PI / 2 || textAngle < -Math.PI / 2) {
    textAngle += Math.PI;
  }

  const dist = Math.sqrt((end.x - start.x) ** 2 + (end.y - start.y) ** 2);
  const text = value !== undefined ? String(value) : dist.toFixed(1);

  return {
    polylinePoints,
    arrow1,
    arrow2,
    textPos,
    textAngle,
    text,
  };
}

export function projectPoint(p: Point, lineStart: Point, lineEnd: Point): Point {
  return projectPointOnLine(p, lineStart, lineEnd);
}
