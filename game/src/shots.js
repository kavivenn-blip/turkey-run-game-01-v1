// The screenshot scenes behind ?shot=start|play|decision|end.
// Each one plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot, so the frame is what a
// short game really looks like and the same seed always gives the same frame.
// Nothing here draws a picture: it only plays, and render.js draws the result.
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, KIND_CORN, KIND_FENCE, KIND_OVEN, KIND_KNIFE_FLY, KIND_KNIFE_FALL, KIND_HAYSTACK } from './world.js';

const STEP = 1 / 60;
const START_SECONDS = 3;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 600;

/**
 * The autopilot reads the world the way a player would: the nearest danger
 * ahead, the nearest corn, the stamina bar, and the farmer behind.
 * profile: 'balanced' plays well, 'strong' sprints earlier and jumps
 * earlier. Sprinting is the only stamina drain, so a run of close calls
 * leaves the bar low — which is what the decision scene is built from.
 */
function autopilot(world, profile) {
  const turkey = world.turkey;
  const input = { left: false, right: false, jump: false, sprint: false, hide: false };
  let nearestDanger = null;
  let nearestCorn = null;
  let nearestHaystack = null;
  for (const entity of world.entities) {
    const ahead = entity.x - turkey.x;
    if (ahead < -40 || ahead > 420) continue;
    if (entity.kind === KIND_CORN) {
      if (!nearestCorn || ahead < nearestCorn.x - turkey.x) nearestCorn = entity;
      continue;
    }
    if (entity.kind === KIND_HAYSTACK) {
      if (!nearestHaystack || ahead < nearestHaystack.x - turkey.x) nearestHaystack = entity;
      continue;
    }
    if (!nearestDanger || ahead < nearestDanger.x - turkey.x) nearestDanger = entity;
  }

  // Chase corn sideways.
  if (nearestCorn) {
    const dx = nearestCorn.x - turkey.x;
    if (dx > 14) input.right = true;
    else if (dx < -14) input.left = true;
  }

  // Jump fences and ovens; stay low under a flying knife. A falling knife
  // is tracked on its own, because it threatens the landing spot, not the jump.
  if (nearestDanger && turkey.onGround) {
    const ahead = nearestDanger.x - turkey.x;
    const early = 78;
    if ((nearestDanger.kind === KIND_FENCE || nearestDanger.kind === KIND_OVEN) && ahead < early) {
      input.jump = true;
    }
    if (nearestDanger.kind === KIND_KNIFE_FLY && ahead < 260) {
      input.jump = false;
    }
  }
  let fallingKnife = null;
  for (const entity of world.entities) {
    if (entity.kind !== KIND_KNIFE_FALL || entity.landed) continue;
    const ahead = entity.x - turkey.x;
    if (ahead > -60 && ahead < 300 && (!fallingKnife || ahead < fallingKnife.x - turkey.x)) {
      fallingKnife = entity;
    }
  }
  if (fallingKnife) {
    // Step away from where it will land; do not jump into it.
    if (fallingKnife.x > turkey.x - 10) input.left = true;
    else input.right = true;
    input.jump = false;
  }

  // Hide when tired, a haystack is close, and the farmer is closing in.
  if (nearestHaystack && world.stamina < 25 && world.farmer.gap < 9) {
    const ahead = nearestHaystack.x - turkey.x;
    if (ahead > -20 && ahead < 130) input.hide = true;
  }

  // Sprint when the farmer is close; the 'strong' pilot sprints earlier.
  // Sprinting is the only stamina drain, so a run of close calls leaves the
  // bar low — which is what the decision scene is built from.
  if (profile === 'strong') {
    input.sprint = world.farmer.gap < 12 && world.stamina > 20;
  } else if (world.farmer.gap < 10 && world.stamina > 25) {
    input.sprint = true;
  }
  return input;
}

function playFor(world, seconds, profile) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    world.step(STEP, autopilot(world, profile));
    if (world.over) break;
  }
}

/**
 * Set `world` to the named scene (start, play, decision or end) and return
 * the screen to draw over it.
 */
export function stageShot(name, world) {
  world.startRun();
  if (name === 'start') {
    playFor(world, START_SECONDS, 'balanced');
    world.screen = SCREEN_TITLE;
    return SCREEN_TITLE;
  }
  if (name === 'decision') {
    // Play into the kitchen, then keep playing until the frame holds the
    // real choice: an oven ahead, a haystack beside Pip, stamina low from
    // sprinting clear of the farmer, and the farmer close behind. The frame
    // is whatever the game produced; the loop only waits for it. A run that
    // gets caught before the tableau appears is retried with a fresh seed.
    for (let attempt = 0; attempt < 8; attempt += 1) {
      if (attempt > 0) {
        world.seed += 11;
        world.startRun();
      }
      playFor(world, 60, 'strong');
      let waited = 0;
      while (world.distance < 595 && waited < 60 * 20) {
        world.step(STEP, autopilot(world, 'strong'));
        waited += 1;
        if (world.over) break;
        let ovenAhead = false;
        let haystackNear = false;
        for (const entity of world.entities) {
          if (entity.kind === KIND_OVEN && entity.x > world.turkey.x && entity.x - world.turkey.x < 340) ovenAhead = true;
          if (entity.kind === KIND_HAYSTACK && Math.abs(entity.x - world.turkey.x) < 130) haystackNear = true;
        }
        if (world.distance >= 450 && ovenAhead && haystackNear && world.stamina < 40 && world.farmer.gap < 13) {
          return SCREEN_PLAY;
        }
      }
      if (!world.over && world.distance >= 450) return SCREEN_PLAY;
    }
    return SCREEN_PLAY;
  }
  if (name === 'end') {
    // Play to the finish. If a run gets caught, try again with a stronger
    // pilot and a fresh seed, up to three attempts; the frame is the escape.
    for (let attempt = 0; attempt < 3; attempt += 1) {
      world.startRun();
      world.seed += 7;
      playFor(world, END_LIMIT_SECONDS, attempt === 0 ? 'balanced' : 'strong');
      if (world.over && world.over.won) return SCREEN_OVER;
    }
    return SCREEN_OVER;
  }
  // Default: a mid-run play frame.
  playFor(world, PLAY_SECONDS, 'balanced');
  return SCREEN_PLAY;
}
