const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const alan=$('.gunduz'),{yuk:YUK,gunes:GUNES}=JSON.parse(alan.dataset.veri),guc=$('#guc'),tuk=$('#tuk'),sut=$$('.sut>div'),serit=$$('.gok b'),YUKSEKLIK=150;
const b=(n,k=0)=>n.toLocaleString('tr-TR',{minimumFractionDigits:k,maximumFractionDigits:k}),topla=a=>a.reduce((x,y)=>x+y);
// Örnek profil, seçilen aylık tüketime (26 iş günü, 4 pazar) göre büyütülür. Birim: MWh
const AY=26*topla(YUK.ici)+4*topla(YUK.pazar),yuk=h=>YUK[gun][h]/AY*tuk.value,uret=h=>GUNES[h]*guc.value;
// Çubuklar kendi içinde orantılıdır; büyük tesiste grafik de yükselir
const EN=GUNES[12]*guc.max;let olcek=1;const px=v=>v*olcek;
let gun='ici',sec=12,dokundu=false;
const yer=h=>({x:(h+.5)/24*alan.clientWidth,y:YUKSEKLIK-Math.sin(Math.max(0,Math.min(1,(h-4.5)/15))*Math.PI)*126});
function goster(){
 const p=yer(sec),l=yuk(sec),u=uret(sec),m=Math.min(l,u),saat=String(sec).padStart(2,'0')+':00',g=$('.gunes');
 $('.yay path').setAttribute('d',Array.from({length:61},(_,i)=>{const q=yer(4.5+i/4);return (i?'L':'M')+q.x.toFixed(1)+' '+q.y.toFixed(1)}).join(''));
 g.setAttribute('transform',`translate(${p.x} ${p.y}) scale(.27)`);g.style.display=sec>=5&&sec<20?'':'none';
 serit.forEach((x,i)=>x.classList.toggle('aktif',i===sec));
 const M=v=>b(v,2)+' MWh';$('#saat').textContent=saat;$('#o0').textContent=b(l,2);$('#o1').textContent=b(l-m,2);$('#o2').textContent=b(m,2);$('#o3').textContent=b(u-m,2)+' MWh';
 alan.setAttribute('aria-valuenow',sec);alan.setAttribute('aria-valuetext',`${saat}, tüketim ${M(l)}, güneşten ${M(m)}, şebekeden ${M(l-m)}, fazla ${M(u-m)}`)}
function ciz(){
 let t=0,k=0,f=0;
 const tepe=Math.max(...YUK.ici.map((x,h)=>Math.max(x/AY*tuk.value,uret(h))));olcek=104*(tepe/EN)**.3/tepe;
 sut.forEach((s,h)=>{const l=yuk(h),u=uret(h),m=Math.min(l,u),z=u-m,[a,c,d]=s.children;t+=l;k+=m;f+=z;
  a.style.height=px(m)+'px';c.style.bottom=px(m)+'px';c.style.height=px(l-m)+'px';d.style.bottom=px(l)+'px';d.style.height=px(z)+'px';d.style.display=z>0?'':'none'});
 $('#gucyaz').textContent=b(+guc.value,1)+' MWp';$('#tukyaz').textContent=b(+tuk.value)+' MWh';
 const p=k+f?Math.min(99,Math.ceil(f/(k+f)*100-.5)):0,q=Math.round(k/t*100);
 $('#yorum').textContent=guc.value==0?'Güneş santrali yokken bütün tüketim şebekeden karşılanır.':`Güneşten karşılanan tüketim %${q}, `+(p?`o saatte kullanılamayan üretim %${p}.`:'üretimin tamamı kullanılıyor.');
 goster()}
const git=h=>{dokundu=true;h=Math.max(0,Math.min(23,h));if(h!==sec){sec=h;goster()}};
for(const o of ['pointermove','pointerdown'])alan.addEventListener(o,e=>{const r=alan.getBoundingClientRect();git(Math.floor((e.clientX-r.left)/r.width*24))});
alan.addEventListener('keydown',e=>{const h={ArrowRight:sec+1,ArrowUp:sec+1,ArrowLeft:sec-1,ArrowDown:sec-1,Home:0,End:23}[e.key];if(h!=null){e.preventDefault();git(h)}});
guc.addEventListener('input',ciz);tuk.addEventListener('input',ciz);addEventListener('resize',goster);
$$('.gunsec button').forEach(x=>x.onclick=()=>{gun=x.dataset.gun;$$('.gunsec button').forEach(q=>q.setAttribute('aria-pressed',q===x));ciz()});
// Açılışta güneş bir kez doğup öğleye yükselir
if(!matchMedia('(prefers-reduced-motion:reduce)').matches){sec=5;const z=setInterval(()=>{if(dokundu||sec>=12)return clearInterval(z);sec++;goster()},110)}
ciz();
// Örnek fatura
$$('.kagit button').forEach(x=>x.onclick=()=>{$$('.kagit button').forEach(q=>q.setAttribute('aria-pressed',q===x));$$('.aciklama>div').forEach(d=>d.hidden=d.id!=='k-'+x.dataset.k)});
