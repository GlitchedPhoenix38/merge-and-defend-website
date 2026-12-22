import { mountArsenal } from './sections/arsenal';
import { mountBattle } from './sections/defend';
import { journey } from './journey';
import { SoundBed } from './core/audio';
import { TOWERS, towerSprite } from './data/towers';
import { BOSSES, REGIONAL_ENEMIES, ENEMIES } from './data/creatures';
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
  const notice = el('audio-note');
  const button = mute as HTMLButtonElement;
  if (button.getAttribute('aria-busy') === 'true') return;
  button.setAttribute('aria-busy', 'true');
  notice.hidden = true;
  try {
    const on = await sound.toggle();
    mute.setAttribute('aria-pressed', String(on));
    mute.title = on ? 'Turn sound off' : 'Enable environmental sounds';
  } catch {
    notice.textContent = 'Sound unavailable on this device.';
    notice.hidden = false;
    window.setTimeout(() => (notice.hidden = true), 4000);
  } finally {
    button.removeAttribute('aria-busy');
  }
};
const board = el('merge-slots');
let selected = -1;
let levels = [1, 1, 1, 1, 1];
const classes = [0, 1, 0, 3, 1];
function paintBoard() {
  board.querySelectorAll('button').forEach((b, i) => {
    const def = TOWERS[classes[i]];
    b.innerHTML = `<img loading="lazy" draggable="false" src="${towerSprite(def, levels[i])}" alt="">${def.name}<small>Lv. ${levels[i]}</small>`;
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
    hint = 'Select another ' + TOWERS[classes[i]].name + ' at level ' + levels[i] + '.';
  } else if (a !== i) {
    if (classes[a] !== classes[i] || levels[a] !== levels[i])
      hint = 'Match both the class and level.';
    else if (levels[i] === 5) hint = 'Maximum level reached!';
    else {
      levels[i]++;
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const from = board.children[a],
          to = board.children[i];
        const dx = from.getBoundingClientRect().left - to.getBoundingClientRect().left;
        to.animate(
          [
            { transform: 'translateX(' + dx + 'px) scale(.85)' },
            { transform: 'scale(1.1)', offset: 0.7 },
            { transform: 'scale(1)' },
          ],
          { duration: 360, easing: 'ease-out' },
        );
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

mountArsenal(el('armory'), sound);
mountBattle(el('skirmish'), sound);

const menu = el('menu'),
  nav = el('chapters');
function expand(open: boolean) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.onclick = () => {
  const opening = !nav.classList.contains('open');
  expand(opening);
  if (opening) nav.querySelector('a')!.focus({ preventScroll: true });
};
document.addEventListener('click', (e) => {
  if (!menu.contains(e.target as Node)) expand(false);
});
document.addEventListener('focusin', (e) => {
  if (!(e.target as Element).closest('header')) expand(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    expand(false);
    menu.focus();
  }
});

const map = el('map'),
  legend = el('world-legend');
function region(i: number) {
  const r = REGIONS[i];
  map.innerHTML = `<img src="${r.art}" alt="" loading="lazy"><div><h3>${r.name}</h3>
  <ol start="${5 * i + 1}">${r.levels.map((name, n) => `<li><span>${String(5 * i + n + 1).padStart(2, '0')}</span>${name}</li>`).join('')}</ol></div>`;
  mark(legend, i);
}
REGIONS.forEach((r, i) =>
  button(legend, r.name, () => {
    region(i);
    sound.play('stone', 0.5);
  }),
);
region(0);

const groups = [BOSSES, REGIONAL_ENEMIES, ENEMIES];
const habitat = [
  'Enchanted Forest',
  'Enchanted Forest',
  'Venom Marshes',
  'Emberlands',
  'Shadowfall Kingdom',
  'Shadowfall Kingdom',
];
const roster = el('creatures');
function family(g: number) {
  mark(el('families'), g);
  roster.replaceChildren();
  function show(i: number) {
    const item = groups[g][i];
    mark(roster, i);
    const tag = g === 1 ? habitat[i] : g === 0 ? 'Boss' : 'Enemy';
    el('profile').innerHTML =
      `<img loading="lazy" src="${item.src}" alt=""><h3>${item.name}</h3><p>${tag}</p>`;
  }
  groups[g].forEach((cr, i) =>
    button(roster, `<img loading="lazy" src="${cr.src}" alt="${cr.name}">`, () => {
      show(i);
      sound.play('select');
    }),
  );
  show(0);
}
['Bosses', 'Regional creatures', 'Enemies'].forEach((label, i) =>
  button(el('families'), label, () => family(i)),
);
family(0);

const entries = [
  [
    'Campaign',
    'campaign',
    'Defend twenty routes across four regions. Start at Woodland Bend and fight your way to Shadowfall Keep.',
  ],
  [
    'Infinite',
    'infinite',
    'Hold out against endless waves. Each new run is a chance to beat your record.',
  ],
  ['Royal Market', 'market', 'Spend crowns on relics and permanent upgrades between battles.'],
  [
    'Relics',
    'legendary',
    'Visit the Treasury to equip relics and check the bonuses they give your defenses.',
  ],
  [
    'Achievements',
    'badge0',
    'Track challenges, achievements and your battle statistics in the Hall of Glory.',
  ],
];
const list = el('legacy-list');
function entry(i: number) {
  list.querySelectorAll('button').forEach((b, j) => {
    b.setAttribute('aria-expanded', String(i === j));
    (b.nextElementSibling as HTMLElement).hidden = i !== j;
  });
  const [, asset] = entries[i];
  el('treasury').innerHTML =
    `<img loading="lazy" alt="" src="./assets/ui/${asset}.webp">` +
    (i === 3 ? '<img class="relic" src="./assets/ui/crown.webp" alt="">' : '');
}
entries.forEach(([name, , copy], i) => {
  const b = button(list, name, () => {
    entry(i);
    sound.play('select');
  });
  const p = document.createElement('p');
  p.textContent = copy;
  p.id = 'legacy-' + i;
  b.setAttribute('aria-controls', p.id);
  list.append(p);
});
entry(0);
journey();
