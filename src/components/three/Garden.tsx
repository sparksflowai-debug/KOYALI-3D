import { useMemo, useRef } from 'react';
import * as T from 'three';
import { useFrame } from '@react-three/fiber';
import { MASTERPLAN, useAppStore } from '../../store/useAppStore';
import { getRoadFrame } from '../../three/geometry';
import { finish, horizon, plantsMap, tile } from '../../three/nursery';
import { mulberry32 } from '../../three/textures';
import { climate } from '../../three/profile';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

function Skyline() {
  const mode = useAppStore((s) => s.lightingMode),
    weather = climate((s) => s.weather);
  const ref = useRef<T.Mesh>(null);
  useFrame(({ camera }) => {
    if (ref.current) ref.current.position.set(camera.position.x, 0, camera.position.z);
  });
  const geo = useMemo(() => {
    const g = new T.CylinderGeometry(415, 415, 334, 128, 1, true);
    g.translate(0, 151, 0);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i) * 4 + 0.72;
      uv.setX(i, 0.001 + 0.998 * Math.abs((u % 2) - 1));
      uv.setY(i, 0.001 + 0.998 * uv.getY(i));
    }
    return g;
  }, []);
  return mode === 'night' ? null : (
    <mesh ref={ref} geometry={geo} renderOrder={-2}>
      <meshBasicMaterial
        map={horizon}
        name="panorama"
        side={T.DoubleSide}
        fog={false}
        toneMapped={false}
        color={weather === 'Clear' ? (mode === 'day' ? '#e3f3ff' : '#fff4e8') : '#8796a2'}
      />
    </mesh>
  );
}
export function Garden() {
  const { centerSouth: a, centerNorth: b } = MASTERPLAN.roadEdges;
  const f = useMemo(() => getRoadFrame(a, b), [a, b]);
  const mode = useAppStore((s) => s.lightingMode);
  const { canopies, shades, tiles, grass, paving, contact, stone } = useMemo(() => {
    const rng = mulberry32(6104),
      groups: T.BufferGeometry[][] = Array.from({ length: 6 }, () => []),
      shadows: T.BufferGeometry[] = [];
    function plant(id: number, x: number, z: number, w: number, h: number, base: number, turn: number) {
      const yaw = rng() * 0.6 - 0.3;
      const layers = id === 2 ? 1 : 2;
      for (let j = 0; j < layers; j++) {
        const g = new T.PlaneGeometry(w, h, 4, 1);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) p.setZ(i, (-0.31 * p.getX(i) ** 2) / w);
        g.rotateY(turn + yaw + j * 1.52);
        g.translate(x, base + h * 0.483, z);
        groups[id].push(g);
      }
      const g = new T.PlaneGeometry(w * 1.17, w * 0.68);
      g.rotateX(-Math.PI / 2);
      g.rotateY(0.39);
      g.translate(x + 0.12 * w, base + 0.012, z - 0.1 * w);
      shadows.push(g);
    }
    for (let side of [-1, 1]) {
      const l = side < 0 ? -11.42 : 7.18,
        r = side < 0 ? -3.78 : 11.95;
      for (let i = 0; i < 28; i++) {
        const x = l + (r - l) * rng();
        plant(i % 4 === 0 ? 1 : 3, x, 1.77 + rng() * 0.6, 0.58 + rng() * 0.48, 0.36 + rng() * 0.48, 0.36, 0);
      }
      for (let i = 0; i < 10; i++) {
        const x = l + ((r - l) * i) / 9;
        const h = side < 0 && x > -10.3 && x < -5 ? 0.74 : 1.62;
        plant(i % 3 === 0 ? 5 : 0, x, 1.08, 1.32, h * (0.8 + 0.43 * rng()), 0.36, 0);
      }
      for (let i = 0; i < 45; i++) {
        const z = 3.6 + rng() * 18,
          x = side * (6.12 + rng() * 2.5);
        plant([0, 1, 3, 5, 3][i % 5], x, z, 1.1 + rng() * 1.7, 0.54 + rng() * 1.2, -0.015, 0.65 * side);
      }
      for (let i = 0; i < 7; i++)
        plant(2, side * (12.9 + rng() * 3), -8 + i * 4.9, 6 + rng() * 3, 9 + rng() * 5, -0.05, side * 0.28);
      for (let i = 0; i < 73; i++)
        plant(
          4,
          side * (22 + rng() * 37),
          19 - rng() * 287,
          9 + rng() * 13,
          7 + rng() * 12,
          -0.19,
          side * 0.94,
        );
      for (let i = 0; i < 58; i++)
        plant(
          i % 4 === 0 ? 5 : 0,
          side * (17 + rng() * 2),
          -5 - 4.15 * i,
          4 + rng() * 3,
          2 + rng() * 2,
          -0.16,
          side * 1.47,
        );
    }
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d')!,
      grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(17,20,8,.54)');
    grad.addColorStop(0.55, 'rgba(28,28,18,.28)');
    grad.addColorStop(1, 'rgba(24,22,16,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const combine = (parts: T.BufferGeometry[]) => {
      const g = mergeGeometries(parts);
      parts.forEach((p) => p.dispose());
      return g;
    };
    return {
      canopies: groups.map(combine),
      shades: combine(shadows),
      contact: new T.CanvasTexture(c),
      tiles: tile(finish[2], 1, 9),
      grass: tile(finish[3], 6, 4),
      paving: tile(finish[2], 2, 2),
      stone: tile(finish[1], 3, 1),
    };
  }, []);
  return (
    <>
      <Skyline />
      <group position={[a[0] - 4.2 * f.fwd.x, 0, a[1] - 4.2 * f.fwd.y]} rotation={[0, f.rotY, 0]}>
        {canopies.map((g, i) => (
          <mesh key={i} geometry={g} castShadow receiveShadow>
            <meshStandardMaterial
              side={T.DoubleSide}
              map={plantsMap[i]}
              alphaTest={0.42}
              roughness={0.92}
              color={mode === 'night' ? '#a3b0ce' : '#f8f7ec'}
              emissiveMap={plantsMap[i]}
              emissive="#ffffff"
              emissiveIntensity={mode === 'night' ? 0.026 : 0.28}
            />
          </mesh>
        ))}
        <mesh geometry={shades}>
          <meshBasicMaterial map={contact} transparent depthWrite={false} />
        </mesh>
        {[-1, 1].map((side) => (
          <group key={side}>
            <mesh position={[side * 4.39, 0.042, 12.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[2.38, 20.8]} />
              <meshStandardMaterial map={tiles} roughness={0.74} />
            </mesh>
            <mesh position={[side * 13.6, -0.035, 11.45]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[16, 23.5]} />
              <meshStandardMaterial map={grass} color="#a9bc8c" />
            </mesh>
            <mesh position={[side * 3.25, 0.105, 11.85]} receiveShadow>
              <boxGeometry args={[0.17, 0.17, 22.7]} />
              <meshStandardMaterial color="#bdb7a6" />
            </mesh>
            <mesh position={[side * 5.58, 0.14, 12.9]} receiveShadow>
              <boxGeometry args={[0.16, 0.28, 20.6]} />
              <meshStandardMaterial color="#a6a28f" />
            </mesh>
            <mesh position={[side * 8.8, 0.014, 0.58]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[11, 5.4]} />
              <meshStandardMaterial map={paving} />
            </mesh>
            <mesh position={[side * 14.9, 0.82, 0]} castShadow receiveShadow>
              <boxGeometry args={[6, 1.8, 0.56]} />
              <meshStandardMaterial map={stone} />
            </mesh>
            {Array.from({ length: 6 }, (_, i) => (
              <group key={i} position={[side * 5.33, 0.05, 3.8 + i * 3.6]}>
                <mesh position={[0, 0.35, 0]} castShadow>
                  <cylinderGeometry args={[0.067, 0.094, 0.7, 12]} />
                  <meshStandardMaterial color="#292821" roughness={0.32} metalness={0.6} />
                </mesh>
                <mesh position={[0, 0.61, 0]}>
                  <cylinderGeometry args={[0.072, 0.073, 0.099, 12]} />
                  <meshBasicMaterial color="#ffdc96" />
                </mesh>
              </group>
            ))}
          </group>
        ))}
      </group>
    </>
  );
}
