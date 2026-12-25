(() => {
'use strict';
const byId=id=>document.getElementById(id), month=byId('ptf-month'), day=byId('ptf-day'), state=byId('ptf-status'), update=byId('ptf-update'), daily=byId('ptf-daily'), monthly=byId('ptf-monthly'), downloads=byId('ptf-download');
const fmt=new Intl.NumberFormat('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2}), validMonth=x=>/^20\d{2}-(0[1-9]|1[0-2])$/.test(x), validDay=(d,arr)=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Array.isArray(arr)&&arr.length===24&&arr.every(Number.isFinite);
const label=k=>new Intl.DateTimeFormat('tr-TR',{year:'numeric',month:'long',timeZone:'UTC'}).format(new Date(k+'-01T00:00:00Z'));
const dateLabel=k=>k.split('-').reverse().join('.');
const stats=p=>[p.reduce((a,b)=>a+b,0)/24,Math.min(...p),Math.max(...p)];
const localDate=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const option=(v,t)=>new Option(t,v);
let data={},seq=0;
function showDay(iso,scroll=false){
 if(!data[iso])return;
 day.value=iso;const p=data[iso],s=stats(p);byId('ptf-daily-title').textContent=dateLabel(iso)+' – 24 saatlik PTF';
 const summary=byId('ptf-stats');summary.replaceChildren();
 ['Günlük ortalama','En düşük PTF','En yüksek PTF'].forEach((l,i)=>{const box=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=l;dd.textContent=fmt.format(s[i])+' TL/MWh';box.append(dt,dd);summary.append(box)});
 const hours=byId('ptf-hours');hours.replaceChildren();
 p.forEach((v,i)=>{const tr=document.createElement('tr'),th=document.createElement('th'),td=document.createElement('td');th.scope='row';th.textContent=String(i).padStart(2,'0')+':00';td.textContent=fmt.format(v);tr.append(th,td);hours.append(tr)});
 daily.hidden=false;if(scroll){byId('ptf-daily-title').scrollIntoView({block:'start'});byId('ptf-daily-title').setAttribute('tabindex','-1');byId('ptf-daily-title').focus({preventScroll:true})}
}
async function load(key){
 const id=++seq;data={};day.replaceChildren();day.disabled=true;daily.hidden=monthly.hidden=downloads.hidden=true;update.textContent='';state.textContent=label(key)+' verileri yükleniyor…';
 const url=new URL(location.href);url.searchParams.set('ay',key);history.replaceState(null,'',url);
 try{
  const res=await fetch('ptf-saatlik/'+key+'.json',{cache:'no-cache'});
  if(id!==seq)return;
  if(res.status===404){state.textContent=label(key)+' için doğrulanmış saatlik veri henüz yayımlanmadı. Aylık PTF tablosu ayrı olarak kullanılabilir.';return}
  if(!res.ok)throw Error();
  const v=await res.json();if(id!==seq)return;
  data=Object.fromEntries(Object.entries(v.gunler||{}).filter(([d,a])=>d.startsWith(key+'-')&&validDay(d,a)).sort(([a],[b])=>a.localeCompare(b)));
  const keys=Object.keys(data);if(!keys.length){state.textContent='Bu ay için doğrulanmış günlük veri bulunamadı.';return}
  state.textContent=keys.length+' günlük, '+keys.length*24+' saatlik doğrulanmış fiyat. Eksik günler gösterilmez.';
  if(v.sonBasariliGuncelleme){const stamp=new Date(v.sonBasariliGuncelleme);if(!isNaN(stamp))update.textContent='Son başarılı veri alımı: '+new Intl.DateTimeFormat('tr-TR',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Istanbul'}).format(stamp)+' (TSİ).'}
  const tbody=byId('ptf-days');tbody.replaceChildren();
  for(const d of keys){
   day.add(option(d,dateLabel(d)));const tr=document.createElement('tr'),th=document.createElement('th'),button=document.createElement('button');th.scope='row';button.type='button';button.className='ptf-date';button.textContent=dateLabel(d);button.addEventListener('click',()=>showDay(d,true));th.append(button);tr.append(th);
   for(const s of stats(data[d])){const td=document.createElement('td');td.textContent=fmt.format(s);tr.append(td)}tbody.append(tr);
  }
  day.disabled=false;monthly.hidden=false;byId('ptf-csv').href='ptf-saatlik/'+key+'.csv';byId('ptf-json').href='ptf-saatlik/'+key+'.json';downloads.hidden=false;
  const today=localDate();showDay(data[today]?today:keys.at(-1));
 }catch(e){if(id===seq)state.textContent='Saatlik fiyatlar şu anda yüklenemedi. Daha sonra tekrar deneyin.'}
}
async function init(){
 const current=localDate().slice(0,7), requested=new URLSearchParams(location.search).get('ay'), keys=new Set([current]);
 try{const r=await fetch('piyasa.json');if(r.ok){const v=await r.json();Object.keys(v.ptf||{}).filter(validMonth).forEach(k=>keys.add(k))}}catch{}
 // Add next month on its eve, when next-day price can already be published.
 const now=new Date(localDate()+'T00:00:00Z');now.setUTCDate(now.getUTCDate()+1);keys.add(now.toISOString().slice(0,7));
 if(validMonth(requested||''))keys.add(requested);
 [...keys].sort().reverse().forEach(k=>month.add(option(k,label(k))));
 month.value=validMonth(requested||'')?requested:current;
 month.addEventListener('change',()=>load(month.value));day.addEventListener('change',()=>showDay(day.value));await load(month.value);
}init();
})();