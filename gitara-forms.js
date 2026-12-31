// Gitara Forms. Browser-only widget. Optional local preferences only. No visitor submissions are stored.
const list=x=>Array.isArray(x)?x:[];
// Share one schema between Studio, the widget and custom renderers.
// This is a display filter. Never use it to protect private data.
const fieldKey=f=>f.key??f.name;
const collectionKey=c=>c.id??c.key;
const priceKeys=['branchPrices','shipping','serviceRate','taxRate','estimateUnit','discountStart','discountEnd','tiers','price','salePrice','annual','bulkPrice','bulkMin','currency'];
const formKeys=['shipping','serviceRate','taxRate','tableNumber','enabled','button','fields','template','branches','cart','minimum','reservation'];
// Populate a new site's manifest without modifying a shared preset.
export const integrationVersion='1.0.0';
// Explicit opt-ins only. Legacy feature keys retain their default-on semantics.
export function optionalFlags(schema){
  const defaults=Object.create(null);
  function visit(nodes){
    for(const n of list(nodes)){
      if(typeof n?.optIn==='string'&&n.optIn.trim())defaults[n.optIn]=false;
      if(n?.fields)visit(n.fields);
    }
  }
  visit(schema?.collections);
  return defaults;
}
export function withFeatures(preset){
  const copy=structuredClone(preset);
  const {schema}=copy;
  schema.gitaraIntegration??={version:integrationVersion};
  const flags=Object.fromEntries(schema.collections.map(c=>[collectionKey(c),true]));
  const keys=new Set(schema.collections.flatMap(c=>list(c.fields).map(fieldKey)));
  for(const key of ['price','stock','variants','cart','reservation','extras','resume','quota','weight'])
    if(keys.has(key))flags[key]=true;
  const spec={
    portfolio:['projects','role','Peran dalam proyek'],
    landing:['pricing'],company:['services','turnaround','Estimasi pengerjaan'],
    blog:['articles'],docs:['guides'],education:['programs','startDate','Tanggal mulai','date'],
    custom:[schema.collections[0]?.id,'actionUrl','Tautan tindakan','url'],
    restaurant:['menu','allergens','Alergen','tags'],catalog:['products']
  }[copy.id];
  if(spec){
    const [id,key,label,type='text']=spec;
    const col=schema.collections.find(c=>c.id===id);
    if(col&&key&&!col.fields.some(f=>f.key===key)){
      col.fields.push({key,label,type});
    }
    const extras={
      portfolio:[['challenge','Tantangan','richtext'],['solution','Solusi','richtext'],['impact','Hasil proyek']],
      landing:[['promo','Pesan promo'],['promoStart','Awal promo','date'],['promoEnd','Akhir promo','date']],
      company:[['coverage','Area layanan','tags'],['deliverables','Hasil layanan','tags']],
      blog:[['publication','Publikasi','select',{options:['Publik','Draf','Terjadwal']}],['publishOn','Tayang mulai','date',{when:'publication=Terjadwal',required:true}],['series','Seri']],
      catalog:[['badge','Label produk'],['preorder','Estimasi prapesan'],['tiers','Harga bertingkat','repeater',{fields:[
        {key:'qty',label:'Minimal unit',type:'number',min:1,required:true},{key:'unit',label:'Harga per unit',type:'currency',min:0,required:true}]}]],
      restaurant:[['spice','Pilihan pedas','tags'],['diet','Informasi diet','tags'],['calories','Energi (kkal)','number',{min:0}]],
      docs:[['notice','Catatan penting'],['release','Perubahan versi']],
      education:[['syllabus','Materi','tags'],['deadline','Batas pendaftaran','date'],['scholarship','Beasiswa']],
      custom:[['badge','Label'],['highlights','Sorotan','tags']]
    };
    const rows=(k,l,columns)=>[k,l,'repeater',{fields:columns.map(([key,label,type='text',opts])=>({key,label,type,...opts}))}];
    const link=['url','Tautan','url'],title=['title','Judul'],body=['body','Isi','textarea'];
    const pairs=(k,l)=>rows(k,l,[['label','Label'],['value','Nilai']]);
    const more={
      portfolio:[pairs('metrics','Indikator hasil'),['before','Sebelum','image'],['after','Sesudah','image'],
        rows('timeline','Tahapan proyek',[['date','Tanggal','date'],title,body]),['githubStats','Muat statistik repo publik','boolean']],
      landing:[['announcement','Pengumuman'],['video','Video demo','url'],['ctaLabel','Label tombol'],
        rows('actions','Tombol tambahan',[['label','Label'],link]),pairs('comparison','Perbandingan paket'),['audience','Perangkat','select',{options:['Semua','Mobile','Desktop']}],['countdown','Hitung mundur promo','boolean']],
      company:[['estimateUnit','Satuan estimasi'],['brochure','Brosur PDF','file'],rows('clients','Klien',[['name','Nama'],['industry','Industri'],link])],
      blog:[['authorRef','Profil penulis','relation',{collection:'authors',valueKey:'name',labelKey:'name'}],['revised','Terakhir direvisi','date'],
        ['revisionNotes','Catatan revisi','textarea'],['bookmark','Izinkan penanda lokal','boolean'],['readingProgress','Progres membaca','boolean'],['toc','Daftar isi','boolean'],['showRelated','Artikel terkait','boolean']],
      catalog:[['discountStart','Mulai diskon','date'],['discountEnd','Akhir diskon','date'],['bundle','Isi paket','tags'],
        ['wishlist','Favorit lokal','boolean'],['compare','Bandingkan produk','boolean'],['qr','QR halaman produk','boolean'],
        ['unitSize','Isi per kemasan','number',{min:0}],['unitName','Satuan isi'],['productUrl','Halaman produk','url']],
      restaurant:[['sugar','Pilihan gula','tags'],['ice','Pilihan es','tags'],['combo','Isi paket','tags'],pairs('nutrition','Nilai gizi'),
        rows('hours','Jam menu',[['day','Hari','select',{options:['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu']}],['open','Mulai','time'],['close','Selesai','time']]),
        ['zone','Zona waktu IANA'],['outlets','Cabang tersedia','tags'],rows('branchPrices','Harga per cabang',[['branch','Nama cabang'],['price','Harga','currency']])],
      docs:[rows('snippets','Tab kode',[['language','Bahasa'],['code','Kode','code']]),['editUrl','Edit di GitHub','url'],
        ['noticeType','Kategori catatan','select',{options:['Tips','Info','Peringatan','Bahaya']}],['diagram','Diagram Mermaid','code'],['exampleHtml','Contoh HTML statis','code'],['path','Jalur panduan (pisahkan dengan /)']],
      education:[['instructor','Pengajar','relation',{collection:'teachers',valueKey:'name',labelKey:'name'}],['requirements','Prasyarat','tags'],
        ['registrationStart','Awal pendaftaran','date'],['comparePrograms','Bandingkan program','boolean'],['classHours','Jadwal kelas'],['progress','Progres lokal','boolean'],
        rows('curriculum','Kurikulum',[title,['lessons','Pelajaran','repeater',{fields:[{key:'title',label:'Materi',type:'text'},{key:'url',label:'Tautan',type:'url'}]}]]),
        rows('quiz','Latihan mandiri',[['question','Pertanyaan'],['choices','Pilihan','tags'],['answer','Jawaban benar'],['explanation','Pembahasan','textarea']])],
      custom:[rows('sections','Bagian halaman',[title,body,['links','Tautan','repeater',{fields:[{key:'label',label:'Label',type:'text'},{key:'url',label:'URL',type:'url'}]}]]),pairs('attributes','Atribut')]
    };
    const append=(target,defs)=>{
      if(!target)return;
      for(const [key,label,type='text',opts] of defs){
        if(target.fields.some(f=>fieldKey(f)===key))continue;
        target.fields.push({key,label,type,...opts});
        flags[collectionKey(target)+'.'+key]=true;
      }
    };
    const extend=(k,defs)=>append(schema.collections.find(c=>c.id===k),defs);
    append(col,more[copy.id]||[]);
    if(copy.id==='portfolio'){
      extend('profile',[['printable','Tombol cetak profil','boolean'],['availability','Status','select',{options:['Terbuka untuk kerja','Freelance','Belum tersedia']}],
        rows('resumes','Pilihan CV',[['label','Bahasa atau posisi'],['file','Lokasi PDF']]),
        rows('testimonials','Testimoni',[['name','Nama'],['role','Jabatan'],body])]);
      extend('certificates',[['expires','Berlaku sampai','date']]);
    }
    if(copy.id==='landing')flags.directory=true;
    if(copy.id==='company'){
      extend('jobs',[['applyEmail','Email lamaran','email'],['deadline','Tenggat','date']]);
      extend('site',[rows('history','Perjalanan perusahaan',[['year','Tahun'],title])]);
    }
    if(copy.id==='restaurant')extend('gitara',[['serviceRate','Layanan (%)','percentage'],['taxRate','Pajak (%)','percentage'],['tableNumber','Nomor meja lewat QR','boolean']]);
    if(['catalog','restaurant'].includes(copy.id))extend('gitara',[rows('shipping','Estimasi pengiriman',[['area','Wilayah'],['fee','Biaya dasar','currency'],['perKg','Tambahan per kg','currency']])]);
    if(['portfolio','docs','company','blog','education'].includes(copy.id))flags.directory=true;
    for(const [k,l,t='text',props] of extras[copy.id]||[]){
      if(!col||col.fields.some(f=>fieldKey(f)===k))continue;
      col.fields.push({key:k,label:l,type:t,...props});
      flags[id+'.'+k]=true;
    }
    if(col&&key)flags[id+'.'+key]=true;
    if(col&&!schema.gitara.source){
      schema.gitara.showcase=id;
      flags.showcase=true;
    }
    if(copy.id==='catalog')flags.perKg=true;
    flags.search=true;
  }
  schema.features={...flags,forms:true,contacts:true,whatsappOrder:true,emailOrder:true,...schema.features};
  extendOptional(copy.schema);
  return copy;
}

// Add only declared extensions, preserving old keys, custom labels and switch values.
export function extendOptional(schema){
  const preset=schema.gitara?.preset;
  const source=schema.gitara?.source||schema.gitara?.showcase;
  const fields=(...rows)=>rows.map(([key,label,type='text'])=>({key,label,type}));
  const group=(key,label,...rows)=>({key,label,type:'repeater',fields:fields(...rows)});
  const extensions={
    portfolio:group('projectTeam','Kontributor proyek',['name','Nama'],['role','Peran'],['url','Profil','url']),
    landing:{key:'trustBadges',label:'Jaminan dan keunggulan',type:'tags'},
    company:group('serviceOffices','Cabang penyedia layanan',['name','Cabang'],['address','Alamat'],['url','Peta','url']),
    blog:{key:'shareArticle',label:'Bagikan artikel',type:'boolean'},
    catalog:group('marketOffers','Harga per marketplace',['name','Marketplace'],['amount','Harga','currency'],['url','Tautan produk','url']),
    restaurant:{key:'orderModes',label:'Metode pesanan',type:'tags'},
    docs:{key:'guideNavigation',label:'Navigasi antarhalaman per versi',type:'boolean'},
    education:group('studyCosts','Simulasi biaya pendidikan',['label','Komponen'],['amount','Biaya','currency'],['monthly','Per bulan','boolean']),
    custom:group('resourceList','Daftar unduhan',['label','Nama'],['url','Tautan','url'],['size','Ukuran'])
  };
  if(!Object.hasOwn(extensions,preset))throw Error('Preset belum dikenali. Pertahankan schema kustom.');
  const added=[];
  function add(id,field){
    if(!id)return;
    const col=schema.collections.find(c=>collectionKey(c)===id);
    if(!col?.fields||col.fields.some(f=>fieldKey(f)===field.key))return;
    const optIn='opt.'+id+'.'+field.key;
    if(Object.hasOwn(schema.features??{},optIn))return;
    (schema.features??={})[optIn]=false;
    col.fields.push({...field,optIn});
    added.push(optIn);
  }
  add(preset==='restaurant'?'gitara':source,extensions[preset]);
  add('gitara',group('pageLocales','SEO dan pilihan bahasa',['group','Grup halaman'],['lang','Bahasa (id, en)'],['url','URL halaman','url'],['title','Judul SEO'],['description','Deskripsi','textarea'],['image','Gambar sosial','url']));
  return added;
}
export function resolveSchema(schema){
  const defaults=optionalFlags(schema);
  if(schema?.features===undefined&&!Object.keys(defaults).length)return schema;
  const flags=schema.features===undefined?{}:schema.features;
  if(!flags||typeof flags!=='object'||Array.isArray(flags)||Object.values(flags).some(v=>typeof v!=='boolean'))
    throw Error('features harus berupa objek dengan nilai true atau false.');
  const active=(...keys)=>keys.every(k=>flags[k]!==false);
  const meta=schema.gitara;
  const visible=(node,key,path)=>active(key,path)&&(!node.optIn||flags[node.optIn]===true)&&(!node.feature||active(node.feature));
  const fieldsFor=(fields,parent)=>list(fields).flatMap(f=>{
    if(!f)return [];
    const key=fieldKey(f),path=parent+'.'+key;
    if(!visible(f,key,path))return [];
    if(path.endsWith('.marketOffers.amount')&&!active('price'))return [];
    if(priceKeys.includes(key)&&!active('price'))return [];
    if(key==='whatsapp'&&!active('whatsappOrder','contacts'))return [];
    if(parent==='gitara'){
      if((formKeys.includes(key)||key==='name'||key==='orderModes')&&!active('forms','enabled'))return [];
      if(key==='channels'&&!active('contacts'))return [];
    }
    if(f.type!=='repeater')return [f];
    let nested=fieldsFor(f.fields,path);
    if(path==='gitara.channels'){
      const excluded=['WhatsApp','Email'].filter(t=>!active(t==='WhatsApp'?'whatsappOrder':'emailOrder'));
      if(!nested.some(sub=>fieldKey(sub)==='target'))return [];
      nested=nested.map(sub=>fieldKey(sub)==='type'?{...sub,options:list(sub.options).filter(v=>!excluded.includes(v))}:sub);
      if(!nested.some(sub=>fieldKey(sub)==='type'&&sub.options.length))return [];
      return [{...f,fields:nested,excluded}];
    }
    return nested.length?[{...f,fields:nested}]:[];
  });
  const collections=list(schema.collections).flatMap(c=>{
    if(!c)return [];
    const key=collectionKey(c);
    if(!visible(c,key,key))return [];
    if(/\.md$/i.test(c.file||''))return active('body',key+'.body')?[c]:[];
    const fields=fieldsFor(c.fields,key);
    return fields.length?[{...c,fields}]:[];
  });
  const has=id=>collections.some(c=>collectionKey(c)===id);
  for(const c of collections)if(Array.isArray(c.fields)&&!/\.md$/i.test(c.file||'')){
    c.fields=c.fields.filter(f=>{
      if(['multiRelation','relation'].includes(f.type))return has(f.collection);
      const parent=collectionKey(c);
      const required={studyCosts:'price',branchPrices:'price',countdown:'promo',discountStart:'salePrice',discountEnd:'salePrice',githubStats:'repo',noticeType:'notice',progress:'curriculum'};
      const dep=Object.hasOwn(required,fieldKey(f))?required[fieldKey(f)]:null;
      if(dep&&!active(dep,parent+'.'+dep))return false;
      if(['branchPrices','outlets'].includes(fieldKey(f))&&!has('locations'))return false;
      return true;
    });
  }
  for(let i=collections.length-1;i>=0;i--)if(!collections[i].fields?.length&&!/\.md$/i.test(collections[i].file||''))collections.splice(i,1);
  const out={...schema,collections};
  if(!meta)return out;
  out.gitara={...meta};
  if(!has(meta.showcase)||!active('showcase'))delete out.gitara.showcase;
  if(!has(meta.source))out.gitara.source='';
  if(!has(meta.choices))delete out.gitara.choices;
  const config=collections.find(c=>collectionKey(c)==='gitara');
  if(config){
    const canOrder=!!out.gitara.source;
    const canForm=config.fields.some(f=>fieldKey(f)==='enabled')&&
      (config.fields.some(f=>fieldKey(f)==='channels')||
      collections.some(c=>collectionKey(c)==='locations'&&c.fields?.some(f=>fieldKey(f)==='whatsapp')));
    config.fields=config.fields.filter(f=>{
      const key=fieldKey(f);
      if((formKeys.includes(key)||key==='name'||key==='orderModes')&&!canForm)return false;
      if(['shipping','serviceRate','taxRate','tableNumber','cart','minimum','orderModes'].includes(key)&&!canOrder)return false;
      if(key==='currency'&&!collections.some(c=>[out.gitara.source,out.gitara.choices].includes(collectionKey(c))&&c.fields?.some(f=>fieldKey(f)==='price')))return false;
      if(key==='branches'&&!has('locations'))return false;
      return true;
    });
    if(!config.fields.length)collections.splice(collections.indexOf(config),1);
    else if(config.fields.length===1&&fieldKey(config.fields[0])==='channels')config.label='Kontak & media sosial';
  }
  return out;
}

// Pass the original schema. Retain the original records separately for editing.
export function visibleData(schema,id,data){
  if(schema?.features===undefined&&!Object.keys(optionalFlags(schema)).length)return data;
  const col=resolveSchema(schema).collections.find(c=>collectionKey(c)===id);
  if(!col)return undefined;
  if(/\.md$/i.test(col.file))return data;
  const pick=(fields,row)=>Object.fromEntries(fields.flatMap(f=>{
    const key=fieldKey(f);
    if(!row||!Object.hasOwn(row,key))return [];
    let value=row[key];
    if(f.type==='repeater'){
      value=list(value).filter(r=>r&&!f.excluded?.includes(r.type)).map(r=>pick(f.fields,r));
    }
    return [[key,value]];
  }));
  return col.type==='list'?list(data).map(row=>pick(col.fields,row)):pick(col.fields,data);
}

const filled=x=>x!==null&&x!==undefined&&x!=='';
const amount=(v,fallback=0)=>filled(v)&&Number.isFinite(+v)&&+v>=0?+v:fallback;
const minimum=x=>Math.max(1,Math.ceil(amount(x)));
const sum=(rows,key)=>rows.reduce((n,row)=>n+row[key],0);
export function money(n,currency='IDR'){
  return new Intl.NumberFormat('id-ID',{style:'currency',currency:/^[A-Z]{3}$/.test(currency)?currency:'IDR'}).format(n);
}
export function quote(product,quantity,variant,extras=[]){
  const q=Number(quantity);
  if(!Number.isSafeInteger(q)||q<minimum(product.minimum))throw Error('Jumlah minimal '+minimum(product.minimum)+' per pilihan.');
  const stock=filled(variant?.stock)?variant.stock:product.stock;
  if(product.status==='Habis'||(filled(stock)&&q>Number(stock)))throw Error('Jumlah melebihi stok display.');
  const base=amount(variant?.price,amount(product.price,NaN));
  const tiers=list(product.tiers).filter(t=>Number.isSafeInteger(+t?.qty)&&+t.qty>0&&q>=+t.qty&&filled(t.unit));
  const unit=Math.min(base,...tiers.map(t=>amount(t.unit,Infinity)),amount(product.salePrice,Infinity),q>=minimum(product.bulkMin)?amount(product.bulkPrice,Infinity):Infinity)+extras.reduce((n,x)=>n+amount(x.price),0);
  if(!Number.isFinite(unit*q))throw Error('Harga belum tersedia. Hubungi pengelola.');
  return {name:[product.title,variant?.name,...extras.map(x=>x.name)].filter(Boolean).join(' / '),quantity:q,unit,total:unit*q,weight:q*amount(variant?.weight,amount(product.weight))};
}
export function orderOnly(field){
  const options=String(field.options||'').toLowerCase().split(',').map(v=>v.trim());
  return /^(metode (pesanan|pemesanan)|order (type|method))$/i.test(String(field.label).trim()) ||
    (field.type==='select' && options.includes('dine-in') && options.some(v=>['delivery','takeaway'].includes(v)));
}
export function message(config,rows,fields,context={}){
  if(context.reservation){
    // Booking requests have their own summary, independent of the saved order template.
    return [config.name?'Halo '+config.name+',':'Halo,','Permintaan reservasi',
      context.branch?'Cabang: '+context.branch:'',
      ...fields.map(([label,value])=>label+': '+value),context.url].filter(Boolean).join('\n');
  }
  const format=n=>money(n,config.currency);
  const weight=sum(rows,'weight');
  const summary=feeSummary(rows,config,context.shipping,format);
  const values={
    store_name:config.name||'',items:rows.map(r=>r.quantity+' × '+r.name+(context.priced===false?'':' — '+format(r.total))).join('\n'),
    total:context.priced!==false&&rows.length?[summary,format(estimate(rows,config,context.shipping).total)].filter(Boolean).join('\n'):'',weight:weight?'Berat: '+weight+' g':'',
    fields:fields.map(([key,value])=>key+': '+value).join('\n'),notes:fields.find(([key])=>/catatan|notes/i.test(key))?.[1]||'',
    product_url:context.url||'',branch:context.branch||''
  };
  const template=config.template||'Halo {store_name}\n{items}\n{total}\n{fields}';
  return String(template).split('\n').filter(line=>context.priced!==false||!line.includes('{total}')||line.replace('{total}','').includes('{')).join('\n').replace(/\{(\w+)\}/g,(token,key)=>Object.hasOwn(values,key)?values[key]:token).replace(/\n{3,}/g,'\n\n').trim();
}
export function destination(channel,text='',subject='Gitara'){
  if(!channel||channel.hidden)return '';
  const target=String(channel.target||'').trim();
  if(['WhatsApp','Telepon'].includes(channel.type)){
    const digits=target.replace(/[\s()+-]/g,'');
    if(!/^[1-9]\d{6,14}$/.test(digits))return '';
    return channel.type==='Telepon'?'tel:+'+digits:'https://wa.me/'+digits+(text?'?text='+encodeURIComponent(text):'');
  }
  if(channel.type==='Email'){
    if(!/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(target))return '';
    return 'mailto:'+target+(text?'?subject='+encodeURIComponent(subject.replace(/[\r\n]/g,' '))+'&body='+encodeURIComponent(text):'');
  }
  try{const u=new URL(target);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}
}
export function search(items,term){
  const q=String(term).trim().toLowerCase();
  return list(items).filter(x=>[x.title,x.name,x.category,x.sku,x.brand,x.tags].join(' ').toLowerCase().includes(q));
}
export function openNow(location,now=new Date()){
  if(!location.hours?.length||!location.zone)return null;
  try{
    const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:location.zone,weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(x=>[x.type,x.value]));
    const d=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].indexOf(parts.weekday),t=parts.hour+':'+parts.minute;
    return location.hours.some(x=>{
      const day=['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'].indexOf(x.day);
      if(!x.open||!x.close||day<0)return false;
      return x.open<=x.close?day===d&&t>=x.open&&t<x.close:(day===d&&t>=x.open)||((day+1)%7===d&&t<x.close);
    });
  }catch{return null}
}

function el(tag,text='',props={}){
  const node=document.createElement(tag);
  node.textContent=text;
  return Object.assign(node,props);
}
const button=(text,onclick)=>el('button',text,{type:'button',onclick});
const anchor=(label,href)=>el('a',label,{href,target:'_blank',rel:'noopener noreferrer'});
function labeled(root,title,input){
  const label=el('label',title);
  label.append(input);root.append(label);return input;
}
function choose(names){
  const select=el('select');
  names.forEach((name,i)=>select.add(new Option(name,String(i))));
  return select;
}
export function annualSaving(monthly,annual){
  if(!filled(monthly)||!filled(annual)||!(monthly>0)||!(annual>=0))return 0;
  return Math.max(0,Math.round((1-annual/(monthly*12))*100));
}
export function perKg(line){
  return line.weight>0?line.total*1000/line.weight:null;
}
function plain(value){
  const template=el('template');
  template.innerHTML=String(value??'');
  return template.content.textContent.trim();
}
function dateKey(now){
  return [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
}
export function estimate(rows,config={},shipping){
  const subtotal=sum(rows,'total');
  const rate=x=>Math.round(subtotal*Math.min(100,amount(x))/100*100)/100;
  const service=rate(config.serviceRate),tax=rate(config.taxRate);
  const delivery=shipping?amount(shipping.fee)+Math.ceil(sum(rows,'weight')/1000)*amount(shipping.perKg):0;
  return {subtotal,service,tax,delivery,total:subtotal+service+tax+delivery};
}
function feeSummary(rows,config,shipping,format){
  const costs=estimate(rows,config,shipping);
  return [costs.service&&'Layanan '+format(costs.service),costs.tax&&'Pajak '+format(costs.tax),
    shipping&&'Ongkir '+shipping.area+' '+format(costs.delivery)].filter(Boolean).join(' · ');
}
function resource(path,base){
  if(!path)return '';
  try{const url=new URL(path,base);return ['http:','https:'].includes(url.protocol)?url.href:''}catch{return ''}
}
function appendLink(root,label,url){
  const href=destination({target:url});
  if(href)root.append(anchor(label||href,href));
}
function savedToggle(root,group,item,title){
  const id='gitara:'+JSON.stringify([location.pathname,group,item.slug||item.sku||item.title]);
  const b=button('',()=>{
    try{
      if(localStorage.getItem(id))localStorage.removeItem(id);else localStorage.setItem(id,'1');
      sync();
    }catch{b.textContent='Penyimpanan lokal tidak tersedia'}
  });
  function sync(){b.textContent=(localStorage.getItem(id)?'✓ ':'')+title}
  try{sync();root.append(b)}catch{}
}
function fold(root,label){
  const detail=el('details');detail.append(el('summary',label));root.append(detail);return detail;
}
function pairs(root,values){
  for(const x of list(values))if(x?.label&&filled(x.value))root.append(el('small',x.label+' · '+x.value));
}
function learning(card,item){
  for(const mod of list(item.curriculum)){
    const detail=fold(card,mod.title||'Modul');
    for(const lesson of list(mod.lessons)){
      const row=el('nav');detail.append(row);
      row.append(el('span',lesson.title));appendLink(row,'Buka materi',lesson.url);
      if(item.progress)savedToggle(row,'lesson/'+item.title+'/'+mod.title,lesson,'Selesai');
    }
  }
  for(const q of list(item.quiz)){
    if(!q.question||!list(q.choices).includes(q.answer))continue;
    const detail=fold(card,q.question),result=el('output');
    for(const choice of q.choices)detail.append(button(choice,()=>result.textContent=choice===q.answer?'Benar. '+(q.explanation||''):'Coba lagi.'));
    detail.append(result);
  }
}
export function tuition(costs,months){
  return list(costs).reduce((total,c)=>total+amount(c.amount)*(c.monthly?Math.max(1,Math.min(120,Math.trunc(Number(months)||1))):1),0);
}
function extraCards(card,item,format,base){
  for(const [key,label] of [['projectTeam','Kontributor'],['serviceOffices','Cabang'],['resourceList','Unduhan']]){
    const rows=list(item[key]).filter(x=>x?.name||x?.label);
    if(!rows.length)continue;
    const detail=fold(card,label);
    for(const row of rows){
      const title=[row.name||row.label,row.role,row.address,row.size].filter(Boolean).join(' · ');
      const href=resource(row.url,base);
      detail.append(href?anchor(title,href):el('span',title));
    }
  }
  for(const badge of list(item.trustBadges))card.append(el('small','✓ '+badge));
  if(item.shareArticle&&(item.link||item.slug)){
    const url=resource(item.link||item.slug,base);
    if(url)card.append(button('Bagikan artikel',async e=>{
      const b=e.currentTarget;
      try{
        if(navigator.share)await navigator.share({title:item.title,url});
        else{await navigator.clipboard.writeText(url);b.textContent='Tautan disalin'}
      }catch(err){if(err.name!=='AbortError')b.replaceWith(anchor('Buka tautan artikel',url))}
    }));
  }
  if(list(item.studyCosts).length){
    const box=fold(card,'Simulasi biaya');
    for(const c of item.studyCosts)box.append(el('small',c.label+' · '+format(amount(c.amount))+(c.monthly?' / bulan':'')));
    const months=labeled(box,'Jumlah bulan',el('input','',{type:'number',min:1,max:120,value:1}));
    const result=el('output');box.append(result);
    months.oninput=()=>result.textContent=months.value&&months.checkValidity()?'Estimasi '+format(tuition(item.studyCosts,months.value)):'Masukkan 1–120 bulan';
    months.oninput();
  }
}
function extrasFor(card,item,format,base,diagramRenderer){
  extraCards(card,item,format,base);
  const note=text=>{if(text)card.append(el('small',text))};
  pairs(card,item.metrics);pairs(card,item.comparison);pairs(card,item.attributes);
  for(const t of list(item.timeline))note([t.date,t.title,t.body].filter(Boolean).join(' · '));
  if(resource(item.before,base)&&resource(item.after,base)){
    const figure=el('div'),range=el('input','',{type:'range',value:'50',ariaLabel:'Perbandingan sebelum dan sesudah'});
    const first=el('img','',{src:resource(item.before,base),alt:'Sebelum'}),second=el('img','',{src:resource(item.after,base),alt:'Sesudah'});
    for(const img of [first,second])img.style.cssText='grid-area:1/1;width:100%;height:auto';
    range.oninput=()=>second.style.clipPath='inset(0 0 0 '+range.value+'%)';
    range.oninput();figure.append(first,second);card.append(figure,range);
  }
  if(item.githubStats&&/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/.test(item.repo)){
    const stats=button('Statistik GitHub',async()=>{
      try{
        const res=await fetch('https://api.github.com/repos/'+item.repo.slice(19).replace(/\/$/,''));
        if(!res.ok)throw Error();
        const r=await res.json();stats.textContent='★ '+r.stargazers_count+' · '+(r.language||'—')+' · '+r.pushed_at.slice(0,10);
      }catch{stats.textContent='Statistik tidak tersedia'}
    });
    card.append(stats);
  }
  if((item.promo||item.announcement)&&item.countdown&&item.promoEnd){
    const output=el('output');card.append(output);
    const tick=()=>{
      const left=Math.ceil((Date.parse(item.promoEnd+'T23:59:59')-Date.now())/1000);
      if(!Number.isFinite(left))return;
      output.textContent=left>0?Math.floor(left/86400)+' hari '+[Math.floor(left/3600)%24,Math.floor(left/60)%60,left%60].map(t=>String(t).padStart(2,'0')).join(':'):'Promo selesai';
      if(left>0)setTimeout(()=>{if(output.isConnected)tick()},1000);
    };tick();
  }
  note(item.announcement);appendLink(card,'Video demo',item.video);
  for(const action of list(item.actions))appendLink(card,action.label,action.url);
  if(item.estimateUnit&&filled(item.price)){
    const qty=labeled(card,'Jumlah '+item.estimateUnit,el('input','',{type:'number',min:'1',value:'1'}));
    const out=el('output');card.append(out);
    qty.oninput=()=>out.textContent=qty.valueAsNumber>=1?'Estimasi '+format(item.price*qty.valueAsNumber):'Periksa jumlah';
    qty.oninput();
  }
  for(const x of list(item.clients)){note([x.name,x.industry].filter(Boolean).join(' · '));appendLink(card,'Lihat klien',x.url)}
  for(const [k,label] of [['brochure','Brosur'],['attachment','Unduh materi']]){
    const url=resource(item[k],base);if(url)card.append(anchor(label,url));
  }
  if(item.bookmark)savedToggle(card,'blog',item,'Tandai artikel');
  if(item.revised)note('Revisi '+item.revised+' '+(item.revisionNotes||''));
  if(item.authorRef&&item.authorRef!==item.author)note(item.authorRef);
  if(item.instructor)note('Pengajar · '+item.instructor);
  if(item.registrationStart)note('Pendaftaran mulai '+item.registrationStart);
  note(item.classHours);note(list(item.requirements).join(' · '));
  learning(card,item);
  appendLink(card,'Edit di GitHub',item.editUrl);
  if(item.diagram){
    const figure=fold(card,'Diagram');
    const source=el('code',item.diagram);figure.append(source);
    if(typeof diagramRenderer==='function')figure.ontoggle=async()=>{
      if(!figure.open||!source.isConnected)return;
      try{
        const svg=await diagramRenderer(item.diagram);
        if(typeof svg==='string'&&svg.includes('<svg'))source.replaceWith(el('img','',{src:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg),alt:item.title||'Diagram'}));
      }catch{source.textContent=item.diagram}
    };
  }
  if(item.exampleHtml){
    const detail=fold(card,'Coba HTML'),edit=el('textarea','',{value:item.exampleHtml,ariaLabel:'Sumber HTML'});
    const frame=el('iframe');frame.title='Hasil HTML';frame.setAttribute('sandbox','');
    frame.style.cssText='width:100%;border:1px solid #8886;background:white';
    const policy=`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">`;
    const draw=()=>{
      const html=el('template');html.innerHTML=edit.value;
      html.content.querySelectorAll('script,meta,base,a,form,iframe,object,embed,svg,link').forEach(n=>n.remove());
      frame.srcdoc=policy+html.innerHTML;
    };
    edit.oninput=draw;detail.append(edit,frame);draw();
  }
  const snippets=list(item.snippets);
  if(snippets.length){
    const tab=labeled(card,'Contoh kode',choose(snippets.map(s=>s.language)));
    const code=el('div');card.append(code);
    tab.onchange=()=>{
      const x=snippets[tab.selectedIndex];
      code.textContent=x.code;
      import('./gitara-display.js').then(m=>{if(x===snippets[tab.selectedIndex])m.codeBlock(code,x.code,x.language)}).catch(()=>{});
    };tab.onchange();
  }
  for(const part of list(item.sections)){
    const detail=fold(card,part.title||'Bagian');detail.append(el('p',part.body));
    for(const link of list(part.links))appendLink(detail,link.label,link.url);
  }
}
function directory(panel,id,items,base){
  for(const x of items){
    if(!x)continue;
    const detail=fold(panel,x.title||x.name||id);
    const note=text=>{if(text)detail.append(el('p',text))};
    for(const key of ['role','availability','specialty','address','issuer','expires','date','version','description','body','deadline','zone'])if(x[key])note(plain(x[key]));
    if(id==='profile'){
      note(plain(x.about));note(x.location);
      const pdf=resource(x.resume,base);if(pdf)detail.append(anchor('CV',pdf));
      if(x.printable)detail.append(button('Cetak profil',()=>{
        const printable=window.open('','_blank');
        if(!printable)return;
        printable.opener=null;
        const body=printable.document.body;
        body.style.cssText='font:16px/1.6 system-ui;margin:8%';
        body.append(el('h1',x.name),el('h2',x.role),el('p',plain(x.about)),el('p',[x.location,x.email,x.github,x.linkedin].filter(Boolean).join(' · ')));
        for(const t of list(x.testimonials))body.append(el('blockquote',[t.body,t.name,t.role].join(' · ')));
        printable.print();
      }));
    }
    if(id==='partners'||id==='testimonials')note(x.quote||x.text);
    if(id==='locations'&&x.address&&!x.maps)appendLink(detail,'Buka peta','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(x.address));
    for(const t of list(x.history))note(t.year+' · '+t.title);
    for(const t of list(x.testimonials))note([t.body,t.name,t.role].join(' · '));
    for(const r of list(x.resumes)){
      const url=resource(r.file,base);if(url)detail.append(anchor(r.label||'CV',url));
    }
    const resume=resource(x.attachment,base);if(resume)detail.append(anchor('Unduh',resume));
    for(const h of list(x.hours))note(h.day+' '+h.open+' – '+h.close);
    if(x.method||x.endpoint)note([x.method,x.endpoint].filter(Boolean).join(' '));
    pairs(detail,x.specs);
    if(x.example)detail.append(el('code',x.example));
    appendLink(detail,'Selengkapnya',x.link);appendLink(detail,'Peta',x.maps);
    for(const [type,target,label] of [['Email',x.applyEmail,'Kirim lamaran'],['WhatsApp',x.whatsapp,'WhatsApp'],['Telepon',x.phone,'Telepon']]){
      const href=destination({type,target},'',x.title||'Lamaran');
      if(href)detail.append(anchor(label,href));
    }
  }
}
export function displayRows(id,rows,now=new Date()){
  const today=dateKey(now);
  if(id==='products')return rows.map(x=>x.discountStart>today||(x.discountEnd&&x.discountEnd<today)?{...x,salePrice:null}:x);
  if(id==='menu')return rows.filter(x=>openNow({...x,zone:x.zone||'Asia/Jakarta'},now)!==false);
  if(id==='articles')return rows.filter(x=>x.publication!=='Draf'&&(x.publication!=='Terjadwal'||(/^\d{4}-\d\d-\d\d$/.test(x.publishOn)&&x.publishOn<=today)));
  if(id==='pricing')return rows.map(x=>x.promoStart>today||(x.promoEnd&&x.promoEnd<today)?{...x,promo:'',...(Object.hasOwn(x,'announcement')?{announcement:''}:{})}:x);
  return rows;
}
function renderShowcase(panel,col,rows,format,searchable,base,diagramRenderer){
  if(!rows.length)return;
  panel.append(el('strong',col.label));
  const filter=searchable?labeled(panel,'Cari konten',el('input','',{type:'search',placeholder:'Kata kunci…'})):null;
  const empty=el('small','Tidak ada hasil.',{hidden:true});
  const versions=[...new Set(rows.map(x=>x.version).filter(Boolean))];
  const version=col.id==='guides'&&versions.length?labeled(panel,'Versi',choose(['Semua versi',...versions])):null;
  const billing=col.id==='pricing'&&rows.some(x=>filled(x.annual)&&filled(x.price))?labeled(panel,'Periode harga',choose(['Bulanan','Tahunan'])):null;
  const compareBox=el('div'),selected=new Set();
  if(rows.some(r=>r.comparePrograms)||rows.some(r=>list(r.comparison).length))panel.append(compareBox);
  const sections=new Map();
  const cards=rows.map((item,index)=>{
    const card=el('article');
    const note=text=>{if(filled(text))card.append(el('small',text))};
    card.append(el('strong',item.title||'Tanpa judul'));
    note([item.category,item.year,item.role,item.author,item.date,item.version,item.language].filter(Boolean).join(' · '));
    for(const [key,label] of Object.entries({challenge:'Tantangan',solution:'Solusi',impact:'Hasil',promo:'Promo',coverage:'Area',deliverables:'Hasil layanan',series:'Seri',notice:'Catatan',release:'Perubahan',syllabus:'Materi',deadline:'Batas pendaftaran',scholarship:'Beasiswa',badge:'',highlights:''})){
      const v=item[key];
      if(filled(v))note((key==='notice'&&item.noticeType?item.noticeType+' · ':'')+(label?label+': ':'')+(Array.isArray(v)?v.join(' · '):plain(v)));
    }
    const body=plain(item.body);
    const summary=plain(item.summary||item.description);
    if(summary)card.append(el('span',summary));
    extrasFor(card,item,format,base,diagramRenderer);
    if(item.comparePrograms||list(item.comparison).length){
      const checked=labeled(card,'Bandingkan',el('input','',{type:'checkbox'}));
      checked.onchange=()=>{
        if(checked.checked)selected.add(item);else selected.delete(item);
        compareBox.replaceChildren();
        for(const r of selected){
          const x=el('article');x.append(el('strong',r.title));
          if(filled(r.price))x.append(el('small',format(r.price)));
          pairs(x,r.comparison);
          if(r.duration)x.append(el('small',r.duration));
          if(list(r.syllabus).length)x.append(el('small',r.syllabus.join(' · ')));
          compareBox.append(x);
        }
      };
    }
    if(body){
      const detail=el('details');
      const minutes=Math.max(1,Math.ceil(body.split(/\s+/).length/200));
      detail.append(el('summary',col.id==='articles'?'Baca artikel · ±'+minutes+' menit':'Buka panduan'),el('div',body));
      if(item.readingProgress){
        const progress=el('progress','',{max:100,value:0,ariaLabel:'Progres membaca'});
        const reading=detail.lastChild;reading.style.cssText='max-height:50vh;overflow:auto';
        const track=()=>progress.value=reading.scrollHeight<=reading.clientHeight?100:100*reading.scrollTop/(reading.scrollHeight-reading.clientHeight);
        reading.onscroll=track;detail.ontoggle=track;reading.before(progress);
      }
      if(item.toc){
        const content=detail.lastChild;
        import('./gitara-display.js').then(m=>{
          m.richText(content,item.body);content.id='entry-'+index;
          const nav=el('nav');m.contents(content,nav);
          [...nav.children].forEach((link,i)=>link.onclick=e=>{e.preventDefault();content.querySelectorAll('h2,h3')[i]?.scrollIntoView()});
          content.before(nav);
        }).catch(()=>{});
      }
      card.append(detail);
    }
    if(col.id==='pricing'){
      if(billing&&filled(item.annual)&&filled(item.price)){
        const price=el('output');card.append(price);
        const draw=()=>price.textContent=billing.selectedIndex?format(item.annual)+' / tahun':format(item.price)+' / bulan';
        billing.addEventListener('change',draw);draw();
      }else{
        if(filled(item.price))note(format(item.price)+' / bulan');
        if(filled(item.annual))note(format(item.annual)+' / tahun');
      }
      const pct=annualSaving(item.price,item.annual);
      if(pct)note('Hemat '+pct+'% per tahun');
      note(list(item.benefits).join(' · '));
    }else if(filled(item.price))note((col.id==='services'?'Mulai ':'')+format(item.price));
    note(list(item.tags).join(' · '));
    if(item.turnaround)note('Estimasi pengerjaan: '+item.turnaround);
    if(item.duration)note('Durasi: '+item.duration);
    if(item.startDate)note('Mulai: '+item.startDate);
    if(filled(item.quota))note('Kuota: '+item.quota+' peserta');
    if(item.code&&col.id==='guides'){
      const block=el('div');block.append(el('code',item.code));card.append(block);
      import('./gitara-display.js').then(m=>m.codeBlock(block,item.code,item.language||'javascript')).catch(()=>{});
    }else if(item.code){
      const code=el('code',item.code);
      const copy=button('Salin kode',async()=>{
        try{await navigator.clipboard.writeText(code.textContent);copy.textContent='Tersalin'}
        catch{copy.textContent='Pilih dan salin kode secara manual'}
      });
      card.append(code,copy);
    }
    for(const [key,label] of [['demo_url','Lihat demo'],['repo','Kode sumber'],['link',col.id==='programs'?'Pendaftaran':'Selengkapnya'],['actionUrl','Buka tautan']]){
      if(key==='link'&&col.id==='programs'&&(item.registrationStart>dateKey(new Date())||item.deadline&&item.deadline<dateKey(new Date()))){note('Di luar periode pendaftaran');continue}
      const href=destination({target:item[key]});
      if(href)card.append(anchor(key==='link'&&item.ctaLabel||label,href));
    }
    let host=panel;
    if(col.id==='guides'&&item.path){
      let path='';
      for(const part of item.path.split('/').map(x=>x.trim()).filter(Boolean)){
        path+='/'+part;
        if(!sections.has(path))sections.set(path,fold(host,part));
        host=sections.get(path);
      }
    }
    host.append(card);
    return {card,item,ver:item.version,text:[card.textContent,item.path,...list(item.snippets).map(s=>s.code)].join(' ').toLowerCase()};
  });
  if(col.id==='guides')for(const {card,item} of cards){
    if(!item.guideNavigation)continue;
    const group=cards.filter(c=>c.ver===item.version);
    const index=group.findIndex(c=>c.item===item);
    for(const [step,label] of [[-1,'Sebelumnya'],[1,'Berikutnya']]){
      const next=group[index+step];
      if(next)card.append(button(label+' · '+next.item.title,()=>{
        if(filter){filter.value='';filter.dispatchEvent(new Event('input',{bubbles:true}))}
        for(let n=next.card.parentElement;n&&n!==panel;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true;
        next.card.tabIndex=-1;next.card.focus();next.card.scrollIntoView({block:'center'});
      }));
    }
  }
  if(col.id==='articles')for(const {card,item} of cards){
    const series=cards.filter(c=>item.series&&c.item.series===item.series);
    const idx=series.findIndex(c=>c.item===item);
    const jump=(c,label)=>{if(c)card.append(button(label+c.item.title,()=>{
      if(filter){filter.value='';filter.dispatchEvent(new Event('input',{bubbles:true}))}
      c.card.scrollIntoView({block:'center'});const detail=c.card.querySelector('details');if(detail)detail.open=true;
    }))};
    jump(series[idx-1],'Sebelumnya · ');jump(series[idx+1],'Berikutnya · ');
    if(item.showRelated)cards.filter(c=>c.item!==item&&((item.category&&item.category===c.item.category)||list(item.tags).some(t=>list(c.item.tags).includes(t)))).slice(0,3).forEach(c=>jump(c,'Terkait · '));
  }
  panel.append(empty);
  if(filter||version)panel.addEventListener('input',()=>{
    for(const {card,text,ver} of cards)card.hidden=!text.includes(filter?.value.trim().toLowerCase()||'')||!!(version?.selectedIndex&&ver!==versions[version.selectedIndex-1]);
    for(const section of sections.values()){
      section.hidden=!section.querySelector('article:not([hidden])');
      if(filter?.value&&!section.hidden)section.open=true;
    }
    empty.hidden=cards.some(({card})=>!card.hidden);
  });
}

const css=`
article,details,summary,pre{min-width:0;max-width:100%;overflow-wrap:anywhere}details[open]>summary{margin-bottom:.6rem}details>details{margin:.5rem 0 .5rem 1rem}

code,details div{white-space:pre-wrap;overflow-wrap:anywhere}
summary{cursor:pointer}
:host{display:block;color:inherit;font:inherit}
*{box-sizing:border-box}
section,form,article,div,label{display:grid;gap:.8rem;min-width:0}
nav,fieldset{display:flex;gap:.6rem;flex-wrap:wrap;align-items:center;border:0;padding:0;margin:0}
article,form{border:1px solid #8886;border-radius:14px;padding:1rem}
label{gap:.35rem;font-size:.94em}
input,select,textarea,a,button{font:inherit;color:inherit;border:1px solid #8888;border-radius:8px;padding:.65em .8em;max-width:100%;min-width:0;background:transparent}
option{color:CanvasText;background:Canvas} input:not([type=checkbox]),select,textarea{width:100%}
textarea{min-height:6rem}textarea[readonly]{min-height:12rem}
a,button{cursor:pointer;text-decoration:none;line-height:1.4}
button:hover,a:hover{border-color:currentColor}
button[type=submit],.primary{background:var(--gitara-accent,#ffda60);color:#141414;border:0;font-weight:650}
[hidden]{display:none!important}
strong,small,output,span{overflow-wrap:anywhere}
figure{display:flex;overflow:auto;margin:0;gap:.5rem}img{max-width:100%;height:160px;object-fit:contain;border-radius:6px}
`;
// URLs are authored translations, not automatic translations. Only touch matching pages.
export function localeLinks(records,base,current){
  const seen=new Set(),links=[];
  for(const entry of list(records)){
    const lang=String(entry?.lang||'').trim(),url=resource(entry?.url,base);
    const group=String(entry?.group||'').trim(),key=JSON.stringify([group,lang.toLowerCase()]);
    if(!/^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i.test(lang)||!url||seen.has(key))continue;
    seen.add(key);links.push({...entry,group,lang,url});
  }
  const page=new URL(current);page.hash='';
  const active=links.find(x=>x.url===page.href)||links.find(x=>x.url===page.origin+page.pathname);
  return active?{links:links.filter(l=>l.group===active.group),active}:null;
}
function localize(panel,records,base){
  const match=localeLinks(records,base,location.href);
  if(!match)return;
  const {links,active}=match;
  const nav=el('nav','',{ariaLabel:'Bahasa'});
  function tag(selector,name,props){
    const n=document.head.querySelector(selector)||document.head.appendChild(el(name));
    for(const [key,value] of Object.entries(props))n.setAttribute(key,value);
  }
  document.documentElement.lang=active.lang;
  if(active.title)document.title=active.title;
  if(active.description)tag('meta[name="description"]','meta',{name:'description',content:active.description});
  tag('link[rel="canonical"]','link',{rel:'canonical',href:active.url});
  for(const [key,content] of Object.entries({title:active.title,description:active.description,image:resource(active.image,base),url:active.url}))
    if(content)tag('meta[property="og:'+key+'"]','meta',{property:'og:'+key,content});
  for(const {lang,url} of links){
    tag('link[rel="alternate"][hreflang="'+lang+'"]','link',{rel:'alternate',hreflang:lang,href:url});
    if(lang!==active.lang)nav.append(el('a',lang.toUpperCase(),{href:url,hreflang:lang}));
  }
  if(nav.childElementCount)panel.append(nav);
}
export async function mountGitara(host,{base='./',data,images=true,diagramRenderer}={}){
  if(typeof host==='string')host=document.querySelector(host);
  if(!host)throw Error('Elemen Gitara tidak ditemukan.');
  const url=new URL(base,document.baseURI);
  const read=async path=>{
    const res=await fetch(new URL(path,url));
    if(!res.ok)throw Error('Gagal membaca '+path);
    return res.json();
  };
  const raw=data?.schema??await read('data/schema.json');
  const schema=resolveSchema(raw);
  const meta=schema.gitara;
  if(!meta)throw Error('Schema belum mengaktifkan Gitara Forms.');
  const managed=raw.features!==undefined||Object.keys(optionalFlags(raw)).length>0;
  const settings=list(schema.collections).find(c=>collectionKey(c)==='gitara');
  const config=managed&&!settings?{}:visibleData(raw,'gitara',data?.config??await read(managed?settings.file:meta.config));
  const source=list(schema.collections).find(c=>collectionKey(c)===meta.source);
  const priced=!managed||!source||source.fields.some(f=>fieldKey(f)==='price');
  const get=async id=>{
    const col=schema.collections.find(x=>collectionKey(x)===id);
    return col?displayRows(id,list(visibleData(raw,id,data?.[id]??await read(col.file)))):[];
  };
  const root=host.shadowRoot||host.attachShadow({mode:'open'});
  const panel=el('section');
  root.replaceChildren(el('style',css),panel);
  const showcase=managed&&meta.showcase?schema.collections.find(c=>collectionKey(c)===meta.showcase):null;
  if(managed&&!settings&&!source&&!showcase){root.replaceChildren();return}
  if(list(config.pageLocales).length)localize(panel,config.pageLocales,url);
  const channels=list(config.channels).filter(c=>destination(c)).sort((a,b)=>Number(!!b.primary)-Number(!!a.primary));
  const name=c=>[c.icon,c.label||c.type].filter(Boolean).join(' ');
  const social=el('nav');
  social.setAttribute('aria-label','Kontak dan media sosial');
  channels.forEach(c=>social.append(anchor(name(c),destination(c))));
  if(channels.length)panel.append(social);
  const products=meta.source?(await get(meta.source)).map(p=>({...p})):[];
  const branches=(!managed||config.enabled)&&(meta.preset==='restaurant'||config.branches)?await get('locations'):[];
  const rows=showcase?(await get(meta.showcase)).filter(r=>meta.preset!=='landing'||!['Desktop','Mobile'].includes(r.audience)||(r.audience==='Mobile')===matchMedia('(max-width: 767px)').matches):[];
  const suggestions=meta.choices&&config.enabled?(meta.choices===meta.showcase?rows:await get(meta.choices)):[];
  const carts=[];
  const form=el('form','',{autocomplete:'off'});
  form.onsubmit=e=>e.preventDefault();
  const choices=channels.filter(c=>c.type!=='Telepon');
  const branchAdmin=b=>({type:'WhatsApp',label:b?.name,target:b?.whatsapp});
  const hasBranch=branches.some(b=>destination(branchAdmin(b)));
  const enabled=!!config.enabled&&(choices.length>0||hasBranch);
  const cart=el('div'),warning=el('output'),review=el('div');
  const format=n=>money(n,config.currency);
  if(showcase)renderShowcase(panel,showcase,rows,format,raw.features?.search!==false,url,diagramRenderer);
  if(raw.features?.directory===true){
    const ids={landing:['testimonials','partners'],portfolio:['profile','certificates'],company:['site','locations','team','jobs'],blog:['authors'],docs:['api','changelog','downloads'],education:['teachers']}[meta.preset]||[];
    for(const id of ids){
      const c=schema.collections.find(x=>collectionKey(x)===id);
      if(!c||data&&data[id]==null)continue;
      try{
        const record=visibleData(raw,id,data?.[id]??await read(c.file));
        const entries=(Array.isArray(record)?record:[record]).filter(x=>x&&Object.values(x).some(v=>filled(v)&&String(v).trim()));
        if(entries.length)directory(fold(panel,c.label),id,entries,url);
      }catch{panel.append(el('small','Gagal membaca '+c.label))}
    }
  }
  const invalidate=()=>{review.replaceChildren();warning.textContent=''};
  form.addEventListener('input',e=>{if(!review.contains(e.target))invalidate()});
  const areas=list(config.shipping);
  const shipping=enabled&&priced&&areas.length?labeled(form,'Estimasi pengiriman',choose(['Tanpa pengiriman',...areas.map(a=>a.area)])):null;
  const area=()=>areas[(shipping?.selectedIndex||0)-1];
  const redraw=()=>{
    invalidate();cart.replaceChildren();
    carts.forEach((line,i)=>{
      const row=el('nav');
      row.append(el('span',line.quantity+' × '+line.name+(priced?' · '+format(line.total):'')),button('Hapus',()=>{carts.splice(i,1);redraw()}));
      cart.append(row);
    });
    const detail=feeSummary(carts,config,area(),format);
    if(carts.length&&priced&&detail)cart.append(el('small',detail));
    if(carts.length)cart.append(el('strong',(priced?'Total '+format(estimate(carts,config,area()).total):sum(carts,'quantity')+' item')+(sum(carts,'weight')?' · '+sum(carts,'weight')+' g':'')));
  };
  const reservation=enabled&&config.reservation?labeled(panel,'Permintaan reservasi',el('input','',{type:'checkbox'})):null;
  const orderControls=[];
  if(shipping){shipping.onchange=redraw;orderControls.push(shipping.parentNode)}
  const table=config.tableNumber&&enabled?labeled(form,'Nomor meja',el('input','',{maxLength:20,value:(new URLSearchParams(location.search).get('table')||'').slice(0,20)})):null;
  if(table){
    const qr=el('div');
    const makeQR=button('QR meja',async()=>{
      const link=new URL(location.pathname,location.origin);link.searchParams.set('table',table.value);
      (await import('./gitara-display.js')).menuQR(qr,link.href);
    });
    table.oninput=()=>qr.replaceChildren();form.append(makeQR,qr);orderControls.push(table.parentNode,makeQR,qr);
  }
  let changeBranch=()=>{};
  if(meta.source){
    const filter=labeled(panel,'Cari dari '+products.length+' item',el('input','',{type:'search',placeholder:'Nama, merek, kategori…'}));
    const grid=el('div');
    panel.append(grid);
    orderControls.push(filter.parentNode,grid);
    const comparison=el('div'),compared=new Set();
    grid.before(comparison);
    const initialPrices=products.map(p=>p.price);
    const cards=products.map(product=>{
      const card=el('article'),variants=list(product.variants),extras=list(product.extras);
      grid.append(card);card.append(el('strong',product.title||'Tanpa judul'));
      const photos=[product.image,...list(product.photos)].filter(Boolean);
      if(images&&photos.length){
        const gallery=el('figure');
        for(const path of photos){
          try{const src=new URL(path,url);if(['https:','http:'].includes(src.protocol))gallery.append(el('img','',{src:src.href,loading:'lazy',alt:product.title||''}))}catch{}
        }
        card.append(gallery);
      }
      const description=el('template');
      description.innerHTML=String(product.description||'');
      if(product.description)card.append(el('span',description.content.textContent));
      for(const x of list(product.specs))card.append(el('small',x.label+' · '+x.value));
      if(list(product.allergens).length)card.append(el('small','Alergen: '+product.allergens.join(', ')));
      for(const text of [product.badge,product.preorder&&'Prapesan: '+product.preorder,list(product.diet).join(' · '),filled(product.calories)&&product.calories+' kkal'])
        if(text)card.append(el('small',text));
      if(priced)for(const t of list(product.tiers))if(+t.qty>0&&filled(t.unit))card.append(el('small','Mulai '+t.qty+' unit · '+format(t.unit)+'/unit'));
      for(const text of [list(product.combo).join(' + '),list(product.bundle).join(' + '),list(product.outlets).join(' · ')])if(text)card.append(el('small',text));
      pairs(card,product.nutrition);
      for(const offer of list(product.marketOffers)){
        const href=resource(offer.url,url);
        if(href&&offer.name)card.append(anchor(offer.name+(priced&&filled(offer.amount)?' · '+format(offer.amount):''),href));
      }
      if(product.wishlist)savedToggle(card,'wishlist',product,'Favorit');
      if(product.compare){
        const check=labeled(card,'Bandingkan',el('input','',{type:'checkbox'}));
        check.onchange=()=>{
          if(check.checked)compared.add(product);else compared.delete(product);
          comparison.replaceChildren();
          for(const p of compared){
            const summary=el('article');summary.append(el('strong',p.title));
            if(priced&&filled(p.price))summary.append(el('small',format(p.price)));
            pairs(summary,p.specs);comparison.append(summary);
          }
        };
      }
      if(product.qr&&destination({target:product.productUrl})){
        const box=fold(card,'QR produk');
        box.ontoggle=async()=>{if(box.open&&!box.querySelector('img')){const n=el('div');box.append(n);(await import('./gitara-display.js')).menuQR(n,product.productUrl)}};
      }
      const opts=[['sugar','Gula'],['ice','Es']].filter(([k])=>list(product[k]).length).map(([k,label])=>({k,label,node:labeled(card,label,choose(product[k]))}));
      const spice=list(product.spice).length?labeled(card,'Tingkat pedas',choose(product.spice)):null;
      const variant=variants.length?labeled(card,'Varian',choose(variants.map(v=>v.name))):null;
      const ticks=extras.map(x=>labeled(card,x.name+(priced&&filled(x.price)?' + '+format(amount(x.price)):''),el('input','',{type:'checkbox'})));
      const quantity=labeled(card,'Jumlah',el('input','',{type:'number',min:String(minimum(product.minimum)),value:String(minimum(product.minimum)),step:'1'}));
      const subtotal=el('output'),status=el('small');
      const current=()=>variants[variant?.selectedIndex];
      const line=q=>{
        const extra=extras.filter((x,i)=>ticks[i].checked);
        for(const o of opts)extra.push({name:o.label+' '+product[o.k][o.node.selectedIndex],price:0});
        if(spice)extra.push({name:product.spice[spice.selectedIndex],price:0});
        if(priced)return quote(product,q,current(),extra);
        return quote({...product,price:0},q,current(),extra);
      };
      const add=button(config.cart?'Tambah ke keranjang':'Pilih untuk dipesan',()=>{
        try{
          const key=JSON.stringify([products.indexOf(product),variant?.selectedIndex,spice?.selectedIndex,opts.map(x=>x.node.selectedIndex),ticks.map(t=>t.checked)]);
          const existing=config.cart?carts.find(x=>x.key===key):null;
          const next=line(config.cart?+quantity.value+(existing?.quantity||0):+quantity.value);
          const same=config.cart?carts.filter(x=>x.product===product&&x!==existing):[];
          for(const [stock,items] of [[product.stock,same],[current()?.stock,same.filter(x=>x.variant===current())]]){
            if(filled(stock)&&sum(items,'quantity')+next.quantity>Number(stock))throw Error('Jumlah gabungan melebihi stok display.');
          }
          if(!config.cart)carts.length=0;
          const row={...next,key,product,variant:current()};
          if(existing)Object.assign(existing,row);else carts.push(row);
          redraw();subtotal.textContent=priced?'Ditambahkan · '+format(next.total):'Ditambahkan';
        }catch(e){subtotal.textContent=e.message}
      });
      const refresh=()=>{
        const stock=current()?.stock;
        status.textContent=[product.category,product.status,filled(stock??'')?'Stok varian '+stock:'',filled(product.stock)?'Stok '+product.stock:'',priced&&filled(product.salePrice)?'Promo '+format(product.salePrice):'',priced&&filled(product.bulkPrice)?'Grosir mulai '+minimum(product.bulkMin)+' unit':''].filter(Boolean).join(' · ');
        try{
          const q=line(quantity.value);
          const unit=priced&&raw.features?.perKg===true?perKg(q):null;
          subtotal.textContent=priced?format(q.unit)+' × '+q.quantity+' = '+format(q.total)+(unit===null?'':' · '+format(unit)+' / kg'):'';
          if(priced&&+product.unitSize>0&&product.unitName)subtotal.textContent+=' · '+format(q.unit/product.unitSize)+' / '+product.unitName;
          add.disabled=false;
        }
        catch(e){subtotal.textContent=e.message;add.disabled=true}
      };
      if(!enabled&&managed){
        quantity.parentNode.remove();
        ticks.forEach(t=>t.disabled=true);
      }
      card.append(status,subtotal);
      if(enabled)card.append(add);
      for(const x of [{label:'Lihat produk',url:product.link},{label:'Video',url:product.video},...list(product.links)]){
        const href=destination({target:x.url});if(href)card.append(anchor(x.label||'Buka',href));
      }
      if(product.featured)card.prepend(el('small','★ Unggulan'));
      if(priced&&filled(product.price)){
        const price=el('small','Harga normal '+format(product.price));price.className='regular';card.insertBefore(price,status);
      }
      card.oninput=refresh;refresh();return card;
    });
    if(raw.features?.search===false)filter.parentNode.remove();
    let currentBranch='';
    filter.oninput=()=>{
      const matches=new Set(search(products,filter.value));
      cards.forEach((c,i)=>c.hidden=!matches.has(products[i])||!!(currentBranch&&list(products[i].outlets).length&&!products[i].outlets.includes(currentBranch)));
    };
    changeBranch=name=>{
      if(!products.some(p=>list(p.branchPrices).length||list(p.outlets).length))return;
      if(currentBranch&&name!==currentBranch&&carts.length){
        if(!confirm('Ganti cabang dan kosongkan pilihan menu?'))return false;
        carts.length=0;redraw();
      }
      currentBranch=name;
      products.forEach((p,i)=>{
        const price=list(p.branchPrices).find(x=>x.branch===name)?.price;
        p.price=filled(price)?price:initialPrices[i];
        const tag=cards[i].querySelector('.regular');
        if(tag&&priced)tag.textContent='Harga normal '+format(p.price);
        cards[i].oninput();
      });
      filter.oninput();
      return true;
    };
  }
  if(!enabled){
    if(config.enabled)panel.append(el('small','Kontak untuk formulir belum tersedia.'));
    return;
  }
  const heading=el('strong',config.button||'Hubungi kami');
  panel.append(form);form.append(heading,cart);
  const branch=branches.length?labeled(form,'Cabang',choose(branches.map(b=>{
    const open=openNow(b);return b.name+(open===null?'':open?' · Buka':' · Tutup');
  }))):null;
  const booking=el('div');booking.hidden=true;form.append(booking);
  const reserve=reservation?['Tanggal','Jam','Jumlah orang'].map((label,i)=>[label,labeled(booking,label,el('input','',{type:['date','time','number'][i],min:i===2?'1':'',disabled:true,required:true}))]):[];
  const formFields=[...list(config.fields)];
  const modes=list(config.orderModes).map(x=>String(x).trim()).filter(Boolean);
  if(modes.length){
    const old=formFields.findIndex(orderOnly);
    const method={type:'select',label:'Metode pesanan',required:true,options:modes.join(',')};
    if(old<0)formFields.push(method);else formFields[old]=method;
  }
  const inputs=formFields.map(field=>{
    const input=field.type==='select'?choose([]):field.type==='textarea'?el('textarea'):el('input','',{type:['date','time','number'].includes(field.type)?field.type:'text'});
    if(field.type==='select'){
      input.add(new Option(field.placeholder||'Pilih…',''));
      for(const value of String(field.options||'').split(',').map(s=>s.trim()).filter(Boolean))input.add(new Option(value,value));
    }
    input.placeholder=field.placeholder||'';input.required=!!field.required;
    return [field.label,labeled(form,field.label+(field.required?' *':''),input)];
  });
  if(reservation)reservation.onchange=()=>{
    const active=reservation.checked;
    invalidate();
    heading.textContent=active?'Reservasi meja':config.button||'Hubungi kami';
    booking.hidden=!active;
    cart.hidden=active;
    for(const node of orderControls)node.hidden=active;
    for(const [,input] of reserve)input.disabled=!active;
    inputs.forEach(([,input],i)=>{
      if(!orderOnly(formFields[i]))return;
      input.disabled=active;
      input.parentNode.hidden=active;
    });
  };
  if(suggestions.length&&inputs[0]?.[1].type==='text'){
    const picker=choose([]);
    picker.add(new Option('Pilih dari website…',''));
    for(const item of suggestions){
      if(!item.title)continue;
      if(meta.choices==='pricing'){
        if(filled(item.price))picker.add(new Option(item.title+' · '+format(item.price)+' / bulan'));
        if(filled(item.annual))picker.add(new Option(item.title+' · '+format(item.annual)+' / tahun'));
        if(filled(item.price)||filled(item.annual))continue;
      }
      picker.add(new Option(item.title));
    }
    picker.onchange=()=>{inputs[0][1].value=picker.value;invalidate()};
    const label=el('label','Pilihan website');
    label.append(picker);inputs[0][1].parentNode.before(label);
  }
  const channel=labeled(form,'Tujuan pesan',choose([]));
  const targets=()=>{
    const admin=branchAdmin(branches[branch?.selectedIndex]);
    return destination(admin)?[admin,...choices]:choices;
  };
  const sync=()=>{channel.replaceChildren(...targets().map(c=>new Option(name(c)+' · '+c.type)));invalidate()};
  if(branch){
    let previous=branch.selectedIndex;
    changeBranch(branches[previous]?.name);
    branch.onchange=()=>{
      if(changeBranch(branches[branch.selectedIndex]?.name)===false)branch.selectedIndex=previous;
      previous=branch.selectedIndex;sync();
    };
  }
  sync();
  form.append(el('small','Data formulir hanya ada di halaman ini. Periksa pesan dan kirim sendiri melalui aplikasi tujuan. Ketersediaan perlu dikonfirmasi.'),el('button','Siapkan pesan',{type:'submit'}),warning,review);
  form.onsubmit=e=>{
    e.preventDefault();invalidate();
    if(meta.source&&!reservation?.checked&&sum(carts,'quantity')<minimum(config.minimum)){warning.textContent='Pilih minimal '+minimum(config.minimum)+' item.';return}
    const picked=targets()[channel.selectedIndex];
    if(!picked){warning.textContent='Kontak belum tersedia untuk cabang ini.';return}
    const values=[...inputs,...reserve].filter(([,n])=>!n.disabled&&n.value.trim()).map(([label,n])=>[label,n.value.trim()]);
    const branchName=branches[branch?.selectedIndex]?.name||'';
    const isBooking=!!reservation?.checked;
    if(!isBooking&&table?.value.trim())values.push(['Meja',table.value.trim()]);
    const text=message(config,isBooking?[]:carts,values,{shipping:area(),reservation:isBooking,priced,branch:branchName,url:location.origin+location.pathname});
    const output=el('textarea','',{readOnly:true,value:text,'ariaLabel':'Isi pesan'});
    const direct=['WhatsApp','Email'].includes(picked.type);
    const href=destination(picked,text,isBooking?'Permintaan reservasi':config.button||'Pertanyaan');
    const auto=direct&&href.length<1900;
    const copy=button('Salin pesan',async()=>{
      try{await navigator.clipboard.writeText(text);copy.textContent='Tersalin'}
      catch{output.select();warning.textContent='Salin teks yang dipilih secara manual.'}
    });
    review.append(output,copy);
    if(!auto)review.append(el('small','Salin pesan, buka tujuan, lalu tempel pesan.'));
    const link=anchor('Buka '+name(picked),auto?href:destination(picked));link.className='primary';
    review.append(link);
  };
}
