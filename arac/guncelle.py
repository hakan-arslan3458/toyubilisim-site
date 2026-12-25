"""piyasa.json dosyasını günceller: yeni ayın PTF ortalaması (EPİAŞ aylık raporu) ve sektör haberi başlıkları."""
import datetime as dt, email.utils, io, json, os, pathlib, re, sys, urllib.error, urllib.request
import xml.etree.ElementTree as ET
from urllib.parse import urlparse
import pypdf

DOSYA = pathlib.Path(__file__).resolve().parent.parent / 'piyasa.json'
AYLAR = 'Ocak Subat Mart Nisan Mayis Haziran Temmuz Agustos Eylul Ekim Kasim Aralik'.split()
AKISLAR = [('Enerji Günlüğü', 'https://www.enerjigunlugu.net/rss'), ('Yeşil Ekonomi', 'https://yesilekonomi.com/feed/'), ('Yeşil Haber', 'https://yesilhaber.net/feed/')]
ILGILI = re.compile(r"EPDK|EPİAŞ|TEİAŞ|YEKDEM|YEKA|lisanssız|mahsuplaş|serbest tüketici|elektrik (fiyat|tarife|piyasa|fatura|üretim|tüketim)|enerji (verimliliğ|desteğ)|\bVAP\b|SKDM|emisyon faktör|karbon (fiyat|vergi|piyasa)|\bETS\b|depolamalı|\bGES\b|\bRES\b|\bHES\b|toplayıcı|talep toplama|dengeleme|kapasite mekanizma|elektrik (şebeke|dağıtım|iletim|ticaret)|(güneş|rüzg[aâ]r) enerji|şarj istasyon|çatı", re.I)
DISLA = re.compile(r"spot elektrik|petrol|motorin|akaryakıt|boru hat|opet|akpet|tpao|doğal ?gaz|lng|nükleer|cezaevi|foto galeri|atadı|genel müdür|\bABD|almanya|avrupa|britanya|ingiltere|hindistan|mısır|romanya|macaristan|norveç|ırak|masdar|çin\b|italya|ispanya|fransa|ukrayna|suudi|yunanistan|bulgaristan|polonya|litvanya|portekiz|nijerya|özbekistan|azerbaycan|avustralya|japonya|brezilya|\bAB\b", re.I)

def indir(url):
    r = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (veri guncelleyici)'})
    with urllib.request.urlopen(r, timeout=60) as y: return y.read()

def sonraki(y, a): return (y + a // 12, a % 12 + 1)
def sayi(x): return float(x.replace('.', '').replace(',', '.'))

def ptf_oku(pdf, y, a):
    t = '\n'.join(s.extract_text() for s in pypdf.PdfReader(io.BytesIO(pdf)).pages)
    ad = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'][a-1]
    if f'{ad} {y}' not in t: raise ValueError(f'Rapor {ad} {y} dönemine ait görünmüyor')
    d = {'a': sayi(re.search(r'aritmetik\s+ortalama\s+PTF\s+([\d.,]+\d)', t)[1]), 'w': sayi(re.search(r'Ağırlıklı Ortalama PTF\s+([\d.,]+\d)', t)[1])}
    if not all(0 < x < 20000 for x in d.values()) or not 0.4 < d['a'] / d['w'] < 1.3: raise ValueError(f'Beklenmeyen PTF: {d}')
    return d

def ptf(v, bugun):
    # Tamamlanmış ayların raporunu yeniden kontrol et: son aya ait panel ön verisi,
    # rapor yayımlandığında o ayın atlanmasına neden olmamalı.
    kapali = f'{bugun.year}-{bugun.month:02}'
    eksik_aylar = sorted(k for k, d in v['ptf'].items() if k < kapali and d.get('kismi'))
    if eksik_aylar:
        y, a = map(int, eksik_aylar[0].split('-'))
    else:
        y, a = map(int, max(v['ptf']).split('-')); y, a = sonraki(y, a)
    while (y, a) < (bugun.year, bugun.month):
        for k in (sonraki(y, a), sonraki(*sonraki(y, a))):
            try: pdf = indir(f'https://www.epias.com.tr/wp-content/uploads/{k[0]}/{k[1]:02}/{AYLAR[a-1]}-{y}-Elektrik-Piyasalari-Raporu.pdf'); break
            except urllib.error.HTTPError as h:
                if h.code != 404: raise
        else: return (y, a)  # rapor henüz yok
        v['ptf'][f'{y}-{a:02}'] = ptf_oku(pdf, y, a); y, a = sonraki(y, a)

def haberler(v, bugun):
    okunan = 0
    tum = {h['url']: h for h in v.get('haberOto', v['haberler'])}
    for ad, url in AKISLAR:
        try: kok = ET.fromstring(indir(url).strip())
        except Exception as h: print('Akış okunamadı:', ad, h); continue
        okunan += 1
        for i in kok.iter('item'):
            b, l = ' '.join((i.findtext('title') or '').split()), (i.findtext('link') or '').strip()
            if not b or len(b) > 200 or not ILGILI.search(b) or DISLA.search(b): continue
            if urlparse(l).scheme != 'https' or urlparse(l).hostname != urlparse(url).hostname: continue
            tum[l] = {'baslik': b, 'url': l, 'kaynak': ad, 'tarih': email.utils.parsedate_to_datetime(i.findtext('pubDate')).astimezone(dt.timezone(dt.timedelta(hours=3))).date().isoformat()}
    v['haberOto'] = sorted(tum.values(), key=lambda h: h['tarih'], reverse=True)[:40]
    if not okunan: raise ValueError('Haber akışlarının hiçbiri okunamadı')
    v['haberKontrol'] = bugun.isoformat()

def haber_sec(v, bugun):
    """Sitede görünen 12 haber: panelden eklenenler (30 gün) ve gizlenmemiş otomatik haberler."""
    p = v.get('haberPanel', {'ekle': [], 'gizle': []})
    sinir = (bugun - dt.timedelta(days=30)).isoformat()
    sec = [{**h, 'elle': True} for h in sorted(p['ekle'], key=lambda h: h['tarih'], reverse=True) if h['tarih'] >= sinir][:12]
    disla, sayac = {h['url'] for h in p['ekle'] + p['gizle']}, {}
    for h in v.get('haberOto', [h for h in v['haberler'] if not h.get('elle')]):
        if h['url'] in disla or len(sec) == 12: continue
        sayac[h['kaynak']] = sayac.get(h['kaynak'], 0) + 1
        if sayac[h['kaynak']] <= 5: sec.append(h)
    v['haberler'] = sorted(sec, key=lambda h: h['tarih'], reverse=True)

def panel(v, gelen, bugun):
    """Yönetici panelinde girilen değerleri uygular. Panel, otomatik değerlerin önündedir; null değeri kaldırır."""
    gelen = dict(gelen); n = gelen.pop('haber', {'ekle': [], 'gizle': []})
    for h in n['ekle'] + n['gizle']:
        if not re.match(r'https?://', h['url']): raise ValueError('Geçersiz haber bağlantısı')
    v['haberPanel'] = {'ekle': [{a: str(h[a]) for a in ('baslik', 'url', 'kaynak', 'tarih')} for h in n['ekle']], 'gizle': [{'url': h['url']} for h in n['gizle']]}
    for h in v['haberPanel']['ekle']: dt.date.fromisoformat(h['tarih'])
    elle = v.setdefault('yekdemTahminElle', {})
    for ay, d in sorted(gelen.items()):
        if not re.fullmatch(r'20\d\d-(0[1-9]|1[0-2])', ay): raise ValueError(f'Geçersiz ay: {ay}')
        for x in d.values():
            if x is not None and (isinstance(x, bool) or not isinstance(x, (int, float)) or not 0 <= x < 20000): raise ValueError(f'Geçersiz değer: {ay}')
        if 'ptf' in d or 'agirlikli' in d:
            o = v['ptf'].pop(ay, {})
            p = {'a': d.get('ptf', o.get('a')), 'w': d.get('agirlikli', o.get('w'))}
            # Ay bitmeden girilen değer, ay bittikten sonra değiştirilene kadar kesinleşmemiş sayılır.
            if ay >= f'{bugun.year}-{bugun.month:02}' or (o.get('kismi') and (o['a'], o['w']) == (p['a'], p['w'])): p['kismi'] = True
            if p['a'] is not None: v['ptf'][ay] = p
        for alan, hedef in (('tahmin', elle), ('gerceklesen', v['yekdemGerceklesen'])):
            if alan in d:
                hedef.pop(ay, None)
                if d[alan] is not None: hedef[ay] = d[alan]
    for k in ('ptf', 'yekdemTahminElle', 'yekdemGerceklesen'): v[k] = dict(sorted(v[k].items()))
    if not v['ptf']: raise ValueError('PTF listesi boş kalamaz')

def panel_oku():
    y = json.loads(indir(os.environ['PANEL_ADRESI'] + '?veri=fiyat'))
    if not y.get('tamam') or not isinstance(y.get('fiyat'), dict): raise ValueError(f'Panel yanıtı beklenmedik: {str(y)[:200]}')
    return y['fiyat']

if __name__ == '__main__':
    v = json.loads(DOSYA.read_text()); once = json.dumps(v)
    bugun = dt.datetime.now(dt.timezone(dt.timedelta(hours=3))).date()
    # Her çalışma haber, PTF ve paneli yeniler; SESSIZ çalışmalar geçici kesintide uyarı göndermez.
    hata = eksik = None; tam = os.environ.get('SESSIZ') != 'true'
    try: haberler(v, bugun)
    except Exception as h: hata = h
    try: eksik = ptf(v, bugun)
    except Exception as h: hata = h
    try: yeni = json.loads(json.dumps(v)); panel(yeni, panel_oku(), bugun); v = yeni
    except Exception as h: hata = hata or h
    haber_sec(v, bugun)
    fiyat = lambda x: json.dumps({a: b for a, b in x.items() if not a.startswith('haber')})  # 'guncel' fiyat sayfasında görünür
    if fiyat(v) != fiyat(json.loads(once)): v['guncel'] = bugun.isoformat()
    if json.dumps(v) != once: DOSYA.write_text(json.dumps(v, ensure_ascii=False, indent=1))
    print('Son PTF ayı:', max(v['ptf']), '| haber:', len(v['haberler']))
    # Dosya yazıldıktan sonra uyar: iş akışı hata verir, GitHub e-posta gönderir.
    if hata: print('Uyarı:', hata)
    if not tam: hata = None
    if tam and eksik and (bugun - dt.date(*sonraki(*eksik), 1)).days > 15: hata = f'{eksik} raporu hâlâ bulunamadı'; print(hata)
    if tam and not v.get('yekdemTahminElle', {}).get(f'{bugun.year}-{bugun.month:02}') and not any(f'{bugun.year}-{bugun.month:02}' in k['deger'] for k in v['yekdemTahmin']) and bugun.day > 5: hata = 'Bu ay için EPDK YEKDEM tahmini girilmemiş'; print(hata)
    pathlib.Path('/tmp/uyari').write_text(str(hata or ''))
