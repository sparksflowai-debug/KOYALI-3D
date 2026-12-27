import { AlertTriangle, ArrowUpRight, Compass, Eye, Footprints, Home, Ruler, X } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

export function PropertyPanel() {
  const selectedPlotId = useAppStore((s) => s.selectedPlotId);
  const getPlotById = useAppStore((s) => s.getPlotById);
  const setSelectedPlot = useAppStore((s) => s.setSelectedPlot);
  const walkToPlot = useAppStore((s) => s.walkToPlot);
  const setEnquiryOpen = useAppStore((s) => s.setEnquiryOpen);

  const plot = getPlotById(selectedPlotId);
  if (!plot) return null;

  return (
    <aside className="fixed right-3 top-[68px] z-30 w-[calc(100vw-24px)] max-w-[330px] rounded-2xl glass-panel overflow-hidden sm:right-5 sm:top-[76px]">
      {/* Header */}
      <div className="relative bg-gradient-to-br from-forest-800 via-forest-900 to-black/70 px-5 py-4 border-b border-gold-400/25">
        <button
          onClick={() => setSelectedPlot(null, false)}
          title="Close Panel"
          className="absolute right-3 top-3 rounded-full p-1.5 text-ivory-200/70 hover:bg-white/10 hover:text-white transition"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-300">
          {plot.side === 'east' ? 'East Avenue Row' : 'West Avenue Row'}
          {plot.isIrregular ? ' • Corner Plot' : ''}
        </div>
        <h3 className="mt-1 font-display text-3xl font-bold text-ivory-50 leading-none">
          {plot.label}
        </h3>
        <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/30 px-2.5 py-0.5 text-[10px] font-medium text-ivory-100/90">
          {plot.associatedBuilding ? (
            <>
              <Home className="h-3 w-3 text-gold-400" />
              Conceptual Demo Residence
            </>
          ) : (
            'Vacant Residential Plot'
          )}
        </div>
      </div>

      {/* Specs Grid */}
      <div className="koyali-scroll max-h-[calc(100vh-260px)] overflow-y-auto p-4 space-y-3.5">
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3">
            <div className="text-[10px] uppercase tracking-wider text-ivory-200/55">Dimensions</div>
            <div className="mt-1 flex items-center gap-1 text-sm font-semibold text-ivory-50">
              <Ruler className="h-3.5 w-3.5 text-gold-400 shrink-0" />
              {plot.dimensionsLabel}
            </div>
            <div className="mt-0.5 text-[10px] text-ivory-200/55">
              {plot.frontageM.toFixed(2)}m × {plot.depthM.toFixed(2)}m
            </div>
          </div>

          <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3">
            <div className="text-[10px] uppercase tracking-wider text-ivory-200/55">Facing</div>
            <div className="mt-1 flex items-center gap-1 text-sm font-semibold text-ivory-50">
              <Compass className="h-3.5 w-3.5 text-gold-400 shrink-0" />
              {plot.facingCardinal}
            </div>
            <div className="mt-0.5 text-[10px] text-ivory-200/55">{plot.facingDirection}</div>
          </div>

          <div className="rounded-xl bg-gold-400/[0.08] border border-gold-400/30 p-3">
            <div className="text-[10px] uppercase tracking-wider text-gold-300/80">Net Plot Area</div>
            <div className="mt-1 text-base font-bold text-gold-300">
              {plot.areaSqFt.toLocaleString(undefined, { maximumFractionDigits: 1 })} sq.ft.
            </div>
            <div className="mt-0.5 text-[10px] text-ivory-200/70">
              {plot.areaSqM.toFixed(2)} sq.m. (PDF vector)
            </div>
          </div>

          <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3">
            <div className="text-[10px] uppercase tracking-wider text-ivory-200/55">
              Drawing Area*
            </div>
            <div className="mt-1 text-base font-bold text-ivory-50">
              {plot.drawingPrintedAreaSqFt.toLocaleString()} sq.ft.
            </div>
            <div className="mt-0.5 text-[10px] text-ivory-200/55">
              {plot.drawingPrintedAreaSqM.toFixed(1)} sq.m. (printed)
            </div>
          </div>
        </div>

        {/* Detail Rows */}
        <div className="rounded-xl bg-black/25 border border-white/10 divide-y divide-white/[0.07] text-xs">
          <div className="flex justify-between px-3 py-2">
            <span className="text-ivory-200/60">Road Access</span>
            <span className="font-medium text-ivory-50">
              Central Road ({plot.roadWidthFt.toFixed(1)} ft / {plot.roadWidthM.toFixed(1)} m)
            </span>
          </div>
          <div className="flex justify-between px-3 py-2">
            <span className="text-ivory-200/60">Availability</span>
            <span className="font-medium text-ivory-200">{plot.availabilityStatus}</span>
          </div>
          <div className="flex justify-between px-3 py-2">
            <span className="text-ivory-200/60">Price</span>
            <span className="font-medium text-gold-300">{plot.priceLabel}</span>
          </div>
          {plot.associatedBuildingStyle && (
            <div className="flex justify-between gap-3 px-3 py-2">
              <span className="text-ivory-200/60 shrink-0">Demo Concept</span>
              <span className="text-right font-medium text-emerald-300">
                {plot.associatedBuildingStyle}
              </span>
            </div>
          )}
        </div>

        {/* Honest Verification Notes */}
        <div className="rounded-xl border border-amber-400/25 bg-amber-500/[0.07] p-3 text-[10px] leading-relaxed text-amber-100/85">
          <div className="flex items-center gap-1.5 font-semibold text-amber-300 mb-1">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            Survey Verification Note
          </div>
          <p>
            *PDF prints {plot.drawingPrintedAreaSqFt.toLocaleString()} sq.ft. (incl. ~11.1%
            proportionate road/common loading over the {plot.areaSqFt.toFixed(1)} sq.ft. net
            polygon).{' '}
            {plot.isIrregular &&
              'Corner plot dimensions should be re-confirmed against the stamped DWG. '}
            {plot.associatedBuilding &&
              'Displayed house is a conceptual visualization only, subject to local building rules.'}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            onClick={() => setSelectedPlot(plot.id, true)}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/8 py-2.5 text-xs font-medium text-ivory-50 hover:bg-white/15 transition"
          >
            <Eye className="h-3.5 w-3.5 text-gold-400" />
            View Plot
          </button>
          <button
            onClick={() => walkToPlot(plot.id)}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 py-2.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25 transition"
          >
            <Footprints className="h-3.5 w-3.5" />
            Walk to Plot
          </button>
        </div>
        <button
          onClick={() => setEnquiryOpen(true)}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gold-400 py-2.5 text-xs font-semibold text-forest-950 hover:bg-gold-300 transition shadow-lg"
        >
          Enquire About {plot.label}
          <ArrowUpRight className="h-4 w-4" />
        </button>
      </div>
    </aside>
  );
}
