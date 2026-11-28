// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 600 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Pixels of world travel per metre of escape distance. */
export const PX_PER_M = 30;

/** Reach the woods at this distance and the turkey escapes. */
export const ESCAPE_DISTANCE = 1500;

export const PLAYER = {
  x: 280,
  width: 56,
  height: 64,
  slideHeight: 34,
  jumpVelocity: -1100,
  gravity: 2800,
  coyote: 0.1,
  jumpBuffer: 0.12,
  slideTime: 0.7,
  invulnerable: 1.5,
};

export const LIVES = 3;

/** The farmer starts this many metres behind the turkey. Caught at 0. */
export const FARMER = {
  startGap: 16,
  /** Metres the farmer gains per second just by keeping up the chase. */
  creep: 0.07,
  stumbleLoss: 3.5,
  knifeHitLoss: 3,
  mudLoss: 1,
  cornGain: 0.35,
  featherGain: 2,
  dashGain: 2,
  /** Pixels behind the turkey per metre of gap, for drawing the farmer. */
  pxPerMetre: 20,
};

export const SPEED = { base: 300, perMetre: 0.12, max: 520, dashMultiplier: 1.6, dashTime: 0.5, dashCooldown: 3, stumbleMultiplier: 0.55, stumbleTime: 0.6, mudMultiplier: 0.6, mudTime: 0.8 };

/** Stages of the escape: farmyard, barn, kitchen, then the woods. */
export const STAGES = [
  { from: 0, to: 450, name: 'THE FARMYARD', short: 'Farmyard' },
  { from: 450, to: 950, name: 'THE BARN', short: 'Barn' },
  { from: 950, to: ESCAPE_DISTANCE, name: 'THE KITCHEN', short: 'Kitchen' },
];

export const SPAWN = {
  minGap: 250,
  maxGap: 520,
  /** Extra spawn gap while the game is still gentle. */
  earlyBonus: 160,
};

export const KNIFE_THROW = {
  minInterval: 3.6,
  maxInterval: 5.6,
  /** Seconds of warning (raised arm + "!") before the knife leaves the farmer's hand. */
  telegraph: 0.7,
  extraSpeed: 280,
  /** A low knife flies at shin height: jump it — or slide under it, its band clears a slide. */
  lowY: 40,
  /** A high knife flies at head height: slide under it (or jump over it). */
  highY: 52,
};

export const PICKUP = {
  cornPoints: 10,
  featherPoints: 50,
  cornChance: 0.62,
  featherChance: 0.1,
  pieChance: 0.045,
};

export const POOL_SIZE = 96;

export const PALETTE = {
  // Autumn sky, dawn to dusk across the three stages.
  skyFarmTop: '#f7b267',
  skyFarmBottom: '#f4845f',
  skyBarnTop: '#e07856',
  skyBarnBottom: '#8c4a3c',
  skyKitchenTop: '#5d3a4e',
  skyKitchenBottom: '#2e2233',
  sun: '#ffd97a',
  hillFar: '#b0713c',
  hillNear: '#7d4a26',
  groundFarm: '#8a5a2b',
  groundFarmDark: '#6e451f',
  groundBarn: '#6b4a2f',
  groundBarnDark: '#54371f',
  groundKitchen: '#4a3b4d',
  groundKitchenDark: '#382c3a',
  // The turkey.
  turkeyBody: '#8a5230',
  turkeyBelly: '#c98d4b',
  turkeyHead: '#e8e0d0',
  turkeyBeak: '#f2a33c',
  turkeyWattle: '#e5534b',
  tail: ['#b5541e', '#d2691e', '#e8a33c', '#a03d2d', '#c97b2d'],
  // The farmer.
  farmerShirt: '#b03a2a',
  farmerOveralls: '#3a5a7d',
  farmerSkin: '#e8b98a',
  farmerHat: '#d9b36a',
  farmerBeard: '#e8e0d0',
  // Hazards and pickups.
  hay: '#d9a441',
  hayDark: '#b5812e',
  fence: '#7a5230',
  crate: '#a0713d',
  oven: '#3c3f46',
  ovenGlow: '#ff9a3c',
  flame: ['#ffdd55', '#ff9a3c', '#e5534b'],
  knifeBlade: '#dfe5ec',
  knifeHandle: '#5a3a22',
  corn: '#f2c94c',
  cornHusk: '#7da05c',
  feather: '#ffd97a',
  pie: '#c96a3b',
  mud: '#5d4126',
  panel: 'rgba(30, 18, 12, 0.72)',
  text: '#fff3e0',
  muted: '#e8c9a0',
  danger: '#ff5a4b',
  good: '#7ddc6a',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-run.best';
