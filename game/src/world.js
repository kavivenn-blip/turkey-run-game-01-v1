// The game world: Pip the turkey, Farmer Holt, and everything between them.
// One job: advance the simulation one fixed step at a time. It never draws
// and never listens to keys; main.js owns input, render.js owns drawing.
import {
  VIEW, PX_PER_M, TURKEY_HOME_X, TURKEY_MIN_X, TURKEY_MAX_X,
  RUN_SPEED, TIRED_SPEED, SPRINT_SPEED, WALK_SPEED,
  STAMINA_MAX, STAMINA_DRAIN_PER_SEC, STAMINA_REGEN_PER_SEC,
  STAMINA_CORN, STAMINA_HIDE_BONUS,
  JUMP_VELOCITY, GRAVITY,
  FARMER_START_GAP, FARMER_HIT_COST, FARMER_SEARCH_SECONDS,
  FARMER_CONFUSED_GAP, FARMER_SPOTTED_BOOST, FARMER_SPOTTED_SECONDS,
  ZONES, FINISH_DISTANCE, ZONE_BONUS, CORN_SCORE,
  INVULNERABLE_SECONDS, BANNER_SECONDS,
  SPAWN_MIN_GAP_M, SPAWN_MAX_GAP_M,
} from './config.js';
import { makeRandom, range } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export const KIND_FENCE = 'fence';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE_FLY = 'knifeFly';
export const KIND_KNIFE_FALL = 'knifeFall';
export const KIND_CORN = 'corn';
export const KIND_HAYSTACK = 'haystack';

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_OVER = 4;
export const EVENT_SPOTTED = 8;
export const EVENT_ZONE = 16;
export const EVENT_HIDE = 32;
export const EVENT_SEARCH = 64;
export const EVENT_ESCAPED = 128;

export function zoneOf(distance) {
  for (const zone of ZONES) if (distance < zone.to) return zone;
  return ZONES[ZONES.length - 1];
}

export class World {
  constructor(seed) {
    this.seed = seed;
    this.reset();
  }

  reset() {
    this.random = makeRandom(this.seed);
    this.screen = SCREEN_TITLE;
    this.distance = 0;
    this.score = 0;
    this.cornCount = 0;
    this.lives = 3;
    this.stamina = STAMINA_MAX;
    this.turkey = { x: TURKEY_HOME_X, y: 0, vy: 0, onGround: true };
    this.farmer = { gap: FARMER_START_GAP, state: 'chase', timer: 0, boostTimer: 0 };
    this.hidden = false;
    this.hiddenHaystack = null;
    this.entities = [];
    this.invulnerable = 0;
    this.banner = { text: '', timer: 0 };
    this.shake = 0;
    this.over = null; // null | { won: boolean }
    this.zoneIndex = 0;
    this.zoneBonus = 0;
    this.best = 0;
    this.nextSpawnAt = 18;
    this.time = 0;
  }

  // Place one entity a fixed number of metres ahead of the turkey. The normal
  // spawner uses it; the screenshot stager uses it too, for the same entities.
  spawnAt(kind, aheadMetres, options = {}) {
    const entity = {
      kind,
      x: this.turkey.x + aheadMetres * PX_PER_M,
      y: options.y ?? 0,
      vy: options.vy ?? 0,
      width: 0,
      height: 0,
      age: 0,
      landed: false,
    };
    if (kind === KIND_FENCE) { entity.width = 30; entity.height = 44; }
    if (kind === KIND_OVEN) { entity.width = 48; entity.height = 56; }
    if (kind === KIND_KNIFE_FLY) { entity.width = 74; entity.height = 16; entity.y = 108; entity.extraSpeed = 3; }
    if (kind === KIND_KNIFE_FALL) { entity.width = 26; entity.height = 64; entity.y = VIEW.height + 40; entity.vy = 0; }
    if (kind === KIND_CORN) { entity.width = 34; entity.height = 40; entity.y = options.y ?? 0; entity.bob = this.random() * 6; }
    if (kind === KIND_HAYSTACK) { entity.width = 120; entity.height = 84; }
    this.entities.push(entity);
    return entity;
  }

  spawnPattern() {
    const zone = zoneOf(this.distance);
    const roll = this.random();
    if (roll < 0.16) {
      this.spawnAt(KIND_FENCE, 76);
      return;
    }
    if (roll < 0.3) {
      this.spawnAt(KIND_OVEN, 76);
      return;
    }
    if (roll < 0.46) {
      this.spawnAt(KIND_KNIFE_FLY, 76);
      return;
    }
    if (roll < 0.56) {
      this.spawnAt(KIND_KNIFE_FALL, 76);
      return;
    }
    if (roll < 0.72) {
      // A row of corn, one of them up in the jump arc.
      this.spawnAt(KIND_CORN, 74, { y: 0 });
      this.spawnAt(KIND_CORN, 77, { y: 84 });
      this.spawnAt(KIND_CORN, 80, { y: 0 });
      return;
    }
    if (roll < 0.84) {
      this.spawnAt(KIND_HAYSTACK, 76);
      return;
    }
    if (roll < 0.82) {
      // Fence with a knife behind it: jump, then stay low.
      this.spawnAt(KIND_FENCE, 74);
      this.spawnAt(KIND_KNIFE_FLY, 82);
      return;
    }
    if (roll < 0.92) {
      // A haystack with an oven just behind it: the decision tableau — the
      // haystack arrives first, so while Pip is beside it the oven is still
      // ahead: sprint past the heat, or hide and let the farmer close in.
      this.spawnAt(KIND_HAYSTACK, 74);
      this.spawnAt(KIND_OVEN, 82);
      return;
    }
    // Oven with corn over it: the brave jump pays.
    this.spawnAt(KIND_OVEN, 74);
    this.spawnAt(KIND_CORN, 77, { y: 96 });
  }

  nearestHaystack() {
    let best = null;
    for (const entity of this.entities) {
      if (entity.kind !== KIND_HAYSTACK) continue;
      const gap = Math.abs(entity.x - this.turkey.x);
      if (gap < 110 && (best === null || gap < Math.abs(best.x - this.turkey.x))) best = entity;
    }
    return best;
  }

  showBanner(text) {
    this.banner = { text, timer: BANNER_SECONDS };
  }

  startRun() {
    this.reset();
    this.screen = SCREEN_PLAY;
  }

  hit() {
    if (this.invulnerable > 0 || this.over) return 0;
    this.lives -= 1;
    this.invulnerable = INVULNERABLE_SECONDS;
    this.farmer.gap = Math.max(0, this.farmer.gap - FARMER_HIT_COST);
    this.shake = 0.45;
    this.showBanner(this.lives > 0 ? 'OUCH! That hurt!' : 'CAUGHT!');
    if (this.lives <= 0) {
      this.over = { won: false };
      this.screen = SCREEN_OVER;
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  step(dt, input) {
    if (this.screen !== SCREEN_PLAY || this.over) return 0;
    this.time += dt;
    let events = 0;
    const turkey = this.turkey;

    // --- Hiding: Down near a haystack tucks Pip inside it. ---
    const haystack = this.nearestHaystack();
    if (!this.hidden && input.hide && haystack && turkey.onGround) {
      this.hidden = true;
      this.hiddenHaystack = haystack;
      this.farmer.state = 'approach';
      events |= EVENT_HIDE;
    }
    if (this.hidden && (input.jump || input.left || input.right || input.sprint)) {
      this.hidden = false;
      this.hiddenHaystack = null;
      if (this.farmer.gap < 5) {
        this.farmer.boostTimer = FARMER_SPOTTED_SECONDS;
        this.showBanner('SPOTTED!');
        events |= EVENT_SPOTTED;
      }
    }

    // --- Speed and stamina. ---
    const wantSprint = input.sprint && this.stamina > 1 && !this.hidden;
    let speed = this.stamina <= 0 ? TIRED_SPEED : RUN_SPEED;
    if (wantSprint) speed = SPRINT_SPEED;
    if (this.hidden) speed = 0;
    if (wantSprint) this.stamina = Math.max(0, this.stamina - STAMINA_DRAIN_PER_SEC * dt);
    else if (!this.hidden) this.stamina = Math.min(STAMINA_MAX, this.stamina + STAMINA_REGEN_PER_SEC * dt);

    // --- Horizontal shuffle (dodge falling knives, chase corn). ---
    if (!this.hidden) {
      if (input.left) turkey.x -= WALK_SPEED * PX_PER_M * dt;
      if (input.right) turkey.x += WALK_SPEED * PX_PER_M * dt;
      turkey.x = Math.max(TURKEY_MIN_X, Math.min(TURKEY_MAX_X, turkey.x));
    }

    // --- Jump. ---
    if (!this.hidden && input.jump && turkey.onGround) {
      turkey.vy = JUMP_VELOCITY;
      turkey.onGround = false;
    }
    if (!turkey.onGround) {
      turkey.vy -= GRAVITY * dt;
      turkey.y += turkey.vy * dt;
      if (turkey.y <= 0) { turkey.y = 0; turkey.vy = 0; turkey.onGround = true; }
    }

    // --- Distance, zones, spawning. ---
    this.distance += (speed * dt);
    const zoneIndex = ZONES.findIndex((zone) => this.distance < zone.to);
    const newZoneIndex = zoneIndex === -1 ? ZONES.length - 1 : zoneIndex;
    if (newZoneIndex !== this.zoneIndex) {
      this.zoneIndex = newZoneIndex;
      this.zoneBonus += ZONE_BONUS;
      this.showBanner(`${ZONES[newZoneIndex].name} — it gets harder!`);
      events |= EVENT_ZONE;
    }
    if (this.distance >= FINISH_DISTANCE) {
      this.over = { won: true };
      this.screen = SCREEN_OVER;
      this.best = Math.max(this.best, Math.floor(this.distance));
      return events | EVENT_OVER | EVENT_ESCAPED;
    }
    if (this.distance >= this.nextSpawnAt) {
      this.spawnPattern();
      this.nextSpawnAt = this.distance + range(this.random, SPAWN_MIN_GAP_M, SPAWN_MAX_GAP_M);
    }

    // --- Entities scroll left with the world; knives fly and fall. ---
    const scrollPx = speed * PX_PER_M * dt;
    for (const entity of this.entities) {
      entity.x -= scrollPx;
      entity.age += dt;
      if (entity.kind === KIND_KNIFE_FLY) entity.x -= (entity.extraSpeed * PX_PER_M * dt);
      if (entity.kind === KIND_KNIFE_FALL && !entity.landed) {
        entity.vy += 900 * dt;
        entity.y -= entity.vy * dt;
        if (entity.y <= 0) { entity.y = 0; entity.landed = true; }
      }
      if (entity.kind === KIND_CORN) entity.bob = Math.sin(this.time * 4 + entity.x * 0.05) * 4;
    }
    this.entities = this.entities.filter((entity) => entity.x > -180 && entity.age < 30);

    // --- Collisions (skipped while hidden: the haystack covers Pip). ---
    if (!this.hidden) {
      const box = { left: turkey.x - 20, right: turkey.x + 20, bottom: turkey.y, top: turkey.y + 70 };
      for (const entity of this.entities) {
        const left = entity.x - entity.width / 2;
        const right = entity.x + entity.width / 2;
        const overlapsX = right > box.left && left < box.right;
        if (!overlapsX) continue;
        if (entity.kind === KIND_CORN) {
          const cornY = entity.y + entity.bob;
          if (cornY + 40 > box.bottom && cornY < box.top) {
            entity.age = 99;
            this.cornCount += 1;
            this.stamina = Math.min(STAMINA_MAX, this.stamina + STAMINA_CORN);
            events |= EVENT_CORN;
          }
          continue;
        }
        if (entity.kind === KIND_HAYSTACK) continue;
        if (entity.kind === KIND_FENCE || entity.kind === KIND_OVEN) {
          if (box.bottom < entity.height - 6) {
            events |= this.hit();
            break;
          }
          continue;
        }
        if (entity.kind === KIND_KNIFE_FLY) {
          const bandBottom = entity.y;
          const bandTop = entity.y + entity.height;
          if (box.top > bandBottom && box.bottom < bandTop) {
            events |= this.hit();
            break;
          }
          continue;
        }
        if (entity.kind === KIND_KNIFE_FALL) {
          const knifeTop = entity.y + entity.height;
          if (knifeTop > box.bottom && entity.y < box.top) {
            events |= this.hit();
            break;
          }
        }
      }
      this.entities = this.entities.filter((entity) => entity.age < 30);
    }

    // --- Farmer Holt: chase, approach a haystack, search it, lose the trail. ---
    const farmer = this.farmer;
    const zone = ZONES[this.zoneIndex];
    if (farmer.boostTimer > 0) farmer.boostTimer -= dt;
    if (this.hidden) {
      if (farmer.state === 'approach') {
        farmer.gap = Math.max(1.5, farmer.gap - 3 * dt);
        if (farmer.gap <= 1.6) {
          farmer.state = 'search';
          farmer.timer = FARMER_SEARCH_SECONDS;
          this.showBanner('Farmer Holt is SEARCHING the haystack...');
          events |= EVENT_SEARCH;
        }
      } else if (farmer.state === 'search') {
        farmer.timer -= dt;
        if (farmer.timer <= 0) {
          farmer.state = 'confused';
          farmer.gap = FARMER_CONFUSED_GAP;
          this.hidden = false;
          this.hiddenHaystack = null;
          this.stamina = Math.min(STAMINA_MAX, this.stamina + STAMINA_HIDE_BONUS);
          this.showBanner('He lost the trail! RUN!');
        }
      } else {
        farmer.state = 'chase';
      }
    } else {
      farmer.state = 'chase';
      let farmerSpeed = zone.farmerSpeed;
      if (farmer.boostTimer > 0) farmerSpeed += FARMER_SPOTTED_BOOST;
      if (farmer.gap > 16) farmerSpeed += 0.5; // he hurries when far behind
      if (farmer.gap < 4) farmerSpeed -= 0.3; // a narrow escape stays fair
      // The gap grows when Pip outruns the farmer, and shrinks when he
      // does not: it is the metres between them.
      farmer.gap += (speed - farmerSpeed) * dt;
      farmer.gap = Math.max(0, Math.min(20, farmer.gap));
      if (farmer.gap <= 0) {
        this.over = { won: false };
        this.screen = SCREEN_OVER;
        this.showBanner('CAUGHT!');
        return events | EVENT_OVER;
      }
    }

    if (this.invulnerable > 0) this.invulnerable -= dt;
    if (this.banner.timer > 0) this.banner.timer -= dt;
    if (this.shake > 0) this.shake -= dt;

    this.score = Math.floor(this.distance * 10) + this.cornCount * CORN_SCORE + this.zoneBonus;
    this.best = Math.max(this.best, Math.floor(this.distance));
    return events;
  }
}
