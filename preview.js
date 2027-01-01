// Include on the public site. No access token or storage required.
export function enableGitaraPreview(studio='https://gitaracms.github.io') {
  if(window.parent===window)return;
  enableGitaraVisual(studio)
  const origin=new URL(studio).origin;
  const send=data=>window.parent.postMessage({gitara:1,...data},origin);
  const bound=new Map();
  addEventListener('message',e=>{
    if(e.source!==window.parent || e.origin!==origin || e.data?.gitara!==1)return;
    const {name,text,action}=e.data;
    if(action==='hello'){
      send({action:'ready',names:Array.from(document.querySelectorAll('[data-gitara]'),n=>n.dataset.gitara)});
      return;
    }
    if(action!=='set'||typeof text!=='string')return;
    for(const node of document.querySelectorAll('[data-gitara]')){
      if(node.dataset.gitara!==name || !/^(H[1-6]|P|SPAN|DIV|LI|STRONG|SMALL|BLOCKQUOTE)$/.test(node.tagName))continue;
      if(!bound.has(node)){
        if(node.children.length)continue;
        node.contentEditable='plaintext-only';
        node.style.outline='1px dashed #6366f1';
        bound.set(node,name);
        node.addEventListener('input',()=>send({action:'edit',name,text:node.innerText}));
      }
      if(document.activeElement!==node)node.textContent=text;
    }
  });
}

export function attachPreview(form,collection,liveUrl) {
  if(!collection.preview || !liveUrl)return;
  const url=new URL(liveUrl);
  if(url.protocol!=='https:'||url.origin===location.origin)return;
  const fields=new Map();
  for(const control of form.querySelectorAll('[data-field]')){
    const key=control.dataset.field;
    if(collection.fields.some(f=>f.key===key&&['text','textarea'].includes(f.type)))
      fields.set(collection.key+'.'+key,control);
  }
  if(!fields.size)return;
  const host=document.createElement('section');
  const toggle=document.createElement('button');
  toggle.className='btn btn-secondary mb-3';toggle.type='button';
  toggle.textContent='Edit di situs · '+url.origin;
  host.append(toggle);form.prepend(host);
  toggle.onclick=()=>{
    if(!confirm('Kirim teks yang ditandai untuk pratinjau ke '+url.origin+'?'))return;
    toggle.remove();
    const note=document.createElement('p');
    note.textContent='Jika situs tidak mendukung preview, gunakan formulir di bawah.';
    const frame=document.createElement('iframe');
    frame.title='Pratinjau situs';
    frame.sandbox='allow-scripts allow-same-origin';
    frame.style.cssText='width:100%;height:420px;border:1px solid #ddd;margin:10px 0';
    const send=data=>frame.contentWindow?.postMessage({gitara:1,...data},url.origin);
    const active=new Set();
    frame.onload=()=>{active.clear();send({action:'hello'})};
    const listener=e=>{
      if(!frame.isConnected||e.origin!==url.origin||e.source!==frame.contentWindow||e.data?.gitara!==1)return;
      const {action,name,text,names}=e.data;
      if(action==='ready'&&Array.isArray(names)){
        for(const [key,control] of fields)if(names.includes(key)){
          active.add(key);send({action:'set',name:key,text:control.value});
        }
        if(active.size)note.textContent='Edit teks bergaris putus-putus, lalu simpan dari Studio.';
      }else if(action==='edit'&&active.has(name)&&typeof text==='string'){
        const input=fields.get(name);input.value=text;
        input.dispatchEvent(new Event('input',{bubbles:true}));
      }
    };
    window.addEventListener('message',listener);
    const observer=new MutationObserver(()=>{
      if(!form.isConnected){window.removeEventListener('message',listener);observer.disconnect()}
    });
    observer.observe(document.body,{childList:true,subtree:true});
    for(const [name,control] of fields)control.addEventListener('input',()=>{
      if(active.has(name))send({action:'set',name,text:control.value});
    });
    frame.src=url.href;host.append(note,frame);
  };
}


// Studio v2. Only the trusted parent can start an editing session.
export function enableGitaraVisual(studio='https://gitaracms.github.io', adapter={}) {
  if (parent===window || window.__gitaraBridge2) return
  window.__gitaraBridge2=true
  const origin=new URL(studio).origin
  const send=(action,detail={})=>parent.postMessage({gitara:2,action,...detail},origin)
  const all=(selector,root=document)=>Array.from(root.querySelectorAll(selector))
  const supportsLayout=()=>typeof adapter.layout==='function'||!!document.querySelector('[data-gitara-layout]')
  const announce=()=>send('ready',{bridgeVersion:2,capabilities:['inline','image','list','reorder',...(supportsLayout()?['layout']:[])]})
  let models,editing=false,bindings=new Map(),cards=new Map(),started=false
  let layer,menu,changeTimer,observer,drag
  const style=document.createElement('style')
  style.textContent=`
    *,*::before,*::after { transition:none!important;animation:none!important;scroll-behavior:auto!important }
    [data-reveal],[data-gitara-reveal],.aos-init,[data-aos] {opacity:1!important;visibility:visible!important;transform:none!important}
    [data-gitara-preloader]{display:none!important}
    [data-g-edit]{cursor:pointer!important;outline-offset:3px!important}
    [data-g-edit][contenteditable]:empty::before{content:'Ketik di sini';opacity:.55}
    [data-g-edit]:hover,[data-g-edit]:focus{outline:2px dashed #f2b500!important}
    [data-g-edit][contenteditable]{cursor:text!important;user-select:text!important}
    ${adapter.css||''}`
  function control(label,title,handler) {
    const b=document.createElement('button')
    b.type='button';b.textContent=label;b.title=title;b.setAttribute('aria-label',title)
    b.style.cssText='all:initial;box-sizing:border-box;pointer-events:auto;cursor:pointer;color:#17181a;background:#ffda60;font:700 16px/1.2 system-ui;border:1px solid #17181a;border-radius:10px;padding:9px 12px;box-shadow:0 2px 6px #0003;min-height:40px'
    b.onclick=ev=>{ev.stopPropagation();handler(b)}
    return b
  }
  function popup(button,index,model,item){
    menu?.remove()
    menu=document.createElement('div')
    menu.style.cssText='position:fixed;display:grid;gap:3px;pointer-events:auto;min-width:155px;background:#222;padding:6px;border-radius:12px;max-height:85vh;overflow:auto'
    const entries=[['edit','Edit'],['duplicate','Duplikat'],['up','Naik'],['down','Turun'],['delete','Hapus']]
    const detail=item.querySelector('a[href*="project.html?p="],a[href*="/work/"]')
    if(detail&&new URL(detail.href).origin===location.origin)
      menu.append(control('Buka detail','Buka detail',()=>send('navigate',{href:detail.href})))
    for(const [action,label] of entries){
      if(action==='up'&&!index || action==='down'&&index===model.rows.length-1)continue
      const b=control(label,label,()=>{menu.remove();if(action==='edit')focusCard(item);else send(action,{index,collection:model.key})})
      b.style.background=action==='delete'?'#ffaca1':'#fff';menu.append(b)
    }
    layer.append(menu)
    const r=button.getBoundingClientRect()
    menu.style.left=Math.max(3,Math.min(innerWidth-menu.offsetWidth-5,r.right-menu.offsetWidth))+'px'
    menu.style.top=Math.max(4,Math.min(innerHeight-menu.offsetHeight-4,r.bottom+4))+'px'
  }
  const grids=new Map()
  function position(){
    for(const [grid,plus] of grids){
      if(!grid.isConnected){plus.remove();grids.delete(grid);continue}
      const r=grid.getBoundingClientRect()
      plus.style.display=r.width&&r.top<innerHeight+40&&r.top>=0?'block':'none'
      plus.style.transform='translate('+Math.max(0,r.left)+'px,'+Math.max(0,r.top-44)+'px)'
    }
    for(const [node,b] of cards){
      const r=node.getBoundingClientRect()
      b.style.display=r.width>0&&r.height>0&&r.top<innerHeight&&r.top>-40&&r.right>36&&r.right<innerWidth+36?'block':'none'
      b.style.transform='translate('+Math.max(0,r.right-48)+'px,'+Math.max(0,r.top+5)+'px)'
    }
  }
  // Build a clean fragment without inserting untrusted markup into the page.
  function rich(html){
    const out=document.createElement('div')
    function copy(source,dest){
      for(const node of source.childNodes){
        if(node.nodeType===3){dest.append(node.data);continue}
        if(node.nodeType!==1||['SCRIPT','STYLE','IFRAME','OBJECT','SVG'].includes(node.tagName))continue
        const tag=node.tagName.toLowerCase()
        if(!['p','h2','ul','ol','li','b','strong','i','em','code','blockquote','br','a','del','s','div'].includes(tag)){copy(node,dest);continue}
        const child=document.createElement(tag==='div'?'p':tag)
        if(tag==='a'&&/^(https?:|mailto:|tel:|#|\/)/i.test(node.getAttribute('href')||''))child.setAttribute('href',node.getAttribute('href'))
        copy(node,child);dest.append(child)
      }
    }
    const template=document.createElement('template')
    template.innerHTML=html;copy(template.content,out)
    return out
  }
  function focusCard(card){
    const field=card?.querySelector('h3 [contenteditable],h3[contenteditable]')||card?.querySelector('[contenteditable]')
    if(!field)return
    field.focus()
    const range=document.createRange()
    range.selectNodeContents(field)
    const selection=getSelection()
    selection.removeAllRanges();selection.addRange(range)
  }
  function bind(node,index,key,model){
    const row=model.rows[index],type=model.fields[key]
    if(!row||!Object.hasOwn(model.fields,key)||!node||bindings.has(node))return
    const value=row[key]
    if(type==='image' && node.tagName==='IMG'){
      if(typeof value==='string' && value ){
        const src=adapter.image?.(value)||value
        try{
          const url=new URL(src,document.baseURI)
          if(['http:','https:','blob:'].includes(url.protocol)){
            node.removeAttribute('srcset');node.src=url.href
          }
        }catch{}
      }
    }else if(type==='tags'&&Array.isArray(value)){
      const template=node.firstElementChild
      if(!template)return
      node.replaceChildren(...value.map(label=>{
        const chip=template.cloneNode(false)
        chip.textContent=label
        if(editing)chip.contentEditable='plaintext-only'
        bindings.set(chip,{index,key,type,collection:model.key})
        if(editing)chip.dataset.gEdit=key
        return chip
      }))
    }else if(type==='richtext'){
      if(typeof value==='string'){
        const clean=rich(value)
        if(node.matches('p,span,a')&&clean.children.length===1&&clean.firstElementChild.matches('p'))
          node.replaceChildren(...clean.firstElementChild.childNodes)
        else node.replaceChildren(...clean.childNodes)
      }
      if(editing)node.contentEditable='true'
    }else if(['text','textarea','markdown'].includes(type)){
      if(typeof value==='string'&&node.textContent!==value)node.textContent=value
      if(editing)node.contentEditable='plaintext-only'
    }else if(!['richtext','markdown','image','url','file','text','textarea'].includes(type))return
    bindings.set(node,{index,key,type,collection:model.key})
    if(editing)node.dataset.gEdit=key
  }
  function scan(){
    if(!models)return
    for(const model of models){
    const {key,rows,list}=model
    adapter.prepare?.(model)
    for(const el of all('[data-gitara-collection]')){
      if(el.dataset.gitaraCollection!==key||!list)continue
      if(editing&&!grids.has(el)&&!el.hasAttribute('data-gitara-fixed')){
          const plus=control('＋','Tambah '+key,()=>send('add',{collection:key}))
          grids.set(el,plus)
          Object.assign(plus.style,{position:'absolute',top:'0',left:'0'})
          layer.append(plus)
      }
      for(const [n,item] of all('[data-gitara-item]',el).entries()){
        const id=item.dataset.gitaraItem
        const index=id?rows.findIndex(row=>String(row.slug??row.id)===id):n
        if(!rows[index])continue
        if(item.closest('[data-gitara-collection]')!==el)continue
        if(editing&&!el.hasAttribute('data-gitara-fixed')&&!cards.has(item)){
          const b=control('⋮','Menu '+key+' '+(index+1),button=>popup(button,index,model,item))
          Object.assign(b.style,{position:'absolute',top:'0',left:'0',width:'40px',fontSize:'23px',padding:'0',textAlign:'center'})
          // Drag the menu handle only, leaving links and editable text intact.
          b.draggable=true
          b.style.setProperty("-webkit-user-drag","element")
          b.title+=' · Seret untuk mengurutkan'
          b.ondragstart=e=>{
            drag={index,grid:el}
            e.dataTransfer.effectAllowed='move'
            e.dataTransfer.setData('text/plain',String(index))
          }
          b.ondragend=()=>{drag=null}
          const accepts=e=>drag?.grid===el&&drag.index!==index&&e.target.closest('[data-gitara-item]')===item
          item.addEventListener('dragover',e=>{
            if(accepts(e)){e.preventDefault();e.dataTransfer.dropEffect='move'}
          })
          item.addEventListener('drop',e=>{
            if(!accepts(e))return
            e.preventDefault()
            send('reorder',{collection:key,index:drag.index,to:index})
            drag=null
          })
          cards.set(item,b);layer.append(b)
        }
        for(const field of all('[data-gitara]',item))if(field.closest('[data-gitara-item]')===item)bind(field,index,field.dataset.gitara.replace(key+'.',''),model)
      }
    }
    if(!list)for(const node of all('[data-gitara]')){
      if(node.dataset.gitara.startsWith(key+'.'))bind(node,0,node.dataset.gitara.slice(key.length+1),model)
    }
    }
    if(editing){
      for(const video of all('video'))video.pause()
      for(const [node,b] of cards)if(!node.isConnected){b.remove();cards.delete(node)}
      for(const node of bindings.keys())if(!node.isConnected)bindings.delete(node)
      position()
    }
    if(!started&&bindings.size){
      const target=Array.from(bindings).find(([,b])=>b.collection===focusItem?.key&&b.index===focusItem.index)
      if(target){
        started=true
        target[0].scrollIntoView({block:'center',behavior:'instant'})
        focusCard(target[0].closest('[data-gitara-item]'))
      }else if(!focusItem){
        started=true
        if(offset)scrollTo(0,offset)
      }
    }
    send('count',{count:bindings.size,items:cards.size})
  }
  let offset=0,focusItem
  function activate(){
    document.head.append(style)
    layer=document.createElement('div')
    layer.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:2147483646'
    document.body.append(layer)
    const format=document.createElement('div')
    format.style.cssText='display:none;position:absolute;top:6px;left:50%;transform:translateX(-50%);gap:4px;z-index:2'
    for(const [label,title,command] of [['B','Tebal','bold'],['I','Miring','italic'],['S','Coret','strikeThrough']]){
      const b=control(label,title,()=>document.execCommand(command))
      b.onmousedown=e=>e.preventDefault()
      format.append(b)
    }
    layer.append(format)
    document.addEventListener('selectionchange',()=>{
      const selection=getSelection()
      format.style.display=bindings.get(document.activeElement)?.type==='richtext'&&!selection.isCollapsed?'flex':'none'
    })
    addEventListener('scroll',position,{capture:true,passive:true})
    addEventListener('resize',position)
    new ResizeObserver(position).observe(document.body)
    document.addEventListener('pointerdown',e=>{if(!layer.contains(e.target))menu?.remove()},true)
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape')menu?.remove()
      if((e.ctrlKey||e.metaKey)&&e.key==='s'){e.preventDefault();send('save')}
      if(e.target.isContentEditable&&e.key==='Enter'&&bindings.get(e.target)?.type==='text'){e.preventDefault();e.target.blur()}
    },true)
    document.addEventListener('click',e=>{
      if(layer.contains(e.target))return
      const target=e.target.closest('[data-g-edit]')
      if(target||e.target.closest('a,button')){
        e.preventDefault();e.stopImmediatePropagation()
      }
      if(target?.isContentEditable)target.focus()
      else if(bindings.get(target)?.type==='image'){
        const input=document.createElement('input')
        input.type='file';input.accept='image/png,image/jpeg,image/webp,image/gif,image/avif'
        input.onchange=()=>{if(input.files[0])send('image',{...bindings.get(target),file:input.files[0]})}
        input.click()
      }
    },true)
    document.addEventListener('input',e=>{
      const binding=bindings.get(e.target)
      if(!binding||!e.target.isContentEditable)return
      const value=binding.type==='tags'?Array.from(e.target.parentElement.children,x=>x.innerText):binding.type==='richtext'?rich(e.target.innerHTML).innerHTML:e.target.innerText
      send('change',{...binding,value})
    },true)
    document.addEventListener('paste',e=>{
      if(!bindings.has(e.target))return
      e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))
    },true)
    document.addEventListener('drop',e=>e.preventDefault(),true)
    document.addEventListener('submit',e=>e.preventDefault(),true)
  }
  addEventListener('message',async e=>{
    if(e.source!==parent||e.origin!==origin||e.data?.gitara!==2)return
    if(e.data.action==='hello'){announce();return}
    if(e.data.action!=='start'||models)return
    models=e.data.models||[e.data]
    editing=e.data.mode==='edit'
    offset=e.data.scroll||0;focusItem=e.data.focusItem
    if(window.PortfolioHydration)await window.PortfolioHydration.catch(()=>{})
    for(const model of models)for(const row of model.rows)for(const [key,value] of Object.entries(row)){
      if(value instanceof Blob&&model.fields[key]==='image')row[key]=URL.createObjectURL(value)
    }
    let ticking=false
    addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(()=>{ticking=false;send('scroll',{value:scrollY})})}},{passive:true})
    document.addEventListener('click',e=>{
      const link=e.target.closest('a[href]')
      if(!link||layer?.contains(link)||editing&&e.target.closest('[data-g-edit]'))return
      const next=new URL(link.href,location.href)
      if(next.origin!==location.origin||link.hasAttribute('download'))return
      if(next.pathname===location.pathname&&next.search===location.search&&next.hash){
        if(editing){e.preventDefault();e.stopImmediatePropagation();document.getElementById(next.hash.slice(1))?.scrollIntoView()}
        return
      }
      if(!editing||next.pathname.endsWith('/project.html')||next.pathname.includes('/work/')||next.hash==='#projects'){
        e.preventDefault();e.stopImmediatePropagation();send('navigate',{href:next.href})
      }
    },true)
    if(editing)activate()
    if(e.data.mode==='layout'){
      const freeze=document.createElement('style')
      freeze.textContent='*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}[data-gitara-section],[data-reveal]{opacity:1!important;visibility:visible!important;transform:none!important}'
      document.head.append(freeze)
      document.addEventListener('click',ev=>{ev.preventDefault();ev.stopImmediatePropagation()},true)
      document.addEventListener('submit',ev=>ev.preventDefault(),true)
    }
    try{
      for(const model of models)await adapter.render?.(model)
      if(e.data.layout){
        const {config,order}=e.data.layout
        validateLayout(config,order)
        if(adapter.layout)await adapter.layout(order,{mode:e.data.mode,config})
        else{
          const roots=document.querySelectorAll('[data-gitara-layout]')
          if(roots.length!==1)throw Error('Diperlukan tepat satu wadah layout.')
          applyLayout(roots[0],config,order)
        }
        send('layoutReady')
      }
    }catch(error){send('layoutError',{message:error.message});return}
    scan()
    observer=new MutationObserver(records=>{
      if(records.every(r=>layer?.contains(r.target)||bindings.has(r.target)))return
      clearTimeout(changeTimer);changeTimer=setTimeout(scan,100)
    })
    observer.observe(document.body,{subtree:true,childList:true})
    setTimeout(scan,800)
  })
  announce()
}
// Layout v1. The schema owns permissions. The saved file contains ordered IDs only.
const safeId=id=>typeof id==='string'&&/^[a-zA-Z][\w-]*$/.test(id)&&!['constructor','prototype','__proto__'].includes(id)
function layoutRules(config){
  if(config?.enabled!==true||!Array.isArray(config.sections)||!config.sections.length)throw Error('Layout belum dikonfigurasi.')
  const sections=new Map(),items=new Map()
  for(const s of config.sections){
    if(!safeId(s?.id)||sections.has(s.id)||!Array.isArray(s.items??[])||(s.zone!=null&&!safeId(s.zone)))throw Error('ID section tidak valid atau duplikat.')
    sections.set(s.id,s)
    for(const item of s.items??[]){
      if(!safeId(item?.id)||items.has(item.id))throw Error('ID komponen tidak valid atau duplikat.')
      items.set(item.id,{item,origin:s})
    }
  }
  for(const {item} of items.values()){
    if(item.targets!==undefined&&(!Array.isArray(item.targets)||item.targets.some(id=>!sections.has(id))))
      throw Error('Section tujuan tidak terdaftar.')
  }
  return {sections,items}
}
export function defaultLayout(config){
  const {sections}=layoutRules(config)
  return {sections:[...sections.keys()],items:Object.fromEntries([...sections].map(([id,s])=>[id,(s.items??[]).map(x=>x.id)]))}
}
export function validateLayout(config,layout){
  const {sections,items}=layoutRules(config)
  const fail=()=>{throw Error('Susunan tidak sesuai skema. Periksa ID, posisi terkunci, dan grup tujuan.')}
  if(!Array.isArray(layout?.sections)||layout.sections.length!==sections.size||new Set(layout.sections).size!==sections.size||
    !layout.items||Array.isArray(layout.items)||Object.keys(layout.items).length!==sections.size)fail()
  const seen=new Set()
  layout.sections.forEach((id,i)=>{
    const s=sections.get(id),slot=config.sections[i]
    if(!s||!Object.hasOwn(layout.items,id)||!Array.isArray(layout.items[id]))fail()
    if(slot!==s&&(slot.movable!==true||slot.locked||slot.zone!==s.zone))fail()
    const list=layout.items[id]
    if(s.sortable!==true&&list.length!==(s.items??[]).length)fail()
    for(const [j,x] of (s.items??[]).entries())if((s.sortable!==true||x.locked)&&list[j]!==x.id)fail()
    for(const key of list){
      const record=items.get(key)
      if(!record||seen.has(key))fail()
      seen.add(key)
      const {origin,item}=record
      if(origin!==s&&(origin.sortable!==true||s.sortable!==true||!safeId(origin.group)||origin.group!==s.group||
        !Array.isArray(item.targets)||!item.targets.includes(id)||!['inherit','preserve'].includes(item.animation)))fail()
    }
  })
  if(seen.size!==items.size)fail()
  return layout
}
export function resolveLayout(config,saved){
  const fallback=defaultLayout(config)
  try{return validateLayout(config,saved)}catch{return fallback}
}
export function moveLayout(config,current,from,to){
  validateLayout(config,current)
  const next=structuredClone(current)
  const list=zone=>zone===null?next.sections:Object.hasOwn(next.items,zone)?next.items[zone]:null
  const a=list(from.zone),b=list(to.zone)
  if(!a||!b||(from.zone===null)!==(to.zone===null)||!Number.isInteger(from.index)||from.index<0||from.index>=a.length||
    !Number.isInteger(to.index)||to.index<0||to.index>b.length)throw Error('Tujuan tidak valid.')
  const [id]=a.splice(from.index,1)
  b.splice(to.index,0,id)
  return validateLayout(config,next)
}

// Apply before initializing scroll effects. Never clone a component or split a wrapper.
export function applyLayout(root,config,saved){
  const layout=validateLayout(config,saved)
  const {sections,items}=layoutRules(config)
  const nodes=new Map(),zones=new Map(),cards=new Map()
  const invalid=()=>{throw Error('Komponen layout hilang, duplikat, atau berada di luar wadahnya.')}
  for(const el of root.children){
    const id=el.dataset.gitaraSection
    if(!sections.has(id)||nodes.has(id))invalid()
    nodes.set(id,el)
    if(el.querySelector('[data-gitara-section]'))invalid()
    const zone=el.querySelector('[data-gitara-zone]')
    if(!zone){if(sections.get(id).items?.length||sections.get(id).sortable)invalid();continue}
    if(el.querySelectorAll('[data-gitara-zone]').length!==1)invalid()
    zones.set(id,zone)
    for(const child of zone.children){
      const key=child.dataset.gitaraBlock
      if(!items.has(key)||cards.has(key))invalid()
      cards.set(key,child)
    }
  }
  if(nodes.size!==sections.size||cards.size!==items.size)invalid()
  for(const [id,el] of cards){
    const {item,origin}=items.get(id)
    if(!zones.has(origin.id))invalid()
    const target=layout.sections.find(s=>layout.items[s].includes(id))
    if(!zones.has(target))invalid()
    el.dataset.gitaraAnimationOwner=item.animation==='inherit'?target:origin.id
  }
  const order=(host,ids,map)=>ids.forEach((id,i)=>{
    const el=map.get(id)
    if(el!==host.children[i])host.insertBefore(el,host.children[i]??null)
  })
  order(root,layout.sections,nodes)
  for(const [id,zone] of zones)order(zone,layout.items[id],cards)
  root.dispatchEvent(new CustomEvent('gitara:layout',{detail:layout,bubbles:true}))
  return layout
}

// Call before initializing animations on a public vanilla page.
export async function mountGitaraLayout(root,config,file='./data/layout.json'){
  if(config?.enabled!==true)return null
  let saved
  try{
    const response=await fetch(file,{cache:'no-cache'})
    if(response.ok)saved=await response.json()
  }catch{/* Offline and first deployment both use the developer's order. */}
  return applyLayout(root,config,resolveLayout(config,saved))
}
