// Home page motion. Everything here is an extra: the page reads and works without it.
const mq = (q) => window.matchMedia(q);
const reduce = mq('(prefers-reduced-motion: reduce)');
const fine = mq('(hover: hover) and (pointer: fine)');
const narrow = mq('(max-width: 760px)');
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
  rv.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return; // on touch, the slider handles it so page scrolling stays natural
    const r = rv.getBoundingClientRect();
    setRx(((e.clientX - r.left) / r.width) * 100);
  });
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

/* ---------- kitchen reel: videos load and play only while on screen ---------- */
const saveData = navigator.connection && navigator.connection.saveData;
const vids = [...document.querySelectorAll('video[data-src]')];
const paused = new WeakSet();
const play = (v) => {
  if (!v.src) v.src = v.dataset.src;
  const p = v.play();
  if (p && p.catch) p.catch(() => {});
};
if (vids.length && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach(({ target: v, isIntersecting }) => {
      if (isIntersecting && !reduce.matches && !saveData && !paused.has(v)) play(v);
      else if (!v.paused) v.pause();
    });
  }, { rootMargin: '200px 0px', threshold: 0.2 });
  vids.forEach((v) => io.observe(v));
}
document.querySelectorAll('[data-reel-toggle]').forEach((btn) => {
  const v = btn.parentElement.querySelector('video');
  const label = btn.getAttribute('aria-label') || '';
  const sync = () => {
    const isPaused = v.paused;
    btn.setAttribute('aria-label', isPaused ? label.replace('Pause', 'Play') : label.replace('Play', 'Pause'));
    btn.classList.toggle('is-paused', isPaused);
  };
  btn.addEventListener('click', () => {
    if (v.paused) { paused.delete(v); play(v); } else { paused.add(v); v.pause(); }
  });
  v.addEventListener('play', sync);
  v.addEventListener('pause', sync);
  sync();
});
