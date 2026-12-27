import { street, approach } from '../../three/nursery';
import { Verge } from './Detail';
import { wet, profiles } from '../../three/profile';
import { pavement } from '../../three/road';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MASTERPLAN, useAppStore } from '../../store/useAppStore';
import { createSlabGeometry, getRoadFrame } from '../../three/geometry';
import { createAsphaltPBR, createConcretePBR, createDPWarningTexture } from '../../three/textures';
import { DetailedCar, type CarBodyStyle } from './DetailedCar';

interface CarState {
  t: number;
  speed: number;
  lane: number; // -1.35 or +1.35 m from centerline
  dir: 1 | -1;
  color: string;
  style: CarBodyStyle;
}

export function RoadInfrastructure() {
  const quality = useAppStore((s) => s.graphicsQuality);
  const lightingMode = useAppStore((s) => s.lightingMode);
  const showInfra = useAppStore((s) => s.overlays.infrastructure);
  const isNight = lightingMode === 'night';
  const isGolden = lightingMode === 'golden';
  const lightsOn = isNight || isGolden;

  const { centerSouth, centerNorth } = MASTERPLAN.roadEdges;
  const frame = useMemo(() => getRoadFrame(centerSouth, centerNorth), [centerSouth, centerNorth]);

  const roadMaps = useMemo(() => [street(1, 0.5), approach(), street(40, 1)], []);
  const asphaltPBR = useMemo(() => createAsphaltPBR(0.28, 0.28), []);
  const concretePBR = useMemo(() => createConcretePBR(1, 1), []);
  const dpWarningTex = useMemo(() => createDPWarningTexture(), []);

  // Exact road slab extruded from AutoCAD cyan polygon (19.08 ft / 5.82 m wide — no median!)
  const roadSlab = useMemo(() => createSlabGeometry(MASTERPLAN.roadPolygon, 0.08, 0.22), []);

  // Approach road extension outside the south entrance gate (visual context only, outside site boundary)
  const approachPos = useMemo(() => {
    const ext = 28;
    return [centerSouth[0] - frame.fwd.x * (ext / 2), 0.0, centerSouth[1] - frame.fwd.y * (ext / 2)] as [
      number,
      number,
      number,
    ];
  }, [centerSouth, frame]);

  // Helper to convert (s = distance north along road, offset = right perpendicular m) -> [x, z]
  const toRoadXZ = (s: number, offset: number): [number, number] => [
    centerSouth[0] + frame.fwd.x * s + frame.right.x * offset,
    centerSouth[1] + frame.fwd.y * s + frame.right.y * offset,
  ];

  // Streetlight positions along both shoulders (alternating staggered rhythm every 20m)
  const streetLights = useMemo(() => {
    const arr: { x: number; z: number; side: number; rotY: number }[] = [];
    for (let s = 14; s < frame.length - 8; s += 20) {
      const side = Math.floor(s / 20) % 2 === 0 ? 1 : -1;
      const [x, z] = toRoadXZ(s, side * 3.15);
      arr.push({ x, z, side, rotY: frame.rotY + (side > 0 ? Math.PI / 2 : -Math.PI / 2) });
    }
    return arr;
  }, [frame]);

  // Red electrical DP boxes at neat shoulder locations every ~48m (zero obstruction to plot entrances)
  const dpBoxes = useMemo(() => {
    const arr: { x: number; z: number; rotY: number }[] = [];
    for (const s of [22, 74, 126, 178, 224]) {
      const [x, z] = toRoadXZ(s, 3.35);
      arr.push({ x, z, rotY: frame.rotY - Math.PI / 2 });
    }
    return arr;
  }, [frame]);

  // Boundary wall segments along outer perimeter (West, North, East — South open for entrance!)
  const wallSegments = useMemo(() => {
    const ob = MASTERPLAN.outerBoundary;
    const segs: { x: number; z: number; len: number; rotY: number }[] = [];
    for (let i = 0; i < ob.length; i++) {
      const p0 = ob[i];
      const p1 = ob[(i + 1) % ob.length];
      // Skip southern edge where the main road & entrance gate sit
      const midZ = 0.5 * (p0[1] + p1[1]);
      if (midZ > 110) continue;
      const dx = p1[0] - p0[0];
      const dz = p1[1] - p0[1];
      const len = Math.hypot(dx, dz);
      segs.push({
        x: 0.5 * (p0[0] + p1[0]),
        z: 0.5 * (p0[1] + p1[1]),
        len,
        rotY: -Math.atan2(dz, dx),
      });
    }
    return segs;
  }, []);

  // Concrete kerbs along the road length
  const kerbWidth = 2.95; // half of 5.82m road + small kerb inset

  // Animated sculpted clearcoat vehicles cruising gently along the central road
  const motion = useMemo(
    () => Array.from({ length: 4 }, () => ({ velocity: 4, accel: 0, distance: 0, steer: 0 })),
    [],
  );
  const carRefs = useRef<(THREE.Group | null)[]>([]);
  const cars = useMemo<CarState[]>(
    () => [
      { t: 0.08, speed: 0.021, lane: 1.4, dir: 1, color: '#e8edf2', style: 'suv' }, // Pearl White Luxury SUV
      { t: 0.36, speed: 0.019, lane: -1.4, dir: -1, color: '#1b3b68', style: 'sedan' }, // Metallic Sapphire Sedan
      { t: 0.64, speed: 0.024, lane: 1.4, dir: 1, color: '#b51c24', style: 'hatchback' }, // Metallic Crimson Hatchback
      { t: 0.86, speed: 0.02, lane: -1.4, dir: -1, color: '#2e363e', style: 'suv' }, // Midnight Graphite SUV
    ],
    [],
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    cars.forEach((car, idx) => {
      const m = motion[idx],
        d = car.t * frame.length;
      const limit = car.speed * frame.length * (1 - 0.24 * wet.value);
      const approach = Math.exp(-Math.pow((d - 3) / 10, 2));
      const goal = limit * (1 - 0.52 * approach);
      const grip = 1 - 0.35 * wet.value;
      m.accel = THREE.MathUtils.clamp((goal - m.velocity) * 1.65, -3.6 * grip, 2.1 * grip);
      m.velocity += dt * m.accel;
      m.distance += m.velocity * dt;
      m.steer = 0.007 * Math.cos(d * 0.13) * car.dir;
      car.t += (car.dir * m.velocity * dt) / frame.length;
      if (car.t > 0.96) car.t = -0.06;
      if (car.t < -0.06) car.t = 0.96;
      const group = carRefs.current[idx];
      if (!group) return;
      const s = car.t * frame.length;
      const [x, z] = toRoadXZ(s, car.lane + 0.054 * Math.sin(s * 0.13));
      group.position.set(x, 0.1, z);
      group.rotation.y = frame.rotY - m.steer + (car.dir === -1 ? Math.PI : 0);
    });
  });

  // Crosswalk stripes near entrance gate
  const zebraCount = 7;

  // Center dashed line markings
  const dashPositions = useMemo(() => {
    const arr: { x: number; z: number }[] = [];
    for (let s = 10; s < frame.length - 6; s += 7.5) {
      const [x, z] = toRoadXZ(s, 0);
      arr.push({ x, z });
    }
    return arr;
  }, [frame]);

  return (
    <group name="koyali-road-infrastructure">
      {showInfra && <Verge />}
      {/* Main verified AutoCAD central access road with subtle wheel-track roughness sheen */}
      <mesh geometry={roadSlab} position={[0, 0.01, 0]} receiveShadow>
        <meshStandardMaterial
          onBeforeCompile={pavement}
          map={roadMaps[0]}
          normalMap={asphaltPBR.normalMap}
          roughnessMap={asphaltPBR.roughnessMap}
          normalScale={new THREE.Vector2(1.05, 1.05)}
          roughness={0.92}
          metalness={0.08}
          envMapIntensity={1.15}
        />
      </mesh>

      {/* External approach road connecting south entrance */}
      <mesh position={[approachPos[0], 0.04, approachPos[2]]} rotation={[0, frame.rotY, 0]} receiveShadow>
        <boxGeometry args={[6.4, 0.08, 28.5]} />
        <meshStandardMaterial
          onBeforeCompile={pavement}
          map={roadMaps[1]}
          normalMap={asphaltPBR.normalMap}
          roughnessMap={asphaltPBR.roughnessMap}
          roughness={0.9}
          metalness={0.06}
          envMapIntensity={1.05}
        />
      </mesh>

      {/* Cross-highway T-junction at bottom of approach road */}
      <mesh
        position={[centerSouth[0] - frame.fwd.x * 30, 0.035, centerSouth[1] - frame.fwd.y * 30]}
        rotation={[0, frame.rotY, 0]}
        receiveShadow
      >
        <boxGeometry args={[180, 0.07, 8.2]} />
        <meshStandardMaterial onBeforeCompile={pavement} map={roadMaps[2]} roughness={0.9} />
      </mesh>

      {/* Crisp road center dashes & continuous edge lines */}
      {dashPositions.map((dp, i) => (
        <mesh key={i} position={[dp.x, 0.095, dp.z]} rotation={[-Math.PI / 2, 0, frame.rotY]}>
          <planeGeometry args={[0.14, 3.2]} />
          <meshStandardMaterial color="#e8edf2" roughness={0.7} />
        </mesh>
      ))}
      {[-1, 1].map((side) => {
        const [x, z] = toRoadXZ(frame.length * 0.5, side * 2.68);
        return (
          <mesh key={side} position={[x, 0.095, z]} rotation={[-Math.PI / 2, 0, frame.rotY]}>
            <planeGeometry args={[0.12, frame.length - 6]} />
            <meshStandardMaterial color="#dfe4ea" roughness={0.75} />
          </mesh>
        );
      })}

      {/* Chamfered Concrete Kerbs with Painted Indian Black/Ivory Segments & Roadside Drain Grates */}
      {[-1, 1].map((side) => {
        const [x, z] = toRoadXZ(frame.length * 0.5, side * kerbWidth);
        return (
          <mesh key={side} position={[x, 0.09, z]} rotation={[0, frame.rotY, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.28, 0.16, frame.length - 1]} />
            <meshStandardMaterial
              map={concretePBR.map}
              normalMap={concretePBR.normalMap}
              color="#d4cfc4"
              roughness={0.84}
            />
          </mesh>
        );
      })}
      {/* Alternating crisp charcoal painted kerb markers near entrance & key intervals */}
      {Array.from({ length: 24 }).map((_, i) => {
        const s = 4 + i * 10;
        if (s > frame.length - 4) return null;
        return [-1, 1].map((side) => {
          const [x, z] = toRoadXZ(s, side * (kerbWidth - 0.02));
          return (
            <mesh key={`km-${i}-${side}`} position={[x, 0.1, z]} rotation={[0, frame.rotY, 0]}>
              <boxGeometry args={[0.3, 0.165, 2.2]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#22262a' : '#e8e2d4'} roughness={0.78} />
            </mesh>
          );
        });
      })}
      {/* Cast-iron roadside stormwater drainage grates */}
      {showInfra &&
        [18, 52, 86, 120, 154, 188, 222].map((s, gi) =>
          [-1, 1].map((side) => {
            const [x, z] = toRoadXZ(s, side * 2.52);
            return (
              <mesh
                key={`gr-${gi}-${side}`}
                position={[x, 0.098, z]}
                rotation={[-Math.PI / 2, 0, frame.rotY]}
              >
                <planeGeometry args={[0.36, 0.72]} />
                <meshStandardMaterial color="#1f2326" metalness={0.75} roughness={0.48} />
              </mesh>
            );
          }),
        )}
      {/* Low warm architectural bollard lights flanking entrance approach */}
      {showInfra &&
        [-2.5, -8.0, 2.5, 9.5].map((s, bi) =>
          [-1, 1].map((side) => {
            const [x, z] = toRoadXZ(s, side * 3.55);
            return (
              <group key={`bl-${bi}-${side}`} position={[x, 0, z]}>
                <mesh position={[0, 0.36, 0]} castShadow>
                  <cylinderGeometry args={[0.075, 0.085, 0.72, 10]} />
                  <meshStandardMaterial color="#1c2024" metalness={0.75} roughness={0.32} />
                </mesh>
                <mesh position={[0, 0.62, 0]}>
                  <cylinderGeometry args={[0.07, 0.07, 0.14, 10]} />
                  <meshStandardMaterial
                    color={lightsOn ? '#ffebbc' : '#9ca3af'}
                    emissive={lightsOn ? '#ffba52' : '#000000'}
                    emissiveIntensity={isNight ? 2.8 : isGolden ? 1.0 : 0}
                    toneMapped={!lightsOn}
                  />
                </mesh>
              </group>
            );
          }),
        )}

      {/* Zebra crossing just inside entrance */}
      {Array.from({ length: zebraCount }).map((_, i) => {
        const off = -2.1 + i * 0.7;
        const [x, z] = toRoadXZ(5.5, off);
        return (
          <mesh key={i} position={[x, 0.097, z]} rotation={[-Math.PI / 2, 0, frame.rotY]}>
            <planeGeometry args={[0.38, 2.2]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.72} />
          </mesh>
        );
      })}

      {/* Elegant Perimeter Compound Wall (keeps south open for KOYALI gateway) */}
      {wallSegments.map((seg, i) => (
        <group key={i} position={[seg.x, 0, seg.z]} rotation={[0, seg.rotY, 0]}>
          {/* Main masonry wall */}
          <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
            <boxGeometry args={[seg.len, 1.8, 0.24]} />
            <meshStandardMaterial color="#e6dfd1" roughness={0.88} />
          </mesh>
          {/* Charcoal coping cap */}
          <mesh position={[0, 1.86, 0]} castShadow>
            <boxGeometry args={[seg.len + 0.08, 0.12, 0.34]} />
            <meshStandardMaterial color="#2a2f2e" roughness={0.7} />
          </mesh>
          {/* Architectural stone piers every ~12m */}
          {Array.from({ length: Math.max(2, Math.floor(seg.len / 14)) }).map((_, pi, arr) => {
            const px = -seg.len / 2 + (pi / (arr.length - 1)) * seg.len;
            return (
              <mesh key={pi} position={[px, 1.05, 0]} castShadow>
                <boxGeometry args={[0.45, 2.1, 0.42]} />
                <meshStandardMaterial color="#cfc5b2" roughness={0.82} />
              </mesh>
            );
          })}
        </group>
      ))}

      {/* Streetlights */}
      {showInfra &&
        streetLights.map((sl, i) => (
          <group key={i} position={[sl.x, 0, sl.z]} rotation={[0, sl.rotY, 0]}>
            {/* Concrete base */}
            <mesh position={[0, 0.25, 0]} castShadow>
              <cylinderGeometry args={[0.14, 0.18, 0.5, 8]} />
              <meshStandardMaterial color="#a8a59e" roughness={0.85} />
            </mesh>
            {/* Dark charcoal tapered pole */}
            <mesh position={[0, 3.1, 0]} castShadow>
              <cylinderGeometry args={[0.055, 0.095, 5.4, 8]} />
              <meshStandardMaterial color="#1f2428" metalness={0.75} roughness={0.35} />
            </mesh>
            {/* Curved horizontal luminaire arm reaching slightly over road */}
            <mesh position={[0, 5.75, 0.55]} rotation={[Math.PI / 2 - 0.1, 0, 0]} castShadow>
              <cylinderGeometry args={[0.038, 0.048, 1.25, 8]} />
              <meshStandardMaterial color="#1f2428" metalness={0.75} roughness={0.35} />
            </mesh>
            {/* Lamp housing */}
            <mesh position={[0, 5.82, 1.1]}>
              <boxGeometry args={[0.28, 0.09, 0.48]} />
              <meshStandardMaterial color="#1b1f23" metalness={0.7} roughness={0.3} />
            </mesh>
            {/* Glowing LED diffuser */}
            <mesh position={[0, 5.76, 1.1]}>
              <boxGeometry args={[0.22, 0.03, 0.4]} />
              <meshStandardMaterial
                color={lightsOn ? '#ffe7b3' : '#cfd6dc'}
                emissive={isNight ? '#ffbe63' : isGolden ? '#ffb755' : '#000000'}
                emissiveIntensity={isNight ? 3.2 : isGolden ? 1.1 : 0}
                toneMapped={!isNight}
              />
            </mesh>
            {/* Real light pool at night (every 2nd pole for strong FPS) */}
            {isNight && i % 2 === 0 && i / 2 < profiles[quality].lights && (
              <pointLight position={[0, 5.5, 1.1]} color="#ffc978" intensity={14} distance={24} decay={1.8} />
            )}
          </group>
        ))}

      {/* Red Weather-Resistant Electrical DP Boxes */}
      {showInfra &&
        dpBoxes.map((dp, i) => (
          <group key={i} position={[dp.x, 0, dp.z]} rotation={[0, dp.rotY, 0]}>
            {/* Concrete mounting plinth */}
            <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.98, 0.28, 0.62]} />
              <meshStandardMaterial color="#9e9b95" roughness={0.9} />
            </mesh>
            {/* Main RAL-3020 Red weather-resistant metal cabinet */}
            <mesh position={[0, 0.92, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.82, 1.28, 0.46]} />
              <meshStandardMaterial color="#b91c1c" metalness={0.45} roughness={0.42} />
            </mesh>
            {/* Sloped rain hood */}
            <mesh position={[0, 1.59, 0.02]} rotation={[0.08, 0, 0]} castShadow>
              <boxGeometry args={[0.9, 0.06, 0.56]} />
              <meshStandardMaterial color="#8f1414" metalness={0.5} roughness={0.4} />
            </mesh>
            {/* Front warning door decal facing road */}
            <mesh position={[0, 0.92, 0.236]}>
              <planeGeometry args={[0.72, 1.12]} />
              <meshStandardMaterial map={dpWarningTex} metalness={0.3} roughness={0.48} />
            </mesh>
            {/* Side metal latch */}
            <mesh position={[0.28, 0.92, 0.25]}>
              <boxGeometry args={[0.04, 0.16, 0.03]} />
              <meshStandardMaterial color="#1f2937" metalness={0.8} roughness={0.3} />
            </mesh>
          </group>
        ))}

      {/* Realistic Sculpted Clearcoat Vehicles */}
      {cars.map((car, i) => (
        <group
          key={i}
          ref={(el) => {
            carRefs.current[i] = el;
          }}
        >
          <DetailedCar
            style={car.style}
            color={car.color}
            lightsOn={lightsOn}
            isNight={isNight}
            motion={motion[i]}
            beams={quality !== 'performance'}
          />
        </group>
      ))}
    </group>
  );
}
