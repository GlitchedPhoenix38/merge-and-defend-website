import * as THREE from 'three';
import { Stage } from './core/stage';
import { CameraRig, type CamKey } from './core/camera';
import { ScrollDriver } from './core/scroll';
import { SoundBed } from './core/audio';
import { detectCapabilities } from './core/capabilities';
import { buildLighting } from './core/lighting';
import { buildKingdom } from './models/kingdom';
import { MergeBoard } from './sections/merge';
import { Arsenal } from './sections/arsenal';
import { FourWorlds } from './sections/worlds';
import { DefenceDemo } from './sections/defend';
import { TOWERS, MAX_LEVEL, BRANCH_LEVEL, type PathId } from './data/towers';
import { BOSSES, REGIONAL_ENEMIES } from './data/creatures';
import { REGIONS } from './data/regions';
import { groundFrag, groundVert } from './shaders';
import { clamp } from './core/math';

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */

const canvas = document.getElementById('scene') as HTMLCanvasElement;
const boot = document.getElementById('boot');
const fallback = document.getElementById('fallback');
const caps = detectCapabilities();

function showFallback() {
  boot?.setAttribute('hidden', '');
  canvas.style.display = 'none';
  if (fallback) fallback.hidden = false;
  document.body.classList.add('no-webgl');
}

const sound = new SoundBed();
const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');

/* ------------------------------------------------------------------ */
/* The journey                                                         */
/* ------------------------------------------------------------------ */

function start() {
  const stage = new Stage(canvas, caps);
  const rig = new CameraRig(stage.camera, caps.reducedMotion);
  const scroll = new ScrollDriver();
  const { reducedMotion } = caps;
  const pScale = stage.quality.particles;

  const setFit = () => {
    const aspect = stage.camera.aspect;
    if (aspect < 0.8) {
      // Portrait phones: widen the FOV and pull the camera back so the tower
      // row and each diorama still fit inside the narrow frame.
      rig.fovBoost = 1.28;
      rig.distanceScale = 1.55;
    } else if (aspect < 1.25) {
      rig.fovBoost = 1.12;
      rig.distanceScale = 1.2;
    } else {
      rig.fovBoost = 1;
      rig.distanceScale = 1;
    }
  };
  setFit();
  stage.onResize(setFit);

  buildLighting(stage.scene, caps, stage.quality.shadows);

  /* ---------------- Opening: the kingdom ---------------- */
  const heroGroup = stage.chapter('hero');
  const kingdom = buildKingdom(stage.quality.shadows);
  heroGroup.add(kingdom.group);
  // Sunlit meadow under the keep
  const meadow = new THREE.Mesh(
    new THREE.CircleGeometry(30, 36),
    new THREE.MeshStandardMaterial({ color: 0x74b058, roughness: 1, flatShading: true }),
  );
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.y = -0.62;
  meadow.receiveShadow = true;
  heroGroup.add(meadow);

  /* ---------------- Ground under everything ---------------- */
  const groundUniforms = {
    uInner: { value: new THREE.Color('#efe7d2') },
    uOuter: { value: new THREE.Color('#cfd9c2') },
    uRadius: { value: 1.1 },
  };
  const groundGeo = new THREE.CircleGeometry(140, 48);
  groundGeo.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(
    groundGeo,
    new THREE.ShaderMaterial({ vertexShader: groundVert, fragmentShader: groundFrag, uniforms: groundUniforms }),
  );
  ground.position.y = -0.6;
  stage.scene.add(ground);

  /* ---------------- Chapter 1: merge board ---------------- */
  const mergeGroup = stage.chapter('merge');
  const mergeSlotsEl = document.getElementById('merge-slots')!;
  const mergeLevelEl = document.getElementById('merge-level')!;
  const mergeHintEl = document.getElementById('merge-hint')!;

  const mergeBoardRef: { current: MergeBoard | null } = { current: null };
  const renderMergeDom = () => {
    const board = mergeBoardRef.current;
    if (!board) return;
    mergeSlotsEl.innerHTML = '';
    board.state().forEach((s) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'slot';
      el.dataset.slot = String(s.id);
      el.draggable = true;
      el.setAttribute('aria-label', `${s.name}, level ${s.level}. Drag onto a matching tower to merge.`);
      el.innerHTML = `<span class="slot-icon" style="--tc: ${hex(s.color)}">
            <img src="./assets/towers/${TOWERS.find((t) => t.name === s.name)?.folder || 'Archer'}/${TOWERS.find((t) => t.name === s.name)?.folder || 'Archer'}-Level-${s.level}-Base.webp" alt="" loading="lazy" decoding="async">
          </span>
          <span class="slot-name">${s.name}</span>
          <span class="slot-lvl">Lv ${s.level}</span>`;
      mergeSlotsEl.appendChild(el);
    });
  };

  const mergeBoard = new MergeBoard(sound, pScale, ({ level, hint }) => {
    mergeLevelEl.textContent = String(level);
    if (hint) mergeHintEl.textContent = hint;
    renderMergeDom();
  });
  mergeBoardRef.current = mergeBoard;
  mergeGroup.add(mergeBoard.group);
  mergeGroup.position.set(0, 0, -14);
  renderMergeDom();

  // Drag and drop plus keyboard
  let dragFrom: number | null = null;
  mergeSlotsEl.addEventListener('dragstart', (e) => {
    const el = (e.target as HTMLElement).closest('.slot') as HTMLElement | null;
    if (!el) return;
    dragFrom = Number(el.dataset.slot);
    e.dataTransfer?.setData('text/plain', el.dataset.slot || '');
    mergeBoard.setDragging(dragFrom);
  });
  mergeSlotsEl.addEventListener('dragend', () => {
    mergeBoard.setDragging(null);
  });
  mergeSlotsEl.addEventListener('dragover', (e) => {
    const el = (e.target as HTMLElement).closest('.slot') as HTMLElement | null;
    if (!el) return;
    e.preventDefault();
    mergeSlotsEl.querySelectorAll('.slot').forEach((s) => s.classList.remove('over'));
    el.classList.add('over');
  });
  mergeSlotsEl.addEventListener('drop', (e) => {
    const el = (e.target as HTMLElement).closest('.slot') as HTMLElement | null;
    if (!el || dragFrom == null) return;
    e.preventDefault();
    mergeBoard.tryMerge(dragFrom, Number(el.dataset.slot));
    dragFrom = null;
    mergeBoard.setDragging(null);
  });
  // Keyboard: Enter selects a slot, Enter on another slot merges.
  mergeSlotsEl.addEventListener('keydown', (e) => {
    const el = (e.target as HTMLElement).closest('.slot') as HTMLElement | null;
    if (!el) return;
    const idx = Number(el.dataset.slot);
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (dragFrom == null || dragFrom === idx) {
        dragFrom = dragFrom === idx ? null : idx;
        mergeSlotsEl.querySelectorAll('.slot').forEach((s) => s.classList.toggle('sel', Number((s as HTMLElement).dataset.slot) === dragFrom));
        mergeBoard.setDragging(dragFrom);
      } else {
        mergeBoard.tryMerge(dragFrom, idx);
        dragFrom = null;
        mergeBoard.setDragging(null);
        mergeSlotsEl.querySelectorAll('.slot').forEach((s) => s.classList.remove('sel'));
      }
    }
  });
  document.getElementById('merge-reset')?.addEventListener('click', () => {
    mergeBoard.reset();
    sound.play('ui');
  });

  /* ---------------- Chapter 2: arsenal ---------------- */
  const arsenalGroup = stage.chapter('arsenal');
  const insName = document.getElementById('ins-name')!;
  const insRole = document.getElementById('ins-role')!;
  const insImage = document.getElementById('ins-image') as HTMLImageElement;
  const insLevelText = document.getElementById('ins-level-text')!;
  const picker = document.getElementById('class-picker')!;
  const insLevels = document.getElementById('ins-levels')!;
  const insPaths = document.getElementById('ins-paths')!;

  const spriteUrl = (id: string, level: number, path: PathId) => {
    const def = TOWERS.find((t) => t.id === id)!;
    const l = Math.max(1, Math.min(MAX_LEVEL, level));
    const p: PathId = l < BRANCH_LEVEL ? 'base' : path;
    const base = `./assets/towers/${def.folder}/${def.folder}-Level-${l}-`;
    if (p === 'base') return base + 'Base.webp';
    const idx = p === 'A' ? 0 : 1;
    return base + `Path-${p}-${def.paths[idx].replace(/ /g, '-')}.webp`;
  };

  const describe = (def: typeof TOWERS[number], level: number, path: PathId) => {
    insName.textContent = def.name;
    insRole.textContent = `${def.role}. ${def.element} element.`;
    insLevelText.textContent = level < BRANCH_LEVEL ? `Level ${level} of ${MAX_LEVEL}` : level < MAX_LEVEL ? `Level ${level} · ${path === 'base' ? 'Base' : def.paths[path === 'A' ? 0 : 1]}` : `Level ${MAX_LEVEL} · ${path === 'base' ? 'Base' : def.paths[path === 'A' ? 0 : 1]}`;
    insImage.src = spriteUrl(def.id, level, path);
    insImage.alt = `${def.name} tower at level ${level}${path === 'base' ? '' : ', ' + def.paths[path === 'A' ? 0 : 1] + ' path'}`;
    picker.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String((b as HTMLElement).dataset.id === def.id)));
    insLevels.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(Number((b as HTMLElement).dataset.level) === level)));
    insPaths.querySelectorAll('button').forEach((b) => {
      const bp = (b as HTMLElement).dataset.path as PathId;
      (b as HTMLButtonElement).disabled = level < BRANCH_LEVEL;
      b.setAttribute('aria-pressed', String(level >= BRANCH_LEVEL && bp === path));
    });
  };

  const arsenal = new Arsenal(sound, (def, level, path) => describe(def, level, path));
  arsenalGroup.add(arsenal.group);
  arsenalGroup.position.set(0, 0, -32);

  TOWERS.forEach((def, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.role = 'tab';
    b.dataset.id = def.id;
    b.setAttribute('aria-selected', String(i === 0));
    b.innerHTML = `<img src="${spriteUrl(def.id, 1, 'base')}" alt="" loading="lazy" decoding="async"><span>${def.name}</span>`;
    b.addEventListener('click', () => arsenal.select(def));
    picker.appendChild(b);
  });
  for (let l = 1; l <= MAX_LEVEL; l++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.level = String(l);
    b.textContent = String(l);
    b.setAttribute('aria-label', `Level ${l}`);
    b.setAttribute('aria-pressed', String(l === 1));
    b.addEventListener('click', () => arsenal.setLevel(l));
    insLevels.appendChild(b);
  }
  (['A', 'B'] as const).forEach((p, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.path = p;
    b.className = 'path-btn';
    b.textContent = `${p === 'A' ? 'Path A' : 'Path B'} · ${TOWERS[0].paths[idx]}`;
    b.addEventListener('click', () => {
      arsenal.select(arsenal.def, arsenal.level, p);
    });
    insPaths.appendChild(b);
  });
  describe(TOWERS[0], 1, 'base');

  // Drag to spin the tower
  const arsenalSection = document.getElementById('arsenal')!;
  const onPointerDown = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest('.arsenal-ui')) return;
    if (e.target !== canvas) return;
    const rect = arsenalSection.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight) return;
    arsenal.beginDrag(e.clientX);
  };
  window.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', (e) => arsenal.drag(e.clientX));
  window.addEventListener('pointerup', () => arsenal.endDrag());
  window.addEventListener('pointercancel', () => arsenal.endDrag());

  /* ---------------- Chapter 3: four worlds ---------------- */
  const worldsGroup = stage.chapter('worlds');
  const legend = document.getElementById('world-legend')!;
  REGIONS.forEach((r, i) => {
    const li = document.createElement('li');
    li.dataset.region = r.id;
    li.innerHTML = `<span class="w-idx">${String(i + 1).padStart(2, '0')}</span>
      <span class="w-name">${r.name}</span>
      <span class="w-arts"><img src="${r.art}" alt="${r.name}" loading="lazy" decoding="async"></span>
      <span class="w-mood">${r.mood}</span>
      <span class="w-levels">${r.levels.map((n) => `<em>${n}</em>`).join('')}</span>`;
    legend.appendChild(li);
  });
  const worlds = new FourWorlds(
    pScale,
    (i) => {
      legend.querySelectorAll('li').forEach((li, k) => li.classList.toggle('on', k === i));
    },
    -25.5,
  );
  worldsGroup.add(worlds.group);
  worlds.group.position.set(0, 0, -52);

  /* ---------------- Chapter 4: defend ---------------- */
  const defendGroup = stage.chapter('defend');
  const dWave = document.getElementById('d-wave')!;
  const dEnemies = document.getElementById('d-enemies')!;
  const dHp = document.getElementById('d-hp')!;
  const defend = new DefenceDemo(sound, (s) => {
    dWave.textContent = String(s.wave);
    dEnemies.textContent = String(s.enemies);
    dHp.textContent = String(s.hp);
  });
  defendGroup.add(defend.group);
  defendGroup.position.set(0, 0, -74);
  defendGroup.rotation.y = 0.08;

  const defendPicker = document.getElementById('defend-picker')!;
  (['archer', 'cannon', 'ice-mage', 'fire-mage'] as const).forEach((id, i) => {
    const def = TOWERS.find((t) => t.id === id)!;
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.id = id;
    b.setAttribute('aria-pressed', String(i === 0));
    b.innerHTML = `<img src="${spriteUrl(id, 1, 'base')}" alt="" loading="lazy" decoding="async"><span>${def.name}</span>`;
    b.addEventListener('click', () => {
      defend.select(id);
      defendPicker.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      sound.play('ui');
    });
    defendPicker.appendChild(b);
  });
  document.getElementById('defend-reset')?.addEventListener('click', () => {
    defend.reset();
    sound.play('stone');
  });

  // Bestiary strip: bosses and regional creatures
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

  // Tap a pad in 3D to place a tower
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, stage.camera);
    const hits = ray.intersectObjects(defend.group.children, true);
    for (const h of hits) {
      let o: THREE.Object3D | null = h.object;
      while (o && o.userData.pad === undefined) o = o.parent;
      if (o && o.userData.pad !== undefined) {
        defend.place(o.userData.pad as number);
        return;
      }
    }
  });

  /* ---------------- Chapter 5: legacy ---------------- */
  const legacyGroup = stage.chapter('legacy');
  const relic = new THREE.Group();
  const relicRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.16, 8, 64),
    new THREE.MeshStandardMaterial({ color: 0xd9a83a, metalness: 0.85, roughness: 0.25, flatShading: true }),
  );
  const relicGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.1, 0),
    new THREE.MeshStandardMaterial({ color: 0x3fa86a, emissive: 0x1a5a34, emissiveIntensity: 0.6, metalness: 0.3, roughness: 0.2, flatShading: true }),
  );
  relic.add(relicRing, relicGem);
  relic.rotation.x = 0.4;
  legacyGroup.add(relic);
  legacyGroup.position.set(0, 1.5, -96);

  /* ---------------- Finale ---------------- */
  const finaleGroup = stage.chapter('finale');
  const finaleTower = new THREE.Group();
  TOWERS.forEach((def, i) => {
    const a = (i / TOWERS.length) * Math.PI * 2;
    const tw = new THREE.Mesh(
      new THREE.ConeGeometry(0.5, 1.6 + i * 0.05, 6),
      new THREE.MeshStandardMaterial({ color: def.color, emissive: def.fx, emissiveIntensity: 0.35, roughness: 0.5, flatShading: true }),
    );
    tw.position.set(Math.cos(a) * 3.4, 0.8, Math.sin(a) * 3.4);
    finaleTower.add(tw);
  });
  const crownGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.9, 0),
    new THREE.MeshStandardMaterial({ color: 0xf5d98a, emissive: 0xd9a83a, emissiveIntensity: 0.8, metalness: 0.8, roughness: 0.2, flatShading: true }),
  );
  crownGem.position.y = 2.2;
  finaleTower.add(crownGem);
  finaleGroup.add(finaleTower);
  finaleGroup.position.set(0, 0, -118);

  /* ---------------- Camera path ---------------- */
  const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const atOf = (id: string, frac = 0.5) => {
    const el = document.getElementById(id);
    if (!el) return 0;
    return clamp((ScrollDriver.offsetOf(el) + el.offsetHeight * frac - window.innerHeight * 0.5) / maxScroll());
  };
  const keys: CamKey[] = [
    { at: 0.0, pos: [0, 7.5, 21], look: [0, 2.6, 0], fov: 42 },
    { at: clamp(atOf('top', 0.6), 0.02, 0.14), pos: [4.8, 4.6, 14.5], look: [0, 2.4, -2], fov: 44 },
    { at: atOf('merge', 0.45), pos: [0, 4.6, -7.5], look: [0, 1.0, -14], fov: 40 },
    { at: atOf('arsenal', 0.45), pos: [0, 3.6, -26.5], look: [0, 1.4, -32], fov: 42 },
    { at: atOf('worlds', 0.5), pos: [0, 7.0, -36], look: [0, 1.6, -52], fov: 46 },
    { at: atOf('defend', 0.5), pos: [-2, 7.0, -62], look: [0, 0.6, -74], fov: 46 },
    { at: atOf('legacy', 0.5), pos: [0, 4.2, -86], look: [0, 1.6, -96], fov: 42 },
    { at: 1.0, pos: [0, 4.0, -104], look: [0, 1.4, -118], fov: 44 },
  ];
  rig.setKeys(keys);

  const refreshKeys = () => {
    keys[1].at = clamp(atOf('top', 0.6), 0.02, 0.14);
    keys[2].at = atOf('merge', 0.45);
    keys[3].at = atOf('arsenal', 0.45);
    keys[4].at = atOf('worlds', 0.5);
    keys[5].at = atOf('defend', 0.5);
    keys[6].at = atOf('legacy', 0.5);
    rig.setKeys(keys);
  };
  window.addEventListener('resize', refreshKeys);

  // Highlight the nav link of the chapter currently in view.
  const navLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('.nav a'));
  const sections = Array.from(document.querySelectorAll<HTMLElement>('main section.beat'));
  const navIo = new IntersectionObserver(
    (entries) => {
      for (const en of entries) {
        const id = en.target.id;
        navLinks.forEach((a) => a.classList.toggle('on', en.isIntersecting && a.getAttribute('href') === '#' + id));
      }
    },
    { rootMargin: '-40% 0px -40% 0px' },
  );
  sections.forEach((s) => navIo.observe(s));

  // Painted backdrop switcher: which painting sits behind the 3D scene.
  const backdropImgs = Array.from(document.querySelectorAll<HTMLImageElement>('.backdrop-img'));
  const setBackdrop = (region: string) => {
    backdropImgs.forEach((img) => img.classList.toggle('is-on', img.dataset.region === region));
  };

  // Slide across the four islands as the Four Worlds chapter scrolls.
  let worldsU = 0;
  let lastRegion = 'hero';
  scroll.on((u) => {
    const section = document.getElementById('worlds');
    if (section) {
      const top = ScrollDriver.offsetOf(section);
      const h = Math.max(1, section.offsetHeight);
      worldsU = clamp((window.scrollY - top + window.innerHeight * 0.5) / h);
      const x = worlds.focusX(worldsU * (REGIONS.length - 1));
      keys[4].pos[0] = x;
      keys[4].look[0] = x;
    }
    // Find the section whose box contains the middle of the viewport and pick
    // its painting. Inside Four Worlds the painting follows the island in view.
    let region = 'hero';
    const mid = window.innerHeight * 0.5;
    for (const s of sections) {
      const rect = s.getBoundingClientRect();
      if (rect.top <= mid && rect.bottom > mid) {
        if (s.dataset.region === 'worlds') {
          const idx = Math.max(0, Math.min(REGIONS.length - 1, Math.round(worldsU * (REGIONS.length - 1))));
          region = REGIONS[idx].id;
        } else {
          region = s.dataset.region || 'hero';
        }
        break;
      }
    }
    if (region !== lastRegion) {
      lastRegion = region;
      setBackdrop(region);
    }
    rig.setScroll(u);
    sound.setDepth(u);
  });

  // Pointer parallax
  if (!caps.touch) {
    window.addEventListener('pointermove', (e) => {
      rig.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    });
  }

  /* ---------------- Chapter activation for the demo ---------------- */
  const defendSection = document.getElementById('defend')!;
  const io = new IntersectionObserver(
    (entries) => {
      for (const en of entries) defend.setActive(en.isIntersecting);
    },
    { threshold: 0.35 },
  );
  io.observe(defendSection);

  /* ---------------- Frame loop ---------------- */
  stage.onUpdate((t, dt) => {
    rig.update(dt);
    kingdom.update(t);
    mergeBoard.update(t, dt, stage.camera);
    arsenal.update(t, dt, stage.camera);
    worlds.update(t, worldsU);
    defend.update(t, dt, stage.camera);
    relic.rotation.y = t * 0.4;
    relicGem.rotation.y = t * 0.6;
    finaleTower.rotation.y = t * 0.25;
    crownGem.rotation.y = t * 0.8;
    crownGem.position.y = 2.2 + Math.sin(t * 1.4) * 0.12;
    mergeGroup.position.y = Math.sin(t * 0.7) * 0.04;
  });

  if (reducedMotion) {
    stage.onUpdate(() => {
      kingdom.group.rotation.y = 0;
    });
  }

  stage.start();
  boot?.setAttribute('hidden', '');
  document.body.classList.add('ready');

  // Mute control
  const muteBtn = document.getElementById('mute')!;
  muteBtn.addEventListener('click', async () => {
    const on = await sound.toggle();
    muteBtn.setAttribute('aria-pressed', String(on));
    muteBtn.classList.toggle('is-on', on);
    muteBtn.title = on ? 'Sound on: environment and interactions only' : 'Sound is off until you enable it';
  });
}

/* ------------------------------------------------------------------ */
/* Go                                                                  */
/* ------------------------------------------------------------------ */

if (!caps.webgl || caps.saveData) {
  showFallback();
} else {
  requestAnimationFrame(() => {
    try {
      start();
    } catch (err) {
      console.error('3D scene failed to start', err);
      showFallback();
    }
  });
}
