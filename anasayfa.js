const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const alan=$('.gunduz'),{yuk:YUK,gunes:GUNES}=JSON.parse(alan.dataset.veri),guc=$('#guc'),sut=$$('.sut>div'),serit=$$('.gok b'),YUKSEKLIK=440;
const b=n=>Math.round(n).toLocaleString('tr-TR'),px=v=>v/1900*300;
let gun='ici',sec=12,dokundu=false;
const yer=h=>({x:(h+.5)/24*alan.clientWidth,y:YUKSEKLIK-Math.sin(Math.max(0,Math.min(1,(h-4.5)/15))*Math.PI)*372});
function goster(){
 const p=yer(sec),gunduz=sec>=5&&sec<20,l=YUK[gun][sec],u=GUNES[sec]*guc.value,saat=String(sec).padStart(2,'0')+':00',e=$('.etiket'),g=$('.gunes');
 $('.yay path').setAttribute('d',Array.from({length:61},(_,i)=>{const q=yer(4.5+i/4);return (i?'L':'M')+q.x.toFixed(1)+' '+q.y.toFixed(1)}).join(''));
 g.setAttribute('transform',`translate(${p.x} ${p.y})`);g.style.display=gunduz?'':'none';
 serit.forEach((x,i)=>x.classList.toggle('aktif',i===sec));
 e.innerHTML=`<b>${saat}</b><span>Tüketim <em>${b(l)} kWh</em></span><span>Güneş <em>${b(u)} kWh</em></span>`;
 e.style.left=Math.max(12,Math.min(alan.clientWidth-226,gunduz?p.x+(sec<15?74:-288):p.x-107))+'px';
 e.style.top=(gunduz?Math.max(0,Math.min(p.y-46,200)):YUKSEKLIK-px(l)-120)+'px';
 alan.setAttribute('aria-valuenow',sec);alan.setAttribute('aria-valuetext',`${saat}, tüketim ${b(l)}, güneş ${b(u)} kilovatsaat`)}
function ciz(){
 let t=0,k=0,f=0;
 sut.forEach((s,h)=>{const l=YUK[gun][h],u=GUNES[h]*guc.value,m=Math.min(l,u),z=u-m,[a,c,d]=s.children;t+=l;k+=m;f+=z;
  a.style.height=px(m)+'px';c.style.bottom=px(m)+'px';c.style.height=px(l-m)+'px';d.style.bottom=px(l)+'px';d.style.height=px(z)+'px';d.style.display=z>0?'':'none'});
 $('#gucyaz').textContent=b(guc.value)+' kWp';$('#r1').textContent=b(t-k)+' kWh';$('#r2').textContent=b(k)+' kWh';$('#r3').textContent=b(f)+' kWh';
 const p=k+f?Math.round(f/(k+f)*100):0;
 $('#yorum').textContent=guc.value==0?'Güneş santrali yokken bütün tüketim şebekeden karşılanır.':p===0?'Üretimin tamamı aynı saat içinde tüketiliyor. Santral bu gün için tesisin yüküne sığıyor.':`Üretimin %${p} kadarı, üretildiği saatte tüketilemiyor. Saatlik mahsuplaşmada bu kısım akşamki tüketimden düşülmez.`;
 goster()}
const git=h=>{dokundu=true;h=Math.max(0,Math.min(23,h));if(h!==sec){sec=h;goster()}};
for(const o of ['pointermove','pointerdown'])alan.addEventListener(o,e=>git(Math.floor(e.clientX/alan.clientWidth*24)));
alan.addEventListener('keydown',e=>{const h={ArrowRight:sec+1,ArrowUp:sec+1,ArrowLeft:sec-1,ArrowDown:sec-1,Home:0,End:23}[e.key];if(h!=null){e.preventDefault();git(h)}});
guc.addEventListener('input',ciz);addEventListener('resize',goster);
$$('.gunsec button').forEach(x=>x.onclick=()=>{gun=x.dataset.gun;$$('.gunsec button').forEach(q=>q.setAttribute('aria-pressed',q===x));ciz()});
// Açılışta güneş bir kez doğup öğleye yükselir
if(!matchMedia('(prefers-reduced-motion:reduce)').matches){sec=5;const z=setInterval(()=>{if(dokundu||sec>=12)return clearInterval(z);sec++;goster()},110)}
ciz();
// Örnek fatura
$$('.kagit button').forEach(x=>x.onclick=()=>{$$('.kagit button').forEach(q=>q.setAttribute('aria-pressed',q===x));$$('.aciklama>div').forEach(d=>d.hidden=d.id!=='k-'+x.dataset.k)});
