import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createEnsemble} from '../game/haven/ensemble.js'
import {chart} from '../game/haven/bellhart.js'
import {createJudge} from '../game/haven/timing.js'

const key='2a'.repeat(16)
const epoch=1_800_000_000_000
const event={index:0,lane:1,grade:'great',defense:false,combo:1,phase:'tap'}
function round({reconnect=true,resumeKey=key}={}){
  let clock=20
  const sends=[],starts=[],hits=[],verdicts=[],updates=[],cancelled=[]
  const channel={peer:true,online:true,send(m){sends.push(m);return true}}
  const state={channel}
  const opts={reconnect,now:()=>clock,start:t=>starts.push(t),peerHit:h=>hits.push(h),
    status:s=>updates.push(s),rejoined:()=>updates.push('resumed'),
    cancel:s=>cancelled.push(s),verdict:v=>verdicts.push(v)}
  let c=createEnsemble(state,opts)
  assert.ok(c.ready(chart))
  for(let i=0;i<3;i++){
    c.update()
    const {stamp}=sends.shift()
    c.receive({type:'haven',op:'pong',now:epoch+stamp,stamp})
    clock+=200
  }
  const {token,reconnect:opt}=sends.shift()
  assert.equal(opt,reconnect?1:undefined)
  const start=clock+4000
  function receive(op,data={}){
    c.receive({type:'haven',token,op,start:epoch+start,...data})
  }
  receive('start',{resumeKey,id:chart.id,version:chart.version})
  assert.deepEqual(starts,[start])
  return {
    get client(){return c},get at(){return clock-start},start,sends,hits,verdicts,starts,updates,cancelled,channel,
    seek(ms){clock=start+ms;c.update()},
    down(){channel.peer=false;c.receive({type:'peer',online:false})},
    up(){channel.peer=true;c.update()},
    remount(){const stale=c;c=createEnsemble(state,opts);stale.dispose()},
    receive
  }
}

function record(){
  const judge=createJudge(chart)
  for(const n of chart.notes){
    judge.press(n.lane,n.time)
    judge.release(n.lane,n.end??n.time+4)
  }
  judge.finish()
  return judge.replay()
}

test('An interruption hides stale strikes and the same seat rejoins on its original musical clock',()=>{
  const r=round()
  r.seek(2700)
  assert.ok(r.client.strike(event))
  r.down()
  assert.ok(r.client.reconnecting&&r.client.active)
  assert.equal(r.client.secondsLeft,12)
  r.seek(5970)
  assert.equal(r.client.secondsLeft,9)
  assert.ok(!r.client.strike(event))
  r.remount()
  r.up()
  for(let i=0;i<20;i++)r.client.update()
  const proofs=r.sends.filter(m=>m.op==='resume')
  assert.equal(proofs.length,1)
  assert.equal(proofs[0].resumeKey,key)
  r.receive('strike',{event})
  r.receive('resumed',{start:epoch,offset:-1})
  r.receive('resumed',{token:7,offset:-1})
  r.receive('resumed',{offset:0})
  assert.equal(r.hits.length,0)
  assert.ok(r.client.reconnecting)
  r.receive('resumed',{offset:-1})
  r.receive('resumed',{offset:-1})
  assert.equal(r.updates.filter(x=>x==='resumed').length,1)
  assert.ok(!r.client.reconnecting)
  assert.ok(r.client.strike(event))
  r.receive('strike',{event})
  assert.deepEqual(r.hits,[event])
  assert.deepEqual(r.sends.filter(m=>m.op==='strike').map(m=>m.seq),[1,2])
  assert.equal(r.starts.length,1)
  r.down()
  r.seek(13900)
  assert.ok(r.client.reconnecting)
  r.up()
  r.receive('resumed',{offset:-1})
  assert.equal(r.sends.filter(m=>m.op==='resume').length,2)
})

test('A disconnected finish queues a single upload through a remount',()=>{
  const r=round(),input=record()
  r.seek(chart.finalImpact-500)
  r.down()
  r.seek(chart.finalImpact+240)
  assert.ok(r.client.submit(input))
  assert.equal(r.client.submit(input),false)
  assert.ok(r.client.verifying)
  r.remount()
  r.up()
  assert.ok(!r.sends.some(m=>m.op==='submit'||m.op==='edges'))
  r.receive('resumed',{offset:-1})
  r.receive('resumed',{offset:-1})
  assert.equal(r.sends.filter(m=>m.op==='submit').length,1)
  assert.equal(r.sends.flatMap(m=>m.edges??[]).length,input.inputs.length)
  for(const m of r.sends)assert.ok(Buffer.byteLength(JSON.stringify(m))<=512)
  r.receive('verdict',{result:{verified:true}})
  assert.deepEqual(r.verdicts,[{verified:true}])
  assert.ok(!r.client.active)
})

test('A partial replay resumes from the accepted offset without another header',()=>{
  const r=round(),input=record()
  r.seek(chart.finalImpact+240)
  const send=r.channel.send
  r.channel.send=m=>m.op==='edges'&&m.offset===32?false:send(m)
  assert.ok(r.client.submit(input))
  assert.ok(r.client.verifying&&r.client.reconnecting)
  r.down()
  r.channel.send=send
  r.up()
  r.receive('resumed',{offset:input.inputs.length+1})
  assert.equal(r.sends.filter(m=>m.op==='edges').length,1)
  r.receive('resumed',{offset:32})
  assert.equal(r.sends.filter(m=>m.op==='submit').length,1)
  assert.deepEqual(r.sends.filter(m=>m.op==='edges').map(m=>m.offset),[0,32,64,96,128,160])
  r.down()
  r.up()
  r.receive('resumed',{offset:input.inputs.length})
  assert.equal(r.sends.flatMap(m=>m.edges??[]).length,input.inputs.length)
  r.down()
  r.up()
  r.receive('verdict',{result:{verified:true}})
  r.receive('verdict',{result:{verified:true}})
  assert.equal(r.verdicts.length,1)
  assert.equal(r.client.reconnecting,false)
})

test('Retries never extend the 12-second grace period or the original expiry',()=>{
  const r=round()
  r.seek(2500)
  r.down()
  r.seek(9900)
  r.up()
  r.down()
  r.seek(14499)
  assert.ok(r.client.active)
  r.seek(14500)
  assert.ok(!r.client.active)
  r.up()
  r.receive('resumed',{offset:-1})
  assert.ok(!r.client.active)
  assert.equal(r.sends.filter(m=>m.op==='cancel'&&m.resumeKey===key).length,1)
  const v=round()
  v.seek(chart.finalImpact+220)
  v.down()
  assert.ok(v.client.submit(record()))
  v.seek(chart.duration)
  assert.equal(v.client.active,false)
  assert.equal(v.verdicts.length,1)
  assert.equal(v.verdicts[0].verified,false)
})

test('Pre-roll, mixed client versions, bad grants and explicit cancellation cannot revive',()=>{
  const countdown=round()
  countdown.down()
  assert.equal(countdown.cancelled.length,1)
  for(const opts of [{reconnect:false},{resumeKey:null},{resumeKey:'bad'},{resumeKey:key}]){
    const r=round(opts)
    r.seek(1000)
    r.down()
    if(opts.resumeKey===key)r.client.cancel()
    r.up()
    assert.ok(!r.client.active)
    assert.equal(r.sends.filter(m=>m.op==='resume').length,0)
  }
})
