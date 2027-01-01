// npm run haven, then node tools/haven/fiveWalk.js --drop [--quick].
// Use loopback Workers or --public-drop <revision> with fresh browser contexts.
// Web Audio clocks and checks the submitted inputs and both verdicts.
import assert from 'node:assert/strict'

// Capture only counters and timings. Neither the lobby credentials nor
// duet resume credentials belong in the report or in an assertion.
function instrument(){
  const sockets=new Map()
  const counts={lobby:0,battle:0,starts:0,acks:0,travel:0,hits:0,edges:0}
  const clock=()=>({at:Math.round(window.take.elapsed()),wall:Math.round(performance.now()),
    songs:window.take.count})
  let start,ack,cutUpload=false
  const sample=()=>({...clock(),...counts,ack})
  for(const type of ['keydown','keyup'])addEventListener(type,e=>{
    if(['KeyD','KeyF','Space','KeyJ','KeyK'].includes(e.code))counts.edges++
  },true)
  const Native=window.WebSocket
  window.WebSocket=class extends Native{
    constructor(...args){
      super(...args)
      const url=new URL(this.url)
      const port=url.hostname==='super-saiyan-gogeta-rooms.ratom-us.workers.dev'?8787:
        url.hostname==='super-saiyan-gogeta-battle.ratom-us.workers.dev'?8788:Number(url.port)
      sockets.set(port,this)
      this.addEventListener('open',()=>counts[port===8787?'lobby':'battle']++)
      if(port===8788)this.addEventListener('message',({data})=>{
        if(typeof data!=='string'||!data.startsWith('{'))return
        const {type,op,offset,start:epoch}=JSON.parse(data)
        if(type!=='haven')return
        if(op==='start'){
          start=epoch
          counts.starts++
        }
        if(op==='strike')counts.hits++
        if(op==='travel')counts.travel++
        if(op==='resumed'){
          counts.acks++
          ack={...clock(),edges:counts.edges,hits:counts.hits,travel:counts.travel,offset,
            sameEpoch:Number.isFinite(start)&&epoch===start}
        }
      })
    }
    send(data){
      super.send(data)
      if(!cutUpload||typeof data!=='string'||!data.startsWith('{'))return
      const {type,op,offset}=JSON.parse(data)
      if(type==='haven'&&op==='edges'&&offset===0){
        cutUpload=false
        this.close(3000)
      }
    }
  }
  window.dropWalk={sample,interruptUpload(){cutUpload=true},cut(port){
    const socket=sockets.get(port)
    if(socket?.readyState!==Native.OPEN)throw Error('Expected a connected local socket')
    const before=sample()
    socket.close(3000)
    return before
  }}
}

function overlap(){
  const toast=document.querySelector('#toast')
  const shown=e=>e.offsetWidth&&e.offsetHeight&&getComputedStyle(e).visibility!=='hidden'
  if(!toast||!shown(toast))return null
  const rect=toast.getBoundingClientRect()
  const blocked=['.rh-vitals','.rh-stats','.rh-foot','.rh-hint','.rh-arts-hud'].filter(selector=>{
    const el=document.querySelector(selector)
    if(!el||!shown(el))return false
    const {left,right,top,bottom}=el.getBoundingClientRect()
    return rect.left<right&&rect.right>left&&rect.top<bottom&&rect.bottom>top
  })
  return {rect:[rect.x,rect.y,rect.width,rect.height].map(Math.round),blocked}
}

export async function prepare({base,seat,seats,report,at,shot}){
  assert.ok(new URL(base).hostname==='127.0.0.1'||base==='https://geekiie.github.io/super-saiyan-gogeta/')
  await seat.page.addInitScript(instrument)
  let requests=0
  seat.page.on('websocket',ws=>ws.on('framesent',({payload})=>{
    if(typeof payload!=='string'||!payload.startsWith('{'))return
    const {type,op}=JSON.parse(payload)
    if(type==='haven'&&op==='resume')requests++
  }))
  seat.resumeRequests=()=>requests
  // Both pages are already playing when the five-key player uses Ghost
  // Note. One driver coordinates the two cuts in the last experiment.
  if(seat.keys!==5)return
  return async()=>{
    assert.equal(seats.length,2)
    const room=await seat.page.textContent('#copy strong')
    const both=fn=>Promise.all(seats.map(fn))
    const results=report.interruptions=[]
    // Each interruption straddles an input. The second includes the
    // 26,765 ms release, with the other guest losing both transports.
    for(const [name,time,ports] of [
      ['battle',9840,[8788,0]],
      ['lobby',26590,[0,8787]],
      ['both-battles',41360,[8788,8788]]
    ]){
      await at(seat.page,time)
      const before=await both(async({page,resumeRequests},i)=>({
        requests:resumeRequests(),
        ...await page.evaluate(port=>port?window.dropWalk.cut(port):window.dropWalk.sample(),ports[i])
      }))
      const result={name,players:[]}
      results.push(result)
      await both(async({page,keys,resumeRequests},i)=>{
        const old=before[i]
        assert.equal(old.acks,results.length-1)
        assert.ok(old.hits>0)
        await page.locator('.rh-foot span').filter({hasText:'Rejoining'}).waitFor({timeout:2500})
        const interruptedToast=await page.evaluate(overlap)
        await page.waitForFunction(n=>window.dropWalk.sample().acks>n,old.acks,{timeout:7000})
        const {ack}=await page.evaluate(()=>window.dropWalk.sample())
        assert.ok(ack.sameEpoch,'Resumed against a different song start')
        assert.equal(ack.offset,-1)
        const restored={keys,port:ports[i],at:old.at,rejoined:ack.at,
          gapMs:ack.wall-old.wall,driftMs:(ack.at-old.at)-(ack.wall-old.wall),
          inputs:ack.edges-old.edges,requests:resumeRequests()-old.requests,interruptedToast}
        result.players.push(restored)
        assert.ok(restored.requests>=1,'Both keepers must reclaim their seat')
        assert.ok(restored.inputs>0,'Expected input while the duet was interrupted')
        assert.ok(Math.abs(restored.driftMs)<100,'Audio clock jumped or stalled')
        await page.waitForFunction(()=>{
          const {hits,travel,ack}=window.dropWalk.sample()
          return hits>ack.hits&&travel>ack.travel
        },null,{timeout:4000})
        const after=await page.evaluate(()=>window.dropWalk.sample())
        assert.equal(after.lobby,old.lobby+Number(ports[i]===8787))
        assert.equal(after.battle,old.battle+Number(!!ports[i]))
        assert.equal(after.acks,old.acks+1)
        assert.equal(after.starts,old.starts)
        assert.equal(after.songs,old.songs)
        assert.equal(await page.textContent('#copy strong'),room)
        await page.locator('.rh-foot span').filter({hasText:/^Duet/}).waitFor({timeout:2000})
        restored.toast=await page.evaluate(overlap)
        await shot(seats[i],'restored-'+name)
        assert.ok(restored.toast,'The reconnect notification should still be visible')
        assert.deepEqual(interruptedToast?.blocked??[],[])
        assert.deepEqual(restored.toast.blocked,[])
      })
      console.log('Restored duet after '+name,result.players)
    }
    // Close immediately after the first 32 edges, before the host sends
    // the rest. The guest may already have submitted a complete journal.
    const before=await both(({page})=>page.evaluate(()=>window.dropWalk.sample()))
    await seat.page.evaluate(()=>window.dropWalk.interruptUpload())
    report.upload=await both(async({page,keys},i)=>{
      await page.waitForFunction(n=>window.dropWalk.sample().acks>n,before[i].acks,{timeout:18000})
      const after=await page.evaluate(()=>window.dropWalk.sample())
      assert.ok(after.ack.sameEpoch)
      assert.equal(after.songs,before[i].songs)
      assert.equal(after.starts,before[i].starts)
      assert.equal(after.battle,before[i].battle+Number(keys===5))
      if(keys===5)assert.equal(after.ack.offset,32,'Worker did not resume at the first missing edge')
      return {keys,accepted:after.ack.offset,rejoined:after.ack.at}
    })
    console.log('Resumed replay transfer',report.upload)
  }
}
