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
