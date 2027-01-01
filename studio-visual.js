import {defaultLayout,validateLayout,moveLayout} from './preview.js?v=layout1'
const LAYOUT=Symbol('layout')
const layoutFile='data/layout.json'
function layoutPanel(config,current,update,notify){
  const panel=el('aside','','background:#191b20;color:#f6f6f7;overflow:auto;overscroll-behavior:contain;padding:12px;min-height:0;flex:0 0 min(310px,31vw);box-sizing:border-box')
  panel.className='gitara-order'
  panel.ariaLabel='Susunan halaman'
  panel.append(el('style',`
    .gitara-order button{color:inherit;background:transparent;border:1px solid #494c55;border-radius:7px;min-width:34px;min-height:36px;cursor:pointer}
    .gitara-order button:disabled{opacity:.25;cursor:default}
    .gitara-order [data-drop]{outline:2px solid #fcd34d}
    .gitara-order [data-drop=no]{outline-color:#fb7185}
    .gitara-order button:focus-visible{outline:2px solid #fcd34d}
    @media(max-width:760px){.gitara-stage{flex-direction:column}.gitara-stage .gitara-order{flex-basis:35%;width:100%}.gitara-order button{min-height:40px;min-width:40px}}
  `),el('strong','Urutan halaman'),el('p','Seret pegangan atau gunakan panah. Posisi terkunci tetap di tempatnya.','font-size:12px;line-height:1.5;color:#bec4d0;margin:5px 0 12px'))
  const defs=new Map(config.sections.map(s=>[s.id,s]))
  const items=new Map(config.sections.flatMap(s=>(s.items??[]).map(x=>[x.id,x])))
  let drag,highlight
  const result=(from,to)=>{
    try{return moveLayout(config,current,from,to)}catch{return null}
  }
  function clear(){
    if(highlight)delete highlight.dataset.drop
    highlight=null
  }
  function drop(to){
    const next=drag&&to&&result(drag,to)
    clear();drag=null
    if(!next){notify('Posisi terkunci atau grup tidak kompatibel.');return}
    if(JSON.stringify(next)!==JSON.stringify(current))update(next,panel.scrollTop)
  }
  function target(node,pos){
    node.destination=pos
    node.dataset.destination=''
    node.ondragover=e=>{
      if(!drag)return
      e.preventDefault();clear();highlight=node
      node.dataset.drop=result(drag,pos)?'yes':'no'
    }
    node.ondrop=e=>{e.preventDefault();drop(pos)}
  }
  function row(zone,index,id){
    const section=zone===null
    const def=(section?defs:items).get(id)
    const fixed=def.locked||(section?def.movable!==true:defs.get(zone).sortable!==true)
    const pos={zone,index}
    const line=el('div','','display:flex;align-items:center;gap:5px;margin:5px 0;padding:6px;border-radius:9px;background:'+(section?'#2c3039':'#21242c;margin-left:14px'))
    const name=String(def.label||id)
    target(line,pos)
    const handle=el('button',fixed?'🔒':'⠿','font-size:18px;touch-action:none;cursor:'+(fixed?'default':'grab'))
    handle.type='button';handle.disabled=!!fixed;handle.draggable=!fixed
    handle.ariaLabel=(fixed?'Terkunci ':'Seret ')+name
    handle.ondragstart=e=>{drag=pos;e.dataTransfer.setData('text/plain',id);e.dataTransfer.effectAllowed='move'}
    handle.ondragend=()=>{clear();drag=null}
    handle.onpointerdown=e=>{
      if(e.pointerType==='mouse'||fixed)return
      handle.setPointerCapture(e.pointerId)
      drag=pos
    }
    handle.onpointermove=e=>{
      if(!handle.hasPointerCapture(e.pointerId)||drag!==pos)return
      const bounds=panel.getBoundingClientRect()
      if(e.clientY<bounds.top+30)panel.scrollTop-=12
      if(e.clientY>bounds.bottom-30)panel.scrollTop+=12
      clear()
      const node=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-destination]')
      if(node&&panel.contains(node)){
        highlight=node;node.dataset.drop=result(pos,node.destination)?'yes':'no'
      }
    }
    handle.onpointerup=()=>{if(drag===pos&&highlight)drop(highlight.destination);else if(drag===pos)drag=null}
    handle.onpointercancel=e=>{if(e.pointerType!=='mouse'){clear();drag=null}}
    line.append(handle,el('span',name,'flex:1;overflow-wrap:anywhere;font-size:13px'))
    if(!fixed){
      for(const delta of [-1,1]){
        const to={zone,index:index+delta}
        const btn=button(delta<0?'↑':'↓',()=>{drag=pos;drop(to)})
        btn.ariaLabel=(delta<0?'Naikkan ':'Turunkan ')+name
        btn.disabled=to.index>=(section?current.sections:current.items[zone]).length||!result(pos,to)
        line.append(btn)
      }
    }
    panel.append(line)
    if(!section&&!fixed){
      const choices=current.sections.filter(s=>s!==zone&&result(pos,{zone:s,index:current.items[s].length}))
      if(choices.length){
        const select=el('select','','margin:0 0 5px 20px;background:#20222a;color:white;max-width:85%;padding:6px;border:1px solid #50535c;border-radius:6px')
        select.ariaLabel='Pindahkan '+name
        select.add(new Option('Pindah ke…',''))
        for(const s of choices)select.add(new Option(defs.get(s).label||s,s))
        select.onchange=()=>{if(select.value){drag=pos;drop({zone:select.value,index:current.items[select.value].length})}}
        panel.append(select)
      }
    }
  }
  current.sections.forEach((s,i)=>{
    row(null,i,s)
    current.items[s].forEach((id,j)=>row(s,j,id))
    if(defs.get(s).sortable){
      const end=el('div','＋ Letakkan di akhir','padding:8px;margin:6px 0 12px 14px;border:1px dashed #646977;border-radius:6px;color:#ccd2df;font-size:12px')
      target(end,{zone:s,index:current.items[s].length});panel.append(end)
    }
  })
  const reset=button('Pulihkan susunan awal',()=>update(defaultLayout(config),0))
  reset.disabled=JSON.stringify(current)===JSON.stringify(defaultLayout(config))
  panel.append(reset)
  return panel
}

// Only expose existing string leaves explicitly selected by the site schema.
export function visualLeaves(patterns,row){
  const leaves=new Map()
  function walk(obj,parts,path,type){
    if(!obj||typeof obj!=='object')return
    const [part,...rest]=parts
    const keys=part==='*'&&Array.isArray(obj)?Object.keys(obj):[part]
    for(const key of keys){
      if(!Object.hasOwn(obj,key))continue
      const name=path?path+'.'+key:key
      if(rest.length)walk(obj[key],rest,name,type)
      else if(typeof obj[key]==='string')leaves.set(name,{obj,key,type})
    }
  }
  for(const [pattern,type] of Object.entries(patterns||{})){
    const parts=pattern.split('.')
    if(parts.length<2||parts.length>10||!['text','textarea','url','image','richtext'].includes(type))continue
    if(parts.some(k=>['__proto__','constructor','prototype'].includes(k)||!/^([a-zA-Z_]\w*|\*)$/.test(k)))continue
    walk(row,parts,'',type)
  }
  return leaves
}

const el=(tag,text='',css='')=>Object.assign(document.createElement(tag),{textContent:text,style:css})
const button=(label,onclick)=>Object.assign(el('button',label),{type:'button',className:'btn btn-secondary btn-sm',onclick})
let current,lastPage
const allowed=new Set()
export function releaseVisual(){
  current?.()
  current=null
}
export function websiteURL(ws,route=''){
  const pages=ws.repo.toLowerCase()===ws.owner.toLowerCase()+'.github.io'
  const url=new URL(ws.liveUrl||('https://'+ws.owner+'.github.io/'+(pages?'':ws.repo+'/')))
  const target=new URL(route||url.href,url)
  if(target.protocol!=='https:'||target.origin!==url.origin||target.username||target.password)return null
  return target
}
export function bridgeInfo(packet){
  if(packet.bridgeVersion===undefined)return 'Visual kompatibel'
  if(packet.bridgeVersion!==2)return null
  const supported={inline:'teks',image:'gambar',list:'daftar',reorder:'seret-lepas'}
  const caps=Array.isArray(packet.capabilities)?packet.capabilities:[]
  return ['Visual v2',...Object.keys(supported).filter(k=>caps.includes(k)).map(k=>supported[k])].join(' · ')
}
export function visualEditor(state,api){
  if(state.rawSchema?.studio?.visual===false)return
  const col=state.collection,ws=state.activeWorkspace,list=col.type==='list'
  let url
  try{url=websiteURL(ws,col.route)}catch{return}
  if(!url||url.origin===location.origin)return
  const home=url.href
  const routeKey=JSON.stringify([ws.owner,ws.repo,ws.branch,home])
  if(lastPage?.key===routeKey)url=new URL(lastPage.href)
  const scope='gitara:page:'+JSON.stringify([ws.owner,ws.repo,ws.branch,url.origin])
  const bar=el('div');bar.className='editor-modes'
  const root=document.getElementById('view-root')
  root.prepend(bar)
  const visual=button('Visual Editor',()=>open('edit'))
  const preview=button('Preview',()=>open('preview'))
  const formLabel=el('strong','Form Editor')
  formLabel.title='Mode aktif'
  for(const [target,id] of [[visual,'grid'],[preview,'eye'],[formLabel,'edit']]){
    target.insertAdjacentHTML('afterbegin','<svg width="17" height="17" aria-hidden="true"><use href="#i-'+id+'"/></svg>')
  }
  bar.append(formLabel,visual,preview)
  const info=el('small','Integrasi '+(state.rawSchema?.gitaraIntegration?.version??'lama'))
  bar.append(info)
  const label=info.textContent
  let dialog,frame,status,mode,sent=false,timer,save,listener,ready=false
  const past=[],future=[]
  const config=state.rawSchema?.layout
  let registered=false,layoutIssue='',panelScroll=0
  if(config?.enabled===true){
    try{
      defaultLayout(config)
      if(!websiteURL(ws,config.route||''))throw Error('Rute layout tidak valid.')
      if(state.schema.collections.some(c=>c.file===layoutFile))throw Error('data/layout.json sudah digunakan koleksi lain.')
      registered=true
    }catch(error){layoutIssue=error.message}
  }
  function onLayoutRoute(){
    if(!registered)return false
    try{
      const dest=websiteURL(ws,config.route||'')
      return dest?.pathname===url.pathname&&dest.search===url.search
    }catch{return false}
  }
  let page,loading,scroll=0,focusItem,width='100%'
  async function load(){
    const map=state.pageDraft||new Map()
    const rows=list?state.listData:[state.dirty?api.read():state.singleData]
    map.set(col.key,{col,rows:structuredClone(rows),changed:!!(map.get(col.key)?.changed||state.dirty&&(!map.has(col.key)||JSON.stringify(map.get(col.key).rows)!==JSON.stringify(rows)))})
    const cms=state.cms
    if(registered&&!map.has(LAYOUT)){
      try{
        const saved=await cms.getJSON(layoutFile)
        if(saved===null&&cms.shaCache?.has(layoutFile))throw Error('Isi layout kosong.')
        const order=saved===null?defaultLayout(config):validateLayout(config,saved)
        map.set(LAYOUT,{col:{key:LAYOUT,label:'Layout',file:layoutFile,fields:[],type:'single'},rows:[order],changed:false})
      }catch(err){layoutIssue='Layout dinonaktifkan. '+err.message}
    }
    await Promise.all(state.schema.collections.map(async c=>{
      if(map.has(c.key))return
      const raw=c.markdown?await cms.getText(c.file):await cms.getJSON(c.file)
      if(raw==null)return
      if(c.markdown)c.original=api.split(raw)
      const records=c.markdown?[{body:c.original.body}]:c.type==='list'?raw:[raw]
      if(!Array.isArray(records)||records.some(r=>!r||typeof r!=='object'||Array.isArray(r)))return
      map.set(c.key,{col:c,rows:records,changed:false})
    }))
    if(state.cms===cms&&state.collection===col)state.pageDraft=map
    return map
  }
  function packet({col:c,rows}){
    const fields=Object.fromEntries(c.fields.filter(f=>['text','richtext','markdown','textarea','image','tags','file','url','number','boolean'].includes(f.type)).map(f=>[f.key,f.type]))
    return {key:c.key,list:c.type==='list',fields,rows:rows.map(row=>{
      const data={}
      for(const key of new Set([...Object.keys(fields),'slug','id'])){
        const value=row[key]
        if(['string','number','boolean'].includes(typeof value)||fields[key]==='tags'&&Array.isArray(value)&&value.every(x=>typeof x==='string')){
          data[key]=(fields[key]==='image'&&state.pendingUploads?.[value]?.file)||value
        }
      }
      for(const [path,{obj,key,type}] of visualLeaves(c.visualPaths,row)){
        fields[path]=type==='url'?'text':type
        data[path]=(type==='image'&&state.pendingUploads?.[obj[key]]?.file)||obj[key]
      }
      return data
    })}
  }
  function sync(){
    if(!page)return
    const entry=page.get(col.key)
    if(list)state.listData=entry.rows
    else state.singleData=entry.rows[0]
    state.dirty=[...page.values()].some(x=>x.changed)
    api.update()
    if(save)save.disabled=!state.dirty
  }
  function snapshot(entry){
    return {key:entry.col.key,changed:entry.changed,rows:structuredClone(entry.rows)}
  }
  function move(from,to){
    if(!page||!from.length)return
    const record=from.pop(),entry=page.get(record.key)
    if(record.key===LAYOUT&&!onLayoutRoute()){url=websiteURL(ws,config.route||'');mode='layout';scroll=0}
    to.push(snapshot(entry))
    Object.assign(entry,{rows:record.rows,changed:record.changed})
    sync();open(mode)
  }
  function modify(data){
    const entry=page.get(data.collection??col.key)
    if(!entry)return
    const {action,index,key,value}=data,{col:c,rows}=entry
    if(['__proto__','prototype','constructor'].includes(key))return
    const field=c.fields.find(f=>f.key===key)
    const row=Number.isInteger(index)&&index>=0&&index<rows.length?rows[index]:null
    const list=c.type==='list'
    if(!row&&!(list&&action==='add'))return
    const before=snapshot(entry)
    const leaf=row&&!field&&typeof key==='string'&&key.includes('.')?visualLeaves(c.visualPaths,row).get(key):null
    if(action==='change'&&leaf){
      if(leaf.type==='image'||typeof value!=='string')return
      if(leaf.type==='url'){
        let url
        try{url=new URL(value)}catch{}
        if(!url||!['https:','http:'].includes(url.protocol)||url.username||url.password)
          throw Error('URL tidak valid. Draf masih memakai URL sebelumnya.')
      }
      leaf.obj[leaf.key]=value
    }else if(action==='change'&&field?.type==='number'&&typeof value==='number'&&Number.isFinite(value)){row[key]=value}
    else if(action==='change'&&field?.type==='tags'&&Array.isArray(value)&&value.every(x=>typeof x==='string')){row[key]=value}
    else if(action==='change'&&typeof value==='string'&&['text','textarea','markdown','richtext'].includes(field?.type)){
      row[key]=value
    }else if(action==='image'&&(field?.type==='image'||leaf?.type==='image')){
      const [root,,child]=key.split('.')
      const parent=c.fields.find(f=>f.key===root)
      const upload=field||(parent?.type==='repeater'?parent.fields.find(f=>f.key===child):parent)
      // For custom blocks, use the collection's configured gallery upload location.
      const config=upload??c.fields.find(f=>f.type==='gallery')
      if(!config||!['gallery','image'].includes(config.type))return
      const file=data.file
      if(!(file instanceof File)||!/^image\/(png|jpeg|webp|gif|avif)$/.test(file.type)||file.size>5242880||!api.accept(file,config.accept||''))throw Error('Pilih gambar sesuai skema, maksimal 5 MB.')
      const path=(config.folder||'assets/uploads')+'/'+crypto.randomUUID()+'.'+file.type.split('/')[1]
      state.pendingUploads[path]={file,url:URL.createObjectURL(file)}
      if(leaf)leaf.obj[leaf.key]=path
      else row[key]=path
    }else if(list&&['duplicate','add'].includes(action)){
      const item=action==='add'?{}:structuredClone(row)
      const has=k=>c.fields.some(f=>f.key===k)
      const title=['name','title','role','title_en','role_en'].find(has)
      if(title)item[title]=action==='add'?'Item baru':String(item[title]||'Item')+' (salinan)'
      if(has('slug')||item.slug)item.slug='item-'+crypto.randomUUID().slice(0,8)
      if(action==='add'){
        if(data.featured===true&&c.fields.some(f=>f.key==='featured'&&f.type==='boolean'))item.featured=true
        if(has('badge_en')){item.badge_en='Category';item.badge_id='Kategori'}
        if(has('blurb_en')){item.blurb_en='Describe your project';item.blurb_id='Deskripsi proyek'}
        if(has('category'))item.category='Kategori'
      }
      if(item.id)item.id=crypto.randomUUID()
      const at=action==='add'?rows.length:index+1
      rows.splice(at,0,item)
      focusItem={key:c.key,index:at}
    }else if(list&&action==='delete'){
      if(!confirm('Hapus item ini dari draf?'))return
      rows.splice(index,1)
    }else if(list&&['up','down','reorder'].includes(action)){
      const at=action==='reorder'?data.to:index+(action==='up'?-1:1)
      if(!Number.isInteger(at)||at===index||at<0||at>=rows.length)return
      rows.splice(at,0,rows.splice(index,1)[0])
    }else return
    past.push(before);if(past.length>60)past.shift()
    future.length=0;entry.changed=true;sync()
    if(action!=='change')open(mode)
  }
  const active=()=>dialog?.open&&state.collection===col&&!state.savingSingle&&!state.itemDialogSession
  const pref=value=>{try{localStorage.setItem(scope,value)}catch{}}
  function destroy(){
    clearTimeout(timer)
    if(listener)removeEventListener('message',listener)
    dialog?.close();dialog?.remove();dialog=null
  }
  current=destroy
  function form(){
    pref('form');destroy()
    sync();api.render()
  }
  function open(next){
    if(state.savingSingle)return
    if(!allowed.has(scope)){
      if(!confirm('Muat '+url.origin+' dan kirim draf seluruh koleksi untuk diedit dalam satu halaman? Lanjutkan hanya untuk website yang kamu percayai. Token tetap di Studio.'))return
      allowed.add(scope)
    }
    info.textContent=label;destroy();mode=next;sent=false;ready=false
    pref(mode)
    dialog=el('dialog','','position:fixed;inset:0;margin:0;padding:0;width:100vw;height:100dvh;max-width:none;max-height:none;border:0;background:#101114;color:#eee')
    dialog.id='visual-studio'
    dialog.setAttribute('aria-label','Gitara · '+col.label)
    dialog.oncancel=e=>{e.preventDefault();form()}
    const layout=el('div','','height:100%;display:flex;flex-direction:column')
    const top=el('div','','display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:9px;background:#1c1e21')
    const edit=button('Visual',()=>open('edit')),preview=button('Preview',()=>open('preview'))
    ;(mode==='edit'?edit:preview).className='btn btn-primary btn-sm'
    top.append(button('← Form',form),edit,preview)
    const arrange=button('Layout',()=>open('layout'))
    if(mode==='layout')arrange.className='btn btn-primary btn-sm'
    if(registered&&!onLayoutRoute()){
      const jump=button('Buka halaman layout',()=>navigate(websiteURL(ws,config.route||'').href))
      if(websiteURL(ws,config.route||''))top.insertBefore(jump,preview)
    }
    if(onLayoutRoute()){
      arrange.disabled=true
      top.insertBefore(arrange,preview)
      preview.textContent='Preview animasi'
    }
    const address=el('input','','flex:1 1 160px;min-width:100px;max-width:100%;color:white;background:#25272a;padding:8px;border:1px solid #555;border-radius:8px')
    address.ariaLabel='Alamat halaman'
    address.value=url.pathname+url.search+url.hash
    function navigate(value){
      let next
      try{next=websiteURL(ws,value)}catch{}
      if(!next||next.origin!==url.origin){note('Gunakan alamat dari '+url.origin);return}
      next.searchParams.delete('gitara-mode')
      if(mode==='layout')mode='edit'
      scroll=0;url=next
      lastPage={key:routeKey,href:url.href}
      open(mode)
    }
    address.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();navigate(address.value.trim())}}
    top.append(address,button('Buka',()=>navigate(address.value.trim())))
    if(url.href!==home)top.append(button('← Awal',()=>navigate(home)))
    const size=el('select','','font:inherit;color:white;background:#25272a;padding:7px;border:1px solid #444;border-radius:8px')
    size.ariaLabel='Lebar website'
    for(const [label,value] of [['Otomatis','100%'],['HP','390px'],['Tablet','768px'],['Desktop','1440px']])size.add(new Option(label,value))
    size.value=width;size.onchange=()=>{frame.style.width=width=size.value}
    top.append(size)
    if(mode!=='preview'){
      top.append(button('↶',()=>move(past,future)),button('↷',()=>move(future,past)))
    }
    save=button('Simpan',async()=>{
      if(!active()||!page||!state.dirty)return
      save.disabled=true
      try{
        await api.publish()
        past.length=future.length=0
        for(const entry of page.values())entry.changed=false
        state.pageDraft=page
        note('Tersimpan')
      }catch(err){note(err.message);save.disabled=false}
    })
    save.className='btn btn-primary btn-sm';save.disabled=!state.dirty||mode==='layout';top.append(save)
    status=el('div','','font-size:13px;padding:6px 12px;color:#e2e4e5;overflow-wrap:anywhere')
    const view=el('div','','flex:1;min-height:0;overflow:auto;display:flex')
    frame=el('iframe','','width:100%;max-width:none;height:100%;margin:auto;flex:none;border:0;background:white')
    frame.style.width=width
    frame.title='Website · '+col.label
    frame.sandbox='allow-scripts allow-same-origin'
    frame.referrerPolicy='no-referrer'
    const stage=el('div','','display:flex;min-height:0;flex:1')
    stage.className='gitara-stage'
    stage.append(view)
    let verified=false
    function showOrder(entry){
      const panel=layoutPanel(config,entry.rows[0],(next,y)=>{
        if(!verified||!ready||state.savingSingle)return
        validateLayout(config,next)
        past.push(snapshot(entry));if(past.length>60)past.shift()
        future.length=0;entry.rows=[next];entry.changed=true;panelScroll=y
        sync();open('layout')
      },note)
      stage.prepend(panel);panel.scrollTop=panelScroll
    }
    const note=text=>{status.textContent='Halaman'+' · '+text}
    const send=data=>frame.contentWindow?.postMessage({gitara:2,...data},url.origin)
    const message=async e=>{
      if(!active()||e.source!==frame.contentWindow||e.origin!==url.origin||e.data?.gitara!==2)return
      const {action,key,index,value,count}=e.data
      if(sent&&action==='navigate'&&typeof e.data.href==='string'){navigate(e.data.href);return}
      if(action==='ready'&&!sent){
        const bridge=bridgeInfo(e.data)
        if(!bridge){
          clearTimeout(timer);note('Versi Visual Editor belum didukung. Kembali ke Form.');return
        }
        info.textContent=label+' · '+bridge
        sent=true
        const dest=frame
        try{
          page=await (loading??=load())
          if(dest!==frame||!active())return
          const models=[...page.values()].filter(entry=>entry.col.key!==LAYOUT).map(packet)
          const entry=page.get(LAYOUT)
          const support=onLayoutRoute()&&entry&&Array.isArray(e.data.capabilities)&&e.data.capabilities.includes('layout')
          const order=support?entry.rows[0]:null
          if(onLayoutRoute()&&!support)arrange.title=layoutIssue||'Website belum memasang integrasi Layout.'
          if(mode==='layout'&&!support){clearTimeout(timer);note(arrange.title||'Layout tidak tersedia di rute ini.');return}
          send({action:'start',...models.find(m=>m.key===col.key),models,mode,scroll,focusItem,layout:order?{config,order}:null})
          focusItem=null
        }catch(err){loading=null;sent=false;note('Gagal memuat halaman · '+err.message)}
        return
      }
      if(action==='layoutError'){
        clearTimeout(timer);note('Gagal memuat susunan · '+String(e.data.message))
        if(page?.get(LAYOUT)?.changed)page.get(LAYOUT).col.checkedOrder=null
        save.disabled=true;return
      }
      if(action==='layoutReady'&&sent&&onLayoutRoute()&&page?.has(LAYOUT)&&!verified){
        verified=true;arrange.disabled=false
        page.get(LAYOUT).col.checkedOrder=JSON.stringify(page.get(LAYOUT).rows[0])
        if(mode==='layout')showOrder(page.get(LAYOUT))
        save.disabled=!state.dirty
        return
      }
      if(action==='save'&&ready&&mode==='edit'){save.click();return}
      if(action==='scroll'&&Number.isFinite(value)){scroll=value;return}
      if(action==='count'&&sent){
        ready=true;clearTimeout(timer)
        if(mode==='layout'){note('Seret di panel susunan · '+(state.dirty?'Draf belum disimpan':'Posisi awal'));return}
        if(layoutIssue){note(layoutIssue);return}
        note(count?info.textContent+' · '+count+' bidang · '+(state.dirty?'Draf belum disimpan':'Klik teks untuk mengedit'):'Tidak ada penanda Gitara di halaman ini.')
        return
      }
      if(!ready||!page||mode!=='edit')return
      try{modify(e.data);if(state.dirty)note('Draf belum disimpan · '+[...page.values()].filter(x=>x.changed).map(x=>x.col.label).join(', '))}catch(err){note(err.message)}
    }
    listener=message;addEventListener('message',listener)
    frame.onload=()=>{
      clearTimeout(timer)
      send({action:'hello'})
      timer=setTimeout(()=>{if(!ready){info.textContent=label+' · Visual belum terhubung';note('Bridge belum terhubung. Periksa URL website atau kembali ke Form.')}},5500)
    }
    note('Memuat '+url.host+'…')
    const target=new URL(url);target.searchParams.set('gitara-mode',mode);frame.src=target.href;view.append(frame);layout.append(top,status,stage);dialog.append(layout)
    document.body.append(dialog);dialog.showModal()
  }
  try{
    const last=localStorage.getItem(scope)
    if(allowed.has(scope)&&['preview','edit'].includes(last))open(last)
  }catch{}
}
