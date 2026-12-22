import * as THREE from 'three';
import { Arsenal } from './sections/arsenal';
import { DefenceDemo } from './sections/defend';
import type { SoundBed } from './core/audio';

function stage(
  host: HTMLElement,
  width: number,
  height: number,
  elevation: number,
  target: number,
) {
  const canvas =
    host.querySelector('canvas') ?? document.createElement('canvas');
  if (!canvas.getContext('webgl2', { alpha: true, antialias: true }))
    throw Error('No WebGL2');
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  host.prepend(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  camera.position.set(0, target + elevation, 20);
  camera.lookAt(0, target, 0);
  const sun = new THREE.DirectionalLight(0xffefd0, 2);
  sun.position.set(5, 9, 4);
  scene.add(new THREE.HemisphereLight(0xfff7ee, 0x99bfaa, 2), sun);
  new ResizeObserver(() => {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setSize(w, h, false);
    const u = Math.max(width / w, height / h) / 2;
    Object.assign(camera, {
      left: -w * u,
      right: w * u,
      top: h * u,
      bottom: -h * u,
    });
    camera.updateProjectionMatrix();
  }).observe(host);
  function run(group: THREE.Group, update: (t: number, dt: number) => void) {
    scene.add(group);
    let frame = 0,
      last = 0,
      time = 0;
    function tick(now: number) {
      frame = requestAnimationFrame(tick);
      if (now - last < 32) return;
      const dt = Math.min((now - last) / 1000, 0.06);
      last = now;
      time += dt;
      update(time, dt);
      renderer.render(scene, camera);
    }
    new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) frame = requestAnimationFrame(tick);
      host.classList.toggle('ready', entry.isIntersecting);
    }).observe(host);
    canvas.addEventListener('webglcontextlost', () => {
      cancelAnimationFrame(frame);
      host.classList.remove('ready');
    });
  }
  return { canvas, camera, run };
}
export function display(host: HTMLElement, sound: SoundBed) {
  const { canvas, camera, run } = stage(host, 3.45, 3.05, 5, 1.05);
  const model = new Arsenal(sound, () => {});
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    model.beginDrag(e.clientX);
  };
  canvas.onpointermove = (e) => model.drag(e.clientX);
  canvas.onlostpointercapture = () => model.endDrag();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  run(model.group, (t, dt) =>
    model.update(motion.matches ? 0 : t, motion.matches ? 0 : dt, camera),
  );

  return model;
}
export function demo(
  host: HTMLElement,
  sound: SoundBed,
  stats: ConstructorParameters<typeof DefenceDemo>[1],
) {
  const { run, camera } = stage(host, 26, 10, 21, 0.1);
  const game = new DefenceDemo(sound, stats);
  game.setActive(true);
  run(game.group, (t, dt) => game.update(t, dt, camera));
  return game;
}
