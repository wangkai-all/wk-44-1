import React, { useRef } from 'react';
import { TransformProvider, useTransform } from './TransformContext';
import { GridLayer } from './GridLayer';
import { RoomLayer } from './RoomLayer';
import { WallLayer } from './WallLayer';
import { OpeningLayer } from './OpeningLayer';
import { FurnitureLayer } from './FurnitureLayer';
import { DimensionLayer } from './DimensionLayer';
import { DrawingPreview } from './DrawingPreview';
import { SelectionHandles } from './SelectionHandles';
import { CanvasInteraction } from './CanvasInteraction';
import { useEditor } from '../../store/editorStore';

export const CanvasView: React.FC = () => {
  return (
    <div className="relative w-full h-full overflow-hidden bg-white">
      <TransformProvider>
        <CanvasContent />
      </TransformProvider>
    </div>
  );
};

const CanvasContent: React.FC = () => {
  const svgRef = useRef<SVGSVGElement>(null);
  const worldGroupRef = useRef<SVGGElement>(null);
  const { transform } = useTransform();
  const mouse = useEditor((s) => s.mouse);

  return (
    <>
      <svg
        ref={svgRef}
        className="w-full h-full block touch-none select-none"
        style={{ touchAction: 'none' }}
      >
        <defs>
          <pattern
            id="bearingPat"
            patternUnits="userSpaceOnUse"
            width="8"
            height="8"
            patternTransform="rotate(45)"
          >
            <rect width="8" height="8" fill="#EF4444" fillOpacity="0.85" />
            <line x1="0" y1="0" x2="0" y2="8" stroke="#FFFFFF" strokeWidth="2" />
          </pattern>
          <filter id="selectedGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feFlood floodColor="#E8833A" floodOpacity="0.6" result="color" />
            <feComposite in="color" in2="blur" operator="in" result="shadow" />
            <feMerge>
              <feMergeNode in="shadow" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <g
          ref={worldGroupRef}
          transform={`translate(${transform.x},${transform.y}) scale(${transform.scale})`}
        >
          <GridLayer />
          <RoomLayer />
          <WallLayer />
          <OpeningLayer />
          <FurnitureLayer />
          <DimensionLayer />
          <DrawingPreview />
          <SelectionHandles />
          <CanvasInteraction svgRef={svgRef} worldGroupRef={worldGroupRef} />
        </g>
      </svg>
      <div className="absolute bottom-3 right-3 bg-white/80 backdrop-blur px-3 py-1.5 text-xs rounded border border-slate-200 text-slate-600 font-mono shadow-sm">
        坐标: {mouse ? `${mouse.x.toFixed(0)}, ${mouse.y.toFixed(0)}` : '0, 0'} cm · 缩放:{' '}
        {(transform.scale * 100).toFixed(0)}%
      </div>
    </>
  );
};

export default CanvasView;
