/* Completed months only. Current data comes from the established TOYU market JSON. */
(() => {
  const q=id=>document.getElementById(id);
  const fmt=n=>Number(n).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
  const month=k=>new Intl.DateTimeFormat('tr-TR',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(k+'-01T00:00:00Z'));
  const pct=(a,b)=>b===0?null:100*(a-b)/b;
  const direction=n=>n===null?'önceki ay sıfır olduğu için oran hesaplanamadı':Math.abs(n)<0.005?'değişmedi':'%'+fmt(Math.abs(n))+(n>0?' arttı':' azaldı');
  const valid=n=>typeof n==='number'&&Number.isFinite(n);
  fetch('piyasa.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{
    const list=Object.keys(data.ptf||{}).filter(k=>/^\d{4}-\d{2}$/.test(k)&&!data.ptf[k].kismi&&valid(data.ptf[k].a)&&valid(data.yekdemGerceklesen?.[k])).sort().reverse();
    if(!list.length)throw Error();
    const key=list[0], a=data.ptf[key].a, y=data.yekdemGerceklesen[key], sum=a+y;
    q('bulten-ay').textContent=month(key)+' | Aylık görünüm';
    q('bulten-guncel').textContent='Son yayımlanan ortak ay • Site veri güncellemesi: '+(data.guncel||'belirtilmedi');
    q('b-ptf').textContent=fmt(a);q('b-yek').textContent=fmt(y);q('b-toplam').textContent=fmt(sum);
    const d=new Date(key+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()-1);
    const prev=d.toISOString().slice(0,7);
    if(list.includes(prev)){
      const pa=data.ptf[prev].a,py=data.yekdemGerceklesen[prev],dp=pct(a,pa),dy=pct(y,py),dt=pct(sum,pa+py);
      q('b-degisim').textContent=month(prev)+' ayına göre PTF '+direction(dp)+', gerçekleşen YEKDEM '+direction(dy)+'. Basit toplam '+direction(dt)+'.';
      q('b-yorum').textContent=(a<pa&&y<py?'PTF ve YEKDEM birlikte geriledi.':a>pa&&y>py?'PTF ve YEKDEM birlikte yükseldi.':'PTF ve YEKDEM bileşenleri farklı hareket etti veya değişmedi.')+' Tedarikçi katsayı/marj farkını aynı dönem ve aynı tüketim varsayımlarıyla ölçün.';
    }else{q('b-degisim').textContent='Önceki takvim ayına ait karşılaştırılabilir ortak veri henüz bulunmuyor.';q('b-yorum').textContent='Teklif karşılaştırmasında aynı PTF ve YEKDEM matrahını kullanın.'}
    const tbody=q('b-gecmis');tbody.replaceChildren();
    for(const k of list.slice(0,8)){const tr=document.createElement('tr'), a=data.ptf[k].a, y=data.yekdemGerceklesen[k];[month(k),fmt(a),fmt(y),fmt(a+y)].forEach((x,i)=>{const cell=document.createElement(i===0?'th':'td');if(i===0)cell.scope='row';cell.textContent=x;tr.append(cell)});tbody.append(tr)}
  }).catch(()=>{q('bulten-guncel').textContent+=' • Canlı veri dosyası okunamadı; son kayıt görüntüleniyor.'});
})();
