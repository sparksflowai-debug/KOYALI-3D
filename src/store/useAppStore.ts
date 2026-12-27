import { create } from 'zustand';
import masterplanJson from '../data/koyali_plots.json';
import type {
  GraphicsQuality,
  LightingMode,
  MasterplanData,
  NavigationMode,
  PlotData,
  PlotFilter,
  PlotSurfaceStyle,
} from '../types/masterplan';

export const MASTERPLAN = masterplanJson as unknown as MasterplanData;

export interface OverlayToggles {
  plotNumbers: boolean;
  dimensions: boolean;
  areas: boolean;
  boundaries: boolean;
  infrastructure: boolean;
  surfaceStyle: PlotSurfaceStyle;
}

export interface CameraTelemetry {
  x: number;
  y: number;
  z: number;
  yawRad: number;
}

interface AppState {
  selectedPlotId: string | null;
  hoveredPlotId: string | null;
  navigationMode: NavigationMode;
  lightingMode: LightingMode;
  graphicsQuality: GraphicsQuality;
  overlays: OverlayToggles;
  plotFilter: PlotFilter;
  searchQuery: string;
  isDirectoryOpen: boolean;
  isEnquiryOpen: boolean;
  isVerificationOpen: boolean;
  isTourPlaying: boolean;
  tourProgress: number;
  walkSpeed: number;
  resetCounter: number;
  walkTargetPlotId: string | null;
  cameraTelemetry: CameraTelemetry;
  sceneLoaded: boolean;

  setSelectedPlot: (plotId: string | null, focus?: boolean) => void;
  setHoveredPlot: (plotId: string | null) => void;
  setNavigationMode: (mode: NavigationMode) => void;
  setLightingMode: (mode: LightingMode) => void;
  setGraphicsQuality: (q: GraphicsQuality) => void;
  toggleOverlay: (key: keyof Omit<OverlayToggles, 'surfaceStyle'>) => void;
  setSurfaceStyle: (style: PlotSurfaceStyle) => void;
  setPlotFilter: (filter: PlotFilter) => void;
  setSearchQuery: (q: string) => void;
  setDirectoryOpen: (open: boolean) => void;
  setEnquiryOpen: (open: boolean) => void;
  setVerificationOpen: (open: boolean) => void;
  setTourPlaying: (playing: boolean) => void;
  setTourProgress: (p: number) => void;
  setWalkSpeed: (s: number) => void;
  triggerResetCamera: () => void;
  walkToPlot: (plotId: string) => void;
  clearWalkTarget: () => void;
  setCameraTelemetry: (t: CameraTelemetry) => void;
  setSceneLoaded: (loaded: boolean) => void;
  getPlotById: (id: string | null) => PlotData | undefined;
}

// Detect reasonable initial quality preset for mobile vs desktop
const detectDefaultQuality = (): GraphicsQuality => {
  if (typeof window === 'undefined') return 'balanced';
  const isSmall = window.innerWidth < 768;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
  if (isSmall || (mem && mem <= 4)) return 'performance';
  return 'balanced';
};

export const useAppStore = create<AppState>((set, get) => ({
  selectedPlotId: null,
  hoveredPlotId: null,
  navigationMode: 'aerial',
  lightingMode: 'golden',
  graphicsQuality: detectDefaultQuality(),
  overlays: {
    plotNumbers: true,
    dimensions: true,
    areas: false,
    boundaries: true,
    infrastructure: true,
    surfaceStyle: 'alternating',
  },
  plotFilter: 'all',
  searchQuery: '',
  isDirectoryOpen: false,
  isEnquiryOpen: false,
  isVerificationOpen: false,
  isTourPlaying: true,
  tourProgress: 0,
  walkSpeed: 7.5,
  resetCounter: 0,
  walkTargetPlotId: null,
  cameraTelemetry: { x: -45, y: 58, z: 145, yawRad: 0 },
  sceneLoaded: false,

  setSelectedPlot: (plotId, focus = true) =>
    set((state) => ({
      selectedPlotId: plotId,
      navigationMode: plotId && focus ? 'focus' : plotId ? state.navigationMode : state.navigationMode === 'focus' ? 'aerial' : state.navigationMode,
    })),

  setHoveredPlot: (plotId) => set({ hoveredPlotId: plotId }),

  setNavigationMode: (mode) =>
    set((state) => ({
      navigationMode: mode,
      isTourPlaying: mode === 'tour' ? true : state.isTourPlaying,
      tourProgress: mode === 'tour' ? 0 : state.tourProgress,
    })),

  setLightingMode: (mode) => set({ lightingMode: mode }),
  setGraphicsQuality: (q) => set({ graphicsQuality: q }),

  toggleOverlay: (key) =>
    set((state) => ({
      overlays: { ...state.overlays, [key]: !state.overlays[key] },
    })),

  setSurfaceStyle: (style) =>
    set((state) => ({
      overlays: { ...state.overlays, surfaceStyle: style },
    })),

  setPlotFilter: (filter) => set({ plotFilter: filter }),
  setSearchQuery: (q) => set({ searchQuery: q }),
  setDirectoryOpen: (open) => set({ isDirectoryOpen: open }),
  setEnquiryOpen: (open) => set({ isEnquiryOpen: open }),
  setVerificationOpen: (open) => set({ isVerificationOpen: open }),
  setTourPlaying: (playing) => set({ isTourPlaying: playing }),
  setTourProgress: (p) => set({ tourProgress: p }),
  setWalkSpeed: (s) => set({ walkSpeed: s }),
  triggerResetCamera: () =>
    set((state) => ({
      resetCounter: state.resetCounter + 1,
      navigationMode: 'aerial',
      selectedPlotId: null,
    })),
  walkToPlot: (plotId) =>
    set({
      selectedPlotId: plotId,
      navigationMode: 'walk',
      walkTargetPlotId: plotId,
    }),
  clearWalkTarget: () => set({ walkTargetPlotId: null }),
  setCameraTelemetry: (t) => set({ cameraTelemetry: t }),
  setSceneLoaded: (loaded) => set({ sceneLoaded: loaded }),
  getPlotById: (id) => (id ? MASTERPLAN.plots.find((p) => p.id === id) : undefined),
}));

// Shared mobile joystick input ref (outside React render loop for 60fps perf)
export const virtualInput = {
  moveX: 0,
  moveY: 0,
  lookDeltaX: 0,
  lookDeltaY: 0,
};
