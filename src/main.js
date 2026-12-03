import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { initSearch } from './search.js';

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
    const root = document.documentElement;
    lenis.on('scroll', ({ scroll }) => {
      const p = Math.min(1, Math.max(0, scroll / (heroEl.offsetHeight * 0.7)));
      root.style.setProperty('--hero-p', p.toFixed(3));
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

const field = document.getElementById('field');
// Three.js loads after the page text, so the words never wait on WebGL.
if (field) {
  import('./hairfield.js').then(({ createHairField }) =>
    createHairField(field, { reducedMotion: reduced, eventTarget: document.documentElement }));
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
if (hint && window.matchMedia('(hover: none)').matches) hint.textContent = 'Touch the field to part the follicles.';
