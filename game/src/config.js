// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 664 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  width: 64,
  height: 44,
  speed: 620,
  invulnerable: 1.6,
};

export const LIVES = 3;

/** Asteroids: three variants share one pool slot. */
export const ROCK = {
  minWidth: 42,
  maxWidth: 104,
  height: 38,
  speed: 250,
  speedPerLevel: 32,
  speedJitter: 100,
  interval: 0.55,
  intervalScale: 0.88,
  minInterval: 0.15,
  dodgePoints: 1,
};

export const SHARD = {
  size: 26,
  speed: 430,
  speedPerLevel: 40,
  interval: 2.6,
  intervalJitter: 1.2,
};

export const HULK = {
  size: 120,
  speed: 150,
  speedPerLevel: 16,
  interval: 7,
  intervalJitter: 2,
};

export const STAR = {
  size: 26,
  speed: 200,
  speedPerLevel: 14,
  interval: 1.3,
  intervalJitter: 0.7,
  points: 10,
};

/** Power-ups: shield blocks one hit, slow halves rock speed, magnet pulls stars in. */
export const POWER = {
  size: 30,
  speed: 170,
  interval: 9,
  intervalJitter: 4,
  slowSeconds: 4,
  magnetSeconds: 6,
};

/** Seconds of play per wave, and the last wave: speeds and spawn rates stop growing there. */
export const WAVE = { seconds: 12, max: 12 };

export const WAVE_NAMES = [
  'Drift', 'Shower', 'Crossfire', 'Storm', 'Swarm', 'Maelstrom',
  'Gauntlet', 'Tempest', 'Inferno', 'Singularity', 'Event Horizon', 'Void',
];

/** Combo: each star in a row without a hit raises the multiplier, up to x5. */
export const COMBO = { max: 5, perStar: 1 };

/** How many falling things can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 72;
/** Particles are allocated once too; explosions and engine trails reuse them. */
export const PARTICLE_POOL = 160;

export const PALETTE = {
  backdrop: '#05060f',
  skyTop: '#0a0620',
  skyMid: '#120a33',
  skyBottom: '#1a0b2e',
  ground: '#0d0a1a',
  player: '#4de8ff',
  playerCore: '#eafcff',
  rock: '#ff5d73',
  rockDark: '#b32e4a',
  shard: '#ff9f43',
  hulk: '#c44dff',
  star: '#ffd94d',
  starCore: '#fff6c9',
  shield: '#4dff9d',
  slow: '#7aa2ff',
  magnet: '#ff6ad5',
  panel: '#12142a',
  panelEdge: '#2b2f55',
  text: '#f2f4ff',
  muted: '#9aa0c3',
  accent: '#4de8ff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'neon-void-runner.best';
