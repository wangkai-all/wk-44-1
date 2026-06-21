import type { Scheme } from '../types';
import type { ExportOptions } from './types';
import { exportToSVG } from './SvgExporter';

function parseViewBox(svg: string): { x: number; y: number; w: number; h: number } | null {
  const match = svg.match(/viewBox="([^"]+)"/);
  if (!match) return null;
  const parts = match[1].trim().split(/\s+/).map(Number);
  if (parts.length !== 4 || parts.some(isNaN)) return null;
  return { x: parts[0], y: parts[1], w: parts[2], h: parts[3] };
}

export async function exportToPNG(
  scheme: Scheme,
  opts: Partial<ExportOptions> = {}
): Promise<{ blob: Blob; url: string }> {
  const svg = exportToSVG(scheme, opts);
  const scale = opts.scale ?? 2;

  const viewBox = parseViewBox(svg);
  if (!viewBox) {
    throw new Error('无法解析 SVG viewBox');
  }

  const canvasW = Math.ceil(viewBox.w * scale);
  const canvasH = Math.ceil(viewBox.h * scale);

  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = canvasW;
        canvas.height = canvasH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          reject(new Error('无法获取 Canvas 2D 上下文'));
          return;
        }
        ctx.scale(scale, scale);
        ctx.drawImage(img, -viewBox.x, -viewBox.y);

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(url);
            if (!blob) {
              reject(new Error('Canvas toBlob 返回 null'));
              return;
            }
            const pngUrl = URL.createObjectURL(blob);
            resolve({ blob, url: pngUrl });
          },
          'image/png'
        );
      } catch (e) {
        URL.revokeObjectURL(url);
        reject(e);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('SVG 图片加载失败'));
    };
    img.src = url;
  });
}
