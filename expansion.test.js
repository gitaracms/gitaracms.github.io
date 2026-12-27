import test from 'node:test';
import assert from 'node:assert/strict';
import {starters,customSite} from './core/starters.js';
import {withFeatures,displayRows,quote,visibleData} from './gitara-forms.js';
import {validateRecord,relations} from './studio-tools.js';

test('Nine presets add optional fields without mutating their source',()=>{
  const all=[...starters.filter(x=>x.id!=="custom"),customSite(['Halaman'])];
  assert.equal(all.length,9);
  for(const preset of all){
    const before=structuredClone(preset);
    const {schema}=withFeatures(preset);
    const col=schema.collections.find(c=>c.id===(schema.gitara.source||schema.gitara.showcase));
    const k=({portfolio:'impact',landing:'promo',company:'coverage',catalog:'tiers',restaurant:'spice',blog:'series',docs:'notice',education:'syllabus',custom:'highlights'})[preset.id];
    assert(col.fields.some(f=>f.key===k),preset.id);
    schema.features[col.id+'.'+k]=false;
    assert.equal(visibleData(schema,col.id,[{[k]:'off'}])[0][k],undefined);
    assert.deepEqual(preset,before);
  }
});
test('Scheduling is inclusive and retains legacy public articles',()=>{
  const today=new Date(2026,0,2);
  const rows=[{}, {publication:'Draf'},...['2026-01-02','2026-01-03',''].map(publishOn=>({publication:'Terjadwal',publishOn}))];
  assert.deepEqual(displayRows('articles',rows,today),[rows[0],rows[2]]);
  const offer={promo:'sale',promoEnd:'2026-01-01'};
  assert.equal(displayRows('pricing',[offer],today)[0].promo,'');
  assert.equal(offer.promo,'sale');
});
test('Tiered prices respect quantity, discounts and extra fees',()=>{
  const item={price:100,salePrice:95,tiers:[{qty:3,unit:90},{qty:10,unit:70}]};
  assert.equal(quote(item,2).total,190);
  assert.equal(quote(item,3).total,270);
  assert.equal(quote(item,10,null,[{price:5}]).total,750);
});
test('Inactive requirements, zero and nested minimum',()=>{
  const f=[{key:'cost',required:true,min:0,type:'number',when:'show=true'}];
  assert(!validateRecord(f,{}));
  assert(validateRecord(f,{show:true}));
  assert(!validateRecord(f,{show:true,cost:0}));
  assert(validateRecord([{key:'list',type:'repeater',fields:f}],{list:[{show:true,cost:-1}]}));
  assert(validateRecord([{key:'contact',type:'email'}],{contact:'invalid'}));
});
test('Relation uses stable IDs and omits ambiguous keys',async()=>{
  const col={fields:[{type:'relation',collection:'people'}]};
  await relations({getJSON:async()=>[{id:0,title:'A'},{id:1},{id:1},{}]},{collections:[{key:'people',type:'list',file:'people.json'}]},col);
  assert.deepEqual(col.fields[0].choices,[[0,'A']]);
});
