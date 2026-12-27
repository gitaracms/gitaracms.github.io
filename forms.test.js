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
