import { useMemo } from 'react';
import {
  CheckCircle2,
  Home,
  Layers,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  Sunrise,
  X,
} from 'lucide-react';
import { MASTERPLAN, useAppStore } from '../../store/useAppStore';
import type { PlotFilter } from '../../types/masterplan';

export function PlotDirectory() {
  const isOpen = useAppStore((s) => s.isDirectoryOpen);
  const setDirectoryOpen = useAppStore((s) => s.setDirectoryOpen);
  const searchQuery = useAppStore((s) => s.searchQuery);
  const setSearchQuery = useAppStore((s) => s.setSearchQuery);
  const plotFilter = useAppStore((s) => s.plotFilter);
  const setPlotFilter = useAppStore((s) => s.setPlotFilter);
  const selectedPlotId = useAppStore((s) => s.selectedPlotId);
  const setSelectedPlot = useAppStore((s) => s.setSelectedPlot);
  const overlays = useAppStore((s) => s.overlays);
  const toggleOverlay = useAppStore((s) => s.toggleOverlay);
  const setSurfaceStyle = useAppStore((s) => s.setSurfaceStyle);
  const lightingMode = useAppStore((s) => s.lightingMode);
  const setLightingMode = useAppStore((s) => s.setLightingMode);
  const setVerificationOpen = useAppStore((s) => s.setVerificationOpen);

  const filteredPlots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MASTERPLAN.plots.filter((p) => {
      if (plotFilter === 'east' && p.side !== 'east') return false;
      if (plotFilter === 'west' && p.side !== 'west') return false;
      if (plotFilter === 'standard' && p.isIrregular) return false;
      if (plotFilter === 'irregular' && !p.isIrregular) return false;
      if (plotFilter === 'houses' && !p.associatedBuilding) return false;
      if (!q) return true;
      const isPureNum = /^\d+$/.test(q);
      if (isPureNum) {
        return (
          String(p.plotNumber) === q ||
          String(p.plotNumber).padStart(2, '0') === q ||
          String(p.plotNumber).startsWith(q)
        );
      }
      return (
        p.label.toLowerCase().includes(q) ||
        p.dimensionsLabel.toLowerCase().includes(q) ||
        (p.associatedBuildingStyle?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [searchQuery, plotFilter]);

  if (!isOpen) return null;

  const filters: { id: PlotFilter; label: string }[] = [
    { id: 'all', label: 'All (58)' },
    { id: 'east', label: 'East (31)' },
    { id: 'west', label: 'West (27)' },
    { id: 'irregular', label: 'Corner' },
    { id: 'houses', label: 'Demo Houses' },
  ];

  return (
    <aside className="fixed left-3 top-[68px] bottom-20 z-30 flex w-[calc(100vw-24px)] max-w-[310px] flex-col rounded-2xl glass-panel overflow-hidden sm:left-5 sm:top-[76px] sm:bottom-5">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-gold-300 leading-none">
            Masterplan Explorer
          </h2>
          <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-ivory-200/60">
            Gat No. 41 (Part) • Koyali, Pune
          </p>
        </div>
        <button
          onClick={() => setDirectoryOpen(false)}
          className="rounded-full p-1.5 text-ivory-200/70 hover:bg-white/10 hover:text-white transition"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Mobile Lighting Selector */}
      <div className="flex items-center gap-1 border-b border-white/10 px-4 py-2 lg:hidden">
        <span className="mr-auto text-[10px] uppercase tracking-widest text-ivory-200/60">Lighting</span>
        {[
          { mode: 'day' as const, icon: <Sun className="w-3.5 h-3.5" />, label: 'Day' },
          { mode: 'golden' as const, icon: <Sunrise className="w-3.5 h-3.5" />, label: 'Gold' },
          { mode: 'night' as const, icon: <Moon className="w-3.5 h-3.5" />, label: 'Night' },
        ].map((li) => (
          <button
            key={li.mode}
            onClick={() => setLightingMode(li.mode)}
            className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
              lightingMode === li.mode
                ? 'bg-gold-400 text-forest-950'
                : 'bg-white/5 text-ivory-200/80'
            }`}
          >
            {li.icon}
            {li.label}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="px-3.5 pt-3 pb-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gold-300/70" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search plot number (e.g. 15, 45)..."
            className="w-full rounded-xl border border-white/15 bg-black/30 py-2 pl-9 pr-3 text-xs text-ivory-50 placeholder-ivory-200/45 outline-none focus:border-gold-400/60"
          />
        </div>
        {/* Filter Pills */}
        <div className="mt-2.5 flex flex-wrap gap-1">
          {filters.map((f) => (
            <button
              key={f.id}
              onClick={() => setPlotFilter(f.id)}
              className={`rounded-full px-2.5 py-1 text-[10px] font-medium transition ${
                plotFilter === f.id
                  ? 'bg-gold-400 text-forest-950'
                  : 'bg-white/8 text-ivory-200/75 hover:bg-white/15'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Plot List */}
      <div className="koyali-scroll flex-1 overflow-y-auto px-3 py-1 space-y-1">
        {filteredPlots.map((plot) => {
          const active = selectedPlotId === plot.id;
          return (
            <button
              key={plot.id}
              onClick={() => {
                setSelectedPlot(plot.id, true);
                if (window.innerWidth < 640) setDirectoryOpen(false);
              }}
              className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-left transition ${
                active
                  ? 'border border-gold-400/70 bg-gold-400/18 text-ivory-50'
                  : 'border border-transparent bg-white/[0.03] text-ivory-100/85 hover:bg-white/[0.08]'
              }`}
            >
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold">{plot.label}</span>
                  {plot.associatedBuilding && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-gold-400/20 px-1.5 py-0.5 text-[9px] font-medium text-gold-300">
                      <Home className="w-2.5 h-2.5" /> Demo
                    </span>
                  )}
                  {plot.isIrregular && (
                    <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] text-emerald-300">
                      Corner
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-[10px] text-ivory-200/60">
                  {plot.dimensionsLabel} • {plot.side === 'east' ? 'East Row' : 'West Row'}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] font-semibold text-gold-300">
                  {Math.round(plot.areaSqFt).toLocaleString()}
                </div>
                <div className="text-[9px] text-ivory-200/50">sq.ft. net</div>
              </div>
            </button>
          );
        })}
        {filteredPlots.length === 0 && (
          <div className="py-8 text-center text-xs text-ivory-200/50">
            No plots match "{searchQuery}".
          </div>
        )}
      </div>

      {/* Overlay Layer Controls */}
      <div className="border-t border-white/10 bg-black/25 px-3.5 py-3 space-y-2">
        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-300/90">
          <Layers className="w-3.5 h-3.5" />
          Map Overlays
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {[
            { key: 'plotNumbers' as const, label: 'Plot Numbers' },
            { key: 'dimensions' as const, label: 'Dimensions' },
            { key: 'areas' as const, label: 'Area Labels' },
            { key: 'boundaries' as const, label: 'Boundaries' },
            { key: 'infrastructure' as const, label: 'Infra / DP' },
          ].map((item) => (
            <button
              key={item.key}
              onClick={() => toggleOverlay(item.key)}
              className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[10px] font-medium transition ${
                overlays[item.key]
                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                  : 'bg-white/5 text-ivory-200/55 border border-transparent hover:bg-white/10'
              }`}
            >
              <CheckCircle2 className={`w-3 h-3 ${overlays[item.key] ? 'opacity-100' : 'opacity-25'}`} />
              {item.label}
            </button>
          ))}
          <button
            onClick={() =>
              setSurfaceStyle(overlays.surfaceStyle === 'alternating' ? 'grass' : 'alternating')
            }
            className="flex items-center justify-center rounded-lg border border-gold-400/35 bg-gold-400/12 px-2 py-1.5 text-[10px] font-medium text-gold-300 hover:bg-gold-400/20 transition"
          >
            {overlays.surfaceStyle === 'alternating' ? 'Alt. Pads' : 'All Lawn'}
          </button>
        </div>

        {/* Geometry Verification Report Trigger */}
        <button
          onClick={() => setVerificationOpen(true)}
          className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-xl border border-gold-400/30 bg-white/5 py-1.5 text-[11px] font-medium text-ivory-100 hover:border-gold-400/70 hover:text-gold-300 transition"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-gold-400" />
          PDF Geometry Verification Report
        </button>
      </div>
    </aside>
  );
}
