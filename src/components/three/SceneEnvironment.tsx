import { useFrame } from '@react-three/fiber';
import { profiles, climate, time, wet } from '../../three/profile';
import { N8AO } from '@react-three/postprocessing';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Environment, Lightformer } from '@react-three/drei';
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { useAppStore } from '../../store/useAppStore';
import { createGrassPBR, mulberry32 } from '../../three/textures';

const SKY_VERT = `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAG = `
  uniform vec3 uTopColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uGroundColor;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uCloudColor;
  uniform vec3 uCloudShadow;
  uniform float uSunIntensity;
  uniform float uStarIntensity;
  uniform float uCloudOpacity,elapsed,rain;
  varying vec3 vWorldPos;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float hash2(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash2(i);
    float b = hash2(i + vec2(1.0, 0.0));
    float c = hash2(i + vec2(0.0, 1.0));
    float d = hash2(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise2(p);
      p = rot * p * 2.04;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 d = normalize(vWorldPos);
    float h = d.y;
    vec3 col;
    if (h >= 0.0) {
      float t = pow(h, 0.52);
      col = mix(uHorizonColor, uTopColor, t);
    } else {
      col = mix(uHorizonColor, uGroundColor, clamp(-h * 4.0, 0.0, 1.0));
    }

    vec3 sunN = normalize(uSunDir);
    float sunDot = max(dot(d, sunN), 0.0);

    // Volumetric-style soft procedural cumulus clouds backlit by sun (GTA VI dramatic sky mood!)
    if (h > 0.025 && uCloudOpacity > 0.01) {
      vec2 cuv = d.xz / (h + 0.19) * 1.15;
      float n = fbm(cuv + vec2(1.7+elapsed*.008, -0.9));
      float detail = fbm(cuv * 2.6 + vec2(-2.1+elapsed*.017, 3.4));
      float density = smoothstep(0.46, 0.78, n * 0.78 + detail * 0.28);
      float rim = pow(sunDot, 5.0) * 0.65;
      vec3 cCol = mix(uCloudShadow, uCloudColor, smoothstep(0.25, 0.85, detail + rim));
      cCol += uSunColor * rim * 0.42;
      float fade = smoothstep(0.025, 0.18, h) * (1.-smoothstep(0.55,0.95,h*.85));
      col = mix(col, cCol, density * fade * uCloudOpacity);
    }

    // Soft atmospheric sun/moon glow + crisp disc
    col += uSunColor * pow(sunDot, 10.0) * 0.26 * uSunIntensity;
    col += uSunColor * pow(sunDot, 180.0) * 0.88 * uSunIntensity;
    col += uSunColor * smoothstep(0.9985, 0.9996, sunDot) * 2.2 * uSunIntensity;

    // Subtle procedural stars for night sky
    if (uStarIntensity > 0.01 && h > 0.08) {
      vec3 cell = floor(d * 220.0);
      float s = hash(cell);
      if (s > 0.995) {
        float twinkle = (s - 0.995) / 0.005;
        col += vec3(0.88, 0.92, 1.0) * twinkle * uStarIntensity * smoothstep(0.08, 0.35, h);
      }
    }

    col=mix(col,vec3(.32,.39,.48)*(.38+.42*noise2(d.xz*5.+elapsed*.018))*(1.-uStarIntensity*.74),rain*.9);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function SceneEnvironment() {
  const lightingMode = useAppStore((s) => s.lightingMode);
  const quality = useAppStore((s) => s.graphicsQuality);

  const presets = useMemo(
    () => ({
      day: {
        top: '#2e6ab8',
        horizon: '#c9e2f5',
        ground: '#7e997a',
        sunPos: [95, 130, 65] as [number, number, number],
        sunColor: '#fff6e3',
        sunIntensity: 2.9,
        hemiSky: '#b7daf7',
        hemiGround: '#4a5e3a',
        hemiIntensity: 0.95,
        ambient: 0.22,
        fogColor: '#c7dff0',
        fogNear: 95,
        fogFar: 490,
        star: 0.0,
        sunDisc: 1.0,
        bloomIntensity: 0.14,
        bloomThreshold: 1.1,
      },
      golden: {
        top: '#456799',
        horizon: '#f6d6ae',
        ground: '#5d5342',
        sunPos: [-125, 42, 78] as [number, number, number],
        sunColor: '#ffdbac',
        sunIntensity: 3.1,
        hemiSky: '#f3cfa0',
        hemiGround: '#3d452c',
        hemiIntensity: 0.72,
        ambient: 0.18,
        fogColor: '#eed1b2',
        fogNear: 68,
        fogFar: 425,
        star: 0.0,
        sunDisc: 1.35,
        bloomIntensity: 0.28,
        bloomThreshold: 0.95,
      },
      night: {
        top: '#050b16',
        horizon: '#142238',
        ground: '#0a1218',
        sunPos: [-70, 95, -90] as [number, number, number],
        sunColor: '#a8c6f0',
        sunIntensity: 0.55,
        hemiSky: '#1e3252',
        hemiGround: '#111815',
        hemiIntensity: 0.34,
        ambient: 0.1,
        fogColor: '#0e192b',
        fogNear: 140,
        fogFar: 520,
        star: 1.1,
        sunDisc: 0.45,
        bloomIntensity: 0.62,
        bloomThreshold: 0.72,
      },
    }),
    [],
  );

  const p = presets[lightingMode];
  const profile = profiles[quality],
    sun = useRef<THREE.DirectionalLight>(null);
  const reduced = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const target = useMemo(() => new THREE.Object3D(), []);
  const anchor = useMemo(() => new THREE.Vector3(), []);
  const pos = useMemo(() => new THREE.Vector3(...p.sunPos), []);
  const color = useMemo(() => new THREE.Color(), []);
  useFrame(({ camera, scene, gl }, delta) => {
    const dt = Math.min(delta, 0.15),
      k = 1 - Math.exp(-dt * 1.45),
      rain = wet.value;
    const L = sun.current;
    if (!L) return;
    pos.lerp(anchor.set(...p.sunPos), k);
    const extent = THREE.MathUtils.clamp(camera.position.y * 1.6 + 32, 44, 172);
    const c = L.shadow.camera;
    camera
      .getWorldDirection(anchor)
      .multiplyScalar(Math.min(38, extent * 0.55))
      .add(camera.position);
    anchor.y = 0;
    if (camera.position.y > 100) anchor.set(0, 0, 0);
    target.position.copy(anchor);
    target.updateMatrixWorld();
    L.position.copy(pos).normalize().multiplyScalar(225).add(anchor);
    if (Math.abs(c.right - extent) > 0.5) {
      c.left = c.bottom = -extent;
      c.right = c.top = extent;
      c.updateProjectionMatrix();
    }
    const flash = rain > 0.94 && !reduced ? Math.pow(Math.max(0, Math.cos(time.value * 0.59)), 240) * 1.9 : 0;
    L.intensity = THREE.MathUtils.damp(L.intensity, p.sunIntensity * (1 - rain * 0.73) + flash, 2.4, dt);
    L.color.lerp(color.set(p.sunColor), k);
    const f = scene.fog as THREE.Fog;
    f.near = p.fogNear * (1 - 0.84 * rain);
    f.far = p.fogFar * (1 - 0.55 * rain);
    f.color.set(p.fogColor).lerp(color.set(lightingMode === 'night' ? '#182535' : '#a2adb6'), rain);
    gl.toneMappingExposure = THREE.MathUtils.damp(
      gl.toneMappingExposure,
      lightingMode === 'night' ? 1.22 : 1 + rain * 0.09,
      2,
      dt,
    );
    const u = skyMaterial.uniforms;
    u.uSunDir.value.copy(pos).normalize();
    u.uTopColor.value.lerp(color.set(p.top), k);
    u.uHorizonColor.value.lerp(color.set(p.horizon), k);
  });

  const skyMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTopColor: { value: new THREE.Color(p.top) },
        uHorizonColor: { value: new THREE.Color(p.horizon) },
        uGroundColor: { value: new THREE.Color(p.ground) },
        uSunDir: { value: new THREE.Vector3(...p.sunPos).normalize() },
        uSunColor: { value: new THREE.Color(p.sunColor) },
        uSunIntensity: { value: p.sunDisc },
        uStarIntensity: { value: p.star },
        uCloudColor: { value: new THREE.Color('#fffaf0') },
        uCloudShadow: { value: new THREE.Color('#9db1c4') },
        elapsed: time,
        rain: wet,
        uCloudOpacity: { value: 0.72 },
      },
    });
  }, []);

  // Update uniforms reactively without rebuilding shader

  skyMaterial.uniforms.uGroundColor.value.set(p.ground);
  skyMaterial.uniforms.uSunDir.value.set(...p.sunPos).normalize();
  skyMaterial.uniforms.uSunColor.value.set(p.sunColor);
  skyMaterial.uniforms.uSunIntensity.value = p.sunDisc;
  skyMaterial.uniforms.uStarIntensity.value = p.star;
  if (lightingMode === 'day') {
    skyMaterial.uniforms.uCloudColor.value.set('#ffffff');
    skyMaterial.uniforms.uCloudShadow.value.set('#8ca6c2');
    skyMaterial.uniforms.uCloudOpacity.value = 0.78;
  } else if (lightingMode === 'golden') {
    skyMaterial.uniforms.uCloudColor.value.set('#ffd9a8');
    skyMaterial.uniforms.uCloudShadow.value.set('#6e6270');
    skyMaterial.uniforms.uCloudOpacity.value = 0.72;
  } else {
    skyMaterial.uniforms.uCloudColor.value.set('#283b56');
    skyMaterial.uniforms.uCloudShadow.value.set('#0e1624');
    skyMaterial.uniforms.uCloudOpacity.value = 0.34;
  }

  // Subtle organic farmland terrain texture (rich agricultural bund grid already baked in!)
  const farmlandPBR = useMemo(() => createGrassPBR(18, 18, 'farmland'), []);

  // Distant rolling Sahyadri-style hills around Pune perimeter (kept well outside site)
  const hillsGeo = useMemo(() => {
    const geom = new THREE.PlaneGeometry(1300, 1300, 160, 160);
    geom.rotateX(-Math.PI / 2);
    const pos = geom.attributes.position;
    const rng = mulberry32(4141);
    const offsets = Array.from({ length: 12 }, () => ({
      x: (rng() - 0.5) * 900,
      z: (rng() - 0.5) * 900,
      h: 22 + rng() * 52,
      r: 130 + rng() * 140,
    }));

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      // Keep flat pad around the masterplan site (radius ~170m N-S, ~110m E-W)
      const normDist = Math.hypot(x / 115, z / 178);
      if (normDist <= 1.05) {
        pos.setY(i, -0.18);
        continue;
      }
      const blend = THREE.MathUtils.smoothstep(normDist, 1.05, 2.3);
      let y = Math.sin(x * 0.011) * Math.cos(z * 0.009) * 6.5 + Math.sin(x * 0.023 + z * 0.018) * 2.2;
      // Add rolling hill ridges far from site
      for (const hill of offsets) {
        const d = Math.hypot(x - hill.x, z - hill.z);
        if (d < hill.r) {
          y += Math.pow(1 - d / hill.r, 1.8) * hill.h * 0.67 + Math.sin(x * 0.11) * Math.cos(z * 0.073) * 1.2;
        }
      }
      // Subtle peripheral ridge framing the distant Pune horizon
      const outer = Math.hypot(x, z);
      if (outer > 360) {
        y += THREE.MathUtils.smoothstep(outer, 360, 620) * (32 + 16 * Math.sin(Math.atan2(z, x) * 5));
      }
      pos.setY(i, -0.18 + Math.max(0, y) * blend);
    }
    geom.computeVertexNormals();
    return geom;
  }, []);

  const shadowMapSize = profile.shadow || 512;

  return (
    <>
      <color attach="background" args={[p.fogColor]} />
      <fog attach="fog" args={[p.fogColor, p.fogNear, p.fogFar]} />

      {/* Sky Dome */}
      <mesh material={skyMaterial} scale={1}>
        <sphereGeometry args={[850, 32, 24]} />
      </mesh>

      {/* High-Res Procedural Sky/Cloud Lightformers (zero external HDR downloads, vivid clearcoat reflections!) */}
      <Environment
        key={lightingMode + quality}
        resolution={profile.env}
        frames={1}
        environmentIntensity={lightingMode === 'night' ? 0.28 : lightingMode === 'golden' ? 0.85 : 0.92}
      >
        <Lightformer
          form="ring"
          intensity={lightingMode === 'night' ? 0.65 : 2.1}
          color={lightingMode === 'golden' ? '#ffd9a8' : '#e8f4ff'}
          scale={28}
          position={[0, 14, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={lightingMode === 'night' ? 0.25 : 2.4}
          color={lightingMode === 'golden' ? '#ffcf91' : '#ffffff'}
          scale={[32, 8, 1]}
          position={[-18, 9, -22]}
          rotation={[0.25, 0.6, 0]}
        />
        <Lightformer
          form="rect"
          intensity={lightingMode === 'night' ? 0.2 : 1.9}
          color={lightingMode === 'golden' ? '#95b2d6' : '#cbe4fa'}
          scale={[28, 7, 1]}
          position={[20, 10, 18]}
          rotation={[0.3, -2.2, 0]}
        />
        <Lightformer
          form="circle"
          intensity={lightingMode === 'night' ? 0.45 : 3.8}
          color={p.sunColor}
          scale={11}
          position={[p.sunPos[0] * 0.25, p.sunPos[1] * 0.25, p.sunPos[2] * 0.25]}
        />
        <Lightformer
          form="rect"
          intensity={0.52}
          color="#466338"
          scale={[65, 65, 1]}
          position={[0, -6, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      </Environment>

      {/* Physically-plausible Lights */}
      <ambientLight intensity={p.ambient} color={lightingMode === 'night' ? '#8eaed6' : '#fffaf0'} />
      <hemisphereLight args={[p.hemiSky, p.hemiGround, p.hemiIntensity]} />
      <directionalLight
        key={shadowMapSize}
        ref={sun}
        target={target}
        castShadow={quality !== 'performance'}
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-camera-left={-135}
        shadow-camera-right={135}
        shadow-camera-top={165}
        shadow-camera-bottom={-165}
        shadow-camera-near={15}
        shadow-camera-far={420}
        shadow-bias={-0.00012}
        shadow-normalBias={0.032}
      />
      {/* Gentle cool rim/fill light opposite the sun for architectural depth */}
      <directionalLight
        position={[-p.sunPos[0] * 0.6, 55, -p.sunPos[2] * 0.6]}
        intensity={lightingMode === 'night' ? 0.12 : 0.42}
        color={lightingMode === 'golden' ? '#7aa4d9' : '#c9e0fa'}
      />

      {/* Rolling Farmland & Distant Hills Terrain */}
      <mesh geometry={hillsGeo} receiveShadow>
        <meshStandardMaterial
          map={farmlandPBR.map}
          normalMap={farmlandPBR.normalMap}
          normalScale={new THREE.Vector2(0.55, 0.55)}
          roughness={0.94}
          metalness={0.0}
        />
      </mesh>

      {/* Subtle Post-Processing (Controlled Bloom + ACES ToneMapping) */}
      {quality !== 'performance' && (
        <EffectComposer key={quality} multisampling={profile.aa}>
          {profile.aa > 0 ? (
            <N8AO
              aoRadius={1.15}
              distanceFalloff={1.25}
              intensity={1.25}
              halfRes={quality !== 'cinematic'}
              quality={quality === 'cinematic' ? 'high' : 'low'}
            />
          ) : (
            <></>
          )}
          <Bloom mipmapBlur luminanceThreshold={p.bloomThreshold} intensity={p.bloomIntensity} />
          <Vignette eskil={false} offset={0.28} darkness={lightingMode === 'night' ? 0.42 : 0.22} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      )}
    </>
  );
}
