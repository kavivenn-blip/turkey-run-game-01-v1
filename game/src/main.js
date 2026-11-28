// The game loop: owns the canvas, the clock, input, sound, and the shot
// stager. The world owns the rules; render.js owns the pixels.
import { World, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, EVENT_CORN, EVENT_HIT, EVENT_SPOTTED, EVENT_ZONE, EVENT_OVER, EVENT_ESCAPED } from './world.js';
import { drawFrame } from './render.js';
import { createInput } from './input.js';
import { unlockAudio, playGobble, playPickup, playHit, playSpotted, playZone, playEscaped, playCaught } from './audio.js';
import { stageShot } from './shots.js';
import { VIEW } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shotName = params.get('shot');

const world = new World(seed);
const input = createInput();

function announce(text) {
  if (statusLine) statusLine.textContent = text;
}

function handleEvents(events) {
  if (events & EVENT_CORN) playPickup();
  if (events & EVENT_HIT) playHit();
  if (events & EVENT_SPOTTED) playSpotted();
  if (events & EVENT_ZONE) playZone();
  if (events & EVENT_OVER) {
    if (events & EVENT_ESCAPED) {
      playEscaped();
      announce(`Escaped! Pip reached the woods. Score ${world.score}.`);
    } else {
      playCaught();
      announce(`Caught! Score ${world.score}. Press Enter to run again.`);
    }
  }
}

function startRun() {
  unlockAudio();
  world.startRun();
  playGobble();
  world.showBanner('RUN, PIP, RUN!');
  announce('Pip is running. Space to jump, Shift to sprint, Down to hide in a haystack.');
}

// A staged screenshot: play the real game forward, draw one frame, stop.
// The frame is a render of the game's own code, and window.__shotReady
// tells a screenshot tool the frame is finished.
if (shotName) {
  const screen = stageShot(shotName, world);
  world.screen = screen;
  drawFrame(ctx, world);
  window.__shotReady = true;
  window.__shotInfo = JSON.stringify({
    shot: shotName,
    seed,
    screen: world.screen,
    distance: Math.floor(world.distance),
    score: world.score,
    lives: world.lives,
    stamina: Math.round(world.stamina),
    farmerGap: Number(world.farmer.gap.toFixed(1)),
    zone: world.zoneIndex,
    corn: world.cornCount,
    over: world.over,
  });
} else {
  // The live game: title first, then the loop.
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    // The clock runs on title and end screens so they can pulse; during
    // play the world advances it in step(), so it must not advance twice.
    if (world.screen !== SCREEN_PLAY) world.time += dt;
    if (input.startPressed) {
      input.startPressed = false;
      if (world.screen === SCREEN_TITLE || world.screen === SCREEN_OVER) {
        startRun();
      }
    }
    if (world.screen === SCREEN_PLAY) {
      const events = world.step(dt, input);
      handleEvents(events);
    }
    drawFrame(ctx, world);
    requestAnimationFrame(frame);
  }
  drawFrame(ctx, world);
  requestAnimationFrame(frame);
}
