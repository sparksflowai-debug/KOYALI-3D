import { finish, tile } from '../../three/nursery';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { MASTERPLAN, useAppStore } from '../../store/useAppStore';
import { createGroundPolygonGeometry, createLoopLineGeometry } from '../../three/geometry';
import { createGrassPBR, createPlotLabelTexture, createSandyPlotPBR } from '../../three/textures';
import type { PlotData } from '../../types/masterplan';

interface SinglePlotProps {
  plot: PlotData;
  grassMat: THREE.MeshStandardMaterial;
  sandyMat: THREE.MeshStandardMaterial;
  housePadMat: THREE.MeshStandardMaterial;
  selectedMat: THREE.MeshStandardMaterial;
  hoveredMat: THREE.MeshStandardMaterial;
  showNumbers: boolean;
  showDims: boolean;
  showAreas: boolean;
  showBoundaries: boolean;
  surfaceStyle: 'alternating' | 'grass';
  isSelected: boolean;
  isHovered: boolean;
}

function SinglePlot({
  plot,
  grassMat,
  sandyMat,
  housePadMat,
  selectedMat,
  hoveredMat,
  showNumbers,
  showDims,
  showAreas,
  showBoundaries,
  surfaceStyle,
  isSelected,
  isHovered,
}: SinglePlotProps) {
  const setSelectedPlot = useAppStore((s) => s.setSelectedPlot);
  const setHoveredPlot = useAppStore((s) => s.setHoveredPlot);
  const labelRef = useRef<THREE.Mesh>(null);
  const { camera } = useThree();

  const groundGeom = useMemo(() => createGroundPolygonGeometry(plot.polygon, 0.14), [plot.polygon]);
  const borderGeom = useMemo(() => createLoopLineGeometry(plot.polygon, 0.085), [plot.polygon]);
  const highlightBorderGeom = useMemo(() => createLoopLineGeometry(plot.polygon, 0.13), [plot.polygon]);

  // Ground-aligned label texture regenerated only when visibility toggles or selection change
  const labelTex = useMemo(() => {
    const areaTxt = `${Math.round(plot.areaSqFt).toLocaleString()} SQ.FT.`;
    return createPlotLabelTexture(
      plot.label,
      plot.dimensionsLabel,
      areaTxt,
      showNumbers,
      showDims,
      showAreas,
      isSelected,
      Boolean(plot.associatedBuilding),
    );
  }, [
    plot.label,
    plot.dimensionsLabel,
    plot.areaSqFt,
    plot.associatedBuilding,
    showNumbers,
    showDims,
    showAreas,
    isSelected,
  ]);

  useEffect(() => {
    return () => {
      labelTex.dispose();
    };
  }, [labelTex]);

  // Distance-based label fade to prevent clutter from very far away or while standing inside a house
  useFrame(() => {
    if (!labelRef.current) return;
    const mat = labelRef.current.material as THREE.MeshBasicMaterial;
    const d = Math.hypot(
      camera.position.x - plot.centroid[0],
      camera.position.y,
      camera.position.z - plot.centroid[1],
    );
    const hasText = showNumbers || showDims || showAreas;
    if (!hasText) {
      labelRef.current.visible = false;
      return;
    }
    // Always clearly visible from aerial & medium views; softly fade if camera is very close ground-level
    const opacity = isSelected
      ? 1.0
      : d < 12
        ? THREE.MathUtils.clamp((d - 5) / 7, 0.25, 0.9)
        : d > 290
          ? THREE.MathUtils.clamp(1 - (d - 290) / 80, 0.25, 1.0)
          : 0.98;
    mat.opacity = opacity;
    labelRef.current.visible = opacity > 0.04;
  });

  // Compute rotation so ground-aligned text lies neatly along the road angle
  const roadAngle = -Math.atan2(
    plot.roadEdge[1][1] - plot.roadEdge[0][1],
    plot.roadEdge[1][0] - plot.roadEdge[0][0],
  );
  // Keep text readable right-side up in North-up top view
  const normAngle =
    roadAngle > Math.PI / 2
      ? roadAngle - Math.PI
      : roadAngle < -Math.PI / 2
        ? roadAngle + Math.PI
        : roadAngle;

  // Alternate sandy/beige compacted gravel and lush green grass (matching Reference 1)
  const useSandy = surfaceStyle === 'alternating' && !plot.associatedBuilding && plot.plotNumber % 2 === 1;
  const mat = isSelected
    ? selectedMat
    : isHovered
      ? hoveredMat
      : plot.associatedBuilding
        ? housePadMat
        : useSandy
          ? sandyMat
          : grassMat;

  // Concrete boundary corner pegs at exact polygon corners
  const corners = plot.polygon;
  // Position label cleanly on the road verge just outside the compound wall on demo house plots
  const labelW = plot.associatedBuilding ? 4.4 : plot.side === 'east' ? 7.2 : 8.6;
  const labelH = labelW * 0.625;

  let labelX = plot.centroid[0];
  let labelZ = plot.centroid[1];
  if (plot.associatedBuilding) {
    const dx = plot.roadAccessPoint[0] - plot.centroid[0];
    const dz = plot.roadAccessPoint[1] - plot.centroid[1];
    const len = Math.hypot(dx, dz) || 1;
    // Place cleanly inside road edge apron just outside the house compound wall
    labelX = plot.roadAccessPoint[0] + (dx / len) * 1.15;
    labelZ = plot.roadAccessPoint[1] + (dz / len) * 1.15;
  }

  return (
    <group>
      {/* Interactive selectable plot polygon */}
      <mesh
        geometry={groundGeom}
        material={mat}
        position={[0, 0.025, 0]}
        receiveShadow
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoveredPlot(plot.id);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          if (useAppStore.getState().hoveredPlotId === plot.id) {
            setHoveredPlot(null);
            document.body.style.cursor = 'auto';
          }
        }}
        onClick={(e) => {
          e.stopPropagation();
          setSelectedPlot(plot.id, true);
        }}
      />

      {/* Crisp boundary lines */}
      {showBoundaries && (
        <lineLoop geometry={borderGeom}>
          <lineBasicMaterial
            color={isSelected ? '#ebd18a' : isHovered ? '#ffffff' : 'rgba(245,241,232,0.88)'}
            transparent
            opacity={isSelected || isHovered ? 1.0 : 0.72}
          />
        </lineLoop>
      )}

      {/* Thick glowing gold selection border */}
      {(isSelected || isHovered) && (
        <lineLoop geometry={highlightBorderGeom}>
          <lineBasicMaterial color={isSelected ? '#facc15' : '#ebd18a'} />
        </lineLoop>
      )}

      {/* Concrete boundary marker pegs on corners */}
      {showBoundaries &&
        corners.map(([cx, cz], i) => (
          <mesh key={i} position={[cx, 0.14, cz]} castShadow>
            <boxGeometry args={[0.2, 0.28, 0.2]} />
            <meshStandardMaterial color={isSelected ? '#d4af37' : '#e5dfd3'} roughness={0.78} />
          </mesh>
        ))}

      {/* Road-facing entrance apron indicator */}
      <mesh
        position={[plot.roadAccessPoint[0], 0.04, plot.roadAccessPoint[1]]}
        rotation={[0, -0.179, 0]}
        receiveShadow
      >
        <boxGeometry args={[1.05, 0.05, 2.4]} />
        <meshStandardMaterial color="#b9b09f" roughness={0.86} />
      </mesh>

      {/* Ground-aligned high-res label */}
      <mesh
        ref={labelRef}
        position={[labelX, plot.associatedBuilding ? 0.11 : 0.09, labelZ]}
        rotation={[-Math.PI / 2, 0, normAngle > 0.3 || normAngle < -0.3 ? -0.179 : 0]}
      >
        <planeGeometry args={[labelW, labelH]} />
        <meshBasicMaterial
          map={labelTex}
          transparent
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>
    </group>
  );
}

export function MasterplanPlots() {
  const selectedPlotId = useAppStore((s) => s.selectedPlotId);
  const hoveredPlotId = useAppStore((s) => s.hoveredPlotId);
  const overlays = useAppStore((s) => s.overlays);

  // Shared PBR materials across all 58 plots for optimal GPU memory & draw-call batching
  const materials = useMemo(() => {
    const grass = createGrassPBR(1, 1, 'lush');
    grass.map = tile(finish[3], 2, 2);
    const sandy = createSandyPlotPBR(1, 1);

    const grassMat = new THREE.MeshStandardMaterial({
      map: grass.map,
      normalMap: grass.normalMap,
      roughnessMap: grass.roughnessMap,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughness: 0.9,
      metalness: 0.0,
    });
    const sandyMat = new THREE.MeshStandardMaterial({
      map: sandy.map,
      normalMap: sandy.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.88,
      metalness: 0.0,
    });
    const housePadMat = new THREE.MeshStandardMaterial({
      map: grass.map,
      normalMap: grass.normalMap,
      color: '#cfe0c0',
      roughness: 0.88,
      metalness: 0.0,
    });
    const selectedMat = new THREE.MeshStandardMaterial({
      map: grass.map,
      color: '#d8be6a',
      emissive: '#a8841e',
      emissiveIntensity: 0.32,
      roughness: 0.7,
    });
    const hoveredMat = new THREE.MeshStandardMaterial({
      map: grass.map,
      color: '#b7ddb2',
      emissive: '#3f7c4f',
      emissiveIntensity: 0.25,
      roughness: 0.75,
    });

    const outerGeom = createGroundPolygonGeometry(MASTERPLAN.outerBoundary, 0.08);
    const outerBorder = createLoopLineGeometry(MASTERPLAN.outerBoundary, 0.12);

    return { grassMat, sandyMat, housePadMat, selectedMat, hoveredMat, outerGeom, outerBorder };
  }, []);

  return (
    <group name="koyali-masterplan-plots">
      {/* Exact outer site base slab */}
      <mesh geometry={materials.outerGeom} position={[0, -0.02, 0]} receiveShadow>
        <meshStandardMaterial color="#3c5e2c" roughness={0.95} />
      </mesh>
      <lineLoop geometry={materials.outerBorder}>
        <lineBasicMaterial color="#d4af37" transparent opacity={0.75} />
      </lineLoop>

      {/* All 58 independent interactive plots */}
      {MASTERPLAN.plots.map((plot) => (
        <SinglePlot
          key={plot.id}
          plot={plot}
          grassMat={materials.grassMat}
          sandyMat={materials.sandyMat}
          housePadMat={materials.housePadMat}
          selectedMat={materials.selectedMat}
          hoveredMat={materials.hoveredMat}
          showNumbers={overlays.plotNumbers}
          showDims={overlays.dimensions}
          showAreas={overlays.areas}
          showBoundaries={overlays.boundaries}
          surfaceStyle={overlays.surfaceStyle}
          isSelected={selectedPlotId === plot.id}
          isHovered={hoveredPlotId === plot.id}
        />
      ))}
    </group>
  );
}
