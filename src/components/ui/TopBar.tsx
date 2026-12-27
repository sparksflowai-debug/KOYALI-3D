import {RenderSettings} from './RenderSettings';
import {
  Compass,
  Eye,
  Footprints,
  Map,
  Maximize2,
  Minimize2,
  Moon,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Sunrise,
  Video,
} from 'lucide-react';
import { useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import type { GraphicsQuality, LightingMode, NavigationMode } from '../../types/masterplan';

export function TopBar() {
  const navigationMode = useAppStore((s) => s.navigationMode);
  const lightingMode = useAppStore((s) => s.lightingMode);
  const graphicsQuality = useAppStore((s) => s.graphicsQuality);
  const isDirectoryOpen = useAppStore((s) => s.isDirectoryOpen);
  const setNavigationMode = useAppStore((s) => s.setNavigationMode);
  const setLightingMode = useAppStore((s) => s.setLightingMode);
  const setGraphicsQuality = useAppStore((s) => s.setGraphicsQuality);
  const setDirectoryOpen = useAppStore((s) => s.setDirectoryOpen);
  const setEnquiryOpen = useAppStore((s) => s.setEnquiryOpen);
  const triggerResetCamera = useAppStore((s) => s.triggerResetCamera);

  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const navItems: { mode: NavigationMode; label: string; icon: JSX.Element }[] = [
    { mode: 'aerial', label: 'Aerial', icon: <Eye className="w-3.5 h-3.5" /> },
    { mode: 'walk', label: 'Walk', icon: <Footprints className="w-3.5 h-3.5" /> },
    { mode: 'topdown', label: 'Plan', icon: <Map className="w-3.5 h-3.5" /> },
    { mode: 'tour', label: 'Tour', icon: <Video className="w-3.5 h-3.5" /> },
  ];

  const lightItems: { mode: LightingMode; label: string; icon: JSX.Element }[] = [
    { mode: 'day', label: 'Day', icon: <Sun className="w-3.5 h-3.5" /> },
    { mode: 'golden', label: 'Golden', icon: <Sunrise className="w-3.5 h-3.5" /> },
    { mode: 'night', label: 'Night', icon: <Moon className="w-3.5 h-3.5" /> },
  ];

  return (
    <header className="pointer-events-none fixed top-0 left-0 right-0 z-30 flex items-center justify-between gap-2 px-3 py-3 sm:px-5 sm:py-4">
      {/* Brand Wordmark */}
      <div className="pointer-events-auto glass-panel flex shrink-0 items-center gap-2.5 rounded-full px-3.5 py-2 whitespace-nowrap">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gold-400/60 bg-forest-800 text-gold-300">
          <Compass className="h-4 w-4" />
        </div>
        <div className="leading-none">
          <div className="font-display text-base sm:text-lg font-bold tracking-[0.2em] text-ivory-50">
            KOYALI
          </div>
          <div className="hidden text-[9px] font-medium uppercase tracking-[0.2em] text-gold-300/90 lg:block">
            Premium Residential Plots
          </div>
        </div>
      </div>

      {/* Center Navigation Mode Bar (hidden on tiny screens; shown cleanly in bottom/mobile strip too) */}
      <nav className="pointer-events-auto glass-panel hidden items-center gap-1 rounded-full p-1 md:flex">
        {navItems.map((item) => {
          const active = navigationMode === item.mode || (item.mode === 'aerial' && navigationMode === 'focus');
          return (
            <button
              key={item.mode}
              onClick={() => setNavigationMode(item.mode)}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                active
                  ? 'bg-gold-400 text-forest-950 shadow'
                  : 'text-ivory-100/80 hover:bg-white/10 hover:text-ivory-50'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Right Utility Controls */}
      <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
        {/* Lighting Preset Switcher */}
        <div className="glass-panel hidden items-center gap-0.5 rounded-full p-1 md:flex whitespace-nowrap">
          {lightItems.map((li) => (
            <button
              key={li.mode}
              onClick={() => setLightingMode(li.mode)}
              title={`${li.label} Lighting`}
              className={`flex items-center gap-1 rounded-full px-2 py-1.5 text-[11px] font-medium transition xl:px-2.5 ${
                lightingMode === li.mode
                  ? 'bg-gold-400/90 text-forest-950'
                  : 'text-ivory-100/75 hover:bg-white/10 hover:text-ivory-50'
              }`}
            >
              {li.icon}
              <span className="hidden xl:inline">{li.label}</span>
            </button>
          ))}
        </div>

        <RenderSettings/>
        {/* Search / Directory Trigger */}
        <button
          onClick={() => setDirectoryOpen(!isDirectoryOpen)}
          title="Plot Directory & Layers"
          className={`glass-panel flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium transition whitespace-nowrap ${
            isDirectoryOpen
              ? 'border-gold-400 bg-gold-400/20 text-gold-300'
              : 'text-ivory-100 hover:border-gold-400/60'
          }`}
        >
          <Search className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Plots (58)</span>
          <SlidersHorizontal className="h-3 w-3 opacity-70 sm:hidden" />
        </button>

        {/* Reset Camera */}
        <button
          onClick={triggerResetCamera}
          title="Reset Camera View"
          className="glass-panel hidden rounded-full p-2 text-ivory-100/85 hover:border-gold-400/60 hover:text-gold-300 transition sm:block"
        >
          <RotateCcw className="h-4 w-4" />
        </button>

        {/* Fullscreen */}
        <button
          onClick={toggleFullscreen}
          title="Toggle Fullscreen"
          className="glass-panel hidden rounded-full p-2 text-ivory-100/85 hover:border-gold-400/60 hover:text-gold-300 transition md:block"
        >
          {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>

        {/* Primary CTA */}
        <button
          onClick={() => setEnquiryOpen(true)}
          className="rounded-full bg-gold-400 px-3.5 py-2 text-xs font-semibold text-forest-950 shadow-lg hover:bg-gold-300 transition sm:px-4"
        >
          Enquire
        </button>
      </div>
    </header>
  );
}
