import {test} from 'node:test';
import assert from 'node:assert/strict';
import {starters,customSite} from './core/starters.js';
import {destination,quote,message,openNow,search} from './gitara-forms.js';

test('All public forms start disabled without contact data',()=>{
  for(const {schema,data} of [...starters,customSite(['Rental'])]){
    const i=schema.collections.findIndex(c=>c.file===schema.gitara.config);
    assert.deepEqual(data[i].channels,[]);
    assert.equal(data[i].enabled,false);
    for(const c of schema.collections){
      assert.equal(new Set(c.fields.map(x=>x.key)).size,c.fields.length,c.id);
    }
  }
  assert.throws(()=>customSite(['Gitara']));
});
test('Prices, bulk, variations and stock display',()=>{
  const p={price:150000,minimum:2,bulkMin:5,bulkPrice:100000,salePrice:135000,stock:10};
  assert.equal(quote(p,3).total,405000);
  assert.equal(quote(p,5).total,500000);
  assert.equal(quote(p,2,{price:120000,weight:500},[{price:10000}]).total,260000);
  for(const n of [0,1,1.1,11])assert.throws(()=>quote(p,n));
  assert.throws(()=>quote(p,3,{stock:0}));
  assert.throws(()=>quote({...p,status:'Habis'},3));
  assert.equal(quote({price:0},1).total,0);
});
test('Messages preserve newlines, encode user values once and reject unsafe links',()=>{
  const text=message({template:'{items}\n{fields}\n{weight}'},[quote({title:'Kopi',price:8000,weight:200},2)],[['Catatan','A & B? # {total}']]);
  assert.ok(text.endsWith('A & B? # {total}\nBerat: 400 g'));
  const link=destination({type:'WhatsApp',target:'+62 812 1234 5678'},text);
  assert.equal(new URL(link).searchParams.get('text'),text);
  assert.equal(new URL(destination({type:'Email',target:'demo@example.org'},text)).searchParams.get('body'),text);
  for(const target of ['javascript:alert(0)','data:text/html,1','http://x','https://a:b@example.org'])assert.equal(destination({target}),'');
  assert.equal(destination({target:'https://example.org',hidden:true}),'');
});
test('Hours cross midnight and catalog filters ignore case',()=>{
  const loc={zone:'Asia/Jakarta',hours:[{day:'Senin',open:'21:00',close:'02:00'}]};
  assert.equal(openNow(loc,new Date('2026-01-05T18:30:00Z')),true);
  assert.equal(openNow(loc,new Date('2026-01-05T19:30:00Z')),false);
  assert.equal(search([{title:'Pakan Koi'}],'KOI').length,1);
});

import {resolveSchema,visibleData,withFeatures} from './gitara-forms.js';
const getSchema=(id,flags)=>({...starters.find(p=>p.id===id).schema,features:flags});
const fields=(schema,id)=>resolveSchema(schema).collections.find(c=>c.id===id)?.fields.map(f=>f.key)??[];
test('Legacy schemas stay intact. New sites can toggle any collection independently',()=>{
  for(const p of starters){
    assert.equal(resolveSchema(p.schema),p.schema);
    const {schema}=withFeatures(p);
    assert.deepEqual(resolveSchema(schema).collections.map(c=>c.id),p.schema.collections.map(c=>c.id));
    for(const col of schema.collections){
      const switched={...schema,features:{...schema.features,[col.id]:false}};
      assert.deepEqual(fields(switched,col.id),[]);
      assert.equal(visibleData(switched,col.id,[]),undefined);
      assert.ok(fields(schema,col.id).length);
    }
  }
});
test('Filtering stock, bulk and nested fields leaves stored data intact',()=>{
  const schema=getSchema('catalog',{stock:false,price:false,'products.variants.weight':false,cart:false});
  const data=[{title:'A',stock:1,price:100,bulkPrice:50,variants:[{name:'M',price:80,weight:5,stock:0}]}];
  assert.deepEqual(visibleData(schema,'products',data),[{title:'A',variants:[{name:'M'}]}]);
  assert.equal(data[0].variants[0].stock,0);
  assert.ok(!fields(schema,'gitara').includes('cart'));
  assert.equal(resolveSchema(getSchema('catalog',{products:false})).gitara.source,'');
  assert.ok(!fields(getSchema('catalog',{products:false}),'gitara').includes('cart'));
});
test('Disabled contacts, form and reservation cannot be restored by saved values',()=>{
  const cfg={enabled:true,cart:true,reservation:true,channels:[{type:'WhatsApp',target:'62812345678'},{type:'Email',target:'a@example.org'}]};
  const schema=getSchema('restaurant',{reservation:false,whatsappOrder:false});
  const shown=visibleData(schema,'gitara',cfg);
  assert.equal(shown.reservation,undefined);
  assert.deepEqual(shown.channels,[cfg.channels[1]]);
  assert.ok(!fields(schema,'locations').includes('whatsapp'));
  assert.equal(visibleData(getSchema('restaurant',{forms:false}),'gitara',cfg).enabled,undefined);
  assert.equal(visibleData(getSchema('catalog',{contacts:false}),'gitara',cfg).channels,undefined);
});
test('File fields and custom groups can opt out without changing the original schema',()=>{
  const schema=structuredClone(getSchema('portfolio',{resume:false,network:false}));
  schema.collections.find(c=>c.id==='profile').fields.find(f=>f.key==='links').feature='network';
  assert.deepEqual(visibleData(schema,'profile',{name:'A',resume:'cv.pdf',links:[]}),{name:'A'});
  assert.throws(()=>resolveSchema({...schema,features:{resume:'false'}}),/true atau false/);
});

import {collectFields} from './studio-fields.js';
import {orderOnly} from './gitara-forms.js';
test('Booking ignores the existing order, totals, weight and order template',()=>{
  const rows=[{name:'Menu',quantity:2,total:38000,weight:200}];
  const cfg={name:'Demo',template:'Pesan menu\n{items}\nTotal: {total}\n{weight}'};
  const result=message(cfg,rows,[['Jam','18:30']],{reservation:true,branch:'Jombang'});
  assert.equal(result,'Halo Demo,\nPermintaan reservasi\nCabang: Jombang\nJam: 18:30');
  assert.match(message(cfg,rows,[]),/38\.000/);
  assert.equal(orderOnly({label:'Metode pesanan'}),true);
  assert.equal(orderOnly({label:'Layanan',type:'select',options:'Takeaway, Dine-in'}),true);
  assert.equal(orderOnly({label:'Pilihan meja',type:'select',options:'Indoor, Outdoor'}),false);
});
test('Single and list edits skip missing empty defaults while keeping explicit edits',()=>{
  const base={category:'A',stock:8,active:true,notes:'clear',hidden:0,optional:null};
  const values={category:'B',photos:'[]',link:'',sku:'',minimum:'""',status:'""',featured:'false',brand:'',weight:'""',specs:'[]',active:'false',notes:'',optional:'',price:'0'};
  const fields=Object.keys(values).map(key=>({key,type:key==='photos'?'gallery':'text'}));
  const controls=fields.map(({key})=>({dataset:{field:key},value:values[key],hasAttribute:()=>['active','featured','specs','minimum','status','weight','price'].includes(key)}));
  assert.deepEqual(collectFields({querySelectorAll:()=>controls},fields,base),{...base,category:'B',active:false,notes:'',price:0});
  assert.equal(base.category,'A');
});

import {annualSaving,perKg} from './gitara-forms.js';
test('Annual comparisons and price per kg handle discounts and missing values',()=>{
  assert.equal(annualSaving(125000,1200000),20);
  assert.equal(annualSaving(125000,''),0);
  assert.equal(annualSaving(100,1500),0);
  assert.equal(annualSaving(0,0),0);
  const p={price:95000,weight:500,bulkMin:5,bulkPrice:80000};
  assert.equal(perKg(quote(p,1)),190000);
  assert.equal(perKg(quote(p,5)),160000);
  assert.equal(perKg(quote(p,1,{weight:1000,price:150000})),150000);
  assert.equal(perKg(quote({price:9000},1)),null);
});
test('New preset extensions are opt-in for existing schemas and respect individual flags',()=>{
  for(const p of [...starters,customSite(['Agenda','Galeri'])]){
    const {schema}=withFeatures(p);
    assert.equal(p.schema.gitara.showcase,undefined);
    const id=schema.gitara.showcase||schema.gitara.source;
    assert.ok(id);
    const col=schema.collections.find(c=>c.id===id);
    assert.equal(new Set(col.fields.map(f=>f.key)).size,col.fields.length);
    if(schema.gitara.showcase){
      assert.equal(resolveSchema({...schema,features:{showcase:false}}).gitara.showcase,undefined);
      assert.equal(resolveSchema({...schema,features:{[id]:false}}).gitara.showcase,undefined);
    }
    for(const key of Object.keys(schema.features).filter(k=>k.startsWith(id+'.'))){
      const name=key.slice(id.length+1);
      assert.ok(fields(schema,id).includes(name));
      assert.ok(!fields({...schema,features:{[key]:false}},id).includes(name));
    }
  }
});
