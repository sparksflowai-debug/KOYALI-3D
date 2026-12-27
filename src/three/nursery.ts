import * as T from 'three';
import sky from '../art/sky.webp?inline';
import plants from '../art/plants.webp?inline';
import surfaces from '../art/materials.webp?inline';

export const plantsMap: T.CanvasTexture[] = [],
  finish: T.CanvasTexture[] = [];
export let horizon: T.CanvasTexture;
export function tile(t: T.CanvasTexture, x: number, y: number) {
  const a = t.clone();
  a.repeat.set(x, y);
  a.needsUpdate = true;
  return a;
}
function panel(i: HTMLImageElement, x: number, y: number, w: number, h: number, edge = 0) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.drawImage(i, x + edge, y + edge, w - 2 * edge, h - 2 * edge, 0, 0, w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
export async function prepare() {
  const [s, p, m] = await Promise.all(
    [sky, plants, surfaces].map(async (u) => {
      const a = new Image();
      a.src = u;
      await a.decode();
      return a;
    }),
  );
  horizon = panel(s, 0, 0, s.width, s.height);
  for (let j = 0; j < 6; j++) {
    const t = panel(p, (j % 3) * 512, Math.floor(j / 3) * 512, 512, 512, 3);
    const c = t.image as HTMLCanvasElement,
      g = c.getContext('2d')!,
      im = g.getImageData(0, 0, 512, 512);
    for (let n = 3; n < im.data.length; n += 4) {
      const x = (n >> 2) % 512,
        y = Math.floor(n / 2048);
      if (j !== 2 && Math.min(im.data[n - 3], im.data[n - 2], im.data[n - 1]) > 177 && im.data[n] < 240)
        im.data[n] = 0;
      im.data[n] = Math.max(0, im.data[n] * 1.4 - 102) * Math.min(1, Math.min(x, 511 - x, y, 511 - y) / 8);
    }
    g.putImageData(im, 0, 0);
    plantsMap.push(t);
  }
  for (let j = 0; j < 4; j++) finish.push(panel(m, (j % 2) * 627, Math.floor(j / 2) * 627, 627, 627, 6));
}

export function street(x: number, y: number) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 1024;
  const g = c.getContext('2d')!;
  g.fillStyle = '#393d42';
  g.fillRect(0, 0, 512, 1024);
  g.globalAlpha = 0.37;
  g.filter = 'blur(.55px)';
  for (let k = 0; k < 2; k++) g.drawImage(finish[0].image, 0, k * 512, 512, 512);
  g.globalAlpha = 1;
  g.filter = 'none';
  const t = new T.CanvasTexture(c);
  t.anisotropy = 4;
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return tile(t, x, y);
}
export function clad() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const g = c.getContext('2d')!;
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 2; i++) g.drawImage(finish[1].image, i * 512, j * 512, 512, 512);
  const light = g.createLinearGradient(0, 0, 50, 1000);
  light.addColorStop(0, 'rgba(34,23,10,.52)');
  light.addColorStop(0.32, 'rgba(31,20,11,.14)');
  light.addColorStop(0.34, 'rgba(31,20,11,0)');
  light.addColorStop(0.86, 'rgba(31,20,11,0)');
  light.addColorStop(1, 'rgba(31,20,11,.44)');
  g.fillStyle = light;
  g.fillRect(0, 0, 1024, 1024);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export function approach() {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 2048;
  const g = c.getContext('2d')!;
  const asphalt = street(1, 1);
  for (let i = 0; i < 4; i++) g.drawImage(asphalt.image, 0, 512 * i, 640, 512);
  asphalt.dispose();
  const fade = g.createLinearGradient(0, 0, 640, 0);
  for (const [s, a] of [
    [0, 0.59],
    [0.065, 0.06],
    [0.115, 0.17],
    [0.25, 0],
    [0.37, 0.16],
    [0.5, 0.04],
    [0.625, 0.17],
    [0.75, 0],
    [0.87, 0.17],
    [0.955, 0.04],
    [1, 0.52],
  ]) {
    fade.addColorStop(s, 'rgba(10,13,12,' + a + ')');
  }
  g.fillStyle = fade;
  g.fillRect(0, 0, 640, 2048);
  g.save();
  g.filter = 'blur(6px)';
  g.fillStyle = 'rgba(9,13,20,.52)';
  g.beginPath();
  g.moveTo(-10, 100);
  g.lineTo(660, 44);
  g.lineTo(660, 356);
  g.lineTo(-10, 412);
  g.fill();
  g.globalAlpha = 0.42;
  g.filter = 'brightness(0) blur(6px)';
  for (let i = 0; i < 5; i++) {
    g.drawImage(plantsMap[2].image, -460, 340 + i * 335, 865, 880);
    g.drawImage(plantsMap[2].image, 360, 180 + i * 360, 830, 800);
  }
  g.restore();
  g.fillStyle = '#e1d9bc';
  g.globalAlpha = 0.7;
  for (const x of [29, 605]) g.fillRect(x, 10, 6, 1774);
  const t = new T.CanvasTexture(c);
  t.anisotropy = 4;
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
