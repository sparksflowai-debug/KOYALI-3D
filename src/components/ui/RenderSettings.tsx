import { softwareOnly } from '../../three/device';
import { useState } from 'react';
import { profiles, climate, Weather } from '../../three/profile';
import { useAppStore } from '../../store/useAppStore';
import { SlidersHorizontal } from 'lucide-react';
export function RenderSettings() {
  const [open, toggle] = useState(false);
  const q = useAppStore((s) => s.graphicsQuality),
    w = climate();
  return (
    <div className="relative pointer-events-auto">
      <button
        aria-expanded={open}
        title="Graphics and weather"
        onClick={() => toggle(!open)}
        className="glass-panel flex gap-2 rounded-full items-center px-3 py-2 text-xs"
      >
        <SlidersHorizontal size={15} />
        <span className="hidden sm:inline">{profiles[q].name}</span>
      </button>
      {open && (
        <section
          style={{
            position: 'fixed',
            top: 76,
            right: 16,
            width: 266,
            background: '#0e201df7',
            maxHeight: '74vh',
            overflow: 'auto',
          }}
          className="glass-panel rounded-2xl p-4 text-sm"
        >
          <button className="float-right" onClick={() => toggle(false)} aria-label="Close settings">
            ✕
          </button>
          <h2 className="text-gold-300 tracking-widest text-xs mb-4">SCENE SETTINGS</h2>
          {(['Graphics', 'Weather'] as const).map((k) => (
            <div key={k} className="mb-3">
              {k}
              <div className="flex flex-wrap gap-1 mt-2">
                {(k === 'Graphics' ? Object.keys(profiles) : ['Clear', 'Rain', 'Storm']).map((v) => (
                  <button
                    key={v}
                    onClick={() =>
                      k === 'Graphics'
                        ? useAppStore.getState().setGraphicsQuality(v as keyof typeof profiles)
                        : climate.setState({ weather: v as Weather })
                    }
                    className={
                      'rounded-full text-xs px-3 py-2 ' +
                      (v === q || v === w.weather ? 'bg-gold-400 text-forest-950' : 'bg-white/10')
                    }
                  >
                    {k === 'Graphics' ? profiles[v as keyof typeof profiles].name : v}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className="flex gap-3 mb-4">
            {(['day', 'golden', 'night'] as const).map((v) => (
              <button
                key={v}
                className="capitalize text-gold-300"
                onClick={() => useAppStore.getState().setLightingMode(v)}
              >
                {v}
              </button>
            ))}
          </div>
          <label className="block">
            <input type="checkbox" checked={w.cycle} onChange={() => climate.setState({ cycle: !w.cycle })} />{' '}
            Cycle sunlight
          </label>
          {softwareOnly ? (
            <p className="mt-2 text-xs">Software 3D · simplified lighting</p>
          ) : (
            <label className="block mt-2">
              <input
                type="checkbox"
                checked={w.adaptive}
                onChange={() => climate.setState({ adaptive: !w.adaptive })}
              />{' '}
              Adaptive resolution
            </label>
          )}
        </section>
      )}
    </div>
  );
}
