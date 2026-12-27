import { Garden } from './Garden';
import { finish, tile } from '../../three/nursery';
import { useMemo } from 'react';
import { Footings } from './Detail';
import { softwareOnly } from '../../three/device';
import { software } from '../../three/cpu';
import { profiles } from '../../three/profile';
import { WeatherLayer } from './WeatherLayer';
import { Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { useAppStore } from '../../store/useAppStore';
import { SceneEnvironment } from './SceneEnvironment';
import { MasterplanPlots } from './MasterplanPlots';
import { RoadInfrastructure } from './RoadInfrastructure';
import { EntranceGateway } from './EntranceGateway';
import { ConceptualHouses } from './ConceptualHouses';
import { VegetationSystem } from './VegetationSystem';
import { CameraController } from './CameraController';

function SceneReadySignal() {
  const setSceneLoaded = useAppStore((s) => s.setSceneLoaded);
  useEffect(() => {
    const id = requestAnimationFrame(() => setSceneLoaded(true));
    return () => cancelAnimationFrame(id);
  }, [setSceneLoaded]);
  return null;
}

export function KoyaliScene() {
  const quality = useAppStore((s) => s.graphicsQuality);
  const setSelectedPlot = useAppStore((s) => s.setSelectedPlot);
  const [contextLost, setContextLost] = useState(false);

  const grass = useMemo(() => tile(finish[3], 126, 126), []);
  const dpr: [number, number] = [0.75, profiles[quality].dpr];

  if (contextLost) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-forest-950 text-ivory-100 p-6 text-center">
        <div className="glass-panel rounded-2xl p-8 max-w-md">
          <h2 className="font-display text-3xl text-gold-300 mb-3">3D Viewport Paused</h2>
          <p className="text-sm text-ivory-200/80 mb-5">
            WebGL graphics context was reset. Tap below to restore the interactive KOYALI masterplan.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-full bg-gold-400 text-forest-950 font-semibold text-sm hover:bg-gold-300 transition"
          >
            Reload 3D View
          </button>
        </div>
      </div>
    );
  }

  return (
    <Canvas
      shadows={quality !== 'performance'}
      dpr={dpr}
      camera={{ fov: 46, near: 0.25, far: 1400, position: [-36, 12, 148] }}
      gl={
        softwareOnly
          ? software
          : {
              antialias: true,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.04,
            }
      }
      onPointerMissed={() => {
        if (useAppStore.getState().navigationMode !== 'walk') {
          setSelectedPlot(null, false);
        }
      }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          setContextLost(true);
        });
      }}
      className="w-full h-full touch-none"
    >
      <Suspense fallback={null}>
        {softwareOnly ? (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.18, 0]}>
            <planeGeometry args={[1300, 1300, 10, 10]} />
            <meshStandardMaterial map={grass} color="#a8b18a" />
          </mesh>
        ) : (
          <SceneEnvironment />
        )}
        <WeatherLayer />
        <Garden />
        <MasterplanPlots />
        <Footings />
        <RoadInfrastructure />
        <EntranceGateway />
        <ConceptualHouses />
        <VegetationSystem />
        <CameraController />
        <SceneReadySignal />
      </Suspense>
    </Canvas>
  );
}
