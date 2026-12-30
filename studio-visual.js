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
export function visualEditor(state,api){
  const col=state.collection,ws=state.activeWorkspace,list=col.type==='list'
  let url
  try{url=websiteURL(ws,col.route)}catch{return}
  if(!url||url.origin===location.origin)return
  const home=url.href
  const routeKey=JSON.stringify([ws.owner,ws.repo,ws.branch,col.key,home])
  if(lastPage?.key===routeKey)url=new URL(lastPage.href)
  const scope='gitara:mode:'+JSON.stringify([ws.owner,ws.repo,ws.branch,url.origin])
  const bar=el('div','','display:flex;gap:7px;align-items:center;flex-wrap:wrap;margin-bottom:12px')
  const root=document.getElementById('view-root')
  root.prepend(bar)
  const visual=button('Visual Editor',()=>open('edit'))
  bar.append(visual,button('Preview',()=>open('preview')),el('small','Form Editor aktif'))
  let dialog,frame,status,mode,sent=false,timer,save,listener,ready=false
  const rows=()=>list?state.listData:[api.read()]
  const fields=new Map(col.fields.map(f=>[f.key,f.type]))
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
    if(list)api.render()
  }
  function focus(key){
    const f=document.getElementById(list?'item-form':'single-form')
    const input=Array.from(f?.querySelectorAll('[data-field]')||[]).find(e=>e.dataset.field===key)
    const target=input?.closest('[data-media-field]')?.querySelector('[data-media-pick]')||input
    target?.scrollIntoView({block:'center'});target?.focus()
  }
  function open(next){
    if(state.savingSingle)return
    if(!allowed.has(scope)){
      if(!confirm('Muat '+url.origin+' dan kirim draf koleksi '+col.label+' untuk ditampilkan? Lanjutkan hanya untuk website yang kamu percayai. Token tetap di Studio.'))return
      allowed.add(scope)
    }
    destroy();mode=next;sent=false;ready=false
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
    const address=el('input','','flex:1 1 160px;min-width:100px;max-width:100%;color:white;background:#25272a;padding:8px;border:1px solid #555;border-radius:8px')
    address.ariaLabel='Alamat halaman'
    address.value=url.pathname+url.search+url.hash
    function navigate(value){
      let next
      try{next=websiteURL(ws,value)}catch{}
      if(!next||next.origin!==url.origin){note('Gunakan alamat dari '+url.origin);return}
      next.searchParams.delete('gitara-mode')
      url=next
      lastPage={key:routeKey,href:url.href}
      open(mode)
    }
    address.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();navigate(address.value.trim())}}
    top.append(address,button('Buka',()=>navigate(address.value.trim())))
    if(url.href!==home)top.append(button('← Awal',()=>navigate(home)))
    const size=el('select','','font:inherit;color:white;background:#25272a;padding:7px;border:1px solid #444;border-radius:8px')
    size.ariaLabel='Lebar website'
    for(const [label,value] of [['Otomatis','100%'],['HP','390px'],['Tablet','768px'],['Desktop','1440px']])size.add(new Option(label,value))
    size.onchange=()=>{frame.style.width=size.value}
    top.append(size)
    if(mode==='edit'){
      if(list)top.append(button('＋ Tambah',()=>api.item(null)))
      top.append(button('↶',()=>api.move(-1)),button('↷',()=>api.move(1)))
    }
    save=button('Simpan',()=>{if(active()&&state.dirty)api.save()})
    save.className='btn btn-primary btn-sm';save.disabled=!state.dirty;top.append(save)
    status=el('div','','font-size:13px;padding:6px 12px;color:#e2e4e5;overflow-wrap:anywhere')
    const view=el('div','','flex:1;min-height:0;overflow:auto;display:flex')
    frame=el('iframe','','width:100%;max-width:none;height:100%;margin:auto;flex:none;border:0;background:white')
    frame.title='Website · '+col.label
    frame.sandbox='allow-scripts allow-same-origin'
    frame.referrerPolicy='no-referrer'
    const note=text=>{status.textContent=col.label+' · '+text}
    const send=data=>frame.contentWindow?.postMessage({gitara:2,...data},url.origin)
    const message=async e=>{
      if(!active()||e.source!==frame.contentWindow||e.origin!==url.origin||e.data?.gitara!==2)return
      const {action,key,index,value,count}=e.data
      if(sent&&action==='navigate'&&typeof e.data.href==='string'){navigate(e.data.href);return}
      if(action==='ready'&&!sent){
        sent=true
        const types=Object.fromEntries([...fields].filter(([,v])=>['text','textarea','richtext','markdown','image','url','file','tags'].includes(v)))
        const payload=rows().map(row=>{
          const item={}
          for(const key of new Set([...Object.keys(types),'id','slug'])){
            const v=row[key]
            if((types[key]==='tags'&&Array.isArray(v)&&v.every(x=>typeof x==='string'))||['string','number'].includes(typeof v))item[key]=v
          }
          return item
        })
        const dest=frame
        for(const row of payload)for(const key of Object.keys(row)){
          const media=types[key]==='image'&&state.pendingUploads?.[row[key]]?.file
          if(media&&media.type.startsWith('image/'))row[key]=media
        }
        if(dest===frame)send({action:'start',key:col.key,fields:types,rows:payload,mode,list})
        return
      }
      if(action==='count'&&sent){
        ready=true;clearTimeout(timer)
        note(count?count+' bidang · '+(state.dirty?'Draf belum disimpan':mode==='edit'?'Klik teks atau gambar':'Preview'):'Tidak ada bidang terhubung di halaman ini. Gunakan Form.')
        return
      }
      if(ready&&mode==='edit'&&list&&action==='add'){api.item(null);return}
      if(!ready||mode!=='edit'||!Number.isInteger(index)||index<0||index>=rows().length)return
      if(action==='change'&&['text','textarea'].includes(fields.get(key))&&typeof value==='string'){
        if(list){
          state.listData[index]={...state.listData[index],[key]:value}
          api.dirty()
        }else{
          const input=Array.from(document.querySelectorAll('#single-form [data-field]')).find(x=>x.dataset.field===key)
          if(!input||input.disabled||input.type==='hidden')return
          input.value=value
          input.dispatchEvent(new Event('input',{bubbles:true}))
        }
        save.disabled=!state.dirty;note(state.dirty?'Draf belum disimpan':'Tersimpan')
      }else if(action==='field'&&fields.has(key)){
        if(list)api.item(index);else form()
        focus(key)
      }else if(list){
        if(action==='edit')api.item(index)
        if(action==='delete')api.remove(index)
        if(action==='duplicate')api.duplicate(index)
        if(action==='up'||action==='down')api.reorder(index,action==='up'?-1:1)
      }
    }
    listener=message;addEventListener('message',listener)
    frame.onload=()=>{
      clearTimeout(timer);sent=false;ready=false
      send({action:'hello'})
      timer=setTimeout(()=>{if(!ready)note('Bridge belum terhubung. Periksa URL website atau kembali ke Form.')},5500)
    }
    note('Memuat '+url.host+'…')
    const target=new URL(url);target.searchParams.set('gitara-mode',mode);frame.src=target.href;view.append(frame);layout.append(top,status,view);dialog.append(layout)
    document.body.append(dialog);dialog.showModal()
  }
  try{
    const last=localStorage.getItem(scope)
    if(allowed.has(scope)&&['preview','edit'].includes(last))open(last)
  }catch{}
}
