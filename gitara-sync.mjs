import {readdir,readFile,writeFile,lstat,mkdir,rename,unlink} from 'node:fs/promises';
import {resolve,dirname,posix} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {parseFragment} from 'parse5';
import {imageKey,conditionKeys} from './gitara-pages.js';

import {integrationVersion} from './gitara-forms.js';
const skip=new Set(['.git','node_modules','vendor','dist','build','coverage','target','storage','data','public/assets']);
const valid=k=>/^[a-zA-Z_][\w-]*$/.test(k)&&!['constructor','prototype','__proto__'].includes(k);
const label=k=>k.replace(/[-_]/g,' ').replace(/\b\w/g,v=>v.toUpperCase());
const safeRoute=r=>{
  if(typeof r!=='string'||!/^\/(?!\/)/.test(r)||/[?#\\\x00-\x1f]/.test(r)||r.split('/').some(k=>k==='..'||k==='.'))throw Error('Route tidak valid: '+r);
  return r.replace(/\/+$/,'')||'/';
};
export function inferRoute(file){
  let path=file.replace(/\.blade\.php$|\.(?:html?|vue|astro|svelte|[jt]sx?)$/i,'');
  if(/^(src\/)?app\//.test(path)&&/\/page$/.test(path))
    path=path.replace(/^(src\/)?app\//,'').split('/').filter(p=>!/^\(.*\)$/.test(p)).slice(0,-1).join('/');
  else path=path.replace(/^(?:src\/)?(?:routes|pages)\/|^resources\/views\/|^public\//i,'').replace(/(^|\/)(index|\+page)$/i,'');
  return safeRoute('/'+path);
}
function infer(value,key){
  if(typeof value==='boolean')return 'boolean';
  if(typeof value==='number')return 'number';
  if(Array.isArray(value)){
    if(value.length&&value.every(x=>x&&typeof x==='object'&&!Array.isArray(x)))return 'repeater';
    if(!value.every(x=>typeof x==='string'))throw Error('Array campuran: '+key);
    return value.length&&value.every(x=>/\.(png|webp|jpe?g|gif|avif)$/i.test(x))?'gallery':'tags';
  }
  if(typeof value!=='string')throw Error('Gunakan daftar objek untuk '+key);
  if(/\.(png|webp|jpe?g|gif|avif|svg)$/i.test(value))return 'image';
  if(/\.pdf$/i.test(value))return 'file';
  if(/^https?:\/\//.test(value))return 'url';
  if(/^\d{4}-\d\d-\d\d$/.test(value))return 'date';
  if(/^\d\d:\d\d$/.test(value))return 'time';
  return value.length>180||value.includes('\n')?'richtext':'text';
}
function describe(key,value,options={}){
  if(!valid(key))throw Error('Nama field tidak valid: '+key);
  const type=options.type||infer(value,key);
  if(!'text richtext markdown textarea image file gallery tags number currency select boolean time date repeater url email color rating multiselect relation range audio video slug computed multiRelation phone code percentage embed icon dateRange timeRange schedule location social link keyValue table unit dimension duration gradient nestedRepeater'.split(' ').includes(type))throw Error('Tipe tidak didukung: '+type);
  const field={label:label(key),...options,key,type};
  if(field.when&&conditionKeys(field.when).some(k=>!valid(k)))throw Error('Kondisi tidak valid: '+field.when);
  if(type==='repeater'){
    if(!Array.isArray(value))throw Error('Nilai repeater harus array: '+key);
    const keys=new Set(value.flatMap(row=>Object.keys(row)));
    field.fields=[...keys].map(k=>describe(k,value.find(row=>Object.hasOwn(row,k))[k]));
    if(!field.fields.length)throw Error('Isi minimal satu baris contoh untuk '+key);
  }
  return field;
}
const textOf=n=>n.nodeName==='#text'?n.value:(n.childNodes||[]).map(textOf).join('');
export function discover(source,file,config={},images=false){
  let route=config.route, title=config.label;
  const fields=[],data={},overrides=config.fields||{};
  const add=(key,value,options={})=>{
    if(Object.hasOwn(data,key)){
      if(JSON.stringify(data[key])===JSON.stringify(value))return;
      throw Error(file+': field ganda '+key);
    }
    const field=describe(key,value,{...options,...overrides[key],discovered:true});
    fields.push(field);data[key]=value;
  };
  function visit(n,marked=false){
    const tag=n.tagName,a=Object.fromEntries((n.attrs||[]).map(x=>[x.name,x.value]));
    if(tag==='template'&&n.content&&!n.parentNode?.attrs?.some(x=>x.name==='data-gitara-each')){
      if(/\.vue$/i.test(file))visit(n.content,marked);
      return;
    }
    if(['script','style','template','noscript'].includes(tag)||Object.hasOwn(a,'data-gitara-ignore'))return;
    marked=marked||Object.hasOwn(a,'data-gitara-page');
    if(a['data-gitara-page']&&!config.route){
      if(route&&route!==a['data-gitara-page'])throw Error(file+': satu route per file');
      route=a['data-gitara-page'];
    }
    title??=a['data-gitara-title'];
    const src=a.src||'';
    const auto=(images||marked)&&tag==='img'&&src&&!/[{}$]/.test(src)&&!src.startsWith('data:');
    const key=a['data-gitara']||(auto?imageKey(src):'');
    if(key&&!key.includes('.')){
      if(n.childNodes?.some(function contains(c){
        return ((marked||images)&&c.tagName==='img')||c.attrs?.some(x=>x.name==='data-gitara'||x.name==='data-gitara-each')||c.childNodes?.some(contains)
      }))
        throw Error('Jangan menandai pembungkus dan isinya sekaligus: '+file+' '+key);
      const opts={};
      if(a['data-gitara-label'])opts.label=a['data-gitara-label'];
      else if(auto&&!a['data-gitara'])opts.label=a.alt||posix.basename(src);
      if(a['data-gitara-formula'])opts.formula=a['data-gitara-formula'];
      if(a['data-gitara-if'])opts.when=a['data-gitara-if'];
      let value=a['data-gitara-value']??(tag==='img'?src:tag==='a'?a.href||'':textOf(n).trim());
      const explicit=overrides[key]?.type||a['data-gitara-type'];
      if(explicit)opts.type=explicit;
      else if(Object.hasOwn(a,'data-gitara-value')&&/^(true|false)$/.test(value))opts.type='boolean';
      else if(Object.hasOwn(a,'data-gitara-value')&&/^-?(0|[1-9]\d*)(\.\d+)?$/.test(value))opts.type='number';
      else if(tag==='img')opts.type='image';
      else if(tag==='a')opts.type=/\.pdf$/i.test(value)?'file':'url';
      else if(['div','p','section'].includes(tag))opts.type='richtext';
      if(opts.type==='richtext'&&!a['data-gitara-value']&&n.sourceCodeLocation?.endTag)
        value=source.slice(n.sourceCodeLocation.startTag.endOffset,n.sourceCodeLocation.endTag.startOffset).trim();
      if(Object.hasOwn(config.defaults||{},key))value=config.defaults[key];
      else if(/[{}]|<\?/.test(value))throw Error(file+': isi defaults untuk ekspresi '+key);
      else if(['boolean','number','currency','gallery','tags','repeater','multiselect','multiRelation','dateRange','timeRange','gradient','dimension','unit','social','location','link','schedule','keyValue','table','duration','nestedRepeater'].includes(opts.type))value=JSON.parse(value);
      if((tag==='img'||tag==='a')&&typeof value==='string'&&value&&!/^(?:[a-z]+:|\/)/i.test(value)&&/\.html?$/i.test(file))
        value=posix.normalize(posix.join(posix.dirname(file.replace(/^public\//,'')),value));
      add(key,value,opts);
    }
    for(const c of n.childNodes||[])visit(c,marked);
  }
  visit(parseFragment(source,{sourceCodeLocationInfo:true}));
  for(const [key,value] of Object.entries(config.defaults||{}))if(!Object.hasOwn(data,key))add(key,value);
  if(!fields.length)return null;
  for(const f of fields)if(f.when&&conditionKeys(f.when).some(k=>!Object.hasOwn(data,k)))throw Error('Field kondisi tidak ada: '+f.when);
  route=safeRoute(route||inferRoute(file));
  if(/[\[\]:*]/.test(route))throw Error(file+': petakan URL dinamis di gitara.routes.json');
  const id='page_'+createHash('sha256').update(route).digest('hex').slice(0,16);
  return {col:{id,label:title||label(route.split('/').pop()||'Beranda'),route,type:'single',file:'data/'+id+'.json',fields,source:file,generatedBy:'gitara-sync'},data};
}
const stat=path=>lstat(path).catch(e=>{if(e.code!=='ENOENT')throw e});
async function atomic(path,content){
  const tmp=path+'.'+randomUUID()+'.tmp';
  await writeFile(tmp,content,{flag:'wx'});
  try{await rename(tmp,path)}finally{await unlink(tmp).catch(()=>{})}
}
export async function sync(root,{images=false,'dry-run':dry=false}={}){
  root=resolve(root);
  const absolute=file=>resolve(root,file);
  const dataDir=await stat(absolute('data'));
  if(dataDir&&!dataDir.isDirectory())throw Error('Folder data tidak valid.');
  const pending=new Map();
  async function read(file){
    const info=await stat(absolute(file));
    if(!info)return;
    if(!info.isFile())throw Error('File tidak valid: '+file);
    return readFile(absolute(file),'utf8');
  }
  const config=JSON.parse(await read('gitara.routes.json')??'[]');
  if(!Array.isArray(config))throw Error('gitara.routes.json harus berupa array.');
  const original=await read('data/schema.json');
  const schema=JSON.parse(original??'{"version":"1.0","collections":[]}');
  if(!Array.isArray(schema.collections))throw Error('Skema tidak valid');
  const pages=new Map(),seen=new Set();
  async function walk(folder=''){
    for(const entry of (await readdir(absolute(folder),{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){
      const file=posix.join(folder,entry.name);
      if(entry.name.startsWith('.')||skip.has(entry.name)||skip.has(file)||entry.isSymbolicLink())continue;
      if(entry.isDirectory()){await walk(file);continue}
      const specs=config.filter(x=>x.file===file);
      if(!entry.isFile()||(!specs.length&&!/\.(html?|vue|svelte|astro|jsx|tsx|blade\.php|[jt]s)$/i.test(file)))continue;
      if(!specs.length&&/^(gitara-.*\.js|.*\.min\.js)$/.test(entry.name))continue;
      seen.add(file);
      const source=await read(file);
      const detect=images&&/\.html?$/i.test(file);
      if(!specs.length&&!detect&&!source.includes('data-gitara'))continue;
      for(const spec of specs.length?specs:[{}]){
        const page=discover(source,file,spec,detect||spec.images===true);
        if(!page)continue;
        const route=page.col.route;
        if(pages.has(route))throw Error('Route ganda: '+route);
        pages.set(route,page);
      }
    }
  }
  await walk();
  for(const item of config)if(!seen.has(item.file))throw Error('Sumber tidak ditemukan: '+item.file);
  if(!pages.size&&!schema.collections.some(c=>c.generatedBy==='gitara-sync'))throw Error('Tidak ada konten. Tandai data-gitara atau gunakan --images.');
  const json=v=>JSON.stringify(v,null,2)+'\n';
  const before=JSON.stringify(schema);
  if(original==null)schema.gitaraIntegration={version:integrationVersion};
  for(const {col,data} of [...pages.values()].sort((a,b)=>a.col.route.localeCompare(b.col.route))){
    const conflicts=schema.collections.filter(c=>c.id===col.id||c.key===col.id||c.route===col.route||c.file===col.file);
    if(conflicts.length>1)throw Error('Konflik koleksi '+col.route);
    const old=conflicts[0];
    const content=await read(col.file);
    if(old&&(old.generatedBy!=='gitara-sync'||old.id!==col.id||old.file!==col.file||old.route!==col.route))throw Error('Konflik koleksi '+col.route);
    if(!old&&content!==undefined)throw Error('File sudah ada: '+col.file);
    if(old&&content===undefined)throw Error('Pulihkan file yang hilang: '+col.file);
    const saved=JSON.parse(content??'{}');
    if(!saved||Array.isArray(saved)||typeof saved!=='object')throw Error('Data tidak cocok: '+col.file);
    if(old){
      old.source=col.source;delete old.inactive;
      for(const f of col.fields){
        const existing=old.fields.find(x=>x.key===f.key);
        if(!existing)old.fields.push(f);
        else{
          delete existing.inactive;
          if(existing.type!==f.type)throw Error('Perubahan tipe perlu migrasi: '+col.route+' '+f.key);
          if(f.formula)existing.formula=f.formula;
          if(f.when)existing.when=f.when;else delete existing.when;
          if(f.type==='repeater')mergeNested(existing,f);
        }
      }
      for(const f of old.fields)if(f.discovered&&!Object.hasOwn(data,f.key)){
        f.inactive=true;
        console.warn('Kolom disembunyikan, data tetap ada:',col.route,f.key);
      }
    }else schema.collections.push(col);
    const merged={...saved};
    for(const [key,value] of Object.entries(data))if(!Object.hasOwn(saved,key))merged[key]=value;
    if(!content||JSON.stringify(merged)!==JSON.stringify(saved))pending.set(col.file,json(merged));
    console.log(col.route,'→',col.file,col.fields.map(f=>f.key+':'+f.type).join(', '));
  }
  for(const c of schema.collections)if(c.generatedBy==='gitara-sync'&&!pages.has(c.route)){
    c.inactive=true;
    console.warn('Route disembunyikan, data tetap ada:',c.route);
  }
  for(const file of ['gitara-pages.js','gitara-display.js','DISPLAY-LICENSES.txt']){
    if(await read(file)===undefined)pending.set(file,await readFile(new URL(file,import.meta.url),'utf8'));
  }
  if(JSON.stringify(schema)!==before)pending.set('data/schema.json',json(schema));
  console.log(dry?'Simulasi':'Perubahan',pending.size,'file');
  if(!dry&&pending.size){
    await mkdir(absolute('data'),{recursive:true});
    for(const [file,content] of pending)await atomic(absolute(file),content);
  }
  return pending.size;
}
function mergeNested(old,next){
  for(const f of next.fields){
    const found=old.fields.find(x=>x.key===f.key);
    if(!found)old.fields.push(f);
    else if(found.type!==f.type)throw Error('Tipe nested berubah: '+f.key);
    else if(f.type==='repeater')mergeNested(found,f);
  }
}
