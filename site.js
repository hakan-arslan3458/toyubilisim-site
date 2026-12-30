/* Site genelinde erişilebilir, dar ekrana uyumlu menü. */
(() => {
  const header = document.querySelector('.ust');
  if (!header) return;
  const button = header.querySelector('.menu-toggle'), nav = header.querySelector('nav');
  if (!button || !nav) return;
  const dar = matchMedia('(max-width: 1320px)');
  const acik = () => button.getAttribute('aria-expanded') === 'true';
  function ayarla(state, focus = false) {
    button.setAttribute('aria-expanded', String(state));
    header.classList.toggle('menu-acik', state);
    if (focus) button.focus();
  }
  header.classList.add('menu-etkin');
  button.hidden = false;
  button.addEventListener('click', () => ayarla(!acik()));
  nav.addEventListener('click', e => { if (e.target.closest('a') && dar.matches) ayarla(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && acik()) ayarla(false, true); });
  document.addEventListener('pointerdown', e => { if (acik() && !header.contains(e.target)) ayarla(false); });
  dar.addEventListener('change', () => ayarla(false));
})();
/* Reklam ve paylaşım kaynağını sayfalar arasında adres üzerinden taşır; çerez veya kayıt kullanmaz. */
(() => {
  const kaynak = new URLSearchParams(location.search).get('kaynak');
  if (!['reklam-ptf', 'reklam-danismanlik', 'linkedin', 'whatsapp'].includes(kaynak)) return;
  document.querySelectorAll('a[href]').forEach(a => {
    if (a.origin !== location.origin || a.getAttribute('href').startsWith('#') || a.hasAttribute('download')) return;
    if (!/(\.html|\/)$/.test(a.pathname)) return;
    const u = new URL(a.href); u.searchParams.set('kaynak', kaynak); a.href = u.href;
  });
})();
