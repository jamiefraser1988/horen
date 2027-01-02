// owl3d.js - jamie's 3D Horen on a web page: he waves hello, looks at your mouse, and blinks out of the way if the PC can't show him. (Claude, 2 Jan 2027)
// <div data-owl="owl.glb"> whatever stands there now </div>  - what's inside stays until he's really on the screen.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export async function standOwl(box) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  gl.setPixelRatio(Math.min(devicePixelRatio, 2));
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = .86;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 20);
  scene.environment = new THREE.PMREMGenerator(gl).fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .42;
  const sun = new THREE.DirectionalLight(0xfff2dd, 2.0); sun.position.set(-2, 3, 3); scene.add(sun);
  const rim = new THREE.DirectionalLight(0x8fd0e0, 1.6); rim.position.set(2.5, 1.5, -2); scene.add(rim);
  const owl = (await new GLTFLoader().loadAsync(box.dataset.owl)).scene, turn = new THREE.Group(); turn.add(owl); scene.add(turn);
  const b = new THREE.Box3().setFromObject(owl), mid = b.getCenter(new THREE.Vector3()), size = b.getSize(new THREE.Vector3());
  owl.position.x -= mid.x * .55;                                   // the raised wing makes him wide on one side, so he isn't stood dead centre
  const wing = owl.getObjectByName('Waving_wing'), side = Math.sign(wing.position.x) || 1;
  const fit = () => {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    gl.setSize(w, h, false); cam.aspect = w / h;
    const need = Math.max(size.y * 1.12, size.x * 1.16 / cam.aspect), far = need / 2 / Math.tan(cam.fov * Math.PI / 360) + size.z / 2;
    cam.position.set(0, mid.y + .18, far); cam.lookAt(0, mid.y, 0); cam.updateProjectionMatrix();
  };
  let wantY = 0, wantX = 0, waveAt = -9, last = 0, seen = true, t0 = performance.now();
  const wave = () => { waveAt = (performance.now() - t0) / 1000; };
  const draw = now => {
    const t = (now - t0) / 1000, dt = Math.min(.05, t - last); last = t;
    const k = 1 - Math.exp(-dt * 5); turn.rotation.y += (wantY - turn.rotation.y) * k; turn.rotation.x += (wantX - turn.rotation.x) * k;
    const w = t - waveAt, on = w < 2.6 ? Math.sin(Math.min(1, w / .35) * Math.PI / 2) * Math.min(1, (2.6 - w) / .5) : 0;
    wing.rotation.z = side * (on * Math.sin(w * 9.5) * .26 + Math.sin(t * 1.4) * .015);
    turn.rotation.z = on * Math.sin(w * 9.5 + .6) * .02; turn.scale.y = 1 + Math.sin(t * 1.8) * .004;
    gl.render(scene, cam);
  };
  fit(); new ResizeObserver(() => { fit(); if (still) gl.render(scene, cam); }).observe(box);
  gl.domElement.style.cssText = 'display:block;width:100%;height:100%;cursor:pointer'; gl.domElement.setAttribute('aria-hidden', 'true');
  for (const c of [...box.children]) c.hidden = true, c.style.display = 'none';
  box.append(gl.domElement);
  if (still) { gl.render(scene, cam); return; }
  addEventListener('pointermove', e => { const r = box.getBoundingClientRect(), x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2); wantY = Math.max(-.6, Math.min(.6, x / 900)); wantX = Math.max(-.18, Math.min(.22, y / 1600)); }, { passive: true });
  box.addEventListener('click', wave); setTimeout(wave, 700);
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !seen) { last = (performance.now() - t0) / 1000; } seen = e.isIntersecting; gl.setAnimationLoop(seen ? draw : null); }).observe(box);
  gl.setAnimationLoop(draw);
  box.dataset.ready = '1'; window.__owl = { wave, turn, wing };
}
for (const box of document.querySelectorAll('[data-owl]')) standOwl(box).catch(e => console.warn('the 3D owl could not stand up, the flat one stays:', e));
