import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { MASTERPLAN, useAppStore, virtualInput } from '../../store/useAppStore';
import { getRoadFrame } from '../../three/geometry';

const EYE_HEIGHT = 1.65;

export function CameraController() {
  const { camera, gl } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);

  const navigationMode = useAppStore((s) => s.navigationMode);
  const selectedPlotId = useAppStore((s) => s.selectedPlotId);
  const isTourPlaying = useAppStore((s) => s.isTourPlaying);
  const walkSpeed = useAppStore((s) => s.walkSpeed);
  const resetCounter = useAppStore((s) => s.resetCounter);
  const walkTargetPlotId = useAppStore((s) => s.walkTargetPlotId);
  const setCameraTelemetry = useAppStore((s) => s.setCameraTelemetry);
  const setTourProgress = useAppStore((s) => s.setTourProgress);
  const clearWalkTarget = useAppStore((s) => s.clearWalkTarget);

  const { centerSouth, centerNorth } = MASTERPLAN.roadEdges;
  const frame = useMemo(() => getRoadFrame(centerSouth, centerNorth), [centerSouth, centerNorth]);

  const toRoad = (s: number, off: number, y: number): THREE.Vector3 =>
    new THREE.Vector3(
      centerSouth[0] + frame.fwd.x * s + frame.right.x * off,
      y,
      centerSouth[1] + frame.fwd.y * s + frame.right.y * off,
    );

  // Smooth fly-to state for Aerial / Top-Down / Plot Focus transitions
  const transitionGoal = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const isFirstMount = useRef(true);

  // Walkthrough state (yaw/pitch + pressed keys + mouse drag)
  const keysPressed = useRef<Record<string, boolean>>({});
  const walkYaw = useRef(frame.rotY);
  const walkPitch = useRef(-0.02);
  const isDraggingLook = useRef(false);
  const lastPointer = useRef({ x: 0, y: 0 });
  const tourTRef = useRef(0);
  const stride = useRef(0);
  const reduced = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const telemetryClock = useRef(0);

  // Cinematic Tour spline curves (starts outside KOYALI gate -> through gate -> down central road -> aerial pullback!)
  const { tourPosCurve, tourTargetCurve } = useMemo(() => {
    const posPts = [
      toRoad(-22, -4.5, 4.2), // Outside facing grand KOYALI gateway
      toRoad(-11, -0.5, 3.0), // Approaching gate
      toRoad(2, 0.0, 2.7), // Passing cleanly beneath cantilevered wood soffit
      toRoad(38, 0.4, 3.4), // Cruising past Plot 30/33 & House 01
      toRoad(92, -0.6, 4.2), // Mid-avenue past Houses 02 & 04
      toRoad(162, 0.0, 6.0), // Past Houses 03 & 05
      toRoad(236, 4.0, 18.0), // Rising at north end
      toRoad(195, -52, 68.0), // High dramatic sweeping aerial angle
      toRoad(65, -72, 108.0), // Full masterplan golden overview
      toRoad(-40, -30, 56.0), // Returning toward entrance hero shot
    ];
    const targetPts = [
      toRoad(-4, 0, 3.4),
      toRoad(4, 0, 3.2),
      toRoad(28, 0, 2.2),
      toRoad(66, 0, 2.0),
      toRoad(124, 0, 2.0),
      toRoad(190, 0, 2.5),
      toRoad(140, 0, 1.0),
      toRoad(110, 0, 0.0),
      toRoad(115, 0, 0.0),
      toRoad(20, 0, 1.5),
    ];
    return {
      tourPosCurve: new THREE.CatmullRomCurve3(posPts, false, 'catmullrom', 0.45),
      tourTargetCurve: new THREE.CatmullRomCurve3(targetPts, false, 'catmullrom', 0.45),
    };
  }, [frame, centerSouth]);

  // House footprint collision boxes so walker never clips inside a building
  const houseColliders = useMemo(() => {
    return MASTERPLAN.plots
      .filter((p) => p.associatedBuilding !== null)
      .map((p) => ({
        x: p.centroid[0],
        z: p.centroid[1],
        r: p.side === 'east' ? 3.5 : 4.2,
      }));
  }, []);

  // Keyboard & mouse-drag look listeners for Walkthrough mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      keysPressed.current[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysPressed.current[e.code] = false;
    };
    const dom = gl.domElement;
    const onPointerDown = (e: PointerEvent) => {
      if (useAppStore.getState().navigationMode !== 'walk') return;
      isDraggingLook.current = true;
      lastPointer.current = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDraggingLook.current || useAppStore.getState().navigationMode !== 'walk') return;
      const dx = e.clientX - lastPointer.current.x;
      const dy = e.clientY - lastPointer.current.y;
      lastPointer.current = { x: e.clientX, y: e.clientY };
      walkYaw.current -= dx * 0.0045;
      walkPitch.current = THREE.MathUtils.clamp(walkPitch.current - dy * 0.0038, -0.55, 0.72);
    };
    const onPointerUp = () => {
      isDraggingLook.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [gl]);

  // Cancel any fly-to transition when the user manually drags/zooms the OrbitControls
  useEffect(() => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;
    const onStart = () => {
      transitionGoal.current = null;
    };
    ctrl.addEventListener('start', onStart);
    return () => ctrl.removeEventListener('start', onStart);
  }, []);

  // React to Navigation Mode / Selected Plot / Reset Camera changes
  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      // Opening hero shot: frames the grand KOYALI gateway AND the entire central avenue!
      const pos = toRoad(
        -Math.max(26, 4.2 + 29 / Math.max(0.47, window.innerWidth / window.innerHeight)),
        -3.75,
        3.55,
      );
      const tgt = toRoad(-4.2, 0, 3.45);
      camera.position.copy(pos);
      if (controlsRef.current) {
        controlsRef.current.target.copy(tgt);
        controlsRef.current.update();
      }
      return;
    }

    if (navigationMode === 'aerial') {
      transitionGoal.current = {
        pos: new THREE.Vector3(-74, 88, 138),
        target: new THREE.Vector3(0, 0, 8),
      };
    } else if (navigationMode === 'topdown') {
      // Exact North-Up masterplan view matching KOYALI.SS.230-Model.pdf with comfortable viewport margins
      transitionGoal.current = {
        pos: new THREE.Vector3(0, 342, 0.4),
        target: new THREE.Vector3(0, 0, 0),
      };
    } else if (navigationMode === 'focus' && selectedPlotId) {
      const plot = MASTERPLAN.plots.find((p) => p.id === selectedPlotId);
      if (plot) {
        const dx = plot.roadAccessPoint[0] - plot.centroid[0];
        const dz = plot.roadAccessPoint[1] - plot.centroid[1];
        const len = Math.hypot(dx, dz) || 1;
        const nx = dx / len;
        const nz = dz / len;
        const dist = plot.associatedBuilding ? 22 : 16;
        const elev = plot.associatedBuilding ? 11.5 : 13.5;
        transitionGoal.current = {
          pos: new THREE.Vector3(
            plot.centroid[0] + nx * dist + nz * 7,
            elev,
            plot.centroid[1] + nz * dist - nx * 7,
          ),
          target: new THREE.Vector3(plot.centroid[0], plot.associatedBuilding ? 2.4 : 0.2, plot.centroid[1]),
        };
      }
    } else if (navigationMode === 'walk') {
      transitionGoal.current = null;
      if (walkTargetPlotId) {
        const plot = MASTERPLAN.plots.find((p) => p.id === walkTargetPlotId);
        if (plot) {
          // Place walker cleanly on the road edge directly facing the chosen plot
          const dx = plot.centroid[0] - plot.roadAccessPoint[0];
          const dz = plot.centroid[1] - plot.roadAccessPoint[1];
          const len = Math.hypot(dx, dz) || 1;
          const wx = plot.roadAccessPoint[0] - (dx / len) * 2.8;
          const wz = plot.roadAccessPoint[1] - (dz / len) * 2.8;
          camera.position.set(wx, EYE_HEIGHT, wz);
          walkYaw.current = Math.atan2(-(dx / len), -(dz / len));
          walkPitch.current = 0.0;
        }
        clearWalkTarget();
      } else if (camera.position.y > 4.0) {
        // Spawn right outside the grand entrance gateway looking straight in!
        const startPos = toRoad(-16, 0, EYE_HEIGHT);
        camera.position.copy(startPos);
        walkYaw.current = frame.rotY;
        walkPitch.current = 0.02;
      }
    } else if (navigationMode === 'tour') {
      transitionGoal.current = null;
      tourTRef.current = 0;
    }
  }, [navigationMode, selectedPlotId, resetCounter, walkTargetPlotId]);

  // Also respond immediately to Reset button
  useEffect(() => {
    if (resetCounter === 0) return;
    transitionGoal.current = {
      pos: toRoad(
        -Math.max(26, 4.2 + 29 / Math.max(0.47, window.innerWidth / window.innerHeight)),
        -3.75,
        3.55,
      ),
      target: toRoad(-4.2, 0, 3.45),
    };
  }, [resetCounter]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (camera instanceof THREE.PerspectiveCamera) {
      const goal =
        navigationMode === 'walk'
          ? 62
          : navigationMode === 'focus'
            ? 39
            : navigationMode === 'tour'
              ? 49
              : 46;
      const f = THREE.MathUtils.damp(camera.fov, goal, 6, dt);
      if (Math.abs(camera.fov - f) > 0.0001) {
        camera.fov = f;
        camera.updateProjectionMatrix();
      }
    }

    if (navigationMode === 'walk') {
      // Apply virtual look pad delta from mobile touch controls
      if (virtualInput.lookDeltaX !== 0 || virtualInput.lookDeltaY !== 0) {
        walkYaw.current -= virtualInput.lookDeltaX * 0.0055;
        walkPitch.current = THREE.MathUtils.clamp(
          walkPitch.current - virtualInput.lookDeltaY * 0.0045,
          -0.55,
          0.72,
        );
        virtualInput.lookDeltaX = 0;
        virtualInput.lookDeltaY = 0;
      }

      const euler = new THREE.Euler(walkPitch.current, walkYaw.current, 0, 'YXZ');
      camera.quaternion.setFromEuler(euler);

      let moveFwd = 0;
      let moveStrafe = 0;
      if (keysPressed.current['KeyW'] || keysPressed.current['ArrowUp']) moveFwd += 1;
      if (keysPressed.current['KeyS'] || keysPressed.current['ArrowDown']) moveFwd -= 1;
      if (keysPressed.current['KeyD'] || keysPressed.current['ArrowRight']) moveStrafe += 1;
      if (keysPressed.current['KeyA'] || keysPressed.current['ArrowLeft']) moveStrafe -= 1;

      moveFwd += virtualInput.moveY;
      moveStrafe += virtualInput.moveX;

      if (Math.abs(moveFwd) > 0.01 || Math.abs(moveStrafe) > 0.01) {
        const speed =
          (walkSpeed / Math.max(1, Math.hypot(moveFwd, moveStrafe))) *
          (keysPressed.current['ShiftLeft'] ? 1.85 : 1.0);
        const fwd = new THREE.Vector3(-Math.sin(walkYaw.current), 0, -Math.cos(walkYaw.current));
        const right = new THREE.Vector3(Math.cos(walkYaw.current), 0, -Math.sin(walkYaw.current));
        const nextPos = camera.position
          .clone()
          .addScaledVector(fwd, moveFwd * speed * dt)
          .addScaledVector(right, moveStrafe * speed * dt);

        // Keep walker inside generous explored bounds & outside house solid walls
        nextPos.x = THREE.MathUtils.clamp(nextPos.x, -120, 120);
        nextPos.z = THREE.MathUtils.clamp(nextPos.z, -145, 175);
        nextPos.y = EYE_HEIGHT;

        let blocked = false;
        for (const col of houseColliders) {
          if (Math.hypot(nextPos.x - col.x, nextPos.z - col.z) < col.r) {
            blocked = true;
            break;
          }
        }
        const relX = nextPos.x - centerSouth[0],
          relZ = nextPos.z - centerSouth[1];
        const along = relX * frame.fwd.x + relZ * frame.fwd.y + 4.2;
        const across = relX * frame.right.x + relZ * frame.right.y;
        if (
          (Math.abs(along) < 1.96 && Math.abs(across - 5.45) < 1.96) ||
          (Math.abs(along) < 0.92 && ((across < -3.85 && across > -11.5) || (across > 7.25 && across < 12)))
        )
          blocked = true;
        if (!blocked) {
          stride.current += dt * speed;
          if (!reduced) nextPos.y += Math.sin(stride.current * 3.5) * 0.018;
          camera.position.copy(nextPos);
        }
      } else {
        camera.position.y = EYE_HEIGHT;
      }
    } else if (navigationMode === 'tour') {
      if (isTourPlaying) {
        tourTRef.current = (tourTRef.current + dt * 0.032) % 1.0;
        setTourProgress(tourTRef.current);
      }
      const phase = tourTRef.current;
      const eased = phase - (Math.sin(phase * 2 * Math.PI) * 0.56) / (2 * Math.PI);
      const p = tourPosCurve.getPointAt(eased);
      const t = tourTargetCurve.getPointAt(eased);
      camera.position.lerp(p, 1 - Math.exp(-5.0 * dt));
      if (controlsRef.current) {
        controlsRef.current.target.lerp(t, 1 - Math.exp(-5.0 * dt));
        controlsRef.current.update();
      } else {
        camera.lookAt(t);
      }
    } else {
      // Smooth fly-to for Aerial, Top-Down, and Plot Focus
      if (transitionGoal.current && controlsRef.current) {
        const k = 1 - Math.exp(-4.2 * dt);
        camera.position.lerp(transitionGoal.current.pos, k);
        controlsRef.current.target.lerp(transitionGoal.current.target, k);
        controlsRef.current.update();
        if (
          camera.position.distanceTo(transitionGoal.current.pos) < 0.25 &&
          controlsRef.current.target.distanceTo(transitionGoal.current.target) < 0.25
        ) {
          transitionGoal.current = null;
        }
      }
    }

    // Throttle compass & mini-map telemetry update to ~12 Hz to keep React UI feather-light
    telemetryClock.current += dt;
    if (telemetryClock.current > 0.08) {
      telemetryClock.current = 0;
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      const yaw = Math.atan2(dir.x, -dir.z);
      setCameraTelemetry({
        x: camera.position.x,
        y: camera.position.y,
        z: camera.position.z,
        yawRad: yaw,
      });
    }
  });

  const orbitEnabled = navigationMode !== 'walk' && navigationMode !== 'tour';

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={orbitEnabled}
      enableDamping
      dampingFactor={0.06}
      minDistance={navigationMode === 'focus' ? 6 : 8}
      maxDistance={360}
      maxPolarAngle={navigationMode === 'topdown' ? 0.05 : Math.PI / 2 - 0.035}
      minPolarAngle={0.01}
      panSpeed={1.1}
      rotateSpeed={0.72}
      zoomSpeed={0.95}
    />
  );
}
