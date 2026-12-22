/* Shared by every page: top bar, chapter links, drawings that start when seen, project sheets. */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement;

const bar = () => root.classList.toggle('scrolled', scrollY > 24);
addEventListener('scroll', bar, { passive: true }); bar();

// drawings start the first time they are on screen
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { threshold: .28 });
document.querySelectorAll('.draw').forEach(el => seen.observe(el));
if (calm) document.querySelectorAll('svg').forEach(s => s.pauseAnimations && s.pauseAnimations());

// the other language opens at the same point of the same page
const IT = root.lang === 'it', other = document.querySelector('.lang a'), PARTS = 'main section[id], main li[id], main .duo > div[id], #contact';
if (other) {
  other.addEventListener('click', () => { const p = [...document.querySelectorAll(PARTS)].filter(e => e.getBoundingClientRect().top < innerHeight * .4).at(-1); try { if (p) sessionStorage.setItem('place', JSON.stringify([p.id, Math.round(p.getBoundingClientRect().top)])); } catch (e) { /* storage may be off */ } });
  try { const s = JSON.parse(sessionStorage.getItem('place')); sessionStorage.removeItem('place'); const e = s && document.getElementById(s[0]); if (e) scrollTo({ top: e.getBoundingClientRect().top + scrollY - s[1], behavior: 'instant' }); } catch (e) { /* storage may be off */ }
}

// chapter links follow the reading position
const local = document.querySelector('.local');
if (local) {
  const links = [...local.querySelectorAll('a')], parts = links.map(a => document.getElementById(a.hash.slice(1))), list = local.querySelector('ul');
  let now = -1;
  const follow = () => {
    let k = 0; parts.forEach((p, i) => { if (p.getBoundingClientRect().top < innerHeight * .42 + (parseFloat(getComputedStyle(p).scrollMarginTop) || 0)) k = i; });
    if (k === now) return; now = k;
    links.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    const a = links[k]; list.scrollTo({ left: a.offsetLeft - 24, behavior: calm ? 'auto' : 'smooth' });
  };
  addEventListener('scroll', follow, { passive: true }); follow();
}

// a project opens on its own sheet: the figure grows from the tile
const tiles = [...document.querySelectorAll('.tile')];
if (tiles.length) {
  const box = document.createElement('dialog'); box.className = 'sheet'; box.setAttribute('aria-labelledby', 'sheet-title');
  box.innerHTML = '<div class="in"><div class="panel"></div><div class="txt"><div class="ctl"><div><button type="button" data-go="-1">' + (IT ? 'Precedente' : 'Previous') + '</button><button type="button" data-go="1">' + (IT ? 'Successivo' : 'Next') + '</button></div><button type="button" data-close>' + (IT ? 'Chiudi' : 'Close') + '</button></div><div class="words2"></div></div></div>';
  document.body.append(box);
  const panel = box.querySelector('.panel'), words = box.querySelector('.words2'); let at = 0;
  const fill = i => {
    at = (i + tiles.length) % tiles.length; const t = tiles[at], from = t.querySelector('.panel');
    panel.className = from.className + ' in'; panel.replaceChildren(...[...from.children].map(n => n.cloneNode(true)));
    words.innerHTML = `<h3 id="sheet-title" tabindex="-1"></h3>`; words.firstChild.textContent = t.querySelector('h3').textContent;
    const full = t.querySelector('.full').cloneNode(true); words.append(full); box.scrollTop = 0;
  };
  const change = (fn, tile) => {
    if (!document.startViewTransition || calm) return fn();
    const p = tile && tile.querySelector('.panel'); if (p && !box.open) p.style.viewTransitionName = 'figure';
    const v = document.startViewTransition(() => { if (p) p.style.viewTransitionName = ''; fn(); if (p && !box.open) p.style.viewTransitionName = 'figure'; });
    v.finished.finally(() => { if (p) p.style.viewTransitionName = ''; });
  };
  const open = i => change(() => { fill(i); box.showModal(); history.replaceState(null, '', '#' + tiles[at].id); }, tiles[i]);
  const close = () => { const t = tiles[at]; change(() => { box.close(); t.scrollIntoView({ block: 'nearest', behavior: 'auto' }); t.querySelector('button').focus({ preventScroll: true }); }, t); history.replaceState(null, '', location.pathname); };
  tiles.forEach((t, i) => t.querySelector('h3 button').addEventListener('click', () => open(i)));
  box.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) change(() => { fill(at + +g.dataset.go); history.replaceState(null, '', '#' + tiles[at].id); }); else if (e.target.closest('[data-close]')) close(); });
  box.addEventListener('cancel', e => { e.preventDefault(); close(); });
  box.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) change(() => fill(at + d)); });
  const linked = () => { const i = tiles.findIndex(t => '#' + t.id === location.hash); if (i >= 0 && !box.open) { fill(i); box.showModal(); } };
  addEventListener('hashchange', linked); linked();
}
