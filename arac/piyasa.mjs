// piyasa.json verisinden sayfa içeriğini üretir. Doğrudan çalıştırılırsa piyasa.html içindeki işaretli bölümü yeniler.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
const AY=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
const k=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const n=x=>x==null?'<span class="yok">–</span>':x.toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
const ayAd=a=>AY[+a.slice(5)-1]+' '+a.slice(0,4), gun=t=>`${+t.slice(8)} ${AY[+t.slice(5,7)-1]} ${t.slice(0,4)}`;
export function icerik(v,bugun=new Date(Date.now()+108e5).toISOString().slice(0,7)){
 const not=a=>a>=bugun?'ay sürüyor':'kesinleşmedi';
 const son=Object.keys(v.ptf).sort().at(-1),yil=+son.slice(0,4),P=v.ptf,G=v.yekdemGerceklesen;
 const tahmin=a=>{if(v.yekdemTahminElle?.[a]!=null)return v.yekdemTahminElle[a];let d=null;for(const t of v.yekdemTahmin)if(a in t.deger)d=t.deger[a];return d};
 const anahtar=(y,i)=>`${y}-${String(i+1).padStart(2,'0')}`,once=P[anahtar(yil-1,+son.slice(5)-1)];
 const ayOnce=son.slice(5)==='01'?anahtar(yil-1,11):anahtar(yil,+son.slice(5)-2);
 const fark=(a,b)=>{const f=(a/b-1)*100;return `${Math.abs(f).toLocaleString('tr-TR',{maximumFractionDigits:1})}`.replace(/^/,'%')+(f<0?' düşük':' yüksek')};
 const tam=y=>Object.keys(P).filter(a=>a.startsWith(y+'-')&&!P[a].kismi),oYil=tam(yil).length?yil:yil-1,aylar=tam(oYil),ort=aylar.reduce((t,a)=>t+P[a].a,0)/aylar.length;
 const tYil=Math.max(...v.yekdemTahmin.flatMap(t=>Object.keys(t.deger).map(a=>+a.slice(0,4))));
 const tAy=(v.guncel||son).slice(0,7),tSon=tahmin(tAy)!=null?tAy:son;
 const enb=Math.max(...[yil-1,yil].flatMap(y=>AY.map((_,i)=>P[anahtar(y,i)]?.a||0))),tavan=Math.ceil(enb/1000)*1000;
 const gAy=Object.keys(G).sort().at(-1);
 return `<div class="bolum ic piyasa">
<dl class="ozet"><div><dt>${ayAd(son)} PTF ortalaması</dt><dd>${n(P[son].a)} <small>TL/MWh</small></dd><p>${P[son].kismi?(son>=bugun?'Ay sürüyor, kesin değer ay sonunda belli olur':'Ay bitmeden girilen değer, henüz kesinleşmedi'):P[ayOnce]?`Önceki aydan ${fark(P[son].a,P[ayOnce].a)}`:''}${!P[son].kismi&&once?`, geçen yılın aynı ayından ${fark(P[son].a,once.a)}`:''}.</p></div>
<div><dt>${oYil} yılı PTF ortalaması</dt><dd>${n(ort)} <small>TL/MWh</small></dd><p>Tamamlanan ${aylar.length} ayın basit ortalaması.</p></div>
<div><dt>${ayAd(tSon)} YEKDEM tahmini</dt><dd>${n(tahmin(tSon))} <small>TL/MWh</small></dd><p>EPDK’nın öngördüğü birim maliyet.</p></div>${gAy?`<div><dt>${ayAd(gAy)} gerçekleşen YEKDEM</dt><dd>${n(G[gAy])} <small>TL/MWh</small></dd><p>EPİAŞ’ın yayımladığı birim maliyet.</p></div>`:''}</dl>
<section aria-labelledby="pg"><div class="pbas"><h2 id="pg">Aylara göre PTF ortalaması</h2><p class="acar"><span><i class="o"></i>${yil-1}</span><span><i class="b"></i>${yil}</span></p></div>
<div class="pgrafik" role="img" aria-label="${yil-1} ve ${yil} aylık PTF ortalamaları. Değerler aşağıdaki tabloda."><div class="olcek">${[1,.5,0].map(x=>`<span>${(tavan*x).toLocaleString('tr-TR')}</span>`).join('')}</div>${AY.map((ad,i)=>`<div class="pay"><div>${[yil-1,yil].map(y=>{const d=P[anahtar(y,i)];return `<i class="${y===yil?'b':'o'}${d?.kismi?' kismi':''}" style="height:${d?(d.a/tavan*100).toFixed(1):0}%"${d?` title="${ad} ${y}: ${n(d.a)} TL/MWh${d.kismi?`, ${not(anahtar(y,i))}`:''}"`:''}></i>`}).join('')}</div><span>${ad.slice(0,3)}</span></div>`).join('')}</div><p class="dip">Aritmetik ortalama, TL/MWh.</p></section>
<section aria-labelledby="pt"><h2 id="pt">${yil} PTF ve YEKDEM tablosu</h2><table><thead><tr><th scope="col">Ay</th><th scope="col">PTF ortalaması</th><th scope="col">Ağırlıklı PTF</th><th scope="col">${yil-1} PTF ortalaması</th><th scope="col">YEKDEM tahmini</th>${gAy?'<th scope="col">Gerçekleşen YEKDEM</th>':''}</tr></thead><tbody>${AY.map((ad,i)=>{const a=anahtar(yil,i);return `<tr><th scope="row">${ad}${P[a]?.kismi?` <small>${not(a)}</small>`:''}</th><td>${n(P[a]?.a)}</td><td>${n(P[a]?.w)}</td><td>${n(P[anahtar(yil-1,i)]?.a)}</td><td>${n(tahmin(a))}</td>${gAy?`<td>${n(G[a])}</td>`:''}</tr>`}).join('')}</tbody></table>
<p class="dip">Bütün değerler TL/MWh, KDV hariç. 1.000 TL/MWh, kilovatsaat başına 1 TL demektir. YEKDEM tahmini sütununda her ay için EPDK’nın en son açıkladığı değer yer alır.${gAy?' Gerçekleşen YEKDEM, EPİAŞ’ın o ay için ilk yayımladığı birim fiyattır; sonraki aylarda küçük düzeltmeler yapılabilir.':''}</p></section>
<section aria-labelledby="pk"><h2 id="pk">EPDK ${tYil} tahminini ne zaman değiştirdi?</h2><table><thead><tr><th scope="col">Resmî Gazete</th>${AY.map(a=>`<th scope="col">${a.slice(0,3)}</th>`).join('')}</tr></thead><tbody>${v.yekdemTahmin.filter(t=>Object.keys(t.deger).some(a=>a.startsWith(tYil+'-'))).map(t=>`<tr><th scope="row"><a href="${k(t.url)}" title="${k(t.karar)}">${gun(t.tarih)}</a></th>${AY.map((_,i)=>`<td>${n(t.deger[anahtar(tYil,i)])}</td>`).join('')}</tr>`).join('')}</tbody></table></section>
<p class="dip">Kaynaklar: PTF için <a href="https://www.epias.com.tr/">EPİAŞ</a> Elektrik Piyasaları Aylık Raporları, YEKDEM tahmini için Resmî Gazete’de yayımlanan EPDK kararları${gAy?', gerçekleşen YEKDEM için EPİAŞ Şeffaflık Platformu':''}.${v.guncel?` Son güncelleme: ${gun(v.guncel)}.`:''} Bilgi amaçlıdır; sözleşme ve fatura işlemlerinde resmî yayınları esas alın.</p></div>
<section class="bolum ic haberler" id="haberler"><div class="bas"><h2>Sektörden haberler</h2><p>Enerji yayınlarından seçilen başlıklar. Haberin tamamı kaynağında açılır.</p></div><ul>${v.haberler.map(h=>`<li><a href="${k(h.url)}" target="_blank" rel="noopener"><span>${k(h.kaynak)}, ${gun(h.tarih)}</span><b>${k(h.baslik)}</b></a></li>`).join('')}</ul></section>`}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const kok=new URL('..',import.meta.url),f=new URL('piyasa.html',kok),h=fs.readFileSync(f,'utf8');
 const y=h.replace(/<!--veri-->[\s\S]*<!--\/veri-->/,()=>`<!--veri-->${icerik(JSON.parse(fs.readFileSync(new URL('piyasa.json',kok))))}<!--/veri-->`);
 if(!y.includes('<!--/veri-->'))throw new Error('İşaretli bölüm bulunamadı');
 fs.writeFileSync(f,y)}
