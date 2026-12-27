import {matchesWhen} from './gitara-pages.js?v=routes1';
export const extraTypes=['color','email','slug','multiselect','relation','rating','range','audio','video'];
const node=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
const button=(text,onclick)=>Object.assign(node('button',text),{type:'button',onclick});
const key=x=>x.key??x.name;
const id=c=>c.id??c.key;
export function validateRecord(fields,row){
  for(const f of fields){
    if(!matchesWhen(f.when,row))continue;
    const v=row?.[key(f)],name=f.label||key(f);
    if(v==null||String(v).trim()===''||(f.type==='richtext'&&!String(v).replace(/<[^>]*>|&nbsp;/g,'').trim())){
      if(f.required)return name+' wajib diisi.';
      continue;
    }
    if(f.type==='repeater'&&Array.isArray(v)){
      for(const [i,x] of v.entries()){
        const error=validateRecord(f.fields||[],x);
        if(error)return name+' #'+(i+1)+' — '+error;
      }
    }
    const n=['currency','number','rating','range'].includes(f.type)?Number(v):v.length;
    if(Number.isNaN(n)||n<f.min||n>f.max)return name+' di luar batas '+(f.min??'…')+' – '+(f.max??'…');
    if(f.type==='email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))return name+' perlu alamat email valid.';
    if(f.type==='slug'&&!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v))return name+' harus berupa slug seperti produk-baru.';
    if(f.type==='color'&&!/^#[\da-f]{6}$/i.test(v))return name+' perlu warna HEX.';
  }
  if(row?.promoStart&&row.promoEnd&&row.promoEnd<row.promoStart&&fields.some(f=>key(f)==='promoEnd'))return 'Akhir promo mendahului awal promo.';
}
export async function relations(cms,schema,col){
  const reads=new Map();
  for(const f of col.fields.filter(x=>x.type==='relation')){
    const ref=schema.collections.find(x=>x.key===f.collection&&x.type==='list');
    f.choices=[];
    if(!ref)continue;
    if(!reads.has(ref.file))reads.set(ref.file,cms.getJSON(ref.file).catch(()=>null));
    const rows=await reads.get(ref.file);
    const by=new Map();
    for(const r of Array.isArray(rows)?rows:[]){
      const v=r?.[f.valueKey||'id'];
      if(!['number','string'].includes(typeof v)||String(v)==='')continue;
      by.set(String(v),by.has(String(v))?null:[v,String(r[f.labelKey||'title']??v)]);
    }
    f.choices=[...by.values()].filter(Boolean);
  }
}
export function advanced(f,v,change){
  const many=f.type==='multiselect',pick=many||f.type==='relation'||f.type==='rating';
  const n=node(pick?'select':'input');
  n.className='input';
  n.setAttribute('aria-label',f.label||key(f));
  if(pick){
    n.multiple=many;
    const values=many?(Array.isArray(v)?v:[]):[v];
    const choices=f.choices?.slice()??(f.type==='rating'?[1,2,3,4,5]:f.options||[]).map(x=>[x,x]);
    for(const x of values)if(x!=null&&x!==''&&!choices.some(([a])=>String(a)===String(x)))choices.push([x,x]);
    if(!many)n.add(new Option(f.type==='relation'&&!choices.length?'Tidak ada ID unik':'Pilih…',''));
    for(const [a,b] of choices)n.add(new Option(b,String(a),false,values.some(x=>String(x)===String(a))));
    n.onchange=()=>change(many?[...n.selectedOptions].map(o=>o.value):choices.find(([a])=>String(a)===n.value)?.[0]??'');
  }else{
    n.type=['email','range','color'].includes(f.type)?f.type:'text';
    if(f.type==='range'){n.min=f.min??0;n.max=f.max??100}
    n.value=v??'';
    n.oninput=()=>change(n.type==='range'?n.valueAsNumber:n.value);
    if(['range','color'].includes(f.type)){
      const box=node('div'),out=node('output',String(v??''));
      const update=n.oninput;
      n.oninput=()=>{out.textContent=n.value;update()};
      box.append(n,out,button('Kosongkan',()=>{out.textContent='';change('')}));
      return box;
    }
  }
  return n;
}
function modal(title){
  const d=node('dialog'),head=node('header'),style=node('style');
  d.className='gtools';
  style.textContent=`.gtools{margin:auto;width:min(94vw,620px);max-height:88dvh;border:1px solid #8886;border-radius:16px;padding:18px;color:CanvasText;background:Canvas;overflow:auto;overscroll-behavior:contain}
.gtools::backdrop{background:#080b14a8}
.gtools :is(header,footer){display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.gtools :is(label,details,section,p){display:grid;gap:6px;margin:12px 0;font-size:14px;overflow-wrap:anywhere}
.gtools :is(button,input,select,summary){border:1px solid #8886;padding:10px;border-radius:9px;font:inherit;min-width:0;max-width:100%;overflow-wrap:anywhere;color:inherit;background:Canvas}
.gtools :is(button,summary){cursor:pointer}.gtools button:hover{border-color:currentColor}
.gtools footer button:last-child{background:#ffe34a;color:#181818;font-weight:bold}
.gtools input[type=checkbox]{appearance:auto;width:20px;height:20px}
.gtools label:has(input[type=checkbox]){display:flex;gap:10px;align-items:center}
.gtools details[open]{border-left:3px solid #f4c332;padding-left:12px}
.gtools [role=alert]{color:#cf4350}.gtools img{width:52px;height:42px;object-fit:contain;display:inline-block;margin-right:10px}`;
  head.append(node('strong',title),button('Tutup',()=>d.close()));
  d.append(style,head);
  document.body.append(d);
  d.onclose=()=>d.remove();
  d.showModal();
  return d;
}
function control(root,title,value,fn,options){
  const label=node('label',title),n=node(Array.isArray(options)?'select':'input');
  if(Array.isArray(options))for(const x of options)n.add(new Option(x,x));
  else n.type=options||'text';
  if(options==='checkbox')n.checked=!!value;
  else n.value=value??'';
  n.oninput=()=>fn(n.type==='checkbox'?n.checked:n.value);
  label.append(n);root.append(label);
  return n;
}
export function builder(raw,types,save){
  const draft=structuredClone(raw),cols=draft.collections;
  const d=modal('Struktur konten'),body=node('section'),error=node('p'),foot=node('footer');
  error.role='alert';
  let current=0,dirty=false;
  d.addEventListener('input',()=>dirty=true);
  const cancel=e=>{if(commit.disabled){e.preventDefault();return}if(dirty&&!confirm('Buang perubahan struktur?'))e.preventDefault()};
  d.oncancel=cancel;
  d.querySelector('button').onclick=()=>d.requestClose();
  const valid=k=>/^[A-Za-z][\w-]*$/.test(k)&&!['prototype','constructor','schema'].includes(k);
  const render=()=>{
    body.replaceChildren();error.textContent='';
    const c=cols[current];
    control(body,'Koleksi',String(current),v=>{current=+v;render()},cols.map((_,i)=>String(i))).childNodes.forEach((o,i)=>o.textContent=cols[i].label||id(cols[i]));
    const add=node('details');
    add.append(node('summary','+ Koleksi'));
    const cid=control(add,'ID baru','',()=>{});

    const kind=control(add,'Bentuk','list',()=>{},['list','single']);
    add.append(button('Tambah koleksi',()=>{
      const k=cid.value.trim(),file='data/'+k+'.json';
      if(!valid(k)||cols.some(x=>id(x)===k||x.file?.replace(/^\.\//,'')===file))return error.textContent='Pilih ID unik, diawali huruf.';
      current=cols.push({id:k,label:k,file,type:kind.value,fields:[]})-1;
      dirty=true;render();
    }));
    body.append(add);
    control(body,'Nama di sidebar',c.label||id(c),v=>c.label=v);
    if(/\.md$/i.test(c.file)){body.append(node('p','Konten Markdown menggunakan satu field body.'));return}
    const fields=c.fields??=[];
    function edit(f,i){
      const panel=node('details'),summary=node('summary',(f.label||key(f))+' · '+(f.type||'text'));
      panel.append(summary);
      const prop=(label,k)=>control(panel,label,f[k],v=>{if(v)f[k]=v;else delete f[k]});
      panel.append(node('p','Kunci tetap — '+key(f)));
      prop('Label','label');prop('Bagian','section');prop('Tampil jika (contoh status=Aktif)','when');
      control(panel,'Wajib diisi',f.required,v=>f.required=v,'checkbox');
      if(['number','currency','text','range','rating','multiselect','tags'].includes(f.type))
        for(const k of ['min','max'])control(panel,k+' (nilai atau panjang)',f[k],v=>{if(v==='')delete f[k];else f[k]=+v},'number');
      if(['select','multiselect'].includes(f.type))control(panel,'Pilihan dipisah koma',f.options?.join(', '),v=>f.options=v.split(',').map(x=>x.trim()).filter(Boolean));
      if(f.type==='relation'){prop('ID koleksi daftar','collection');prop('Kunci unik (default id)','valueKey');prop('Label (default title)','labelKey')}
      if(f.type==='repeater'){
        const nested=node('details');nested.append(node('summary','Kolom per baris'));
        const entries=f.fields??=[];
        for(const sub of entries)control(nested,key(sub)+' · '+sub.type,sub.label||key(sub),v=>sub.label=v);
        const name=control(nested,'Kunci kolom','',()=>{});
        const kind=control(nested,'Jenis kolom','text',()=>{},['text','textarea','number','currency','date','time','boolean','url','email','color']);
        nested.append(button('Tambah kolom',()=>{
          const k=name.value.trim();
          if(!valid(k)||entries.some(x=>key(x)===k))return error.textContent='Kunci kolom tidak valid atau sudah digunakan.';
          const sub={key:k,type:kind.value,label:k};
          entries.push(sub);control(nested,k+' · '+sub.type,k,v=>sub.label=v);
          dirty=true;name.value='';
        }));
        panel.append(nested);
      }
      if(f.type==='file')prop('Format file (.pdf, .mp3, …)','accept');
      for(const step of [-1,1])if(fields[i+step])panel.append(button(step<0?'↑ Naik':'↓ Turun',()=>{
        fields.splice(i+step,0,...fields.splice(i,1));dirty=true;render();
      }));
      body.append(panel);return panel;
    }
    fields.forEach(edit);
    const box=node('details');box.append(node('summary','+ Field'));
    const k=control(box,'Kunci baru','',()=>{}),type=control(box,'Jenis input','text',()=>{},types);
    box.append(button('Tambah field',()=>{
      const v=k.value.trim();
      if(!valid(v)||fields.some(f=>key(f)===v))return error.textContent='Periksa kunci field. Gunakan nama unik tanpa spasi.';
      const field={key:v,label:v,type:type.value};
      if(field.type==='repeater')field.fields=[{key:'title',label:'Judul',type:'text'}];
      fields.push(field);dirty=true;render();
      const last=body.querySelectorAll('details')[fields.length];last.open=true;last.scrollIntoView();
    }));
    body.append(box);
  };
  if(draft.features){
    const flags=node('details');flags.append(node('summary','Fitur website'));
    for(const [k,v] of Object.entries(draft.features))if(typeof v==='boolean')control(flags,k,v,val=>draft.features[k]=val,'checkbox');
    d.append(flags);
  }
  const commit=button('Simpan struktur',async()=>{
    for(const c of cols)for(const f of c.fields||[]){
      if(f.when&&!(c.fields||[]).some(x=>x!==f&&key(x)===f.when.split('=')[0]))return error.textContent='Periksa kondisi '+key(f);
      if(f.min!=null&&f.max!=null&&+f.min>+f.max)return error.textContent='Batas terbalik pada '+key(f);
      if(f.type==='relation'&&!cols.some(x=>id(x)===f.collection&&x.type==='list'))return error.textContent='Periksa koleksi relasi '+key(f);
    }
    commit.disabled=true;body.inert=true;
    d.querySelectorAll('input,select').forEach(n=>n.disabled=true);
    try{await save(draft);d.close()}catch(e){error.textContent=e.message;commit.disabled=false;body.inert=false;d.querySelectorAll('input,select').forEach(n=>n.disabled=false)}
  });
  foot.append(commit);d.append(node('p','Perubahan disimpan ke data/schema.json. Hubungkan field baru ke tampilan situs. File data baru dibuat saat konten disimpan.'),body,error,foot);
  render();
}
const formats={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',avif:'image/avif',gif:'image/gif',svg:'image/svg+xml',pdf:'application/pdf',mp3:'audio/mpeg',wav:'audio/wav',ogg:'audio/ogg',m4a:'audio/mp4',mp4:'video/mp4',webm:'video/webm',mov:'video/quicktime'};
export async function library(cms,allow=()=>true,pick){
  const d=modal('Pustaka media'),status=node('p','Memuat file…'),grid=node('section');
  let paths=[],limit=30;
  const search=control(d,'Cari nama atau folder','',()=>{limit=30;draw()});
  const ext=p=>p.split('.').pop().toLowerCase();
  const draw=()=>{
    grid.replaceChildren();
    const results=paths.filter(p=>p.toLowerCase().includes(search.value.toLowerCase())&&allow({name:p,type:formats[ext(p)]}));
    status.textContent=results.length+' file cocok';
    for(const p of results.slice(0,limit)){
      const b=button(p,async()=>{
        if(pick){pick(p);d.close();return}
        try{await navigator.clipboard.writeText(p);status.textContent='Lokasi disalin.'}catch{status.textContent=p}
      });
      if(formats[ext(p)].startsWith('image/')){
        const img=node('img');
        img.loading='lazy';img.alt='';img.src=cms.resolveAssetUrl(p);b.prepend(img);
      }
      grid.append(b);
    }
    if(results.length>limit)grid.append(button('Muat lagi',()=>{limit+=30;draw()}));
  };
  d.append(status,grid);
  try{
    const res=await fetch(cms.apiBase+'/repos/'+cms.owner+'/'+cms.repo+'/git/trees/'+encodeURIComponent(cms.branch)+'?recursive=1',{headers:cms._headers(false)});
    if(!res.ok)throw Error('Gagal membaca media ('+res.status+')');
    const tree=await res.json();
    paths=tree.tree.filter(x=>x.type==='blob'&&Object.hasOwn(formats,ext(x.path))).map(x=>x.path);
    if(tree.truncated)d.append(node('p','GitHub hanya mengembalikan sebagian daftar.'));
    if(!pick){
      const upload=control(d,'Unggah langsung ke repo (maks. 20 MB)','',()=>{},'file');
      upload.accept=Object.keys(formats).map(x=>'.'+x).join(',');
      upload.onchange=async()=>{
        const file=upload.files[0];
        if(!file)return;
        if(!Object.hasOwn(formats,ext(file.name))||file.size>20*1024**2)return status.textContent='Periksa format dan ukuran file.';
        upload.disabled=true;status.textContent='Mengunggah…';
        try{paths.unshift(await cms.uploadMedia(file));search.value='';draw()}catch(e){status.textContent=e.message}
        finally{upload.disabled=false;upload.value=''}
      };
      d.insertBefore(upload.parentElement,status);
      d.insertBefore(node('p','Pilih file untuk menyalin lokasinya.'),grid);
    }
    draw();
  }catch(e){status.textContent=e.message}
}
