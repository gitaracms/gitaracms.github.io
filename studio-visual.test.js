import test from 'node:test'
import assert from 'node:assert/strict'
import {websiteURL} from './studio-visual.js'
import {enableGitaraVisual} from './preview.js'
const site={owner:'Demo',repo:'demo.github.io'}
test('Pages routes keep their site base',()=>{
  assert.equal(websiteURL(site).href,'https://demo.github.io/')
  assert.equal(websiteURL({...site,repo:'store'},'products/').pathname,'/store/products/')
  assert.equal(websiteURL({...site,liveUrl:'https://example.org'},'/about').host,'example.org')
})
test('reject unsafe draft destinations',()=>{
  for(const route of ['//other.example','http://demo.github.io','javascript:void(0)','https://me@demo.github.io'])
    assert.equal(websiteURL(site,route),null)
})
test('ordinary visitors get no visual bridge',()=>{
  const page={}
  globalThis.window=globalThis.parent=page
  try{enableGitaraVisual();assert.deepEqual(page,{})}
  finally{delete globalThis.window;delete globalThis.parent}
})

import {defaultLayout,moveLayout,validateLayout,resolveLayout} from './preview.js'
const config={enabled:true,sections:[
  {id:'hero',locked:true},
  {id:'work',movable:true,sortable:true,group:'photo',items:[
    {id:'a',locked:true},{id:'b',targets:['photos'],animation:'inherit'}]},
  {id:'photos',movable:true,sortable:true,group:'photo',items:[]},
  {id:'end',locked:true}
]}
const at=(index,zone=null)=>({zone,index})
test('layout is opt-in and rejects duplicate and reserved IDs',()=>{
  assert.throws(()=>defaultLayout({...config,enabled:false}))
  for(const id of ['hero','__proto__','constructor','']){
    assert.throws(()=>defaultLayout({...config,sections:[...config.sections,{id}]}))
  }
})
test('section moves preserve IDs, locks and developer zones',()=>{
  const base=defaultLayout(config)
  const next=moveLayout(config,base,at(1),at(2))
  assert.deepEqual(next.sections,['hero','photos','work','end'])
  assert.deepEqual(next.items,base.items)
  assert.throws(()=>moveLayout(config,base,at(0),at(2)))
  assert.throws(()=>moveLayout(config,base,at(2),at(3)))
  const other=structuredClone(config)
  other.sections[2].zone='sidebar'
  assert.throws(()=>validateLayout(other,next))
})
test('only explicit targets in compatible groups accept blocks',()=>{
  const base=defaultLayout(config)
  const transfer=c=>moveLayout(c,base,at(1,'work'),at(0,'photos'))
  const next=transfer(config)
  assert.deepEqual(next.items.photos,['b'])
  assert.deepEqual(moveLayout(config,next,at(0,'photos'),at(1,'work')),base)
  assert.throws(()=>moveLayout(config,base,at(1,'work'),at(0,'work')))
  assert.throws(()=>moveLayout(config,base,at(1,'work'),at(0)))
  for(const change of [c=>c.sections[2].group='post',c=>c.sections[1].items[1].targets=[],c=>c.sections[1].items[1].animation='locked']){
    const other=structuredClone(config);change(other);assert.throws(()=>transfer(other))
  }
})
test('missing, duplicate or unknown content falls back without modifying the source',()=>{
  const base=defaultLayout(config)
  for(const work of [['a'],['a','b','b'],['a','fake']]){
    const invalid={...base,items:{...base.items,work}}
    assert.throws(()=>validateLayout(config,invalid))
    assert.deepEqual(resolveLayout(config,invalid),base)
    assert.deepEqual(invalid.items.work,work)
  }
})
