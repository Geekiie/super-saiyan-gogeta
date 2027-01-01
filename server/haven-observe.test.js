import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createObserver } from '../game/haven/observe.js'
import { performanceEvent } from './haven-presence.js'
import { chart } from '../game/haven/bellhart.js'
import { chart as ray } from '../game/haven/windray.js'
import * as catalog from '../game/haven/catalog.js'
import { arrange } from '../game/haven/quantum.js'
import { createJudge } from '../game/haven/timing.js'
import { setTimeout as delay } from 'node:timers/promises'

// Two independently mounted clients. Clone attachments between messages
// like a room waking from hibernation. Packet drops can target either hop.
function room() {
  let now = 300000
  const players = [0,1].map(slot=>{
    let attachment = {world:'haven',slot}
    return {
      socket:{
        serializeAttachment(value) { attachment = structuredClone(value) },
        deserializeAttachment() { return structuredClone(attachment) }
      },
      state:{channel:{online:true,peer:true}},
      sent:[], received:[], animations:[], drop:()=>false
    }
  })
  for (const [index,from] of players.entries()) {
    const to = players[1-index]
    from.transmit = msg=>{
      const json = JSON.stringify(msg)
      assert.ok(json.length<=512)
      from.sent.push(JSON.parse(json))
      if (from.drop(msg)) return true
      performanceEvent(from.socket,from.socket.deserializeAttachment(),to.socket,
        JSON.parse(json),now,(socket,packet)=>{
          assert.equal(socket,to.socket)
          assert.ok(JSON.stringify(packet).length<256)
          to.received.push(packet)
          if (!to.drop(packet)) to.view.receive(structuredClone(packet))
        })
      return true
    }
    from.state.channel.send = from.transmit
    from.mount = ()=>createObserver(from.state,{
      catalog,now:()=>now,
      begin:()=>from.animations.push('begin'),
      end:()=>from.animations.push('end'),
      strike:e=>from.animations.push(e),
      finish:(won,survived)=>from.animations.push(['finish',won,survived])
    })
    from.view = from.mount()
  }
  function advance(ms,paused=false) {
    now+=ms
    for (const [i,p] of players.entries()) p.view.update(!i&&paused ? 0 : ms/1000)
  }
  return {a:players[0],b:players[1],advance}
}

const hit = {lane:1,phase:'head',grade:'perfect',defense:true}
const pose = {type:'haven',op:'performance',run:1,seq:1,kind:'pose',weapon:'hammer',age:0,pose:'playing'}

test('Windray observers cannot mix opponents during one run or replay a stale remote finisher',()=>{
  const {a,b,advance}=room()
  const id={id:ray.id,version:ray.version}
  for(const invalid of [{...id,version:2},{id:id.id},{id:'not-windray',version:1}]){
    assert.equal(a.view.start({...invalid,weapon:'longsword'}),false)
  }
  assert.equal(a.sent.length,0)
  assert.ok(a.view.start({...id,weapon:'longsword'}))
  assert.equal(b.view.watching.id,ray.id)
  assert.equal(b.view.watching.version,ray.version)
  const packet=b.received[0]
  assert.equal(packet.kind,'scene','legacy clients must ignore unknown choreography')
  assert.equal(packet.action,'pose')
  const wrong=[{...pose,weapon:'longsword',seq:3},{...pose,kind:'strike',event:hit,seq:4},
    {...pose,kind:'stop',seq:5},{...pose,...id,version:2,seq:6}]
  for(const m of wrong){
    a.transmit(m)
    b.view.receive(m)
  }
  assert.equal(b.received.length,1)
  assert.deepEqual(b.animations,['begin'])
  assert.equal(b.view.watching.id,ray.id)
  a.view.strike(hit)
  assert.deepEqual(b.animations,['begin',hit])
  a.view=a.mount()
  b.view=b.mount()
  advance(800,true)
  assert.equal(b.view.watching.paused,true)
  assert.equal(b.view.watching.id,ray.id)
  a.view.finish(true,true,true)
  assert.equal(b.view.watching.fullCombo,true)
  const ending=b.received.at(-1)
  a.view.stop()
  a.view.start({chart})
  assert.equal(b.view.watching.id,chart.id)
  b.view.receive(ending)
  assert.equal(b.view.watching.finished,false)
  assert.ok(a.view.start({chart:ray}))
  assert.equal(b.view.watching.id,ray.id)
})

test('a full world solo broadcasts all primary attacks and one finisher for each weapon',()=>{
  for (const score of [chart,arrange(chart,{weapon:'daggers',seed:853}),arrange(chart,{weapon:'hammer',seed:217})]) {
    const {a,b,advance} = room()
    assert.equal(a.view.start({chart:score,practice:false,duet:false}),true)
    const judge = createJudge(score,{onJudge:a.view.strike})
    let time = 0
    const keys = score.notes.flatMap(n=>[[n.time,n.lane,true],[n.end??n.time+55,n.lane,false]])
    for (const [at,lane,down] of keys.sort((a,b)=>a[0]-b[0])) {
      while (time+100<at) { advance(100); time+=100 }
      if (at>time) advance(at-time)
      time=at
      if (down) judge.press(lane,at)
      else judge.release(lane,at)
    }
    const stats=judge.finish()
    assert.equal(stats.fullCombo,true)
    assert.equal(b.view.watching.weapon,score.weapon)
    assert.deepEqual(b.animations,['begin',...judge.events.map(({lane,grade,phase,defense})=>
      ({lane,grade,phase,defense}))])
    a.view.finish(true,true,true)
    advance(800)
    advance(800)
    assert.equal(b.view.watching.fullCombo,true)
    assert.equal(b.view.watching.finished,true)
    assert.deepEqual(b.animations.at(-1),['finish',true,true])
    assert.equal(b.animations.length,judge.events.length+2)
    assert.equal(a.view.strike(hit),false)
    a.view.stop()
    assert.equal(b.animations.at(-1),'end')
    assert.equal(b.view.watching,null)
    assert.equal(b.sent.length,0)
    assert.ok(JSON.stringify(a.sent).length<34000)
  }
})

test('private and practice plans never send music, location, identifiers or performance',()=>{
  for (const plan of [
    {chart,duet:true},{chart,practice:true},{chart,replay:{}},{chart,lesson:true},
    {chart,start:12000},{chart,end:21000},{chart,loop:true},{chart:{...chart,local:true}},
    {chart:{...chart,notes:chart.notes.slice(0,1)}},
    {chart:{...chart,id:'local-private',keys:7,title:'Listen',creator:'Private artist'}},
    {chart:{...chart,tutorial:true}},{weapon:'spear'},null
  ]) {
    const {a,b,advance}=room()
    assert.equal(a.view.start(plan),false)
    advance(5000)
    a.view.strike(hit)
    a.view.finish(true)
    a.view.stop()
    assert.deepEqual(a.sent,[])
    assert.equal(b.view.watching,null)
  }
})

test('performance stays live across a lost start, pause and mid-song reconnect',()=>{
  const {a,b,advance}=room()
  b.drop=()=>true
  a.view.start({weapon:'hammer'})
  advance(600)
  assert.equal(b.view.watching,null)
  b.drop=()=>false
  advance(160)
  assert.equal(b.view.watching.weapon,'hammer')
  advance(800,true)
  assert.equal(b.view.watching.paused,true)
  for(let i=0;i<8;i++)advance(750,true)
  assert.equal(b.view.watching.age,.76)
  assert.deepEqual(b.animations,['begin'])
  a.state.channel.peer=false
  b.view.receive({type:'peer',online:false})
  assert.equal(b.view.watching,null)
  advance(2000)
  a.state.channel.peer=true
  advance(100)
  assert.equal(b.view.watching.paused,false)
  assert.ok(b.view.watching.age>=2.8)
  assert.deepEqual(b.animations,['begin','end','begin'])
  b.drop=()=>true
  for(let i=0;i<28;i++) advance(100)
  assert.equal(b.view.watching,null)
  b.drop=()=>false
  advance(760)
  assert.equal(b.view.watching.weapon,'hammer')
  a.view.finish(false,true)
  assert.deepEqual(b.animations.at(-1),['finish',false,true])
  a.view.dispose()
  assert.equal(b.view.watching,null)
})

test('hot replacement preserves age and handles incoming effects exactly once',()=>{
  const {a,b,advance}=room()
  a.view.start({chart})
  advance(800)
  const old=a.view, oldPeer=b.view
  a.view=a.mount()
  b.view=b.mount()
  old.dispose()
  oldPeer.dispose()
  assert.ok(b.view.watching.age>=.8)
  old.strike(hit)
  a.view.strike(hit)
  assert.deepEqual(b.animations,['begin','begin',hit])
  assert.equal(a.sent.filter(m=>m.kind==='strike').length,1)
  assert.ok(a.sent.every(m=>m.run===1))
  b.view.start({chart,duet:true})
  assert.equal(b.view.watching,null)
  advance(900)
  a.view.strike(hit)
  assert.equal(b.animations.at(-1),'end')
  b.view.stop()
  advance(900)
  assert.equal(b.view.watching.weapon,'longsword')
  a.view.finish(false,false)
  assert.deepEqual(b.animations.at(-1),['finish',false,false])
  a.view.start({chart})
  assert.equal(b.view.watching.finished,false)
  assert.deepEqual(b.animations.slice(-2),['end','begin'])
})

test('the wire projects visual fields only, rejecting stale or foreign effects',()=>{
  const {a,b}=room()
  const extras={combo:5,score:300,private:'unknown',state:{arbitrary:true},x:43,y:0,z:6}
  a.transmit({...pose,...extras})
  assert.deepEqual(b.received,[pose])
  const packet={type:'haven',op:'performance',kind:'strike',run:1,seq:2,event:hit}
  a.transmit({...packet,...extras,event:{...hit,...extras,remote:true,time:750,index:24}})
  assert.deepEqual(b.received.at(-1),packet)
  for (const bad of [
    {...pose,seq:0},{...pose,seq:3,weapon:'spear'},{...pose,seq:3,weapon:'daggers'},
    {...pose,seq:3,age:121},{...pose,seq:3,pose:'duet'},{...pose,seq:3,age:{}},
    {...packet,seq:3,event:{...hit,lane:5}},{...packet,seq:3,event:{...hit,phase:'run'}},
    {...packet,seq:3,event:{...hit,grade:'S'}},{...packet,seq:3,event:{...hit,defense:1}},
    {...packet,seq:3,run:2},{...packet,seq:2},{...packet,kind:'stop',seq:3,run:2}
  ]) a.transmit(bad)
  assert.equal(b.received.length,2)
  a.transmit({...pose,kind:'stop',seq:4})
  a.transmit({...pose,seq:5})
  assert.equal(b.view.watching,null)
  assert.deepEqual(b.received.at(-1),{type:'haven',op:'performance',kind:'stop',seq:4,run:1})
  assert.equal(b.received.length,3)
})

test('delayed poses cannot reopen a stopped performance or replay an old strike',()=>{
  const {a,b,advance}=room()
  a.view.start({chart})
  const begin=b.received.at(-1)
  a.view.strike(hit)
  const strike=b.received.at(-1)
  b.view.receive(strike)
  assert.deepEqual(b.animations,['begin',hit])
  advance(30,true)
  assert.equal(b.view.watching.paused,true)
  advance(30)
  assert.equal(b.view.watching.paused,false)
  a.view.stop()
  b.view.receive(begin)
  b.view.receive(strike)
  assert.equal(b.view.watching,null)
  assert.deepEqual(b.animations,['begin',hit,'end'])
  a.view.start({chart})
  b.view.receive(b.received.at(-2))
  assert.equal(b.view.watching.weapon,'longsword')
  assert.deepEqual(b.animations,['begin',hit,'end','begin'])
})

test('relay bounds traffic independently and leaves the verified duet journal untouched',()=>{
  const {a,b,advance}=room()
  const duet={token:8,seq:5,expires:350000,start:300000}
  a.socket.serializeAttachment({world:'haven',haven:duet})
  a.transmit(pose)
  assert.deepEqual(a.socket.deserializeAttachment().haven,duet)
  a.socket.serializeAttachment({world:'night'})
  a.transmit(pose)
  a.socket.serializeAttachment({world:'haven'})
  b.socket.serializeAttachment({world:'kart'})
  a.transmit(pose)
  b.socket.serializeAttachment({world:'haven',haven:duet})
  a.transmit(pose)
  assert.equal(b.received.length,0)
  b.socket.serializeAttachment({world:'haven'})
  a.view.start({chart})
  for(let i=0;i<1000;i++) {
    a.view.strike(hit)
    advance(1)
  }
  assert.ok(b.received.length>=25 && b.received.length<=34)
  assert.equal(a.socket.deserializeAttachment().haven,undefined)
})

test('a second real WebSocket joins mid-fight, walks, sees the finisher and can leave',async t=>{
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
  const clients=[]
  t.after(async()=>{
    for (const c of clients) c.ws.close()
    await worker.dispose()
  })
  const url=await worker.ready
  function join(slot) {
    const ws=new WebSocket('ws://127.0.0.1:'+url.port+'/v1/RHVIEW/'+slot)
    const channel={online:false,peer:false,send:m=>{ ws.send(JSON.stringify(m));return true }}
    const c={ws,channel,moves:[],events:[]}
    c.view=createObserver({channel},{
      strike:e=>c.events.push(e),
      finish:(won,survived)=>c.events.push({won,survived})
    })
    ws.onmessage=({data})=>{
      const msg=JSON.parse(data)
      if (msg.type==='ready') Object.assign(channel,{online:true,peer:msg.peer})
      if (msg.type==='peer') channel.peer=msg.online
      if (msg.type==='world') c.world=msg.world
      if (msg.op==='travel') c.moves.push(msg)
      c.view.receive(msg)
    }
    clients.push(c)
    return c
  }
  async function until(condition) {
    const deadline=performance.now()+5000
    while (!condition() && performance.now()<deadline) await delay(10)
    assert.ok(condition(),'Timeout waiting for '+condition)
  }
  const a=join(0)
  await until(()=>a.channel.online)
  a.channel.send({type:'world',world:'haven'})
  await until(()=>a.world==='haven')
  a.view.start({chart})
  a.view.update(12)
  const b=join(1)
  await until(()=>b.world==='haven' && a.channel.peer)
  a.view.update(.15)
  await until(()=>b.view.watching)
  assert.equal(b.view.watching.age,12.15)
  a.view.strike(hit)
  const walk={type:'haven',op:'travel',x:-9,z:9,yaw:0,speed:3,weapon:'daggers',zone:'dunlin'}
  b.channel.send(walk)
  await until(()=>a.moves.length && b.events.length)
  assert.deepEqual(a.moves,[walk])
  assert.deepEqual(b.events,[hit])
  a.view.finish(true,true,true)
  await until(()=>b.view.watching?.finished)
  assert.equal(b.view.watching.fullCombo,true)
  assert.deepEqual(b.events.at(-1),{won:true,survived:true})
  a.view.stop()
  await until(()=>!b.view.watching)
  a.view.start({chart})
  await until(()=>b.view.watching)
  a.ws.close()
  await until(()=>!b.channel.peer && !b.view.watching)
  assert.equal(b.world,'haven')
})
