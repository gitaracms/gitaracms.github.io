// Opt-in helpers. No global theme or router is installed.
import qr from 'qrcode-generator';
import hl from 'highlight.js/lib/core';
import js from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import html from 'highlight.js/lib/languages/xml';
import purifier from 'dompurify';
hl.registerLanguage('javascript',js);
hl.registerLanguage('json',json);
hl.registerLanguage('html',html);
export function richText(node,value){
  node.replaceChildren(purifier.sanitize(String(value??''),{
    RETURN_DOM_FRAGMENT:true,ALLOWED_TAGS:'p br strong em b i del h2 h3 ul ol li a blockquote pre code'.split(' '),
    ALLOWED_ATTR:['href','title'],ALLOW_DATA_ATTR:false,ALLOW_ARIA_ATTR:false
  }));
}
export function menuQR(node,url=location.origin+location.pathname){
  const link=new URL(url,document.baseURI);
  if(!['https:','http:'].includes(link.protocol))throw Error('URL tidak valid');
  const code=qr(0,'M');
  code.addData(link.href);code.make();
  const img=new Image();
  img.alt='QR menu '+link.hostname;
  img.src=code.createDataURL(6,24);
  img.style.maxWidth='100%';
  node.replaceChildren(img);
}
export function resumePreview(node,path){
  const url=new URL(path,document.baseURI);
  if(!['https:','http:'].includes(url.protocol)||!url.pathname.toLowerCase().endsWith('.pdf'))throw Error('Pilih berkas PDF');
  const frame=document.createElement('iframe');
  frame.title='CV';frame.loading='lazy';frame.width='100%';frame.height='540';
  frame.src=url.href.split('#')[0]+'#page=1';
  const link=document.createElement('a');
  link.href=url.href;link.textContent='Buka PDF';link.target='_blank';link.rel='noopener noreferrer';
  node.replaceChildren(frame,link);
}
export function codeBlock(node,code,language='javascript'){
  const pre=document.createElement('pre'),tag=document.createElement('code'),button=document.createElement('button');
  const source=String(code);
  if(hl.getLanguage(language))tag.innerHTML=hl.highlight(source,{language}).value;
  else tag.textContent=source;
  tag.querySelectorAll('.hljs-string,.hljs-attr').forEach(t=>t.style.color='#8ee9b7');
  tag.querySelectorAll('.hljs-keyword,.hljs-number,.hljs-name').forEach(t=>t.style.color='#ffda60');
  pre.style.cssText='overflow:auto;background:#17181a;color:#eee;padding:1rem;border-radius:10px';
  pre.append(tag);
  button.type='button';button.textContent='Salin kode';
  button.onclick=async()=>{
    try{await navigator.clipboard.writeText(source);button.textContent='Tersalin'}
    catch{window.getSelection().selectAllChildren(tag);button.textContent='Salin teks terpilih'}
  };
  node.replaceChildren(pre,button);
}
export function contents(article,nav){
  nav.replaceChildren();
  [...article.querySelectorAll('h2,h3')].forEach((h,i)=>{
    if(!h.id)h.id=(article.id||'article')+'-'+(i+1);
    const link=document.createElement('a');link.href='#'+encodeURIComponent(h.id);
    link.textContent=h.textContent;link.style.display='block';nav.append(link);
  });
  return Math.max(1,Math.ceil(article.textContent.trim().split(/\s+/).length/200));
}
export function related(items,item,limit=3){
  return items.filter(x=>x!==item&&(x.category&&x.category===item.category||x.tags?.some?.(t=>item.tags?.includes(t)))).slice(0,limit);
}
export function navigation(items,index){return {previous:items[index-1],next:items[index+1]}}
export function countdown(node,until){
  const end=Date.parse(until);
  if(!Number.isFinite(end))throw Error('Tanggal tidak valid');
  let timer;
  function update(){
    const s=Math.floor((end-Date.now())/1000);
    node.textContent=s>0?Math.floor(s/86400)+' hari '+[Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60].map(v=>String(v).padStart(2,'0')).join(':'):'Promo berakhir';
    if(s<=0)clearInterval(timer);
  }
  timer=setInterval(update,1000);update();return ()=>clearInterval(timer);
}
export async function share(title,url=location.origin+location.pathname){
  if(navigator.share)return navigator.share({title,url});
  return navigator.clipboard.writeText(url);
}
export function metadata(title,description,image){
  document.title=title;
  for(const [name,value] of Object.entries({description,'og:title':title,'og:description':description,'og:image':image})){
    if(!value)continue;
    const key=name.startsWith('og:')?'property':'name';
    const meta=document.head.querySelector('meta['+key+'="'+name+'"]')||document.createElement('meta');
    meta.setAttribute(key,name);meta.content=value;
    if(!meta.isConnected)document.head.append(meta);
  }
}
const xml=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function rss(title,site,articles){
  return '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>'+xml(title)+'</title><link>'+xml(site)+'</link><description>'+xml(title)+'</description>'+articles.map(a=>'<item><title>'+xml(a.title)+'</title><link>'+xml(new URL(a.link||a.slug,site).href)+'</link><description>'+xml(a.summary)+'</description></item>').join('')+'</channel></rss>';
}
