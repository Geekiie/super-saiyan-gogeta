import {test} from 'node:test'
import assert from 'node:assert/strict'
import {setTimeout as delay} from 'node:timers/promises'
import {chart} from '../game/haven/bellhart.js'
import {arrangeFive} from '../game/haven/bellhartFive.js'
import {official,play} from './keeper-fixture.js'
import {handleHaven} from './haven.js'
import {discardRecovery,recoveryDeadline,suspendDuet} from './haven-reconnect.js'

// Re-create the sockets, replay buffers and room state from serialized data
// after every step. Both seats deliberately have the same consent counter.
const descriptor = slot => ({...official, keys:slot ? 5 : 4})
const socket = slot => ({
  state:{slot,world:'haven'},inbox:[],
  serializeAttachment(value) {this.state=structuredClone(value)},
  deserializeAttachment() {return structuredClone(this.state)}
})
function room() {
  const rows = new Map()
  const storage = {kv:{
    get:k=>structuredClone(rows.get(k)),delete:k=>rows.delete(k),put:(k,v)=>rows.set(k,structuredClone(v))
  },setAlarm(t){storage.alarm=t}}
  const seats = [socket(0),socket(1)]
  const message = (ws,m) => ws.inbox.push(JSON.parse(JSON.stringify(m)))
  let now=100000, start
  function send(slot, op, fields={}) {
    const ws = seats[slot], packet = JSON.stringify({type:'haven',op,token:1,...fields})
    assert.ok(Buffer.byteLength(packet)<=512)
    handleHaven(ws, ws.deserializeAttachment(), seats[1-slot], JSON.parse(packet), now, message, storage)
  }
  const keys=[]
  function begin(opt=[1,1],practice=false) {
    for(const slot of [0,1])send(slot,'ready',{reconnect:opt[slot],...(practice?{practice:1}:{chart:descriptor(slot)})})
    if(practice)for(const slot of [0,1])send(slot,'proof',{proof:'a'.repeat(64),keys:4,duration:66000,count:80})
    for(const [slot,ws] of seats.entries()){
      const last=ws.inbox.at(-1)
      assert.equal(last.op,'start')
      keys[slot]=last.resumeKey
      start=last.start
      ws.inbox=[]
    }
    now=start+2000
  }
  function drop(slot, simultaneous=false) {
    const partner=simultaneous?undefined:seats[1-slot]?.state
    const until=suspendDuet(storage,seats[slot].state,partner,now)
    if(partner){
      delete partner.haven
      delete partner.confirmedResume
    }
    seats[slot]=null
    return until
  }
  return {rows,storage,seats,send,begin,keys,drop,join:i=>seats[i]=socket(i),
    resume:i=>send(i,'resume',{resumeKey:keys[i]}),at:ms=>now=start+ms,
    get start(){return start},get until(){return recoveryDeadline(storage,now)}}
}

test('only two opted-in official seats get unique resume capabilities, valid after count-in',()=>{
  for(const opt of [[1,0],[0,1],[true,1],[1,'1']]){
    const r=room()
    r.begin(opt)
    assert.deepEqual(r.keys,[undefined,undefined])
    assert.equal(r.drop(0),undefined)
  }
  const rehearsal=room()
  rehearsal.begin([1,1],true)
  assert.deepEqual(rehearsal.keys,[undefined,undefined])
  assert.equal(rehearsal.drop(0),undefined)
  const r=room()
  r.begin()
  assert.ok(r.keys.every(k=>/^[a-f0-9]{32}$/.test(k)))
  assert.ok(r.keys[0]!==r.keys[1])
  r.at(-1)
  assert.equal(r.drop(1),undefined)
  r.join(1)
  r.resume(1)
  assert.equal(r.seats[1].inbox.pop().reason,'expired')
})

test('wrong key, switched seat, stale token and replacement socket cannot claim, cancel or overwrite a duet',()=>{
  const r=room()
  r.begin()
  r.drop(0)
  r.join(0)
  const [a,b]=r.seats
  for(const fields of [{},{resumeKey:'b'.repeat(32)},{resumeKey:r.keys[1]},{resumeKey:r.keys[0],token:2}]){
    r.send(0,'resume',fields)
    assert.equal(a.inbox.pop().reason,'expired')
    r.send(0,'cancel',fields)
    assert.ok(r.until)
  }
  r.send(0,'ready',{chart:official})
  assert.equal(a.inbox.pop().reason,'busy')
  assert.equal(b.inbox.length,0)
  r.resume(0)
  r.resume(0)
  assert.equal(a.inbox.length,0)
  assert.equal(a.state.haven,undefined)
  r.drop(0)
  r.join(0)
  r.resume(1)
  assert.equal(b.state.haven,undefined)
  r.resume(0)
  for(const ws of r.seats){
    assert.equal(ws.state.haven.start,r.start)
    assert.equal(ws.inbox.pop().offset,-1)
  }
  r.resume(1)
  assert.equal(b.inbox.length,0)
  assert.equal(r.rows.size,0)
})

test('both close orders preserve seen notes and sequence numbers across repeated simultaneous loss',()=>{
  for(const first of [0,1]){
    const r=room()
    r.begin()
    const hit={index:0,lane:chart.notes[0].lane,grade:'perfect',phase:'tap',combo:1,defense:false}
    r.send(0,'strike',{seq:7,event:hit})
    assert.deepEqual(r.seats[1].inbox.pop().event,hit)
    for(const simultaneous of [true,false]){
      const serial=structuredClone(r.seats.map(ws=>ws.state.haven))
      const until=r.drop(first,simultaneous)
      assert.equal(until,r.start+14000)
      assert.equal(r.drop(1-first,simultaneous),until)
      for(const i of [0,1])r.join(i)
      for(const i of [first,1-first])r.resume(i)
      // Compare the full attachment without dumping a capability on failure.
      assert.ok(JSON.stringify(r.seats.map(ws=>ws.state.haven))===JSON.stringify(serial))
      for(const ws of r.seats)assert.deepEqual(ws.inbox.pop(),{
        type:'haven',op:'resumed',token:1,start:r.start,offset:-1
      })
    }
    r.send(0,'strike',{seq:8,event:hit})
    assert.equal(r.seats[1].inbox.length,0)
    assert.equal(r.seats[0].state.haven.seq,7)
  }
})

function packets(part){
  const {inputs,...meta}=play(part)
  const edges=inputs.map(([ms,lane,down])=>(Math.round(ms*1000)+6000000)*(part.keys===5?16:8)+lane*2+down)
  const chunks=[['submit',{total:edges.length,meta}]]
  for(let i=0;i<edges.length;i+=32)chunks.push(['edges',{offset:i,edges:edges.slice(i,i+32)}])
  return chunks
}
test('partial and complete journals restore independently, with no new upload or duplicated verdict',()=>{
  const r=room()
  r.begin()
  r.at(chart.finalImpact+250)
  const a=packets(chart),b=packets(arrangeFive(chart))
  for(const m of a)r.send(0,...m)
  r.send(1,...b.shift())
  r.send(1,...b.shift())
  const expires=r.start+chart.duration
  assert.equal(r.drop(1),expires)
  r.join(1)
  r.resume(0)
  r.resume(1)
  assert.equal(r.seats[0].inbox.pop().offset,a[0][1].total)
  assert.equal(r.seats[1].inbox.pop().offset,32)
  assert.equal(r.storage.alarm,expires)
  for(const m of b)r.send(1,...m)
  const verdicts=r.seats.map(ws=>ws.inbox.pop())
  assert.equal(r.rows.size,1)
  assert.ok(!JSON.stringify([...r.rows.values()]).includes('edges'))
  assert.equal(verdicts[0].result.partner.keys,5)
  for(const [slot,reply] of verdicts.entries()){
    assert.ok(reply.result.verified && reply.result.victory)
    assert.equal(reply.result.personal.score,1000000)
    assert.equal(r.drop(slot),expires)
    r.join(slot)
    r.send(slot,'resume',{resumeKey:r.keys[1-slot]})
    assert.equal(r.seats[slot].inbox.pop().reason,'expired')
    r.resume(slot)
    assert.deepEqual(r.seats[slot].inbox.pop(),reply)
  }
  const previous=r.keys[0]
  r.begin()
  assert.equal(r.rows.size,0)
  r.drop(0)
  r.join(0)
  r.send(0,'resume',{resumeKey:previous})
  assert.equal(r.seats[0].inbox.pop().reason,'expired')
})

test('expiry, world changes and authenticated withdrawal delete grace and pending inputs',()=>{
  for(const end of ['expiry','cancel','world']){
    const r=room()
    r.begin()
    r.at(chart.finalImpact)
    r.send(0,...packets(chart)[0])
    r.drop(1)
    r.join(1)
    r.resume(0)
    assert.equal(r.rows.size,2)
    if(end==='expiry')r.at(chart.duration)
    else if(end==='cancel')r.send(1,'cancel',{resumeKey:r.keys[1]})
    else discardRecovery(r.storage)
    r.resume(1)
    assert.equal(r.seats[1].inbox.pop().reason,'expired')
    assert.equal(r.rows.size,0)
    assert.equal(r.until,undefined)
  }
  const r=room()
  r.begin()
  r.drop(1)
  r.at(13999)
  r.join(1)
  r.resume(1)
  assert.equal(r.drop(1),r.start+14000)
  r.join(1)
  r.at(14000)
  r.resume(0)
  assert.equal(r.seats[0].inbox.pop().reason,'expired')
  assert.equal(r.rows.size,0)
})

test('SQLite Battle Worker continues the same mixed duet after one socket drops, then both',async t=>{
  const {build}=await import('esbuild')
  const {Miniflare,convertV4MiniflareOptions}=await import('miniflare')
  const {outputFiles}=await build({
    entryPoints:['server/battle.js'],format:'esm',bundle:true,write:false,external:['cloudflare:*']
  })
  const worker=new Miniflare(convertV4MiniflareOptions({
    host:'127.0.0.1',port:0,workers:[{
      script:outputFiles[0].text,modules:true,compatibilityDate:'2026-12-10',
      durableObjects:{BATTLES:{className:'Battle',useSQLite:true}}
    }]
  }))
  const sockets=[]
  t.after(async()=>{
    for(const ws of sockets)ws.close()
    await worker.dispose()
  })
  const url=await worker.ready
  async function until(check){
    const deadline=performance.now()+4000
    while(!check() && performance.now()<deadline)await delay(10)
    assert.ok(check(),'Timed out waiting for '+check)
  }
  async function connect(slot,attempt=0){
    const ws=new WebSocket('ws://127.0.0.1:'+url.port+'/v1/REJOIN/'+slot)
    sockets.push(ws)
    const client={ws,count:0,events:[],
      send(op,fields={}){ws.send(JSON.stringify({type:'haven',op,token:1,...fields}))}}
    ws.onmessage=({data})=>{
      const packet=JSON.parse(data)
      if(packet.type==='ready')Object.assign(client,{connected:true,paired:packet.peer})
      if(packet.type==='peer')client.paired=packet.online
      if(packet.type==='world')client.world=packet.world
      if(packet.op==='start')client.start=packet
      if(packet.op==='resumed'){
        client.count++
        client.at=packet.start
        client.offset=packet.offset
      }
      if(packet.op==='strike')client.events.push(packet.event)
      if(packet.op==='reject')client.reason=packet.reason
    }
    ws.onerror=()=>client.busy=true
    await until(()=>client.connected||client.busy)
    if(client.busy && attempt<8){
      await delay(75)
      return connect(slot,attempt+1)
    }
    assert.ok(client.connected)
    return client
  }
  let a=await connect(0),b=await connect(1)
  a.ws.send(JSON.stringify({type:'world',world:'haven'}))
  await until(()=>a.world==='haven'&&b.world==='haven')
  a.send('ready',{reconnect:1,chart:descriptor(0)})
  b.send('ready',{reconnect:1,chart:descriptor(1)})
  await until(()=>a.start&&b.start)
  const start=a.start.start,keys=[a.start.resumeKey,b.start.resumeKey]
  assert.ok(keys[0]&&keys[1]&&keys[0]!==keys[1])
  await delay(Math.max(0,start-Date.now()+50))
  async function reconnect(){
    await until(()=>a.world==='haven'&&b.world==='haven'&&a.paired&&b.paired)
    b.send('resume',{resumeKey:keys[0]})
    await until(()=>b.reason==='expired')
    a.send('resume',{resumeKey:keys[0]})
    b.send('resume',{resumeKey:keys[1]})
    await until(()=>a.count===1&&b.count===1)
    for(const client of [a,b]){
      assert.equal(client.at,start)
      assert.equal(client.offset,-1)
    }
  }
  b.ws.close()
  await until(()=>!a.paired)
  b=await connect(1)
  await reconnect()
  for(const c of [a,b])c.ws.close()
  // Node's client may wait indefinitely for the final close handshake
  // while the Durable Object has already released both seats.
  await delay(75)
  b=await connect(1)
  a=await connect(0)
  await reconnect()
  const index=chart.notes.findIndex(n=>n.time>Date.now()-start+120)
  const note=chart.notes[index]
  await delay(Math.max(0,start+note.time-Date.now()))
  a.send('strike',{seq:1,event:{index,combo:1,lane:note.lane,defense:false,grade:'great'}})
  await until(()=>b.events.length)
  assert.equal(b.events[0].index,index)
  b.ws.close()
  await until(()=>!a.paired)
  for(const world of ['arena','haven']){
    a.ws.send(JSON.stringify({type:'world',world}))
    await until(()=>a.world===world)
  }
  b=await connect(1)
  b.send('resume',{resumeKey:keys[1]})
  await until(()=>b.reason==='expired')
})
