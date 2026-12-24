/* Hesaplamalar yalnızca tarayıcıda; ağ isteği veya sunucu depolaması yok. */
(function () {
  'use strict';
  const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
  const limit = 1e9;
  const usable = n => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= limit;
  const validRows = rows => Array.isArray(rows) && rows.length > 0 && rows.length <= 12 &&
    rows.every(r => MONTH.test(r.month) && Number(r.month.slice(0,4)) >= 1900 && Number(r.month.slice(0,4)) <= 2100 && usable(r.mwh) && usable(r.cost) && (r.mwh > 0 || r.cost === 0)) &&
    new Set(rows.map(r => r.month)).size === rows.length;
  function calculate(rows, price) {
    if (!validRows(rows) || !usable(price)) return null;
    const sorted = [...rows].sort((a,b) => a.month.localeCompare(b.month));
    const mwh = sorted.reduce((a,r) => a + r.mwh, 0);
    const cost = sorted.reduce((a,r) => a + r.cost, 0);
    const estimated = mwh * price;
    if (!Number.isFinite(estimated) || estimated > 1e15) return null;
    return {sorted,mwh,cost,unit:mwh>0?cost/mwh:null,estimated,difference:cost-estimated,
      highest:sorted.reduce((a,b)=>b.cost>a.cost?b:a),percentage:cost>0?(cost-estimated)/cost*100:null};
  }
  function parseCSV(text) {
    const lines = text.replace(/^\uFEFF/,'').trim().split(/\r?\n/).filter(line=>line.trim());
    if (lines.length < 2 || lines.length > 13) throw Error('Dosya başlık dahil 2–13 satır içermeli.');
    const header=lines.shift().trim().toLowerCase();
    const sep=header.includes(';')?';':',';
    if (header.split(sep).map(x=>x.trim()).join(';') !== 'ay;tuketim_mwh;enerji_bedeli_tl')
      throw Error('Başlık ay;tuketim_mwh;enerji_bedeli_tl olmalı. Şablonu indirin.');
    const num = s => {
      const x=s.trim(); if (!/^\d+(?:[.,]\d+)?$/.test(x)) throw Error('Sayısal alanlarda binlik ayırıcı veya sembol kullanmayın.');
      return Number(x.replace(',','.'));
    };
    const rows=lines.map((line,i)=>{
      const parts=line.split(sep);
      if(parts.length!==3) throw Error((i+2)+'. satırda üç sütun olmalı.');
      return {month:parts[0].trim(),mwh:num(parts[1]),cost:num(parts[2])};
    });
    if(!validRows(rows)) throw Error('Ayları YYYY-AA biçiminde, tekrar etmeyecek şekilde girin. Tüketim ve bedel negatif olamaz; sıfır tüketimde bedel de sıfır olmalı.');
    return rows;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports={calculate,parseCSV,validRows};
  if (typeof document === 'undefined') return;
  const root=document.querySelector('#enerji-paneli'); if(!root)return;
  const $=q=>root.querySelector(q);
  const sample=[{month:'2025-12',mwh:285,cost:969000},{month:'2026-01',mwh:310,cost:1069500},{month:'2026-02',mwh:298,cost:1013200},{month:'2026-03',mwh:305,cost:1006500},{month:'2026-04',mwh:290,cost:899000},{month:'2026-05',mwh:318,cost:953240},{month:'2026-06',mwh:330,cost:1056000},{month:'2026-07',mwh:355,cost:1192800},{month:'2026-08',mwh:350,cost:1207500},{month:'2026-09',mwh:322,cost:1062600},{month:'2026-10',mwh:306,cost:1015920},{month:'2026-11',mwh:311,cost:1041850}];
  const n=(v,d=0)=>v.toLocaleString('tr-TR',{maximumFractionDigits:d,minimumFractionDigits:0});
  const tl=v=>n(v,2)+' TL';
  const monthName=m=>new Date(m+'-01T12:00:00').toLocaleDateString('tr-TR',{month:'short',year:'numeric'});
  let source='Örnek veri', last=null;
  const body=$('#panel-rows'), price=$('#panel-price'), message=$('#panel-message'), chart=$('#panel-chart');
  const setMsg=(msg,bad=false)=>{message.textContent=msg;message.classList.toggle('hata',bad)};
  const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
  function row(r={month:'',mwh:'',cost:''}) {
    const tr=make('tr');
    [['month','month','Ay'],['mwh','number','Tüketim, MWh'],['cost','number','Enerji bedeli, TL']].forEach(([k,t,label])=>{
      const cell=make('td'), input=make('input'); input.type=t;input.dataset.field=k;input.required=true;input.value=r[k];input.setAttribute('aria-label',label);
      if(t==='number'){input.min='0';input.max=String(limit);input.step='any';input.inputMode='decimal';}
      cell.append(input);tr.append(cell);
    });
    const cell=make('td'), b=make('button','panel-remove','Sil');b.type='button';b.setAttribute('aria-label','Ay satırını sil');
    b.addEventListener('click',()=>{tr.remove();if(!body.children.length)body.append(row());changed();});cell.append(b);tr.append(cell);return tr;
  }
  function load(rows,label){body.replaceChildren(...rows.map(row));source=label;refresh();}
  function getRows(){return [...body.children].map(tr=>({
    month:tr.querySelector('[data-field=month]').value,
    mwh:tr.querySelector('[data-field=mwh]').valueAsNumber,
    cost:tr.querySelector('[data-field=cost]').valueAsNumber
  }))}
  function changed(){if(source==='Örnek veri'||source==='Düzenlenmiş örnek veri')source='Düzenlenmiş örnek veri';else source='Kendi veriniz';refresh();}
  function refresh(){
    const rows=getRows(); last=calculate(rows,price.valueAsNumber);
    $('#panel-source').textContent=source;
    $('#panel-add').disabled=rows.length>=12;
    for(const id of ['#panel-download','#panel-print','#panel-send']){const e=$(id);if(e.tagName==='BUTTON')e.disabled=!last;else {e.setAttribute('aria-disabled',String(!last));}}
    if(!last){
      for(const id of ['#panel-total-cost','#panel-total-mwh','#panel-unit','#panel-estimate','#panel-difference','#panel-highest']) $(id).textContent='—';
      $('#panel-percent').textContent='';chart.replaceChildren();$('#panel-report-rows').replaceChildren();
      setMsg('Tüm ayları ve bedelleri geçerli, benzersiz değerlerle tamamlayın; teklif fiyatı sıfır veya pozitif olabilir.',true);return;
    }
    const {mwh,cost,unit,estimated,difference,highest,percentage,sorted}=last;
    $('#panel-total-cost').textContent=tl(cost);$('#panel-total-mwh').textContent=n(mwh,2)+' MWh';$('#panel-unit').textContent=unit===null?'—':n(unit,2)+' TL/MWh';
    $('#panel-estimate').textContent=tl(estimated);$('#panel-difference').textContent=tl(Math.abs(difference));
    $('#panel-diff-label').textContent=difference>=0?'Tahmini avantaj':'Tahmini ek maliyet';
    $('#panel-difference').classList.toggle('eksi',difference<0);
    $('#panel-percent').textContent=percentage===null?'':n(Math.abs(percentage),2)+'% '+(difference>=0?'daha düşük':'daha yüksek');
    $('#panel-highest').textContent=monthName(highest.month)+' · '+tl(highest.cost);
    const max=Math.max(1,...sorted.map(r=>Math.max(r.cost,r.mwh*price.valueAsNumber)));
    chart.replaceChildren(...sorted.map(r=>{
      const group=make('div','panel-bar-group'), labels=make('span','panel-month',monthName(r.month)), bars=make('div','panel-bars');
      for (const [cls,val] of [['mevcut',r.cost],['yeni',r.mwh*price.valueAsNumber]]) {const bar=make('div','panel-bar '+cls);bar.style.height=(val/max*100).toFixed(3)+'%';bar.title=tl(val);bars.append(bar);}
      group.append(bars,labels);return group;
    }));
    $('#panel-report-rows').replaceChildren(...sorted.map(r=>{
      const tr=make('tr');
      for(const v of [monthName(r.month),n(r.mwh,3),tl(r.cost),r.mwh>0?n(r.cost/r.mwh,2):'—',tl(r.mwh*price.valueAsNumber)])tr.append(make('td','',v));
      return tr;
    }));
    setMsg(sorted.length+' ay değerlendirildi. '+(sorted.length<12?'Sonuç yalnızca girilen döneme aittir.':'Sonuç girilen 12 aylık döneme aittir.'));
  }
  function saveCSV(name,content){const url=URL.createObjectURL(new Blob(['\uFEFF',content],{type:'text/csv;charset=utf-8'}));const a=make('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000)}
  const raw=v=>String(Math.round(v*1000)/1000).replace('.',',');
  $('#panel-template').addEventListener('click',()=>saveCSV('toyu-enerji-veri-sablonu.csv','ay;tuketim_mwh;enerji_bedeli_tl\r\n2026-01;300;990000\r\n2026-02;310;1023000\r\n'));
  $('#panel-download').addEventListener('click',()=>{
    if(!last)return;
    const s=['TOYU Enerji Ön Analiz Raporu;'+source,'ay;tuketim_mwh;enerji_bedeli_tl;mevcut_birim_fiyat_tl_mwh;teklif_birim_fiyat_tl_mwh;teklif_enerji_bedeli_tl;fark_tl',...last.sorted.map(r=>[r.month,raw(r.mwh),raw(r.cost),r.mwh?raw(r.cost/r.mwh):'',raw(price.valueAsNumber),raw(r.mwh*price.valueAsNumber),raw(r.cost-r.mwh*price.valueAsNumber)].join(';')),'TOPLAM;'+[raw(last.mwh),raw(last.cost),last.unit===null?'':raw(last.unit),raw(price.valueAsNumber),raw(last.estimated),raw(last.difference)].join(';'),'Not;Yalnızca enerji bedeli. Vergi, dağıtım, vade ve teminat dahil değildir.'];
    saveCSV('toyu-enerji-on-analiz.csv',s.join('\r\n'));
  });
  $('#panel-print').addEventListener('click',()=>{if(last)window.print()});
  $('#panel-add').addEventListener('click',()=>{if(body.children.length<12){const tr=row();body.append(tr);changed();tr.querySelector('input').focus();}});
  $('#panel-clear').addEventListener('click',()=>{price.value='3300';load([{month:'',mwh:'',cost:''}],'Kendi veriniz')});
  $('#panel-demo').addEventListener('click',()=>{price.value='3300';load(sample,'Örnek veri')});
  body.addEventListener('input',changed);price.addEventListener('input',refresh);
  $('#panel-file').addEventListener('change',async e=>{
    const file=e.target.files[0];if(!file)return;
    try {if(file.size>100000)throw Error('CSV dosyası 100 KB sınırını aşıyor.');const rows=parseCSV(await file.text());load(rows,'Kendi veriniz');setMsg(rows.length+' aylık veri yüklendi; dosya cihazınızdan gönderilmedi.');}
    catch(err){setMsg(err.message||'Dosya okunamadı.',true);}finally{e.target.value=''}
  });
  $('#panel-send').addEventListener('click',e=>{
    if(!last){e.preventDefault();return;}
    const summary=[
     'Enerji kontrol merkezi ön analizi ('+source+'):', 'Dönem: '+last.sorted[0].month+' – '+last.sorted.at(-1).month+' / '+last.sorted.length+' ay',
     'Tüketim: '+n(last.mwh,3)+' MWh','Mevcut enerji bedeli: '+tl(last.cost),
     'Ağırlıklı fiyat: '+(last.unit===null?'Hesaplanamadı':n(last.unit,2)+' TL/MWh'),
     'Teklif fiyatı: '+n(price.valueAsNumber,2)+' TL/MWh','Tahmini teklif enerji bedeli: '+tl(last.estimated),
     (last.difference>=0?'Tahmini avantaj: ':'Tahmini ek maliyet: ')+tl(Math.abs(last.difference)),
     'Sonuçlar yalnızca enerji bedelidir. Teklif koşullarının değerlendirilmesini rica ederim.'
    ].join('\n');
    try{sessionStorage.setItem('toyu-panel-onizleme',JSON.stringify({summary,time:Date.now()}))}catch(_){}
  });
  load(sample,'Örnek veri');
})();
