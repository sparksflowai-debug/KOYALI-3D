import { wet } from '../../three/profile';
import { Motion } from '../../three/road';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export type CarBodyStyle = 'suv' | 'sedan' | 'hatchback';

interface DetailedCarProps {
  style: CarBodyStyle;
  color: string;
  lightsOn: boolean;
  isNight: boolean;
  motion: Motion;
  beams: boolean;
}

/**
 * High-fidelity sculpted procedural vehicle with clearcoat metallic paint,
 * extruded contoured side-profile silhouette, alloy 5-spoke wheels, brake rotors,
 * tinted greenhouse glass, wing mirrors, dual-projector LED headlights, full-width
 * taillight bar, grille, roof rails (SUV), license plates, and soft contact shadow.
 * Forward direction is local -Z.
 */
export function DetailedCar({ style, color, lightsOn, isNight, motion, beams }: DetailedCarProps) {
  const sprung = useRef<THREE.Group>(null),
    rear = useRef<THREE.MeshStandardMaterial>(null),
    paint = useRef<THREE.MeshPhysicalMaterial>(null);
  const aim = useMemo(() => new THREE.Object3D(), []);
  const wheelRefs = useRef<(THREE.Group | null)[]>([]);

  const dims = useMemo(() => {
    if (style === 'suv') {
      return {
        width: 1.88,
        length: 4.55,
        wheelBase: 1.42,
        track: 0.9,
        wheelR: 0.37,
        wheelW: 0.25,
        cabinTop: 1.62,
        hoodY: 0.96,
        bodyPts: [
          [-2.22, 0.34],
          [-2.22, 0.84],
          [-1.78, 0.95],
          [-1.02, 1.02],
          [-0.45, 1.58],
          [1.22, 1.62],
          [1.92, 1.56],
          [2.16, 1.02],
          [2.24, 0.72],
          [2.16, 0.36],
        ] as [number, number][],
        glassPts: [
          [-0.92, 1.04],
          [-0.42, 1.51],
          [1.2, 1.54],
          [1.82, 1.49],
          [1.98, 1.04],
        ] as [number, number][],
      };
    }
    if (style === 'hatchback') {
      return {
        width: 1.74,
        length: 3.92,
        wheelBase: 1.24,
        track: 0.84,
        wheelR: 0.32,
        wheelW: 0.22,
        cabinTop: 1.42,
        hoodY: 0.82,
        bodyPts: [
          [-1.92, 0.28],
          [-1.92, 0.7],
          [-1.48, 0.82],
          [-0.86, 0.88],
          [-0.32, 1.38],
          [1.06, 1.4],
          [1.58, 1.3],
          [1.88, 0.84],
          [1.92, 0.34],
        ] as [number, number][],
        glassPts: [
          [-0.78, 0.9],
          [-0.28, 1.32],
          [1.04, 1.33],
          [1.46, 1.24],
          [1.68, 0.9],
        ] as [number, number][],
      };
    }
    // executive sedan
    return {
      width: 1.82,
      length: 4.58,
      wheelBase: 1.4,
      track: 0.88,
      wheelR: 0.33,
      wheelW: 0.23,
      cabinTop: 1.41,
      hoodY: 0.82,
      bodyPts: [
        [-2.24, 0.28],
        [-2.24, 0.68],
        [-1.76, 0.82],
        [-0.96, 0.9],
        [-0.36, 1.39],
        [0.86, 1.4],
        [1.54, 0.96],
        [2.16, 0.88],
        [2.24, 0.66],
        [2.18, 0.3],
      ] as [number, number][],
      glassPts: [
        [-0.86, 0.92],
        [-0.32, 1.33],
        [0.84, 1.34],
        [1.42, 0.95],
      ] as [number, number][],
    };
  }, [style]);

  // Sculpted extruded car chassis (side profile in XY extruded along Z, then rotated to align forward = -Z)
  const { bodyGeo, glassGeo, contactTex } = useMemo(() => {
    const bShape = new THREE.Shape();
    dims.bodyPts.forEach(([x, y], i) => (i === 0 ? bShape.moveTo(x, y) : bShape.lineTo(x, y)));
    bShape.closePath();
    const bg = new THREE.ExtrudeGeometry(bShape, {
      depth: dims.width - 0.16,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.06,
      bevelSegments: 4,
      curveSegments: 8,
    });
    // Center along Z, then rotate +90° around Y so -X (front of shape) becomes -Z (forward!)
    bg.translate(0, 0, -(dims.width - 0.16) / 2);
    bg.rotateY(-Math.PI / 2);
    bg.computeVertexNormals();

    const gShape = new THREE.Shape();
    dims.glassPts.forEach(([x, y], i) => (i === 0 ? gShape.moveTo(x, y) : gShape.lineTo(x, y)));
    gShape.closePath();
    const gg = new THREE.ExtrudeGeometry(gShape, {
      depth: dims.width + 0.002,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    gg.translate(0, 0, -(dims.width + 0.002) / 2);
    gg.rotateY(-Math.PI / 2);
    gg.computeVertexNormals();

    // Soft radial contact shadow canvas beneath vehicle
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 128, 12, 64, 128, 62);
    grad.addColorStop(0, 'rgba(0,0,0,0.68)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.34)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 256);
    const ct = new THREE.CanvasTexture(canvas);

    return { bodyGeo: bg, glassGeo: gg, contactTex: ct };
  }, [dims]);

  // Spin wheels smoothly
  useFrame((_, delta) => {
    const dRot = (motion.velocity * Math.min(delta, 0.05)) / dims.wheelR;
    if (sprung.current) {
      sprung.current.rotation.x = THREE.MathUtils.damp(
        sprung.current.rotation.x,
        motion.accel * 0.005,
        8,
        delta,
      );
      sprung.current.position.y =
        0.007 * Math.sin(motion.distance * 2.15) + 0.003 * Math.sin(motion.distance * 4.1);
    }
    if (rear.current) rear.current.emissiveIntensity = motion.accel < -0.45 ? 5.6 : lightsOn ? 1.7 : 0.24;
    if (paint.current) paint.current.clearcoatRoughness = 0.115 - 0.075 * wet.value;
    wheelRefs.current.forEach((w, i) => {
      if (w && i < 2) {
        w.rotation.order = 'YXZ';
        w.rotation.y = -motion.steer * 2.3;
      }
      if (w) w.rotation.x -= dRot;
    });
  });

  const halfL = dims.length / 2;
  const hw = dims.width / 2;

  return (
    <group>
      {/* Soft Ground Contact Shadow Blob */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[dims.width + 0.55, dims.length + 0.7]} />
        <meshBasicMaterial map={contactTex} transparent depthWrite={false} />
      </mesh>

      {/* Main Sculpted Automotive Clearcoat Paint Body */}
      <group ref={sprung}>
        <mesh geometry={bodyGeo} castShadow receiveShadow>
          <meshPhysicalMaterial
            ref={paint}
            color={color}
            metalness={0.62}
            roughness={0.22}
            clearcoat={1.0}
            clearcoatRoughness={0.05}
            envMapIntensity={1.55}
          />
        </mesh>

        {/* Tinted Reflective Glass Greenhouse */}
        <mesh geometry={glassGeo}>
          <meshPhysicalMaterial
            color="#0e1720"
            metalness={0.2}
            roughness={0.05}
            clearcoat={1.0}
            clearcoatRoughness={0.03}
            envMapIntensity={1.85}
          />
        </mesh>

        {/* Lower dark aerodynamic rocker skirts & wheel arch trim */}
        <mesh position={[0, 0.3, 0]} castShadow>
          <boxGeometry args={[dims.width + 0.02, 0.16, dims.length - 0.3]} />
          <meshStandardMaterial color="#16191d" roughness={0.65} metalness={0.2} />
        </mesh>

        {/* Front Grille + Chrome Accent Bars (-Z Front) */}
        <mesh position={[0, 0.62, -halfL - 0.01]}>
          <boxGeometry args={[dims.width * 0.52, 0.24, 0.06]} />
          <meshStandardMaterial color="#101214" roughness={0.45} metalness={0.5} />
        </mesh>
        {[-0.05, 0.05].map((gy, i) => (
          <mesh key={i} position={[0, 0.62 + gy, -halfL - 0.045]}>
            <boxGeometry args={[dims.width * 0.46, 0.022, 0.02]} />
            <meshStandardMaterial color="#d4d8dd" metalness={0.92} roughness={0.18} />
          </mesh>
        ))}
        {/* Front & Rear license plates */}
        <mesh position={[0, 0.44, -halfL - 0.045]}>
          <boxGeometry args={[0.48, 0.11, 0.02]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.56, halfL + 0.03]}>
          <boxGeometry args={[0.48, 0.11, 0.02]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.45} />
        </mesh>

        {/* Sculpted Dual-Projector LED Headlights + Daytime Running Light Bar */}
        {[-hw + 0.26, hw - 0.26].map((lx, i) => (
          <group key={i} position={[lx, 0.72, -halfL + 0.04]}>
            <mesh>
              <boxGeometry args={[0.36, 0.12, 0.09]} />
              <meshStandardMaterial
                color="#fffdf2"
                emissive="#ffe9b0"
                emissiveIntensity={lightsOn ? (isNight ? 4.2 : 1.8) : 0.35}
                toneMapped={!lightsOn}
              />
            </mesh>
          </group>
        ))}

        {/* Subtle night headlight ground beams */}
        <primitive object={aim} position={[0, 0.05, -10]} />
        {isNight && beams && (
          <spotLight
            target={aim}
            position={[0, 0.78, -halfL]}
            angle={0.45}
            penumbra={0.65}
            intensity={14}
            distance={18}
            color="#fff0cf"
          />
        )}

        {/* Full-Width Modern Connected LED Taillight Bar (+Z Rear) */}
        <mesh position={[0, 0.84, halfL - 0.02]}>
          <boxGeometry args={[dims.width - 0.22, 0.085, 0.08]} />
          <meshStandardMaterial
            ref={rear}
            color="#dc2626"
            emissive="#ef4444"
            emissiveIntensity={lightsOn ? (isNight ? 3.6 : 1.5) : 0.28}
            toneMapped={!lightsOn}
          />
        </mesh>

        {/* Mount glazing on the outer skin of each raked panel. */}
        {[
          [3, 4, -1],
          [style === 'sedan' ? 5 : 6, style === 'sedan' ? 6 : 7, 1],
        ].map(([i, j, end]) => {
          const [z0, y0] = dims.bodyPts[i],
            [z1, y1] = dims.bodyPts[j];
          const dz = z1 - z0,
            dy = y1 - y0,
            length = Math.hypot(dy, dz);
          return (
            <mesh
              key={end}
              position={[0, (y0 + y1) / 2 + (0.088 * dz) / length, (z0 + z1) / 2 - (0.088 * dy) / length]}
              rotation={[Math.atan2(dz, dy), 0, 0]}
            >
              <planeGeometry args={[dims.width - 0.16, length * 0.84]} />
              <meshPhysicalMaterial
                side={THREE.DoubleSide}
                color="#223039"
                metalness={0.43}
                roughness={0.16}
                clearcoat={1}
              />
            </mesh>
          );
        })}
        {[-1, 1].map((side) => (
          <group key={side}>
            <mesh position={[side * (hw + 0.04), dims.hoodY + 0.33, 0.31]}>
              <boxGeometry args={[0.016, 0.49, 0.104]} />
              <meshStandardMaterial color="#121719" />
            </mesh>
            <mesh position={[side * (hw - 0.22), 0.79, halfL + 0.014]}>
              <boxGeometry args={[0.31, 0.155, 0.04]} />
              <meshStandardMaterial
                color="#af1715"
                emissive="#be1f0b"
                emissiveIntensity={lightsOn ? 0.85 : 0.14}
              />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0.386, halfL - 0.038]}>
          <boxGeometry args={[dims.width - 0.14, 0.132, 0.104]} />
          <meshStandardMaterial color="#242523" />
        </mesh>
        {/* Side Wing Mirrors */}
        {[-hw - 0.07, hw + 0.07].map((mx, i) => (
          <mesh key={i} position={[mx, dims.hoodY + 0.08, -0.78]} castShadow>
            <boxGeometry args={[0.18, 0.11, 0.2]} />
            <meshPhysicalMaterial color={color} metalness={0.65} roughness={0.22} clearcoat={1.0} />
          </mesh>
        ))}

        {/* SUV Roof Rails & Skid Plate */}
        {style === 'suv' && (
          <>
            {[-0.64, 0.64].map((rx, i) => (
              <mesh key={i} position={[rx, dims.cabinTop + 0.06, 0.45]}>
                <boxGeometry args={[0.06, 0.06, 2.05]} />
                <meshStandardMaterial color="#cfd5dc" metalness={0.85} roughness={0.24} />
              </mesh>
            ))}
            <mesh position={[0, 0.32, -halfL - 0.02]}>
              <boxGeometry args={[1.08, 0.12, 0.06]} />
              <meshStandardMaterial color="#b4bac2" metalness={0.75} roughness={0.35} />
            </mesh>
          </>
        )}
      </group>
      {/* Detailed 5-Twin-Spoke Alloy Wheels + Rubber Tires + Brake Discs */}
      {[
        [-dims.track, dims.wheelR, -dims.wheelBase],
        [dims.track, dims.wheelR, -dims.wheelBase],
        [-dims.track, dims.wheelR, dims.wheelBase],
        [dims.track, dims.wheelR, dims.wheelBase],
      ].map(([wx, wy, wz], wi) => {
        const isRight = wx > 0;
        return (
          <group
            key={wi}
            position={[wx, wy, wz]}
            ref={(el) => {
              wheelRefs.current[wi] = el;
            }}
          >
            {/* Rubber tire */}
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[dims.wheelR, dims.wheelR, dims.wheelW, 20]} />
              <meshStandardMaterial color="#151719" roughness={0.88} metalness={0.05} />
            </mesh>
            {/* Inner recessed brake rotor disc */}
            <mesh position={[isRight ? 0.04 : -0.04, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[dims.wheelR * 0.52, dims.wheelR * 0.52, dims.wheelW * 0.55, 16]} />
              <meshStandardMaterial color="#6b7280" metalness={0.85} roughness={0.35} />
            </mesh>
            {/* Alloy rim barrel */}
            <mesh
              position={[isRight ? dims.wheelW * 0.42 : -dims.wheelW * 0.42, 0, 0]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <cylinderGeometry args={[dims.wheelR * 0.68, dims.wheelR * 0.68, 0.04, 18]} />
              <meshStandardMaterial color="#1e2226" metalness={0.85} roughness={0.28} />
            </mesh>
            {/* 5 machined silver alloy spokes */}
            {[0, 1, 2, 3, 4].map((si) => (
              <mesh
                key={si}
                position={[isRight ? dims.wheelW * 0.5 : -dims.wheelW * 0.5, 0, 0]}
                rotation={[(si * Math.PI * 2) / 5, 0, 0]}
              >
                <boxGeometry args={[0.028, dims.wheelR * 1.28, 0.048]} />
                <meshStandardMaterial color="#d8dde3" metalness={0.95} roughness={0.18} />
              </mesh>
            ))}
            {/* Center hub cap */}
            <mesh
              position={[isRight ? dims.wheelW * 0.51 : -dims.wheelW * 0.51, 0, 0]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <cylinderGeometry args={[0.065, 0.065, 0.03, 12]} />
              <meshStandardMaterial color="#d4af37" metalness={0.9} roughness={0.2} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
