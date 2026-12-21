const form = document.getElementById('quoteform');
const msg = form?.querySelector('[data-q-msg]');
form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form).entries());
  const show = (t, ok) => { msg.textContent = t; msg.hidden = false; msg.classList.toggle('is-ok', !!ok); };
  if (!String(data.name || '').trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(data.email || ''))) return show('Please add your name and a valid email.');
  const btn = form.querySelector('button[type="submit"]');
  btn.disabled = true;
  try {
    const res = await fetch('/api/quote.php', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) });
    const out = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(out.error || 'Sending failed.');
    form.reset();
    show('Thank you. We have your request and will reply within one working day.', true);
  } catch (err) {
    show(err.message + ' You can also email info@atp.africa.');
  } finally { btn.disabled = false; }
});
