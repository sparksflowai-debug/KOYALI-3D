import { FormEvent, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Footprints,
  Map,
  Pause,
  Play,
  ShieldCheck,
  Video,
  X,
} from 'lucide-react';
import { MASTERPLAN, useAppStore, virtualInput } from '../../store/useAppStore';
import type { NavigationMode } from '../../types/masterplan';

/** Mobile touch virtual joystick & look control for Walkthrough mode */
function MobileWalkJoystick() {
  const knobRef = useRef<HTMLDivElement>(null);
  const originRef = useRef<{ x: number; y: number } | null>(null);
  const lookRef = useRef<{ x: number; y: number } | null>(null);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-30 flex items-end justify-between px-5 sm:hidden">
      {/* Left Movement Joystick */}
      <div
        className="pointer-events-auto relative flex h-24 w-24 touch-none items-center justify-center rounded-full border border-gold-400/45 bg-forest-950/60 backdrop-blur-md"
        onTouchStart={(e) => {
          const t = e.touches[0];
          originRef.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchMove={(e) => {
          if (!originRef.current || !knobRef.current) return;
          const t = e.touches[0];
          const dx = Math.max(-32, Math.min(32, t.clientX - originRef.current.x));
          const dy = Math.max(-32, Math.min(32, t.clientY - originRef.current.y));
          knobRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
          virtualInput.moveX = dx / 32;
          virtualInput.moveY = -dy / 32;
        }}
        onTouchEnd={() => {
          originRef.current = null;
          if (knobRef.current) knobRef.current.style.transform = 'translate(0, 0)';
          virtualInput.moveX = 0;
          virtualInput.moveY = 0;
        }}
      >
        <div
          ref={knobRef}
          className="h-10 w-10 rounded-full bg-gold-400/85 shadow-lg transition-transform duration-75"
        />
      </div>

      {/* Right Look Drag Pad */}
      <div
        className="pointer-events-auto flex h-24 w-24 touch-none items-center justify-center rounded-full border border-white/25 bg-forest-950/50 text-[9px] font-medium uppercase tracking-widest text-ivory-200/70 backdrop-blur-md"
        onTouchStart={(e) => {
          const t = e.touches[0];
          lookRef.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchMove={(e) => {
          if (!lookRef.current) return;
          const t = e.touches[0];
          virtualInput.lookDeltaX += t.clientX - lookRef.current.x;
          virtualInput.lookDeltaY += t.clientY - lookRef.current.y;
          lookRef.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={() => {
          lookRef.current = null;
        }}
      >
        Look
      </div>
    </div>
  );
}

export function ModalsAndHUD() {
  const navigationMode = useAppStore((s) => s.navigationMode);
  const setNavigationMode = useAppStore((s) => s.setNavigationMode);
  const isTourPlaying = useAppStore((s) => s.isTourPlaying);
  const setTourPlaying = useAppStore((s) => s.setTourPlaying);
  const tourProgress = useAppStore((s) => s.tourProgress);
  const walkSpeed = useAppStore((s) => s.walkSpeed);
  const setWalkSpeed = useAppStore((s) => s.setWalkSpeed);
  const hoveredPlotId = useAppStore((s) => s.hoveredPlotId);
  const selectedPlotId = useAppStore((s) => s.selectedPlotId);
  const getPlotById = useAppStore((s) => s.getPlotById);
  const isEnquiryOpen = useAppStore((s) => s.isEnquiryOpen);
  const setEnquiryOpen = useAppStore((s) => s.setEnquiryOpen);
  const isVerificationOpen = useAppStore((s) => s.isVerificationOpen);
  const setVerificationOpen = useAppStore((s) => s.setVerificationOpen);
  const isDirectoryOpen = useAppStore((s) => s.isDirectoryOpen);
  const sceneLoaded = useAppStore((s) => s.sceneLoaded);

  const [formSubmitted, setFormSubmitted] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const hoveredPlot = hoveredPlotId ? getPlotById(hoveredPlotId) : undefined;
  const selectedPlot = selectedPlotId ? getPlotById(selectedPlotId) : undefined;

  const handleEnquirySubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    setFormSubmitted(true);
  };

  const resetEnquiry = () => {
    setFormSubmitted(false);
    setEnquiryOpen(false);
    setName('');
    setPhone('');
    setEmail('');
    setMessage('');
  };

  const mobileNavItems: { mode: NavigationMode; label: string; icon: JSX.Element }[] = [
    { mode: 'aerial', label: 'Aerial', icon: <Eye className="w-4 h-4" /> },
    { mode: 'walk', label: 'Walk', icon: <Footprints className="w-4 h-4" /> },
    { mode: 'topdown', label: 'Plan', icon: <Map className="w-4 h-4" /> },
    { mode: 'tour', label: 'Tour', icon: <Video className="w-4 h-4" /> },
  ];

  return (
    <>
      {/* Subtle Hover Tooltip Chip */}
      {hoveredPlot && hoveredPlot.id !== selectedPlotId && navigationMode !== 'walk' && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-20 -translate-x-1/2 rounded-full glass-panel px-4 py-1.5 flex items-center gap-2.5 text-xs shadow-xl sm:bottom-6">
          <span className="font-bold text-gold-300">{hoveredPlot.label}</span>
          <span className="h-3 w-px bg-white/20" />
          <span className="text-ivory-100">{hoveredPlot.dimensionsLabel}</span>
          <span className="h-3 w-px bg-white/20" />
          <span className="text-ivory-200/80">
            {Math.round(hoveredPlot.areaSqFt).toLocaleString()} sq.ft.
          </span>
        </div>
      )}

      {/* Ground-Level Walkthrough HUD */}
      {navigationMode === 'walk' && (
        <>
          <MobileWalkJoystick />
          <div className="pointer-events-auto fixed bottom-4 left-1/2 z-30 -translate-x-1/2 glass-panel flex items-center gap-3 rounded-full px-4 py-2 text-[11px] sm:bottom-6">
            <span className="hidden sm:inline text-ivory-200/80">
              <strong className="text-gold-300">WASD / Arrows</strong> to walk •{' '}
              <strong className="text-gold-300">Drag</strong> to look
            </span>
            <span className="hidden sm:block h-3 w-px bg-white/20" />
            <label className="flex items-center gap-2 text-ivory-200/80">
              Speed
              <input
                type="range"
                min={3}
                max={14}
                step={0.5}
                value={walkSpeed}
                onChange={(e) => setWalkSpeed(Number(e.target.value))}
                className="w-20 accent-gold-400"
              />
            </label>
            <button
              onClick={() => setNavigationMode('aerial')}
              className="rounded-full bg-white/10 px-3 py-1 text-[10px] font-semibold text-ivory-50 hover:bg-gold-400 hover:text-forest-950 transition"
            >
              Exit Walk
            </button>
          </div>
        </>
      )}

      {/* Cinematic Tour Playback Bar */}
      {navigationMode === 'tour' && (
        <div className="pointer-events-auto fixed bottom-6 left-1/2 z-30 -translate-x-1/2 glass-panel flex items-center gap-3 rounded-full px-4 py-2.5 min-w-[260px]">
          <button
            onClick={() => setTourPlaying(!isTourPlaying)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-gold-400 text-forest-950 hover:bg-gold-300 transition"
            title={isTourPlaying ? 'Pause Tour' : 'Resume Tour'}
          >
            {isTourPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
          </button>
          <div className="flex-1">
            <div className="flex justify-between text-[10px] font-medium text-ivory-200/80 mb-1">
              <span>Cinematic Site Tour</span>
              <span className="text-gold-300">{Math.round(tourProgress * 100)}%</span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full bg-gold-400 transition-all duration-150"
                style={{ width: `${Math.round(tourProgress * 100)}%` }}
              />
            </div>
          </div>
          <button
            onClick={() => setNavigationMode('aerial')}
            className="rounded-full border border-white/20 px-3 py-1 text-[11px] font-medium text-ivory-100 hover:border-gold-400 hover:text-gold-300 transition"
          >
            Exit
          </button>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      {navigationMode !== 'tour' && (
        <nav className="pointer-events-auto fixed bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full glass-panel p-1 md:hidden">
          {mobileNavItems.map((item) => {
            const active =
              navigationMode === item.mode || (item.mode === 'aerial' && navigationMode === 'focus');
            return (
              <button
                key={item.mode}
                onClick={() => setNavigationMode(item.mode)}
                className={`flex items-center gap-1 rounded-full px-3 py-2 text-[11px] font-medium transition ${
                  active ? 'bg-gold-400 text-forest-950' : 'text-ivory-100/80'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            );
          })}
        </nav>
      )}

      {/* Subtle Bottom-Left Location Pill (Desktop, hidden while left drawer is open) */}
      {!isDirectoryOpen && (
        <div className="pointer-events-none fixed bottom-4 left-5 z-20 hidden items-center gap-2 rounded-full glass-panel-subtle px-3.5 py-1.5 text-[10px] text-ivory-200/80 sm:flex">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          <span>
            <strong className="text-ivory-50">Gat No. 41 (Part)</strong>, Village Koyali, Tal. Khed,
            Pune • 58 Verified Plots • Houses &amp; Gate are Conceptual
          </span>
        </div>
      )}

      {/* Enquiry Modal */}
      {isEnquiryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="glass-panel relative w-full max-w-md rounded-2xl p-6">
            <button
              onClick={resetEnquiry}
              className="absolute right-4 top-4 rounded-full p-1.5 text-ivory-200/60 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            {formSubmitted ? (
              <div className="py-6 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400 mb-3" />
                <h3 className="font-display text-3xl text-gold-300">Enquiry Captured</h3>
                <p className="mt-2 text-xs text-ivory-200/80 leading-relaxed">
                  Thank you, <strong>{name}</strong>. Your interest in{' '}
                  <strong>{selectedPlot ? selectedPlot.label : 'KOYALI Residential Plots'}</strong>{' '}
                  has been recorded in this interactive preview. Connect a CRM or email endpoint to
                  route live enquiries.
                </p>
                <button
                  onClick={resetEnquiry}
                  className="mt-6 rounded-full bg-gold-400 px-6 py-2 text-xs font-semibold text-forest-950 hover:bg-gold-300 transition"
                >
                  Back to 3D Masterplan
                </button>
              </div>
            ) : (
              <>
                <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-300">
                  Private Site Visit &amp; Plot Details
                </div>
                <h3 className="mt-1 font-display text-3xl font-bold text-ivory-50">
                  Enquire About {selectedPlot ? selectedPlot.label : 'KOYALI'}
                </h3>
                <p className="mt-1 text-xs text-ivory-200/65">
                  Pricing and live availability are shared on request. Demo form — no data is sent
                  externally.
                </p>
                <form onSubmit={handleEnquirySubmit} className="mt-4 space-y-3">
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full Name *"
                    className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-xs text-ivory-50 placeholder-ivory-200/45 outline-none focus:border-gold-400"
                  />
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone / WhatsApp Number *"
                    className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-xs text-ivory-50 placeholder-ivory-200/45 outline-none focus:border-gold-400"
                  />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email Address (Optional)"
                    className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-xs text-ivory-50 placeholder-ivory-200/45 outline-none focus:border-gold-400"
                  />
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      selectedPlot
                        ? `Interested in ${selectedPlot.label} (${selectedPlot.dimensionsLabel}, ${selectedPlot.areaSqFt.toFixed(0)} sq.ft. net)...`
                        : 'Tell us your preferred plot size or site visit date...'
                    }
                    className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-xs text-ivory-50 placeholder-ivory-200/45 outline-none focus:border-gold-400"
                  />
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-gold-400 py-2.5 text-xs font-semibold text-forest-950 hover:bg-gold-300 transition shadow-lg"
                  >
                    Submit Enquiry Request
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* Geometry Verification Report Modal */}
      {isVerificationOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="glass-panel relative w-full max-w-2xl max-h-[88vh] overflow-y-auto koyali-scroll rounded-2xl p-6">
            <button
              onClick={() => setVerificationOpen(false)}
              className="absolute right-4 top-4 rounded-full p-1.5 text-ivory-200/60 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-gold-300 text-xs font-semibold uppercase tracking-[0.2em]">
              <ShieldCheck className="h-4 w-4" />
              AutoCAD Vector Extraction Report
            </div>
            <h3 className="mt-1 font-display text-3xl font-bold text-ivory-50">
              KOYALI.SS.230-Model.pdf Verification
            </h3>
            <p className="mt-1 text-xs text-ivory-200/75 leading-relaxed">
              Every plot boundary, road edge, and site perimeter coordinate in this 3D scene was
              extracted directly from the raw integer vector stream of the AutoCAD PDF drawing
              (Scale 1:1000, calibrated at 11.2305 PDF units/ft → 1 ft = 0.3048 m).
            </p>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                <div className="text-[10px] text-ivory-200/55">Total Plots</div>
                <div className="mt-1 text-lg font-bold text-gold-300">
                  {MASTERPLAN.project.totalPlots}
                </div>
                <div className="text-[9px] text-ivory-200/60">31 East + 27 West</div>
              </div>
              <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                <div className="text-[10px] text-ivory-200/55">Outer Site Area</div>
                <div className="mt-1 text-lg font-bold text-ivory-50">
                  {MASTERPLAN.siteMetrics.outerBoundaryAreaAcres} ac
                </div>
                <div className="text-[9px] text-ivory-200/60">
                  {MASTERPLAN.siteMetrics.outerBoundaryAreaSqFt.toLocaleString()} sq.ft.
                </div>
              </div>
              <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                <div className="text-[10px] text-ivory-200/55">Central Road</div>
                <div className="mt-1 text-lg font-bold text-ivory-50">
                  {MASTERPLAN.siteMetrics.roadWidthFt} ft
                </div>
                <div className="text-[9px] text-ivory-200/60">
                  {MASTERPLAN.siteMetrics.roadLengthFt} ft long (no median)
                </div>
              </div>
              <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                <div className="text-[10px] text-ivory-200/55">Area Closure</div>
                <div className="mt-1 text-lg font-bold text-emerald-300">0.016%</div>
                <div className="text-[9px] text-ivory-200/60">Plots+Road vs Site</div>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-black/30 border border-white/10 p-3.5 text-xs space-y-1.5 text-ivory-200/85">
              <div>
                • <strong>Net vs Printed Drawing Area:</strong> Standard plots measure exactly{' '}
                <strong>25' × 36' = 900 sq.ft.</strong> (East) and{' '}
                <strong>30' × 45' = 1,350 sq.ft.</strong> (West). The PDF prints{' '}
                <strong>1,000.00</strong> and <strong>1,500.00 sq.ft.</strong> respectively — a
                uniform ~11.1% proportionate road/common area loading. Both figures are displayed in
                every plot panel.
              </div>
              <div>
                • <strong>Plots 57 &amp; 58 Note:</strong> Combined in one AutoCAD outer polyline in
                the PDF stream; split precisely along the printed <strong>24'-6"</strong> road &amp;
                rear dimension. Confirm final internal boundary with stamped DWG.
              </div>
              <div>
                • <strong>Road Median Check:</strong> Verified perpendicular road width is{' '}
                <strong>19.08 ft (5.82 m)</strong>, so no central divider median is placed.
              </div>
              <div>
                • <strong>3D Assets Disclosure:</strong> Blender was not installed in this build
                environment; all 6 conceptual houses, entrance gate, vehicles, streetlights, DP
                boxes, and alpha-cutout trees are constructed procedurally in Three.js with
                high-resolution canvas PBR maps.
              </div>
            </div>

            <div className="mt-4 overflow-hidden rounded-xl border border-gold-400/30 bg-[#0f1713] p-3 text-center">
              <div className="mb-2 text-[10px] uppercase tracking-widest text-gold-300">
                Extracted Vector Plan Overlay (North-Up)
              </div>
              <img
                src="/data/koyali_verification.svg"
                alt="Extracted Koyali vector masterplan verification overlay"
                className="mx-auto max-h-[300px] w-auto"
              />
            </div>
          </div>
        </div>
      )}

      {/* Smooth Cinematic Intro Loader */}
      <div
        className={`pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-forest-950 transition-opacity duration-700 ${
          sceneLoaded ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div className="font-display text-5xl font-bold tracking-[0.28em] text-gold-300 sm:text-6xl">
          KOYALI
        </div>
        <div className="mt-2 text-xs uppercase tracking-[0.32em] text-ivory-200/70">
          Loading Interactive 3D Masterplan
        </div>
        <div className="mt-6 h-0.5 w-44 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-gold-400" />
        </div>
      </div>
    </>
  );
}
