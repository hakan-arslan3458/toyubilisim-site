// Örnek saatlik profiller (kW). Gerçek müşteri verisi değildir.
const YUK={
 ici:[340,330,325,325,335,420,820,1040,1180,1220,1230,1190,1060,1170,1210,1190,1130,1080,1040,1010,960,840,430,360],
 pazar:[240,235,235,230,230,235,245,255,265,270,275,275,270,270,270,265,260,260,265,270,270,260,250,245]};
const GUNES=[0,0,0,0,0,0,.05,.15,.3,.46,.6,.7,.75,.74,.67,.56,.42,.27,.12,.03,0,0,0,0],TAVAN=1900;
const $=s=>document.querySelector(s),kutu=$('.sutunlar'),saat=$('.saat'),guc=$('#guc');let gun='ici';
for(let h=0;h<24;h++){kutu.insertAdjacentHTML('beforeend','<div class="s"><i class="g"></i><i class="y"></i><i class="f"></i></div>');saat.insertAdjacentHTML('beforeend',`<span>${String(h).padStart(2,'0')}</span>`)}
const b=n=>Math.round(n).toLocaleString('tr-TR'),y=v=>v/TAVAN*100+'%';
function ciz(){
 let t=0,k=0,f=0;
 [...kutu.children].forEach((s,h)=>{const l=YUK[gun][h],u=GUNES[h]*guc.value,m=Math.min(l,u),z=u-m,[a,c,d]=s.children;
  t+=l;k+=m;f+=z;a.style.height=y(m);c.style.bottom=y(m);c.style.height=y(l-m);d.style.bottom=y(l);d.style.height=y(z);d.style.display=z>0?'':'none';
  s.title=`${String(h).padStart(2,'0')}:00 tüketim ${b(l)} kWh, güneş ${b(u)} kWh`});
 $('#gucyaz').textContent=b(guc.value)+' kWp';$('#r1').textContent=b(t-k)+' kWh';$('#r2').textContent=b(k)+' kWh';$('#r3').textContent=b(f)+' kWh';
 const p=k+f?Math.round(f/(k+f)*100):0;
 $('#yorum').textContent=guc.value==0?'Güneş santrali yokken bütün tüketim şebekeden karşılanır.':p===0?'Üretimin tamamı aynı saat içinde tüketiliyor. Santral bu gün için tesisin yüküne sığıyor.':`Üretimin %${p} kadarı, üretildiği saatte tüketilemiyor. Saatlik mahsuplaşmada bu kısım akşamki tüketimden düşülmez.`;
 kutu.setAttribute('aria-label',`24 saatlik grafik. Şebekeden ${b(t-k)}, güneşten ${b(k)}, fazla üretim ${b(f)} kilovatsaat.`)}
guc.addEventListener('input',ciz);
document.querySelectorAll('.gun button').forEach(x=>x.onclick=()=>{gun=x.dataset.gun;document.querySelectorAll('.gun button').forEach(q=>q.setAttribute('aria-pressed',q===x));ciz()});
ciz();
