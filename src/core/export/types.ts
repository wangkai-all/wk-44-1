export interface ExportOptions {
  includeAnnotations: boolean;
  includeFurniture: boolean;
  includeGrid: boolean;
  transparentBg: boolean;
  scale: number;
}

export interface ImportResult {
  walls: Array<{
    start: { x: number; y: number };
    end: { x: number; y: number };
    thickness: number;
  }>;
  furniture: Array<{
    type: string;
    pos: { x: number; y: number };
    size: { w: number; h: number };
    rotation: number;
    color: string;
    name: string;
  }>;
  warnings: string[];
  errors: string[];
}
