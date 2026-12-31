import {matchesWhen,conditionKeys,formulaParts} from './gitara-pages.js?v=work2';
export const templates={
  dateRange:'start:date:Mulai,end:date:Selesai',
  timeRange:'start:time:Mulai,end:time:Selesai',
  schedule:'day:text:Hari,open:time:Buka,close:time:Tutup',
  location:'name:text:Lokasi,latitude:number:Lintang,longitude:number:Bujur',
  social:'platform:text:Platform,username:text:Akun,url:url:URL',
  link:'label:text:Label,url:url:URL,icon:icon:Ikon,target:select:Target',
  keyValue:'key:text:Atribut,value:text:Nilai',
  table:'label:text:Kolom 1,value:text:Kolom 2',
  unit:'value:number:Nilai,unit:text:Satuan',
  dimension:'width:number:Lebar,height:number:Tinggi,depth:number:Panjang,unit:text:Satuan',
  duration:'hours:number:Jam,minutes:number:Menit,seconds:number:Detik',
  gradient:'from:color:Warna awal,to:color:Warna akhir,angle:number:Sudut',
  nestedRepeater:'title:text:Judul,items:repeater:Item'
};
export function expandField(f){
  if(!Object.hasOwn(templates,f.type))return f;
  const fields=templates[f.type].split(',').map(spec=>{
    const [key,type,label]=spec.split(':');
    const sub={key,type,label};
    if(type==='select')sub.options=['_self','_blank'];
    if(type==='repeater')sub.fields=[{key:'title',type:'text',label:'Judul'}];
    if(key==='latitude'||key==='longitude'){sub.max=key==='latitude'?90:180;sub.min=-sub.max}
    if(['minutes','seconds'].includes(key)){sub.min=0;sub.max=59}
    return sub;
  });
  return {...f,type:'repeater',fields:f.fields||fields};
}
export const extraTypes=[...Object.keys(templates),'computed','multiRelation','phone','code','percentage','embed','icon','color','email','slug','multiselect','relation','rating','range','audio','video'];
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
    if(f.format==='angka'&&!/^\d+$/.test(v))return name+' hanya boleh berisi angka.';
    if(f.format==='url'&&!/^https?:\/\/[^\s/]+/i.test(v))return name+' perlu URL HTTP atau HTTPS.';
    if(f.type==='phone'&&!/^\+?[0-9 ()-]{6,25}$/.test(v))return name+' perlu nomor telepon valid.';
    if(f.type==='percentage'&&(!Number.isFinite(+v)||+v<0||+v>100))return name+' harus di antara 0 dan 100.';
    if(f.type==='embed'&&!/^https:\/\/(?:www\.)?(?:youtube\.com|youtu\.be|maps\.google\.com|google\.com\/maps|vimeo\.com)(?:[/?#]|$)/i.test(v))return name+' perlu tautan YouTube, Google Maps atau Vimeo.';
    if((f.type==='email'||f.format==='email')&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))return name+' perlu alamat email valid.';
    if((f.type==='slug'||f.format==='slug')&&!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v))return name+' harus berupa slug seperti produk-baru.';
    if(f.type==='color'&&!/^#[\da-f]{6}$/i.test(v))return name+' perlu warna HEX.';
  }
  for(const [start,end] of [['discountStart','discountEnd'],['registrationStart','deadline']])
    if(row?.[start]&&row[end]&&row[start]>row[end]&&fields.some(f=>key(f)===start))return 'Periksa urutan tanggal.';
  if(row?.promoStart&&row.promoEnd&&row.promoEnd<row.promoStart&&fields.some(f=>key(f)==='promoEnd'))return 'Akhir promo mendahului awal promo.';
}
export async function relations(cms,schema,col){
  const reads=new Map();
  for(const f of col.fields.filter(x=>['relation','multiRelation'].includes(x.type))){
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
  const many=['multiselect','multiRelation'].includes(f.type),pick=many||f.type==='relation'||f.type==='rating';
  if(f.type==='computed')return node('output',String(v??''));
  if(f.type==='icon'){
    const icons=['★','♥','✓','⚑','✉','☎','↗','●','◆','⌂','⚙','✦'];
    return advanced({...f,type:'relation',choices:icons.map(x=>[x,x])},v,change);
  }
  const n=node(pick?'select':f.type==='code'?'textarea':'input');
  n.className='input';
  n.setAttribute('aria-label',f.label||key(f));
  if(pick){
    n.multiple=many;
    const values=many?(Array.isArray(v)?v:[]):[v];
    const choices=f.choices?.slice()??(f.type==='rating'?[1,2,3,4,5]:f.options||[]).map(x=>[x,x]);
    for(const x of values)if(x!=null&&x!==''&&!choices.some(([a])=>String(a)===String(x)))choices.push([x,x]);
    if(!many)n.add(new Option(f.type==='relation'&&!choices.length?'Tidak ada ID unik':'Pilih…',''));
    for(const [a,b] of choices)n.add(new Option(b,String(a),false,values.some(x=>String(x)===String(a))));
    n.onchange=()=>change(many?[...n.selectedOptions].map(o=>choices.find(([a])=>String(a)===o.value)?.[0]??o.value):choices.find(([a])=>String(a)===n.value)?.[0]??'');
  }else{
    if(f.type==='code'){n.rows=7;n.spellcheck=false;n.style.fontFamily='monospace'}
    else n.type=({phone:'tel',embed:'url',percentage:'number'})[f.type]||(['email','range','color'].includes(f.type)?f.type:'text');
    if(f.type==='percentage'){n.min=0;n.max=100;n.step='any'}
    if(f.type==='range'){n.min=f.min??0;n.max=f.max??100}
    n.value=v??'';
    n.oninput=()=>change((n.type==='range'||n.type==='number'&&n.value!=='')?n.valueAsNumber:n.value);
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
export function modal(title){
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
// Transfer declarations only. Never import arbitrary repository paths or credentials.
export function fieldPack(fields,types,depth=0){
  if(!Array.isArray(fields)||fields.length>300||depth>8)throw Error('Periksa ukuran atau kedalaman struktur.');
  const used=new Set();
  return fields.map(f=>{
    const k=key(f);
    if(typeof k!=='string'||!/^[a-zA-Z_][\w-]*$/.test(k)||['__proto__','constructor','prototype'].includes(k)||used.has(k)||!types.includes(f.type))throw Error('Periksa kunci dan jenis field '+k);
    used.add(k);
    const next={key:k,type:f.type,label:String(f.label||k)};
    for(const p of ['optIn','feature','section','accept','when','formula','collection','valueKey','labelKey','format'])
      if(typeof f[p]==='string')next[p]=f[p];
    for(const p of ['min','max'])if(Number.isFinite(f[p]))next[p]=f[p];
    if(f.required===true)next.required=true;
    if(Array.isArray(f.options))next.options=f.options.map(String);
    if(f.type==='repeater')next.fields=fieldPack(f.fields,types,depth+1);
    return next;
  });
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
    const template=cols.filter(x=>x.fields?.length&&id(x));
    const source=control(add,'Gunakan template','',()=>{},['',...template.map(id)]);
    source.options[0].textContent='Kosong';
    add.append(button('Tambah koleksi',()=>{
      const k=cid.value.trim(),file='data/'+k+'.json';
      if(!valid(k)||cols.some(x=>id(x)===k||x.file?.replace(/^\.\//,'')===file))return error.textContent='Pilih ID unik, diawali huruf.';
      const parent=template.find(x=>id(x)===source.value);
      try{
        const fields=parent?fieldPack(parent.fields,types):[];
        current=cols.push({id:k,label:k,file,type:kind.value,fields})-1;
        dirty=true;render();
      }catch(e){error.textContent=e.message}
    }));
    body.append(add);
    control(body,'Nama di sidebar',c.label||id(c),v=>c.label=v);
    if(/\.md$/i.test(c.file)){body.append(node('p','Konten Markdown menggunakan satu field body.'));return}
    const fields=c.fields??=[];
    const transfer=node('details');
    transfer.append(node('summary','Gunakan ulang struktur'));
    function merge(incoming){
      const additions=fieldPack(incoming,types).filter(f=>!fields.some(old=>key(old)===key(f)));
      if(!additions.length)throw Error('Tidak ada field baru.');
      fields.push(...additions);dirty=true;render();
      error.textContent=additions.length+' field baru. Periksa sebelum menyimpan.';
    }
    const other=cols.filter(x=>x!==c&&x.fields?.length);
    if(other.length){
      const source=control(transfer,'Salin dari',id(other[0]),()=>{},other.map(id));
      transfer.append(button('Salin field yang belum ada',()=>{
        try{merge(other.find(x=>id(x)===source.value).fields)}catch(e){error.textContent=e.message}
      }));
    }
    transfer.append(button('Ekspor field JSON',()=>{
      try{
        const pack={version:1,fields:fieldPack(fields,types)};
        const a=node('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(pack,null,2)],{type:'application/json'}));
        a.download='gitara-fields.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
      }catch(e){error.textContent=e.message}
    }));
    const upload=control(transfer,'Impor field JSON','',()=>{},'file');upload.accept='.json';
    upload.onchange=async()=>{
      const file=upload.files[0];if(!file)return;
      try{
        if(file.size>1024*1024)throw Error('Maksimal 1 MB.');
        const imported=JSON.parse(await file.text());
        if(transfer.isConnected)merge(imported.fields);
      }catch(e){error.textContent=e.message}
    };
    body.append(transfer);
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
      if(f.type==='text')control(panel,'Format teks',f.format||'bebas',v=>f.format=v,['bebas','email','url','slug','angka']);
      if(f.type==='computed')prop('Rumus (contoh harga * jumlah)','formula');
      if(['multiRelation','relation'].includes(f.type)){prop('ID koleksi daftar','collection');prop('Kunci unik (default id)','valueKey');prop('Label (default title)','labelKey')}
      if(f.type==='repeater'){
        function editColumns(group,depth){
          const nested=node('details');
          nested.append(node('summary',depth?'Kolom '+key(group):'Kolom per baris'));
          const entries=group.fields??=[];
          const drawColumn=sub=>{
            control(nested,key(sub)+' · '+sub.type,sub.label||key(sub),v=>sub.label=v);
            if(sub.type==='repeater'&&depth<7)nested.append(editColumns(sub,depth+1));
          };
          entries.forEach(drawColumn);
          const name=control(nested,'Kunci kolom','',()=>{});
          const kinds=['text','textarea','number','currency','date','time','boolean','url','email','color'];
          if(depth<7)kinds.push('repeater');
          const kind=control(nested,'Jenis kolom','text',()=>{},kinds);
          nested.append(button('Tambah kolom',()=>{
            const k=name.value.trim();
            if(!valid(k)||entries.some(x=>key(x)===k))return error.textContent='Kunci kolom tidak valid atau sudah digunakan.';
            const sub={key:k,type:kind.value,label:k};
            if(sub.type==='repeater')sub.fields=[{key:'title',type:'text',label:'Judul'}];
            entries.push(sub);drawColumn(sub);dirty=true;name.value='';
          }));
          return nested;
        }
        panel.append(editColumns(f,0));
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
      const field=expandField({key:v,label:v,type:type.value});
      if(field.type==='repeater'&&!field.fields)field.fields=[{key:'title',label:'Judul',type:'text'}];
      fields.push(field);dirty=true;render();
      const last=[...body.children].at(-2);last.open=true;last.scrollIntoView();
    }));
    body.append(box);
  };
  if(draft.features){
    const flags=node('details');flags.append(node('summary','Fitur website'));
    const labels=new Map(cols.flatMap(c=>(c.fields||[]).filter(f=>f.optIn).map(f=>[f.optIn,(c.label||id(c))+' · '+(f.label||key(f))])));
    for(const [k,v] of Object.entries(draft.features))if(typeof v==='boolean')
      control(flags,labels.get(k)||k,v,val=>draft.features[k]=val,'checkbox');
    d.append(flags);
  }
  const commit=button('Simpan struktur',async()=>{
    for(const c of cols)for(const f of c.fields||[]){
      if(f.when&&typeof f.when!=='string')continue;
      if(f.when&&conditionKeys(f.when).some(k=>!c.fields.some(x=>x!==f&&key(x)===k)))return error.textContent='Periksa kondisi '+key(f);
      if(f.min!=null&&f.max!=null&&+f.min>+f.max)return error.textContent='Batas terbalik pada '+key(f);
      if(f.type==='computed'){
        const m=formulaParts(f.formula);
        if(!m||[m[1],m[3]].some(k=>isNaN(k)&&!c.fields.some(x=>key(x)===k&&x.type!=='computed')))return error.textContent='Periksa rumus '+key(f);
      }
      if(['multiRelation','relation'].includes(f.type)&&!cols.some(x=>id(x)===f.collection&&x.type==='list'))return error.textContent='Periksa koleksi relasi '+key(f);
    }
    commit.disabled=true;body.inert=true;
    d.querySelectorAll('input,select').forEach(n=>n.disabled=true);
    try{await save(draft);d.close()}catch(e){error.textContent=e.message;commit.disabled=false;body.inert=false;d.querySelectorAll('input,select').forEach(n=>n.disabled=false)}
  });
  foot.append(commit);d.append(node('p','Perubahan disimpan ke data/schema.json. Hubungkan field baru ke tampilan situs. File data baru dibuat saat konten disimpan.'),body,error,foot);
  render();
}
const formats={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',avif:'image/avif',gif:'image/gif',svg:'image/svg+xml',pdf:'application/pdf',mp3:'audio/mpeg',wav:'audio/wav',ogg:'audio/ogg',m4a:'audio/mp4',mp4:'video/mp4',webm:'video/webm',mov:'video/quicktime'};
export async function optimizePhoto(file){
  if(!['image/jpeg','image/png'].includes(file.type))return file;
  const image=await createImageBitmap(file);
  try{
    const ratio=Math.min(1,1920/Math.max(image.width,image.height));
    const surface=document.createElement('canvas');
    surface.width=Math.max(1,Math.round(image.width*ratio));
    surface.height=Math.max(1,Math.round(image.height*ratio));
    surface.getContext('2d').drawImage(image,0,0,surface.width,surface.height);
    const blob=await new Promise(done=>surface.toBlob(done,'image/webp',0.84));
    if(!blob||blob.type!=='image/webp'||blob.size>=file.size)return file;
    return new File([blob],file.name.replace(/\.[^.]+$/,'')+'.webp',{type:blob.type});
  }finally{image.close()}
}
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
      const optimize=control(d,'Optimalkan foto JPG/PNG statis ke WebP (maks. 1920 px)',false,()=>{},'checkbox');
      d.insertBefore(optimize.parentElement,status);
      const upload=control(d,'Unggah langsung ke repo (maks. 20 MB)','',()=>{},'file');
      upload.accept=Object.keys(formats).map(x=>'.'+x).join(',');
      upload.multiple=true;
      upload.onchange=async()=>{
        const files=[...upload.files];
        const file=files[0];
        if(!file)return;
        if(files.length>10||files.some(f=>!Object.hasOwn(formats,ext(f.name))||f.size>20*1024**2))
          return status.textContent='Pilih hingga 10 file dengan format yang didukung, maksimal 20 MB per file.';
        upload.disabled=optimize.disabled=true;
        let done=0;
        try{
          for(const f of files){
            if(!d.open)break;
            status.textContent='Mengunggah '+(done+1)+' / '+files.length;
            paths.unshift(await cms.uploadMedia(optimize.checked?await optimizePhoto(f):f));
            done++;
          }
          search.value='';draw();status.textContent=done+' file diunggah.';
        }catch(e){draw();status.textContent=done+' file berhasil. '+e.message}
        finally{upload.disabled=optimize.disabled=false;upload.value=''}
      };
      d.insertBefore(upload.parentElement,status);
      d.insertBefore(node('p','Pilih file untuk menyalin lokasinya.'),grid);
    }
    draw();
  }catch(e){status.textContent=e.message}
}
