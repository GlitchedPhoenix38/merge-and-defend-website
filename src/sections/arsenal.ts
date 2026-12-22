import '../styles/arsenal.css';
import type { SoundBed } from '../core/audio';
import { BRANCH_LEVEL, MAX_LEVEL, TOWERS, towerSprite, type TowerId, type PathId } from '../data/towers';

const roles: Record<TowerId, string> = {
  archer: 'Keep a steady stream of arrows on a single enemy.',
  cannon: 'Catch a packed column in one blast. Allow time to reload.',
  'ice-mage': 'Slow the march so nearby towers can fire again.',
  'fire-mage': 'Set enemies alight. The flames keep burning as they march.',
  lightning: 'Arc a bolt from one enemy to the next.',
  sniper: 'Pick off distant targets with a powerful shot.',
  poison: 'Poison an enemy and drain its health as it marches.',
  laser: 'Focus a continuous beam on one enemy at long range.',
};

// Short descriptions of each path and its level-five effect, from the game's data/specs.ts.
type Effects = [string, string];
const effects: Record<TowerId, [Effects, Effects]> = {
  archer: [
    ['Slower, harder shots do extra damage to bosses.', 'Every fourth arrow deals triple damage.'],
    ['Split each volley between three targets.', 'Each volley hits five targets.'],
  ],
  cannon: [
    ['Widen the blast to catch tightly packed enemies.', 'Every fourth shell explodes for double damage.'],
    ['Trade splash damage for an armor-piercing shot.', 'Every fourth shell deals double damage.'],
  ],
  'ice-mage': [
    ['Slow a group of enemies for longer.', 'Every fourth cast unleashes a blizzard.'],
    ['Focus on one slowed enemy for extra damage.', 'Shatter slowed enemies below 20% health, except bosses.'],
  ],
  'fire-mage': [
    ['Spread a stronger burn to nearby enemies.', 'Burns last twice as long.'],
    ['Cast more slowly to hit a group with each blast.', 'Every fourth blast deals double damage.'],
  ],
  lightning: [
    ['Send each bolt through four more targets.', 'Bolts jump seven times at full strength.'],
    ['Concentrate the bolt on one target.', 'Every third strike deals 2.5× damage.'],
  ],
  sniper: [
    ['Hit bosses and wounded enemies harder.', 'Execute enemies below 20% health, except bosses.'],
    ['Pierce two more enemies with each shot.', 'Each shot pierces five more enemies.'],
  ],
  poison: [
    ['Spread a stronger poison through a crowd.', 'Poison lasts twice as long.'],
    ['Weaken a target so all towers deal 20% more damage to it.', 'Strip shields and raise incoming damage by 35%.'],
  ],
  laser: [
    ['Build up damage by holding the beam on one target.', 'The beam can build twice as much bonus damage.'],
    ['Deal splash damage in bursts with a long recharge.', 'Every third burst deals double damage.'],
  ],
};
const paths: PathId[] = ['base', 'A', 'B'];

export function mountArsenal(host: HTMLElement, sound: SoundBed) {
  host.innerHTML = `
    <div id="class-picker" role="group" aria-label="Tower classes"></div>
    <div id="inspector">
      <div class="workbench">
        <div class="specimen"></div>
        <button type="button" aria-label="Previous tower"><svg viewBox="0 0 24 36" aria-hidden="true"><path d="m21 2-11 16 11 16L2 18Z"/></svg></button>
        <button type="button" aria-label="Next tower"><svg viewBox="0 0 24 36" aria-hidden="true"><path d="m21 2-11 16 11 16L2 18Z"/></svg></button>
      </div>
      <div class="blueprint">
        <div aria-live="polite" aria-atomic="true">
          <h3 id="ins-name"></h3>
          <p id="ins-role"></p>
        </div>
        <div class="ins-caption" id="ins-level-text"></div>
        <div id="ins-levels" role="group" aria-label="Tower level"></div>
        <div class="ins-caption">Specialization<span id="ins-unlock"></span></div>
        <div id="ins-paths" role="group" aria-label="Specialization path"></div>
      </div>
    </div>`;
  const get = (selector: string) => host.querySelector<HTMLElement>(selector)!;
  const specimen = get('.specimen');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let selected = 0, level = 1, branch = 0;
  let pending: HTMLImageElement | undefined;

  // Keep the last painting visible until the requested one decodes, even when
  // a visitor scrubs rapidly through the classes on a slow connection.
  function showPainting(upgrade: boolean) {
    const tower = TOWERS[selected];
    const url = towerSprite(tower, level, paths[branch]);
    if (pending?.getAttribute('src') === url) return;
    const image = new Image();
    pending = image;
    image.id = 'ins-image';
    image.draggable = false;
    image.alt = [tower.name, 'level ' + level, tower.paths[branch - 1]].filter(Boolean).join(', ');
    image.onload = () => {
      if (image !== pending) return;
      const initial = !specimen.childElementCount;
      specimen.replaceChildren(image);
      if (!initial && !reduced.matches) {
        image.animate(upgrade ? [
          { transform: 'scale(.86)', opacity: .55 },
          { transform: 'scale(1.055)', offset: .55 },
          { transform: 'scale(1)' },
        ] : [
          { transform: 'translateX(4%)', opacity: .15 },
          { transform: 'none', opacity: 1 },
        ], { duration: upgrade ? 350 : 190, easing: 'ease-out' });
      }
    };
    image.onerror = () => {
      if (image === pending) {
        specimen.textContent = 'Artwork unavailable';
        pending = undefined;
      }
    };
    image.src = url;
  }

  function group(selector: string, count: number, select: (i: number) => void) {
    const container = get(selector);
    const buttons = Array.from({ length: count }, (_, index) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.onclick = () => select(index);
      b.onkeydown = (event) => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        event.preventDefault();
        const next = buttons[(index + (event.key === 'ArrowRight' ? 1 : -1) + count) % count];
        if (!next.disabled) {
          next.focus();
          next.click();
        }
      };
      container.append(b);
      return b;
    });
    return buttons;
  }

  function choose(index: number) {
    selected = (index + TOWERS.length) % TOWERS.length;
    inspect();
    sound.play('select');
  }
  const classes = group('#class-picker', TOWERS.length, choose);
  classes.forEach((b, i) => {
    const tower = TOWERS[i];
    b.innerHTML = `<img src="${towerSprite(tower, 1)}" alt="" loading="lazy">${tower.name}`;
  });
  const levels = group('#ins-levels', MAX_LEVEL, (i) => {
    const upgrade = i + 1 > level;
    level = i + 1;
    if (level < BRANCH_LEVEL) branch = 0;
    inspect(upgrade);
    sound.play(upgrade ? 'place' : 'select');
  });
  levels.forEach((b, i) => {
    b.textContent = String(i + 1);
    b.setAttribute('aria-label', 'Level ' + (i + 1));
  });
  const branches = group('#ins-paths', paths.length, (i) => {
    branch = i;
    inspect();
    sound.play('select');
  });

  function inspect(upgrade = false) {
    const tower = TOWERS[selected];
    const locked = level < BRANCH_LEVEL;
    get('#ins-name').textContent = tower.name;
    get('#ins-role').textContent = branch
      ? effects[tower.id][branch - 1][level === MAX_LEVEL ? 1 : 0]
      : roles[tower.id];
    get('#ins-level-text').textContent = 'Level ' + level + ' of ' + MAX_LEVEL;
    get('#ins-unlock').textContent = locked ? 'Unlocks at level ' + BRANCH_LEVEL : '';
    classes.forEach((b, i) => b.setAttribute('aria-pressed', String(i === selected)));
    levels.forEach((b, i) => b.setAttribute('aria-pressed', String(i === level - 1)));
    branches.forEach((b, i) => {
      const preview = towerSprite(tower, i ? Math.max(BRANCH_LEVEL, level) : level, paths[i]);
      if (b.querySelector('img')?.getAttribute('src') !== preview) {
        b.innerHTML = `<img src="${preview}" alt="" loading="lazy">${i ? tower.paths[i - 1] : 'Base'}`;
      }
      b.disabled = locked && i !== 0;
      b.setAttribute('aria-pressed', String(i === branch));
    });
    showPainting(upgrade);
  }

  const bench = get('.workbench');
  const [prev, next] = bench.querySelectorAll('button');
  prev.onclick = () => choose(selected - 1);
  next.onclick = () => choose(selected + 1);
  let start: number | undefined;
  bench.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0 || (e.target as Element).closest('button')) return;
    start = e.clientX;
    bench.setPointerCapture(e.pointerId);
  };
  bench.onpointerup = e => {
    if (!e.isPrimary || start === undefined) return;
    const dx = e.clientX - start;
    if (Math.abs(dx) >= 45) choose(selected - Math.sign(dx));
    start = undefined;
  };
  bench.onlostpointercapture = () => { start = undefined; };
  inspect();
}
