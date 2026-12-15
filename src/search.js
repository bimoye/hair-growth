// Page search: a ⌘K field in the nav that finds facts on this page and glides to them.

const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Text of a node without its citation numbers.
function clean(node) {
  if (!node) return '';
  const copy = node.cloneNode(true);
  copy.querySelectorAll('sup, .tag').forEach((n) => n.remove());
  return copy.textContent.replace(/\s+/g, ' ').trim();
}

function buildIndex() {
  const items = [];
  // Below: every section of the page, then all 12 types from the chart.
  const add = (section, title, text, el) => { if (el && title) items.push({ section, title, text, el, hay: `${title} ${text}`.toLowerCase(), t: title.toLowerCase() }); };

  document.querySelectorAll('.lane').forEach((el) => {
    add('Growth cycle', clean(el.querySelector('h3')), `${clean(el.querySelector('.lane-time'))}. ${clean(el.querySelector('.lane-body p'))} ${clean(el.querySelector('.lane-share'))}`, el);
  });
  const rate = document.querySelector('.rate');
  if (rate) add('Growth rate', clean(rate.querySelector('h2')), `${clean(rate.querySelector('.rate-figure'))}. ${clean(rate.querySelector('.rate-text p'))}`, rate);
  document.querySelectorAll('.strand').forEach((el) => add('Hair types', el.getAttribute('aria-label').replace('Type ', ''), el.dataset.text, el));
  document.querySelectorAll('.factors li').forEach((el) => add('Care for this type', clean(el.querySelector('h3')), clean(el.querySelector('p')), el));
  document.querySelectorAll('.shop li').forEach((el) => add('Worth having', clean(el.querySelector('h3')), clean(el.querySelector('p')), el));
  document.querySelectorAll('.loss').forEach((el) => add('Hair loss', clean(el.querySelector('h3')), `${el.querySelector('.tag')?.textContent || ''}. ${clean(el.querySelector('dd'))}`, el));
  document.querySelectorAll('.myth:not(.myth--head)').forEach((el) => {
    const [myth, fact] = el.querySelectorAll('p');
    add('Myths', clean(myth), clean(fact), el);
  });
  const disc = document.querySelector('.disclaimer');
  if (disc) add('About this page', clean(disc.querySelector('h2')), clean(disc.querySelector('p')), disc);
  document.querySelectorAll('.sources li').forEach((el) => add('Sources', clean(el.querySelector('a')), clean(el), el));
  return items;
}

// A few plain-language words people search with, mapped to the words the page uses.
const ALIASES = { bald: 'loss', balding: 'loss', thinning: 'loss', falling: 'shedding', fall: 'shedding', speed: 'grow', faster: 'grow', fast: 'grow', rest: 'telogen', growing: 'anagen', vitamins: 'vitamins', diet: 'food', patchy: 'areata', patches: 'areata', kinky: 'coily', coils: 'coily', curls: 'curly', waves: 'wavy', afro: 'coily', shampoo: 'wash', dry: 'dry' };

function search(index, query) {
  const tokens = query.toLowerCase().split(/[^a-z0-9%]+/).filter(Boolean);
  if (!tokens.length) return [];
  const out = [];
  for (const item of index) {
    let score = 0;
    let ok = true;
    for (const tok of tokens) {
      const alt = ALIASES[tok];
      const inTitle = item.t.includes(tok) || (alt && item.t.includes(alt));
      const inText = inTitle || item.hay.includes(tok) || (alt && item.hay.includes(alt));
      if (!inText) { ok = false; break; }
      score += inTitle ? 3 : 1;
      if (item.t.startsWith(tok)) score += 2;
    }
    if (ok) out.push({ item, score });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 7).map((r) => r.item);
}

function highlight(text, query) {
  const tokens = query.toLowerCase().split(/[^a-z0-9%]+/).filter((t) => t.length > 1);
  let html = esc(text);
  for (const tok of tokens) {
    html = html.replace(new RegExp(`(${tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'), '<mark>$1</mark>');
  }
  return html;
}

// A short snippet around the first match.
function snippet(text, query) {
  const tok = query.toLowerCase().split(/[^a-z0-9%]+/).find((t) => t.length > 1) || '';
  const at = Math.max(0, text.toLowerCase().indexOf(tok));
  const start = Math.max(0, at - 40);
  const cut = text.slice(start, start + 120);
  return (start > 0 ? '…' : '') + cut + (start + 120 < text.length ? '…' : '');
}

export function initSearch({ scrollTo }) {
  const form = document.querySelector('.search');
  const input = document.getElementById('q');
  const panel = document.getElementById('search-results');
  if (!form || !input || !panel) return;
  form.hidden = false;

  let index = buildIndex();
  document.addEventListener('hairtype', () => { index = buildIndex(); results = []; close(); });
  let results = [];
  let active = -1;

  const glow = document.createElement('span');
  glow.className = 'search-glow';
  glow.setAttribute('aria-hidden', 'true');

  function open() { panel.classList.remove('is-closing'); panel.hidden = false; input.setAttribute('aria-expanded', 'true'); }
  function close() {
    if (panel.hidden) return;
    panel.classList.add('is-closing');
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    setTimeout(() => { if (panel.classList.contains('is-closing')) panel.hidden = true; }, 220);
  }

  function setActive(n) {
    active = n;
    const rows = panel.querySelectorAll('.result');
    rows.forEach((r, i) => r.setAttribute('aria-selected', i === n ? 'true' : 'false'));
    const row = rows[n];
    if (row) {
      input.setAttribute('aria-activedescendant', row.id);
      glow.style.height = `${row.offsetHeight}px`;
      glow.style.transform = `translate3d(0, ${row.offsetTop}px, 0)`;
      glow.style.opacity = '1';
      row.scrollIntoView({ block: 'nearest' });
    } else {
      glow.style.opacity = '0';
    }
  }

  function render() {
    const q = input.value.trim();
    if (!q) { close(); return; }
    results = search(index, q);
    if (!results.length) {
      panel.innerHTML = `<p class="search-empty">Nothing matches “${esc(q)}”. Try 4C, frizz or shedding.</p>`;
    } else {
      panel.innerHTML = results.map((r, i) => `
        <button type="button" class="result" role="option" id="result-${i}" aria-selected="false" data-i="${i}">
          <span class="result-section">${esc(r.section)}</span>
          <span class="result-title">${highlight(r.title, q)}</span>
          <span class="result-snippet">${highlight(snippet(r.text, q), q)}</span>
        </button>`).join('');
      panel.prepend(glow);
    }
    open();
    setActive(results.length ? 0 : -1);
  }

  function go(i) {
    const r = results[i];
    if (!r) return;
    close();
    input.blur();
    if (r.el.dataset.type) r.el.click(); // picking a type from search also switches to it
    scrollTo(r.el);
    r.el.classList.remove('is-found');
    void r.el.offsetWidth; // restart the flash if it is the same row again
    r.el.classList.add('is-found');
    setTimeout(() => r.el.classList.remove('is-found'), 2400);
  }

  input.addEventListener('input', render);
  input.addEventListener('focus', () => { if (input.value.trim()) render(); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' && results.length) { e.preventDefault(); setActive((active + 1) % results.length); }
    else if (e.key === 'ArrowUp' && results.length) { e.preventDefault(); setActive((active - 1 + results.length) % results.length); }
    else if (e.key === 'Enter') { e.preventDefault(); go(active < 0 ? 0 : active); }
    else if (e.key === 'Escape') { input.value = ''; close(); input.blur(); }
  });
  form.addEventListener('submit', (e) => e.preventDefault());
  panel.addEventListener('pointermove', (e) => { const b = e.target.closest('.result'); if (b) setActive(Number(b.dataset.i)); });
  panel.addEventListener('click', (e) => { const b = e.target.closest('.result'); if (b) go(Number(b.dataset.i)); });
  document.addEventListener('pointerdown', (e) => { if (!form.contains(e.target)) close(); });
  document.addEventListener('keydown', (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
    if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
      e.preventDefault();
      input.focus();
      input.select();
    }
  });

  // Show Ctrl K instead of ⌘K off the Mac.
  const kbd = form.querySelector('.search-kbd');
  if (kbd && !/Mac|iPhone|iPad/.test(navigator.platform)) kbd.textContent = 'Ctrl K';
}
