// Sunspill Archipelago world data: islands, golden rings, runway, clouds.
// World units are metres-ish; heading 0 = north (-z), angles in radians.

export const ISLANDS = [
  { x: -900, z: -2600, r: 620, peak: 260, hue: 0, name: 'Palmrest' },
  { x: 1100, z: -3400, r: 780, peak: 420, hue: 1, name: 'Kite Peak' },
  { x: -1700, z: -4800, r: 900, peak: 520, hue: 2, name: 'Turtleback' },
  { x: 500, z: -5600, r: 700, peak: 340, hue: 0, name: 'Lantern Isle' },
  { x: 2100, z: -6600, r: 860, peak: 480, hue: 1, name: 'Ember Cay' },
  { x: -600, z: -7600, r: 980, peak: 560, hue: 2, name: 'Old Volcano' },
  { x: 900, z: -9000, r: 1100, peak: 130, hue: 0, name: 'Home Field', runway: true },
  { x: -3200, z: -2400, r: 700, peak: 380, hue: 1, name: 'Far Shoal' },
  { x: 3400, z: -4600, r: 760, peak: 400, hue: 2, name: 'Gull Rock' },
  { x: -2800, z: -7000, r: 820, peak: 460, hue: 0, name: 'Mistral' },
];

// The sortie: thread every ring in order, then land on Home Field's runway.
export const RINGS = [
  { x: 0, z: -1500, alt: 420, r: 95 },
  { x: -650, z: -2700, alt: 520, r: 90 },
  { x: 700, z: -3800, alt: 640, r: 88 },
  { x: -350, z: -5000, alt: 560, r: 85 },
  { x: 1150, z: -6100, alt: 720, r: 84 },
  { x: -250, z: -7100, alt: 820, r: 82 },
  { x: 450, z: -8100, alt: 640, r: 80 },
  { x: 900, z: -8750, alt: 430, r: 78 },
];

export const RUNWAY = { x: 900, z: -9200, heading: 0, length: 1100, width: 190 };

export const CLOUDS = Array.from({ length: 46 }, (_, i) => {
  const a = (i * 137.5) % 360;
  const d = 1400 + ((i * 733) % 7600);
  return {
    x: Math.sin(a * Math.PI / 180) * d,
    z: -Math.cos(a * Math.PI / 180) * d - 1200,
    alt: 780 + ((i * 211) % 620),
    s: 130 + ((i * 97) % 240),
    puffs: 4 + (i % 4),
  };
});

export function islandHeightAt(x, z) {
  let h = 0;
  for (const isl of ISLANDS) {
    const dx = x - isl.x, dz = z - isl.z;
    const d = Math.hypot(dx, dz);
    if (d < isl.r) {
      const t = 1 - d / isl.r;
      h = Math.max(h, isl.peak * t * t * (3 - 2 * t));
    }
  }
  return h;
}

export function compassName(deg) {
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return names[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
}
