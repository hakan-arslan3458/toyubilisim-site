// piyasa.json verisinden sayfa içeriğini üretir. Doğrudan çalıştırılırsa piyasa.html, haberler.html ve index.html içindeki işaretli bölümleri yeniler.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {baslikla} from './baslik.mjs';
import {writeSeo} from './piyasa-seo.mjs';
const AY=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
const k=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const n=x=>x==null?'<span class="yok">–</span>':x.toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
const ayAd=a=>AY[+a.slice(5)-1]+' '+a.slice(0,4), gun=t=>`${+t.slice(8)} ${AY[+t.slice(5,7)-1]} ${t.slice(0,4)}`;
/** Arama sonuçlarında görünen başlık ve açıklama; en son tamamlanan aya göre değişir. */
export function ust(v){
 const a=Object.keys(v.ptf).filter(a=>!v.ptf[a].kismi).sort().at(-1),g=v.yekdemGerceklesen[a];
 return {baslik:`PTF ve YEKDEM Fiyatları ${ayAd(a)} | TOYU`,aciklama:`${ayAd(a)} PTF ortalaması ${n(v.ptf[a].a)} TL/MWh${g!=null?`, gerçekleşen YEKDEM ${n(g)} TL/MWh`:''}. Aylık PTF tablosu ve EPDK YEKDEM tahminleri.`}}
const veriSeti=v=>`<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':'Dataset',name:'Türkiye aylık PTF ve YEKDEM değerleri',description:'Türkiye elektrik piyasasında aylık ortalama Piyasa Takas Fiyatı (PTF), EPDK YEKDEM birim maliyeti tahminleri ve gerçekleşen YEKDEM birim maliyeti, TL/MWh.',url:'https://www.toyubilisim.com.tr/piyasa.html',inLanguage:'tr',temporalCoverage:Object.keys(v.ptf).sort()[0]+'/..',spatialCoverage:'Türkiye',dateModified:v.guncel,isAccessibleForFree:true,isBasedOn:['https://www.epias.com.tr/','https://www.resmigazete.gov.tr/'],creator:{'@type':'Organization',name:'Toyu Bilişim',url:'https://www.toyubilisim.com.tr/'},distribution:[{'@type':'DataDownload',encodingFormat:'application/json',contentUrl:'https://www.toyubilisim.com.tr/piyasa.json'},{'@type':'DataDownload',encodingFormat:'text/csv',contentUrl:'https://www.toyubilisim.com.tr/ptf-yekdem-verileri.csv'}]}).replace(/</g,'\\u003c')}</script>`;
export function icerik(v,bugun=new Date(Date.now()+108e5).toISOString().slice(0,7)){
 const not=a=>a>=bugun?'ay sürüyor':'kesinleşmedi';
 const son=Object.keys(v.ptf).sort().at(-1),yil=+son.slice(0,4),P=v.ptf,G=v.yekdemGerceklesen;
 const tahmin=a=>{if(v.yekdemTahminElle?.[a]!=null)return v.yekdemTahminElle[a];let d=null;for(const t of v.yekdemTahmin)if(a in t.deger)d=t.deger[a];return d};
 const anahtar=(y,i)=>`${y}-${String(i+1).padStart(2,'0')}`,once=P[anahtar(yil-1,+son.slice(5)-1)];
 const ayOnce=son.slice(5)==='01'?anahtar(yil-1,11):anahtar(yil,+son.slice(5)-2);
 const fark=(a,b)=>{const f=(a/b-1)*100;return `${Math.abs(f).toLocaleString('tr-TR',{maximumFractionDigits:1})}`.replace(/^/,'%')+(f<0?' düşük':' yüksek')};
 const tam=y=>Object.keys(P).filter(a=>a.startsWith(y+'-')&&!P[a].kismi),oYil=tam(yil).length?yil:yil-1,aylar=tam(oYil),ort=aylar.reduce((t,a)=>t+P[a].a,0)/aylar.length;
 const tYil=Math.max(...v.yekdemTahmin.flatMap(t=>Object.keys(t.deger).map(a=>+a.slice(0,4))));
 const tAy=bugun,tSon=tahmin(tAy)!=null?tAy:son;
 const enb=Math.max(...[yil-1,yil].flatMap(y=>AY.map((_,i)=>P[anahtar(y,i)]?.a||0))),tavan=Math.ceil(enb/1000)*1000;
 const gAy=Object.keys(G).sort().at(-1);
 return baslikla(`${veriSeti(v)}<div class="bolum ic piyasa">
<dl class="ozet"><div><dt>${ayAd(son)} PTF ortalaması</dt><dd>${n(P[son].a)} <small>TL/MWh</small><p>${P[son].kismi?(son>=bugun?'Ay sürüyor, kesin değer ay sonunda belli olur':'Ay bitmeden girilen değer, henüz kesinleşmedi'):P[ayOnce]?`Önceki aydan ${fark(P[son].a,P[ayOnce].a)}`:''}${!P[son].kismi&&once?`, geçen yılın aynı ayından ${fark(P[son].a,once.a)}`:''}.</p></dd></div>
<div><dt>${oYil} yılı PTF ortalaması</dt><dd>${n(ort)} <small>TL/MWh</small><p>Tamamlanan ${aylar.length} ayın basit ortalaması.</p></dd></div>
<div><dt>${ayAd(tSon)} YEKDEM tahmini</dt><dd>${n(tahmin(tSon))} <small>TL/MWh</small><p>EPDK’nın öngördüğü birim maliyet.</p></dd></div>${gAy?`<div><dt>${ayAd(gAy)} gerçekleşen YEKDEM</dt><dd>${n(G[gAy])} <small>TL/MWh</small><p>EPİAŞ’ın yayımladığı birim maliyet.</p></dd></div>`:''}</dl>
<section aria-labelledby="pg"><div class="pbas"><h2 id="pg">Aylara göre PTF ortalaması</h2><p class="acar"><span><i class="o"></i>${yil-1}</span><span><i class="b"></i>${yil}</span></p></div>
<div class="pgrafik" role="img" aria-label="${yil-1} ve ${yil} aylık PTF ortalamaları. Değerler aşağıdaki tabloda."><div class="olcek">${[1,.5,0].map(x=>`<span>${(tavan*x).toLocaleString('tr-TR')}</span>`).join('')}</div>${AY.map((ad,i)=>`<div class="pay"><div>${[yil-1,yil].map(y=>{const d=P[anahtar(y,i)];return `<i class="${y===yil?'b':'o'}${d?.kismi?' kismi':''}" style="height:${d?(d.a/tavan*100).toFixed(1):0}%"${d?` title="${ad} ${y}: ${n(d.a)} TL/MWh${d.kismi?`, ${not(anahtar(y,i))}`:''}"`:''}></i>`}).join('')}</div><span>${ad.slice(0,3)}</span></div>`).join('')}</div><p class="dip">Aritmetik ortalama, TL/MWh.</p></section>
<section aria-labelledby="pt"><h2 id="pt">${yil} PTF ve YEKDEM tablosu</h2><div class="tablo-kaydir" tabindex="0" role="region" aria-label="Veri tablosu, gerekirse yatay kaydırın"><table><thead><tr><th scope="col">Ay</th><th scope="col">PTF ortalaması</th><th scope="col">Ağırlıklı PTF</th><th scope="col">${yil-1} PTF ortalaması</th><th scope="col">YEKDEM tahmini</th>${gAy?'<th scope="col">Gerçekleşen YEKDEM</th>':''}</tr></thead><tbody>${AY.map((ad,i)=>{const a=anahtar(yil,i);return `<tr><th scope="row"><a href="saatlik-ptf.html?ay=${a}">${ad}</a>${P[a]?.kismi?` <small>${not(a)}</small>`:''}</th><td>${n(P[a]?.a)}</td><td>${n(P[a]?.w)}</td><td>${n(P[anahtar(yil-1,i)]?.a)}</td><td>${n(tahmin(a))}</td>${gAy?`<td>${n(G[a])}</td>`:''}</tr>`}).join('')}</tbody></table></div>
<p class="dip">Bütün değerler TL/MWh, KDV hariç. 1.000 TL/MWh, kilovatsaat başına 1 TL demektir. YEKDEM tahmini sütununda her ay için EPDK’nın en son açıkladığı değer yer alır.${gAy?' Gerçekleşen YEKDEM, EPİAŞ’ın o ay için ilk yayımladığı birim fiyattır; sonraki aylarda küçük düzeltmeler yapılabilir.':''}</p></section>
<section aria-labelledby="pk"><h2 id="pk">EPDK ${tYil} tahminini ne zaman değiştirdi?</h2><div class="tablo-kaydir" tabindex="0" role="region" aria-label="Veri tablosu, gerekirse yatay kaydırın"><table><thead><tr><th scope="col">Resmî Gazete</th>${AY.map(a=>`<th scope="col">${a.slice(0,3)}</th>`).join('')}</tr></thead><tbody>${v.yekdemTahmin.filter(t=>Object.keys(t.deger).some(a=>a.startsWith(tYil+'-'))).map(t=>`<tr><th scope="row"><a href="${k(t.url)}" title="${k(t.karar)}">${gun(t.tarih)}</a></th>${AY.map((_,i)=>`<td>${n(t.deger[anahtar(tYil,i)])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>
<p class="dip">Kaynaklar: PTF için <a href="https://www.epias.com.tr/">EPİAŞ</a> Elektrik Piyasaları Aylık Raporları, YEKDEM tahmini için Resmî Gazete’de yayımlanan EPDK kararları${gAy?', gerçekleşen YEKDEM için EPİAŞ Şeffaflık Platformu':''}.${v.guncel?` Son güncelleme: ${gun(v.guncel)}.`:''} Bilgi amaçlıdır; sözleşme ve fatura işlemlerinde resmî yayınları esas alın.</p></div>`)}
/** Haberler sayfasındaki liste. */
export const haberler=v=>`<section class="bolum ic haberler" aria-label="Haber listesi"><ul>${v.haberler.map(h=>`<li><a href="${k(h.url)}" target="_blank" rel="noopener"><span>${k(h.kaynak)}, ${gun(h.tarih)}</span><b>${k(h.baslik)}</b></a></li>`).join('')}</ul>${v.haberKontrol?`<p class="dip">Kaynaklar en son ${gun(v.haberKontrol)} tarihinde kontrol edildi.</p>`:''}</section>`;
/** Ana sayfadaki kısa bölüm: son kesin değerler, son 12 ayın PTF'si ve üç haber. */
export function ozet(v){
 const P=v.ptf,G=v.yekdemGerceklesen,hep=Object.keys(P).sort(),tam=hep.filter(a=>!P[a].kismi).at(-1),g=Object.keys(G).sort().at(-1),ay=hep.slice(-12),enb=Math.max(...ay.map(a=>P[a].a));
 return baslikla(`<section class="sondurum ic" aria-labelledby="sd"><div><h2 id="sd">Piyasada son durum</h2><dl class="rakamlar"><div><dt>${ayAd(tam)} PTF ortalaması</dt><dd>${n(P[tam].a)} <small>TL/MWh</small></dd></div>${g?`<div><dt>${ayAd(g)} gerçekleşen YEKDEM</dt><dd>${n(G[g])} <small>TL/MWh</small></dd></div>`:''}</dl>
<div class="aylar" role="img" aria-label="Son ${ay.length} ayın PTF ortalamaları">${ay.map(a=>`<div${P[a].kismi?' class="kismi"':a===tam?' class="son"':''} title="${ayAd(a)}: ${n(P[a].a)} TL/MWh${P[a].kismi?', kesinleşmedi':''}"><i style="height:${Math.round(P[a].a/enb*100)}px"></i>${AY[+a.slice(5)-1].slice(0,3)}</div>`).join('')}</div><p class="aciknot">Aylık PTF ortalaması.${ay.some(a=>P[a].kismi)?' Taralı ay henüz kesinleşmedi.':''}${v.guncel?` Veri güncellemesi: ${gun(v.guncel)}.`:''}</p><a class="tumu" href="piyasa.html">Aylık PTF ve YEKDEM tablosu</a></div>
<div><h2>Sektörden haberler</h2><div class="sonhaber">${v.haberler.slice(0,3).map(h=>`<a href="${k(h.url)}" target="_blank" rel="noopener">${k(h.baslik)}<small>${k(h.kaynak)}, ${gun(h.tarih)}</small></a>`).join('')}</div><a class="tumu" href="haberler.html">Tüm haberler</a></div></section>`)}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const kok=new URL('..',import.meta.url),f=new URL('piyasa.html',kok),h=fs.readFileSync(f,'utf8'),v=JSON.parse(fs.readFileSync(new URL('piyasa.json',kok))),u=ust(v);
 const y=h.replace(/<!--veri-->[\s\S]*<!--\/veri-->/,()=>`<!--veri-->${icerik(v)}<!--/veri-->`)
  .replace(/<title>[^<]*/,()=>'<title>'+u.baslik).replace(/(property="og:title" content=")[^"]*/,(_,a)=>a+u.baslik).replace(/((?:name="description"|property="og:description") content=")[^"]*/g,(_,a)=>a+u.aciklama);
 if(!y.includes('<!--/veri-->'))throw new Error('İşaretli bölüm bulunamadı');
 fs.writeFileSync(f,y);
 const hf=new URL('haberler.html',kok),hh=fs.readFileSync(hf,'utf8');if(!hh.includes('<!--/haber-->'))throw new Error('Haberler sayfasında işaretli bölüm bulunamadı');
 fs.writeFileSync(hf,hh.replace(/<!--haber-->[\s\S]*<!--\/haber-->/,()=>`<!--haber-->${haberler(v)}<!--/haber-->`));
 const i=new URL('index.html',kok),e=fs.readFileSync(i,'utf8');if(!e.includes('<!--/ozet-->'))throw new Error('Ana sayfada işaretli bölüm bulunamadı');
 fs.writeFileSync(i,e.replace(/<!--ozet-->[\s\S]*<!--\/ozet-->/,()=>`<!--ozet-->${ozet(v)}<!--/ozet-->`));
 const s=new URL('sitemap.xml',kok);fs.writeFileSync(s,fs.readFileSync(s,'utf8').replace(/(piyasa\.html<\/loc><lastmod>)[^<]*/,(_,a)=>a+[v.guncel,'2026-12-25'].sort().at(-1)).replace(/(haberler\.html<\/loc><lastmod>)[^<]*/,(_,a)=>a+v.haberler[0].tarih));writeSeo(kok,v)}
