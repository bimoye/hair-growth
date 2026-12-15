import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { initSearch } from './search.js';
import { TYPES, DEFAULT, label, drawing, content } from './types.js';

// Reduced-motion handling is switched off on purpose, at the owner's request: every effect
// always runs. To respect the system setting again, use:
//   window.matchMedia('(prefers-reduced-motion: reduce)').matches
const reduced = false;

// Smooth scrolling, eased.
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.085, smoothWheel: true, anchors: { offset: -88 } });
  const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);

  // The hero copy eases out and the page scrim deepens over the field as you read on.
  const heroEl = document.getElementById('hero');
  if (heroEl) {
    // set on the two things that use it, not the whole page, so phones do not restyle everything on every scroll step
    const parts = [heroEl, document.querySelector('.page-scrim')];
    let shown = '';
    lenis.on('scroll', ({ scroll }) => {
      const p = Math.min(1, Math.max(0, scroll / (heroEl.offsetHeight * 0.7)));
      const v = p.toFixed(2);
      if (v !== shown) { shown = v; parts.forEach((el) => el.style.setProperty('--hero-p', v)); }
    });
  }
}

// Search glides to the match with the same easing as the page scroll.
initSearch({
  scrollTo: (el) => {
    if (lenis) lenis.scrollTo(el, { offset: -120, duration: 1.4, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else el.scrollIntoView({ block: 'center' });
  },
});

// ---------- hair types ----------
const rootEl = document.documentElement;
const asked = new URLSearchParams(location.search).get('type')?.toLowerCase();
let current = TYPES[asked] ? asked : DEFAULT;
let hair = null; // the 3D field, once it has loaded
let busy = false;
let queued = null;

const loader = document.getElementById('loader');
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const painted = () => new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(done)); setTimeout(done, 120); });

function mark(id) {
  document.querySelectorAll('[data-family]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.family === id[0])));
  document.querySelectorAll('[data-letter]').forEach((b) => {
    b.textContent = label(id[0] + b.dataset.letter);
    b.setAttribute('aria-pressed', String(b.dataset.letter === id[1]));
  });
  document.querySelectorAll('[data-type]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.type === id)));
}
function dress(id) {
  rootEl.style.setProperty('--h', TYPES[id].hue);
  document.querySelector('meta[name="theme-color"]').content = `oklch(23% 0.07 ${TYPES[id].hue})`;
  const words = content(id);
  document.querySelectorAll('[data-fill]').forEach((el) => { if (el.dataset.fill !== 'chart') el.innerHTML = words[el.dataset.fill]; });
  mark(id);
  document.dispatchEvent(new CustomEvent('hairtype', { detail: id }));
}

async function switchTo(id) {
  if (!TYPES[id]) return;
  if (busy) { queued = id; return; }
  if (id === current) return;
  busy = true;
  current = id;
  mark(id); // the buttons answer at once
  loader.style.setProperty('--next-h', TYPES[id].hue);
  document.getElementById('loader-path').setAttribute('d', drawing(id, 120, 240));
  document.getElementById('loader-label').textContent = `${label(id)} ${TYPES[id].name.toLowerCase()}`;
  loader.hidden = false;
  void loader.offsetWidth; // start the fade from clear
  loader.classList.add('is-on');
  const shown = wait(1150); // long enough to see the strand draw, even when the hair is ready sooner
  await wait(380); // fully covered before anything behind it changes

  // Hold the reader's place: whatever sits at the top of the screen stays there when the text changes length.
  const spot = [...document.querySelectorAll('main > section')].find((el) => el.getBoundingClientRect().bottom > 120);
  const before = spot?.getBoundingClientRect().top;
  dress(id);
  const shift = spot ? spot.getBoundingClientRect().top - before : 0;
  if (Math.abs(shift) > 1) { if (lenis) lenis.scrollTo(window.scrollY + shift, { immediate: true, force: true }); else window.scrollBy(0, shift); }
  const url = new URL(location.href);
  if (id === DEFAULT) url.searchParams.delete('type'); else url.searchParams.set('type', id);
  history.replaceState(null, '', url);

  await painted();
  hair?.setType(id);
  await painted();
  await shown;
  loader.classList.remove('is-on');
  hair?.grow();
  document.getElementById('type-status').textContent = `Now showing type ${label(id)}, ${TYPES[id].name.toLowerCase()} hair.`;
  await wait(380);
  loader.hidden = true;
  busy = false;
  if (queued && queued !== current) { const next = queued; queued = null; switchTo(next); } else queued = null;
}

if (current !== DEFAULT) dress(current); else mark(current);
document.querySelector('.dock').hidden = false;
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-type], [data-family], [data-letter]');
  if (!b) return;
  const at = queued || current;
  switchTo(b.dataset.type || (b.dataset.family ? b.dataset.family + at[1] : at[0] + b.dataset.letter));
});

const field = document.getElementById('field');
// Three.js loads after the page text, so the words never wait on WebGL.
if (field) {
  import('./hairfield.js').then(({ createHairField }) => {
    const first = current;
    hair = createHairField(field, { reducedMotion: reduced, eventTarget: rootEl, type: first });
    if (hair && current !== first && !busy) { hair.setType(current); hair.grow(); }
  });
}

// One reveal: section heads fade up once. Visible by default without JS.
if (!reduced && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('js-reveal');
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }
  }, { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
}

// The hint speaks to touch or pointer.
const hint = document.getElementById('field-hint');
if (hint && window.matchMedia('(hover: none)').matches) hint.textContent = 'Touch the field to part the hair.';
