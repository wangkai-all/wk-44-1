import type { Scheme, Wall, Furniture, Room, Dimension, Opening, Point, Entity } from '../types';
import type { ExportOptions } from './types';
import { computeDimension } from '../dimension/DimensionRenderer';

const PADDING = 50;
const CORAL = '#FF7F50';
const SKY_BLUE = '#87CEEB';
const DIMENSION_COLOR = '#333333';
const WALL_DEFAULT_COLOR = '#444444';

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getWalls(scheme: Scheme): Wall[] {
  return scheme.entities.filter((e): e is Wall => e.type === 'wall');
}

function getRooms(scheme: Scheme): Room[] {
  return scheme.entities.filter((e): e is Room => e.type === 'room');
}

function getFurniture(scheme: Scheme): Furniture[] {
  return scheme.entities.filter((e): e is Furniture => e.type === 'furniture');
}

function getDimensions(scheme: Scheme): Dimension[] {
  return scheme.entities.filter((e): e is Dimension => e.type === 'dimension');
}

function getOpenings(scheme: Scheme): Opening[] {
  return scheme.entities.filter((e): e is Opening => e.type === 'door' || e.type === 'window');
}

function getOpeningPos(opening: Opening, wall: Wall): Point {
  const dx = wall.end.x - wall.start.x;
  const dy = wall.end.y - wall.start.y;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len === 0) return wall.start;
  const t = opening.offsetAlongWall / len;
  return {
    x: wall.start.x + dx * t,
    y: wall.start.y + dy * t,
  };
}

function collectAllPoints(scheme: Scheme): Point[] {
  const pts: Point[] = [];

  for (const w of getWalls(scheme)) {
    pts.push(w.start, w.end);
  }
  for (const r of getRooms(scheme)) {
    for (const p of r.polygon) pts.push(p);
  }
  for (const f of getFurniture(scheme)) {
    pts.push(
      { x: f.pos.x - f.size.w / 2, y: f.pos.y - f.size.h / 2 },
      { x: f.pos.x + f.size.w / 2, y: f.pos.y + f.size.h / 2 }
    );
  }
  for (const d of getDimensions(scheme)) {
    const value = d.text ? parseFloat(d.text) : undefined;
    const data = computeDimension(d.start, d.end, d.offset, value);
    for (const p of data.polylinePoints) pts.push(p);
    for (const p of data.arrow1) pts.push(p);
    for (const p of data.arrow2) pts.push(p);
  }
  for (const o of getOpenings(scheme)) {
    const wall = getWalls(scheme).find((w) => w.id === o.wallId);
    const pos = wall ? getOpeningPos(o, wall) : { x: 0, y: 0 };
    pts.push(pos);
    pts.push({ x: pos.x - o.width / 2, y: pos.y - o.width / 2 });
    pts.push({ x: pos.x + o.width / 2, y: pos.y + o.width / 2 });
  }

  return pts;
}

function computeAABB(pts: Point[]): { minX: number; minY: number; maxX: number; maxY: number } {
  if (pts.length === 0) {
    return { minX: 0, minY: 0, maxX: 400, maxY: 400 };
  }
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, minY, maxX, maxY };
}

function renderGrid(minX: number, minY: number, maxX: number, maxY: number, gridSize = 50): string {
  const lines: string[] = [];
  const startX = Math.ceil(minX / gridSize) * gridSize;
  const startY = Math.ceil(minY / gridSize) * gridSize;
  for (let x = startX; x <= maxX; x += gridSize) {
    lines.push(
      `<line x1="${x}" y1="${minY}" x2="${x}" y2="${maxY}" stroke="#e0e0e0" stroke-width="0.5"/>`
    );
  }
  for (let y = startY; y <= maxY; y += gridSize) {
    lines.push(
      `<line x1="${minX}" y1="${y}" x2="${maxX}" y2="${y}" stroke="#e0e0e0" stroke-width="0.5"/>`
    );
  }
  return lines.join('');
}

function renderRoom(room: Room): string {
  if (room.polygon.length < 2) return '';
  const pts = room.polygon.map((p) => `${p.x},${p.y}`).join(' ');
  const fill = room.fillColor || '#F5F5DC';
  const poly = `<polygon points="${pts}" fill="${fill}" fill-opacity="0.4" stroke="#999" stroke-width="1"/>`;
  if (room.polygon.length >= 3) {
    let cx = 0,
      cy = 0;
    for (const p of room.polygon) {
      cx += p.x;
      cy += p.y;
    }
    cx /= room.polygon.length;
    cy /= room.polygon.length;
    const label = `<text x="${cx}" y="${cy}" font-family="Arial" font-size="12" fill="#555" text-anchor="middle" dominant-baseline="middle">${esc(
      room.name
    )}</text>`;
    return poly + label;
  }
  return poly;
}

function wallPerpendicularOffset(w: Wall, t: number): { dx: number; dy: number } {
  const dx = w.end.x - w.start.x;
  const dy = w.end.y - w.start.y;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len === 0) return { dx: 0, dy: 0 };
  return { dx: (-dy / len) * t, dy: (dx / len) * t };
}

function renderWall(wall: Wall): string {
  const t = wall.thickness / 2;
  const off = wallPerpendicularOffset(wall, t);
  const p1 = { x: wall.start.x + off.dx, y: wall.start.y + off.dy };
  const p2 = { x: wall.end.x + off.dx, y: wall.end.y + off.dy };
  const p3 = { x: wall.end.x - off.dx, y: wall.end.y - off.dy };
  const p4 = { x: wall.start.x - off.dx, y: wall.start.y - off.dy };
  const pts = `${p1.x},${p1.y} ${p2.x},${p2.y} ${p3.x},${p3.y} ${p4.x},${p4.y}`;

  if (wall.isBearing) {
    return `<polygon points="${pts}" fill="url(#coralHatch)" stroke="${CORAL}" stroke-width="1"/>`;
  }
  return `<polygon points="${pts}" fill="${WALL_DEFAULT_COLOR}" stroke="#222" stroke-width="0.5"/>`;
}

function wallDirection(w: Wall): { dx: number; dy: number; len: number } {
  const dx = w.end.x - w.start.x;
  const dy = w.end.y - w.start.y;
  const len = Math.sqrt(dx * dx + dy * dy);
  return { dx: len ? dx / len : 0, dy: len ? dy / len : 0, len };
}

function renderOpening(opening: Opening, scheme: Scheme): string {
  const wall = getWalls(scheme).find((w) => w.id === opening.wallId);
  if (!wall) {
    return '';
  }
  const pos = getOpeningPos(opening, wall);
  const dir = wallDirection(wall);
  const half = opening.width / 2;
  const p1 = {
    x: pos.x - dir.dx * half,
    y: pos.y - dir.dy * half,
  };
  const p2 = {
    x: pos.x + dir.dx * half,
    y: pos.y + dir.dy * half,
  };

  if (opening.type === 'window') {
    const t = wall.thickness / 2 + 2;
    const perpX = -dir.dy;
    const perpY = dir.dx;
    const outer = [
      { x: p1.x + perpX * t, y: p1.y + perpY * t },
      { x: p2.x + perpX * t, y: p2.y + perpY * t },
      { x: p2.x - perpX * t, y: p2.y - perpY * t },
      { x: p1.x - perpX * t, y: p1.y - perpY * t },
    ]
      .map((p) => `${p.x},${p.y}`)
      .join(' ');
    const midLine = `<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${SKY_BLUE}" stroke-width="1"/>`;
    return (
      `<polygon points="${outer}" fill="${SKY_BLUE}" fill-opacity="0.3" stroke="${SKY_BLUE}" stroke-width="1"/>` +
      midLine
    );
  }

  const angle = opening.swingAngle ?? Math.PI / 2;
  const sweepDir = angle >= 0 ? 1 : 0;
  const r = opening.width;
  const hinge = p1;
  const arcEnd = {
    x: hinge.x + dir.dx * r * Math.cos(Math.abs(angle)) + -dir.dy * r * Math.sin(Math.abs(angle)) * -1,
    y: hinge.y + dir.dy * r * Math.cos(Math.abs(angle)) + dir.dx * r * Math.sin(Math.abs(angle)) * -1,
  };
  const lineClosed = `<line x1="${hinge.x}" y1="${hinge.y}" x2="${p2.x}" y2="${p2.y}" stroke="${SKY_BLUE}" stroke-width="2"/>`;
  const arc = `<path d="M ${p2.x} ${p2.y} A ${r} ${r} 0 0 ${sweepDir} ${arcEnd.x} ${arcEnd.y}" fill="none" stroke="${SKY_BLUE}" stroke-width="1" stroke-dasharray="4,2"/>`;
  const hingeMark = `<circle cx="${hinge.x}" cy="${hinge.y}" r="2" fill="${SKY_BLUE}"/>`;
  return lineClosed + arc + hingeMark;
}

function renderFurniture(f: Furniture): string {
  const cx = f.pos.x;
  const cy = f.pos.y;
  const rad = (f.rotation * Math.PI) / 180;
  const transform = `rotate(${f.rotation} ${cx} ${cy})`;
  const x = cx - f.size.w / 2;
  const y = cy - f.size.h / 2;
  const rect = `<rect x="${x}" y="${y}" width="${f.size.w}" height="${f.size.h}" fill="${f.color}" fill-opacity="0.5" stroke="${f.color}" stroke-width="1" transform="${transform}"/>`;
  const labelX = cx;
  const labelY = cy + 4;
  const label = `<text x="${labelX}" y="${labelY}" font-family="Arial" font-size="10" fill="#333" text-anchor="middle" dominant-baseline="middle" transform="${transform}">${esc(
    f.name
  )}</text>`;
  return rect + label;
}

function renderDimension(d: Dimension): string {
  const value = d.text ? parseFloat(d.text) : undefined;
  const data = computeDimension(d.start, d.end, d.offset, value);
  const polyPts = data.polylinePoints.map((p) => `${p.x},${p.y}`).join(' ');
  const a1 = data.arrow1.map((p) => `${p.x},${p.y}`).join(' ');
  const a2 = data.arrow2.map((p) => `${p.x},${p.y}`).join(' ');
  const polyline = `<polyline points="${polyPts}" fill="none" stroke="${DIMENSION_COLOR}" stroke-width="1"/>`;
  const arrow1 = `<polygon points="${a1}" fill="${DIMENSION_COLOR}"/>`;
  const arrow2 = `<polygon points="${a2}" fill="${DIMENSION_COLOR}"/>`;
  const textAngleDeg = (data.textAngle * 180) / Math.PI;
  const text = `<text x="${data.textPos.x}" y="${data.textPos.y}" font-family="Arial" font-size="11" fill="${DIMENSION_COLOR}" text-anchor="middle" dominant-baseline="middle" transform="rotate(${textAngleDeg} ${data.textPos.x} ${data.textPos.y})">${esc(
    data.text
  )}</text>`;
  return polyline + arrow1 + arrow2 + text;
}

export function exportToSVG(scheme: Scheme, opts: Partial<ExportOptions> = {}): string {
  const defaultOpts: ExportOptions = {
    includeAnnotations: true,
    includeFurniture: true,
    includeGrid: false,
    transparentBg: false,
    scale: 1,
  };
  const options = { ...defaultOpts, ...opts };

  const allPts = collectAllPoints(scheme);
  const aabb = computeAABB(allPts);
  const viewBox = {
    x: aabb.minX - PADDING,
    y: aabb.minY - PADDING,
    w: aabb.maxX - aabb.minX + PADDING * 2,
    h: aabb.maxY - aabb.minY + PADDING * 2,
  };

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}" width="${viewBox.w * options.scale}" height="${viewBox.h * options.scale}">`
  );

  parts.push(`<defs>
    <pattern id="coralHatch" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(45)">
      <rect width="8" height="8" fill="#FFE4E1"/>
      <line x1="0" y1="0" x2="0" y2="8" stroke="${CORAL}" stroke-width="2"/>
    </pattern>
  </defs>`);

  if (!options.transparentBg) {
    parts.push(
      `<rect x="${viewBox.x}" y="${viewBox.y}" width="${viewBox.w}" height="${viewBox.h}" fill="#FFFFFF"/>`
    );
  }

  if (options.includeGrid) {
    const gridSize = scheme.settings?.gridSize ?? 50;
    parts.push(renderGrid(viewBox.x, viewBox.y, viewBox.x + viewBox.w, viewBox.y + viewBox.h, gridSize));
  }

  for (const r of getRooms(scheme)) {
    parts.push(renderRoom(r));
  }

  for (const w of getWalls(scheme)) {
    parts.push(renderWall(w));
  }

  for (const o of getOpenings(scheme)) {
    parts.push(renderOpening(o, scheme));
  }

  if (options.includeFurniture) {
    for (const f of getFurniture(scheme)) {
      parts.push(renderFurniture(f));
    }
  }

  if (options.includeAnnotations) {
    for (const d of getDimensions(scheme)) {
      parts.push(renderDimension(d));
    }
  }

  parts.push('</svg>');
  return parts.join('');
}
