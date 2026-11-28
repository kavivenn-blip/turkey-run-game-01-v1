// Tuning constants for Pip's Pardon. One job: every number the game balances on.
// Distances are metres, speeds metres per second, screen positions pixels.
// The logical canvas is 1280 x 720; the ground line sits at y = 600.
export const VIEW = { width: 1280, height: 720, groundY: 600 };

// How many screen pixels one metre of running covers.
export const PX_PER_M = 18;

// The turkey's home position on screen; it may shuffle left and right of it.
export const TURKEY_HOME_X = 300;
export const TURKEY_MIN_X = 170;
export const TURKEY_MAX_X = 520;

// Running speeds. The farmer gets faster in every zone, so sprinting matters
// more the closer Pip gets to the kitchen.
export const RUN_SPEED = 6.5;
export const TIRED_SPEED = 5.5;
export const SPRINT_SPEED = 9.5;
export const WALK_SPEED = 3.2; // horizontal shuffle speed, metres per second

// Stamina: sprinting drains it, corn and standing still refill it.
export const STAMINA_MAX = 100;
export const STAMINA_DRAIN_PER_SEC = 26;
export const STAMINA_REGEN_PER_SEC = 6;
export const STAMINA_CORN = 12;
export const STAMINA_HIDE_BONUS = 40;

// Jump physics (pixels, per second). A full jump rises ~223 px and stays
// airborne ~1.27 s, which clears an oven (56 px tall, 64 wide) and a fence
// (44 px tall) with a forgiving timing window at the 117 px/s scroll speed.
export const JUMP_VELOCITY = 700;
export const GRAVITY = 1100;

// The farmer. Gap is metres behind the turkey. A hit costs 4 m at once.
export const FARMER_START_GAP = 12;
export const FARMER_EQUILIBRIUM_GAP = 11;
export const FARMER_HIT_COST = 4;
export const FARMER_SEARCH_SECONDS = 2.5;
export const FARMER_CONFUSED_GAP = 16;
export const FARMER_SPOTTED_BOOST = 2.0;
export const FARMER_SPOTTED_SECONDS = 3;

// The three zones, by distance. Each one is harder than the last.
export const ZONES = [
  { name: 'THE FARMYARD', from: 0, to: 200, farmerSpeed: 6.6, knifeEvery: 34, ovenEvery: 55 },
  { name: 'THE BARN', from: 200, to: 400, farmerSpeed: 6.9, knifeEvery: 24, ovenEvery: 42 },
  { name: 'THE KITCHEN', from: 400, to: 600, farmerSpeed: 7.3, knifeEvery: 17, ovenEvery: 30 },
];
export const FINISH_DISTANCE = 600;
export const ZONE_BONUS = 500;
export const CORN_SCORE = 50;

// Invulnerability after a hit, and how long a banner stays on screen.
export const INVULNERABLE_SECONDS = 2;
export const BANNER_SECONDS = 2.2;

// Spawn rhythm: a new pattern every 20 to 30 metres of running.
export const SPAWN_MIN_GAP_M = 20;
export const SPAWN_MAX_GAP_M = 30;
