// Kapak canlandırması: dönen kanatlar, fabrikadan çıkan kamyon, vadide uçan beyaz kuşlar.
// Bütün ölçüler fotoğrafın kendi pikselleriyle (2720 x 1530).
(() => {
  const sahne = document.querySelector('.manzara');
  if (!sahne) return;
  const sakin = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const kanatlar = [...sahne.querySelectorAll('.pervane')];
  const [kamyonG, kusG] = ['.kamyon3', '.kuslar'].map(s => sahne.querySelector(s));

  // Yumuşak yol: noktalardan geçen eğri, eşit aralıklı örneklenir
  const egri = n => {
    const o = [];
    for (let i = 0; i < n.length - 1; i++) {
      const [a, b, c, d] = [n[Math.max(0, i - 1)], n[i], n[i + 1], n[Math.min(n.length - 1, i + 2)]];
      for (let k = 0; k < 24; k++) {
        const t = k / 24;
        o.push(b.map((_, e) => .5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3)));
      }
    }
    o.push(n[n.length - 1]);
    return o;
  };
  // Yer düzlemi: ufuk y=770, kamera yaklaşık 70 m yukarıda
  const UFUK = 770, ODAK = 1640, YUK = 70;
  const yere = (x, y) => { const z = YUK * ODAK / (y - UFUK); return [(x - 1360) * z / ODAK, z]; };
  const ekrana = ([x, z, h]) => [1360 + x * ODAK / z, UFUK + (YUK - h) * ODAK / z];

  // Parçaları havuzdan çizer
  const cizici = g => {
    const havuz = [];
    return liste => {
      liste.forEach(([n, renk, op], i) => {
        const p = havuz[i] || (havuz[i] = g.appendChild(document.createElementNS(NS, 'polygon')));
        p.setAttribute('points', n.map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' '));
        p.setAttribute('fill', renk);
        p.setAttribute('fill-opacity', op ?? 1);
      });
      for (let i = liste.length; i < havuz.length; i++) havuz[i].setAttribute('points', '');
    };
  };

  /* ---- Kamyon ---- */
  const yol = egri([[1326, 1272], [1306, 1292], [1284, 1318], [1281, 1340], [1300, 1361], [1340, 1383], [1382, 1399], [1425, 1413], [1468, 1428], [1512, 1442], [1560, 1454], [1620, 1466], [1680, 1473], [1740, 1473], [1795, 1467], [1850, 1457], [1920, 1441], [2000, 1420], [2080, 1400], [2150, 1382], [2225, 1364], [2307, 1345], [2377, 1328], [2440, 1313], [2509, 1296], [2569, 1281], [2620, 1267], [2680, 1249], [2740, 1231], [2800, 1213]].map(q => yere(...q)));
  const boy = [0];
  for (let i = 1; i < yol.length; i++) boy[i] = boy[i - 1] + Math.hypot(yol[i][0] - yol[i - 1][0], yol[i][1] - yol[i - 1][1]);
  const TOP = boy[boy.length - 1];
  const yerde = s => {
    s = Math.max(0, Math.min(TOP, s));
    let i = 1; while (i < boy.length - 1 && boy[i] < s) i++;
    const t = (s - boy[i - 1]) / (boy[i] - boy[i - 1]);
    return [0, 1].map(e => yol[i - 1][e] + (yol[i][e] - yol[i - 1][e]) * t);
  };
  const B = 1.3; // gerçeğinden biraz iri, uzaktan seçilsin
  const ciz = cizici(kamyonG);
  const gunes = [-.45, -.35, .82]; // ışık soldan ve önden
  const boya = (hex, k) => 'rgb(' + [1, 3, 5].map(i => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).join() + ')';
  const kamyon = s => {
    const arka = yerde(s), on = yerde(s + 5.5 * B);
    const u = Math.hypot(on[0] - arka[0], on[1] - arka[1]) || 1;
    const f = [(on[0] - arka[0]) / u, (on[1] - arka[1]) / u], r = [f[1], -f[0]]; // ileri, sağ
    const N = (a, b, h) => [arka[0] + (f[0] * a + r[0] * b) * B, arka[1] + (f[1] * a + r[1] * b) * B, h * B];
    const out = [];
    const yuz = (k, renk, n) => { // n: araca göre yön
      const w = [f[0] * n[0] + r[0] * n[1], f[1] * n[0] + r[1] * n[1], n[2]];
      const m = k[0].map((_, e) => (k[0][e] + k[2][e]) / 2);
      if (-w[0] * m[0] - w[1] * m[1] + w[2] * (YUK - m[2]) <= 0) return; // arkası dönük
      const isik = Math.max(0, w[0] * gunes[0] + w[1] * gunes[1] + w[2] * gunes[2]);
      out.push([k.map(ekrana), boya(renk, .66 + .42 * isik)]);
    };
    const kutu = (a, b, c, h1, h2, renk, tavan = renk) => {
      yuz([N(a, -c, h1), N(b, -c, h1), N(b, -c, h2), N(a, -c, h2)], renk, [0, -1, 0]);
      yuz([N(a, c, h1), N(b, c, h1), N(b, c, h2), N(a, c, h2)], renk, [0, 1, 0]);
      yuz([N(a, -c, h1), N(a, c, h1), N(a, c, h2), N(a, -c, h2)], renk, [-1, 0, 0]);
      yuz([N(b, -c, h1), N(b, c, h1), N(b, c, h2), N(b, -c, h2)], renk, [1, 0, 0]);
      yuz([N(a, -c, h2), N(b, -c, h2), N(b, c, h2), N(a, c, h2)], tavan, [0, 0, 1]);
    };
    // gölge
    const gl = [[-1.6, -1.2], [6.5, -1.2], [6.5, 1.2], [-1.6, 1.2]].map(([a, b]) => { const q = N(a, b, 0); return ekrana([q[0] + 1.3, q[1] + .5, 0]); });
    out.push([gl, '#10181c', .42]);
    const teker = () => { for (const a of [-.3, .9, 5.2]) for (const c of [-1.2, 1.2]) {
      const k = []; for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6; k.push(N(a + .5 * Math.cos(t), c, .5 + .5 * Math.sin(t))); }
      yuz2(k, c); } };
    const yuz2 = (k, c) => { const n = [r[0] * c, r[1] * c]; if (-n[0] * k[0][0] - n[1] * k[0][1] > 0) out.push([k.map(ekrana), '#1b2126']); };
    const kasa = () => {
      kutu(-1.6, 4.2, 1.22, .75, 3.5, '#dfe5e6', '#e9edec');
      for (const c of [-1.23, 1.23]) {
        yuz([N(-1.6, c, .75), N(4.2, c, .75), N(4.2, c, 1.35), N(-1.6, c, 1.35)], '#35a566', [0, Math.sign(c), 0]);
        // şimşek: elektrikli araç işareti
        yuz([N(1.5, c, 3.05), N(.75, c, 2.2), N(1.3, c, 2.2), N(1.05, c, 1.55), N(1.95, c, 2.45), N(1.4, c, 2.45)], '#35a566', [0, Math.sign(c), 0]);
      }
    };
    const kabin = () => {
      kutu(4.4, 6.4, 1.15, .6, 2.75, '#2f9f62', '#3fb374');
      yuz([N(6.41, -1, 1.65), N(6.41, 1, 1.65), N(6.41, 1, 2.55), N(6.41, -1, 2.55)], '#263a4a', [1, 0, 0]);
      for (const c of [-1.16, 1.16]) yuz([N(5.2, c, 1.65), N(6.2, c, 1.65), N(6.2, c, 2.5), N(5.2, c, 2.5)], '#263a4a', [0, Math.sign(c), 0]);
    };
    teker();
    // uzakta olan önce çizilir
    if (f[1] > 0) { kabin(); kasa(); } else { kasa(); kabin(); }
    ciz(out);
  };

  /* ---- Kuşlar ---- */
  const kusCiz = cizici(kusG);
  const vadi = egri([[-60, 1180, .9], [180, 1120, .84], [420, 1075, .76], [640, 1010, .64], [850, 960, .5], [1040, 905, .38], [1200, 850, .27], [1330, 805, .18]]);
  const suru = (y, n, sure, bas, renk) => Array.from({ length: n }, (_, i) => ({
    y, sure, bas, renk,
    gec: i * .021 + (i % 3) * .006, yan: ((i * 7) % 5 - 2) * 15, boy: .88 + (i * 37 % 10) / 42, faz: i * 1.9, hiz: 7.6 + (i * 13 % 7) / 5
  }));
  const kuslar = suru(vadi, 5, 40, 0, [240, 243, 244]);
  const kus = (k, zaman, out) => {
    const p = ((zaman - k.bas) / k.sure % 1 + 1) % 1 * 1.35 - k.gec;
    if (p <= 0 || p >= 1) return;
    const q = p * (k.y.length - 2), i = Math.floor(q), t = q - i, a = k.y[i], b = k.y[i + 1];
    const s = (a[2] + (b[2] - a[2]) * t) * 27 * k.boy;
    const oy = Math.sin(zaman * .7 + k.faz);
    const X = a[0] + (b[0] - a[0]) * t + oy * .35 * s, Y = a[1] + (b[1] - a[1]) * t + (k.yan + Math.cos(zaman * .9 + k.faz) * 7) * s / 27;
    // uçuş yönü: hem yana hem uzağa
    const sag = Math.sign(b[0] - a[0]), f = [sag * .8, .6], r = [.6, -sag * .8];
    // birkaç kanat çırpışı, ardından süzülme
    const guc = Math.min(1, Math.max(0, .5 + 1.5 * Math.sin(zaman * .75 + k.faz * 2.3)));
    const w = zaman * k.hiz + k.faz;
    const ic = .16 + guc * .62 * Math.sin(w), dis = ic * .55 - .1 + guc * .75 * Math.sin(w - 1.05);
    const E = (ile, yan, h) => { // ileri, yan, yukarı → ekran; bakış biraz alttan/üstten
      const x = f[0] * ile + r[0] * yan, d = f[1] * ile + r[1] * yan;
      return [X + x * s, Y - (h + d * .28) * s];
    };
    const op = Math.min(1, p * 14, (1 - p) * 9) * .94, ton = m => 'rgb(' + k.renk.map(c => Math.round(c * m)).join() + ')';
    const kanat = y => {
      const c1 = Math.cos(ic), s1 = Math.sin(ic), c2 = Math.cos(dis), s2 = Math.sin(dis);
      const o = .52, u = .72, cek = guc * .1 * (1 - Math.sin(w));
      const D = [y * o * c1, o * s1], U = [D[0] + y * u * c2, D[1] + u * s2], O = [(D[0] + U[0]) / 2, (D[1] + U[1]) / 2 + .02];
      out.push([[E(.2, 0, .03), E(.31, D[0] * .6, D[1] * .6 + .02), E(.3, ...D), E(-.06, ...D), E(-.16, D[0] * .5, D[1] * .5), E(-.15, 0, .02)], ton(y * r[1] > 0 ? .84 : 1), op]);
      out.push([[E(.3, ...D), E(.2 - cek, ...O), E(-.12 - cek * 2, ...U), E(-.17 - cek, O[0], O[1] - .01), E(-.06, ...D)], ton(y * r[1] > 0 ? .7 : .84), op]);
    };
    kanat(r[1] > 0 ? 1 : -1); // uzaktaki kanat
    out.push([[E(.55, 0, .03), E(.44, 0, .1), E(.28, 0, .11), E(-.1, 0, .09), E(-.38, 0, .04), E(-.66, .1, .02), E(-.66, -.1, 0), E(-.36, 0, -.03), E(.02, 0, -.08), E(.3, 0, -.05), E(.44, 0, 0)], ton(.92), op]);
    kanat(r[1] > 0 ? -1 : 1);
  };

  /* ---- Döngü ---- */
  const SURE = 30, BEKLE = 2.5; // yol süresi ve kapıda bekleme (saniye)
  const kare = t => {
    kanatlar.forEach((k, i) => k.setAttribute('transform', `rotate(${(t * (i ? 46 : 54) + i * 40) % 360})`));
    const c = t % (SURE + BEKLE + 3), g = Math.max(0, c - BEKLE), h = 3.2; // ilk 3 sn hızlanır
    const v = TOP / (SURE - h / 2), s = g < h ? v * g * g / (2 * h) : v * (g - h / 2);
    kamyonG.setAttribute('opacity', Math.min(1, c / .8, Math.max(0, (SURE + BEKLE - c) / .3)).toFixed(2));
    if (s < TOP) kamyon(s);
    const liste = []; kuslar.forEach(k => kus(k, t, liste)); kusCiz(liste);
  };
  window.kapakKare = kare;
  if (sakin) { kare(15); return; }
  let gorunur = true, t0 = null, durak = 9;
  new IntersectionObserver(e => { gorunur = e[0].isIntersecting; if (gorunur) requestAnimationFrame(don); }).observe(sahne);
  let sira = 0;
  function don(z) {
    const no = ++sira; if (!gorunur) { t0 = null; return; }
    if (t0 !== null) durak += Math.min(.1, (z - t0) / 1000);
    t0 = z; kare(durak);
    requestAnimationFrame(y => { if (no === sira) don(y); });
  }
  requestAnimationFrame(don);
})();
