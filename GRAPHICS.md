## Landscape edition

Open Koyali-Enhanced.html inside this archive. Choose Tour to enter the development and Reset to return to the new approach camera. The hosted and downloadable editions use the same interactive file.

The December landscape revision adds an illustrated regional skyline, layered palms and flowering beds, verge lighting, two paved walks, textured limestone cladding, new asphalt and vehicle glazing. It preserves the existing 58 plot records. The camera now starts lower and moves farther away on narrower screens. The raw files in src/art are AI-generated WebP texture assets created for this project. They are illustrative and do not represent site photography or an approved landscaping plan.

Garden.tsx places merged, curved, alpha-tested foliage cards around the existing volumetric trees. At steep angles some plant cards can look flat. The panorama wraps a cylinder, with the procedural sky visible above and at night. The gateway shade and palm shadows on the approach include baked detail and do not move with the sun. Cabin glazing uses a sky texture. The added assets increase initial transfer size. The earlier benchmark and screenshots in evidence describe the previous graphics iteration only. They are not performance figures for this release.

# Koyali • enhanced edition

## Run and explore

Open Koyali-Enhanced.html in a modern desktop browser. This local file contains the interactive build, verification drawing, and sign font. The source build also requests the original optional Google Fonts styles, while the offline edition uses system typefaces for the interface. Plot data and geometry stay local. The enquiry form remains a front-end demo. It sends no messages.

Use the **quality name** at top right to choose a graphics level and weather. On narrow screens use the sliders icon. The lighting buttons select day, golden hour or night. Cycle sunlight steps through these states every 36 simulation seconds. The sun direction, intensity, exposure and sky colors ease between states. Some elements such as lamp switches, fog parameters and environment maps change immediately. Storm includes occasional brightness changes. The operating system's reduced-motion setting suppresses lightning flashes and walking bob.

- Aerial uses drag to orbit and the wheel to zoom. Plan switches to a north-up view.
- Walk uses WASD or arrow keys, Shift to move faster, and drag to look. Touch controls are available on phones.
- Tour follows a camera spline. Pause, resume or exit with the bottom controls.
- Select a parcel from the map or directory to focus. Use Reset to return to the entrance. The 58 supplied plot polygons and documented dimensions are unchanged.

## Reproduce the build

Use Node 22 or 24 with npm. Run the following from the extracted directory.

```sh
npm ci
npm run dev
```

For a static production directory and a single offline file, run the following.

```sh
npm run build
node scripts/standalone.mjs
```

Vite includes esbuild in the locked tree. The extra packaging step bundles the entry, embeds CSS and the verification SVG, and appends the sign font notice. Keep FONT-LICENSE.txt with redistributed copies. The installed checkpoint predates the graphics upgrade and includes the previously embedded DejaVu Sans subset. Restore it in a fresh directory with the included Git bundle.

```sh
git clone Koyali-history.bundle restored
cd restored
git checkout installed
npm ci
```

## What changed

The starting project already had React, TypeScript, Three.js, React Three Fiber, procedural PBR maps, terrain, instancing, a lightformer environment, vehicle bodies, four traffic actors, six house designs, three lighting states and a tour. These remain the foundation. No engine migration, external models, MCP, or Blender is required.

| Profile | DPR ceiling | Sun shadow width | Environment face | Outer tree target | Palm fronds | Rain streaks | Composer MSAA |
|---|---:|---:|---:|---:|---:|---:|---:|
| Low | 1 | Off | 64 | 54 | 9 | 450 | Off |
| Medium | 1.25 | 1024 | 128 | 96 | 12 | 950 | Off |
| High | 1.5 | 2048 | 256 | 150 | 14 | 1600 | 2 |
| Ultra | 1.8 | 3072 | 256 | 200 | 16 | 2500 | 4 |
| Cinematic | 2 | 4096 | 512 | 250 | 18 | 3600 | 4 |

Actual sample counts and resolutions depend on hardware. Low bypasses the effect composer and reduces local lights. Medium adds post-processing and shadows. High and above use N8AO for contact depth and bevel selected architecture edges. Cinematic uses full-resolution AO and fixed DPR. Hardware antialiasing is also requested at context creation. Adaptive resolution samples 40 frames at a time and steps down below 38 FPS or up above 56 FPS, bounded by the profile and display. Use Low first on integrated devices.

- **Geometry and cost.** Detail.tsx batches opaque boxes per house, material, and shadow flags, retains separate transparent glazing, and distance-culls small trim groups. It adds curved instanced verge blades, rounded road reflectors and soft footing masks. The entrance arm is raised around its hinge. Selected trees move away from the opening camera. Existing data-driven house positions remain intact.
- **Lighting.** SceneEnvironment.tsx corrects sky output color conversion, removes a reversed smoothstep, moves clouds, softens distant terrain, refreshes the procedural light probe on lighting changes and centers the shadow projection near the camera. Material reflections use the procedural environment. The HDR post chain uses bloom, vignette, and ACES. The software path has separate shading.
- **Weather.** WeatherLayer.tsx reuses typed rain buffers and drives wetness with slower drying than wetting. The pavement shader uses world-space variation, tire wear, ripple normals, darkening and reduced roughness. Wind phase varies by position in the foliage shader. Rain affects haze, sunlight, vehicle grip and paint. Rain is camera-relative, with no roof occlusion or physical water accumulation.
- **Motion.** Traffic slows at the entrance with wetness-limited acceleration and braking. Wheel rotation derives from speed and radius. Front wheel yaw, body pitch, suspension offset and brake emissivity follow motion. Headlights aim down the lane. This remains scripted traffic with endpoint recycling. The tour has eased timing, mode-dependent field of view, normalized diagonal walking, and extra walk collision bounds near the gate. Collision proxies do not protect every surface or orbit path.
- **Fallback.** When WebGL2 is unavailable, the CPU path projects the same Three.js meshes and interpolates textures with a depth buffer. It uses simplified sky, lighting, visibility, transparency and screen rain, omits GPU post effects and fine grass, and caps the internal width at 960 pixels. Append ?software to the URL to test it. Densely planted terrain can still run slowly.

## Supplied materials and scope

The archives were inspected statically. No supplied tool scripts, Rust executables, remote servers, or build hooks from the reference archives were run. No third-party repository code or bundled art was transplanted. The project uses its existing npm dependency graph. This is a targeted source and documentation review, not a line-by-line validation of every optional integration.

| Input | Relevant standalone capability and disposition |
|---|---|
| realistic-game | Applied its baseline, visual diagnosis, control checks and same-camera comparison workflow. |
| make-the-film | Used its shot comparison and continuity review approach for the entrance and tour. No offline film export or sound was needed. |
| Jolteon | Rust scene rendering, CPU shading, environment sampling, headless output and optional WASM/GPU paths. Used the separation of environmental illumination and direct light as a review criterion. Kept the existing live renderer. |
| BoneDry | Rust rigging, motion, kinematics and collision tools. Applied motion timing and joint hierarchy principles directly to wheel and body transforms. No skeleton import or rig runtime. |
| Sculta | Rust polyhedral modeling, bevels and mesh checks. Used Three.js rounded geometry at runtime. No Sculta library linkage. |
| Hullyeah | Mesh conditioning, decimation, hulls, UVs and LOD generation. The source is procedural, so trim grouping, distance culling and collision proxies handle these needs without an imported scan pipeline. |
| BlendRelay | Blender add-on and MCP bridge. Transport and schemas alone do not supply scene geometry. Excluded. |
| Realistic-Game-Guide and Universal-Game-Prompt | Separate files with these titles were unavailable. The pasted brief and realistic-game diagnostics were available. |

There are no walking character rigs or existing bodies of water. No artificial lake or characters were added. No real-time ray tracing, screen-space reflections, physically simulated GI, full vehicle dynamics, motion blur, depth of field, GPU texture compression or WebGPU migration is claimed. The existing material hooks, post-processing and renderer depend on WebGL2. The CPU path is a compatibility option. Device testing is still needed for high resolutions and mobile memory limits.

## Measured results

| WebGL2 with SwiftShader | Installed | Enhanced |
|---|---:|---:|
| Initial scene-ready signal | 24.65 s | 18.47 s |
| Mean frame interval | 1,273 ms | 967 ms |
| Frame callbacks per second | 0.786 | 1.035 |

One offline Chromium 133 run per version at 720 × 450, DPR 1, default golden entrance, original Performance versus enhanced Low. The test captures the scene, then measures eight requestAnimationFrame intervals and divides 1,000 by their mean. Both builds used the same opening camera, viewport and render dimensions. Motion was live, so traffic positions and cloud phases vary. The scene-ready signal is a UI event, not full shader warmup. Raw intervals and PNGs are in evidence. To repeat with Python, Playwright and its Chromium installed, run `python scripts/benchmark.py capture Koyali-Enhanced.html`. Optionally set CHROMIUM to an installed Chromium executable.

The short sample showed roughly 32% more frame callbacks. It does not establish sustained throughput or a 60 FPS result on a real GPU. Other concurrent development runs were slower. In one intermediate test with competing jobs, frame rate fell to 0.52 FPS. The environment had no hardware GPU for testing. The High rain screenshot comes from a development build before the final sight-line adjustment. Software fallback checks cover the navigation controls, preset switching, Storm and Clear, camera reset and directory. High rain and Low were visually checked in software WebGL. Ultra and Cinematic were not benchmarked on GPU hardware.
