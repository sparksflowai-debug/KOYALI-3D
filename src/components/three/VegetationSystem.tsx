import { useEffect, useMemo, useRef } from 'react';
import { profiles, wet, time } from '../../three/profile';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MASTERPLAN, useAppStore } from '../../store/useAppStore';
import { getRoadFrame, pointInPolygon } from '../../three/geometry';
import {
  createBarkPBR,
  createLeafClusterTexture,
  createPalmFrondTexture,
  mulberry32,
} from '../../three/textures';

interface Placement {
  x: number;
  z: number;
  scale: number;
  rotY: number;
  leanX?: number;
  leanZ?: number;
}

/** Build a gently arched pinnate palm frond geometry with fuller width and natural droop */
function createPalmFrondGeometry(): THREE.BufferGeometry {
  const geom = new THREE.PlaneGeometry(1.75, 4.35, 3, 10);
  // Shift pivot to stem base at (0, 0, 0) extending along +Z
  geom.translate(0, 2.15, 0);
  geom.rotateX(Math.PI / 2);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp(z / 4.35, 0, 1);
    const archY = Math.sin(t * Math.PI * 0.88) * 1.2 - Math.pow(t, 2.15) * 1.7;
    const vFold = -Math.abs(x) * 0.22 * (1 - 0.3 * t);
    pos.setY(i, archY + vFold);
  }
  geom.computeVertexNormals();
  return geom;
}

/** Build a lush multi-plane crossed foliage cluster geometry (never a sphere or cone!) */
function createLeafClusterGeometry(): THREE.BufferGeometry {
  const planes: THREE.BufferGeometry[] = [];
  const configs: { rx: number; ry: number; rz: number; s: number; ty: number }[] = [
    { rx: 0.14, ry: 0.0, rz: 0.08, s: 3.1, ty: 0.0 },
    { rx: -0.22, ry: Math.PI / 4, rz: -0.1, s: 2.9, ty: 0.25 },
    { rx: 0.28, ry: (2 * Math.PI) / 4, rz: 0.14, s: 2.85, ty: -0.15 },
    { rx: -0.18, ry: (3 * Math.PI) / 4, rz: 0.12, s: 2.9, ty: 0.12 },
    { rx: Math.PI / 2 - 0.24, ry: 0.35, rz: 0.0, s: 3.0, ty: 0.42 },
    { rx: Math.PI / 2 + 0.18, ry: -0.5, rz: 0.1, s: 2.7, ty: -0.1 },
  ];
  for (const c of configs) {
    const g = new THREE.PlaneGeometry(c.s, c.s);
    g.rotateX(c.rx);
    g.rotateY(c.ry);
    g.rotateZ(c.rz);
    g.translate(0, c.ty, 0);
    planes.push(g);
  }
  return mergeSimpleGeometries(planes);
}

/** Tiny self-contained BufferGeometry merger (avoids addon version issues) */
function mergeSimpleGeometries(geoms: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let vertCount = 0;
  let idxCount = 0;
  for (const g of geoms) {
    vertCount += g.attributes.position.count;
    idxCount += g.index ? g.index.count : g.attributes.position.count;
  }
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = new Uint32Array(idxCount);

  let vOffset = 0;
  let iOffset = 0;
  for (const g of geoms) {
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const uv = g.attributes.uv;
    positions.set(p.array as Float32Array, vOffset * 3);
    normals.set(n.array as Float32Array, vOffset * 3);
    uvs.set(uv.array as Float32Array, vOffset * 2);
    if (g.index) {
      const idx = g.index.array;
      for (let k = 0; k < idx.length; k++) {
        indices[iOffset + k] = idx[k] + vOffset;
      }
      iOffset += idx.length;
    } else {
      for (let k = 0; k < p.count; k++) {
        indices[iOffset + k] = vOffset + k;
      }
      iOffset += p.count;
    }
    vOffset += p.count;
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  out.setIndex(new THREE.BufferAttribute(indices, 1));
  return out;
}

/** Gently curved tapered palm trunk */
function createPalmTrunkGeometry(): THREE.BufferGeometry {
  const geom = new THREE.CylinderGeometry(0.14, 0.28, 7.6, 8, 12);
  geom.translate(0, 3.8, 0);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = y / 7.6;
    pos.setX(i, pos.getX(i) + Math.sin(t * Math.PI * 0.65) * 0.38);
  }
  geom.computeVertexNormals();
  return geom;
}

/** Multi-limb branching broadleaf tree trunk */
function createBroadleafTrunkGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const main = new THREE.CylinderGeometry(0.22, 0.38, 3.8, 7);
  main.translate(0, 1.9, 0);
  parts.push(main);

  const branches = [
    { rx: 0.48, rz: 0.42, tx: 0.52, ty: 3.7, tz: 0.48, h: 2.3 },
    { rx: -0.45, rz: 0.48, tx: -0.5, ty: 3.8, tz: -0.4, h: 2.2 },
    { rx: 0.35, rz: -0.55, tx: -0.45, ty: 3.6, tz: 0.55, h: 2.1 },
    { rx: -0.35, rz: -0.42, tx: 0.48, ty: 3.9, tz: -0.45, h: 2.1 },
  ];
  for (const b of branches) {
    const g = new THREE.CylinderGeometry(0.08, 0.16, b.h, 6);
    g.rotateX(b.rx);
    g.rotateZ(b.rz);
    g.translate(b.tx, b.ty, b.tz);
    parts.push(g);
  }
  return mergeSimpleGeometries(parts);
}

/** Cluster of 5 overlapping leaf-cluster crowns per broadleaf tree */
function createBroadleafCrownGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const offsets: [number, number, number, number][] = [
    [0, 5.2, 0, 1.35],
    [1.4, 4.7, 0.9, 1.05],
    [-1.4, 4.8, -0.8, 1.05],
    [-1.1, 4.5, 1.3, 0.98],
    [1.2, 4.6, -1.2, 0.98],
  ];
  for (const [ox, oy, oz, sc] of offsets) {
    const c = createLeafClusterGeometry();
    c.scale(sc, sc * 0.85, sc);
    c.translate(ox, oy, oz);
    parts.push(c);
  }
  return mergeSimpleGeometries(parts);
}

export function VegetationSystem() {
  const quality = useAppStore((s) => s.graphicsQuality);
  const { centerSouth, centerNorth } = MASTERPLAN.roadEdges;
  const frame = useMemo(() => getRoadFrame(centerSouth, centerNorth), [centerSouth, centerNorth]);

  const barkPBR = useMemo(() => createBarkPBR(), []);
  const palmTex = useMemo(() => createPalmFrondTexture(), []);
  const neemTex = useMemo(() => createLeafClusterTexture('neem'), []);
  const gulmoharTex = useMemo(() => createLeafClusterTexture('gulmohar'), []);
  const shrubTex = useMemo(() => createLeafClusterTexture('shrub'), []);

  const palmTrunkGeo = useMemo(() => createPalmTrunkGeometry(), []);
  const palmFrondGeo = useMemo(() => createPalmFrondGeometry(), []);
  const treeTrunkGeo = useMemo(() => createBroadleafTrunkGeometry(), []);
  const treeCrownGeo = useMemo(() => createBroadleafCrownGeometry(), []);
  const shrubGeo = useMemo(() => {
    const g = createLeafClusterGeometry();
    g.scale(0.55, 0.42, 0.55);
    g.translate(0, 0.48, 0);
    return g;
  }, []);

  // Build deterministic placements carefully outside plot labels & road carriageway
  const { palms, neems, gulmohars, shrubs } = useMemo(() => {
    const rng = mulberry32(2026);
    const palms: Placement[] = [];
    const neems: Placement[] = [];
    const gulmohars: Placement[] = [];
    const shrubs: Placement[] = [];

    const toRoadXZ = (s: number, off: number): [number, number] => [
      centerSouth[0] + frame.fwd.x * s + frame.right.x * off,
      centerSouth[1] + frame.fwd.y * s + frame.right.y * off,
    ];

    // 1. Royal / Coconut Palm avenue along the West and East outer boundary lines (Reference 1 aesthetic!)
    const ob = MASTERPLAN.outerBoundary;
    // West outer boundary edge (skip south entrance)
    for (let s = 8; s < frame.length - 4; s += 11.5) {
      const [x, z] = toRoadXZ(s, -19.2);
      if (!pointInPolygon(x, z, ob)) {
        palms.push({ x, z, scale: 0.88 + rng() * 0.36, rotY: rng() * Math.PI * 2 });
      }
      const [x2, z2] = toRoadXZ(s + 5, 16.5);
      if (!pointInPolygon(x2, z2, ob)) {
        palms.push({ x: x2, z: z2, scale: 0.85 + rng() * 0.38, rotY: rng() * Math.PI * 2 });
      }
    }

    // 2. Decorative Palms flanking the South KOYALI Entrance approach (wide clearance so signage is unobstructed!)
    for (const s of [-18, -26]) {
      for (const side of [-1, 1]) {
        const [x, z] = toRoadXZ(s, side * 14.5);
        palms.push({ x, z, scale: 0.94 + rng() * 0.22, rotY: rng() * Math.PI * 2 });
      }
    }

    // 3. Ornamental entrance planter shrubs
    const gateShift = -4.2;
    for (const off of [-10.8, -9.2, -7.6, -6.0, -4.4, 7.6, 9.2, 10.8]) {
      const [x, z] = toRoadXZ(gateShift + 1.45, off);
      shrubs.push({ x, z, scale: 0.9 + rng() * 0.45, rotY: rng() * Math.PI * 2 });
    }

    // 4. Subtle low roadside ornamental shrubs strictly along outer kerb verge (never blocking labels)
    for (let s = 12; s < frame.length - 10; s += 16) {
      const side = (Math.floor(s / 16) % 2 === 0 ? 1 : -1) * 3.12;
      const [x, z] = toRoadXZ(s, side);
      shrubs.push({ x, z, scale: 0.65 + rng() * 0.22, rotY: rng() * Math.PI * 2 });
    }

    // 5. Lush Neem & Gulmohar mature canopy belt in the surrounding Pune farmland
    const outerTarget = profiles[quality].trees;
    let attempts = 0;
    while (neems.length + gulmohars.length < outerTarget && attempts < 900) {
      attempts++;
      const x = (rng() - 0.5) * 340;
      const z = (rng() - 0.5) * 390;
      // Stay cleanly outside the site boundary + entrance approach
      if (pointInPolygon(x, z, ob)) continue;
      // Check minimum distance to site centerline road
      const dx = x - centerSouth[0];
      const dz = z - centerSouth[1];
      const proj = dx * frame.fwd.x + dz * frame.fwd.y;
      const perp = Math.abs(dx * frame.right.x + dz * frame.right.y);
      if (proj > -36 && proj < frame.length + 14 && perp < 24) continue;
      // Stay off the south cross highway
      if (proj < -23 && proj > -38) continue;

      const item: Placement = { x, z, scale: 0.95 + rng() * 0.85, rotY: rng() * Math.PI * 2 };
      if (rng() < 0.28) gulmohars.push(item);
      else neems.push(item);
    }

    // Add a couple of framing Neem/Gulmohar trees just flanking the gateway
    for (const [s, off] of [
      [-6.5, -14.5],
      [-5.5, 14.5],
      [-15, -12.5],
      [-14, 12.8],
    ]) {
      const [x, z] = toRoadXZ(s, off);
      neems.push({ x, z, scale: 1.05 + rng() * 0.25, rotY: rng() * Math.PI * 2 });
    }

    // 6. Distant palm groves scattered in surrounding farmland
    const extraPalms = quality === 'performance' ? 14 : 30;
    for (let i = 0; i < extraPalms; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const [x, z] = toRoadXZ(rng() * (frame.length + 60) - 20, side * (32 + rng() * 95));
      palms.push({ x, z, scale: 0.9 + rng() * 0.5, rotY: rng() * Math.PI * 2 });
    }

    // 7. Shrubs dotting the demo house gardens (compact so plot boundaries stay crystal clear)
    for (const plot of MASTERPLAN.plots) {
      if (!plot.associatedBuilding) continue;
      const [rx, rz] = plot.roadAccessPoint;
      const dx = rx - plot.centroid[0];
      const dz = rz - plot.centroid[1];
      const len = Math.hypot(dx, dz) || 1;
      const nx = dx / len;
      const nz = dz / len;
      const px = -nz;
      const pz = nx;
      for (const side of [-2.4, 2.4]) {
        shrubs.push({
          x: plot.centroid[0] + nx * 3.1 + px * side,
          z: plot.centroid[1] + nz * 3.1 + pz * side,
          scale: 0.62 + rng() * 0.22,
          rotY: rng() * Math.PI * 2,
        });
      }
    }

    // Keep the entrance sight line open for the default camera.
    for (const tree of [...neems, ...gulmohars, ...palms]) {
      const dx = tree.x - centerSouth[0],
        dz = tree.z - centerSouth[1];
      const s = dx * frame.fwd.x + dz * frame.fwd.y,
        off = dx * frame.right.x + dz * frame.right.y;
      if (s < 0 && s > -32 && Math.abs(off) < 15) {
        const shift = Math.sign(off || 1) * (18 - Math.abs(off));
        tree.x += shift * frame.right.x;
        tree.z += shift * frame.right.y;
      }
    }
    return { palms, neems, gulmohars, shrubs };
  }, [centerSouth, frame, quality]);

  // Refs for InstancedMeshes
  const palmTrunkRef = useRef<THREE.InstancedMesh>(null);
  const palmCrownCollarRef = useRef<THREE.InstancedMesh>(null);
  const palmFrondRef = useRef<THREE.InstancedMesh>(null);
  const neemTrunkRef = useRef<THREE.InstancedMesh>(null);
  const neemCrownRef = useRef<THREE.InstancedMesh>(null);
  const gulTrunkRef = useRef<THREE.InstancedMesh>(null);
  const gulCrownRef = useRef<THREE.InstancedMesh>(null);
  const shrubRef = useRef<THREE.InstancedMesh>(null);

  const FRONDS_PER_PALM = profiles[quality].fronds;

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    // Populate palm trunks + 12 arching fronds per palm
    if (palmTrunkRef.current && palmFrondRef.current) {
      palms.forEach((p, i) => {
        dummy.position.set(p.x, 0, p.z);
        dummy.rotation.set(0, p.rotY, 0);
        dummy.scale.setScalar(p.scale);
        dummy.updateMatrix();
        palmTrunkRef.current!.setMatrixAt(i, dummy.matrix);

        // Crown top offset matches trunk curve end: (sin(0.65*PI)*0.38, 7.6, 0)
        const crownLocalX = Math.sin(0.65 * Math.PI) * 0.38 * p.scale;
        const crownX = p.x + Math.cos(p.rotY) * crownLocalX;
        const crownZ = p.z - Math.sin(p.rotY) * crownLocalX;
        const crownY = 7.38 * p.scale;

        if (palmCrownCollarRef.current) {
          dummy.position.set(crownX, crownY - 0.16 * p.scale, crownZ);
          dummy.rotation.set(0, p.rotY, 0);
          dummy.scale.setScalar(p.scale);
          dummy.updateMatrix();
          palmCrownCollarRef.current.setMatrixAt(i, dummy.matrix);
        }

        for (let f = 0; f < FRONDS_PER_PALM; f++) {
          const ring = f < 5 ? 0 : f < 10 ? 1 : 2; // 3 natural frond whorls
          const yaw = (f / FRONDS_PER_PALM) * Math.PI * 2 + p.rotY + ring * 0.34;
          const pitch = ring === 0 ? -0.42 : ring === 1 ? -0.02 : 0.32;
          dummy.position.set(crownX, crownY + (ring === 0 ? 0.32 : ring === 1 ? 0.08 : -0.14), crownZ);
          dummy.rotation.set(pitch, yaw, 0, 'YXZ');
          dummy.scale.setScalar(p.scale * (ring === 0 ? 0.84 : ring === 1 ? 1.06 : 0.96));
          dummy.updateMatrix();
          const idx = i * FRONDS_PER_PALM + f;
          palmFrondRef.current!.setMatrixAt(idx, dummy.matrix);
          color.setHSL(
            0.23 + ((f % 4) - 1.5) * 0.015 + ((i % 5) - 2) * 0.008,
            0.46,
            ring === 0 ? 0.56 : ring === 1 ? 0.48 : 0.38,
          );
          palmFrondRef.current!.setColorAt(idx, color);
        }
      });
      palmTrunkRef.current.instanceMatrix.needsUpdate = true;
      if (palmCrownCollarRef.current) palmCrownCollarRef.current.instanceMatrix.needsUpdate = true;
      palmFrondRef.current.instanceMatrix.needsUpdate = true;
      if (palmFrondRef.current.instanceColor) palmFrondRef.current.instanceColor.needsUpdate = true;
    }

    // Populate Neem trees with natural per-instance foliage color variation
    if (neemTrunkRef.current && neemCrownRef.current) {
      neems.forEach((t, i) => {
        dummy.position.set(t.x, 0, t.z);
        dummy.rotation.set(0, t.rotY, 0);
        dummy.scale.setScalar(t.scale);
        dummy.updateMatrix();
        neemTrunkRef.current!.setMatrixAt(i, dummy.matrix);
        neemCrownRef.current!.setMatrixAt(i, dummy.matrix);
        color.setHSL(0.24 + ((i % 7) - 3) * 0.012, 0.38 + (i % 3) * 0.06, 0.46 + ((i % 5) - 2) * 0.045);
        neemCrownRef.current!.setColorAt(i, color);
      });
      neemTrunkRef.current.instanceMatrix.needsUpdate = true;
      neemCrownRef.current.instanceMatrix.needsUpdate = true;
      if (neemCrownRef.current.instanceColor) neemCrownRef.current.instanceColor.needsUpdate = true;
    }

    // Populate Gulmohar trees with natural blossom warmth variation
    if (gulTrunkRef.current && gulCrownRef.current) {
      gulmohars.forEach((t, i) => {
        dummy.position.set(t.x, 0, t.z);
        dummy.rotation.set(0, t.rotY, 0);
        dummy.scale.setScalar(t.scale);
        dummy.updateMatrix();
        gulTrunkRef.current!.setMatrixAt(i, dummy.matrix);
        gulCrownRef.current!.setMatrixAt(i, dummy.matrix);
        color.setHSL(0.06 + (i % 4) * 0.025, 0.36, 0.56 + ((i % 3) - 1) * 0.05);
        gulCrownRef.current!.setColorAt(i, color);
      });
      gulTrunkRef.current.instanceMatrix.needsUpdate = true;
      gulCrownRef.current.instanceMatrix.needsUpdate = true;
      if (gulCrownRef.current.instanceColor) gulCrownRef.current.instanceColor.needsUpdate = true;
    }

    // Populate Shrubs with subtle foliage tint variation
    if (shrubRef.current) {
      shrubs.forEach((s, i) => {
        dummy.position.set(s.x, 0, s.z);
        dummy.rotation.set(0, s.rotY, 0);
        dummy.scale.setScalar(s.scale);
        dummy.updateMatrix();
        shrubRef.current!.setMatrixAt(i, dummy.matrix);
        color.setHSL(0.24 + ((i % 5) - 2) * 0.018, 0.42, 0.48 + ((i % 3) - 1) * 0.06);
        shrubRef.current!.setColorAt(i, color);
      });
      shrubRef.current.instanceMatrix.needsUpdate = true;
      if (shrubRef.current.instanceColor) shrubRef.current.instanceColor.needsUpdate = true;
    }
  }, [palms, neems, gulmohars, shrubs]);

  // Subtle organic wind sway on foliage crowns
  const swayGroupRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!swayGroupRef.current) return;
    const t = clock.elapsedTime;
    swayGroupRef.current.rotation.z = Math.sin(t * 0.7) * 0.00035;
    swayGroupRef.current.rotation.x = Math.cos(t * 0.55) * 0.00024;
  });

  return (
    <group name="koyali-realistic-vegetation">
      {/* Palm Trunks */}
      <instancedMesh
        ref={palmTrunkRef}
        args={[palmTrunkGeo, undefined, palms.length]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial map={barkPBR.map} normalMap={barkPBR.normalMap} roughness={0.92} />
      </instancedMesh>

      {/* Palm Crown Collars & Coconut Clusters */}
      <instancedMesh ref={palmCrownCollarRef} args={[undefined, undefined, palms.length]} castShadow>
        <dodecahedronGeometry args={[0.38, 1]} />
        <meshStandardMaterial color="#4a3a22" roughness={0.9} />
      </instancedMesh>

      {/* Broadleaf Neem Trunks */}
      <instancedMesh
        ref={neemTrunkRef}
        args={[treeTrunkGeo, undefined, neems.length]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial map={barkPBR.map} roughness={0.92} />
      </instancedMesh>

      {/* Broadleaf Gulmohar Trunks */}
      <instancedMesh
        ref={gulTrunkRef}
        args={[treeTrunkGeo, undefined, gulmohars.length]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial map={barkPBR.map} roughness={0.92} />
      </instancedMesh>

      {/* Gently Wind-Swaying Alpha-Cutout Foliage Canopies */}
      <group ref={swayGroupRef}>
        <instancedMesh
          ref={palmFrondRef}
          args={[palmFrondGeo, undefined, palms.length * FRONDS_PER_PALM]}
          castShadow
        >
          <meshStandardMaterial
            map={palmTex}
            onBeforeCompile={wind}
            alphaTest={0.39}
            side={THREE.DoubleSide}
            roughness={0.78}
          />
        </instancedMesh>

        <instancedMesh
          ref={neemCrownRef}
          args={[treeCrownGeo, undefined, neems.length]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            map={neemTex}
            onBeforeCompile={wind}
            alphaTest={0.39}
            side={THREE.DoubleSide}
            roughness={0.84}
          />
        </instancedMesh>

        <instancedMesh
          ref={gulCrownRef}
          args={[treeCrownGeo, undefined, gulmohars.length]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            map={gulmoharTex}
            onBeforeCompile={wind}
            alphaTest={0.39}
            side={THREE.DoubleSide}
            roughness={0.84}
          />
        </instancedMesh>
      </group>

      {/* Flowering Ornamental Shrubs */}
      <instancedMesh ref={shrubRef} args={[shrubGeo, undefined, shrubs.length]} castShadow receiveShadow>
        <meshStandardMaterial map={shrubTex} alphaTest={0.4} side={THREE.DoubleSide} roughness={0.86} />
      </instancedMesh>
    </group>
  );
}

function wind(shader: THREE.WebGLProgramParametersWithUniforms) {
  shader.uniforms.elapsed = time;
  shader.uniforms.rain = wet;
  shader.vertexShader =
    'uniform float elapsed,rain;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      `
 vec4 mvPosition=instanceMatrix*vec4(transformed,1.);
 float phase=dot(mvPosition.xz,vec2(.23,.17))+elapsed*1.65;
 mvPosition.xz+=vec2(sin(phase)+.28*sin(3.1*phase),cos(.77*phase))*(.055+.135*rain)*smoothstep(.35,4.,mvPosition.y);
 mvPosition=modelViewMatrix*mvPosition;
 gl_Position=projectionMatrix*mvPosition;`,
    );
}
