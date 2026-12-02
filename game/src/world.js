// The game's rules and state, with no drawing and no browser in it: the player's starfighter,
// the pool of falling asteroids, stars and power-ups, spawning, collisions, score, combo,
// lives and waves. step() advances one fixed step and returns what happened as bit flags, so the
// caller can react without the world knowing about screens or sound. Nothing here allocates
// after createWorld returns.
import {
  COMBO, FIELD, HULK, LIVES, PARTICLE_POOL, PLAYER, POOL_SIZE, POWER, ROCK, SHARD, STAR, WAVE,
} from './config.js';

export const KIND_BLOCK = 0;
export const KIND_COIN = 1;
export const KIND_POWER = 2;

export const EVENT_HIT = 1;
export const EVENT_COIN = 2;
export const EVENT_OVER = 4;
export const EVENT_POWER = 8;
export const EVENT_WAVE = 16;

export const POWER_SHIELD = 0;
export const POWER_SLOW = 1;
export const POWER_MAGNET = 2;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const player = {
    x: 0, y: FIELD.groundY - PLAYER.height, width: PLAYER.width, height: PLAYER.height,
    invulnerable: 0, shield: false,
  };
  const items = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    items.push({
      active: false, kind: KIND_BLOCK, variant: 0, x: 0, y: 0, width: 0, height: 0,
      speed: 0, spin: 0, angle: 0, drift: 0, power: 0, seed: 0,
    });
  }
  const particles = [];
  for (let index = 0; index < PARTICLE_POOL; index += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 2, color: '#fff' });
  }
  const state = {
    player, items, particles,
    score: 0, lives: LIVES, level: 1, elapsed: 0,
    blockTimer: 0, coinTimer: 0, shardTimer: 0, hulkTimer: 0, powerTimer: 0,
    combo: 0, bestCombo: 0, slowTimer: 0, magnetTimer: 0, shake: 0, time: 0,
  };

  function reset() {
    player.x = (FIELD.width - player.width) / 2;
    player.invulnerable = 0;
    player.shield = false;
    for (const item of items) item.active = false;
    for (const p of particles) p.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.level = 1;
    state.elapsed = 0;
    state.combo = 0;
    state.bestCombo = 0;
    state.slowTimer = 0;
    state.magnetTimer = 0;
    state.shake = 0;
    state.time = 0;
    state.blockTimer = ROCK.interval;
    state.coinTimer = STAR.interval;
    state.shardTimer = SHARD.interval;
    state.hulkTimer = HULK.interval;
    state.powerTimer = POWER.interval;
  }

  function freeItem() {
    for (let index = 0; index < items.length; index += 1) if (!items[index].active) return items[index];
    return null;
  }

  function burst(x, y, color, count, speed) {
    let made = 0;
    for (let index = 0; index < particles.length && made < count; index += 1) {
      const p = particles[index];
      if (p.active) continue;
      p.active = true;
      p.x = x;
      p.y = y;
      const angle = random() * Math.PI * 2;
      const v = speed * (0.3 + random() * 0.7);
      p.vx = Math.cos(angle) * v;
      p.vy = Math.sin(angle) * v - 40;
      p.max = 0.5 + random() * 0.5;
      p.life = p.max;
      p.size = 2 + random() * 3;
      p.color = color;
      made += 1;
    }
  }

  function spawnRock() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_BLOCK;
    item.variant = 0;
    item.width = ROCK.minWidth + random() * (ROCK.maxWidth - ROCK.minWidth);
    item.height = ROCK.height;
    item.x = random() * (FIELD.width - item.width);
    item.y = -item.height;
    item.speed = ROCK.speed + ROCK.speedPerLevel * (state.level - 1) + random() * ROCK.speedJitter;
    item.spin = (random() - 0.5) * 2.4;
    item.angle = random() * Math.PI * 2;
    item.drift = (random() - 0.5) * 40;
    item.seed = random() * 100;
  }

  function spawnShard() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_BLOCK;
    item.variant = 1;
    item.width = SHARD.size;
    item.height = SHARD.size;
    item.x = random() * (FIELD.width - item.width);
    item.y = -item.height;
    item.speed = SHARD.speed + SHARD.speedPerLevel * (state.level - 1);
    item.spin = (random() - 0.5) * 6;
    item.angle = random() * Math.PI * 2;
    item.drift = (random() - 0.5) * 120;
    item.seed = random() * 100;
  }

  function spawnHulk() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_BLOCK;
    item.variant = 2;
    item.width = HULK.size;
    item.height = HULK.size * 0.8;
    item.x = random() * (FIELD.width - item.width);
    item.y = -item.height;
    item.speed = HULK.speed + HULK.speedPerLevel * (state.level - 1);
    item.spin = (random() - 0.5) * 0.8;
    item.angle = random() * Math.PI * 2;
    item.drift = (random() - 0.5) * 24;
    item.seed = random() * 100;
  }

  function spawnStar() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_COIN;
    item.variant = 0;
    item.width = STAR.size;
    item.height = STAR.size;
    item.x = random() * (FIELD.width - item.width);
    item.y = -item.height;
    item.speed = STAR.speed + STAR.speedPerLevel * (state.level - 1);
    item.spin = 0;
    item.angle = 0;
    item.drift = 0;
    item.seed = random() * 100;
  }

  function spawnPower() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_POWER;
    item.variant = 0;
    item.width = POWER.size;
    item.height = POWER.size;
    item.x = random() * (FIELD.width - item.width);
    item.y = -item.height;
    item.speed = POWER.speed;
    item.spin = 0;
    item.angle = 0;
    item.drift = 0;
    item.power = Math.floor(random() * 3);
    item.seed = random() * 100;
  }

  function rockInterval() {
    return Math.max(ROCK.minInterval, ROCK.interval * ROCK.intervalScale ** (state.level - 1));
  }

  /**
   * One fixed step. `direction` is -1, 0 or 1 (left, still, right). With `harmless` set (the title
   * screen's backdrop) things fall but nothing touches the player and nothing scores.
   */
  function step(dt, direction, harmless) {
    let events = 0;
    state.elapsed += dt;
    state.time += dt;
    const wave = Math.min(WAVE.max, 1 + Math.floor(state.elapsed / WAVE.seconds));
    if (wave !== state.level) {
      state.level = wave;
      events |= EVENT_WAVE;
    }
    if (state.slowTimer > 0) state.slowTimer = Math.max(0, state.slowTimer - dt);
    if (state.magnetTimer > 0) state.magnetTimer = Math.max(0, state.magnetTimer - dt);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 3);

    player.x = Math.min(FIELD.width - player.width, Math.max(0, player.x + direction * PLAYER.speed * dt));
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);

    const slow = state.slowTimer > 0 ? 0.5 : 1;
    state.blockTimer -= dt;
    if (state.blockTimer <= 0) {
      spawnRock();
      state.blockTimer += rockInterval();
    }
    state.shardTimer -= dt;
    if (state.shardTimer <= 0 && state.level >= 2) {
      spawnShard();
      state.shardTimer += SHARD.interval + random() * SHARD.intervalJitter;
    }
    state.hulkTimer -= dt;
    if (state.hulkTimer <= 0 && state.level >= 3) {
      spawnHulk();
      state.hulkTimer += HULK.interval + random() * HULK.intervalJitter;
    }
    state.coinTimer -= dt;
    if (state.coinTimer <= 0) {
      spawnStar();
      state.coinTimer += STAR.interval + random() * STAR.intervalJitter;
    }
    state.powerTimer -= dt;
    if (state.powerTimer <= 0) {
      spawnPower();
      state.powerTimer += POWER.interval + random() * POWER.intervalJitter;
    }

    for (let index = 0; index < particles.length; index += 1) {
      const p = particles[index];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 160 * dt;
    }

    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      item.angle += item.spin * dt;
      item.x += item.drift * dt * slow;
      if (item.x < 0) { item.x = 0; item.drift = Math.abs(item.drift); }
      if (item.x + item.width > FIELD.width) { item.x = FIELD.width - item.width; item.drift = -Math.abs(item.drift); }
      if (state.magnetTimer > 0 && (item.kind === KIND_COIN || item.kind === KIND_POWER)) {
        const cx = player.x + player.width / 2;
        const cy = player.y + player.height / 2;
        const ix = item.x + item.width / 2;
        const iy = item.y + item.height / 2;
        const dx = cx - ix;
        const dy = cy - iy;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        if (d < 420) {
          item.x += (dx / d) * 320 * dt;
          item.y += (dy / d) * 320 * dt;
        }
      }
      item.y += item.speed * dt * (item.kind === KIND_BLOCK ? slow : 1);
      if (item.y > FIELD.groundY) {
        item.active = false;
        if (item.kind === KIND_BLOCK && !harmless) state.score += ROCK.dodgePoints;
        continue;
      }
      if (harmless || !overlaps(item, player)) continue;
      if (item.kind === KIND_COIN) {
        item.active = false;
        state.combo = Math.min(COMBO.max, state.combo + COMBO.perStar);
        if (state.combo > state.bestCombo) state.bestCombo = state.combo;
        state.score += STAR.points * state.combo;
        burst(item.x + item.width / 2, item.y + item.height / 2, '#ffd94d', 10, 220);
        events |= EVENT_COIN;
      } else if (item.kind === KIND_POWER) {
        item.active = false;
        if (item.power === POWER_SHIELD) player.shield = true;
        else if (item.power === POWER_SLOW) state.slowTimer = POWER.slowSeconds;
        else state.magnetTimer = POWER.magnetSeconds;
        state.score += 25;
        burst(item.x + item.width / 2, item.y + item.height / 2, '#4dff9d', 12, 240);
        events |= EVENT_POWER;
      } else if (player.invulnerable === 0) {
        item.active = false;
        burst(item.x + item.width / 2, item.y + item.height / 2, '#ff5d73', 22, 320);
        state.shake = 1;
        if (player.shield) {
          player.shield = false;
          player.invulnerable = PLAYER.invulnerable;
          state.combo = 0;
          events |= EVENT_HIT;
        } else {
          state.lives -= 1;
          player.invulnerable = PLAYER.invulnerable;
          state.combo = 0;
          events |= EVENT_HIT;
          if (state.lives === 0) {
            events |= EVENT_OVER;
            break;
          }
        }
      }
    }
    return events;
  }

  reset();
  return { state, reset, step, burst };
}
