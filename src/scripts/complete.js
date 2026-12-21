import { writeCart } from './cart.js';

const q = new URLSearchParams(window.location.search);
let ref = q.get('reference') || q.get('trxref') || '';
try { ref = ref || sessionStorage.getItem('kb-last-ref') || ''; } catch (e) { /* ignore */ }
const $ = (s) => document.querySelector(s);
const kes = (n) => 'KES ' + Number(n).toLocaleString('en-KE');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const say = (title, lede) => { $('[data-oc-title]').textContent = title; $('[data-oc-lede]').textContent = lede; };

async function check(attempt = 0) {
  if (!/^KB-[A-Z0-9-]{6,40}$/.test(ref)) return say('We could not find that order', 'If you paid, check your email for the Paystack receipt, or message us on WhatsApp.');
  try {
    const res = await fetch('/api/verify.php?reference=' + encodeURIComponent(ref), { headers: { Accept: 'application/json' } });
    const o = await res.json();
    if (o.status === 'paid') {
      writeCart([]);
      say('Thank you. Your order is in.', o.fulfilment === 'delivery' ? 'We are preparing it for delivery and will WhatsApp you when it leaves.' : 'We are preparing it now. Show your reference when you collect.');
      $('[data-oc-card]').hidden = false;
      $('[data-oc-ref]').textContent = o.reference;
      $('[data-oc-lines]').innerHTML = (o.lines || []).map((l) => `<li><span>${l.qty} × ${esc(l.name)}${l.variant ? `<small>${esc(l.variant)}</small>` : ''}</span><span>${kes(l.amount)}</span></li>`).join('');
      $('[data-oc-tot]').textContent = kes(o.total);
      $('[data-oc-ful]').textContent = o.fulfilment === 'delivery' ? 'Delivery in Nairobi' : 'Pickup at 38 Muthangari Road, Lavington';
      if (o.whatsapp_url) { const a = $('[data-oc-wa]'); a.href = o.whatsapp_url; a.hidden = false; }
      return;
    }
    if (o.status === 'pending' && attempt < 6) {
      say('Waiting for your payment…', 'If you paid with M-Pesa, approve the prompt on your phone. This page updates by itself.');
      return setTimeout(() => check(attempt + 1), 5000);
    }
    say('Payment not completed', o.message || 'Your payment did not go through, so you have not been charged. You can try again from checkout.');
  } catch (e) {
    say('We could not check your payment', 'Please refresh in a moment. If you were charged, your Paystack receipt is in your email.');
  }
}
check();
