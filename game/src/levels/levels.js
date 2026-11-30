// The three tides of TIDEFALL, played in order. Each one is a fresh island from the same seed
// family, with its own sky, its own clock, and its own two pearls. Six pearls in all.
export const LEVELS = [
  {
    id: 1,
    name: 'Saltcradle Cove',
    intro: 'TIDE 1 · SALT CRADLE COVE',
    goal: 'Dive for two pearls before the sea takes the sand.',
    riseSeconds: 40,
    riseAccel: 0.93,
    minRiseSeconds: 9,
    pearls: 2,
    eels: false,
    palette: {
      skyTop: 0x232c56,
      skyHorizon: 0xffb27a,
      skyGlow: 0xffd9a4,
      sunColor: 0xfff0cd,
      fogColor: 0xe7b18d,
      fogNear: 54,
      fogFar: 158,
      sunDir: [-0.58, 0.3, -0.76],
      sunIntensity: 3.3,
      hemiIntensity: 1.85,
      murk: 0x1d6f86,
    },
  },
  {
    id: 2,
    name: 'Kelpspire Reef',
    intro: 'TIDE 2 · KELPSPIRE REEF',
    goal: 'Two pearls sleep in a sunken kelp vault. Brine Eels hunt there.',
    riseSeconds: 30,
    riseAccel: 0.93,
    minRiseSeconds: 8,
    pearls: 2,
    eels: true,
    palette: {
      skyTop: 0x1a2a4a,
      skyHorizon: 0x9a6a7a,
      skyGlow: 0xc890a0,
      sunColor: 0xffc8a0,
      fogColor: 0x7a8a9a,
      fogNear: 46,
      fogFar: 140,
      sunDir: [-0.4, 0.22, -0.82],
      sunIntensity: 2.5,
      hemiIntensity: 1.5,
      murk: 0x155a70,
    },
  },
  {
    id: 3,
    name: 'The Drowned Bell',
    intro: 'TIDE 3 · THE DROWNED BELL',
    goal: 'Two pearls guard a sunken bell tower. Ring the bell to win.',
    riseSeconds: 22,
    riseAccel: 0.93,
    minRiseSeconds: 7,
    pearls: 2,
    eels: true,
    palette: {
      skyTop: 0x0a1020,
      skyHorizon: 0x2a3a5a,
      skyGlow: 0x6a7a9a,
      sunColor: 0xc0d0ff,
      fogColor: 0x1a2a3a,
      fogNear: 34,
      fogFar: 110,
      sunDir: [-0.3, 0.4, -0.8],
      sunIntensity: 1.15,
      hemiIntensity: 0.85,
      murk: 0x0a2c40,
    },
  },
];

export function levelCount() {
  return LEVELS.length;
}

export function levelAt(index) {
  return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, index))];
}