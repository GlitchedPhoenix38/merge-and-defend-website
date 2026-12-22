import '../styles/battle.css';
import { ENEMIES, REGIONAL_ENEMIES, BOSSES, type CreatureDef } from '../data/creatures';
import { TOWERS, towerSprite } from '../data/towers';
import type { SoundBed } from '../core/audio';

// Coordinates in the game's 880 × 443 painted forest. The two roads join just
// beyond the stone bridge. Measure distance along the road for even footsteps.
type Point = [number, number];
const trunk: Point[] = [
  [375, 250],
  [383, 229],
  [379, 218],
  [350, 200],
  [350, 192],
  [370, 180],
  [420, 161],
  [446, 145],
  [446, 139],
  [414, 119],
];
const west: Point[] = [
  [54, 359],
  [113, 345],
  [167, 336],
  [221, 316],
  [263, 290],
  [290, 269],
  [316, 257],
  [340, 251],
  ...trunk,
];
const south: Point[] = [
  [704, 419],
  [637, 404],
  [592, 386],
  [584, 377],
  [605, 348],
  [595, 333],
  [552, 315],
  [514, 321],
  [482, 318],
  [450, 302],
  [414, 270],
  ...trunk,
];
const sites: Point[] = [
  [209, 271],
  [330, 144],
  [468, 372],
  [549, 179],
  [654, 287],
];
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function trace(points: Point[]) {
  const segments = points.slice(1).map((b, i) => ({ a: points[i], b, len: distance(points[i], b) }));
  const length = segments.reduce((s, p) => s + p.len, 0);
  function at(offset: number): Point {
    for (const { a, b, len } of segments) {
      if (offset < len)
        return [a[0] + ((b[0] - a[0]) * offset) / len, a[1] + ((b[1] - a[1]) * offset) / len];
      offset -= len;
    }
    return points[points.length - 1];
  }
  return { length, at };
}
const roads = [trace(west), trace(south)];
const [goblin, imp, knight, golem] = ENEMIES;
const [courier, briar] = REGIONAL_ENEMIES;
const waves = [
  [goblin, goblin, courier],
  [knight, goblin, imp, courier],
  [briar, knight, courier, goblin, imp],
  [golem, briar, knight, imp, knight],
  [BOSSES[0], knight, briar, knight, imp, imp],
];
// Promotional tuning only. Merge supplies a matching reinforcement, as in the tutorial.
const attacks = [
  { range: 172, period: 0.53, damage: 2.6, color: '#fff1ad', role: 'Quick arrows' },
  { range: 149, period: 1.08, damage: 5.1, color: '#ffbb68', role: 'Splash damage' },
  { range: 159, period: 0.81, damage: 2.9, color: '#8af6ff', role: 'Frost slow' },
  { range: 155, period: 0.79, damage: 3.2, color: '#ff8d44', role: 'Burn damage' },
];
interface Tower {
  kind: number;
  level: number;
  cooldown: number;
}
interface Creep {
  def: CreatureDef;
  road: (typeof roads)[number];
  hp: number;
  max: number;
  pos: Point;
  offset: number;
  slow: number;
  burn: number;
  hit: number;
  facing: number;
}
interface Projectile {
  from: Point;
  kind: number;
  target: Creep;
  power: number;
  age: number;
}
interface Impact {
  at: Point;
  color: string;
  age: number;
  radius: number;
}

export function mountBattle(host: HTMLElement, sound: SoundBed) {
  host.innerHTML = `
    <div class="siege-hud">
      <span class="siege-life">
        <svg aria-hidden="true" viewBox="0 0 24 26"><path d="M12 2 22 6v7q-1 7-10 11Q3 20 2 13V6Z" fill="#28795a" stroke="#ffd97b" stroke-width="2"/><path d="M12 5v16q7-4 7-9V8Z" fill="#184936"/></svg>
        <span>Keep <b id="d-hp">100</b></span><meter min="0" max="100" value="100" aria-label="Keep health"></meter>
      </span>
      <span>Wave <b id="d-wave">1</b> / 5</span>
      <span>Foes <b id="d-enemies">3</b></span>
      <div>
        <button type="button" class="siege-pause" aria-label="Pause battle" title="Pause battle" disabled>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>
        </button>
        <button type="button" id="defend-reset" aria-label="Restart demo" title="Restart demo">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3v7h7L7 7a7 7 0 1 1-1.7 7H2.4A10 10 0 1 0 5 5Z"/></svg>
        </button>
      </div>
    </div>
    <div id="battle">
      <img loading="lazy" class="siege-map" src="./assets/art/enchanted-forest.webp" alt="Two roads lead from the western bridge and southern camp to the keep.">
      <img loading="lazy" class="siege-keep" src="./assets/battle/fort3.webp" alt="">
      <img loading="lazy" class="siege-west" src="./assets/battle/gate.webp" alt="">
      <img loading="lazy" class="siege-south" src="./assets/battle/closed.webp" alt="">
      <i class="siege-fire"></i>
      <canvas aria-hidden="true"></canvas>
      <div id="pads" role="group" aria-label="Build or merge at a stone pad"></div>
      <div class="siege-result" hidden><strong></strong><button type="button"></button></div>
    </div>
    <div id="defend-picker" role="group" aria-label="Select a tower"></div>
    <p class="siege-tip" role="status"></p>
    <p class="siege-note">Playable demo · Four towers, free reinforcements and five short waves.</p>`;
  const find = <T extends HTMLElement = HTMLElement>(selector: string) =>
    host.querySelector<T>(selector)!;
  const canvas = find<HTMLCanvasElement>('canvas');
  const ctx = canvas.getContext('2d');
  const tip = find('.siege-tip');
  const fail = () => {
    host.innerHTML =
      '<p>Battle unavailable. <a href="https://merge-defend-game.vercel.app/">Play the full game</a></p>';
  };
  if (!ctx) return fail();
  const g = ctx;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const art = new Map<CreatureDef, HTMLImageElement>();
  const restart = find<HTMLButtonElement>('#defend-reset');
  const pause = find<HTMLButtonElement>('.siege-pause');
  const result = find('.siege-result');
  const resume = find<HTMLButtonElement>('.siege-result button');
  const board = find('#battle');
  const pads = find('#pads');
  const southGate = find<HTMLImageElement>('.siege-south');
  const picker = find('#defend-picker');
  const hpLabel = find('#d-hp');
  const meter = find<HTMLMeterElement>('meter');
  const remaining = find('#d-enemies');
  const waveLabel = find('#d-wave');
  const towers: (Tower | null)[] = sites.map(() => null);
  const creeps: Creep[] = [];
  const shots: Projectile[] = [];
  const hits: Impact[] = [];
  let active = 0,
    wave = 0,
    hp = 100,
    elapsed = 0,
    spawned = 0,
    spawnIn = 0;
  let state: 'waiting' | 'playing' | 'paused' | 'over' = 'waiting';
  let visible = false,
    frame = 0,
    last = 0;

  function updateHud() {
    hpLabel.textContent = String(hp);
    meter.value = hp;
    waveLabel.textContent = String(wave + 1);
    remaining.textContent = String(waves[wave].length - spawned + creeps.length);
  }
  function label(i: number) {
    const tower = towers[i];
    const name = TOWERS[active].name;
    if (!tower) return 'Build ' + name;
    const before = TOWERS[tower.kind].name + ' level ' + tower.level;
    if (active !== tower.kind) return 'Replace ' + before + ' with ' + name;
    return tower.level < 3 ? 'Merge ' + before : before + ' at demo maximum';
  }
  function select(index: number) {
    active = index;
    choices.forEach((button, i) => button.setAttribute('aria-pressed', String(active === i)));
    buttons.forEach((button, i) => {
      button.title = label(i);
      button.setAttribute('aria-label', label(i) + ' at spot ' + (i + 1));
    });
    tip.textContent =
      state === 'waiting'
        ? 'Choose a tower, then tap a stone hammer to start.'
        : 'Tap a matching tower to merge up to level 3. A different class replaces it.';
  }
  function place(i: number) {
    if (state !== 'playing' && state !== 'waiting') return;
    prepareSprites();
    const old = towers[i];
    const same = old?.kind === active;
    if (same && old.level === 3) {
      tip.textContent = 'Level 3 is the demo limit. Try a different spot.';
      return;
    }
    const level = same ? old.level + 1 : 1;
    towers[i] = { kind: active, level, cooldown: old?.cooldown ?? 0.12 };
    buttons[i].innerHTML = `<img draggable="false" src="${towerSprite(TOWERS[active], level)}" alt=""><b>${level}</b>`;
    buttons[i].classList.add('built');
    sound.play(same ? 'merge' : 'place');
    state = 'playing';
    pause.disabled = false;
    select(active);
    sync();
  }
  const choices = attacks.map((attack, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<img loading="lazy" src="${towerSprite(TOWERS[i], 1)}" alt=""><span>${TOWERS[i].name}<small>${attack.role}</small></span>`;
    b.onclick = () => {
      select(i);
      sound.play('select');
    };
    picker.append(b);
    return b;
  });
  const buttons = sites.map(([x, y], i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.style.left = (x / 880) * 100 + '%';
    b.style.top = (y / 443) * 100 + '%';
    b.onclick = () => place(i);
    pads.append(b);
    return b;
  });

  function overlay(title: string, action: string) {
    const engaged = host.contains(document.activeElement);
    result.querySelector('strong')!.textContent = title;
    result.hidden = false;
    resume.textContent = action;
    pause.disabled = true;
    pads.inert = picker.inert = true;
    tip.textContent =
      state === 'paused'
        ? 'Resume to continue wave ' + (wave + 1) + '.'
        : hp
          ? 'You held both roads through five waves.'
          : 'Try a Cannon near the bridge to hit groups of enemies.';
    if (engaged) resume.focus({ preventScroll: true });
    sync();
  }
  function dismiss() {
    result.hidden = true;
    pause.disabled = state !== 'playing';
    pads.inert = picker.inert = false;
    select(active);
    sync();
  }
  function reset() {
    state = 'waiting';
    wave = elapsed = spawned = spawnIn = active = 0;
    hp = 100;
    southGate.src = './assets/battle/closed.webp';
    creeps.length = shots.length = hits.length = 0;
    towers.fill(null);
    buttons.forEach((b) => {
      b.classList.remove('built');
      b.innerHTML = '<img loading="lazy" src="./assets/battle/pad.webp" alt="">';
    });
    updateHud();
    dismiss();
    draw();
  }
  restart.onclick = reset;
  pause.onclick = () => {
    if (state === 'playing') {
      state = 'paused';
      overlay('Battle paused', 'Resume');
    }
  };
  resume.onclick = () => {
    if (state === 'over') {
      reset();
      choices[0].focus({ preventScroll: true });
    } else {
      state = 'playing';
      dismiss();
      pause.focus({ preventScroll: true });
    }
  };

  function spawn() {
    const def = waves[wave][spawned];
    const road = roads[wave >= 1 && spawned % 2 ? 1 : 0];
    const max = def.hp * (1.15 + 0.43 * wave);
    creeps.push({
      def,
      road,
      hp: max,
      max,
      pos: road.at(0),
      offset: 0,
      slow: 0,
      burn: 0,
      hit: 0,
      facing: road === roads[0] ? 1 : -1,
    });
    spawned++;
    spawnIn = 1.05 - 0.09 * wave;
  }
  function strike(shot: Projectile) {
    const { kind, target, power } = shot;
    if (target.hp <= 0) return;
    for (const creep of creeps) {
      const d = distance(creep.pos, target.pos);
      if (creep !== target && (kind !== 1 || d > 76)) continue;
      creep.hp -= power * (creep === target ? 1 : 0.58);
      creep.hit = 0.14;
      if (kind === 2) creep.slow = 1.25;
      if (kind === 3) creep.burn = 1.6;
    }
    hits.push({ at: target.pos, age: 0, radius: kind === 1 ? 68 : 26, color: attacks[kind].color });
    sound.play('hit', 0.7);
  }
  function advance(dt: number) {
    elapsed += dt;
    spawnIn -= dt;
    if (spawned < waves[wave].length && spawnIn <= 0) spawn();
    for (const c of creeps) {
      c.hit -= dt;
      c.slow -= dt;
      c.burn -= dt;
      if (c.burn > 0) c.hp -= dt * 2.5;
      c.offset += dt * (70 + 35 * c.def.speed) * (c.slow > 0 ? 0.55 : 1);
      const next = c.road.at(c.offset);
      if (Math.abs(next[0] - c.pos[0]) > 0.2) c.facing = Math.sign(next[0] - c.pos[0]);
      c.pos = next;
      if (c.offset >= c.road.length && c.hp > 0) {
        hp = Math.max(0, hp - (c.def.group === 'boss' ? 100 : 18));
        c.hp = 0;
        sound.play('stone');
        hits.push({ at: c.pos, age: 0, radius: 45, color: '#ff6644' });
      }
    }
    towers.forEach((tower, i) => {
      if (!tower || (tower.cooldown -= dt) > 0) return;
      const attack = attacks[tower.kind];
      let target: Creep | undefined;
      for (const c of creeps) {
        if (c.hp <= 0 || distance(c.pos, sites[i]) > attack.range) continue;
        if (!target || c.road.length - c.offset < target.road.length - target.offset) target = c;
      }
      if (!target) return;
      const [x, y] = sites[i];
      shots.push({
        from: [x, y - 44],
        kind: tower.kind,
        target,
        age: 0,
        power: attack.damage * (1 + 0.7 * (tower.level - 1)),
      });
      tower.cooldown = attack.period;
      sound.play(tower.kind === 0 ? 'arrow' : 'shot', 0.68);
    });
    for (let i = shots.length - 1; i >= 0; i--) {
      const shot = shots[i];
      shot.age += dt;
      if (shot.age >= 0.19) {
        strike(shot);
        shots.splice(i, 1);
      }
    }
    for (let i = hits.length - 1; i >= 0; i--) if ((hits[i].age += dt) > 0.28) hits.splice(i, 1);
    for (let i = creeps.length - 1; i >= 0; i--) {
      if (creeps[i].hp <= 0) {
        creeps.splice(i, 1);
        updateHud();
      }
    }
    if (hp <= 0 || (!creeps.length && spawned === waves[wave].length)) {
      if (!hp || wave === waves.length - 1) {
        state = 'over';
        overlay(hp ? 'Victory! The keep stands.' : 'Defeat! The keep fell.', 'Play again');
      } else {
        wave++;
        if (wave === 1) southGate.src = './assets/battle/gate.webp';
        spawned = 0;
        spawnIn = 1.3;
        updateHud();
        tip.textContent =
          wave === 1
            ? 'The southern gate has opened. Defend both roads.'
            : wave === 4
              ? 'Gorlak leads the last wave. Stop him before he reaches the keep.'
              : 'Wave ' + (wave + 1) + ' approaches. Merge matching towers to strengthen them.';
      }
    }
  }
  function draw() {
    g.clearRect(0, 0, 880, 443);
    const reduced = motion.matches;
    for (const c of creeps) {
      const img = art.get(c.def);
      if (!img?.naturalWidth) continue;
      const [x, y] = c.pos;
      const h = 50 * c.def.scale;
      const w = (h * img.naturalWidth) / img.naturalHeight;
      const stride = reduced ? 0 : Math.sin(c.offset * 0.14);
      g.save();
      g.translate(x, y);
      g.fillStyle = '#1a1b0d66';
      g.beginPath();
      g.ellipse(0, 0, w * 0.42, 6, 0, 0, Math.PI * 2);
      g.fill();
      g.save();
      g.scale(c.facing, 1);
      g.translate(c.hit > 0 && !reduced ? -4 : 0, -3 * Math.abs(stride));
      g.rotate(stride * 0.06);
      g.drawImage(img, -w / 2, -h, w, h);
      g.restore();
      g.fillStyle = '#241508';
      g.fillRect(-20, -h - 11, 40, 7);
      g.fillStyle = c.slow > 0 ? '#67ddff' : c.burn > 0 ? '#ffac43' : '#ed5042';
      g.fillRect(-19, -h - 10, 38 * Math.max(0, c.hp / c.max), 5);
      g.restore();
    }
    for (const { from, target, age, kind } of shots) {
      const t = age / 0.19;
      const dx = target.pos[0] - from[0],
        dy = target.pos[1] - 21 - from[1];
      const arc = kind === 1 ? 100 : 30;
      g.save();
      g.translate(from[0] + dx * t, from[1] + dy * t - arc * t * (1 - t));
      g.rotate(Math.atan2(dy - arc * (1 - 2 * t), dx));
      const trail = g.createLinearGradient(-24, 0, 0, 0);
      trail.addColorStop(0, attacks[kind].color + '00');
      trail.addColorStop(1, attacks[kind].color);
      g.fillStyle = trail;
      g.fillRect(-24, -2, 24, 4);
      if (kind === 0) {
        g.fillStyle = '#593321';
        g.fillRect(-18, -1, 18, 2);
        g.fillStyle = '#eeeadd';
        g.beginPath();
        g.moveTo(6, 0);
        g.lineTo(-3, -4);
        g.lineTo(-3, 4);
        g.fill();
      } else {
        g.fillStyle = kind === 1 ? '#342b27' : '#fffadf';
        g.strokeStyle = attacks[kind].color;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(0, 0, 5, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
      g.restore();
    }
    if (!reduced)
      for (const { at, color, radius, age } of hits) {
        const p = age / 0.28;
        g.save();
        g.translate(at[0], at[1] - 18);
        g.globalAlpha = 1 - p;
        g.strokeStyle = color;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(0, 0, 4 + radius * p, 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = '#ffefb8';
        for (let i = 0; i < 7; i++) {
          g.rotate(0.9);
          g.fillRect(radius * p + 3, 0, 7, 3);
        }
        g.restore();
      }
  }

  // Keep the art and controls at native resolution. Only dynamic ink needs a canvas.
  const size = new ResizeObserver(() => {
    const scale = (Math.min(2, devicePixelRatio) * canvas.clientWidth) / 880;
    if (!scale) return;
    canvas.width = Math.round(880 * scale);
    canvas.height = Math.round(443 * scale);
    g.setTransform(canvas.width / 880, 0, 0, canvas.height / 443, 0, 0);
    draw();
  });
  size.observe(board);
  function tick(now: number) {
    frame = 0;
    if (now - last >= 1000 / 61) {
      advance(last ? Math.min(0.07, (now - last) / 1000) : 0);
      last = now;
      draw();
    }
    if (state === 'playing') frame = requestAnimationFrame(tick);
  }
  function sync() {
    const running =
      visible &&
      !document.hidden &&
      state === 'playing' &&
      [...art.values()].every((img) => img.naturalWidth > 0);
    board.classList.toggle('live', running);
    if (running && !frame) frame = requestAnimationFrame(tick);
    else if (!running) {
      cancelAnimationFrame(frame);
      frame = last = 0;
    }
  }
  const visibility = new IntersectionObserver(
    ([entry]) => {
      visible = entry.intersectionRatio >= 0.15;
      sync();
    },
    { threshold: 0.15 },
  );
  visibility.observe(board);
  document.addEventListener('visibilitychange', sync);
  reset();
  function unavailable() {
    state = 'over';
    sync();
    size.disconnect();
    visibility.disconnect();
    warm.disconnect();
    document.removeEventListener('visibilitychange', sync);
    host.removeEventListener('error', unavailable, true);
    fail();
  }
  function prepareSprites() {
    for (const def of new Set(waves.flat())) {
      if (art.has(def)) continue;
      const img = new Image();
      img.onerror = unavailable;
      img.onload = sync;
      img.src = def.src;
      art.set(def, img);
    }
  }
  const warm = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        prepareSprites();
        warm.disconnect();
      }
    },
    { rootMargin: '400px' },
  );
  warm.observe(board);
  host.addEventListener('error', unavailable, true);
}
