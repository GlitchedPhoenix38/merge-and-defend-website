import { journey } from './journey';
import { SoundBed } from './core/audio';
import { TOWERS, towerSprite, type PathId } from './data/towers';
import { BOSSES, REGIONAL_ENEMIES } from './data/creatures';
import { REGIONS } from './data/regions';

const sound = new SoundBed();
const el = (id: string) => document.getElementById(id)!;
function button(parent: HTMLElement, html: string, action: () => void) {
  const b = document.createElement('button');
  b.innerHTML = html;
  b.onclick = action;
  parent.append(b);
  return b;
}
function mark(parent: HTMLElement, index: number) {
  parent
    .querySelectorAll('button')
    .forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
}
const mute = el('mute');
mute.onclick = async () => {
  const on = await sound.toggle();
  mute.setAttribute('aria-pressed', String(on));
  mute.title = on ? 'Turn sound off' : 'Enable environmental sounds';
};
const board = el('merge-slots');
let selected = -1;
let levels = [1, 1, 1, 1, 1];
const classes = [0, 1, 0, 3, 1];
function paintBoard() {
  board.querySelectorAll('button').forEach((b, i) => {
    const def = TOWERS[classes[i]];
    b.innerHTML = `<img draggable="false" src="${towerSprite(def, levels[i])}" alt="">${def.name}<small>Lv. ${levels[i]}</small>`;
  });
  mark(board, selected);
  el('merge-level').textContent = String(Math.max(...levels));
}
function choose(i: number) {
  const a = selected;
  selected = -1;
  let hint = 'Choose a matching pair.';
  if (a < 0) {
    selected = i;
    hint =
      'Select another ' +
      TOWERS[classes[i]].name +
      ' at level ' +
      levels[i] +
      '.';
  } else if (a !== i) {
    if (classes[a] !== classes[i] || levels[a] !== levels[i])
      hint = 'Match both the class and level.';
    else if (levels[i] === 5) hint = 'Maximum level reached!';
    else {
      levels[i]++;
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const from = board.children[a], to = board.children[i];
        const dx = from.getBoundingClientRect().left - to.getBoundingClientRect().left;
        to.animate([
          { transform: 'translateX(' + dx + 'px) scale(.85)' },
          { transform: 'scale(1.1)', offset: .7 },
          { transform: 'scale(1)' }
        ], { duration: 360, easing: 'ease-out' });
      }
      // Supply a matching reinforcement so the tutorial can always be completed.
      levels[a] = levels[i];
      sound.play('merge');
      hint =
        levels[i] === 5
          ? 'Maximum level reached!'
          : 'Level ' + levels[i] + '! A matching reinforcement has arrived.';
    }
  }
  el('merge-hint').textContent = hint;
  paintBoard();
}
classes.forEach((_, i) => {
  const b = button(board, '', () => choose(i));
  b.draggable = true;
  b.ondragstart = (e) => {
    selected = i;
    e.dataTransfer?.setData('text/plain', String(i));
    mark(board, i);
  };
  b.ondragover = (e) => e.preventDefault();
  b.ondrop = (e) => {
    e.preventDefault();
    if (selected >= 0) choose(i);
  };
  b.ondragend = () => {
    if (selected >= 0) el('merge-hint').textContent = 'Choose a matching pair.';
    selected = -1;
    mark(board, -1);
  };
});
el('merge-reset').onclick = () => {
  selected = -1;
  levels = classes.map(() => 1);
  paintBoard();
  el('merge-hint').textContent = 'Start with the two Archers.';
};
paintBoard();

let tower = 0,
  level = 1,
  path: PathId = 'base';
let updateModel: (() => void) | undefined;
const paths: PathId[] = ['base', 'A', 'B'];
function inspect() {
  const def = TOWERS[tower];
  if (level < 3) path = 'base';
  el('ins-name').textContent = def.name;
  el('ins-role').textContent = def.role;
  el('ins-level-text').textContent = 'Level ' + level + ' of 5';
  const img = el('ins-image') as HTMLImageElement;
  img.src = towerSprite(def, level, path);
  img.alt = def.name + ' level ' + level;
  mark(el('class-picker'), tower);
  mark(el('ins-levels'), level - 1);
  mark(el('ins-paths'), paths.indexOf(path));
  el('ins-paths')
    .querySelectorAll('button')
    .forEach((b, i) => {
      b.disabled = level < 3;
      b.textContent = i ? def.paths[i - 1] : 'Base';
    });
  updateModel?.();
}
TOWERS.forEach((def, i) =>
  button(
    el('class-picker'),
    `<img src="${towerSprite(def, 1)}" alt="">${def.name}`,
    () => {
      tower = i;
      inspect();
    },
  ),
);
for (let i = 1; i <= 5; i++)
  button(el('ins-levels'), String(i), () => {
    level = i;
    inspect();
  }).setAttribute('aria-label', 'Level ' + i);
paths.forEach((p) =>
  button(el('ins-paths'), '', () => {
    path = p;
    inspect();
  }),
);
inspect();

function region(i: number) {
  const r = REGIONS[i];
  el('map').innerHTML =
    `<img src="${r.art}" alt=""><div><h3>${r.name}</h3><ol start="${i * 5 + 1}">${r.levels.map((l) => '<li>' + l + '</li>').join('')}</ol></div>`;
  mark(el('world-legend'), i);
}
REGIONS.forEach((r, i) =>
  button(
    el('world-legend'),
    `<img loading="lazy" src="${r.art}" alt="">${r.name}`,
    () => region(i),
  ),
);
region(0);
const fillBestiary = (elId: string, list: typeof BOSSES) => {
  const ul = document.getElementById(elId);
  if (!ul) return;
  list.forEach((cr) => {
    const li = document.createElement('li');
    li.innerHTML = `<img src="${cr.src}" alt="${cr.name}" loading="lazy" decoding="async"><span>${cr.name}</span>`;
    ul.appendChild(li);
  });
};
fillBestiary('boss-row', BOSSES);
fillBestiary('regional-row', REGIONAL_ENEMIES);

function nearby(node: Element, load: () => Promise<void>) {
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        observer.disconnect();
        void load();
      }
    },
    { rootMargin: '350px' },
  );
  observer.observe(node);
}
const art = document.querySelector<HTMLElement>('.ins-art')!;
const battle = el('battle');
function fallback() {
  el('fallback').hidden = false;
  document.querySelector<HTMLElement>('.defend-ui')!.hidden = true;
  el('pads').hidden = true;
}
if (
  (navigator as Navigator & { connection?: { saveData: boolean } }).connection
    ?.saveData
)
  fallback();
else {
  nearby(art, async () => {
    try {
      const { display } = await import('./display');
      const model = display(art, sound);
      updateModel = () => model.select(TOWERS[tower], level, path);
      updateModel();
      art.querySelector('canvas')!.addEventListener('webglcontextlost', () => {
        el('view-toggle').hidden = true;
        el('turn-hint').hidden = true;
        updateModel = undefined;
      });
    } catch {
      art.classList.remove('ready');
    }
  });
  nearby(battle, async () => {
    try {
      const { demo } = await import('./display');
      const game = demo(battle, sound, (s) => {
        el('d-wave').textContent = String(s.wave);
        el('d-enemies').textContent = String(s.enemies);
        el('d-hp').textContent = String(s.hp);
      });
      let active = 0;
      const picker = el('defend-picker');
      TOWERS.slice(0, 4).forEach((d, i) =>
        button(
          picker,
          `<img loading="lazy" src="${towerSprite(d, 1)}" alt="">${d.name}`,
          () => {
            active = i;
            game.select(d.id);
            mark(picker, i);
          },
        ),
      );
      mark(picker, 0);
      const pads = [0, 1, 2].map((i) =>
        button(el('pads'), '+', () => {
          game.setActive(true);
          game.place(i);
          pads[i].textContent = '↻';
          pads[i].setAttribute(
            'aria-label',
            'Replace ' + TOWERS[active].name + ' at spot ' + (i + 1),
          );
        }),
      );
      function resetPads() {
        game.setActive(false);
        el('d-enemies').textContent = '0';
        pads.forEach((b, i) => {
          b.textContent = '+';
          b.setAttribute('aria-label', 'Build at spot ' + (i + 1));
        });
      }
      game.onDefeat = resetPads;
      resetPads();
      el('defend-reset').onclick = () => {
        game.reset();
        resetPads();
      };
      battle
        .querySelector('canvas')!
        .addEventListener('webglcontextlost', fallback);
    } catch {
      fallback();
    }
  });
}
journey();
