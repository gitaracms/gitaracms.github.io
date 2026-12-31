import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,writeFileSync,rmSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {starters} from './core/starters.js'
import {withFeatures,resolveSchema,visibleData,optionalFlags} from './gitara-forms.js'
import {inspect} from './compat.mjs'
import {bridgeInfo} from './studio-visual.js'

for(const preset of starters)test(preset.id+' preserves legacy defaults and explicit opt-ins',()=>{
  const old=structuredClone(preset.schema)
  const schema=withFeatures(preset).schema
  assert.deepEqual(preset.schema,old)
  assert.equal(schema.gitaraIntegration.version,'1.0.0')
  const baseline=inspect(schema)
  const col=schema.collections[0]
  col.fields.push({key:'extraTest',optIn:'extraFlag',type:'text'})
  const row={extraTest:'keep'}
  const value=()=>col.type==='list'?visibleData(schema,col.id,[row])[0]:visibleData(schema,col.id,row)
  assert.equal(optionalFlags(schema).extraFlag,false)
  assert.equal(value().extraTest,undefined)
  schema.features.extraFlag=true
  assert.equal(value().extraTest,'keep')
  schema.features.extraFlag=false
  assert.equal(value().extraTest,undefined)
  assert.deepEqual(inspect(schema),baseline)
  assert.equal(row.extraTest,'keep')
})
test('unversioned schema, nested fields and optional collections',()=>{
  const schema={collections:[{id:'a',file:'a.json',fields:[{key:'items',type:'repeater',fields:[{key:'a'},{key:'b',optIn:'bonus'}]}]},{id:'b',optIn:'bonus',file:'b.json',fields:[{key:'title'}]}]}
  assert.deepEqual(inspect(schema),['a'])
  assert.deepEqual(visibleData(schema,'a',{items:[{a:1,b:2}]}),{items:[{a:1}]})
  schema.features={bonus:true}
  assert.deepEqual(inspect(schema),['a','b'])
  assert.throws(()=>inspect({...schema,collections:[schema.collections[0],schema.collections[0]]}))
  assert.equal(resolveSchema(schema).collections.length,2)
})
test('old bridge, explicit capabilities and unknown protocol',()=>{
  assert.equal(bridgeInfo({}),'Visual kompatibel')
  assert.equal(bridgeInfo({bridgeVersion:2,capabilities:['image','unknown']}),'Visual v2 · gambar')
  assert.equal(bridgeInfo({bridgeVersion:3}),null)
})
test('CLI migration is optional, creates a backup and never merges preset fields',t=>{
  const dir=mkdtempSync(join(tmpdir(),'gitara-compat-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const run=(cmd,...args)=>execFileSync(process.execPath,['gitara.mjs',cmd,dir,...args],{encoding:'utf8',stdio:'pipe'})
  run('init','--preset','portfolio')
  const path=join(dir,'data/schema.json'),backup=path+'.pre-gitara.bak'
  const old=JSON.parse(readFileSync(path))
  delete old.gitaraIntegration
  old.extra={myField:42}
  const raw=JSON.stringify(old)
  writeFileSync(path,raw)
  run('validate');run('doctor');run('migrate','--dry-run')
  assert.equal(readFileSync(path,'utf8'),raw)
  assert.equal(existsSync(backup),false)
  run('migrate')
  const migrated=readFileSync(path,'utf8')
  assert.deepEqual(JSON.parse(migrated),{...old,gitaraIntegration:{version:'1.0.0'}})
  assert.equal(readFileSync(backup,'utf8'),raw)
  run('migrate')
  assert.equal(readFileSync(path,'utf8'),migrated)
  writeFileSync(path,JSON.stringify({...old,version:'2.0'}))
  assert.throws(()=>run('migrate','--dry-run'))
  assert.equal(JSON.parse(readFileSync(path)).version,'2.0')
})
