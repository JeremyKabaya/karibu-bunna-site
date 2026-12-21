import { readCart, writeCart, cartTotal } from './cart.js';

const root = document.querySelector('[data-checkout]');
const form = document.getElementById('coform');
const kes = (n) => 'KES ' + Number(n).toLocaleString('en-KE');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fee = Number(root?.dataset.deliveryFee || 0);
const $ = (s) => root.querySelector(s);

const isDelivery = () => form.querySelector('input[name="fulfilment"]:checked')?.value === 'delivery';
function render() {
  const ls = readCart();
  const sub = cartTotal(ls);
  const del = isDelivery() ? fee : 0;
  $('[data-co-lines]').innerHTML = ls.map((l) => `<li><span>${l.qty} × ${esc(l.name)}${l.variant ? `<small>${esc(l.variant)}</small>` : ''}</span><span>${kes(l.price * l.qty)}</span></li>`).join('');
  $('[data-co-sub]').textContent = kes(sub);
  $('[data-co-delrow]').hidden = !isDelivery();
  $('[data-co-del]').textContent = kes(del);
  $('[data-co-tot]').textContent = kes(sub + del);
  $('[data-co-empty]').hidden = ls.length > 0;
  form.querySelector('[data-co-pay]').disabled = ls.length === 0;
  root.querySelector('[data-deliv]').hidden = !isDelivery();
}
const showErr = (msg) => {
  const el = $('[data-co-err]');
  el.textContent = msg;
  el.hidden = !msg;
  if (msg) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
};

if (root && form) {
  form.addEventListener('change', render);
  document.addEventListener('kb:cart', render);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    showErr('');
    const fd = new FormData(form);
    const data = Object.fromEntries(fd.entries());
    const ls = readCart();
    if (!ls.length) return showErr('Your order is empty.');
    if (!String(data.name || '').trim()) return showErr('Please add your name.');
    if (!/^[+0-9 ()-]{9,}$/.test(String(data.phone || '').trim())) return showErr('Please add a phone number we can reach on WhatsApp.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(data.email || '').trim())) return showErr('Please add a valid email for your receipt.');
    if (isDelivery() && !String(data.address || '').trim()) return showErr('Please tell us where to deliver.');
    const btn = form.querySelector('[data-co-pay]');
    btn.disabled = true;
    btn.textContent = 'Connecting to Paystack…';
    try {
      const res = await fetch('/api/checkout.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...data, lines: ls.map((l) => ({ kind: l.kind, id: l.id, variant: l.variant, qty: l.qty })) }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || !out.authorization_url) throw new Error(out.error || 'We could not start the payment. Please try again, or order on WhatsApp.');
      try { sessionStorage.setItem('kb-last-ref', out.reference); } catch (err) { /* ignore */ }
      window.location.assign(out.authorization_url);
    } catch (err) {
      showErr(err.message);
      btn.disabled = false;
      btn.textContent = 'Pay with M-Pesa or card';
    }
  });
  render();
}
