import {test} from 'node:test'
import assert from 'node:assert/strict'
import {inspectRuns} from './studio-ci.js'

const pages = {id:1,head_sha:'new',status:'completed',conclusion:'success'}
const check = (workflow_runs,seen=new Set()) => inspectRuns({workflow_runs,total_count:workflow_runs.length},'new',seen)

test('CI waits for the saved commit and every observed workflow',()=>{
  const seen = new Set()
  assert.equal(check([],seen).complete,false)
  assert.equal(check([{...pages,head_sha:'old'}],seen).complete,false)
  assert.equal(check([pages,{...pages,id:2,status:'queued',conclusion:null}],seen).complete,false)
  assert.equal(check([pages],seen).complete,false)
  assert.equal(check([pages,{...pages,id:2}],seen).success,true)
})

test('CI distinguishes terminal results from successful publication',()=>{
  for(const conclusion of ['failure','skipped','cancelled','timed_out','action_required']){
    const result = check([pages,{...pages,id:2,conclusion}])
    assert.equal(result.complete,true)
    assert.equal(result.success,false)
  }
})
