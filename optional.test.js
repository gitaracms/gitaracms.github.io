import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,writeFileSync,rmSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {starters,customSite} from './core/starters.js'
import {withFeatures,resolveSchema,visibleData,extendOptional,localeLinks,tuition} from './gitara-forms.js'
import {fieldPack} from './studio-tools.js'

for(const preset of [...starters,customSite(['Agenda','Galeri'])])test(preset.id+' extensions stay hidden until selected',()=>{
  const {schema}=withFeatures(preset)
  const keys=Object.keys(schema.features).filter(k=>k.startsWith('opt.'))
  assert.equal(keys.length,2)
  for(const k of keys){
    const [,id,name]=k.split('.')
    const fields=()=>resolveSchema(schema).collections.find(c=>c.id===id).fields.map(f=>f.key)
    assert.equal(schema.features[k],false)
    assert(!fields().includes(name))
    schema.features[k]=true
    assert(fields().includes(name))
    schema.features[k]=false
    assert(!fields().includes(name))
  }
  assert.deepEqual(extendOptional(schema),[])
})
test('language selector matches exact route and ignores unsafe destinations',()=>{
  const base='https://example.org/'
  const links=[{lang:'id',url:'/'},{lang:'en-US',url:'/en/'},{lang:'fr',url:'javascript:void(0)'},{lang:'x"]',url:'/'}]
  const page=localeLinks(links,base,base+'en/?from=test')
  assert.equal(page.active.lang,'en-US')
  assert.equal(page.links.length,2)
  assert.equal(localeLinks(links,base,base+'other'),null)
})
test('one-time tuition, monthly fees, and pricing visibility',()=>{
  assert.equal(tuition([{amount:1000},{amount:200,monthly:true}],6),2200)
  const {schema}=withFeatures(starters.find(p=>p.id==='catalog'))
  schema.features['opt.products.marketOffers']=true
  schema.features.price=false
  const row={marketOffers:[{amount:50,name:'A'}]}
  assert.deepEqual(visibleData(schema,'products',[row])[0].marketOffers,[{name:'A'}])
  assert.equal(row.marketOffers[0].amount,50)
})
test('reusable templates copy field declarations without data or paths',()=>{
  const field={key:'group',type:'repeater',label:'Group',optIn:'opt.demo',fields:[{key:'title',type:'text',label:'Title'}]}
  const copy=fieldPack([{...field,folder:'ignored',value:'ignored'}],['repeater','text'])
  assert.deepEqual(copy,[field])
  assert.notEqual(copy[0].fields,field.fields)
})
test('upgrade skips custom code, backs up schema and is idempotent',t=>{
  const root=mkdtempSync(join(tmpdir(),'gitara-upgrade-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const run=(cmd,...args)=>execFileSync(process.execPath,['gitara.mjs',cmd,root,...args],{encoding:'utf8',stdio:'pipe'})
  run('init','--preset','education')
  const file=join(root,'data/schema.json'),preview=join(root,'preview.js')
  const old=JSON.parse(readFileSync(file))
  for(const c of old.collections)c.fields=c.fields.filter(f=>!f.optIn)
  for(const flag in old.features)if(flag.startsWith('opt.'))delete old.features[flag]
  old.custom={untouched:true}
  const raw=JSON.stringify(old)
  writeFileSync(file,raw);writeFileSync(preview,'//custom')
  run('upgrade','--dry-run')
  assert.equal(readFileSync(file,'utf8'),raw)
  assert(!existsSync(file+'.pre-upgrade.bak'))
  run('upgrade')
  assert.equal(readFileSync(file+'.pre-upgrade.bak','utf8'),raw)
  const next=JSON.parse(readFileSync(file))
  assert.deepEqual(next.custom,old.custom)
  assert.equal(next.features['opt.programs.studyCosts'],false)
  assert.equal(readFileSync(preview,'utf8'),'//custom')
  assert.match(run('upgrade'),/Tidak ada perubahan/)
})
