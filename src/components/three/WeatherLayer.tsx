import * as T from 'three';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { profiles, wet, time, climate } from '../../three/profile';
import { useAppStore } from '../../store/useAppStore';
import { mulberry32 } from '../../three/textures';

export function WeatherLayer() {
  const q = useAppStore((s) => s.graphicsQuality),
    { weather, adaptive, cycle } = climate();
  const setDpr = useThree((s) => s.setDpr),
    profile = profiles[q];
  const sample = useRef({ elapsed: 0, frames: 0, day: 0 });
  const drops = useRef<T.LineSegments>(null);
  const buffers = useMemo(() => {
    const rng = mulberry32(377),
      v = new Float32Array(profile.rain * 6);
    for (let i = 0; i < v.length; i += 6) {
      v[i] = v[i + 3] = rng() * 32 - 16;
      v[i + 1] = v[i + 4] = rng() * 21 - 9;
      v[i + 2] = v[i + 5] = rng() * 32 - 16;
      v[i + 3] += 0.038;
      v[i + 4] -= 0.24 + rng() * 0.24;
    }
    return v;
  }, [profile]);
  useEffect(() => {
    setDpr(Math.min(devicePixelRatio, profile.dpr));
    sample.current.frames = 0;
    sample.current.elapsed = 0;
  }, [profile, setDpr, adaptive]);
  useFrame(({ camera, viewport }, delta) => {
    const dt = Math.min(delta, 0.15),
      m = sample.current;
    time.value += dt;
    wet.value = T.MathUtils.damp(
      wet.value,
      weather === 'Clear' ? 0 : weather === 'Rain' ? 0.76 : 1,
      weather === 'Clear' ? 0.18 : 0.96,
      dt,
    );
    if (cycle && (m.day += dt) > 36) {
      m.day = 0;
      const s = useAppStore.getState();
      s.setLightingMode(s.lightingMode === 'day' ? 'golden' : s.lightingMode === 'golden' ? 'night' : 'day');
    }
    if (adaptive && q !== 'cinematic' && ++m.frames >= 40) {
      const fps = m.frames / (m.elapsed + delta);
      const goal = T.MathUtils.clamp(
        viewport.dpr + (fps < 38 ? -0.125 : fps > 56 ? 0.0625 : 0),
        0.72,
        Math.min(profile.dpr, devicePixelRatio),
      );
      if (goal !== viewport.dpr) setDpr(goal);
      m.frames = m.elapsed = 0;
    } else m.elapsed += delta;
    if (!drops.current) return;
    drops.current.position.copy(camera.position);
    const a = drops.current.geometry.attributes.position;
    for (let i = 0; i < buffers.length; i += 6) {
      const fall = dt * (11 + (i % 7)),
        dx = fall * (weather === 'Storm' ? 0.32 : 0.14);
      const y = buffers[i + 1] - fall < -9 ? 21 - fall : -fall,
        x = buffers[i] + dx > 16 ? dx - 32 : dx;
      buffers[i] += x;
      buffers[i + 3] += x;
      buffers[i + 1] += y;
      buffers[i + 4] += y;
    }
    a.needsUpdate = true;
  });
  return weather === 'Clear' ? null : (
    <lineSegments ref={drops} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[buffers, 3]} />
      </bufferGeometry>
      <lineBasicMaterial
        transparent
        depthWrite={false}
        opacity={weather === 'Rain' ? 0.24 : 0.42}
        color="#c6dcec"
      />
    </lineSegments>
  );
}
