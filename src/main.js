import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Smooth scrolling, eased; native scrolling when motion is reduced.
if (!reduced) {
  const lenis = new Lenis({ lerp: 0.085, smoothWheel: true, anchors: { offset: -88 } });
  const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);

  // The hero copy eases up and out as you scroll past the field.
  const heroEl = document.getElementById('hero');
  if (heroEl) {
    lenis.on('scroll', ({ scroll }) => {
      const p = Math.min(1, Math.max(0, scroll / (heroEl.offsetHeight * 0.7)));
      heroEl.style.setProperty('--hero-p', p.toFixed(3));
    });
  }
}

const field = document.getElementById('field');
// Three.js loads after the page text, so the words never wait on WebGL.
if (field) {
  import('./hairfield.js').then(({ createHairField }) =>
    createHairField(field, { reducedMotion: reduced, eventTarget: document.getElementById('hero') || field }));
}

// One reveal: section heads fade up once. Visible by default without JS or with reduced motion.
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
if (hint) {
  if (reduced) hint.textContent = 'Motion is reduced, so the field holds still.';
  else if (window.matchMedia('(hover: none)').matches) hint.textContent = 'Touch the field to part the follicles.';
}
