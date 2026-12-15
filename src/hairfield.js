import {
  ACESFilmicToneMapping, Color, DirectionalLight, Fog, HemisphereLight,
  InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PerspectiveCamera,
  Plane, PlaneGeometry, Raycaster, Scene, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { TYPES } from './types.js';
import { strandGeometry } from './hairshape.js';

// Colours come from CSS tokens so the page and the field share one palette.
// They are written in OKLCH, which three.js cannot read, so a one-pixel canvas turns them into RGB.
const pixel = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
pixel.canvas.width = pixel.canvas.height = 1;
function token(name) {
  pixel.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  pixel.fillRect(0, 0, 1, 1);
  const [r, g, b] = pixel.getImageData(0, 0, 1, 1).data;
  return `rgb(${r}, ${g}, ${b})`;
}

export function createHairField(container, { reducedMotion = false, eventTarget = container, type: first = '1a' } = {}) {
  const small = window.matchMedia('(max-width: 40rem)').matches;

  let renderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch {
    return null; // No WebGL: the hero keeps its dark blue ground.
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 2));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);

  const ground = new Color(token('--field-ground'));
  const scene = new Scene();
  scene.background = ground;
  scene.fog = new Fog(ground, 6, 17);

  const camera = new PerspectiveCamera(36, 1, 0.1, 60);
  const target = new Vector3(0, 0.2, 0);
  const camBase = new Vector3();
  const camLook = new Vector3();

  // Soft light: a blue sky dome over a navy floor, a gentle key, a cool rim from behind.
  const sky = new HemisphereLight(new Color(token('--field-sky')), new Color(token('--field-shade')), 0.8);
  scene.add(sky);
  const key = new DirectionalLight(new Color(token('--field-key')), 1.15);
  key.position.set(-4, 7, 5);
  scene.add(key);
  const rim = new DirectionalLight(new Color(token('--field-tip')), 0.8);
  rim.position.set(2, 3, -7);
  scene.add(rim);

  const floor = new Mesh(
    new PlaneGeometry(80, 80),
    new MeshStandardMaterial({ color: new Color(token('--field-floor')), roughness: 1 }),
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  // Everything below changes with the hair type: the strand itself, how many there are and where they stand.
  let type = TYPES[first];
  let height = type.len;
  let count = 0;
  let baseX, baseZ, bend, vel, rest, bendAttr, mesh;

  const material = new MeshStandardMaterial({
    color: new Color(token('--field-hair')),
    roughness: 0.38,
    metalness: 0.05,
  });
  const uniforms = {
    uTime: { value: 0 },
    uSway: { value: reducedMotion ? 0 : 1 },
    uHeight: { value: height },
    uGrow: { value: 0 },
    uRoot: { value: new Color(token('--field-root')) },
    uTip: { value: new Color(token('--field-tip')) },
    uHot: { value: new Color(token('--field-hot')) },
    uPointer: { value: new Vector2(0, 0) },
    uPointerAmt: { value: 0 },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec2 aBend;
        attribute float aTint;
        uniform float uTime;
        uniform float uSway;
        uniform float uHeight;
        uniform float uGrow;
        varying float vH;
        varying float vTint;
        varying vec2 vIp;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float h = clamp(position.y / uHeight, 0.0, 1.0);
        float k = h * h;
        vec2 ip = instanceMatrix[3].xz;
        // Strands rise out of the scalp in a ripple from the front when a type loads.
        float g = smoothstep(0.0, 1.0, clamp(uGrow * 1.7 - (6.0 - ip.y) * 0.04, 0.0, 1.0));
        transformed *= vec3(mix(0.4, 1.0, g), g, mix(0.4, 1.0, g));
        // A slow wave rolls across the field, with a little per-follicle drift.
        float wave = sin(uTime * 0.9 - (ip.x * 0.35 + ip.y * 0.55));
        vec2 sway = uSway * vec2(
          0.07 * wave + 0.025 * sin(uTime * 1.7 + ip.x * 2.1),
          0.05 * wave + 0.025 * cos(uTime * 1.3 + ip.y * 1.9));
        vec2 b = aBend + sway;
        // Each strand is turned a random way round, so undo that turn before bending.
        vec2 ax = normalize(instanceMatrix[0].xz);
        vec2 az = normalize(instanceMatrix[2].xz);
        transformed.xz += vec2(dot(ax, b), dot(az, b)) * k * uHeight * g;
        transformed.y -= dot(b, b) * k * uHeight * 0.45 * g;
        vH = h;
        vTint = aTint;
        vIp = ip;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec3 uRoot;
        uniform vec3 uTip;
        uniform vec3 uHot;
        uniform vec2 uPointer;
        uniform float uPointerAmt;
        uniform float uTime;
        varying float vH;
        varying float vTint;
        varying vec2 vIp;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb = mix(uRoot, diffuseColor.rgb * vTint, smoothstep(0.0, 0.85, vH));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float fres = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.6);
        float tip = smoothstep(0.6, 1.0, vH);
        float pulse = 0.5 + 0.5 * sin(uTime * 0.9 - (vIp.x * 0.35 + vIp.y * 0.55));
        totalEmissiveRadiance += uTip * (fres * (0.06 + 0.22 * vH) + tip * (0.05 + 0.08 * pulse));
        vec2 dp = vIp - uPointer;
        float near = exp(-dot(dp, dp) * 0.9) * uPointerAmt;
        totalEmissiveRadiance += uHot * near * (0.12 + 0.55 * tip + 0.3 * fres);`);
  };

  function plant() {
    if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh.dispose(); }
    const geometry = strandGeometry(type, small);
    const spacing = type.gap * (small ? 1.12 : 1);
    const cols = Math.floor((small ? 10 : 24) / spacing);
    const rows = Math.floor((small ? 14 : 15) / spacing);
    count = cols * rows;
    baseX = new Float32Array(count);
    baseZ = new Float32Array(count);
    bend = new Float32Array(count * 2);
    vel = new Float32Array(count * 2);
    const tint = new Float32Array(count);
    mesh = new InstancedMesh(geometry, material, count);
    const m = new Matrix4();
    const turn = new Matrix4();
    let i = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++, i++) {
        const x = (c - cols / 2) * spacing + (Math.random() - 0.5) * spacing * 0.8 + (r % 2) * spacing * 0.5;
        const z = (r - rows / 2) * spacing + (Math.random() - 0.5) * spacing * 0.8 - 2.5;
        const w = 0.85 + Math.random() * 0.3;
        // Waves mostly share a direction, as they do on a head. Curls and coils face every way.
        turn.makeRotationY(type.kind === 'wave' ? (Math.random() - 0.5) * 0.9 : Math.random() * Math.PI * 2);
        m.makeScale(w, 0.78 + Math.random() * 0.44, w).premultiply(turn).setPosition(x, 0, z);
        mesh.setMatrixAt(i, m);
        baseX[i] = x;
        baseZ[i] = z;
        tint[i] = 0.75 + Math.random() * 0.45;
        // Straight hair falls one way; coils grow outward in every direction.
        const way = type.name === 'Coily' ? Math.random() * Math.PI * 2 : 0.6 + (Math.random() - 0.5) * 0.8;
        bend[i * 2] = Math.cos(way) * type.lean + (Math.random() - 0.5) * 0.12;
        bend[i * 2 + 1] = Math.sin(way) * type.lean + (Math.random() - 0.5) * 0.12;
      }
    }
    rest = bend.slice(); // each strand's own lean, which it settles back to
    bendAttr = new InstancedBufferAttribute(bend, 2);
    bendAttr.setUsage(35048); // DynamicDrawUsage
    geometry.setAttribute('aBend', bendAttr);
    geometry.setAttribute('aTint', new InstancedBufferAttribute(tint, 1));
    mesh.frustumCulled = false;
    scene.add(mesh);
  }

  function paint() {
    ground.set(token('--field-ground'));
    scene.background.copy(ground);
    scene.fog.color.copy(ground);
    sky.color.set(token('--field-sky'));
    sky.groundColor.set(token('--field-shade'));
    key.color.set(token('--field-key'));
    rim.color.set(token('--field-tip'));
    floor.material.color.set(token('--field-floor'));
    material.color.set(token('--field-hair'));
    uniforms.uRoot.value.set(token('--field-root'));
    uniforms.uTip.value.set(token('--field-tip'));
    uniforms.uHot.value.set(token('--field-hot'));
  }

  // Pointer, projected onto the plane at mid-follicle height.
  const raycaster = new Raycaster();
  const ndc = new Vector2();
  const look = new Vector2(); // eased pointer in screen space, for the camera drift
  const lookTarget = new Vector2();
  const plane = new Plane(new Vector3(0, 1, 0), -0.4);
  const hit = new Vector3();
  let scrollEase = 0;
  const pointer = { x: 0, z: 0, tx: 0, tz: 0, vx: 0, vz: 0, active: false, seen: false, amt: 0 };

  // A finger that is scrolling should not comb the hair. Wait a moment: if the page starts to scroll, the browser cancels the touch.
  let pressed = 0;
  function onPointer(e) {
    if (e.pointerType === 'touch' && e.type === 'pointerdown') { clearTimeout(pressed); pressed = setTimeout(() => part(e), 130); return; }
    part(e);
  }
  function part(e) {
    const rect = renderer.domElement.getBoundingClientRect();
    if (e.target.closest && e.target.closest('.nav, .search-results')) return;
    ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    lookTarget.copy(ndc);
    raycaster.setFromCamera(ndc, camera);
    if (!raycaster.ray.intersectPlane(plane, hit)) return;
    if (!pointer.seen) { pointer.x = hit.x; pointer.z = hit.z; pointer.seen = true; }
    pointer.tx = hit.x;
    pointer.tz = hit.z;
    pointer.active = true;
  }
  function onLeave() { clearTimeout(pressed); pointer.active = false; pointer.seen = false; lookTarget.set(0, 0); }

  if (!reducedMotion) {
    eventTarget.addEventListener('pointermove', onPointer, { passive: true });
    eventTarget.addEventListener('pointerdown', onPointer, { passive: true });
    eventTarget.addEventListener('pointerleave', onLeave);
    eventTarget.addEventListener('pointercancel', onLeave);
  }

  let lastW = 0, lastH = 0;
  function fit() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    // the phone's address bar sliding in and out is not a real resize
    if (small && w === lastW && Math.abs(h - lastH) < 180) return;
    lastW = w; lastH = h;
    renderer.setSize(w, h, false);
    const aspect = w / h;
    camera.aspect = aspect;
    camera.fov = aspect < 1 ? 50 : 36;
    const dist = aspect < 1 ? 8.6 : 7.2;
    camBase.set(0, dist * 0.6, dist * 0.82);
    camera.position.copy(camBase);
    camLook.copy(target);
    camera.lookAt(camLook);
    camera.updateProjectionMatrix();
    render();
  }

  const RADIUS = small ? 1.5 : 1.9;
  const STRENGTH = 0.85;
  const K = 48; // spring stiffness
  const C = 7.5; // damping: a soft overshoot, then it settles

  function step(dt) {
    // Ease the pointer so a fast flick sweeps rather than jumps.
    const px = pointer.x;
    const pz = pointer.z;
    const ease = Math.min(1, dt * 12);
    pointer.x += (pointer.tx - pointer.x) * ease;
    pointer.z += (pointer.tz - pointer.z) * ease;
    pointer.vx = (pointer.x - px) / dt;
    pointer.vz = (pointer.z - pz) / dt;
    pointer.amt += ((pointer.active ? 1 : 0) - pointer.amt) * Math.min(1, dt * 4);

    const r2 = RADIUS * RADIUS;
    for (let n = 0; n < count; n++) {
      const j = n * 2;
      let tx = rest[j];
      let tz = rest[j + 1];
      if (pointer.active) {
        const dx = baseX[n] - pointer.x;
        const dz = baseZ[n] - pointer.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < r2) {
          const d = Math.sqrt(d2) + 1e-4;
          let f = 1 - d / RADIUS;
          f = f * f * (3 - 2 * f); // smoothstep falloff: no hard edge to the parting
          tx += (dx / d) * f * STRENGTH + pointer.vx * f * 0.03;
          tz += (dz / d) * f * STRENGTH + pointer.vz * f * 0.03;
        }
      }
      vel[j] += ((tx - bend[j]) * K - vel[j] * C) * dt;
      vel[j + 1] += ((tz - bend[j + 1]) * K - vel[j + 1] * C) * dt;
      bend[j] += vel[j] * dt;
      bend[j + 1] += vel[j + 1] * dt;
      const mag = Math.hypot(bend[j], bend[j + 1]);
      if (mag > 1.1) { bend[j] *= 1.1 / mag; bend[j + 1] *= 1.1 / mag; }
    }
    bendAttr.needsUpdate = true;

    uniforms.uPointer.value.set(pointer.x, pointer.z);
    uniforms.uPointerAmt.value = pointer.amt;

    // The camera drifts a little toward the pointer, like leaning in.
    look.x += (lookTarget.x - look.x) * Math.min(1, dt * 2.5);
    look.y += (lookTarget.y - look.y) * Math.min(1, dt * 2.5);
    // As the page scrolls, the camera glides forward and lower over the field.
    const max = document.documentElement.scrollHeight - (lastH || window.innerHeight);
    const prog = max > 0 ? Math.min(1, window.scrollY / max) : 0;
    scrollEase += (prog - scrollEase) * Math.min(1, dt * 3);
    camera.position.set(camBase.x + look.x * 0.45, camBase.y + look.y * 0.2 - scrollEase * 1.4, camBase.z - scrollEase * 3.2);
    camLook.set(target.x + look.x * 0.25, target.y, target.z - look.y * 0.2 - scrollEase * 3.6);
    camera.lookAt(camLook);
  }

  function render() { renderer.render(scene, camera); }

  let visible = false;
  let raf = 0;
  let last = 0;
  let time = 0;
  let grown = false;

  function frame(now) {
    raf = 0;
    // Fixed small steps keep the springs stable on slow frames.
    const elapsed = Math.min(0.1, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    time += elapsed;
    uniforms.uTime.value = time;
    if (grown && uniforms.uGrow.value < 1) uniforms.uGrow.value = Math.min(1, uniforms.uGrow.value + elapsed / 1.5);
    const steps = Math.min(6, Math.ceil(elapsed / (1 / 60)));
    for (let s = 0; s < steps; s++) step(elapsed / steps);
    render();
    if (visible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function wake() {
    if (reducedMotion || raf || !visible || document.hidden) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  // Swap in another hair type. It stays at the roots until grow() is called, so a loading screen can cover the work.
  function setType(id) {
    type = TYPES[id];
    height = type.len;
    uniforms.uHeight.value = height;
    uniforms.uGrow.value = reducedMotion ? 1 : 0;
    grown = false;
    paint();
    plant();
    render();
  }
  function grow() { grown = true; wake(); }

  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
  });
  io.observe(container);
  document.addEventListener('visibilitychange', wake);
  setType(first);
  grow();
  new ResizeObserver(fit).observe(container);
  fit();
  container.classList.add('is-live'); // the canvas fades in via @starting-style in page.css
  if (import.meta.env.DEV) window.__hairfield = { pointer, get count() { return count; }, info: renderer.info, finish: () => { uniforms.uGrow.value = 1; grown = true; step(1 / 60); render(); } };

  return { setType, grow };
}
