import {modal,validateRecord} from './studio-tools.js?v=work2';
import {collectFields} from './studio-fields.js?v=work2';
import {splitMarkdown} from './content.js';
import {matchesWhen,calculate} from './gitara-pages.js?v=work2';
const make=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
const button=(text,onclick)=>Object.assign(make('button',text),{type:'button',className:'btn btn-secondary btn-sm',onclick});
const json=JSON.stringify;
export function timeline(value){
  const base=json(value),entries=[base];
  let at=0;
  return {
    get dirty(){return entries[at]!==base},
    get back(){return at>0},
    get forward(){return at<entries.length-1},
    get value(){return JSON.parse(entries[at])},
    record(data){
      const next=json(data);
      if(entries[at]===next)return;
      entries.splice(at+1,Infinity,next);
      if(entries.length>51)entries.splice(1,1);
      at=entries.length-1;
    },
    move(delta){
      if(entries[at+delta]!==undefined)at+=delta;
      return this.value;
    }
  };
}
function local(key,v){
  try{
    if(v===undefined)return JSON.parse(localStorage.getItem(key));
    if(v===null)localStorage.removeItem(key);
    else localStorage.setItem(key,json(v));
    return true;
  }catch{return false}
}
export function editing(state,render,open){
  const col=state.collection,cms=state.cms,isList=col.type==='list',prop=isList?'listData':'singleData';
  const base=structuredClone(state[prop]),history=timeline(base);
  const scope='gitara:draft:'+JSON.stringify([cms.owner,cms.repo,cms.branch,col.file]);
  const sha=cms.shaCache.get(col.file)||'',schema=json(col.fields,(k,v)=>k==='choices'?undefined:v);
  let undo,redo,toggle,status,enabled=local(scope+':on')===true;
  const active=()=>state.collection===col&&state.cms===cms&&state.viewStatus===col.type&&!state.savingSingle;
  const read=()=>isList?state.listData:collectFields(document.getElementById('single-form'),col.fields,state[prop]);
  function update(){
    if(!undo)return;
    undo.disabled=!history.back;redo.disabled=!history.forward;
    const value=history.value;
    if(!isList)for(const el of document.querySelectorAll('#single-form [data-field]')){
      const f=el.closest('.field-group');
      if(f)f.style.borderInlineStart=json(base[el.dataset.field])!==json(value[el.dataset.field])?'3px solid #d59a16':'';
    }
  }
  function persist(){
    if(!enabled)return;
    const prior=local(scope);
    if(prior&&(prior.sha!==sha||prior.schema!==schema)){status.textContent='Draf lama berbeda. Nonaktifkan draf untuk menghapusnya.';return}
    if(Object.keys(state.pendingUploads).some(p=>json(history.value).includes(p))){
      status.textContent='Draf dijeda hingga unggahan tersimpan.';return;
    }
    const ok=local(scope,history.dirty?{sha,schema,data:history.value}:null);
    status.textContent=ok?(history.dirty?'Draf tersimpan di perangkat ini.':''):'Penyimpanan lokal tidak tersedia.';
  }
  function record(){
    if(!active())return;
    history.record(read());state.dirty=history.dirty;update();persist();
  }
  function apply(data){
    if(!active())return;
    history.record(data);state[prop]=structuredClone(data);
    state.dirty=history.dirty;render();persist();
  }
  async function versions(){
    const d=modal('Riwayat file'),note=make('p','Memuat hingga 20 versi…');
    d.append(note);
    try{
      const params=new URLSearchParams({path:col.file,sha:cms.branch,per_page:'20'});
      const res=await fetch(cms.apiBase+'/repos/'+cms.owner+'/'+cms.repo+'/commits?'+params,{headers:cms._headers(false)});
      if(!res.ok)throw Error('Gagal memuat riwayat ('+res.status+').');
      const rows=await res.json();
      note.textContent=rows.length?'Pilih versi untuk memuatnya ke editor. Klik Simpan di editor untuk membuat commit baru.':'Belum ada versi.';
      for(const row of rows){
        const b=button(row.sha.slice(0,7)+' · '+(row.commit.author?.date||'').slice(0,10)+' · '+row.commit.message.split('\n')[0],async()=>{
          if(!active())return;
          try{
            // Older reads must not replace the SHA used to detect conflicts on save.
            const reader=Object.assign(Object.create(cms),{branch:row.sha,shaCache:new Map()});
            const data=col.markdown?{body:splitMarkdown(await reader.getText(col.file)).body}:await reader.getJSON(col.file);
            if(!data||typeof data!=='object'||Array.isArray(data)!==isList)throw Error('Format tidak cocok.');
            if(!d.open||!active()||!confirm('Muat versi '+row.sha.slice(0,7)+' ke editor?'))return;
            d.close();apply(data);
          }catch(e){note.textContent=e.message}
        });
        b.style.display='block';b.style.marginBottom='8px';d.append(b);
      }
    }catch(e){note.textContent=e.message}
  }
  async function search(){
    const d=modal('Cari di semua koleksi'),q=make('input'),results=make('section'),note=make('p');
    q.placeholder='Ketik kata kunci';q.type='search';
    d.append(q,note,results);q.focus();
    const all=[];
    function draw(){
      results.replaceChildren();
      const term=q.value.trim().toLowerCase();
      if(!term)return;
      for(const [c,items] of all){
        const count=items.filter(x=>c.fields.some(f=>String(json(x?.[f.key])??'').toLowerCase().includes(term))).length;
        if(count)results.append(button(c.label+' · '+count+' hasil',()=>{d.close();open(c.key)}));
      }
      if(!results.childNodes.length)results.append(make('p','Belum ada hasil.'));
    }
    q.oninput=draw;
    const reader=Object.assign(Object.create(cms),{shaCache:new Map()});
    let failed=0;
    for(const c of state.schema.collections){
      if(!d.open||!active())return;
      note.textContent='Membaca '+c.label+'…';
      try{
        const data=c===col?read():c.markdown?{body:await reader.getText(c.file)}:await reader.getJSON(c.file);
        all.push([c,Array.isArray(data)?data:[data]]);draw();
      }catch{failed++}
    }
    note.textContent=all.length+' koleksi diperiksa'+(failed?', '+failed+' gagal dimuat.':'.');
  }
  function listTools(root,bar){
    const picked=new Set(),rows=state.listData;
    let drag=null;
    const batch=button('Pilihan (0)',()=>{
      if(!picked.size||!active())return;
      const d=modal('Ubah '+picked.size+' item'),select=make('select'),v=make('input'),msg=make('p');
      const fields=col.fields.filter(f=>['text','number','currency','date','time','email','phone','percentage'].includes(f.type)&&!['id','slug'].includes(f.key));
      for(const f of fields)select.add(new Option(f.label,f.key));
      v.placeholder='Nilai baru';v.className='input';
      if(fields.length)d.append(select,v,button('Terapkan ke pilihan',()=>{
        const f=fields.find(x=>x.key===select.value);
        const next=structuredClone(rows);
        for(const i of picked){
          if(!matchesWhen(f.when,next[i]))return msg.textContent='Field tidak aktif pada semua pilihan.';
          next[i][f.key]=v.value!==''&&['number','currency','percentage'].includes(f.type)?Number(v.value):v.value;
          for(const x of col.fields)if(x.type==='computed')next[i][x.key]=calculate(x.formula,next[i]);
          const issue=validateRecord(col.fields,next[i]);
          if(issue)return msg.textContent=issue;
        }
        d.close();apply(next);
      }));
      d.append(msg,button('Hapus pilihan',()=>{
        if(confirm('Hapus '+picked.size+' item dari editor?')){d.close();apply(rows.filter((_,i)=>!picked.has(i)))}
      }));
    });
    batch.disabled=true;bar.append(batch);
    const filter=make('input');
    filter.type='search';filter.placeholder='Cari item';filter.className='input';filter.style.maxWidth='200px';
    bar.append(filter);
    const cards=[...root.querySelectorAll('.record')];
    filter.oninput=()=>cards.forEach((card,i)=>card.style.display=card.textContent.toLowerCase().includes(filter.value.toLowerCase())?'':'none');
    cards.forEach((card,i)=>{
      const box=make('input');box.type='checkbox';box.setAttribute('aria-label','Pilih item '+(i+1));
      box.style.cssText='appearance:auto;width:18px;height:18px;cursor:pointer';
      box.onchange=()=>{if(box.checked)picked.add(i);else picked.delete(i);batch.textContent='Pilihan ('+picked.size+')';batch.disabled=!picked.size};
      const edit=card.querySelector('[data-action="list-edit"]');
      edit.parentElement.prepend(box);
      edit.after(button('Duplikat',()=>{
        if(!active())return;
        const copy=structuredClone(rows[i]);
        for(const k of ['id','slug'])if(Object.hasOwn(copy,k)){
          const used=new Set(rows.map(x=>x[k]));
          if(typeof copy[k]==='number'){let n=1;while(used.has(n))n++;copy[k]=n}
          else{let n=1;while(used.has(copy[k]+'-'+n))n++;copy[k]+='-'+n}
        }
        const next=rows.slice();next.splice(i+1,0,copy);apply(next);
      }));
      card.draggable=true;
      card.ondragstart=e=>{drag=i;e.dataTransfer.setData('text/plain',String(i))};
      card.ondragend=()=>drag=null;
      card.ondragover=e=>{if(drag!==null)e.preventDefault()};
      card.ondrop=e=>{
        if(drag===null)return;
        e.preventDefault();
        const next=rows.slice();next.splice(i,0,...next.splice(drag,1));drag=null;apply(next);
      };
    });
  }
  function mount(root){
    const bar=make('div');
    bar.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 14px;font-size:13px';
    undo=button('Urungkan',()=>{if(active()&&history.back)apply(history.move(-1))});
    redo=button('Ulangi',()=>{if(active()&&history.forward)apply(history.move(1))});
    bar.append(undo,redo,button('Riwayat',versions),button('Cari semua',search));
    if(isList)listTools(root,bar);
    const label=make('label',' Draf lokal');
    toggle=make('input');toggle.type='checkbox';toggle.checked=enabled;toggle.style.appearance='auto';
    status=make('small');status.role='status';
    toggle.onchange=()=>{
      enabled=toggle.checked;local(scope+':on',enabled);
      if(!enabled){local(scope,null);status.textContent='';restore.remove()}
      else if(!local(scope))persist();
    };
    label.prepend(toggle);bar.append(label,status);
    const saved=local(scope),restore=button('Pulihkan draf',()=>{
      if(active()&&confirm('Muat draf perangkat ini ke editor?'))apply(saved.data);
    });
    if(saved&&!history.dirty){
      if(saved.sha===sha&&saved.schema===schema&&saved.data&&typeof saved.data==='object'&&Array.isArray(saved.data)===isList)bar.append(restore);
      else status.textContent='Versi file atau skema berubah. Draf lama tidak dimuat.';
    }
    root.prepend(bar);
    if(isList&&state.dirty)record();
    update();
  }
  return {mount,record,clear:()=>local(scope,null),move:delta=>{if(active())apply(history.move(delta))}};
}
