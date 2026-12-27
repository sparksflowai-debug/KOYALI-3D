import * as THREE from 'three';

/**
 * Convert an XZ polygon in world meters (y = 0) into a flat Three.js ShapeGeometry
 * oriented correctly on the XZ ground plane (rotated -PI/2 around X).
 * Note: mapping (x, z) -> Shape(x, -z) keeps exact East (+X) and South (+Z) alignment.
 */
export function createGroundPolygonGeometry(
  polygon: [number, number][],
  uvScale = 0.08
): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  polygon.forEach(([x, z], idx) => {
    if (idx === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();

  const geom = new THREE.ShapeGeometry(shape);
  geom.rotateX(-Math.PI / 2);

  // World-space planar UVs so textures keep consistent real-world scale across all plots
  const pos = geom.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uvs[i * 2] = pos.getX(i) * uvScale;
    uvs[i * 2 + 1] = pos.getZ(i) * uvScale;
  }
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.computeVertexNormals();
  return geom;
}

/**
 * Create a thin extruded slab from an XZ polygon (for road asphalt, kerbs, plot pads).
 */
export function createSlabGeometry(
  polygon: [number, number][],
  height: number,
  uvScale = 0.12
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  polygon.forEach(([x, z], idx) => {
    if (idx === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
  });
  geom.rotateX(-Math.PI / 2);

  const pos = geom.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uvs[i * 2] = pos.getX(i) * uvScale;
    uvs[i * 2 + 1] = pos.getZ(i) * uvScale;
  }
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.computeVertexNormals();
  return geom;
}

/** Build a closed loop THREE.BufferGeometry line strip slightly elevated above ground */
export function createLoopLineGeometry(
  polygon: [number, number][],
  y: number
): THREE.BufferGeometry {
  const pts = polygon.map(([x, z]) => new THREE.Vector3(x, y, z));
  pts.push(new THREE.Vector3(polygon[0][0], y, polygon[0][1]));
  return new THREE.BufferGeometry().setFromPoints(pts);
}

/** Compute local road frame vectors from verified masterplan endpoints */
export function getRoadFrame(
  centerSouth: [number, number],
  centerNorth: [number, number]
) {
  const dx = centerNorth[0] - centerSouth[0];
  const dz = centerNorth[1] - centerSouth[1];
  const length = Math.hypot(dx, dz);
  // Forward unit vector along road going South -> North
  const fwd = new THREE.Vector2(dx / length, dz / length);
  // Right (East-ish) unit vector perpendicular to road: rotate fwd 90 deg CW in XZ
  // fwd = (+0.178, -0.984) -> right = (+0.984, +0.178)
  const right = new THREE.Vector2(-fwd.y, fwd.x);
  // Three.js rotation around Y so local -Z points along fwd and local +X points along right
  const rotY = Math.atan2(-fwd.x, -fwd.y);
  return { fwd, right, length, rotY };
}

/** Point-in-polygon check (XZ coordinates) */
export function pointInPolygon(x: number, z: number, poly: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1];
    const xj = poly[j][0], zj = poly[j][1];
    const intersect =
      zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}
