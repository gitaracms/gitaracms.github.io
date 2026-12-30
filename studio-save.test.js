import {test} from 'node:test'
import assert from 'node:assert/strict'
import {saveContent} from './studio-save.js'

const path = 'src/content/data/works.json'
const media = 'public/images/works/demo.png'
const pending = {[media]:{file:new File(['test'],'demo.png')}}
const noop = ()=>{}
function fixture(t, conflict=false) {
  const calls = []
  const cms = {apiBase:'https://example.test', owner:'demo', repo:'portfolio', branch:'main',
    shaCache:new Map([[path,'old']]), _headers:()=>({})}
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    const body = options.body && JSON.parse(options.body)
    calls.push({url,method:options.method,body})
    if(url.includes('/commits/main'))return Response.json({sha:'parent',commit:{tree:{sha:'base'}}})
    if(url.includes('/contents/public/'))return Response.json({}, {status:404})
    if(url.includes('/contents/'))return Response.json({sha:'old'})
    if(options.method==='PATCH' && conflict)return Response.json({}, {status:422})
    return Response.json({sha:url.split('/').pop()})
  })
  return {cms,calls}
}
test('media and nested content share a single branch update',async t=>{
  const {cms,calls} = fixture(t)
  const result = await saveContent(cms,path,JSON.stringify([media]),pending,noop)
  assert.equal(result.commit.sha,'commits')
  assert.equal(cms.shaCache.get(path),'blobs')
  assert.deepEqual(calls.filter(c=>c.method==='PATCH').map(c=>c.body),[{sha:'commits',force:false}])
  assert.deepEqual(calls.find(c=>c.url.endsWith('/trees')).body.tree.map(x=>x.path),[media,path])
})
test('concurrent branch edit leaves pending media and old content version intact',async t=>{
  const {cms} = fixture(t,true)
  await assert.rejects(saveContent(cms,path,media,pending,noop),/409/)
  assert.equal(cms.shaCache.get(path),'old')
  assert.ok(pending[media])
})
test('unreferenced media does not change the single-file save path', async ()=>{
  const result = await saveContent({saveText:(...args)=>args},path,'[]',pending,noop)
  assert.deepEqual(result,[path,'[]'])
})
test('page save checks all revisions and advances the branch once',async t=>{
  const {cms,calls}=fixture(t)
  const about='src/content/data/about.json'
  cms.shaCache.set(about,'old')
  await saveContent(cms,path,'[]',pending,noop,[[about,JSON.stringify({image:media})]])
  assert.deepEqual(calls.find(x=>x.url.endsWith('/trees')).body.tree.map(x=>x.path),[media,path,about])
  assert.equal(calls.filter(x=>x.method==='PATCH').length,1)
  assert.equal(cms.shaCache.get(about),'blobs')
})
test('one stale section prevents all page writes',async t=>{
  const {cms,calls}=fixture(t)
  cms.shaCache.set('about.json','stale')
  await assert.rejects(saveContent(cms,path,'[]',{},noop,[['about.json','{}']]),/409/)
  assert.ok(calls.every(x=>x.method==='GET'))
  assert.equal(cms.shaCache.get(path),'old')
})
