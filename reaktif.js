// Reaktif ceza sayfasındaki hesaplayıcı. Girilen değerler tarayıcıda kalır.
(()=>{const f=document.getElementById('reaktif'),q=s=>f.querySelector(s),y=(x,k=1)=>x.toLocaleString('tr-TR',{maximumFractionDigits:k});
const yaz=(n,o,s)=>{const k=q('#o-'+n),a=o>s;k.classList.toggle('asti',a);k.querySelector('strong').textContent=o===null?'-':'%'+y(o);k.querySelector('i').style.width=Math.min(100,(o||0)*2)+'%';k.querySelector('u').style.left=s*2+'%';k.querySelector('p').textContent=`Sınır %${s}${o===null?'':a?', aşıldı':', aşılmadı'}`;return a};
const hesapla=()=>{const d=n=>f[n].valueAsNumber,a=d('aktif'),e=d('end'),k=d('kap'),fy=d('fiyat'),[se,sk]=f.guc.value==='b'?[20,15]:[33,20],tam=a>0&&e>=0&&k>=0;
 const ae=yaz('e',tam?e/a*100:null,se),ak=yaz('k',tam?k/a*100:null,sk),m=Math.max(ae?e:0,ak?k:0);
 q('.karar').textContent=!tam?'Değerleri tamamlayın':ae||ak?'Sınır aşılıyor':'Sınır aşılmıyor';
 q('.bedel').textContent=!tam?'Aktif, endüktif ve kapasitif değerlerin hepsini yazın.':!m?'Bu değerlerle reaktif bedel çıkmaz.':`Bedel ${y(m,0)} kVArh üzerinden hesaplanır.${fy>0?` Yaklaşık ${y(m*fy,0)} TL, vergiler hariç.`:''} Takvim yılının ilk aşımıysa aynı faturada geri düşülür.`};
f.addEventListener('input',hesapla);f.addEventListener('submit',e=>e.preventDefault());hesapla()})();
