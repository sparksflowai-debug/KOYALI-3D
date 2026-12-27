import { useMemo } from 'react';
import { MASTERPLAN, useAppStore } from '../../store/useAppStore';

export function MiniMapAndCompass() {
  const selectedPlotId = useAppStore((s) => s.selectedPlotId);
  const setSelectedPlot = useAppStore((s) => s.setSelectedPlot);
  const cameraTelemetry = useAppStore((s) => s.cameraTelemetry);
  const navigationMode = useAppStore((s) => s.navigationMode);

  const bounds = useMemo(() => {
    const pts = MASTERPLAN.outerBoundary;
    const minX = Math.min(...pts.map((p) => p[0])) - 14;
    const maxX = Math.max(...pts.map((p) => p[0])) + 14;
    const minZ = Math.min(...pts.map((p) => p[1])) - 14;
    const maxZ = Math.max(...pts.map((p) => p[1])) + 20;
    return { minX, maxX, minZ, maxZ, w: maxX - minX, h: maxZ - minZ };
  }, []);

  const toPts = (poly: [number, number][]) =>
    poly.map(([x, z]) => `${(x - bounds.minX).toFixed(1)},${(z - bounds.minZ).toFixed(1)}`).join(' ');

  const camX = Math.max(2, Math.min(bounds.w - 2, cameraTelemetry.x - bounds.minX));
  const camZ = Math.max(2, Math.min(bounds.h - 2, cameraTelemetry.z - bounds.minZ));
  const compassDeg = (cameraTelemetry.yawRad * 180) / Math.PI;

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-20 hidden flex-col items-end gap-2.5 sm:flex">
      {/* Live Rotating Compass */}
      <div className="pointer-events-auto glass-panel flex h-12 w-12 items-center justify-center rounded-full">
        <div
          className="relative h-9 w-9 rounded-full border border-white/15 flex items-center justify-center transition-transform duration-100"
          style={{ transform: `rotate(${-compassDeg}deg)` }}
        >
          <span className="absolute -top-1 text-[8px] font-bold text-gold-300">N</span>
          <span className="absolute -bottom-1 text-[7px] text-ivory-200/50">S</span>
          <div className="w-0 h-0 border-l-[4px] border-r-[4px] border-b-[11px] border-l-transparent border-r-transparent border-b-gold-400 -translate-y-1.5" />
          <div className="absolute w-0 h-0 border-l-[3.5px] border-r-[3.5px] border-t-[9px] border-l-transparent border-r-transparent border-t-ivory-200/40 translate-y-1.5" />
        </div>
      </div>

      {/* Live Interactive SVG Mini-Map (hide while Property Details panel is open so nothing overlaps) */}
      {navigationMode !== 'tour' && !selectedPlotId && (
        <div className="pointer-events-auto glass-panel rounded-2xl p-2 w-[118px]">
          <div className="mb-1 flex items-center justify-between px-1">
            <span className="text-[8px] font-semibold uppercase tracking-[0.18em] text-gold-300">
              Key Map
            </span>
            <span className="text-[8px] text-ivory-200/50">N↑</span>
          </div>
          <svg
            viewBox={`0 0 ${bounds.w} ${bounds.h}`}
            className="w-full h-auto rounded-lg bg-forest-950/90"
          >
            <polygon
              points={toPts(MASTERPLAN.outerBoundary)}
              fill="#172c21"
              stroke="#d4af37"
              strokeWidth="0.9"
            />
            <polygon points={toPts(MASTERPLAN.roadPolygon)} fill="#3b4248" />
            {MASTERPLAN.plots.map((plot) => {
              const active = selectedPlotId === plot.id;
              return (
                <polygon
                  key={plot.id}
                  points={toPts(plot.polygon)}
                  fill={
                    active
                      ? '#ebd18a'
                      : plot.associatedBuilding
                      ? '#8f6f2e'
                      : plot.plotNumber % 2 === 0
                      ? '#2f6a3f'
                      : '#5e734c'
                  }
                  stroke="#0f1f18"
                  strokeWidth="0.35"
                  className="cursor-pointer transition-colors hover:fill-gold-300"
                  onClick={() => setSelectedPlot(plot.id, true)}
                />
              );
            })}
            {/* Live camera position marker & facing arrow */}
            <g transform={`translate(${camX}, ${camZ}) rotate(${compassDeg})`}>
              <polygon points="0,-10 5,4 -5,4" fill="rgba(235,209,138,0.45)" />
              <circle r="3.4" fill="#d4af37" stroke="#0a1410" strokeWidth="1.2" />
            </g>
          </svg>
        </div>
      )}
    </div>
  );
}
