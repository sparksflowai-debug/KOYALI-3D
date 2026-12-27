import { useMemo, useLayoutEffect, useRef, ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { MASTERPLAN, useAppStore } from '../../store/useAppStore';
import { mulberry32 } from '../../three/textures';
import { getRoadFrame } from '../../three/geometry';
import { profiles } from '../../three/profile';

// Only merge solid architecture with the same shared material and shadow flags.
// Partition per building to keep bounds small for the frustum test.
export function Building({ children }: { children: ReactNode }) {
  const root = useRef<T.Group>(null);
  const q = useAppStore((s) => s.graphicsQuality),
    mode = useAppStore((s) => s.lightingMode);
  const trim = useRef<T.Mesh[]>([]);
  const center = useMemo(() => new T.Vector3(), []);
  useLayoutEffect(() => {
    const r = root.current!;
    r.updateWorldMatrix(true, true);
    r.getWorldPosition(center);
    const inverse = r.matrixWorld.clone().invert(),
      sets = new Map<string, T.Mesh[]>(),
      created: T.Mesh[] = [],
      hidden: T.Mesh[] = [];
    r.traverse((o) => {
      if (
        !(o instanceof T.Mesh) ||
        o.geometry.type !== 'BoxGeometry' ||
        Array.isArray(o.material) ||
        o.material.transparent
      )
        return;
      const key = o.material.uuid + '-' + o.castShadow + '-' + o.receiveShadow;
      if (!sets.has(key)) sets.set(key, []);
      sets.get(key)!.push(o);
    });
    trim.current = [];
    for (const list of sets.values()) {
      if (list.length < 3) continue;
      const parts = list.map((o) => {
        const { width: w, height: h, depth: d } = (o.geometry as T.BoxGeometry).parameters;
        const bevel = profiles[q].aa > 0 && Math.min(w, h, d) > 0.095 && Math.max(w, h, d) > 1;
        const g = bevel ? new RoundedBoxGeometry(w, h, d, 1, 0.021) : o.geometry.toNonIndexed();
        return g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld));
      });
      const merged = mergeGeometries(parts);
      parts.forEach((g) => g.dispose());
      if (!merged) continue;
      const first = list[0],
        batch = new T.Mesh(merged, first.material);
      batch.castShadow = first.castShadow;
      batch.receiveShadow = first.receiveShadow;
      if (
        list.every((o) => {
          const { width: w, height: h, depth: d } = (o.geometry as T.BoxGeometry).parameters;
          return w * h * d < 0.008 && Math.max(w, h, d) < 2;
        })
      )
        trim.current.push(batch);
      list.forEach((o) => {
        o.visible = false;
        hidden.push(o);
      });
      r.add(batch);
      created.push(batch);
    }
    return () => {
      created.forEach((o) => {
        r.remove(o);
        o.geometry.dispose();
      });
      hidden.forEach((o) => (o.visible = true));
    };
  }, [q, mode, center]);
  useFrame(({ camera }) => {
    const dist = camera.position.distanceTo(center);
    for (const t of trim.current) t.visible = dist < 70 + profiles[q].lights * 19;
  });
  return <group ref={root}>{children}</group>;
}

export function Verge() {
  const q = useAppStore((s) => s.graphicsQuality);
  const grass = useRef<T.InstancedMesh>(null),
    studs = useRef<T.InstancedMesh>(null);
  const { centerSouth: a, centerNorth: b } = MASTERPLAN.roadEdges;
  const frame = useMemo(() => getRoadFrame(a, b), [a, b]);
  const count = 1400 + profiles[q].lights * 850;
  const blade = useMemo(() => {
    const g = new T.BufferGeometry();
    g.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        [-0.017, 0, 0, 0.017, 0, 0, 0.012, 0.12, 0.024, -0.012, 0.12, 0.024, 0, 0.225, 0.095],
        3,
      ),
    );
    g.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4]);
    g.computeVertexNormals();
    return g;
  }, []);
  const studsGeo = useMemo(() => new RoundedBoxGeometry(0.105, 0.022, 0.085, 1, 0.009), []);
  useLayoutEffect(() => {
    const seed = mulberry32(129),
      o = new T.Object3D(),
      col = new T.Color();
    function place(mesh: T.InstancedMesh, i: number, s: number, off: number, y: number) {
      o.position.set(
        a[0] + frame.fwd.x * s + frame.right.x * off,
        y,
        a[1] + frame.fwd.y * s + frame.right.y * off,
      );
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    for (let i = 0; i < count; i++) {
      const tuft = i >> 3,
        s = 3 + ((tuft * 17.73) % 231);
      o.rotation.set(seed() * 0.5, seed() * 6.28, seed() * 0.32);
      o.scale.setScalar(0.42 + seed() * 0.79);
      place(grass.current!, i, s + seed() * 0.35, (tuft % 2 ? 1 : -1) * (3.21 + seed() * 0.36), 0.026);
      grass.current!.setColorAt(
        i,
        col.setHSL(0.196 + seed() * 0.065, 0.32 + seed() * 0.25, 0.215 + seed() * 0.16),
      );
    }
    o.rotation.set(0, frame.rotY, 0);
    o.scale.setScalar(1);
    for (let i = 0; i < 30; i++) place(studs.current!, i, 7.6 + 7.5 * i, 0, 0.102);
    for (const mesh of [grass.current!, studs.current!]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [count, a, frame]);
  return (
    <>
      <instancedMesh ref={grass} args={[blade, undefined, count]} receiveShadow>
        <meshStandardMaterial side={T.DoubleSide} roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={studs} args={[studsGeo, undefined, 30]}>
        <meshStandardMaterial
          color="#e7ba64"
          emissive="#e1a641"
          emissiveIntensity={0.3}
          metalness={0.3}
          roughness={0.26}
        />
      </instancedMesh>
    </>
  );
}

// Soft footing occlusion, including on devices that cannot run a deferred AO pass.
export function Footings() {
  const map = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const pixels = c.getContext('2d')!,
      data = pixels.createImageData(128, 128);
    for (let y = 0; y < 128; y++)
      for (let x = 0; x < 128; x++) {
        const u = Math.abs(x - 63.5) / 64,
          v = Math.abs(y - 63.5) / 64;
        const dist = Math.pow(u ** 8 + v ** 8, 1 / 8);
        data.data[(128 * y + x) * 4 + 3] = 128 * (1 - T.MathUtils.smoothstep(dist, 0.62, 1));
      }
    pixels.putImageData(data, 0, 0);
    return new T.CanvasTexture(c);
  }, []);
  const a = MASTERPLAN.roadEdges.centerSouth,
    b = MASTERPLAN.roadEdges.centerNorth;
  const f = getRoadFrame(a, b);
  return (
    <group>
      {MASTERPLAN.plots
        .filter((p) => p.associatedBuilding)
        .map((p) => (
          <mesh
            key={p.id}
            rotation={[-Math.PI / 2, 0, f.rotY]}
            position={[p.centroid[0], 0.036, p.centroid[1]]}
          >
            <planeGeometry args={[10, p.side === 'east' ? 7.8 : 9.1]} />
            <meshBasicMaterial map={map} transparent depthWrite={false} />
          </mesh>
        ))}
      <group position={[a[0] - f.fwd.x * 4.2, 0, a[1] - f.fwd.y * 4.2]} rotation={[0, f.rotY, 0]}>
        {[-7.6, 5.45, 9.6].map((x, i) => (
          <mesh key={x} position={[x, -0.165, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[i === 0 ? 10 : 6, i === 1 ? 5.8 : 3.3]} />
            <meshBasicMaterial map={map} transparent depthWrite={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
