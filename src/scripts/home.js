// Home page motion. Everything here is an extra: the page reads and works without it.
const mq = (q) => window.matchMedia(q);
const reduce = mq('(prefers-reduced-motion: reduce)');
const fine = mq('(hover: hover) and (pointer: fine)');
const narrow = mq('(max-width: 1023px)'); // phones and upright tablets get the still hero
const onChange = (m, fn) => (m.addEventListener ? m.addEventListener('change', fn) : m.addListener(fn));

/* ---------- hero: scroll drives one variable on the hero and header only ---------- */
const hero = document.getElementById('hero');
const hdr = document.getElementById('hdr');
let raf = 0;
let last = -1;
const setP = (v) => {
  const r = Math.round(v * 500) / 500;
  if (r === last) return;
  last = r;
  if (hero) hero.style.setProperty('--ps', String(r));
  if (hdr) hdr.style.setProperty('--ps', String(r));
};
const onScroll = () => {
  if (raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0;
    if (reduce.matches || narrow.matches) return setP(0);
    setP(Math.min(1, Math.max(0, window.scrollY / 620)));
  });
};
if (hero) {
  window.addEventListener('scroll', onScroll, { passive: true });
  onChange(reduce, onScroll);
  onChange(narrow, onScroll);
  onScroll();
}

/* ---------- hero: pointer parallax (mouse and trackpad only) ---------- */
const stage = document.getElementById('stage');
if (stage && hero) {
  let px = 0, py = 0, pr = 0;
  stage.addEventListener('pointermove', (e) => {
    if (!fine.matches || reduce.matches || narrow.matches || e.pointerType !== 'mouse') return;
    const r = stage.getBoundingClientRect();
    px = ((e.clientX - r.left) / r.width - 0.5) * 2;
    py = ((e.clientY - r.top) / r.height - 0.5) * 2;
    if (!pr) pr = requestAnimationFrame(() => {
      pr = 0;
      hero.style.setProperty('--mx', px.toFixed(3));
      hero.style.setProperty('--my', py.toFixed(3));
    });
  });
  stage.addEventListener('pointerleave', () => {
    hero.style.setProperty('--mx', '0');
    hero.style.setProperty('--my', '0');
  });
}

/* ---------- 24-hour dial: the lit diamond is the current hour in Nairobi ---------- */
const nowg = document.getElementById('nowg');
const nowline = document.getElementById('nowline');
const tick = () => {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Nairobi', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
    const hh = parseInt(parts.find((p) => p.type === 'hour').value, 10);
    const mm = parseInt(parts.find((p) => p.type === 'minute').value, 10);
    if (Number.isNaN(hh)) return;
    const pad = (n) => String(n).padStart(2, '0');
    if (nowg) {
      nowg.style.setProperty('--rot', (((hh + mm / 60) - 12) * 15).toFixed(2) + 'deg');
      nowg.style.opacity = '1';
    }
    if (nowline) nowline.textContent = `It is ${pad(hh)}:${pad(mm)} in Lavington. The jebena is on.`;
  } catch (e) { /* keep the default line */ }
};
if (nowg || nowline) {
  tick();
  setInterval(tick, 60000);
}

/* ---------- cursor reveal: land to cup ---------- */
const rv = document.getElementById('rv');
const rin = document.getElementById('rvin');
if (rv) {
  let want = 50, rr = 0;
  const setRx = (pct) => {
    want = Math.max(0, Math.min(100, pct));
    if (rr) return;
    rr = requestAnimationFrame(() => {
      rr = 0;
      rv.style.setProperty('--rx', want.toFixed(1) + '%');
      if (rin) rin.value = String(Math.round(want));
    });
  };
  // Mouse: follows the cursor. Touch: follows a sideways drag across the picture; up-and-down
  // swipes still scroll the page (the box only claims sideways movement, see touch-action in the CSS).
  const follow = (e) => {
    const r = rv.getBoundingClientRect();
    setRx(((e.clientX - r.left) / r.width) * 100);
  };
  rv.addEventListener('pointermove', follow);
  rv.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') follow(e); }); // a tap jumps there
  if (rin) rin.addEventListener('input', (e) => setRx(Number(e.target.value)));
}

/* ---------- lots slider ---------- */
const lots = document.querySelector('[data-lots]');
if (lots) {
  const panels = [...lots.querySelectorAll('[data-lot]')];
  const dots = [...lots.querySelectorAll('[data-lot-dot]')];
  const count = lots.querySelector('[data-lot-count]');
  const pad = (n) => String(n).padStart(2, '0');
  let cur = 0;
  const show = (i) => {
    cur = (i + panels.length) % panels.length;
    panels.forEach((p, k) => { p.hidden = k !== cur; });
    dots.forEach((d, k) => d.setAttribute('aria-pressed', String(k === cur)));
    if (count) count.textContent = `${pad(cur + 1)} / ${pad(panels.length)}`;
  };
  lots.querySelector('[data-lot-prev]')?.addEventListener('click', () => show(cur - 1));
  lots.querySelector('[data-lot-next]')?.addEventListener('click', () => show(cur + 1));
  dots.forEach((d, k) => d.addEventListener('click', () => show(k)));
  const fmts = [...lots.querySelectorAll('.fmt')];
  const note = lots.querySelector('[data-fmt-note]');
  fmts.forEach((b) => b.addEventListener('click', () => {
    fmts.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    if (note) note.textContent = b.dataset.note || '';
  }));
}

/* ---------- dish carousel ---------- */
const dz = document.getElementById('dishes');
if (dz) {
  const track = dz.querySelector('[data-dz-track]');
  const prev = dz.querySelector('[data-dz-prev]');
  const next = dz.querySelector('[data-dz-next]');
  const count = dz.querySelector('[data-dz-count]');
  const bar = dz.querySelector('[data-dz-bar]');
  const cards = [...track.children];
  const pad = (n) => String(n).padStart(2, '0');
  const step = () => (cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : track.clientWidth);
  let ticking = 0;
  const update = () => {
    ticking = 0;
    const max = track.scrollWidth - track.clientWidth;
    const x = track.scrollLeft;
    prev.disabled = x <= 4;
    next.disabled = x >= max - 4;
    const first = Math.min(cards.length - 1, Math.round(x / step()));
    if (count) count.textContent = `${pad(first + 1)} / ${pad(cards.length)}`;
    if (bar) bar.style.width = `${Math.max(12, ((x + track.clientWidth) / track.scrollWidth) * 100).toFixed(1)}%`;
  };
  const go = (dir) => track.scrollBy({ left: dir * step(), behavior: reduce.matches ? 'auto' : 'smooth' });
  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  track.addEventListener('scroll', () => { if (!ticking) ticking = requestAnimationFrame(update); }, { passive: true });
  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  });
  window.addEventListener('resize', update, { passive: true });
  update();
}
