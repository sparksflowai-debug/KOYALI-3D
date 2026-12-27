import { create } from 'zustand';
export const profiles = {
  performance: { name: 'Low', dpr: 1, shadow: 0, trees: 54, fronds: 9, rain: 450, lights: 0, aa: 0, env: 64 },
  balanced: {
    name: 'Medium',
    dpr: 1.25,
    shadow: 1024,
    trees: 96,
    fronds: 12,
    rain: 950,
    lights: 2,
    aa: 0,
    env: 128,
  },
  high: {
    name: 'High',
    dpr: 1.5,
    shadow: 2048,
    trees: 150,
    fronds: 14,
    rain: 1600,
    lights: 4,
    aa: 2,
    env: 256,
  },
  ultra: {
    name: 'Ultra',
    dpr: 1.8,
    shadow: 3072,
    trees: 200,
    fronds: 16,
    rain: 2500,
    lights: 6,
    aa: 4,
    env: 256,
  },
  cinematic: {
    name: 'Cinematic',
    dpr: 2,
    shadow: 4096,
    trees: 250,
    fronds: 18,
    rain: 3600,
    lights: 8,
    aa: 4,
    env: 512,
  },
};
export type Weather = 'Clear' | 'Rain' | 'Storm';
export const climate = create<{ weather: Weather; cycle: boolean; adaptive: boolean }>(() => ({
  weather: 'Clear',
  cycle: false,
  adaptive: true,
}));
export const wet = { value: 0 },
  time = { value: 0 };
