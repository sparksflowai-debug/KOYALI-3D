"""
Extract exact AutoCAD vector masterplan geometry from KOYALI.SS.230-Model.pdf
and generate structured JSON plot data + verification overlay HTML/SVG.

Coordinate convention in Three.js output (in meters, 1 ft = 0.3048 m):
  - Origin (0, 0) = center of the outer site boundary bounding box
  - +X = East, -X = West
  - -Z = North, +Z = South  (top-down view looking down -Y matches North-Up PDF!)
  - Y = elevation (0 = ground datum)

PDF orientation note:
  - PDF MediaBox [0 0 1191 842] with /Rotate 270 (90 deg CCW display).
  - In PDF raw stream coords, compass 'N' is at (687, 2371) and 'S' at (457, 2372),
    meaning +PDF_X is strictly NORTH, and +PDF_Y is strictly WEST.
  - Therefore:
      east_u  = -(pdf_y - cy)
      north_u =  (pdf_x - cx)
    In Three.js (X=East, Z=South=-North):
      X_m =  east_u  / scale_u_per_ft * FT_TO_M
      Z_m = -north_u / scale_u_per_ft * FT_TO_M
"""

import json
import math
import os
import re
import zlib

PDF_PATH = r"C:\Users\R\Downloads\KOYALI.SS.230-Model.pdf"
OUT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FT_TO_M = 0.3048
SQFT_TO_SQM = FT_TO_M * FT_TO_M

# Authoritative printed area values transcribed & cross-checked against KOYALI.SS.230-Model.pdf
# Note: Drawing prints saleable area (~1.1111x net geometric area for standard plots; i.e., 25x36=900 -> 1000, 30x45=1350 -> 1500)
def get_printed_area(plot_no: int) -> float:
    if plot_no == 1:
        return 1155.00
    if 2 <= plot_no <= 31:
        return 1000.00
    if 32 <= plot_no <= 56:
        return 1500.00
    if plot_no in (57, 58):
        return 1213.00
    raise ValueError(f"Unexpected plot number: {plot_no}")


def parse_stream_paths(stream_text: str):
    paths = []
    cur = []
    color = None
    for line in stream_text.splitlines():
        line = line.strip()
        m_rg = re.match(r"([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+RG$", line)
        if m_rg:
            color = tuple(float(x) for x in m_rg.groups())
        m_m = re.match(r"(-?\d+)\s+(-?\d+)\s+m$", line)
        m_l = re.match(r"(-?\d+)\s+(-?\d+)\s+l$", line)
        if m_m:
            if cur:
                paths.append((color, cur))
            cur = [(int(m_m.group(1)), int(m_m.group(2)))]
        elif m_l:
            cur.append((int(m_l.group(1)), int(m_l.group(2))))
        elif line in ("S", "s", "f", "F", "f*", "B", "B*", "b", "b*"):
            if cur:
                paths.append((color, cur))
                cur = []
        elif line == "W n":
            cur = []
    return paths


def parse_texts(stream_text: str):
    out = []
    pos = None
    for line in stream_text.splitlines():
        m_tm = re.search(
            r"([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+Tm",
            line,
        )
        if m_tm:
            pos = (float(m_tm.group(5)), float(m_tm.group(6)))
        m_tj = re.search(r"\(([^)]*)\)\s*Tj", line)
        if m_tj and pos:
            out.append((pos[0], pos[1], m_tj.group(1)))
    return out


def dist(a, b):
    return math.hypot(a[0] - b[0], a[1] - b[1])


def poly_area(pts):
    p = pts[:-1] if len(pts) > 1 and pts[0] == pts[-1] else pts
    return 0.5 * abs(
        sum(
            p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1]
            for i in range(len(p))
        )
    )


def poly_signed_area(pts):
    p = pts[:-1] if len(pts) > 1 and pts[0] == pts[-1] else pts
    return 0.5 * sum(
        p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1]
        for i in range(len(p))
    )


def centroid(pts):
    p = pts[:-1] if len(pts) > 1 and pts[0] == pts[-1] else pts
    return (sum(x for x, _ in p) / len(p), sum(y for _, y in p) / len(p))


def fmt_ft_in(feet: float) -> str:
    total_in = round(feet * 12)
    f = total_in // 12
    i = total_in % 12
    if i == 0:
        return f"{f}'"
    return f'{f}\'-{i}"'


def main():
    data = open(PDF_PATH, "rb").read()
    streams = list(re.finditer(rb"stream\r?\n(.*?)\r?\nendstream", data, re.S))
    s0 = zlib.decompress(streams[0].group(1)).decode("latin1", "replace")
    s1 = zlib.decompress(streams[1].group(1)).decode("latin1", "replace")

    paths = parse_stream_paths(s0)
    green = [p for c, p in paths if c == (0.0, 1.0, 0.0)]
    cyan = [p for c, p in paths if c == (0.0, 1.0, 1.0)]

    outer_raw = green[1][:-1]
    road_raw = cyan[0][:-1]

    # Calibrate PDF vector units per foot from all standard rectangular plots:
    # East standard plots: green[4..32] -> 25' x 36'
    # West standard plots: green[35..58] -> 30' x 45'
    scales_w, scales_d = [], []
    for p in green[4:33]:
        scales_d.extend([dist(p[0], p[1]) / 36.0, dist(p[2], p[3]) / 36.0])
        scales_w.extend([dist(p[1], p[2]) / 25.0, dist(p[3], p[0]) / 25.0])
    for p in green[35:59]:
        scales_d.extend([dist(p[0], p[1]) / 45.0, dist(p[2], p[3]) / 45.0])
        scales_w.extend([dist(p[1], p[2]) / 30.0, dist(p[3], p[0]) / 30.0])
    scale = (sum(scales_d) + sum(scales_w)) / (len(scales_d) + len(scales_w))

    # Inspect non-standard text labels from Stream 1
    t1 = parse_texts(s1)
    non_std_texts = [(x, y, txt) for x, y, txt in t1 if txt not in ("25'", "36'", "30'", "45'")]
    print("=== CALIBRATION ===")
    print(f"Scale (PDF units / ft): {scale:.6f} (width={sum(scales_w)/len(scales_w):.6f}, depth={sum(scales_d)/len(scales_d):.6f})")
    print(f"Total green paths: {len(green)} | East: {len(green[3:34])} | West (raw): {len(green[34:60])}")
    print(f"Non-standard dimension texts in PDF ({len(non_std_texts)}):")
    for x, y, txt in sorted(non_std_texts, key=lambda t: (t[0], t[1])):
        print(f"  ({x:6.1f}, {y:6.1f})  {txt}")

    # Verify outer & road dimensions
    print("\n=== OUTER BOUNDARY ===")
    print("  edges (ft):", [round(dist(outer_raw[i], outer_raw[(i+1)%len(outer_raw)])/scale, 2) for i in range(4)])
    outer_area_sqft = poly_area(outer_raw) / (scale ** 2)
    road_area_sqft = poly_area(road_raw) / (scale ** 2)
    print(f"  outer area: {outer_area_sqft:,.1f} sq.ft. ({outer_area_sqft/43560:.3f} acres / {outer_area_sqft*SQFT_TO_SQM:,.1f} sq.m.)")
    print(f"  road area:  {road_area_sqft:,.1f} sq.ft. ({road_area_sqft*SQFT_TO_SQM:,.1f} sq.m.)")

    # Note: In Stream 0, green[59] is the combined northernmost West block (Plots 57 + 58).
    # Verify its edges and split it cleanly into Plot 57 (south) & Plot 58 (north)
    # using the PDF's exact printed edge lengths:
    #   Plot 57: road frontage 24'-6", rear edge 24'-6", depth 45' (shared with 56 and 58)
    #   Plot 58: road frontage 20', rear edge 29', north boundary 45'-11", south 45'
    p5758 = green[59][:-1]
    # p5758 = [(9083, 2621)=SE(road/N), (9273, 3100)=SW(outer/N), (8681, 3207)=NW(outer/S? Wait!)]
    # Check X: 9083, 9273 are NORTH; 8681, 8591 are SOUTH (adjacent to Plot 56 = green[58]).
    se_n, sw_n, sw_s, se_s = p5758
    print("\n=== PLOTS 57 + 58 BLOCK (green[59]) ===")
    print(f"  road edge (se_s->se_n): {dist(se_s, se_n)/scale:.3f} ft  (24'-6\" + 20' = 44.5 ft)")
    print(f"  rear edge (sw_s->sw_n): {dist(sw_s, sw_n)/scale:.3f} ft  (24'-6\" + 29' = 53.5 ft)")
    print(f"  south edge (se_s->sw_s): {dist(se_s, sw_s)/scale:.3f} ft  (45' printed)")
    print(f"  north edge (se_n->sw_n): {dist(se_n, sw_n)/scale:.3f} ft  (45'-11\" printed)")

    # Exact proportional split along road edge (24.5 ft from Plot 56) & rear edge (24.5 ft from Plot 56)
    road_len_ft = dist(se_s, se_n) / scale
    rear_len_ft = dist(sw_s, sw_n) / scale
    t_road = 24.5 / road_len_ft
    t_rear = 24.5 / rear_len_ft
    split_road = (se_s[0] + t_road * (se_n[0] - se_s[0]), se_s[1] + t_road * (se_n[1] - se_s[1]))
    split_rear = (sw_s[0] + t_rear * (sw_n[0] - sw_s[0]), sw_s[1] + t_rear * (sw_n[1] - sw_s[1]))
    poly_57 = [se_s, sw_s, split_rear, split_road]
    poly_58 = [split_road, split_rear, sw_n, se_n]
    print(f"  Plot 57 net: {poly_area(poly_57)/(scale**2):.1f} sq.ft. (x10/9 = {poly_area(poly_57)/(scale**2)*10/9:.1f}, printed 1213.00)")
    print(f"  Plot 58 net: {poly_area(poly_58)/(scale**2):.1f} sq.ft. (x10/9 = {poly_area(poly_58)/(scale**2)*10/9:.1f}, printed 1213.00)")

    # Center coordinates at midpoint of outer boundary bounding box
    xs = [p[0] for p in outer_raw]
    ys = [p[1] for p in outer_raw]
    cx = 0.5 * (min(xs) + max(xs))
    cy = 0.5 * (min(ys) + max(ys))

    def to_world_m(pt):
        # East = -(y - cy), North = +(x - cx), Z_three = -North
        east_ft = -(pt[1] - cy) / scale
        north_ft = (pt[0] - cx) / scale
        return [round(east_ft * FT_TO_M, 4), round(-north_ft * FT_TO_M, 4)]

    def to_site_ft(pt):
        return [round(-(pt[1] - cy) / scale, 3), round((pt[0] - cx) / scale, 3)]

    def ensure_ccw_world(pts_m):
        # In XZ plane (viewed from +Y looking down), CCW has negative signed area in (x, z)
        # Wait: keep consistent winding for Three.js Shape (which uses XY then rotates -PI/2 around X)
        # If we map Shape (x, y) = (world_x, -world_z), then CCW in (x, -z) means positive signed area.
        sa = poly_signed_area([[p[0], -p[1]] for p in pts_m])
        return pts_m if sa > 0 else list(reversed(pts_m))

    # Build plot records in exact PDF numbering order:
    # East side (bottom/south -> top/north):
    #   green[3] = Plot 31 (southernmost corner)
    #   green[4] = Plot 30
    #   ...
    #   green[32] = Plot 2
    #   green[33] = Plot 1 (northernmost corner)
    # West side (bottom/south -> top/north):
    #   green[34] = Plot 32 (southernmost corner)
    #   green[35] = Plot 33
    #   ...
    #   green[58] = Plot 56
    #   poly_57   = Plot 57
    #   poly_58   = Plot 58 (northernmost corner)
    raw_plots = []
    for i in range(31):
        plot_no = 31 - i
        raw_poly = green[3 + i][:-1]
        raw_plots.append((plot_no, "east", raw_poly, False))
    for i in range(25):
        plot_no = 32 + i
        raw_poly = green[34 + i][:-1]
        raw_plots.append((plot_no, "west", raw_poly, False))
    raw_plots.append((57, "west", poly_57, True))
    raw_plots.append((58, "west", poly_58, True))

    raw_plots.sort(key=lambda r: r[0])

    # Exact road edge vectors to compute frontage/depth and road-facing direction
    # Road east edge: (630,3933) -> (9003,2418)
    # Road west edge: (336,4204) -> (9083,2621)
    road_dir_east = -(2418 - 3933) / math.hypot(9003 - 630, 2418 - 3933)  # +East component
    road_dir_north = (9003 - 630) / math.hypot(9003 - 630, 2418 - 3933)   # +North component
    road_bearing_deg = math.degrees(math.atan2(road_dir_east, road_dir_north))

    plots_out = []
    total_net_sqft = 0.0
    total_printed_sqft = 0.0

    for plot_no, side, raw_poly, is_derived_split in raw_plots:
        world_poly = ensure_ccw_world([to_world_m(p) for p in raw_poly])
        # Compute centroid in world coords
        cx_m = sum(p[0] for p in world_poly) / len(world_poly)
        cz_m = sum(p[1] for p in world_poly) / len(world_poly)

        # Compute edge lengths in feet directly from raw AutoCAD vertices
        edges_ft = [dist(raw_poly[i], raw_poly[(i + 1) % 4]) / scale for i in range(4)]
        # Identify road-facing edge: closest midpoint to road centerline
        road_mid_pdf = ((326 + 9003) / 2, (3988 + 2418) / 2)
        def pt_road_dist(pt):
            a = (326, 3988)
            b = (9003, 2418)
            return abs((b[1] - a[1]) * pt[0] - (b[0] - a[0]) * pt[1] + b[0] * a[1] - b[1] * a[0]) / dist(a, b)

        edge_mids = [
            ((raw_poly[i][0] + raw_poly[(i + 1) % 4][0]) / 2, (raw_poly[i][1] + raw_poly[(i + 1) % 4][1]) / 2)
            for i in range(4)
        ]
        road_edge_idx = min(range(4), key=lambda idx: pt_road_dist(edge_mids[idx]))
        rear_edge_idx = (road_edge_idx + 2) % 4
        side_a_idx = (road_edge_idx + 1) % 4
        side_b_idx = (road_edge_idx + 3) % 4

        frontage_ft = edges_ft[road_edge_idx]
        rear_ft = edges_ft[rear_edge_idx]
        depth_a_ft = edges_ft[side_a_idx]
        depth_b_ft = edges_ft[side_b_idx]
        depth_avg_ft = 0.5 * (depth_a_ft + depth_b_ft)

        net_sqft = poly_area(raw_poly) / (scale ** 2)
        net_sqm = net_sqft * SQFT_TO_SQM
        printed_sqft = get_printed_area(plot_no)
        total_net_sqft += net_sqft
        total_printed_sqft += printed_sqft

        is_irregular = plot_no in (1, 31, 32, 57, 58)
        # Road-facing normal points West-Northwest for East-side plots, East-Southeast for West-side plots
        facing_direction = "WNW (Road Facing)" if side == "east" else "ESE (Road Facing)"
        facing_cardinal = "West" if side == "east" else "East"
        # Road access midpoint in world meters
        re_p0 = to_world_m(raw_poly[road_edge_idx])
        re_p1 = to_world_m(raw_poly[(road_edge_idx + 1) % 4])
        road_mid_m = [round(0.5 * (re_p0[0] + re_p1[0]), 4), round(0.5 * (re_p0[1] + re_p1[1]), 4)]

        # Standard label formatting
        if not is_irregular:
            std_w = 25 if side == "east" else 30
            std_d = 36 if side == "east" else 45
            dims_label = f"{std_w}' × {std_d}'"
        else:
            dims_label = f"{fmt_ft_in(frontage_ft)} × {fmt_ft_in(depth_avg_ft)}"

        flags = []
        if is_derived_split:
            flags.append(
                "Plots 57 & 58 share a combined outer polyline in PDF vector stream; split along printed 24'-6\" frontage/rear dimension. Verify exact dividing line with surveyor."
            )
        if plot_no in (1, 31, 32, 57, 58):
            flags.append("Irregular corner/boundary plot — verify all 4 boundary lengths against stamped AutoCAD DWG.")
        flags.append(
            "Drawing prints saleable/gross area (~11.1% loading over net polygon area). Confirm FSI/carpet vs saleable area convention."
        )

        # Conceptual demonstration houses on 6 varied, well-distributed plots
        house_map = {
            6: {"id": "house-01", "style": "Modern Single-Storey 2 BHK Bungalow"},
            15: {"id": "house-02", "style": "Contemporary Single-Storey Garden Bungalow"},
            24: {"id": "house-03", "style": "G+1 Modern Residential Home"},
            37: {"id": "house-04", "style": "G+1 Duplex with Glass Balcony & Covered Parking"},
            45: {"id": "house-05", "style": "G+2 Three-Storey Contemporary Residence"},
            53: {"id": "house-06", "style": "Luxury Two-Storey Villa"},
        }
        house_info = house_map.get(plot_no)

        plots_out.append({
            "id": f"PLOT-{plot_no:02d}",
            "plotNumber": plot_no,
            "label": f"PLOT {plot_no:02d}",
            "side": side,
            "isIrregular": is_irregular,
            "polygon": world_poly,
            "centroid": [round(cx_m, 4), round(cz_m, 4)],
            "roadAccessPoint": road_mid_m,
            "roadEdge": [re_p0, re_p1],
            "frontageFt": round(frontage_ft, 2),
            "rearFt": round(rear_ft, 2),
            "depthFt": round(depth_avg_ft, 2),
            "depthLeftFt": round(depth_a_ft, 2),
            "depthRightFt": round(depth_b_ft, 2),
            "frontageM": round(frontage_ft * FT_TO_M, 3),
            "depthM": round(depth_avg_ft * FT_TO_M, 3),
            "dimensionsLabel": dims_label,
            "areaSqFt": round(net_sqft, 1),
            "areaSqM": round(net_sqm, 2),
            "drawingPrintedAreaSqFt": round(printed_sqft, 2),
            "drawingPrintedAreaSqM": round(printed_sqft * SQFT_TO_SQM, 2),
            "facingDirection": facing_direction,
            "facingCardinal": facing_cardinal,
            "roadWidthFt": 19.08,
            "roadWidthM": round(19.076 * FT_TO_M, 2),
            "developmentStatus": "Conceptual Demo House" if house_info else "Vacant Residential Plot",
            "availabilityStatus": "Contact for details",
            "price": None,
            "priceLabel": "Contact for details",
            "associatedBuilding": house_info["id"] if house_info else None,
            "associatedBuildingStyle": house_info["style"] if house_info else None,
            "verificationFlags": flags,
        })

    outer_world = ensure_ccw_world([to_world_m(p) for p in outer_raw])
    road_world = ensure_ccw_world([to_world_m(p) for p in road_raw])

    # Compute exact road centerline endpoints (south entrance & north end)
    # South road vertices: green[3][1]=(630,3933)? Wait: cyan path has (326,3988) and (336,4204)
    south_east = to_world_m((326, 3988))
    south_west = to_world_m((336, 4204))
    north_east = to_world_m((9003, 2418))
    north_west = to_world_m((9083, 2621))
    road_center_south = [round(0.5 * (south_east[0] + south_west[0]), 4), round(0.5 * (south_east[1] + south_west[1]), 4)]
    road_center_north = [round(0.5 * (north_east[0] + north_west[0]), 4), round(0.5 * (north_east[1] + north_west[1]), 4)]
    road_length_m = round(math.hypot(road_center_north[0] - road_center_south[0], road_center_north[1] - road_center_south[1]), 2)
    road_width_m = round(math.hypot(south_east[0] - south_west[0], south_east[1] - south_west[1]), 2)

    masterplan = {
        "project": {
            "name": "KOYALI",
            "subtitle": "Premium Residential Plots",
            "location": "Village Koyali, Taluka Khed, District Pune, Maharashtra, India",
            "landReference": "Gat No. 41 (Part)",
            "sourcePdf": "KOYALI.SS.230-Model.pdf",
            "drawingScale": "1:1000",
            "extractionMethod": "Direct AutoCAD vector stream extraction (exact integer PDF coordinates)",
            "pdfUnitsPerFoot": round(scale, 6),
            "feetToMeters": FT_TO_M,
            "roadBearingDegEastOfNorth": round(road_bearing_deg, 3),
            "totalPlots": len(plots_out),
            "eastSidePlots": 31,
            "westSidePlots": 27,
            "conceptualDemoHouses": 6,
        },
        "siteMetrics": {
            "outerBoundaryAreaSqFt": round(outer_area_sqft, 1),
            "outerBoundaryAreaSqM": round(outer_area_sqft * SQFT_TO_SQM, 1),
            "outerBoundaryAreaAcres": round(outer_area_sqft / 43560.0, 3),
            "totalNetPlotAreaSqFt": round(total_net_sqft, 1),
            "totalNetPlotAreaSqM": round(total_net_sqft * SQFT_TO_SQM, 1),
            "totalDrawingPrintedAreaSqFt": round(total_printed_sqft, 1),
            "totalDrawingPrintedAreaSqM": round(total_printed_sqft * SQFT_TO_SQM, 1),
            "roadAreaSqFt": round(road_area_sqft, 1),
            "roadAreaSqM": round(road_area_sqft * SQFT_TO_SQM, 1),
            "roadLengthFt": round(road_length_m / FT_TO_M, 2),
            "roadLengthM": road_length_m,
            "roadWidthFt": round(road_width_m / FT_TO_M, 2),
            "roadWidthM": road_width_m,
            "roadLoadingRatio": round(total_printed_sqft / total_net_sqft, 4),
            "actualPlotPlusRoadSqFt": round(total_net_sqft + road_area_sqft, 1),
            "note": "Exact site geometry: 19.08 ft (5.82 m) central road. No road median is placed because verified road width (< 9 m) cannot safely accommodate one.",
        },
        "outerBoundary": outer_world,
        "roadPolygon": road_world,
        "roadEdges": {
            "southEast": south_east,
            "southWest": south_west,
            "northEast": north_east,
            "northWest": north_west,
            "centerSouth": road_center_south,
            "centerNorth": road_center_north,
        },
        "plots": plots_out,
    }

    os.makedirs(os.path.join(OUT_DIR, "src", "data"), exist_ok=True)
    os.makedirs(os.path.join(OUT_DIR, "public", "data"), exist_ok=True)

    json_path_src = os.path.join(OUT_DIR, "src", "data", "koyali_plots.json")
    json_path_pub = os.path.join(OUT_DIR, "public", "data", "koyali_plots.json")
    with open(json_path_src, "w", encoding="utf-8") as f:
        json.dump(masterplan, f, indent=2)
    with open(json_path_pub, "w", encoding="utf-8") as f:
        json.dump(masterplan, f, indent=2)

    print(f"\n=== SUMMARY ===")
    print(f"Total plots extracted: {len(plots_out)}")
    print(f"Total net plot area:     {total_net_sqft:,.1f} sq.ft. ({total_net_sqft*SQFT_TO_SQM:,.1f} sq.m.)")
    print(f"Total printed plot area: {total_printed_sqft:,.1f} sq.ft. (ratio={total_printed_sqft/total_net_sqft:.4f})")
    print(f"Road: {road_length_m:.2f} m ({road_length_m/FT_TO_M:.1f} ft) long x {road_width_m:.2f} m ({road_width_m/FT_TO_M:.2f} ft) wide")
    print(f"Road bearing: {road_bearing_deg:.2f} deg East of North")
    print(f"Plot+Road sum: {total_net_sqft+road_area_sqft:,.1f} sq.ft. vs Outer: {outer_area_sqft:,.1f} sq.ft. (diff={abs((total_net_sqft+road_area_sqft)-outer_area_sqft):.1f} sq.ft.!)")
    print(f"Wrote: {json_path_src}")

    # Generate high-res SVG overlay verification file
    all_pts = outer_world
    min_x = min(p[0] for p in all_pts) - 10
    max_x = max(p[0] for p in all_pts) + 10
    min_z = min(p[1] for p in all_pts) - 10
    max_z = max(p[1] for p in all_pts) + 10
    w_m = max_x - min_x
    h_m = max_z - min_z
    svg_scale = 8.0
    svg_w = w_m * svg_scale
    svg_h = h_m * svg_scale

    def pts_str(pts):
        return " ".join(f"{(p[0]-min_x)*svg_scale:.1f},{(p[1]-min_z)*svg_scale:.1f}" for p in pts)

    svg_lines = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {svg_w:.0f} {svg_h:.0f}" style="background:#0f1713;max-width:100%;height:auto">',
        f'<polygon points="{pts_str(outer_world)}" fill="#18271e" stroke="#d4af37" stroke-width="2.5"/>',
        f'<polygon points="{pts_str(road_world)}" fill="#2b2f33" stroke="#99a3ad" stroke-width="1"/>',
    ]
    for pl in plots_out:
        fill = "#2d5a3c" if pl["plotNumber"] % 2 == 0 else "#4a5d3e"
        if pl["associatedBuilding"]:
            fill = "#6b5430"
        svg_lines.append(
            f'<polygon points="{pts_str(pl["polygon"])}" fill="{fill}" stroke="#e8f0e8" stroke-width="0.9"/>'
        )
        cx_s = (pl["centroid"][0] - min_x) * svg_scale
        cz_s = (pl["centroid"][1] - min_z) * svg_scale
        svg_lines.append(
            f'<text x="{cx_s:.1f}" y="{cz_s:.1f}" fill="#ffffff" font-family="sans-serif" font-size="8.5" font-weight="bold" text-anchor="middle" dominant-baseline="middle">{pl["plotNumber"]:02d}</text>'
        )
    svg_lines.append("</svg>")

    svg_path = os.path.join(OUT_DIR, "public", "data", "koyali_verification.svg")
    with open(svg_path, "w", encoding="utf-8") as f:
        f.write("\n".join(svg_lines))
    print(f"Wrote: {svg_path}")


if __name__ == "__main__":
    main()
