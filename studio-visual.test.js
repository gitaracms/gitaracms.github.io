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
