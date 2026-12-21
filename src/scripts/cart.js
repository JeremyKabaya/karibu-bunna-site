// Cart kept in this browser only (localStorage). Prices shown here are for display;
// the server prices every order again from the published price list before payment.
const KEY = 'kb-cart-v1';
const kes = (n) => 'KES ' + Number(n).toLocaleString('en-KE');

export const readCart = () => {
  try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
};
export const writeCart = (lines) => {
  try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch (e) { /* private mode: cart lasts for this page only */ }
  memory = lines;
  render();
  document.dispatchEvent(new CustomEvent('kb:cart', { detail: lines }));
};
let memory = readCart();
const lines = () => (memory.length ? memory : (memory = readCart()));
export const cartTotal = (ls) => ls.reduce((s, l) => s + l.price * l.qty, 0);

export const addLine = (item) => {
  const ls = lines().slice();
  const key = [item.kind, item.id, item.variant || ''].join('|');
  const found = ls.find((l) => l.key === key);
  if (found) found.qty = Math.min(20, found.qty + 1);
  else ls.push({ key, kind: item.kind, id: item.id, name: item.name, variant: item.variant || '', price: Number(item.price), qty: 1 });
  writeCart(ls);
};
const setQty = (key, qty) => {
  const ls = lines().map((l) => (l.key === key ? { ...l, qty } : l)).filter((l) => l.qty > 0);
  writeCart(ls);
};

const dialog = document.getElementById('cart');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function render() {
  const ls = lines();
  const n = ls.reduce((s, l) => s + l.qty, 0);
  document.querySelectorAll('[data-cart-count]').forEach((el) => { el.textContent = String(n); el.hidden = n === 0; });
  document.querySelectorAll('[data-cart-open]').forEach((el) => el.setAttribute('aria-label', `Open your order (${n} item${n === 1 ? '' : 's'})`));
  if (!dialog) return;
  const list = dialog.querySelector('[data-cart-lines]');
  dialog.querySelector('[data-cart-empty]').hidden = ls.length > 0;
  dialog.querySelector('[data-cart-foot]').hidden = ls.length === 0;
  dialog.querySelector('[data-cart-subtotal]').textContent = kes(cartTotal(ls));
  list.innerHTML = ls.map((l) => `
    <li class="cl">
      <div class="cl-t"><b>${esc(l.name)}</b>${l.variant ? `<span>${esc(l.variant)}</span>` : ''}</div>
      <div class="cl-q">
        <button type="button" data-q="-1" data-k="${esc(l.key)}" aria-label="One less ${esc(l.name)}">−</button>
        <output aria-live="polite">${l.qty}</output>
        <button type="button" data-q="1" data-k="${esc(l.key)}" aria-label="One more ${esc(l.name)}">+</button>
      </div>
      <span class="cl-p">${kes(l.price * l.qty)}</span>
    </li>`).join('');
}

if (dialog) {
  dialog.addEventListener('click', (e) => {
    const b = e.target.closest('[data-q]');
    if (b) {
      const l = lines().find((x) => x.key === b.dataset.k);
      if (l) setQty(l.key, Math.min(20, l.qty + Number(b.dataset.q)));
      return;
    }
    if (e.target === dialog || e.target.closest('[data-cart-close]')) dialog.close();
  });
}
document.addEventListener('click', (e) => {
  const open = e.target.closest('[data-cart-open]');
  if (open && dialog) { render(); dialog.showModal(); return; }
  const add = e.target.closest('[data-add]');
  if (add) {
    addLine({ kind: add.dataset.kind, id: add.dataset.id, name: add.dataset.name, price: add.dataset.price });
    flash(add);
  }
});
document.addEventListener('submit', (e) => {
  const f = e.target.closest('[data-bag]');
  if (!f) return;
  e.preventDefault();
  const size = f.querySelector('input[name="size"]:checked');
  const grind = f.querySelector('select[name="grind"]').value;
  addLine({ kind: 'coffee', id: f.dataset.id, name: f.dataset.name, variant: `${size.value} · ${grind}`, price: size.dataset.price });
  flash(f.querySelector('button[type="submit"]'));
});
function flash(btn) {
  if (!btn) return;
  const t = btn.firstChild && btn.firstChild.nodeType === 3 ? btn.firstChild : null;
  const old = t ? t.textContent : '';
  if (t) t.textContent = 'Added ✓';
  btn.classList.add('is-added');
  setTimeout(() => { if (t) t.textContent = old; btn.classList.remove('is-added'); }, 1400);
}
window.addEventListener('storage', (e) => { if (e.key === KEY) { memory = readCart(); render(); } });
render();
