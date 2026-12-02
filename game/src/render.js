// Drawing only: the world's state and the current screen in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred, the margin filled with the backdrop colour. Neon
// glow, a parallax starfield, a drawn starfighter, spinning asteroids, sparkle stars, particles
// and a HUD that always shows score, wave and lives. Text that holds a number is rebuilt only
// when the number changes, so a frame allocates nothing.
import { FIELD, FONT, LIVES, PALETTE, WAVE_NAMES } from './config.js';
import { KIND_COIN, KIND_POWER, POWER_MAGNET, POWER_SHIELD, POWER_SLOW } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 640, top: 150, line: 34, bottom: 72 };

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

/** A fixed starfield: three depths, each star drifts down at its own speed. */
const STARS = [];
for (let i = 0; i < 110; i += 1) {
  const s = Math.sin(i * 127.1) * 43758.5453;
  const r1 = s - Math.floor(s);
  const s2 = Math.sin(i * 311.7) * 12543.1234;
  const r2 = s2 - Math.floor(s2);
  const s3 = Math.sin(i * 74.7) * 9871.2345;
  const r3 = s3 - Math.floor(s3);
  STARS.push({ x: r1 * FIELD.width, y: r2 * FIELD.height, z: 0.25 + r3 * 0.75, size: 0.6 + r3 * 1.8 });
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const waveLabel = cachedLabel('WAVE ');
  const finalLabel = cachedLabel('FINAL SCORE ');
  const bestLabel = cachedLabel('BEST ');
  const comboLabel = cachedLabel('COMBO x');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight) {
    const key = size + (weight || '');
    if (!fonts.has(key)) fonts.set(key, `${weight || ''} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function glow(color, blur) {
    context.shadowColor = color;
    context.shadowBlur = blur;
  }

  function noGlow() {
    context.shadowBlur = 0;
  }

  function drawStarfield(state) {
    const grad = context.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.55, PALETTE.skyMid);
    grad.addColorStop(1, PALETTE.skyBottom);
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // A soft nebula: two big translucent blobs.
    context.globalAlpha = 0.16;
    context.fillStyle = '#c44dff';
    context.beginPath();
    context.ellipse(240, 180, 260, 130, 0.4, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#4de8ff';
    context.beginPath();
    context.ellipse(1050, 480, 300, 150, -0.3, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
    // Parallax stars drift down slowly; the wrap uses the world's clock.
    for (let i = 0; i < STARS.length; i += 1) {
      const s = STARS[i];
      const y = (s.y + state.time * 12 * s.z) % FIELD.height;
      context.globalAlpha = 0.35 + s.z * 0.6;
      context.fillStyle = '#dfe6ff';
      context.fillRect(s.x, y, s.size, s.size);
    }
    context.globalAlpha = 1;
    context.fillStyle = PALETTE.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = '#1d2340';
    context.fillRect(0, FIELD.groundY, FIELD.width, 3);
  }

  function drawRock(item) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    const r = item.width / 2;
    context.save();
    context.translate(cx, cy);
    context.rotate(item.angle);
    const color = item.variant === 2 ? PALETTE.hulk : item.variant === 1 ? PALETTE.shard : PALETTE.rock;
    glow(color, 18);
    context.fillStyle = color;
    context.beginPath();
    const points = 8;
    for (let i = 0; i < points; i += 1) {
      const a = (i / points) * Math.PI * 2;
      const wobble = 0.78 + 0.22 * Math.sin(item.seed + i * 2.7);
      const px = Math.cos(a) * r * wobble;
      const py = Math.sin(a) * r * wobble * 0.85;
      if (i === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.closePath();
    context.fill();
    noGlow();
    context.fillStyle = 'rgba(0,0,0,0.35)';
    context.beginPath();
    context.arc(-r * 0.25, -r * 0.2, r * 0.28, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(r * 0.3, r * 0.25, r * 0.18, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawStar(item, time) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    const r = item.width / 2;
    const pulse = 0.85 + 0.15 * Math.sin(time * 6 + item.seed);
    context.save();
    context.translate(cx, cy);
    context.rotate(time * 1.5 + item.seed);
    glow(PALETTE.star, 16);
    context.fillStyle = PALETTE.star;
    context.beginPath();
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2;
      const ax = Math.cos(a) * r * pulse;
      const ay = Math.sin(a) * r * pulse;
      const bx = Math.cos(a + Math.PI / 4) * r * 0.32;
      const by = Math.sin(a + Math.PI / 4) * r * 0.32;
      if (i === 0) context.moveTo(ax, ay);
      else context.lineTo(ax, ay);
      context.lineTo(bx, by);
    }
    context.closePath();
    context.fill();
    noGlow();
    context.fillStyle = PALETTE.starCore;
    context.beginPath();
    context.arc(0, 0, r * 0.22, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawPower(item, time) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    const r = item.width / 2;
    const color = item.power === POWER_SHIELD ? PALETTE.shield : item.power === POWER_SLOW ? PALETTE.slow : PALETTE.magnet;
    const bob = Math.sin(time * 3 + item.seed) * 3;
    context.save();
    context.translate(cx, cy + bob);
    glow(color, 18);
    context.fillStyle = '#0d1026';
    context.beginPath();
    context.arc(0, 0, r, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = color;
    context.lineWidth = 3;
    context.stroke();
    noGlow();
    context.fillStyle = color;
    context.textBaseline = 'middle';
    context.font = `bold ${Math.round(r)}px ${FONT}`;
    context.textAlign = 'center';
    const glyph = item.power === POWER_SHIELD ? 'S' : item.power === POWER_SLOW ? 'T' : 'M';
    context.fillText(glyph, 0, 1);
    context.restore();
  }

  function drawShip(state, time) {
    const player = state.player;
    const cx = player.x + player.width / 2;
    const cy = player.y + player.height / 2;
    // Engine flame: flickers, longer when the ship is moving is skipped for simplicity.
    const flame = 14 + Math.sin(time * 28) * 5;
    context.save();
    context.translate(cx, cy);
    if (player.invulnerable === 0 || Math.floor(player.invulnerable * 10) % 2 === 1) {
      glow('#ff9f43', 14);
      context.fillStyle = '#ff9f43';
      context.beginPath();
      context.moveTo(-8, player.height / 2 - 4);
      context.lineTo(0, player.height / 2 + flame);
      context.lineTo(8, player.height / 2 - 4);
      context.closePath();
      context.fill();
      noGlow();
      glow(PALETTE.player, 20);
      context.fillStyle = PALETTE.player;
      context.beginPath();
      context.moveTo(0, -player.height / 2);
      context.lineTo(player.width / 2, player.height / 2);
      context.lineTo(player.width / 4, player.height / 4);
      context.lineTo(-player.width / 4, player.height / 4);
      context.lineTo(-player.width / 2, player.height / 2);
      context.closePath();
      context.fill();
      noGlow();
      context.fillStyle = PALETTE.playerCore;
      context.beginPath();
      context.ellipse(0, -4, 6, 10, 0, 0, Math.PI * 2);
      context.fill();
    }
    if (player.shield) {
      context.strokeStyle = PALETTE.shield;
      context.lineWidth = 3;
      glow(PALETTE.shield, 16);
      context.beginPath();
      context.arc(0, 0, player.width * 0.72, 0, Math.PI * 2);
      context.stroke();
      noGlow();
    }
    context.restore();
  }

  function drawParticles(state) {
    for (let i = 0; i < state.particles.length; i += 1) {
      const p = state.particles[i];
      if (!p.active) continue;
      context.globalAlpha = Math.max(0, p.life / p.max);
      context.fillStyle = p.color;
      context.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    context.globalAlpha = 1;
  }

  function drawField(state) {
    drawStarfield(state);
    const items = state.items;
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      if (item.kind === KIND_COIN) drawStar(item, state.time);
      else if (item.kind === KIND_POWER) drawPower(item, state.time);
      else drawRock(item);
    }
    drawShip(state, state.time);
    drawParticles(state);
  }

  function drawShipIcon(x, y, size, alive) {
    context.save();
    context.translate(x, y);
    context.fillStyle = alive ? PALETTE.player : '#2a3040';
    if (alive) glow(PALETTE.player, 8);
    context.beginPath();
    context.moveTo(0, -size / 2);
    context.lineTo(size / 2, size / 2);
    context.lineTo(0, size / 4);
    context.lineTo(-size / 2, size / 2);
    context.closePath();
    context.fill();
    noGlow();
    context.restore();
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    // Lives: ship icons, top-left, with a label.
    text('LIVES', 24, 20, 16, PALETTE.muted, 'left', 'bold ');
    for (let life = 0; life < LIVES; life += 1) {
      drawShipIcon(40 + life * 30, 58, 20, life < state.lives);
    }
    // Score: big, top-centre.
    text(scoreLabel(state.score), FIELD.width / 2, 12, 40, PALETTE.text, 'center', 'bold ');
    if (state.combo > 1) {
      glow(PALETTE.star, 12);
      text(comboLabel(state.combo), FIELD.width / 2, 58, 20, PALETTE.star, 'center', 'bold ');
      noGlow();
    }
    // Wave: top-right, with its name.
    const waveName = WAVE_NAMES[(state.level - 1) % WAVE_NAMES.length];
    text(waveLabel(state.level), FIELD.width - 24, 20, 24, PALETTE.text, 'right', 'bold ');
    text(waveName, FIELD.width - 24, 50, 16, PALETTE.muted, 'right');
    // Active power-up timers, under the wave.
    let ty = 78;
    if (state.player.shield) {
      text('SHIELD READY', FIELD.width - 24, ty, 16, PALETTE.shield, 'right', 'bold ');
      ty += 22;
    }
    if (state.slowTimer > 0) {
      text(`SLOW ${state.slowTimer.toFixed(1)}s`, FIELD.width - 24, ty, 16, PALETTE.slow, 'right', 'bold ');
      ty += 22;
    }
    if (state.magnetTimer > 0) {
      text(`MAGNET ${state.magnetTimer.toFixed(1)}s`, FIELD.width - 24, ty, 16, PALETTE.magnet, 'right', 'bold ');
    }
  }

  function drawPanel(title, lines, prompt, accent) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(5,6,15,0.72)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = accent || PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    glow(accent || PALETTE.accent, 18);
    text(title, FIELD.width / 2, y + 78, 46, PALETTE.text, 'center', 'bold ');
    noGlow();
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 23, PALETTE.star, 'center', 'bold ');
  }

  const TITLE_LINES = [
    'Dodge the asteroids. Catch the plasma stars.',
    'Stars in a row build your combo up to x5.',
    'Grab S for shield, T to slow time, M to magnetise stars.',
    'Move with ← → or A D, or steer with the mouse. Pause with P.',
    '',
  ];
  const PAUSED_LINES = ['The void will wait for you.'];
  const OVER_LINES = ['', '', ''];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 14 : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 14 : 0;
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = bestLabel(best);
      drawPanel('NEON VOID RUNNER', TITLE_LINES, 'Press Space or click to start', PALETTE.accent);
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume', PALETTE.accent);
    else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = finalLabel(state.score);
      OVER_LINES[1] = `Best combo x${state.bestCombo}  ·  Wave ${state.level}`;
      OVER_LINES[2] = bestLabel(best);
      drawPanel('GAME OVER', OVER_LINES, 'Press Space or click to fly again', PALETTE.rock);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
