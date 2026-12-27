## Enhanced edition

Start with **Koyali-Enhanced.html** for the offline tour. The top-right settings button shows the active quality level. See [GRAPHICS.md](GRAPHICS.md) for camera controls, rendering changes, tests, and limitations. The original project notes below describe the supplied site data and asset provenance. The drawings and legal claims have not been independently verified.

# KOYALI — Premium Residential Plots (Interactive 3D Masterplan)

Interactive WebGL/Three.js 3D residential plotting exploration platform for **KOYALI** at **Gat No. 41 (Part), Village Koyali, Taluka Khed, District Pune, Maharashtra, India**.

Every plot polygon, road edge, and site boundary was extracted **directly from the raw AutoCAD vector stream** inside `KOYALI.SS.230-Model.pdf` (Scale `1:1000`, calibrated at `11.2305 PDF units/ft`, converted to meters with `1 ft = 0.3048 m`).

---

## Verified Masterplan Geometry Summary

| Metric | Value | Notes |
| --- | --- | --- |
| Source PDF | `KOYALI.SS.230-Model.pdf` | Direct vector path extraction (`Stream 0`) |
| Total Plots | **58** | 31 East Row (`PLOT 01–31`) + 27 West Row (`PLOT 32–58`) |
| Outer Site Area | **79,052.9 sq.ft.** (`7,344.3 sq.m.` / `1.815 acres`) | Exact 4-edge AutoCAD outer boundary |
| Total Net Plot Area | **63,997.9 sq.ft.** (`5,945.6 sq.m.`) | Sum of exact geometric plot polygons |
| Total Drawing/Printed Area | **71,081.0 sq.ft.** (`6,603.6 sq.m.`) | PDF prints ~11.1% proportionate road loading |
| Central Access Road | **788.4 ft × 19.08 ft** (`240.29 m × 5.82 m` perp.) | Road area: `15,042.3 sq.ft.` — **no median** placed (width < 9 m) |
| Area Closure Check | **0.016% diff** (`12.6 sq.ft.` across `1.815 acres`) | Pure integer PDF rounding |
| Road Bearing | **10.26° East of North** | Exact PDF compass orientation (`+X` East, `-Z` North) |

### Irregular & Corner Plot Audit
- **Plot 01** (East North corner): Net `1,048.0 sq.ft.` (printed `1,155.00`), frontage `32.66 ft`, rear `25.52 ft`, depth `36.01–36.74 ft`
- **Plot 31** (East South corner): Net `899.3 sq.ft.` (printed `1,000.00`), frontage `27.51 ft`, rear `22.53 ft`, depth `35.94–36.28 ft`
- **Plot 32** (West South corner): Net `1,350.5 sq.ft.` (printed `1,500.00`), frontage `26.97 ft`, rear `33.04 ft`, depth `44.97–45.46 ft`
- **Plots 57 & 58** (West North corner): Combined as one outer polyline in the PDF vector stream; split accurately along the printed `24'-6"` road & rear dimensions (`Plot 57` net `1,101.9 sq.ft.`, `Plot 58` net `1,104.0 sq.ft.`, both printed `1,213.00`). Confirm exact dividing line against stamped AutoCAD DWG.
- **Standard East Plots (`02–30`)**: `25' × 36'` (`900.0 sq.ft.` net / `1,000.00` printed)
- **Standard West Plots (`33–56`)**: `30' × 45'` (`1,350.0 sq.ft.` net / `1,500.00` printed)

> **Honest Disclosure:** Prices, live booking availability, and exact legal setbacks are **not invented** — missing fields show `"Contact for details"`. The 6 residential houses (Plots `06, 15, 24, 37, 45, 53`), entrance gateway, streetlights, DP boxes, and moving vehicles are **conceptual visualizations**.

---

## Asset & Tooling Disclosure
- **Blender** was not installed in this build environment. All 3D architectural elements (KOYALI entrance gateway, security cabin, 6 unique conceptual houses, streetlights, red 440V electrical DP boxes, vehicles) and botanical assets (Royal/Coconut palms with arching pinnate fronds, branching Neem & flowering Gulmohar trees, flowering shrubs) are generated procedurally in Three.js with high-resolution canvas PBR textures (albedo, normal, roughness, and alpha-cutout foliage maps).
- No external unverified GLB or HDRI CDN downloads are required — the app runs 100% offline/self-contained once built.

---

## Running Locally

```bash
cd koyali-3d
npm install
npm run dev
```

Open `http://localhost:5173`.

### Re-extracting Masterplan Geometry from PDF
```bash
python scripts/extract_masterplan.py
```
Outputs:
- `src/data/koyali_plots.json`
- `public/data/koyali_plots.json`
- `public/data/koyali_verification.svg`

### Production Build
```bash
npm run build
npm run preview
```
Deploy the generated `dist/` folder to Vercel, Netlify, Cloudflare Pages, or any static host.

---

## Key Features
- **Exact 58-plot interactive 3D masterplan** with hover glow, click/touch raycast selection, smooth fly-to focus, and alternating grass / compacted gravel presentation toggle.
- **5 Navigation Modes**: Aerial Explorer, Ground-Level Walkthrough (`WASD`/Arrows + mouse drag + mobile virtual joystick & look pad, 1.65 m eye height, collision detection), Plot Focus, North-Up Top-Down Masterplan, and Cinematic Automated Tour (Play/Pause/Resume/Exit).
- **3 True 3D Lighting Presets**: Day, Golden Hour, and Night (illuminated streetlights, warm glowing **KOYALI** gateway & soffit lights, security cabin glow, house windows, vehicle headlights/taillights).
- **Graphics Quality Presets** include Low, Medium, High, Ultra and Cinematic with adaptive DPR, shadow map scaling, vegetation density, and ACES filmic tone mapping + subtle bloom.
- **Responsive Premium UI**: Searchable Plot Directory, Layer Toggles, Property Details Panel, Live SVG Mini-Map with rotating Compass, PDF Geometry Verification Modal, Enquiry Modal (demo client-side form), Fullscreen & Reset Camera.
