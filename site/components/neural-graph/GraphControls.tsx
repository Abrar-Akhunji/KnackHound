'use client';

import { Focus, Minus, Orbit, Plus, RotateCcw, Share2, Tags } from 'lucide-react';
import { cn } from '@/lib/utils';

type GraphControlsProps = {
  zoom: number;
  onZoom: (value: number) => void;
  labels: boolean;
  onLabels: (value: boolean) => void;
  edges: boolean;
  onEdges: (value: boolean) => void;
  satellites: boolean;
  onSatellites: (value: boolean) => void;
  matched: number;
  total: number;
  onReset: () => void;
};

function ControlButton({
  active,
  label,
  onClick,
  children,
}: {
  active?: boolean;
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={active}
      className={cn(
        'inline-flex h-8 w-8 items-center justify-center rounded-lg border text-bone-muted transition',
        active
          ? 'border-white/25 bg-white/[0.1] text-white'
          : 'border-white/10 bg-black/30 hover:border-white/25 hover:text-white'
      )}
    >
      {children}
    </button>
  );
}

export function GraphControls({
  zoom,
  onZoom,
  labels,
  onLabels,
  edges,
  onEdges,
  satellites,
  onSatellites,
  matched,
  total,
  onReset,
}: GraphControlsProps) {
  return (
    <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-obsidian-950/70 p-2 backdrop-blur-xl">
      <div className="mr-1 hidden items-center gap-2 px-2 sm:flex">
        <Orbit className="h-3.5 w-3.5 text-bone-faint" />
        <span className="font-mono text-[10px] text-bone-faint">
          {matched}/{total}
        </span>
      </div>
      <ControlButton label="Zoom in" onClick={() => onZoom(Math.min(2.4, zoom + 0.15))}>
        <Plus className="h-3.5 w-3.5" />
      </ControlButton>
      <ControlButton label="Zoom out" onClick={() => onZoom(Math.max(0.55, zoom - 0.15))}>
        <Minus className="h-3.5 w-3.5" />
      </ControlButton>
      <ControlButton
        label="Reset view"
        onClick={() => {
          onZoom(1);
          onReset();
        }}
      >
        <RotateCcw className="h-3.5 w-3.5" />
      </ControlButton>
      <span className="mx-0.5 h-5 w-px bg-white/10" />
      <ControlButton label="Toggle labels" active={labels} onClick={() => onLabels(!labels)}>
        <Tags className="h-3.5 w-3.5" />
      </ControlButton>
      <ControlButton label="Toggle connections" active={edges} onClick={() => onEdges(!edges)}>
        <Share2 className="h-3.5 w-3.5" />
      </ControlButton>
      <ControlButton label="Toggle skill nodes" active={satellites} onClick={() => onSatellites(!satellites)}>
        <Focus className="h-3.5 w-3.5" />
      </ControlButton>
    </div>
  );
}
