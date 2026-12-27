// Composite values use a single backing control so filtering never drops hidden rows.
export const extendedTypes=['repeater','currency','select','boolean','date','time'];
const element=(tag,cls='',text='')=>{
  const node=document.createElement(tag);
  node.className=cls;
  node.textContent=text;
  return node;
};
function input(field,value,changed) {
  const type=field.type;
  const node=element(type==='select'?'select':type==='textarea'?'textarea':'input','input');
  if(type==='select'){
    const options=(field.options||[]).map(String);
    if(value&&!options.includes(String(value)))options.push(String(value));
    node.add(new Option('Pilih…',''));
    for(const option of options)node.add(new Option(option,option));
  }else if(type!=='textarea'){
    node.type=({boolean:'checkbox',currency:'number',number:'number',date:'date',time:'time',url:'url'})[type]||'text';
    if(node.type==='number'){node.step='any';node.min='0'}
  }
  if(type==='boolean'){node.checked=value===true;node.className='gitara-check'}
  else node.value=value??'';
  node.setAttribute('aria-label',field.label||field.key);
  node.oninput=()=>{
    const v=node.type==='checkbox'?node.checked:node.type==='number'&&node.value!==''?node.valueAsNumber:node.value;
    changed(v);
  };
  return node;
}
export function mountFields(root,fields){
  for(const target of root.querySelectorAll('[data-composite]')){
    const field=fields.find(f=>f.key===target.dataset.field);
    if(!field||target.dataset.mounted)continue;
    target.dataset.mounted='1';
    let value=JSON.parse(target.value);
    const change=v=>{
      value=v;
      target.value=JSON.stringify(v);
      target.dispatchEvent(new Event('input',{bubbles:true}));
    };
    if(field.type!=='repeater'){
      const control=input(field,value,change);
      control.id=target.id;
      target.removeAttribute('id');
      target.after(control);
      continue;
    }
    const box=element('div','repeat-box');
    target.after(box);
    if(!Array.isArray(value)||value.some(row=>!row||typeof row!=='object'||Array.isArray(row))){
      box.textContent='Format lama dipertahankan. Gunakan array objek untuk daftar ini.';
      continue;
    }
    const draw=()=>{
      box.replaceChildren();
      const action=(host,name,fn)=>{
        const b=element('button','btn btn-secondary',name);
        b.type='button';
        b.onclick=()=>{fn();change(value);draw()};
        host.append(b);
      };
      const indices=value.map((row,i)=>i).filter(i=>!field.excluded?.includes(value[i].type));
      const swap=(i,j)=>{[value[i],value[j]]=[value[j],value[i]]};
      indices.forEach((i,position)=>{
        const row=value[i];
        const card=element('div','repeat-card');
        const head=element('div','repeat-head');
        head.append(element('strong','',String(position+1)));
        if(position)action(head,'Naik',()=>swap(i,indices[position-1]));
        if(position<indices.length-1)action(head,'Turun',()=>swap(i,indices[position+1]));
        action(head,'Hapus',()=>value.splice(i,1));
        card.append(head);
        for(const sub of field.fields){
          const label=element('label','repeat-label',sub.label||sub.key);
          label.append(input(sub,row[sub.key],v=>{row[sub.key]=v;change(value)}));
          card.append(label);
        }
        box.append(card);
      });
      action(box,'+ Tambah '+field.label,()=>value.push({}));
    };
    draw();
  }
}

export function collectFields(container, fields, base) {
  const values = { ...(base && typeof base === 'object' ? base : {}) };
  container.querySelectorAll('[data-field]').forEach((el) => {
    const key = el.dataset.field;
    const field = fields.find((f) => f.key === key);
    if (!field) return;
    const raw = el.value;
    if (el.hasAttribute('data-composite')) values[key]=JSON.parse(raw);
    else if (field.type === 'tags') {
      values[key] = String(raw).split(',').map((s) => s.trim()).filter(Boolean);
    } else if (field.type === 'number') {
      const trimmed = String(raw).trim();
      if (!trimmed) values[key] = '';
      else {
        const num = Number(trimmed);
        values[key] = Number.isFinite(num) ? num : trimmed;
      }
    } else if (field.type === 'image' || field.type === 'file') {
      values[key] = String(raw).trim();
    } else if (field.type === 'gallery') {
      let arr = [];
      try {
        const parsed = JSON.parse(raw || '[]');
        if (Array.isArray(parsed)) arr = parsed.map((v) => String(v)).filter(Boolean);
      } catch { arr = []; }
      values[key] = arr;
    } else {
      values[key] = raw;
    }
    // Missing optional controls must not create empty defaults on unrelated edits.
    const v=values[key];
    const empty=v==='' || v===false || (Array.isArray(v)&&!v.length);
    if(empty && !Object.hasOwn(base??{},key))delete values[key];
    else if(empty && base?.[key]===null)values[key]=null;
  });
  return values;
}

