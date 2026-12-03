import {
  CapsuleGeometry, Color, DirectionalLight, Fog, HemisphereLight, InstancedBufferAttribute,
  InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PerspectiveCamera, Plane, PlaneGeometry,
  Raycaster, Scene, Vector2, Vector3, WebGLRenderer,
} from 'three';

// Colours come from CSS tokens so the page and the field share one palette.
const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export function createHairField(container, { reducedMotion = false } = {}) {
  const small = window.matchMedia('(max-width: 40rem)').matches;

  let renderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch {
    return null; // No WebGL: the panel keeps its dark blue ground.
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 2));
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);

  const ground = new Color(token('--field-ground'));
  const scene = new Scene();
  scene.background = ground;
  scene.fog = new Fog(ground, 6.5, 16);

  const camera = new PerspectiveCamera(34, 1, 0.1, 60);
  const target = new Vector3(0, 0, 0.6);

  // Soft light: a blue sky dome over a navy floor, one gentle key light, one cool rim.
  scene.add(new HemisphereLight(new Color(token('--field-sky')), new Color(token('--field-shade')), 1.15));
  const key = new DirectionalLight(new Color(token('--field-key')), 1.35);
  key.position.set(-4, 7, 5);
  scene.add(key);
  const rim = new DirectionalLight(new Color(token('--field-sky')), 0.7);
  rim.position.set(3, 3, -6);
  scene.add(rim);

  const floor = new Mesh(
    new PlaneGeometry(60, 60),
    new MeshStandardMaterial({ color: new Color(token('--field-floor')), roughness: 1 }),
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  // Thick, stubby follicles: a short capsule, base at y = 0.
  const radius = 0.13;
  const length = 0.22;
  const height = length + radius * 2;
  const geometry = new CapsuleGeometry(radius, length, 4, 12);
  geometry.translate(0, height / 2, 0);

  const spacing = small ? 0.36 : 0.33;
  const width = small ? 12 : 22;
  const depth = small ? 15 : 14;
  const cols = Math.floor(width / spacing);
  const rows = Math.floor(depth / spacing);
  const count = cols * rows;

  const baseX = new Float32Array(count);
  const baseZ = new Float32Array(count);
  const bend = new Float32Array(count * 2);
  const vel = new Float32Array(count * 2);
  const tint = new Float32Array(count);

  const material = new MeshStandardMaterial({
    color: new Color(token('--field-hair')),
    roughness: 0.5,
    metalness: 0,
  });
  const uniforms = {
    uTime: { value: 0 },
    uSway: { value: reducedMotion ? 0 : 1 },
    uHeight: { value: height },
    uRoot: { value: new Color(token('--field-root')) },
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
        varying float vH;
        varying float vTint;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float h = clamp(position.y / uHeight, 0.0, 1.0);
        float k = h * h;
        vec2 ip = instanceMatrix[3].xz;
        vec2 sway = uSway * 0.05 * vec2(
          sin(uTime * 0.8 + ip.x * 0.55 + ip.y * 0.35),
          cos(uTime * 0.65 + ip.y * 0.5 - ip.x * 0.2));
        vec2 b = aBend + sway;
        transformed.xz += b * k * uHeight;
        transformed.y -= dot(b, b) * k * uHeight * 0.45;
        vH = h;
        vTint = aTint;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec3 uRoot;
        varying float vH;
        varying float vTint;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb = mix(uRoot, diffuseColor.rgb * vTint, smoothstep(0.05, 0.95, vH));`);
  };

  const mesh = new InstancedMesh(geometry, material, count);
  const m = new Matrix4();
  let i = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++, i++) {
      const x = (c - cols / 2) * spacing + (Math.random() - 0.5) * spacing * 0.55 + (r % 2) * spacing * 0.5;
      const z = (r - rows / 2) * spacing + (Math.random() - 0.5) * spacing * 0.55 - 2;
      const s = 0.85 + Math.random() * 0.3;
      const sy = 0.8 + Math.random() * 0.45;
      m.makeScale(s, sy, s).setPosition(x, 0, z);
      mesh.setMatrixAt(i, m);
      baseX[i] = x;
      baseZ[i] = z;
      tint[i] = 0.82 + Math.random() * 0.3;
      bend[i * 2] = (Math.random() - 0.5) * 0.08;
      bend[i * 2 + 1] = (Math.random() - 0.5) * 0.08;
    }
  }
  const rest = bend.slice(); // each follicle's own slight lean, which it settles back to
  const bendAttr = new InstancedBufferAttribute(bend, 2);
  bendAttr.setUsage(35048); // DynamicDrawUsage
  geometry.setAttribute('aBend', bendAttr);
  geometry.setAttribute('aTint', new InstancedBufferAttribute(tint, 1));
  mesh.frustumCulled = false;
  scene.add(mesh);

  // Pointer, projected onto the plane at mid-follicle height.
  const raycaster = new Raycaster();
  const ndc = new Vector2();
  const plane = new Plane(new Vector3(0, 1, 0), -height * 0.5);
  const hit = new Vector3();
  const pointer = { x: 0, z: 0, tx: 0, tz: 0, vx: 0, vz: 0, active: false, seen: false };

  function onPointer(e) {
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    if (!raycaster.ray.intersectPlane(plane, hit)) return;
    if (!pointer.seen) { pointer.x = hit.x; pointer.z = hit.z; pointer.seen = true; }
    pointer.tx = hit.x;
    pointer.tz = hit.z;
    pointer.active = true;
    wake();
  }
  function onLeave() { pointer.active = false; pointer.seen = false; wake(); }

  if (!reducedMotion) {
    container.addEventListener('pointermove', onPointer, { passive: true });
    container.addEventListener('pointerdown', onPointer, { passive: true });
    container.addEventListener('pointerleave', onLeave);
    container.addEventListener('pointercancel', onLeave);
  }

  function fit() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const aspect = w / h;
    camera.aspect = aspect;
    camera.fov = aspect < 1 ? 46 : 34;
    const dist = aspect < 1 ? 8.2 : 7.4;
    camera.position.set(0, dist * 0.62, dist * 0.8);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    render();
  }

  const RADIUS = small ? 1.4 : 1.8;
  const STRENGTH = 1;
  const K = 55; // spring stiffness
  const C = 6.5; // damping: a little overshoot, then it settles

  function step(dt) {
    // Ease the pointer so a fast flick sweeps rather than jumps.
    const px = pointer.x;
    const pz = pointer.z;
    pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 14);
    pointer.z += (pointer.tz - pointer.z) * Math.min(1, dt * 14);
    pointer.vx = (pointer.x - px) / dt;
    pointer.vz = (pointer.z - pz) / dt;

    let energy = 0;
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
          f = f * f;
          tx += (dx / d) * f * STRENGTH + pointer.vx * f * 0.04;
          tz += (dz / d) * f * STRENGTH + pointer.vz * f * 0.04;
        }
      }
      let ax = (tx - bend[j]) * K - vel[j] * C;
      let az = (tz - bend[j + 1]) * K - vel[j + 1] * C;
      vel[j] += ax * dt;
      vel[j + 1] += az * dt;
      bend[j] += vel[j] * dt;
      bend[j + 1] += vel[j + 1] * dt;
      const mag = Math.hypot(bend[j], bend[j + 1]);
      if (mag > 1) { bend[j] /= mag; bend[j + 1] /= mag; }
      energy += Math.abs(vel[j]) + Math.abs(vel[j + 1]) + Math.abs(tx - bend[j]) + Math.abs(tz - bend[j + 1]);
    }
    bendAttr.needsUpdate = true;
    return energy;
  }

  function render() { renderer.render(scene, camera); }

  let visible = false;
  let raf = 0;
  let last = 0;
  let time = 0;

  function frame(now) {
    raf = 0;
    // Fixed small steps keep the springs stable on slow frames.
    const elapsed = Math.min(0.1, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    time += elapsed;
    uniforms.uTime.value = time;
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

  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
  });
  io.observe(container);
  document.addEventListener('visibilitychange', wake);
  new ResizeObserver(fit).observe(container);
  fit();
  container.classList.add('is-live');
  if (import.meta.env.DEV) window.__hairfield = { bend, rest, pointer, count, tick: (dt) => { step(dt); render(); renderer.getContext().finish(); } };

  return { renderer };
}
