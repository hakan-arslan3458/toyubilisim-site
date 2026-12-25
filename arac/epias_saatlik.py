"""Fetch only public-market day-ahead hourly PTF; no account/session data published."""
import calendar
import csv
import datetime as dt
import io
import json
import math
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from zoneinfo import ZoneInfo

TZ = ZoneInfo("Europe/Istanbul")
AUTH = "https://giris.epias.com.tr/cas/v1/tickets"
MCP = "https://seffaflik.epias.com.tr/electricity-service/v1/markets/dam/data/mcp"
ROOT = Path(__file__).resolve().parents[1]
START, END = "<!--saatlik-ptf-->", "<!--/saatlik-ptf-->"

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def post(url, body, headers, expected):
    req = urllib.request.Request(url, data=body, headers=headers, method="POST")
    try:
        with urllib.request.build_opener(NoRedirect()).open(req, timeout=30) as res:
            if res.status != expected:
                raise RuntimeError("EPİAŞ beklenmeyen HTTP durumu.")
            return res.read(2_000_000)
    except urllib.error.HTTPError as err:
        raise RuntimeError(f"EPİAŞ HTTP {err.code}; veri değiştirilmedi.") from None
    except (urllib.error.URLError, TimeoutError):
        raise RuntimeError("EPİAŞ bağlantısı başarısız; veri değiştirilmedi.") from None

def login(user, password):
    body = urllib.parse.urlencode({"username":user,"password":password}).encode()
    token = post(AUTH, body, {"Content-Type":"application/x-www-form-urlencoded","Accept":"text/plain"}, 201).decode().strip()
    if not re.fullmatch(r"TGT-[A-Za-z0-9._-]+", token):
        raise RuntimeError("EPİAŞ oturum yanıtı geçersiz.")
    return token

def normalized(items, day):
    if not isinstance(items, list):
        raise ValueError("PTF veri listesi yok.")
    result = {}
    for item in items:
        stamp = dt.datetime.fromisoformat(item["date"])
        if stamp.tzinfo is None:
            raise ValueError("PTF zaman dilimi yok.")
        stamp = stamp.astimezone(TZ)
        if stamp.date() != day:
            continue
        # API includes an explicit hour field; date may be a day or full timestamp.
        raw = str(item.get("hour", stamp.strftime("%H:%M")))
        if not re.fullmatch(r"(?:[01]?\d|2[0-3])(?::00(?::00)?)?", raw):
            raise ValueError("PTF saat alanı geçersiz.")
        hour = int(raw.split(":")[0])
        if stamp.hour not in (0, hour) or stamp.minute != 0:
            raise ValueError("PTF tarih ve saat uyuşmuyor.")
        price = item["price"]
        if isinstance(price, bool) or not isinstance(price, (int,float)) or not math.isfinite(price):
            raise ValueError("PTF fiyatı geçersiz.")
        if hour in result:
            raise ValueError("Tekrarlanan PTF saati.")
        result[hour] = price
    if set(result) != set(range(24)):
        raise ValueError("24 saatlik PTF henüz tamamlanmadı; veri değiştirilmedi.")
    return [result[h] for h in range(24)]

def fetch_day(token, day):
    start = dt.datetime.combine(day, dt.time.min, TZ)
    end = dt.datetime.combine(day, dt.time.min, TZ)
    request = json.dumps({"startDate":start.isoformat(),"endDate":end.isoformat(),"page":{"number":1,"size":24,"sort":{"direction":"ASC","field":"date"}}}).encode()
    data = json.loads(post(MCP, request, {"Content-Type":"application/json","Accept":"application/json","TGT":token}, 200))
    return normalized(data["items"], day)

def number(x):
    return f"{x:,.2f}".replace(",", "_").replace(".", ",").replace("_", ".")

def render(days, update):
    dates = sorted(days)
    cols = "".join(f'<th scope="col">{dt.date.fromisoformat(d).strftime("%d.%m.%Y")}</th>' for d in dates)
    rows = "".join(f'<tr><th scope="row">{h:02}:00</th>' + "".join(f"<td>{number(days[d][h])}</td>" for d in dates) + "</tr>" for h in range(24))
    stats = "".join(f'<li><strong>{dt.date.fromisoformat(d).strftime("%d.%m.%Y")}</strong> – Ortalama: {number(sum(days[d])/24)}, en düşük: {number(min(days[d]))}, en yüksek: {number(max(days[d]))} TL/MWh.</li>' for d in dates)
    display = dt.datetime.fromisoformat(update).strftime("%d.%m.%Y %H:%M")
    return f'<section class="bolum ic piyasa" id="saatlik-ptf" aria-labelledby="saatlik-baslik"><h2 id="saatlik-baslik">Saatlik PTF fiyatları – Gün Öncesi Piyasası</h2><p>Verinin son başarılı alınma zamanı: {display} (Türkiye saati). Tablo tarihleri sabittir; güncel olmayan fiyatları bugünün fiyatı olarak kullanmayınız.</p><ul>{stats}</ul><div class="tablo-kaydir" tabindex="0" role="region" aria-label="Saatlik PTF tablosu"><table><thead><tr><th scope="col">Saat (TSİ)</th>{cols}</tr></thead><tbody>{rows}</tbody></table></div><p class="dip">Birim: TL/MWh. Kaynak: <a href="https://seffaflik.epias.com.tr/">EPİAŞ Şeffaflık Platformu</a> (kesin PTF servisi). <a href="saatlik-ptf.csv">CSV indir</a> · <a href="saatlik-ptf.json">JSON veri</a>. YEKDEM ve diğer fatura kalemleri dahil değildir. Bilgi amaçlıdır.</p></section>'

def publish(days, update, root=ROOT):
    path = root / "piyasa.html"
    html = path.read_text(encoding="utf-8")
    if html.count(START) != 1 or html.count(END) != 1:
        raise RuntimeError("Saatlik PTF bölümü bulunamadı.")
    left, rest = html.split(START, 1)
    _, right = rest.split(END, 1)
    new_html = left + START + render(days, update) + END + right
    dataset = {"kaynak":"EPİAŞ Şeffaflık Platformu","birim":"TL/MWh","zamanDilimi":"Europe/Istanbul","sonBasariliGuncelleme":update,"gunler":days}
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(["tarih","saat_tsi","ptf_tl_mwh"])
    for day, prices in sorted(days.items()):
        for hour, price in enumerate(prices):
            writer.writerow([day,f"{hour:02}:00",price])
    (root / "saatlik-ptf.json").write_text(json.dumps(dataset,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    (root / "saatlik-ptf.csv").write_text(buffer.getvalue(),encoding="utf-8")
    path.write_text(new_html,encoding="utf-8")

def range_data(token, first, last):
    start = dt.datetime.combine(first, dt.time.min, TZ)
    end = dt.datetime.combine(last, dt.time.min, TZ)
    payload = json.dumps({"startDate":start.isoformat(),"endDate":end.isoformat(),
                          "page":{"number":1,"size":((last-first).days+1)*24,"sort":{"direction":"ASC","field":"date"}}}).encode()
    data = json.loads(post(MCP,payload,{"Content-Type":"application/json","Accept":"application/json","TGT":token},200))
    items = data["items"]
    grouped = {}
    for item in items:
        day = dt.datetime.fromisoformat(item["date"]).astimezone(TZ).date()
        grouped.setdefault(day,[]).append(item)
    out = {}
    for i in range((last-first).days+1):
        day = first + dt.timedelta(days=i)
        out[day.isoformat()] = normalized(grouped.get(day,[]),day)
    return out

def month_bounds(key):
    year, month = map(int,key.split("-"))
    return dt.date(year,month,1), dt.date(year,month,calendar.monthrange(year,month)[1])

def archive_write(root, days, update):
    folder = root / "ptf-saatlik"
    folder.mkdir(exist_ok=True)
    for key in sorted({d[:7] for d in days}):
        path = folder / (key+".json")
        old = json.loads(path.read_text(encoding="utf-8"))["gunler"] if path.exists() else {}
        old.update({d:p for d,p in days.items() if d.startswith(key)})
        old = dict(sorted(old.items()))
        dataset = {"kaynak":"EPİAŞ Şeffaflık Platformu","birim":"TL/MWh","zamanDilimi":"Europe/Istanbul","sonBasariliGuncelleme":update,"gunler":old}
        path.write_text(json.dumps(dataset,ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")
        buffer = io.StringIO()
        writer = csv.writer(buffer)
        writer.writerow(["tarih","saat_tsi","ptf_tl_mwh"])
        for day, prices in old.items():
            for hour, price in enumerate(prices):
                writer.writerow([day,f"{hour:02}:00",price])
        (folder / (key+".csv")).write_text(buffer.getvalue(),encoding="utf-8")

def archive_missing(root, key, last):
    first, _ = month_bounds(key)
    path = root / "ptf-saatlik" / (key+".json")
    known = json.loads(path.read_text(encoding="utf-8"))["gunler"] if path.exists() else {}
    return [first+dt.timedelta(days=i) for i in range((last-first).days+1)
            if (first+dt.timedelta(days=i)).isoformat() not in known]

def refresh_archive(token,today,update,root=ROOT):
    # Only published market months and the current month; never account-specific data.
    monthly = json.loads((root/"piyasa.json").read_text(encoding="utf-8"))["ptf"]
    current = today.strftime("%Y-%m")
    keys = sorted(set(monthly)|{current},reverse=True)
    budget = len(keys) if os.getenv("TUM_ARSIV")=="true" else 3
    count = failures = 0
    for key in keys:
        first,last = month_bounds(key)
        last = min(last,today)
        if last < first:
            continue
        missing = archive_missing(root,key,last)
        if not missing:
            continue
        if count >= budget:
            break
        count += 1
        try:
            # One request per month, with exact full-day completeness verification.
            days = range_data(token,missing[0],missing[-1])
            archive_write(root,days,update)
        except Exception:
            failures += 1
            print("Arşiv dönemi alınamadı: "+key+"; mevcut veriler korundu.",file=sys.stderr)
    print(f"Arşiv: {count-failures} dönem tamamlandı, {failures} dönem daha sonra tekrar denenecek.")

def main():
    user, password = os.getenv("EPIAS_USERNAME"), os.getenv("EPIAS_PASSWORD")
    if not user or not password:
        raise RuntimeError("EPİAŞ GitHub Actions Secrets eksik.")
    today = dt.datetime.now(TZ).date()
    token = login(user,password)
    print("EPİAŞ API oturumu başarıyla açıldı.",flush=True)
    days = {today.isoformat():fetch_day(token,today)}
    print("Bugünün 24 saatlik PTF verisi doğrulandı.",flush=True)
    tomorrow = today+dt.timedelta(days=1)
    try:
        days[tomorrow.isoformat()] = fetch_day(token,tomorrow)
    except Exception:
        # Before day-ahead market results are finalized, tomorrow may be unavailable.
        # Only today's verified hours are published. Scheduled 15:00 run retries.
        print("Yarının kesin PTF verisi henüz alınamadı; tahmini fiyat gösterilmiyor.",file=sys.stderr,flush=True)
    update=dt.datetime.now(TZ).isoformat(timespec="seconds")
    publish(days,update)
    archive_write(ROOT,days,update)
    refresh_archive(token,today,update)
    print(f"{len(days)*24} saatlik güncel PTF doğrulandı.")

if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        # Only log our predefined HTTP status; never echo raw upstream content or credentials.
        safe_status = re.fullmatch(r"EPİAŞ HTTP (\d{3}); veri değiştirilmedi\.",str(exc)) if isinstance(exc,RuntimeError) else None
        if safe_status: print("EPİAŞ HTTP durumu: "+safe_status.group(1),file=sys.stderr)
        print("EPİAŞ saatlik PTF alımı başarısız. Son başarılı yayın korunuyor.",file=sys.stderr)
        sys.exit(1)
