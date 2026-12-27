import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {matchesWhen,calculate} from './gitara-pages.js';
import {discover} from './gitara-sync.mjs';
import {fieldPack,expandField,validateRecord,extraTypes} from './studio-tools.js';
import {timeline} from './studio-session.js';
import {estimate,displayRows,resolveSchema,withFeatures,message} from './gitara-forms.js';
import {starters} from './core/starters.js';

test('Condition precedence and existing equality syntax',()=>{
  const row={x:1,y:2,ok:false,link:'a=b'};
  assert(matchesWhen('x=1 && y>=2 || ok',row));
  assert(matchesWhen('link=a=b',row));
  assert(!matchesWhen('x!=1 || ok && y<3',row));
  assert(!matchesWhen('missing!=1',row));
  assert(!matchesWhen('x>0 && y<2',row));
});
test('Computed controls only allow two finite numeric operands',()=>{
  assert.equal(calculate('price * qty',{price:'200',qty:3}),600);
  assert.equal(calculate('price - 20',{price:20}),0);
  assert.equal(calculate('1 / 0',{}),'');
  assert.equal(calculate('a * 3',{a:null}),'');
  assert.equal(calculate('alert(3)',{}),'');
  assert.equal(calculate('0.1 + 0.2',{}),0.3);
});
test('Sync records computed expressions, rejects missing conditions',()=>{
  const s='<span data-gitara="qty" data-gitara-value="2"></span><span data-gitara="total" data-gitara-if="qty>=1 &amp;&amp; qty&lt;9" data-gitara-type="computed" data-gitara-formula="qty * 2"></span>';
  assert.equal(discover(s,'index.html').col.fields[1].formula,'qty * 2');
  assert.throws(()=>discover(s.replace('qty&lt;','price&lt;'),'index.html'),/kondisi/);
});
test('Templates and transfer keep structure without transferring paths or credentials',()=>{
  const f=expandField({key:'modules',type:'nestedRepeater',pat:'ignore',folder:'../'});
  const [copy]=fieldPack([f],['text','repeater',...extraTypes]);
  assert.equal(copy.fields[1].fields[0].key,'title');
  assert(!copy.pat&&!copy.folder);
  assert.throws(()=>fieldPack([{key:'constructor',type:'text'}],['text']));
  assert(validateRecord([expandField({key:'loc',type:'location'})],{loc:[{latitude:-95}]}));
  assert(validateRecord([{type:'percentage',key:'tax'}],{tax:120}));
});
test('Undo, redo, bounded memory and new edit after undo',()=>{
  const h=timeline([{a:1}]);
  h.record([{a:2}]);assert(h.back);
  assert.equal(h.move(-1)[0].a,1);assert(!h.dirty);
  assert.equal(h.move(1)[0].a,2);
  h.move(-1);h.record([{a:3}]);assert(!h.forward);
  for(let i=4;i<=90;i++)h.record([{a:i}]);
  for(let i=0;i<50;i++)h.move(-1);
  assert(!h.dirty);assert(!h.back);
});
test('Delivery and fees match displayed total and stay out of reservations',()=>{
  const cfg={taxRate:10,serviceRate:5},rows=[{name:'Tea',quantity:1,total:5000,weight:1001}],shipping={area:'Surabaya',fee:10000,perKg:2000};
  assert.deepEqual(estimate(rows,cfg,shipping),{subtotal:5000,tax:500,service:250,delivery:14000,total:19750});
  assert.match(message(cfg,rows,[],{shipping}),/19\.750/);
  assert.doesNotMatch(message(cfg,rows,[],{shipping,reservation:true}),/Ongkir|Layanan/);
});
test('Inactive price, forms and dependencies do not surface in Studio',()=>{
  const {schema}=withFeatures(starters.find(x=>x.id==='restaurant'));
  const copy=structuredClone(schema);
  const visible=resolveSchema({...schema,features:{...schema.features,forms:false,price:false,locations:false}});
  const keys=visible.collections.flatMap(c=>c.fields.map(f=>f.key));
  for(const k of ['shipping','taxRate','serviceRate','outlets','branchPrices','tableNumber'])assert(!keys.includes(k),k);
  assert.deepEqual(schema,copy);
});
test('Menu time and scheduled discounts are non-destructive',()=>{
  const now=new Date('2026-01-05T03:00:00Z');
  const menu=[{zone:'Asia/Jakarta',hours:[{day:'Senin',open:'09:00',close:'10:00'}]}];
  assert.equal(displayRows('menu',menu,now).length,0);
  const items=[{discountEnd:'2020-01-01',salePrice:10}];
  assert.equal(displayRows('products',items,now)[0].salePrice,null);
  assert.equal(items[0].salePrice,10);
});
test('Blog RSS excludes drafts and future articles, escapes XML',t=>{
  const root=mkdtempSync(join(tmpdir(),'gitara-blog-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const run=(cmd,...args)=>execFileSync(process.execPath,['gitara.mjs',cmd,root,...args]);
  run('init','--preset','blog');
  writeFileSync(join(root,'data/articles.json'),JSON.stringify([{title:'A & B',slug:'a'},{title:'hidden',publication:'Draf'},{title:'future',publication:'Terjadwal',publishOn:'2999-01-01'}]));
  run('rss','--site','https://example.org/');
  const xml=readFileSync(join(root,'rss.xml'),'utf8');
  assert.match(xml,/A &amp; B/);assert.doesNotMatch(xml,/hidden|future/);
});
