// Başlık, tablo sütunu, menü, düğme ve etiketlerde her kelimeyi büyük harfle başlatır. Cümleler, sorular ve haber başlıkları olduğu gibi kalır.
const KUCUK=new Set(['ve','veya','ya','ile','için','mi','mı','mu','mü','de','da','ki']);
const metin=(t,ilk)=>t.replace(/[^\s/(]+/g,w=>{
 const bas=ilk.x;ilk.x=false;
 if(w.startsWith('&')||/[@\d]|www\./.test(w)||/.\p{Lu}/u.test(w))return w; // kWh, e-posta adresi, sayı
 return !bas&&KUCUK.has(w)?w:w[0].toLocaleUpperCase('tr')+w.slice(1)});
/** Etiketlere dokunmadan aradaki yazıyı düzeltir; küçük notları atlar. */
const ic=(h,kucuk)=>{const ilk={x:true};let not=0;return h.replace(/<[^>]*>|[^<]+/g,p=>{if(p[0]==='<'){if(/^<small/.test(p)){if(!kucuk)not++;ilk.x=true}else if(/^<\/small/.test(p)&&!kucuk)not--;return p}return not?p:metin(p,ilk)})};
const ETIKET=/<(title|h1|h2|h3|th|dt|label|legend|button|strong|text)(\s[^>]*)?>([\s\S]*?)<\/\1>/g;
export const baslikla=h=>h
 .replace(ETIKET,(_,t,a='',i)=>`<${t}${a}>${ic(i,t==='button')}</${t}>`)
 .replace(/(<a class="(?:dugme|tumu)[^>]*>)([^<]*)/g,(_,a,i)=>a+ic(i))
 .replace(/(<a href="[^":]*"><b>)([^<]*)/g,(_,a,i)=>a+ic(i))
 .replace(/(<p class="rehber">)([^<]*)/g,(_,a,i)=>a+ic(i))
 .replace(/<nav[\s\S]*?<\/nav>|<footer[\s\S]*?<\/footer>|<div class="digerleri">[\s\S]*?<\/div>|<p class="rehber">[^<]*<\/p><ul>[\s\S]*?<\/ul>/g,b=>b.replace(/(<(?:a|b|span)(?:\s[^>]*)?>)([^<]+)/g,(_,a,i)=>a+ic(i)))
 .replace(/(property="og:title" content=")([^"]*)/g,(_,a,i)=>a+ic(i));
