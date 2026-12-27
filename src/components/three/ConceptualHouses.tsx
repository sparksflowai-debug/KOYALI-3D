import {Building} from './Detail'
import { useMemo } from 'react';
import { MASTERPLAN, useAppStore } from '../../store/useAppStore';
import {
  createConcretePBR,
  createPaverPBR,
  createPlasterPBR,
  createTravertinePBR,
  createWindowInteriorTexture,
  createWoodPBR,
} from '../../three/textures';
import type { PlotData } from '../../types/masterplan';
import * as THREE from 'three';

interface HouseMaterialPack {
  plasterIvory: THREE.MeshStandardMaterial;
  plasterWarm: THREE.MeshStandardMaterial;
  plasterSand: THREE.MeshStandardMaterial;
  plasterCharcoal: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  travertine: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  paver: THREE.MeshStandardMaterial;
  darkMetal: THREE.MeshStandardMaterial;
  glassRail: THREE.MeshPhysicalMaterial;
  brass: THREE.MeshStandardMaterial;
  interiorDay: THREE.CanvasTexture;
  interiorNight: THREE.CanvasTexture;
}

interface HouseProps {
  plot: PlotData;
  isNight: boolean;
  isGolden: boolean;
  mats: HouseMaterialPack;
}

/** Architectural window with projecting stone sill, sun-shade hood, dark aluminum frame & interior depth */
function WindowUnit({
  position,
  rotation = [0, 0, 0],
  size,
  isNight,
  isGolden,
  mats,
  hasHood = true,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  size: [number, number];
  isNight: boolean;
  isGolden: boolean;
  mats: HouseMaterialPack;
  hasHood?: boolean;
}) {
  const [w, h] = size;
  const lit = isNight || isGolden;
  const tex = isNight ? mats.interiorNight : mats.interiorDay;

  return (
    <group position={position} rotation={rotation}>
      {/* Deep recessed dark aluminum surround frame */}
      <mesh material={mats.darkMetal} castShadow>
        <boxGeometry args={[w + 0.16, h + 0.16, 0.14]} />
      </mesh>
      {/* Projecting concrete/stone window sill */}
      <mesh position={[0, -h / 2 - 0.08, 0.08]} material={mats.concrete} castShadow receiveShadow>
        <boxGeometry args={[w + 0.28, 0.08, 0.24]} />
      </mesh>
      {/* Subtle architectural sun-shade chajja / lintel hood (Indian climate authenticity!) */}
      {hasHood && (
        <mesh position={[0, h / 2 + 0.1, 0.14]} material={mats.concrete} castShadow>
          <boxGeometry args={[w + 0.32, 0.075, 0.34]} />
        </mesh>
      )}
      {/* Interior textured glass pane (curtains, room depth, warm glow at night) */}
      <mesh position={[0, 0, 0.075]}>
        <planeGeometry args={[w, h]} />
        <meshPhysicalMaterial
          map={tex}
          color={isNight ? '#ffefd2' : '#d8e6f0'}
          metalness={isNight ? 0.08 : 0.72}
          roughness={0.08}
          clearcoat={1.0}
          clearcoatRoughness={0.04}
          envMapIntensity={isNight ? 0.35 : 1.5}
          emissive={lit ? '#ffbe66' : '#000000'}
          emissiveMap={lit ? mats.interiorNight : undefined}
          emissiveIntensity={isNight ? 1.55 : isGolden ? 0.42 : 0}
          toneMapped={!isNight}
        />
      </mesh>
      {/* Slim outer center mullion */}
      <mesh position={[0, 0, 0.088]} material={mats.darkMetal}>
        <boxGeometry args={[0.055, h, 0.035]} />
      </mesh>
      {/* Horizontal transom bar on tall windows */}
      {h >= 1.9 && (
        <mesh position={[0, h * 0.2, 0.088]} material={mats.darkMetal}>
          <boxGeometry args={[w, 0.045, 0.035]} />
        </mesh>
      )}
    </group>
  );
}

/** Architectural exterior up/down LED wall sconce */
function WallSconce({
  position,
  rotation = [0, 0, 0],
  lit,
  mats,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  lit: boolean;
  mats: HouseMaterialPack;
}) {
  return (
    <group position={position} rotation={rotation}>
      <mesh material={mats.darkMetal}>
        <boxGeometry args={[0.11, 0.26, 0.1]} />
      </mesh>
      {[-0.135, 0.135].map((dy, i) => (
        <mesh key={i} position={[0, dy, 0.01]}>
          <boxGeometry args={[0.09, 0.025, 0.08]} />
          <meshStandardMaterial
            color={lit ? '#ffe8b5' : '#cbd5e1'}
            emissive={lit ? '#ffb852' : '#000000'}
            emissiveIntensity={lit ? 2.8 : 0}
            toneMapped={!lit}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Detailed front paneled teak entrance door with brass pull handle */
function MainDoor({
  position,
  mats,
}: {
  position: [number, number, number];
  mats: HouseMaterialPack;
}) {
  return (
    <group position={position}>
      {/* Frame */}
      <mesh material={mats.darkMetal} castShadow>
        <boxGeometry args={[1.18, 2.34, 0.16]} />
      </mesh>
      {/* Teak leaf */}
      <mesh position={[0, 0, 0.03]} material={mats.wood} castShadow>
        <boxGeometry args={[1.02, 2.22, 0.09]} />
      </mesh>
      {/* Recessed decorative horizontal inlays */}
      {[-0.55, 0, 0.55].map((dy, i) => (
        <mesh key={i} position={[0, dy, 0.08]} material={mats.darkMetal}>
          <boxGeometry args={[0.82, 0.025, 0.015]} />
        </mesh>
      ))}
      {/* Long luxury brass pull handle */}
      <mesh position={[0.34, 0.0, 0.13]} material={mats.brass}>
        <cylinderGeometry args={[0.018, 0.018, 0.68, 8]} />
      </mesh>
    </group>
  );
}

/** Rooftop utility cluster (solar water heater + overhead insulated tank + AC condenser) */
function RooftopDetails({
  position,
  mats,
}: {
  position: [number, number, number];
  mats: HouseMaterialPack;
}) {
  return (
    <group position={position}>
      {/* Elevated concrete plinth */}
      <mesh position={[-0.9, 0.12, -0.4]} material={mats.concrete} castShadow receiveShadow>
        <boxGeometry args={[1.3, 0.24, 1.3]} />
      </mesh>
      {/* Insulated dark-grey overhead water tank */}
      <mesh position={[-0.9, 0.72, -0.4]} castShadow>
        <cylinderGeometry args={[0.48, 0.48, 0.98, 16]} />
        <meshStandardMaterial color="#2a2f33" roughness={0.52} metalness={0.18} />
      </mesh>
      <mesh position={[-0.9, 1.24, -0.4]} castShadow>
        <cylinderGeometry args={[0.22, 0.46, 0.09, 16]} />
        <meshStandardMaterial color="#222629" roughness={0.5} />
      </mesh>

      {/* Solar water heater array (tilted glass collector + stainless cylindrical tank) */}
      <group position={[1.1, 0, -0.5]}>
        <mesh position={[0, 0.48, 0.42]} rotation={[0.52, 0, 0]} castShadow>
          <boxGeometry args={[1.45, 0.06, 1.1]} />
          <meshPhysicalMaterial
            color="#102033"
            metalness={0.85}
            roughness={0.14}
            clearcoat={0.9}
          />
        </mesh>
        <mesh position={[0, 0.85, -0.15]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.21, 0.21, 1.55, 16]} />
          <meshStandardMaterial color="#d4d8dc" metalness={0.86} roughness={0.22} />
        </mesh>
        {[-0.55, 0.55].map((lx, i) => (
          <mesh key={i} position={[lx, 0.42, -0.15]} material={mats.darkMetal}>
            <boxGeometry args={[0.06, 0.84, 0.06]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** Split AC outdoor condenser unit */
function ACUnit({
  position,
  rotation = [0, 0, 0],
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow>
        <boxGeometry args={[0.78, 0.54, 0.28]} />
        <meshStandardMaterial color="#e5e7eb" roughness={0.58} metalness={0.2} />
      </mesh>
      <mesh position={[-0.14, 0, 0.145]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.19, 0.19, 0.02, 14]} />
        <meshStandardMaterial color="#1f2428" roughness={0.6} />
      </mesh>
    </group>
  );
}

/** Sculpted architectural compound wall with stone piers, coping caps, louvered gate & pillar lamps */
function CompoundWall({
  w,
  d,
  mats,
  wallMat,
  lit,
  plotLabel,
}: {
  w: number;
  d: number;
  mats: HouseMaterialPack;
  wallMat: THREE.MeshStandardMaterial;
  lit: boolean;
  plotLabel: string;
}) {
  const hw = w / 2;
  const hd = d / 2;
  const h = 1.18;
  const gateW = w * 0.46;
  const wingW = (w - gateW) / 2;

  return (
    <group>
      {/* Rear wall + coping cap */}
      <mesh position={[0, h / 2, -hd]} material={wallMat} castShadow receiveShadow>
        <boxGeometry args={[w, h, 0.18]} />
      </mesh>
      <mesh position={[0, h + 0.045, -hd]} material={mats.darkMetal} castShadow>
        <boxGeometry args={[w + 0.08, 0.09, 0.26]} />
      </mesh>

      {/* Left & right side walls + coping caps */}
      {[-hw, hw].map((sx, idx) => (
        <group key={idx}>
          <mesh position={[sx, h / 2, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[0.18, h, d]} />
          </mesh>
          <mesh position={[sx, h + 0.045, 0]} material={mats.darkMetal} castShadow>
            <boxGeometry args={[0.26, 0.09, d + 0.08]} />
          </mesh>
        </group>
      ))}

      {/* Front masonry wing walls with inset slatted decorative fence */}
      {[-1, 1].map((side) => {
        const wx = side * (hw - wingW / 2);
        return (
          <group key={side}>
            {/* Lower solid plinth wall */}
            <mesh position={[wx, 0.44, hd]} material={wallMat} castShadow receiveShadow>
              <boxGeometry args={[wingW, 0.88, 0.2]} />
            </mesh>
            <mesh position={[wx, 0.9, hd]} material={mats.concrete}>
              <boxGeometry args={[wingW + 0.04, 0.06, 0.24]} />
            </mesh>
            {/* Upper horizontal dark steel louvers */}
            {[1.04, 1.16, 1.28].map((ly, li) => (
              <mesh key={li} position={[wx, ly, hd]} material={mats.darkMetal}>
                <boxGeometry args={[wingW - 0.12, 0.04, 0.06]} />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* Architectural stone gate piers + glowing pillar lamps */}
      {[-gateW / 2, gateW / 2].map((gx, i) => (
        <group key={i} position={[gx, 0, hd]}>
          <mesh position={[0, 0.78, 0]} material={mats.travertine} castShadow receiveShadow>
            <boxGeometry args={[0.38, 1.56, 0.38]} />
          </mesh>
          <mesh position={[0, 1.59, 0]} material={mats.darkMetal} castShadow>
            <boxGeometry args={[0.44, 0.08, 0.44]} />
          </mesh>
          {/* Warm bollard pillar lamp */}
          <mesh position={[0, 1.72, 0]}>
            <boxGeometry args={[0.22, 0.18, 0.22]} />
            <meshStandardMaterial
              color={lit ? '#ffebc0' : '#cfd6dc'}
              emissive={lit ? '#ffb957' : '#000000'}
              emissiveIntensity={lit ? 2.4 : 0}
              toneMapped={!lit}
            />
          </mesh>
          {/* Corner nameplate plaque on right pier */}
          {i === 1 && (
            <mesh position={[0, 1.18, 0.2]} material={mats.brass} name={`plaque-${plotLabel}`}>
              <boxGeometry args={[0.26, 0.14, 0.02]} />
            </mesh>
          )}
        </group>
      ))}

      {/* Luxury wood-and-steel slatted sliding entrance gate */}
      <group position={[0, 0.64, hd]}>
        <mesh material={mats.darkMetal} castShadow>
          <boxGeometry args={[gateW - 0.36, 1.16, 0.07]} />
        </mesh>
        {[-0.38, -0.19, 0, 0.19, 0.38].map((dy, i) => (
          <mesh key={i} position={[0, dy, 0.04]} material={mats.wood}>
            <boxGeometry args={[gateW - 0.56, 0.11, 0.025]} />
          </mesh>
        ))}
      </group>

      {/* Entryway ceramic planters framing gate */}
      {[-gateW / 2 - 0.55, gateW / 2 + 0.55].map((px, pi) => (
        <group key={pi} position={[px, 0, hd + 0.28]}>
          <mesh position={[0, 0.22, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.16, 0.44, 10]} />
            <meshStandardMaterial color="#4a4640" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.52, 0]}>
            <dodecahedronGeometry args={[0.24, 1]} />
            <meshStandardMaterial color="#3c6e2f" roughness={0.88} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Floating entrance steps with warm architectural LED strip glow */
function EntrySteps({
  position,
  lit,
  mats,
}: {
  position: [number, number, number];
  lit: boolean;
  mats: HouseMaterialPack;
}) {
  return (
    <group position={position}>
      {[0, 1].map((s) => (
        <group key={s} position={[0, 0.11 + s * 0.16, -s * 0.34]}>
          <mesh material={mats.concrete} castShadow receiveShadow>
            <boxGeometry args={[1.65, 0.12, 0.42]} />
          </mesh>
          <mesh position={[0, -0.06, 0.18]}>
            <boxGeometry args={[1.45, 0.025, 0.03]} />
            <meshStandardMaterial
              color={lit ? '#ffdfa0' : '#4a4e52'}
              emissive={lit ? '#ffba52' : '#000000'}
              emissiveIntensity={lit ? 2.2 : 0}
              toneMapped={!lit}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** House 01 (Plot 06 - East 25'x36'): Modern Single-Storey 2 BHK Bungalow */
function House01({ isNight, isGolden, mats }: HouseProps) {
  const lit = isNight || isGolden;
  return (
    <group>
      <CompoundWall w={6.7} d={9.8} mats={mats} wallMat={mats.plasterIvory} lit={lit} plotLabel="06" />
      {/* Interlocking paver driveway */}
      <mesh position={[-1.4, 0.07, 3.05]} material={mats.paver} receiveShadow>
        <boxGeometry args={[2.9, 0.08, 3.3]} />
      </mesh>
      {/* Raised stone plinth */}
      <mesh position={[0.2, 0.24, -0.6]} material={mats.concrete} castShadow receiveShadow>
        <boxGeometry args={[5.55, 0.48, 6.25]} />
      </mesh>
      {/* Main living plaster volume */}
      <mesh position={[0.2, 2.02, -0.6]} material={mats.plasterIvory} castShadow receiveShadow>
        <boxGeometry args={[5.3, 3.1, 5.9]} />
      </mesh>
      {/* Travertine plinth base accent */}
      <mesh position={[-1.2, 1.0, 2.38]} material={mats.travertine} castShadow>
        <boxGeometry args={[2.6, 1.1, 0.14]} />
      </mesh>
      {/* Warm teak accent entrance wall */}
      <mesh position={[1.45, 2.02, 2.38]} material={mats.wood} castShadow>
        <boxGeometry args={[2.15, 3.08, 0.14]} />
      </mesh>
      {/* Main recessed door + floating steps */}
      <MainDoor position={[0.92, 1.65, 2.45]} mats={mats} />
      <EntrySteps position={[0.92, 0.04, 2.95]} lit={lit} mats={mats} />
      {/* Roof overhang slab with warm teak soffit */}
      <mesh position={[0.1, 3.74, -0.08]} material={mats.darkMetal} castShadow receiveShadow>
        <boxGeometry args={[6.25, 0.3, 7.35]} />
      </mesh>
      <mesh position={[0.1, 3.57, -0.08]} material={mats.wood}>
        <boxGeometry args={[6.05, 0.06, 7.15]} />
      </mesh>
      {/* Raised parapet edge */}
      <mesh position={[0.1, 3.96, -0.08]} material={mats.plasterSand} castShadow>
        <boxGeometry args={[6.0, 0.18, 7.1]} />
      </mesh>
      {/* Pergola beams over front veranda */}
      {[-1.95, -1.4, -0.85, -0.3, 0.25].map((px, i) => (
        <mesh key={i} position={[px, 3.55, 2.95]} material={mats.wood} castShadow>
          <boxGeometry args={[0.1, 0.16, 1.65]} />
        </mesh>
      ))}
      <WindowUnit position={[-1.3, 2.02, 2.38]} size={[1.85, 1.45]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WindowUnit position={[2.86, 2.02, -0.8]} rotation={[0, Math.PI / 2, 0]} size={[1.8, 1.35]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WindowUnit position={[-2.46, 2.02, -0.8]} rotation={[0, -Math.PI / 2, 0]} size={[1.7, 1.3]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WindowUnit position={[0.2, 2.02, -3.57]} rotation={[0, Math.PI, 0]} size={[2.2, 1.3]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WallSconce position={[2.25, 2.1, 2.48]} lit={lit} mats={mats} />
      <WallSconce position={[-2.35, 2.1, 2.48]} lit={lit} mats={mats} />
      <ACUnit position={[2.98, 2.6, -2.5]} rotation={[0, Math.PI / 2, 0]} />
      <RooftopDetails position={[0.2, 4.02, -1.3]} mats={mats} />
    </group>
  );
}

/** House 02 (Plot 15 - East): Contemporary Single-Storey Garden Bungalow */
function House02({ isNight, isGolden, mats }: HouseProps) {
  const lit = isNight || isGolden;
  return (
    <group>
      <CompoundWall w={6.7} d={9.8} mats={mats} wallMat={mats.plasterSand} lit={lit} plotLabel="15" />
      <mesh position={[-1.6, 0.07, 3.15]} material={mats.paver} receiveShadow>
        <boxGeometry args={[2.7, 0.08, 3.1]} />
      </mesh>
      {/* Timber patio deck */}
      <mesh position={[0.6, 0.14, 2.55]} material={mats.wood} receiveShadow castShadow>
        <boxGeometry args={[4.4, 0.16, 2.2]} />
      </mesh>
      {/* Plinth */}
      <mesh position={[0, 0.28, -0.8]} material={mats.concrete} castShadow receiveShadow>
        <boxGeometry args={[5.75, 0.56, 5.85]} />
      </mesh>
      {/* Living volume */}
      <mesh position={[-0.65, 2.12, -0.8]} material={mats.plasterWarm} castShadow receiveShadow>
        <boxGeometry args={[4.2, 3.12, 5.5]} />
      </mesh>
      {/* Travertine monumental stone feature mass */}
      <mesh position={[1.85, 2.42, -0.3]} material={mats.travertine} castShadow receiveShadow>
        <boxGeometry args={[1.95, 3.7, 4.95]} />
      </mesh>
      {/* Floating flat canopy roof */}
      <mesh position={[0.0, 3.84, -0.4]} material={mats.plasterIvory} castShadow receiveShadow>
        <boxGeometry args={[6.45, 0.28, 6.95]} />
      </mesh>
      <mesh position={[0.0, 4.02, -0.4]} material={mats.darkMetal}>
        <boxGeometry args={[6.52, 0.08, 7.02]} />
      </mesh>
      {/* Wooden porch ceiling soffit */}
      <mesh position={[-0.6, 3.68, 2.2]} material={mats.wood}>
        <boxGeometry args={[4.5, 0.05, 1.5]} />
      </mesh>
      <MainDoor position={[1.85, 1.72, 2.2]} mats={mats} />
      <EntrySteps position={[1.85, 0.04, 2.85]} lit={lit} mats={mats} />
      <WindowUnit position={[-0.65, 3.32, 1.98]} size={[3.4, 0.45]} isNight={isNight} isGolden={isGolden} mats={mats} hasHood={false} />
      <WindowUnit position={[-0.65, 1.82, 1.98]} size={[2.85, 1.85]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WindowUnit position={[-0.65, 1.95, -3.57]} rotation={[0, Math.PI, 0]} size={[2.4, 1.45]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WindowUnit position={[-2.77, 1.95, -0.7]} rotation={[0, -Math.PI / 2, 0]} size={[2.2, 1.5]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WallSconce position={[0.98, 2.15, 2.24]} lit={lit} mats={mats} />
      <WallSconce position={[2.68, 2.15, 2.24]} lit={lit} mats={mats} />
      <RooftopDetails position={[0.0, 4.05, -1.2]} mats={mats} />
    </group>
  );
}

/** House 03 (Plot 24 - East): G+1 Modern Residential Home */
function House03({ isNight, isGolden, mats }: HouseProps) {
  const lit = isNight || isGolden;
  return (
    <group>
      <CompoundWall w={6.7} d={9.8} mats={mats} wallMat={mats.plasterIvory} lit={lit} plotLabel="24" />
      <mesh position={[-1.4, 0.07, 3.1]} material={mats.paver} receiveShadow>
        <boxGeometry args={[2.8, 0.08, 3.15]} />
      </mesh>
      {/* Ground floor podium */}
      <mesh position={[0, 1.65, -0.5]} material={mats.plasterIvory} castShadow receiveShadow>
        <boxGeometry args={[5.55, 3.15, 6.05]} />
      </mesh>
      {/* Charcoal architectural concrete upper cantilevered volume */}
      <mesh position={[0.25, 4.72, -0.15]} material={mats.plasterCharcoal} castShadow receiveShadow>
        <boxGeometry args={[5.85, 3.02, 6.65]} />
      </mesh>
      {/* Upper balcony wood soffit overhang */}
      <mesh position={[0.25, 3.21, 2.85]} material={mats.wood}>
        <boxGeometry args={[5.75, 0.06, 1.1]} />
      </mesh>
      {/* Frameless glass balcony railing + dark steel handrail */}
      <mesh position={[-1.35, 3.86, 3.18]} material={mats.glassRail}>
        <boxGeometry args={[2.35, 1.0, 0.06]} />
      </mesh>
      <mesh position={[-1.35, 4.38, 3.18]} material={mats.darkMetal}>
        <boxGeometry args={[2.38, 0.055, 0.08]} />
      </mesh>
      {/* Vertical architectural timber fins screen */}
      {[-0.1, 0.14, 0.38, 0.62, 0.86].map((fx, i) => (
        <mesh key={i} position={[fx, 4.72, 3.2]} material={mats.wood} castShadow>
          <boxGeometry args={[0.09, 2.85, 0.18]} />
        </mesh>
      ))}
      {/* Crisp white cantilevered roof parapet slab */}
      <mesh position={[0.25, 6.36, -0.1]} material={mats.plasterIvory} castShadow>
        <boxGeometry args={[6.2, 0.3, 7.0]} />
      </mesh>
      <mesh position={[0.25, 6.55, -0.1]} material={mats.darkMetal}>
        <boxGeometry args={[6.26, 0.08, 7.06]} />
      </mesh>
      <MainDoor position={[1.55, 1.55, 2.55]} mats={mats} />
      <EntrySteps position={[1.55, 0.04, 3.05]} lit={lit} mats={mats} />
      <WindowUnit position={[-1.1, 1.75, 2.54]} size={[2.05, 1.65]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WindowUnit position={[-1.3, 4.72, 3.18]} size={[2.05, 1.85]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WindowUnit position={[2.0, 4.72, 3.18]} size={[1.35, 1.45]} isNight={isNight} isGolden={isGolden} mats={mats} />
      {/* 360-degree rear & side windows */}
      <WindowUnit position={[0.0, 1.75, -3.54]} rotation={[0, Math.PI, 0]} size={[2.4, 1.45]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WindowUnit position={[0.25, 4.72, -3.49]} rotation={[0, Math.PI, 0]} size={[2.6, 1.55]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WindowUnit position={[3.19, 4.72, -0.2]} rotation={[0, Math.PI / 2, 0]} size={[1.85, 1.45]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WindowUnit position={[-2.69, 4.72, -0.2]} rotation={[0, -Math.PI / 2, 0]} size={[1.85, 1.45]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WallSconce position={[0.72, 1.9, 2.59]} lit={lit} mats={mats} />
      <WallSconce position={[2.35, 1.9, 2.59]} lit={lit} mats={mats} />
      <WallSconce position={[-2.42, 4.7, 3.24]} lit={lit} mats={mats} />
      <ACUnit position={[3.22, 3.9, -2.0]} rotation={[0, Math.PI / 2, 0]} />
      <RooftopDetails position={[0.25, 6.59, -1.2]} mats={mats} />
    </group>
  );
}

/** House 04 (Plot 37 - West 30'x45'): G+1 Duplex with Glass Balcony & Covered Parking */
function House04({ isNight, isGolden, mats }: HouseProps) {
  const lit = isNight || isGolden;
  return (
    <group>
      <CompoundWall w={8.1} d={12.2} mats={mats} wallMat={mats.plasterWarm} lit={lit} plotLabel="37" />
      {/* Interlocking paver covered carport */}
      <mesh position={[-2.0, 0.08, 3.5]} material={mats.paver} receiveShadow>
        <boxGeometry args={[3.55, 0.1, 4.9]} />
      </mesh>
      {/* Steel carport columns on concrete plinth pads */}
      {[-3.48, -0.62].map((cx, i) => (
        <group key={i} position={[cx, 0, 5.1]}>
          <mesh position={[0, 0.25, 0]} material={mats.concrete} castShadow>
            <boxGeometry args={[0.38, 0.5, 0.38]} />
          </mesh>
          <mesh position={[0, 1.72, 0]} material={mats.darkMetal} castShadow>
            <boxGeometry args={[0.26, 2.7, 0.26]} />
          </mesh>
        </group>
      ))}
      {/* Ground floor core */}
      <mesh position={[0.45, 1.72, -1.0]} material={mats.plasterIvory} castShadow receiveShadow>
        <boxGeometry args={[6.45, 3.24, 8.25]} />
      </mesh>
      {/* Lower travertine accent dado */}
      <mesh position={[1.4, 1.65, 3.15]} material={mats.travertine} castShadow>
        <boxGeometry args={[4.4, 3.15, 0.12]} />
      </mesh>
      {/* Upper cantilevered duplex over carport */}
      <mesh position={[-0.25, 4.86, 0.4]} material={mats.plasterSand} castShadow receiveShadow>
        <boxGeometry args={[7.45, 3.12, 9.65]} />
      </mesh>
      {/* Upper timber soffit under overhang */}
      <mesh position={[-2.0, 3.26, 3.4]} material={mats.wood}>
        <boxGeometry args={[3.8, 0.06, 4.2]} />
      </mesh>
      {/* Crisp dark roof fascia */}
      <mesh position={[-0.25, 6.58, 0.6]} material={mats.darkMetal} castShadow>
        <boxGeometry args={[7.85, 0.34, 10.35]} />
      </mesh>
      {/* Wide frameless glass balcony railing + top steel rail */}
      <mesh position={[-0.25, 3.88, 5.28]} material={mats.glassRail}>
        <boxGeometry args={[6.9, 1.05, 0.06]} />
      </mesh>
      <mesh position={[-0.25, 4.42, 5.28]} material={mats.darkMetal}>
        <boxGeometry args={[6.95, 0.055, 0.09]} />
      </mesh>
      {/* Feature vertical teak slatted wall */}
      {Array.from({ length: 7 }).map((_, i) => (
        <mesh key={i} position={[2.25 + i * 0.18, 4.86, 5.26]} material={mats.wood} castShadow>
          <boxGeometry args={[0.1, 2.95, 0.14]} />
        </mesh>
      ))}
      <MainDoor position={[2.6, 1.65, 3.24]} mats={mats} />
      <EntrySteps position={[2.6, 0.04, 3.78]} lit={lit} mats={mats} />
      <WindowUnit position={[0.95, 1.82, 3.23]} size={[2.2, 1.85]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WindowUnit position={[-1.4, 4.86, 5.24]} size={[3.15, 1.95]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WindowUnit position={[1.25, 4.86, 5.24]} size={[1.35, 1.85]} isNight={isNight} isGolden={isGolden} mats={mats} />
      {/* Rear & side windows */}
      <WindowUnit position={[0.2, 4.86, -4.45]} rotation={[0, Math.PI, 0]} size={[3.3, 1.65]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WindowUnit position={[0.2, 1.82, -5.15]} rotation={[0, Math.PI, 0]} size={[2.9, 1.55]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WindowUnit position={[-3.99, 4.86, 0.4]} rotation={[0, -Math.PI / 2, 0]} size={[2.6, 1.65]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WindowUnit position={[3.49, 4.86, 0.4]} rotation={[0, Math.PI / 2, 0]} size={[2.6, 1.65]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WallSconce position={[3.32, 2.0, 3.28]} lit={lit} mats={mats} />
      <WallSconce position={[-3.35, 4.85, 5.28]} lit={lit} mats={mats} />
      <ACUnit position={[3.62, 4.1, -2.5]} rotation={[0, Math.PI / 2, 0]} />
      <RooftopDetails position={[-0.25, 6.75, -1.6]} mats={mats} />
    </group>
  );
}

/** House 05 (Plot 45 - West): G+2 Three-Storey Contemporary Residence */
function House05({ isNight, isGolden, mats }: HouseProps) {
  const lit = isNight || isGolden;
  return (
    <group>
      <CompoundWall w={8.1} d={12.2} mats={mats} wallMat={mats.plasterIvory} lit={lit} plotLabel="45" />
      <mesh position={[0, 0.07, 4.35]} material={mats.paver} receiveShadow>
        <boxGeometry args={[6.9, 0.08, 2.8]} />
      </mesh>
      {/* Ground floor dark architectural concrete podium */}
      <mesh position={[0, 1.65, -0.4]} material={mats.plasterCharcoal} castShadow receiveShadow>
        <boxGeometry args={[6.85, 3.2, 8.65]} />
      </mesh>
      {/* First floor stepped warm ivory volume */}
      <mesh position={[-0.35, 4.76, 0.0]} material={mats.plasterIvory} castShadow receiveShadow>
        <boxGeometry args={[6.65, 3.02, 9.25]} />
      </mesh>
      {/* Second floor penthouse mass */}
      <mesh position={[0.4, 7.78, -0.4]} material={mats.plasterSand} castShadow receiveShadow>
        <boxGeometry args={[5.95, 2.94, 7.85]} />
      </mesh>
      {/* Double-height glazed staircase core */}
      <WindowUnit position={[2.35, 4.78, 4.65]} size={[1.55, 5.5]} isNight={isNight} isGolden={isGolden} mats={mats} hasHood={false} />
      {/* Rooftop pergola lounge with slatted shade rafters */}
      <mesh position={[-1.4, 9.42, 2.2]} material={mats.darkMetal} castShadow>
        <boxGeometry args={[3.5, 0.16, 2.7]} />
      </mesh>
      {[-2.8, -2.1, -1.4, -0.7, 0.0].map((px, i) => (
        <mesh key={i} position={[px, 9.3, 2.2]} material={mats.wood}>
          <boxGeometry args={[0.1, 0.1, 2.55]} />
        </mesh>
      ))}
      {[-2.85, -1.4, 0.05].map((px, i) => (
        <mesh key={i} position={[px, 8.0, 3.2]} material={mats.darkMetal} castShadow>
          <boxGeometry args={[0.16, 2.75, 0.16]} />
        </mesh>
      ))}
      {/* Frameless glass balcony railings on Level 1 & Level 2 */}
      <mesh position={[-1.4, 3.88, 4.68]} material={mats.glassRail}>
        <boxGeometry args={[4.25, 1.0, 0.06]} />
      </mesh>
      <mesh position={[-1.4, 4.4, 4.68]} material={mats.darkMetal}>
        <boxGeometry args={[4.3, 0.055, 0.08]} />
      </mesh>
      <mesh position={[-1.2, 6.88, 3.88]} material={mats.glassRail}>
        <boxGeometry args={[3.65, 1.0, 0.06]} />
      </mesh>
      <mesh position={[-1.2, 7.4, 3.88]} material={mats.darkMetal}>
        <boxGeometry args={[3.7, 0.055, 0.08]} />
      </mesh>
      {/* Timber soffit canopy trim */}
      <mesh position={[-0.35, 6.29, 4.42]} material={mats.wood} castShadow>
        <boxGeometry args={[6.85, 0.18, 0.85]} />
      </mesh>
      <MainDoor position={[1.55, 1.55, 3.96]} mats={mats} />
      <EntrySteps position={[1.55, 0.04, 4.48]} lit={lit} mats={mats} />
      <WindowUnit position={[-1.2, 1.75, 3.95]} size={[3.25, 1.95]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WindowUnit position={[-1.3, 4.76, 4.65]} size={[3.25, 1.95]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WindowUnit position={[0.4, 7.78, 3.55]} size={[3.45, 1.85]} isNight={isNight} isGolden={isGolden} mats={mats} />
      {/* Rear & side windows */}
      <WindowUnit position={[0.0, 4.76, -4.65]} rotation={[0, Math.PI, 0]} size={[3.1, 1.65]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WindowUnit position={[0.0, 1.75, -4.75]} rotation={[0, Math.PI, 0]} size={[2.8, 1.55]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WindowUnit position={[-3.69, 4.76, 0.0]} rotation={[0, -Math.PI / 2, 0]} size={[2.8, 1.65]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WindowUnit position={[2.99, 4.76, 0.0]} rotation={[0, Math.PI / 2, 0]} size={[2.8, 1.65]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WallSconce position={[-3.05, 1.95, 3.99]} lit={lit} mats={mats} />
      <WallSconce position={[2.45, 1.95, 3.99]} lit={lit} mats={mats} />
      <WallSconce position={[-3.28, 4.85, 4.68]} lit={lit} mats={mats} />
      <ACUnit position={[3.12, 6.95, -2.6]} rotation={[0, Math.PI / 2, 0]} />
      <RooftopDetails position={[1.1, 9.25, -2.1]} mats={mats} />
    </group>
  );
}

/** House 06 (Plot 53 - West): Luxury Two-Storey Villa with Reflecting Pool */
function House06({ isNight, isGolden, mats }: HouseProps) {
  const lit = isNight || isGolden;
  return (
    <group>
      <CompoundWall w={8.1} d={12.2} mats={mats} wallMat={mats.travertine} lit={lit} plotLabel="53" />
      {/* Interlocking stone driveway & pool deck */}
      <mesh position={[1.45, 0.07, 4.35]} material={mats.paver} receiveShadow>
        <boxGeometry args={[3.9, 0.08, 3.1]} />
      </mesh>
      {/* Luxury reflecting pool with travertine coping & reflective clearcoat water */}
      <mesh position={[-2.1, 0.08, 4.2]} material={mats.travertine} receiveShadow>
        <boxGeometry args={[3.25, 0.1, 2.85]} />
      </mesh>
      <mesh position={[-2.1, 0.135, 4.2]}>
        <boxGeometry args={[2.82, 0.03, 2.42]} />
        <meshPhysicalMaterial
          color={isNight ? '#16455d' : '#2684ad'}
          metalness={0.12}
          roughness={0.04}
          clearcoat={1.0}
          clearcoatRoughness={0.03}
          envMapIntensity={1.6}
          emissive={isNight ? '#1b6d8f' : '#000000'}
          emissiveIntensity={isNight ? 0.65 : 0}
        />
      </mesh>
      {/* Grand travertine ground villa mass */}
      <mesh position={[0.2, 1.85, -0.8]} material={mats.travertine} castShadow receiveShadow>
        <boxGeometry args={[6.85, 3.55, 8.25]} />
      </mesh>
      {/* Double-height entrance portico */}
      <mesh position={[1.4, 3.64, 3.92]} material={mats.darkMetal} castShadow>
        <boxGeometry args={[3.25, 0.34, 2.3]} />
      </mesh>
      <mesh position={[1.4, 3.45, 3.92]} material={mats.wood}>
        <boxGeometry args={[3.05, 0.05, 2.1]} />
      </mesh>
      {[0.12, 2.68].map((cx, i) => (
        <mesh key={i} position={[cx, 1.82, 4.65]} material={mats.travertine} castShadow>
          <boxGeometry args={[0.38, 3.52, 0.38]} />
        </mesh>
      ))}
      {/* Grand upper wrap balcony level */}
      <mesh position={[0.0, 5.18, -0.4]} material={mats.plasterIvory} castShadow receiveShadow>
        <boxGeometry args={[7.25, 3.12, 8.85]} />
      </mesh>
      {/* Upper teak ceiling overhang */}
      <mesh position={[0.0, 6.86, 0.0]} material={mats.wood} castShadow>
        <boxGeometry args={[7.78, 0.34, 9.78]} />
      </mesh>
      <mesh position={[0.0, 7.08, 0.0]} material={mats.darkMetal}>
        <boxGeometry args={[7.86, 0.1, 9.86]} />
      </mesh>
      {/* Wrap glass balcony rail */}
      <mesh position={[0.0, 4.22, 4.12]} material={mats.glassRail}>
        <boxGeometry args={[6.95, 1.05, 0.06]} />
      </mesh>
      <mesh position={[0.0, 4.76, 4.12]} material={mats.darkMetal}>
        <boxGeometry args={[7.0, 0.055, 0.08]} />
      </mesh>
      <MainDoor position={[1.4, 1.68, 3.36]} mats={mats} />
      <EntrySteps position={[1.4, 0.04, 3.98]} lit={lit} mats={mats} />
      <WindowUnit position={[-1.4, 1.88, 3.34]} size={[2.65, 2.25]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WindowUnit position={[-1.4, 5.18, 4.05]} size={[2.85, 2.15]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WindowUnit position={[1.7, 5.18, 4.05]} size={[2.45, 2.15]} isNight={isNight} isGolden={isGolden} mats={mats} />
      {/* Rear & side windows */}
      <WindowUnit position={[0.0, 5.18, -4.85]} rotation={[0, Math.PI, 0]} size={[3.6, 1.85]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WindowUnit position={[0.2, 1.88, -4.95]} rotation={[0, Math.PI, 0]} size={[3.1, 1.65]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WindowUnit position={[-3.65, 5.18, -0.4]} rotation={[0, -Math.PI / 2, 0]} size={[2.9, 1.75]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WindowUnit position={[3.65, 5.18, -0.4]} rotation={[0, Math.PI / 2, 0]} size={[2.9, 1.75]} isNight={isNight} isGolden={isGolden} mats={mats} />
      <WallSconce position={[0.35, 2.15, 4.86]} lit={lit} mats={mats} />
      <WallSconce position={[2.45, 2.15, 4.86]} lit={lit} mats={mats} />
      <WallSconce position={[-3.05, 5.2, 4.09]} lit={lit} mats={mats} />
      <WallSconce position={[3.2, 5.2, 4.09]} lit={lit} mats={mats} />
      <RooftopDetails position={[0.0, 7.12, -1.8]} mats={mats} />
    </group>
  );
}

export function ConceptualHouses() {
  const quality=useAppStore(s=>s.graphicsQuality);
  const lightingMode = useAppStore((s) => s.lightingMode);
  const isNight = lightingMode === 'night';
  const isGolden = lightingMode === 'golden';
  const lightsOn = isNight || isGolden;

  const mats = useMemo<HouseMaterialPack>(() => {
    const pIvory = createPlasterPBR('#f0ebe1', 2, 2);
    const pWarm = createPlasterPBR('#e6dfd2', 2, 2);
    const pSand = createPlasterPBR('#dcd3c2', 2, 2);
    const pChar = createPlasterPBR('#383f44', 2, 2);
    const conc = createConcretePBR(2, 2);
    const trav = createTravertinePBR(2, 1.5);
    const wood = createWoodPBR(2, 2);
    const paver = createPaverPBR(2.5, 2.5);

    return {
      plasterIvory: new THREE.MeshStandardMaterial({
        map: pIvory.map,
        normalMap: pIvory.normalMap,
        roughnessMap: pIvory.roughnessMap,
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughness: 0.88,
        metalness: 0.0,
      }),
      plasterWarm: new THREE.MeshStandardMaterial({
        map: pWarm.map,
        normalMap: pWarm.normalMap,
        roughnessMap: pWarm.roughnessMap,
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughness: 0.88,
        metalness: 0.0,
      }),
      plasterSand: new THREE.MeshStandardMaterial({
        map: pSand.map,
        normalMap: pSand.normalMap,
        roughnessMap: pSand.roughnessMap,
        normalScale: new THREE.Vector2(0.8, 0.8),
        roughness: 0.9,
        metalness: 0.0,
      }),
      plasterCharcoal: new THREE.MeshStandardMaterial({
        map: pChar.map,
        normalMap: pChar.normalMap,
        roughnessMap: pChar.roughnessMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughness: 0.84,
        metalness: 0.05,
      }),
      concrete: new THREE.MeshStandardMaterial({
        map: conc.map,
        normalMap: conc.normalMap,
        roughnessMap: conc.roughnessMap,
        normalScale: new THREE.Vector2(0.8, 0.8),
        roughness: 0.86,
        metalness: 0.04,
      }),
      travertine: new THREE.MeshStandardMaterial({
        map: trav.map,
        normalMap: trav.normalMap,
        normalScale: new THREE.Vector2(0.9, 0.9),
        roughness: 0.78,
        metalness: 0.02,
      }),
      wood: new THREE.MeshStandardMaterial({
        map: wood.map,
        normalMap: wood.normalMap,
        normalScale: new THREE.Vector2(0.7, 0.7),
        roughness: 0.62,
        metalness: 0.04,
      }),
      paver: new THREE.MeshStandardMaterial({
        map: paver.map,
        normalMap: paver.normalMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughness: 0.88,
        metalness: 0.02,
      }),
      darkMetal: new THREE.MeshStandardMaterial({
        color: '#1b2024',
        metalness: 0.78,
        roughness: 0.34,
      }),
      glassRail: new THREE.MeshPhysicalMaterial({
        color: '#95c4dd',
        transparent: true,
        opacity: 0.44,
        metalness: 0.15,
        roughness: 0.06,
        clearcoat: 1.0,
        envMapIntensity: 1.4,
      }),
      brass: new THREE.MeshStandardMaterial({
        color: '#c9a23a',
        metalness: 0.88,
        roughness: 0.24,
      }),
      interiorDay: createWindowInteriorTexture(false),
      interiorNight: createWindowInteriorTexture(true),
    };
  }, []);

  const housePlots = useMemo(
    () => MASTERPLAN.plots.filter((p) => p.associatedBuilding !== null),
    []
  );

  return (
    <group name="koyali-conceptual-houses">
      {housePlots.map((plot) => {
        const dx = plot.roadAccessPoint[0] - plot.centroid[0];
        const dz = plot.roadAccessPoint[1] - plot.centroid[1];
        const rotY = Math.atan2(dx, dz);

        let node: JSX.Element | null = null;
        if (plot.associatedBuilding === 'house-01')
          node = <House01 plot={plot} isNight={isNight} isGolden={isGolden} mats={mats} />;
        else if (plot.associatedBuilding === 'house-02')
          node = <House02 plot={plot} isNight={isNight} isGolden={isGolden} mats={mats} />;
        else if (plot.associatedBuilding === 'house-03')
          node = <House03 plot={plot} isNight={isNight} isGolden={isGolden} mats={mats} />;
        else if (plot.associatedBuilding === 'house-04')
          node = <House04 plot={plot} isNight={isNight} isGolden={isGolden} mats={mats} />;
        else if (plot.associatedBuilding === 'house-05')
          node = <House05 plot={plot} isNight={isNight} isGolden={isGolden} mats={mats} />;
        else if (plot.associatedBuilding === 'house-06')
          node = <House06 plot={plot} isNight={isNight} isGolden={isGolden} mats={mats} />;

        return (
          <group key={plot.id} position={[plot.centroid[0], 0.04, plot.centroid[1]]} rotation={[0, rotY, 0]}>
            <Building>{node}</Building>
            {/* Realistic warm porch/facade lighting at Golden Hour & Night */}
            {lightsOn && quality!=='performance' && (isNight||quality!=='balanced') && (
              <pointLight
                position={[0, 3.2, 4.8]}
                color="#ffcb7a"
                intensity={isNight ? 18 : 5.5}
                distance={18}
                decay={1.7}
              />
            )}
          </group>
        );
      })}
    </group>
  );
}
