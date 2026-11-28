// Drawing: every pixel of Pip's Pardon is drawn here from shapes and colour,
// no image files anywhere. One job: turn a World into a 1280 x 720 frame.
import { VIEW, PX_PER_M, FINISH_DISTANCE, STAMINA_MAX } from './config.js';
import {
  SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER,
  KIND_FENCE, KIND_OVEN, KIND_KNIFE_FLY, KIND_KNIFE_FALL,
  KIND_CORN, KIND_HAYSTACK,
} from './world.js';

const SKIES = [
  { top: '#ffb347', mid: '#ff9e5e', low: '#ffe3a3', sun: '#fff3c4' }, // farmyard: golden morning
  { top: '#c96f3f', mid: '#e08a4c', low: '#f7c873', sun: '#ffe9b0' }, // barn: late afternoon
  { top: '#7a4a2b', mid: '#a05a30', low: '#d98a4e', sun: '#ffd9a0' }, // kitchen: warm lamplight dusk
];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function outlinedText(ctx, str, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = 'rgba(40,16,4,0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// ---------------------------------------------------------------- background
function drawBackground(ctx, world) {
  const zoneIndex = world.zoneIndex;
  const sky = SKIES[zoneIndex];
  const scroll = world.distance * PX_PER_M;

  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.groundY);
  gradient.addColorStop(0, sky.top);
  gradient.addColorStop(0.55, sky.mid);
  gradient.addColorStop(1, sky.low);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.groundY);

  // Sun and clouds, drifting slowly with the run.
  ctx.fillStyle = sky.sun;
  ellipse(ctx, 1060 - (scroll * 0.05) % 200, 110, 46, 46);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 360 + 120 - scroll * 0.12) % 1500 + 1500) % 1500 - 110;
    const cy = 70 + i * 42;
    ellipse(ctx, cx, cy, 62, 20);
    ellipse(ctx, cx + 44, cy + 6, 46, 16);
  }
  // Birds crossing the sky, so the top of the frame is never empty.
  ctx.strokeStyle = 'rgba(60,30,10,0.7)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i += 1) {
    const bx = ((i * 430 + 260 - scroll * 0.2) % 1400 + 1400) % 1400 - 60;
    const by = 150 + i * 55 + Math.sin(world.time * 2 + i) * 6;
    const flap = Math.sin(world.time * 6 + i * 2) * 4;
    ctx.beginPath();
    ctx.moveTo(bx - 12, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 6, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 6, bx + 12, by + flap);
    ctx.stroke();
  }

  // Rolling hills, two parallax layers.
  for (const [factor, color, base] of [[0.25, '#b98a3e', 470], [0.45, '#8f6b2d', 520]]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, VIEW.groundY);
    for (let x = 0; x <= VIEW.width; x += 40) {
      const wx = x + scroll * factor;
      ctx.lineTo(x, base + Math.sin(wx * 0.006) * 26 + Math.sin(wx * 0.017) * 10);
    }
    ctx.lineTo(VIEW.width, VIEW.groundY);
    ctx.closePath();
    ctx.fill();
  }

  // Distant barn and trees on the farmyard; a big barn in the barn zone.
  ctx.fillStyle = '#6e3b1f';
  if (zoneIndex === 0) {
    ctx.fillRect(880 - (scroll * 0.45) % 1600, 420, 150, 100);
    ctx.beginPath();
    ctx.moveTo(860 - (scroll * 0.45) % 1600, 420);
    ctx.lineTo(955 - (scroll * 0.45) % 1600, 360);
    ctx.lineTo(1050 - (scroll * 0.45) % 1600, 420);
    ctx.closePath();
    ctx.fill();
  }
  if (zoneIndex === 1) {
    ctx.fillStyle = '#5a2f18';
    ctx.fillRect(120, 380, 220, 140);
    ctx.beginPath();
    ctx.moveTo(100, 380);
    ctx.lineTo(230, 300);
    ctx.lineTo(360, 380);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3f2110';
    ctx.fillRect(210, 440, 44, 80);
  }
  // Trees.
  ctx.fillStyle = '#4a6b25';
  for (let i = 0; i < 6; i += 1) {
    const tx = ((i * 260 + 80 - scroll * 0.6) % 1560 + 1560) % 1560 - 140;
    ellipse(ctx, tx, 470, 46, 60);
    ctx.fillStyle = '#5d3a1a';
    ctx.fillRect(tx - 6, 500, 12, 40);
    ctx.fillStyle = '#4a6b25';
  }

  // The kitchen is indoors: a wall, a window, hanging pans, shelves, a counter.
  if (zoneIndex === 2) {
    ctx.fillStyle = '#e8c9a0';
    ctx.fillRect(0, 0, VIEW.width, VIEW.groundY);
    // Wall tiles, subtle.
    ctx.strokeStyle = 'rgba(120,70,30,0.18)';
    ctx.lineWidth = 2;
    for (let x = 0; x < VIEW.width; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 470);
      ctx.stroke();
    }
    for (let y = 0; y < 470; y += 90) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VIEW.width, y);
      ctx.stroke();
    }
    // A window onto the dusk yard, and a second small one.
    ctx.fillStyle = '#2c3e55';
    roundRect(ctx, 120, 90, 190, 150, 10);
    ctx.fill();
    ctx.fillStyle = '#f7d774';
    ellipse(ctx, 215, 165, 26, 26);
    ctx.fillStyle = '#2c3e55';
    roundRect(ctx, 980, 100, 140, 110, 10);
    ctx.fill();
    ctx.fillStyle = '#c96f3f';
    ellipse(ctx, 1050, 155, 18, 18);
    // Hanging frying pans: dark discs with long handles and a highlight.
    for (let i = 0; i < 4; i += 1) {
      const px = 480 + i * 130;
      ctx.fillStyle = '#2e2e34';
      ellipse(ctx, px, 120, 32, 32);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ellipse(ctx, px - 10, 110, 10, 8);
      ctx.fillStyle = '#2e2e34';
      ctx.fillRect(px - 3, 148, 6, 34);
    }
    // A shelf with jam jars.
    ctx.fillStyle = '#7a4a21';
    ctx.fillRect(420, 250, 460, 12);
    const jarColors = ['#c22e2e', '#e8a91c', '#7d5ba6', '#2e7d32'];
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = jarColors[i];
      roundRect(ctx, 450 + i * 100, 212, 40, 38, 6);
      ctx.fill();
      ctx.fillStyle = '#e8c9a0';
      ctx.fillRect(458 + i * 100, 212, 24, 8);
    }
    // A wooden counter along the wall.
    ctx.fillStyle = '#7a4a21';
    ctx.fillRect(0, 470, VIEW.width, 50);
    ctx.fillStyle = '#9a6232';
    ctx.fillRect(0, 470, VIEW.width, 10);
    ctx.fillStyle = '#c98d4e';
    ctx.fillRect(0, 520, VIEW.width, 6);
  }

  // Ground.
  if (zoneIndex === 2) {
    ctx.fillStyle = '#c9a06a';
    ctx.fillRect(0, VIEW.groundY, VIEW.width, VIEW.height - VIEW.groundY);
    ctx.fillStyle = '#a87c48';
    for (let x = 0; x < VIEW.width; x += 80) {
      ctx.fillRect(x, VIEW.groundY, 3, VIEW.height - VIEW.groundY);
    }
    ctx.fillStyle = '#e8c9a0';
    for (let x = 0; x < VIEW.width; x += 80) {
      ctx.fillRect(x, 660, 80, 3);
    }
  } else {
    ctx.fillStyle = zoneIndex === 0 ? '#7da23f' : '#a0803c';
    ctx.fillRect(0, VIEW.groundY, VIEW.width, VIEW.height - VIEW.groundY);
    ctx.fillStyle = '#c98f4e';
    ctx.fillRect(0, VIEW.groundY, VIEW.width, 26);
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    for (let i = 0; i < 24; i += 1) {
      const gx = ((i * 173 - scroll) % 1400 + 1400) % 1400 - 60;
      ellipse(ctx, gx, VIEW.groundY + 66 + (i % 3) * 18, 26, 7);
    }
  }
}

// The woods at dusk, behind the ESCAPED panel: Pip made it out.
function drawWoodsBackground(ctx, world) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, '#2c5233');
  gradient.addColorStop(0.6, '#3a6b44');
  gradient.addColorStop(1, '#22402a');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#f7e9b0';
  ellipse(ctx, 1080, 110, 40, 40);
  ctx.fillStyle = 'rgba(247,233,176,0.25)';
  ellipse(ctx, 1080, 110, 64, 64);
  // Pine silhouettes, two depths.
  for (const [color, base, size] of [['#14301c', 640, 1], ['#1d4526', 660, 1.35]]) {
    ctx.fillStyle = color;
    for (let i = 0; i < 9; i += 1) {
      const tx = ((i * 173 + 40) % 1400) - 60;
      const h = 210 * size;
      const w = 90 * size;
      ctx.beginPath();
      ctx.moveTo(tx - w, base);
      ctx.lineTo(tx, base - h);
      ctx.lineTo(tx + w, base);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(tx - 8, base - 14, 16, 20);
    }
  }
  // Fireflies.
  for (let i = 0; i < 22; i += 1) {
    const fx = ((i * 197 + 90) % 1280);
    const fy = 420 + ((i * 89) % 220) + Math.sin(world.time * 2 + i) * 8;
    ctx.fillStyle = `rgba(255,220,90,${0.5 + 0.4 * Math.sin(world.time * 3 + i * 2)})`;
    ellipse(ctx, fx, fy, 4, 4);
  }
  // Moonlight pooling behind the panel, so the end screen never reads as a dark blob.
  ctx.fillStyle = 'rgba(247,233,176,0.16)';
  ellipse(ctx, 640, 340, 420, 260);
  ctx.fillStyle = '#2c5233';
  ctx.fillRect(0, VIEW.groundY, VIEW.width, VIEW.height - VIEW.groundY);
}
function drawTurkey(ctx, x, groundY, y, time, running, hidden) {
  // y: height above ground in pixels. The turkey faces right.
  const feetY = groundY - y;
  const bob = running && y === 0 ? Math.sin(time * 14) * 3 : 0;
  const bodyY = feetY - 34 + bob;
  ctx.save();
  if (hidden) ctx.globalAlpha = 0.92;

  // Tail fan.
  ctx.fillStyle = '#6b4423';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.translate(x - 30, bodyY - 6);
    ctx.rotate(-0.5 + i * 0.32);
    ctx.beginPath();
    ctx.ellipse(-26, 0, 30, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#c97b2d';
  for (let i = -1; i <= 1; i += 1) {
    ctx.save();
    ctx.translate(x - 30, bodyY - 8);
    ctx.rotate(-0.5 + i * 0.4);
    ctx.beginPath();
    ctx.ellipse(-24, 0, 24, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Legs.
  ctx.strokeStyle = '#e08a2e';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const legSwing = running && y === 0 ? Math.sin(time * 14) * 10 : 0;
  ctx.beginPath();
  ctx.moveTo(x - 8, bodyY + 22);
  ctx.lineTo(x - 10 + legSwing, feetY);
  ctx.moveTo(x + 8, bodyY + 22);
  ctx.lineTo(x + 10 - legSwing, feetY);
  ctx.stroke();

  // Body and wing.
  ctx.fillStyle = '#8a5a2b';
  ellipse(ctx, x, bodyY, 36, 28);
  ctx.fillStyle = '#b98a4e';
  ellipse(ctx, x + 4, bodyY + 8, 24, 16);
  ctx.fillStyle = '#6b4423';
  ctx.beginPath();
  ctx.ellipse(x - 4, bodyY + 2, 20, 13, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // Head, beak, wattle, eye, red bandana.
  ctx.fillStyle = '#a06a35';
  ellipse(ctx, x + 30, bodyY - 26, 15, 14);
  ctx.fillStyle = '#e8912d';
  ctx.beginPath();
  ctx.moveTo(x + 42, bodyY - 30);
  ctx.lineTo(x + 58, bodyY - 24);
  ctx.lineTo(x + 42, bodyY - 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d23b2e';
  ellipse(ctx, x + 38, bodyY - 14, 5, 8);
  ctx.fillStyle = '#ffffff';
  ellipse(ctx, x + 34, bodyY - 30, 5, 5);
  ctx.fillStyle = '#1d1d1d';
  ellipse(ctx, x + 35, bodyY - 30, 2.5, 2.5);
  ctx.fillStyle = '#c22e2e';
  ctx.beginPath();
  ctx.moveTo(x + 18, bodyY - 38);
  ctx.lineTo(x + 44, bodyY - 38);
  ctx.lineTo(x + 31, bodyY - 30);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawTurkeyPortrait(ctx, cx, cy, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#f7c873';
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  drawTurkey(ctx, cx - 6, cy + r * 0.62, 0, 0, false, false);
  ctx.restore();
  ctx.strokeStyle = '#5a2f18';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
}

function drawFarmer(ctx, x, groundY, time, state) {
  const bob = Math.sin(time * 10) * 2;
  const feetY = groundY;
  ctx.save();
  // Legs and boots.
  ctx.strokeStyle = '#2e4a7a';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  const swing = Math.sin(time * 10) * 12;
  ctx.beginPath();
  ctx.moveTo(x - 8, feetY - 52);
  ctx.lineTo(x - 12 + swing, feetY);
  ctx.moveTo(x + 8, feetY - 52);
  ctx.lineTo(x + 12 - swing, feetY);
  ctx.stroke();
  ctx.fillStyle = '#4a2f16';
  ellipse(ctx, x - 12 + swing, feetY - 4, 12, 6);
  ellipse(ctx, x + 12 - swing, feetY - 4, 12, 6);
  // Body: red plaid shirt, blue overalls.
  ctx.fillStyle = '#b03a2a';
  roundRect(ctx, x - 22, feetY - 108 + bob, 46, 60, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 22, feetY - 88 + bob);
  ctx.lineTo(x + 24, feetY - 88 + bob);
  ctx.moveTo(x - 22, feetY - 70 + bob);
  ctx.lineTo(x + 24, feetY - 70 + bob);
  ctx.stroke();
  ctx.fillStyle = '#2e4a7a';
  ctx.fillRect(x - 20, feetY - 62, 40, 14);
  // Arm with a carving knife.
  ctx.strokeStyle = '#b03a2a';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(x + 16, feetY - 96 + bob);
  ctx.lineTo(x + 44, feetY - 76 + bob);
  ctx.stroke();
  ctx.fillStyle = '#c0c8d0';
  ctx.beginPath();
  ctx.moveTo(x + 44, feetY - 78 + bob);
  ctx.lineTo(x + 74, feetY - 62 + bob);
  ctx.lineTo(x + 70, feetY - 54 + bob);
  ctx.lineTo(x + 42, feetY - 68 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a2f16';
  ctx.fillRect(x + 40, feetY - 80 + bob, 12, 8);
  // Head, straw hat, moustache.
  ctx.fillStyle = '#e8b88a';
  ellipse(ctx, x + 2, feetY - 122 + bob, 16, 15);
  ctx.fillStyle = '#e8c832';
  ctx.beginPath();
  ctx.ellipse(x + 2, feetY - 132 + bob, 30, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + 2, feetY - 138 + bob, 17, 10, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a4a2b';
  ellipse(ctx, x + 4, feetY - 112 + bob, 9, 4);
  ctx.fillStyle = '#1d1d1d';
  ellipse(ctx, x + 8, feetY - 126 + bob, 2.5, 2.5);
  // Searching: a magnifier and a thought bubble.
  if (state === 'search' || state === 'approach') {
    ctx.strokeStyle = '#5a2f18';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x + 52, feetY - 150 + bob, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 62, feetY - 136 + bob);
    ctx.lineTo(x + 74, feetY - 124 + bob);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, x + 30, feetY - 196 + bob, 118, 30, 8);
    ctx.fill();
    text(ctx, 'SEARCHING...', x + 89, feetY - 175 + bob, 15, '#5a2f18', 'center');
  }
  if (state === 'confused') {
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, x + 30, feetY - 196 + bob, 92, 30, 8);
    ctx.fill();
    text(ctx, 'WHERE?!', x + 76, feetY - 175 + bob, 16, '#5a2f18', 'center');
  }
  ctx.restore();
}

function drawFarmerPortrait(ctx, cx, cy, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#f7c873';
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  // The farmer is ~200 px tall; shrink him to fit the portrait circle.
  ctx.translate(cx, cy + r * 0.98);
  ctx.scale(0.62, 0.62);
  drawFarmer(ctx, 0, 0, 0, 'chase');
  ctx.restore();
  ctx.strokeStyle = '#5a2f18';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
}

// ---------------------------------------------------------------- entities
function drawEntity(ctx, entity, world) {
  const x = entity.x;
  const groundY = VIEW.groundY;
  if (entity.kind === KIND_FENCE) {
    ctx.fillStyle = '#7a4a21';
    ctx.fillRect(x - 15, groundY - 44, 7, 44);
    ctx.fillRect(x + 8, groundY - 44, 7, 44);
    ctx.fillStyle = '#9a6232';
    ctx.fillRect(x - 17, groundY - 40, 34, 8);
    ctx.fillRect(x - 17, groundY - 22, 34, 8);
    return;
  }
  if (entity.kind === KIND_OVEN) {
    // A farm oven, door glowing, chimney puffing.
    ctx.fillStyle = '#3c3c44';
    roundRect(ctx, x - 24, groundY - 56, 48, 56, 8);
    ctx.fill();
    ctx.fillStyle = '#ff7a1a';
    roundRect(ctx, x - 18, groundY - 44, 36, 26, 5);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    roundRect(ctx, x - 13, groundY - 40, 26, 16, 4);
    ctx.fill();
    ctx.fillStyle = '#22222a';
    ctx.fillRect(x - 24, groundY - 50, 48, 5);
    ctx.fillStyle = '#55555e';
    ctx.fillRect(x - 8, groundY - 78, 12, 24);
    ctx.fillStyle = 'rgba(255,150,60,0.5)';
    ellipse(ctx, x - 2, groundY - 84, 8 + Math.sin(world.time * 6) * 2, 12);
    ctx.fillStyle = '#ffffff';
    text(ctx, 'OVEN', x, groundY - 60, 10, '#ffffff', 'center');
    return;
  }
  if (entity.kind === KIND_KNIFE_FLY) {
    ctx.save();
    ctx.translate(x, groundY - entity.y);
    ctx.rotate(Math.sin(world.time * 9 + x) * 0.18);
    ctx.fillStyle = '#dfe6ee';
    ctx.beginPath();
    ctx.moveTo(-37, -4);
    ctx.lineTo(20, -8);
    ctx.lineTo(37, 0);
    ctx.lineTo(20, 8);
    ctx.lineTo(-37, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4a2f16';
    ctx.fillRect(-37, -5, 14, 10);
    ctx.restore();
    return;
  }
  if (entity.kind === KIND_KNIFE_FALL) {
    ctx.save();
    ctx.translate(x, groundY - entity.y - 32);
    ctx.rotate(0.5);
    ctx.fillStyle = '#dfe6ee';
    ctx.beginPath();
    ctx.moveTo(-6, -32);
    ctx.lineTo(6, -32);
    ctx.lineTo(10, 18);
    ctx.lineTo(0, 32);
    ctx.lineTo(-10, 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4a2f16';
    ctx.fillRect(-7, -44, 14, 14);
    ctx.restore();
    if (!entity.landed) {
      ctx.fillStyle = 'rgba(255,220,80,0.9)';
      ellipse(ctx, x, groundY - 4, 12, 4);
    }
    return;
  }
  if (entity.kind === KIND_CORN) {
    const y = groundY - entity.y - 20 + entity.bob;
    ctx.fillStyle = '#2e7d32';
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 14);
    ctx.lineTo(x - 20, y - 18);
    ctx.lineTo(x - 8, y + 10);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 14);
    ctx.lineTo(x + 20, y - 18);
    ctx.lineTo(x + 8, y + 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ellipse(ctx, x, y, 13, 18);
    ctx.fillStyle = '#e8a91c';
    for (let i = -1; i <= 1; i += 1) ctx.fillRect(x + i * 7 - 1, y - 14, 2, 28);
    return;
  }
  if (entity.kind === KIND_HAYSTACK) {
    ctx.fillStyle = '#c99a2e';
    ctx.beginPath();
    ctx.moveTo(x - 60, groundY);
    ctx.quadraticCurveTo(x - 58, groundY - 84, x, groundY - 88);
    ctx.quadraticCurveTo(x + 58, groundY - 84, x + 60, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#a87c1e';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + i * 20, groundY - 80 + Math.abs(i) * 14);
      ctx.lineTo(x + i * 24, groundY - 20);
      ctx.stroke();
    }
  }
}

// ---------------------------------------------------------------- HUD
function drawHud(ctx, world) {
  ctx.fillStyle = 'rgba(30,14,4,0.72)';
  roundRect(ctx, 16, 12, 1248, 64, 12);
  ctx.fill();

  text(ctx, `SCORE ${world.score}`, 36, 56, 30, '#ffd23e');
  const dist = Math.min(FINISH_DISTANCE, Math.floor(world.distance));
  text(ctx, `DISTANCE ${dist} / ${FINISH_DISTANCE} m`, 250, 52, 22, '#ffffff');
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 250, 60, 180, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#7dc242';
  roundRect(ctx, 250, 60, 180 * (dist / FINISH_DISTANCE), 8, 4);
  ctx.fill();

  // Lives as hearts.
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < world.lives ? '#e8392e' : 'rgba(255,255,255,0.25)';
    const hx = 560 + i * 34;
    ctx.beginPath();
    ctx.moveTo(hx, 52);
    ctx.bezierCurveTo(hx - 12, 38, hx - 22, 48, hx, 62);
    ctx.bezierCurveTo(hx + 22, 48, hx + 12, 38, hx, 52);
    ctx.fill();
  }
  // Stamina bar.
  text(ctx, 'STAMINA', 680, 42, 15, '#ffffff');
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 680, 48, 120, 14, 7);
  ctx.fill();
  const staminaFrac = world.stamina / STAMINA_MAX;
  ctx.fillStyle = staminaFrac < 0.25 ? '#e8392e' : staminaFrac < 0.55 ? '#ffb347' : '#7dc242';
  roundRect(ctx, 680, 48, 120 * staminaFrac, 14, 7);
  ctx.fill();
  // Farmer gap and corn.
  const gap = world.farmer.gap;
  text(ctx, `FARMER ${gap.toFixed(0)}m BEHIND`, 830, 56, 20, gap < 5 ? '#ff6b5e' : '#ffffff');
  text(ctx, `🌽 ${world.cornCount}`, 1080, 56, 20, '#ffd23e');
}

function drawBanner(ctx, world) {
  if (world.banner.timer <= 0) return;
  outlinedText(ctx, world.banner.text, VIEW.width / 2, 150, 44, '#ffffff');
}

function drawDecisionHint(ctx, world) {
  if (world.hidden || world.screen !== SCREEN_PLAY) return;
  if (world.stamina > 40) return;
  let ovenAhead = false;
  let haystackNear = false;
  for (const entity of world.entities) {
    if (entity.kind === KIND_OVEN && entity.x > world.turkey.x && entity.x - world.turkey.x < 340) ovenAhead = true;
    if (entity.kind === KIND_HAYSTACK && Math.abs(entity.x - world.turkey.x) < 130) haystackNear = true;
  }
  if (!ovenAhead || !haystackNear) return;
  ctx.fillStyle = 'rgba(30,14,4,0.78)';
  roundRect(ctx, 250, 640, 780, 52, 12);
  ctx.fill();
  text(ctx, 'LOW STAMINA!  SPRINT past the oven — or HIDE in the haystack (DOWN)', 640, 674, 17, '#ffd23e', 'center');
}

// ---------------------------------------------------------------- screens
function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(30,14,4,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  outlinedText(ctx, "PIP'S PARDON", VIEW.width / 2, 150, 92, '#ffd23e');
  outlinedText(ctx, '600m to the Woods  •  3 Zones  •  Farmer Chase  •  Hide in Haystacks', VIEW.width / 2, 196, 26, '#ffffff');
  drawTurkeyPortrait(ctx, 470, 300, 62);
  drawFarmerPortrait(ctx, 810, 300, 62);
  text(ctx, 'PIP the turkey', 470, 392, 22, '#ffffff', 'center');
  text(ctx, 'FARMER HOLT', 810, 392, 22, '#ffffff', 'center');
  text(ctx, 'Thanksgiving dinner is at 6. Pip intends to be in the woods by 5.', 640, 440, 22, '#ffe3a3', 'center');
  text(ctx, '← → move    SPACE jump    SHIFT sprint    DOWN hide in haystack    Mouse: click to jump', 640, 500, 20, '#ffffff', 'center');
  text(ctx, 'Dodge the oven. Dodge the carving knives. Do not let Farmer Holt catch you.', 640, 536, 20, '#ffffff', 'center');
  const pulse = 0.7 + Math.sin(world.time * 4) * 0.3;
  ctx.globalAlpha = pulse;
  outlinedText(ctx, 'PRESS ENTER OR CLICK TO RUN', 640, 620, 30, '#ffd23e');
  ctx.globalAlpha = 1;
  if (world.best > 0) text(ctx, `Best distance so far: ${world.best} m`, 640, 664, 18, '#ffb347', 'center');
}

function drawOver(ctx, world) {
  const won = world.over && world.over.won;
  ctx.fillStyle = won ? 'rgba(20,60,20,0.55)' : 'rgba(60,10,5,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(30,14,4,0.85)';
  roundRect(ctx, 340, 150, 600, 380, 18);
  ctx.fill();
  if (won) {
    outlinedText(ctx, 'ESCAPED!', 640, 250, 64, '#7dc242');
    text(ctx, 'Pip reached the woods. Dinner is cancelled.', 640, 300, 22, '#ffffff', 'center');
  } else {
    outlinedText(ctx, 'CAUGHT!', 640, 250, 64, '#ff6b5e');
    text(ctx, 'Farmer Holt got Pip... this time.', 640, 300, 22, '#ffffff', 'center');
  }
  text(ctx, `SCORE  ${world.score}`, 640, 360, 28, '#ffd23e', 'center');
  text(ctx, `Distance  ${Math.floor(world.distance)} / ${FINISH_DISTANCE} m    Corn  ${world.cornCount}    Best  ${world.best} m`, 640, 402, 20, '#ffffff', 'center');
  const pulse = 0.7 + Math.sin(world.time * 4) * 0.3;
  ctx.globalAlpha = pulse;
  outlinedText(ctx, 'PRESS ENTER TO RUN AGAIN', 640, 480, 26, '#ffd23e');
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- frame
export function drawFrame(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    const amount = world.shake * 14;
    ctx.translate((Math.random() - 0.5) * amount, (Math.random() - 0.5) * amount);
  }
  // An escaped turkey ends in the woods, not in the kitchen it fled.
  if (world.screen === SCREEN_OVER && world.over && world.over.won) {
    drawWoodsBackground(ctx, world);
    drawOver(ctx, world);
    ctx.restore();
    return;
  }
  drawBackground(ctx, world);

  // Haystacks sit behind the turkey so hiding really hides him.
  for (const entity of world.entities) {
    if (entity.kind === KIND_HAYSTACK) drawEntity(ctx, entity, world);
  }
  const turkey = world.turkey;
  if (world.screen !== SCREEN_TITLE) {
    const blink = world.invulnerable > 0 && Math.floor(world.time * 12) % 2 === 0;
    if (!blink) {
      drawTurkey(ctx, turkey.x, VIEW.groundY, turkey.y, world.time, world.screen === SCREEN_PLAY, world.hidden);
    }
  }
  for (const entity of world.entities) {
    if (entity.kind !== KIND_HAYSTACK) drawEntity(ctx, entity, world);
  }

  // Farmer Holt, when he is on screen.
  const farmerX = turkey.x - world.farmer.gap * PX_PER_M;
  if (world.screen === SCREEN_PLAY && farmerX > -90) {
    drawFarmer(ctx, farmerX, VIEW.groundY, world.time, world.farmer.state);
  }

  if (world.screen === SCREEN_PLAY) {
    drawHud(ctx, world);
    drawBanner(ctx, world);
    drawDecisionHint(ctx, world);
  }
  if (world.screen === SCREEN_TITLE) drawTitle(ctx, world);
  if (world.screen === SCREEN_OVER) drawOver(ctx, world);
  ctx.restore();
}
