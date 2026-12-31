// Grafik resmini tek başına yazdırır. Düğme yalnız bu dosya çalışınca görünür.
(() => {
  const dugme = document.getElementById('grafik-yazdir'), resim = document.getElementById('grafik-resim');
  if (!dugme || !resim || !window.print) return;
  const kok = document.documentElement;
  dugme.hidden = false;
  dugme.addEventListener('click', async () => {
    dugme.disabled = true;
    try {
      if (!resim.getAttribute('src')) resim.src = resim.dataset.src;
      await resim.decode();
      kok.classList.add('grafik-yazdir');
      window.print();
    } catch (e) {
      location.href = resim.dataset.src;
    } finally { dugme.disabled = false; }
  });
  window.addEventListener('afterprint', () => kok.classList.remove('grafik-yazdir'));
})();
