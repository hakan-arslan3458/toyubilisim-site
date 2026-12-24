(() => {
  const f = document.querySelector('#basvuru'); if (!f) return;
  const parametreler = new URLSearchParams(location.search);
  const kaynaklar = { 'anasayfa': 'Ana sayfa', 'hesaplayici': 'Birim fiyat hesaplayıcısı', 'enerji-paneli': 'Enerji kontrol merkezi', 'ornek-analizler': 'Örnek analizler' };
  const kaynak = Object.hasOwn(kaynaklar, parametreler.get('kaynak')) ? kaynaklar[parametreler.get('kaynak')] : '';
  const konuDegerleri = {
    tedarik: 'Elektrik tedarik ve tarife optimizasyonu',
    verimlilik: 'Enerji verimliliği',
    ges: 'GES fizibilite, performans ve mahsuplaşma denetimi',
    karbon: 'Karbon ayak izi (kurum veya ürün)',
    skdm: 'SKDM (CBAM) verisi',
    surdurulebilirlik: 'Sürdürülebilirlik raporu, net sıfır, su',
    belge: 'Yeşil enerji belgeleri veya eğitim'
  };
  const tur = f.querySelector('[name=basvuru_turu][value=analiz]');
  const belgeler = f.querySelector('.dosya-detay');
  const niyet = parametreler.get('talep');
  const konu = konuDegerleri[parametreler.get('konu')];
  if (niyet === 'analiz' || niyet === 'teklif') {
    tur.checked = true;
    if (belgeler) belgeler.open = true;
  }
  if (niyet === 'teklif') f.elements.teklif.checked = true;
  if (konu) { const secenek = [...f.querySelectorAll('[name=konular]')].find(el => el.value === konu); if (secenek) secenek.checked = true; }
  f.querySelectorAll('[name=basvuru_turu]').forEach(el => el.addEventListener('change', () => {
    if (belgeler && tur.checked) belgeler.open = true;
  }));
  try {
    const ham = sessionStorage.getItem('toyu-teklif-onizleme');
    sessionStorage.removeItem('toyu-teklif-onizleme');
    if (niyet === 'teklif' && ham) {
      const veri = JSON.parse(ham), { tuketim, mevcut, yeni, zaman } = veri;
      if ([tuketim, mevcut, yeni].every(n => Number.isFinite(n) && n > 0 && n <= 1e6) &&
          mevcut >= 100 && yeni >= 100 && Number.isFinite(zaman) && Date.now() - zaman >= 0 && Date.now() - zaman < 15 * 60 * 1000) {
        const sayi = n => n.toLocaleString('tr-TR', { maximumFractionDigits: 4 });
        f.elements.aciklama.value = [
          'Birim fiyat karşılaştırması:',
          'Aylık tüketim: ' + sayi(tuketim) + ' MWh',
          'Mevcut birim fiyat: ' + sayi(mevcut) + ' TL/MWh',
          'Yeni teklif: ' + sayi(yeni) + ' TL/MWh',
          '',
          'Teklif koşullarımın değerlendirilmesini rica ederim.'
        ].join('\n');
        document.querySelector('#teklif-onizleme').hidden = false;
      }
    }
  } catch (_) { /* Önizleme yoksa müşteri formu elle doldurabilir. */ }
  try {
    const ham = sessionStorage.getItem('toyu-panel-onizleme');
    sessionStorage.removeItem('toyu-panel-onizleme');
    if (niyet === 'teklif' && parametreler.get('kaynak') === 'enerji-paneli' && ham) {
      const veri = JSON.parse(ham);
      if (typeof veri.summary === 'string' && veri.summary.length <= 2000 &&
          Number.isFinite(veri.time) && Date.now() - veri.time >= 0 && Date.now() - veri.time < 15 * 60 * 1000) {
        f.elements.aciklama.value = veri.summary;
        document.querySelector('#teklif-onizleme').hidden = false;
      }
    }
  } catch (_) { /* Önizleme yoksa form elle doldurulabilir. */ }
  const MB = 1048576, SINIR = 20 * MB, ADET = 15;
  const IZIN = { fatura: ['pdf', 'jpg', 'jpeg', 'png', 'heic'], tuketim: ['xlsx', 'xls', 'csv'] };
  const secili = { fatura: [], tuketim: [] }, durum = f.querySelector('.durum'), dugme = f.querySelector('[type=submit]');
  const boyut = n => n >= MB ? (n / MB).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  const hepsi = () => [...secili.fatura, ...secili.tuketim];
  const yaz = (m, hata) => { durum.textContent = m; durum.classList.toggle('hata', !!hata); };
  function liste(t) {
    const ul = f.querySelector(`[data-liste=${t}]`); ul.replaceChildren();
    secili[t].forEach((d, i) => {
      const li = document.createElement('li'), s = document.createElement('span'), b = document.createElement('button');
      s.textContent = `${d.name} (${boyut(d.size)})`; b.type = 'button'; b.textContent = 'Kaldır'; b.setAttribute('aria-label', d.name + ' dosyasını kaldır');
      b.onclick = () => { secili[t].splice(i, 1); liste(t); yaz(''); };
      li.append(s, b); ul.append(li);
    });
  }
  function ekle(t, gelen) {
    const ret = [];
    for (const d of gelen) {
      const uz = d.name.toLowerCase().split('.').pop();
      if (!IZIN[t].includes(uz)) { ret.push(`${d.name} bu alana eklenemez. Kabul edilenler: ${IZIN[t].join(', ')}.`); continue; }
      if (!d.size) { ret.push(`${d.name} boş görünüyor.`); continue; }
      if (secili[t].some(x => x.name === d.name && x.size === d.size)) continue;
      if (hepsi().length >= ADET) { ret.push(`En çok ${ADET} dosya ekleyebilirsiniz.`); break; }
      if (hepsi().reduce((a, x) => a + x.size, d.size) > SINIR) { ret.push(`${d.name} eklenmedi: dosyaların toplamı 20 MB'ı geçiyor.`); continue; }
      secili[t].push(d);
    }
    liste(t); yaz(ret.join(' '), ret.length);
  }
  f.querySelectorAll('input[type=file]').forEach(g => {
    g.onchange = () => { ekle(g.dataset.tur, g.files); g.value = ''; };
    const k = g.closest('.birak');
    for (const o of ['dragover', 'dragleave', 'drop']) k.addEventListener(o, e => { e.preventDefault(); k.classList.toggle('ustunde', o === 'dragover'); if (o === 'drop') ekle(g.dataset.tur, e.dataTransfer.files); });
  });
  const oku = d => new Promise((ok, ret) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = ret; r.readAsDataURL(d); });
  f.addEventListener('submit', async e => {
    e.preventDefault(); if (dugme.disabled) return;
    const v = new FormData(f), al = k => (v.get(k) || '').trim();
    if (al('basvuru_turu') !== 'gorusme' && !al('aciklama') && !hepsi().length && !v.get('teklif')) { yaz('Bir dosya ekleyin, sorunuzu yazın veya fiyat teklifi kutusunu işaretleyin.', true); return; }
    dugme.disabled = true; dugme.textContent = 'Gönderiliyor…'; yaz(hepsi().length ? 'Dosyalar yükleniyor, sayfayı kapatmayın.' : '');
    try {
      const dosyalar = [];
      for (const tur of ['fatura', 'tuketim']) for (const d of secili[tur]) dosyalar.push({ tur, ad: d.name, veri: await oku(d) });
      const turNotu = (al('basvuru_turu') === 'gorusme' ? 'Talep türü: Ön görüşme' : 'Talep türü: Detaylı analiz / teklif');
      const aciklama = al('aciklama');
      const notluAciklama = turNotu + (kaynak ? '\nBaşvuru kaynağı: ' + kaynak : '') + (aciklama ? '\n\n' + aciklama : '');
      const y = await fetch(f.dataset.adres, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({
        firma: al('firma'), ad: al('ad'), eposta: al('eposta'), telefon: al('telefon'), konular: v.getAll('konular'), teklif: !!v.get('teklif'), aciklama: notluAciklama.length <= 5000 ? notluAciklama : aciklama, web: al('web'), dosyalar }) });
      const s = await y.json(); if (!s.tamam) throw Object.assign(new Error(), { kod: s.hata });
      const k = document.querySelector('#gonderildi'); f.hidden = true; k.hidden = false; k.focus();
    } catch (h) {
      const m = { eksik: 'Firma, ad soyad ve e-posta alanlarını kontrol edin.', dosya: 'Dosyalardan biri kabul edilmedi. Türünü ve boyutunu kontrol edin.' };
      yaz((m[h.kod] || 'Başvurunuz gönderilemedi. Bilgileriniz formda duruyor, biraz sonra yeniden deneyin.') + ` Sorun sürerse ${f.dataset.eposta} adresine yazın.`, true);
      dugme.disabled = false; dugme.textContent = 'Gönder';
    }
  });
  /* Yalnızca güvenli JS gönderim akışı hazır olduğunda formu göster. */
  f.hidden = false;
  const yukleniyor = document.querySelector('#form-yukleniyor'); if (yukleniyor) yukleniyor.hidden = true;
})();
