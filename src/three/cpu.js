import { wet } from './profile';
import * as T from 'three';
import { useAppStore } from '../store/useAppStore';
export function software(domElement) {
  const ctx = domElement.getContext('2d', { alpha: false }),
    cache = new WeakMap();
  let W, H, img, px, z, night, gold;
  const view = new T.Matrix4(),
    m = new T.Matrix4(),
    fr = new T.Frustum(),
    vp = new T.Matrix4(),
    nm = new T.Matrix3(),
    v = new T.Vector3(),
    sun = new T.Vector3(-0.43, 0.81, 0.39).normalize();
  function texture(map) {
    if (!map?.image?.width) return null;
    if (cache.has(map.image)) return cache.get(map.image);
    const a = document.createElement('canvas'),
      w = (a.width = Math.min(map.image.width, 2172)),
      h = (a.height = Math.min(map.image.height, 1024)),
      c = a.getContext('2d');
    c.drawImage(map.image, 0, 0, w, h);
    const t = { w, h, sky: w === 2172 && h === 724, p: c.getImageData(0, 0, w, h).data };
    cache.set(map.image, t);
    return t;
  }
  function clip(a, b) {
    let f = (0.25 - a.d) / (b.d - a.d);
    return {
      x: a.x + (b.x - a.x) * f,
      y: a.y + (b.y - a.y) * f,
      d: 0.25,
      u: a.u + (b.u - a.u) * f,
      v: a.v + (b.v - a.v) * f,
      l: a.l + (b.l - a.l) * f,
    };
  }
  function tri(a, b, c, tex, r, g, bl, lit) {
    if (a.d < 0.25 || b.d < 0.25 || c.d < 0.25) {
      if (a.d < 0.25 && b.d < 0.25 && c.d < 0.25) return;
      const p = [];
      for (const [i, j] of [
        [a, b],
        [b, c],
        [c, a],
      ]) {
        if (i.d >= 0.25) p.push(i);
        if (i.d < 0.25 != j.d < 0.25) p.push(clip(i, j));
      }
      tri(p[0], p[1], p[2], tex, r, g, bl, lit);
      if (p.length === 4) tri(p[0], p[2], p[3], tex, r, g, bl, lit);
      return;
    }
    const A = 1 / a.d,
      B = 1 / b.d,
      C = 1 / c.d,
      ax = W * 0.5 + a.x * A,
      ay = H * 0.5 - a.y * A,
      bx = W * 0.5 + b.x * B,
      by = H * 0.5 - b.y * B,
      cx = W * 0.5 + c.x * C,
      cy = H * 0.5 - c.y * C;
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
      x1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx))),
      y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
      y1 = Math.min(H - 1, Math.floor(Math.max(ay, by, cy)));
    if (x1 < x0 || y1 < y0) return;
    const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(det) < 0.05) return;
    const dx = (by - cy) / det,
      dy = (cx - bx) / det,
      ex = (cy - ay) / det,
      ey = (ax - cx) / det;
    let light = lit ? 1 : (a.l + b.l + c.l) / 3;
    if (night && !lit) {
      r *= 0.29;
      g *= 0.38;
      bl *= 0.56;
    } else if (gold) {
      bl *= 0.85;
      g *= 0.96;
    }
    r *= light;
    g *= light;
    bl *= light;
    for (let y = y0; y <= y1; y++) {
      let i = dx * (x0 - cx) + dy * (y - cy),
        j = ex * (x0 - cx) + ey * (y - cy),
        k = y * W + x0;
      for (let x = x0; x <= x1; x++, k++, i += dx, j += ex) {
        if (i < -0.00001 || j < -0.00001 || i + j > 1.00001) continue;
        const ia = i * A,
          jb = j * B,
          kc = (1 - i - j) * C,
          q = ia + jb + kc;
        if (q <= z[k]) continue;
        let R = r,
          G = g,
          D = bl;
        if (tex) {
          const u = (ia * a.u + jb * b.u + kc * c.u) / q,
            t = (ia * a.v + jb * b.v + kc * c.v) / q;
          let n =
            4 * (Math.floor((u - Math.floor(u)) * tex.w) + Math.floor((t - Math.floor(t)) * tex.h) * tex.w);
          if (tex.p[n + 3] < 90) continue;
          if (tex.sky && lit) {
            R = 255;
            G = 255;
            D = 255;
          }
          R *= tex.p[n] / 255;
          G *= tex.p[n + 1] / 255;
          D *= tex.p[n + 2] / 255;
        }
        const haze = tex?.sky
          ? wet.value * 0.3
          : Math.min(0.84, Math.max(0, (1 / q - 32) * 0.002) + wet.value * 0.23);
        z[k] = q;
        k *= 4;
        px[k] = R + (night ? 25 - R : 213 - R) * haze;
        px[k + 1] = G + (night ? 36 - G : 217 - G) * haze;
        px[k + 2] = D + (night ? 58 - D : 205 - D) * haze;
        px[k + 3] = 255;
        k /= 4;
      }
    }
  }
  const pool = [],
    col = new T.Color();
  const proxy = new T.Mesh(),
    local = new T.Matrix4(),
    world = new T.Matrix4();
  function draw(o) {
    if (o.isInstancedMesh) {
      if (o.geometry.attributes.position.count === 5 && o.count > 1200) return;
      proxy.material = o.material;
      proxy.geometry = o.geometry;
      for (let j = 0; j < o.count; j++) {
        o.getMatrixAt(j, local);
        proxy.matrixWorld.multiplyMatrices(o.matrixWorld, local);
        draw(proxy);
      }
      return;
    }
    if (!o.isMesh || !o.material || o.isInstancedMesh || !fr.intersectsObject(o)) return;
    const geom = o.geometry,
      at = geom.attributes,
      P = at.position,
      N = at.normal,
      U = at.uv,
      idx = geom.index?.array,
      mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!P || !mat?.color || mat.opacity < 0.14 || !mat.visible) return;
    const e = m.multiplyMatrices(view, o.matrixWorld).elements;
    if (geom.boundingSphere.radius < 0.0006 * -e[14] && -e[14] > 20) return;
    nm.getNormalMatrix(o.matrixWorld);
    const tex = texture(mat.map),
      sx = mat.map?.repeat.x || 1,
      sy = mat.map?.repeat.y || 1;
    col.copy(mat.color).convertLinearToSRGB();
    const lit = mat.isMeshBasicMaterial || mat.emissiveIntensity > 1;
    for (let i = 0; i < P.count; i++) {
      const p = pool[i] ?? (pool[i] = {}),
        x = P.getX(i),
        y = P.getY(i),
        zz = P.getZ(i);
      p.x = (e[0] * x + e[4] * y + e[8] * zz + e[12]) * fX;
      p.y = (e[1] * x + e[5] * y + e[9] * zz + e[13]) * fY;
      p.d = -(e[2] * x + e[6] * y + e[10] * zz + e[14]);
      p.l = N?.count
        ? 0.76 + 0.37 * Math.max(0, v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize().dot(sun))
        : 1;
      p.u = U ? U.getX(i) * sx : 0;
      p.v = U ? (1 - U.getY(i)) * sy : 0;
    }
    const count = idx ? idx.length : P.count;
    for (let i = 0; i < count; i += 3)
      tri(
        pool[idx ? idx[i] : i],
        pool[idx ? idx[i + 1] : i + 1],
        pool[idx ? idx[i + 2] : i + 2],
        tex,
        col.r * 255,
        col.g * 255,
        col.b * 255,
        lit,
      );
  }
  let fX, fY;
  return {
    domElement,
    setPixelRatio() {},
    setSize(w, h) {
      if (!w || !h) return;
      W = domElement.width = Math.min(1430, Math.round(w));
      H = domElement.height = Math.round((h * W) / w);
      domElement.style.width = '100%';
      domElement.style.height = '100%';
      img = ctx.createImageData(W, H);
      px = img.data;
      z = new Float32Array(W * H);
    },
    render(scene, cam) {
      if (!img) return;
      const mode = useAppStore.getState().lightingMode;
      night = mode === 'night';
      gold = mode === 'golden';
      scene.updateMatrixWorld();
      cam.updateMatrixWorld();
      view.copy(cam.matrixWorldInverse);
      fr.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix, view));
      fX = W * 0.5 * cam.projectionMatrix.elements[0];
      fY = H * 0.5 * cam.projectionMatrix.elements[5];
      z.fill(0);
      const flat = new Uint32Array(px.buffer);
      for (let y = 0; y < H; y++) {
        const t = Math.min(1, (y / H) * 2.4),
          r = night ? 15 : 108 + t * 130,
          g = night ? 24 : 164 + t * 60,
          b = night ? 46 : 213 - t * 20;
        flat.fill(0xff000000 | (b << 16) | (g << 8) | r, y * W, (y + 1) * W);
      }
      scene.traverseVisible(draw);
      ctx.putImageData(img, 0, 0);
      if (wet.value > 0.02) {
        ctx.fillStyle = 'rgba(40,56,77,' + wet.value * 0.25 + ')';
        ctx.fillRect(0, 0, W, H);
        ctx.beginPath();
        for (let j = 0; j < 450 * wet.value; j++) {
          const x = (j * 241.38 + performance.now() * 0.068) % W,
            y = (j * 13.87 + performance.now() * 0.58) % H;
          ctx.moveTo(x, y);
          ctx.lineTo(x + 1.3, y + 9);
        }
        ctx.strokeStyle = 'rgba(215,226,243,.34)';
        ctx.stroke();
      }
    },
  };
}
