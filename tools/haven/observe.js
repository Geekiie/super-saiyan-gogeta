// npm run haven, then node tools/haven/observe.js [--quick] [--walk | --five | --windray | --dredger].
// Both clients stay in the shared world. Only the performer is given
// synthetic timed inputs. For Windray, leave the spectator in Dunlin
// until the live performance starts in a different district.
import { chromium } from 'playwright'
import { Color } from 'three'
import { mkdir,writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { chart as bellhart } from '../../game/haven/bellhart.js'
import { arrangeFive } from '../../game/haven/bellhartFive.js'
import { chart as windray } from '../../game/haven/windray.js'
import { chart as dredger } from '../../game/haven/dredger.js'
import { sites } from '../../game/haven/fieldCamera.js'
import { windrayColors } from '../../game/haven/spriteWindray.js'

const quick=process.argv.includes('--quick')
const ray=process.argv.includes('--windray')
const lock=process.argv.includes('--dredger')
const five=process.argv.includes('--five')
assert.ok([ray,lock,five].filter(Boolean).length<=1,'Choose a single encounter.')
const auto=ray||lock||five||process.argv.includes('--walk')
const chart=lock?dredger:ray?windray:five?arrangeFive(bellhart):bellhart
const site=lock?sites.drum:ray?sites.latch:sites.dunlin
const dir='output/playwright/haven/observe'+(quick?'-quick':'')+(lock?'-dredger':ray?'-windray':five?'-five':auto?'-walk':'')
await mkdir(dir,{recursive:true})
const url='http://127.0.0.1:'+(process.env.PORT||5173)+'/?localRooms'
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:[
  '--enable-unsafe-swiftshader','--disable-background-timer-throttling',
  '--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
const seats=[],faults=[],positions=[]
const shot=(page,name)=>page.screenshot({path:dir+'/'+name+'.png'})
const town='.rh-town:not([hidden])'
const read=p=>p.locator('.rh-town').evaluate(el=>({...el.dataset}))
const both=fn=>Promise.all(seats.map(({page},i)=>fn(page,i)))

// Observe actual uploads from the deck without reading client state. A
// healthy relay alone won't catch a renderer still bound to the causeway.
function flightProbe({ruby,ice,gold,ember,five}) {
  const probe=window.flight={keeper:0,ray:0,hart:0,dredger:0,net:0,school:0,attack:0,guard:0,seal:0}
  const gl=WebGL2RenderingContext.prototype
  const {texSubImage2D,bufferSubData}=gl
  gl.texSubImage2D=function(...args) {
    if(args[8] instanceof Uint8Array) {
      const width=args[4],height=args[5]
      if(width===168&&height===130)probe.keeper++
      if(width===166&&height===164)probe[five?'hart':'ray']++
      if(width===208&&height===170)probe.dredger++
      if(width===44&&height===42)probe.school++
      if(width===32&&height===32) {
        // Ruby glass distinguishes the torn net from a 32px shadow map.
        const bytes=args[8]
        for(let i=0;i<bytes.length;i+=4)if(bytes[i]===ruby[0]&&bytes[i+1]===ruby[1]&&bytes[i+2]===ruby[2]) {
          probe.net++
          break
        }
      }
    }
    return texSubImage2D.apply(this,args)
  }
  // Strike and guard sparks in duellists.js share a dynamic RGBA buffer.
  gl.bufferSubData=function(...args) {
    const [,,data,from,count]=args
    if(data instanceof Float32Array&&data.length===24000*4) {
      let attack=false,guard=false,hands=0
      for(let i=from;i<from+count;i+=4) {
        if(data[i+3]<.1)continue
        if(data[i]===ice[0]&&data[i+1]===ice[1]&&data[i+2]===ice[2])attack=true
        if(data[i]===gold[0]&&data[i+1]===gold[1]&&data[i+2]===gold[2])guard=true
        if(data[i]===ember[0]&&data[i+1]===ember[1]&&data[i+2]===ember[2])hands++
      }
      // Six ember hands on the Overclock seal, one six-vertex diamond each.
      if(hands===36)probe.seal++
      if(attack)probe.attack++
      if(guard)probe.guard++
    }
    return bufferSubData.apply(this,args)
  }
}

async function open(code) {
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  const seat={page,rx:[],tx:[],sockets:[]}
  seats.push(seat)
  page.setDefaultTimeout(22000)
  page.on('pageerror',e=>{if (!faults.length) console.error(e);faults.push(e.message)})
  page.on('console',m=>{if (m.type()==='error' && /WebGL|shader/i.test(m.text())) faults.push(m.text())})
  page.on('websocket',ws=>{
    seat.sockets.push(ws)
    if (!ws.url().startsWith('ws://127.0.0.1:')) faults.push('Unexpected external socket')
    for (const [event,out] of [['framereceived',seat.rx],['framesent',seat.tx]]) {
      ws.on(event,({payload})=>{
        if (typeof payload!=='string'||!payload.startsWith('{')) return
        const m=JSON.parse(payload)
        if (m.type==='haven' && m.op!=='ping' && m.op!=='pong') out.push(m)
      })
    }
  })
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:)/,route=>route.abort())
  // Measure starts from the actual audio source so the UI and judge can
  // be tested without accessing application state or rewriting the clock.
  if((ray||lock||five)&&code)await page.addInitScript(flightProbe,{
    five,ruby:[...Buffer.from(windrayColors.ruby,'hex')],
    ice:new Color(0x40baf9).toArray().map(Math.fround),
    gold:new Color(0xffb736).toArray().map(Math.fround),
    ember:new Color(0xff7142).toArray().map(Math.fround)
  })
  await page.addInitScript(duration=>{
    const start=AudioBufferSourceNode.prototype.start
    window.songs=[]
    AudioBufferSourceNode.prototype.start=function(...args) {
      if (!this.loop&&Math.abs(this.buffer?.duration*1000-duration)<12)
        window.songs.push({ctx:this.context,when:args[0],offset:args[1]||0})
      return start.apply(this,args)
    }
    window.elapsed=()=>{
      const {ctx,when,offset}=window.songs.at(-1)
      const {contextTime,performanceTime}=ctx.getOutputTimestamp()
      return (contextTime-when+offset)*1000+performance.now()-performanceTime
    }
  },chart.duration)
  // Both guests previously returned a cup. The separate duet walk
  // exercises the entire dungeon with completely empty saves.
  if(lock)await page.addInitScript(name=>localStorage.setItem('haven.dry.1.'+name,
    JSON.stringify({version:1,load:2,bridge:true,left:true,turn:true,answer:'ward'})),code?'Rowan':'Aster')
  // Only the performer has a local Hunter rank and three first-clear points.
  if(five&&!code)await page.addInitScript(()=>{
    const best={score:1000000,accuracy:1,fullCombo:true}
    localStorage.setItem('haven.guest.hunter.1.Aster',JSON.stringify({...best,rank:'F'}))
    for(const id of ['','windray.','dredger.'])localStorage.setItem('haven.guest.codex.'+id+'1.Aster',
      JSON.stringify({seen:true,clears:1,mastery:'SS+',fullComboClear:true,best:{...best,weapon:'longsword'}}))
    localStorage.setItem('haven.arts.1.Aster','13')
  })
  await page.goto(url)
  await page.fill('#nickname',code?'Rowan':'Aster')
  if (code) {
    await page.click('#join')
    await page.fill('#code',code)
    await page.click('#connect')
  } else await page.click('#create')
  await page.waitForSelector('#hud:not([hidden])',{state:'attached'})
  await page.waitForTimeout(800)
  await page.evaluate(()=>document.exitPointerLock())
  await page.waitForSelector('#haven-world')
  return page
}

async function eastWatch(page) {
  for(const [i,goal] of [-6.4,5.68,21.35,-8.94,27,-10].entries())await walk(page,i%2?'z':'x',goal)
  await page.waitForSelector(town+'[data-near=latch]')
  await page.keyboard.press('e')
  await page.click('.rh-speech [data-choice=salt]')
  await page.waitForSelector(town+'[data-zone=latch]')
  await page.click('#rh-return')
  await page.waitForSelector('#rh-solo')
  assert.equal(await page.textContent('.rh-song span'),chart.title)
}

function perform({notes,keys}) {
  const codes=keys===5?['KeyD','KeyF','Space','KeyJ','KeyK']:['KeyD','KeyF','KeyJ','KeyK']
  const edges=notes.flatMap(n=>keys===5&&n.time===4012?[]:
    [[n.time,codes[n.lane],'keydown'],[n.end??n.time+60,codes[n.lane],'keyup']])
  if(keys===5)for(const [at,code] of [[800,'KeyZ'],[11200,'Slash'],[22700,'Period']])
    edges.push([at-60,'ShiftLeft','keydown'],[at,code,'keydown'],[at+45,code,'keyup'],[at+90,'ShiftLeft','keyup'])
  edges.sort((a,b)=>a[0]-b[0])
  function advance() {
    while(edges.length) {
      const [at,code,type]=edges[0],delay=at-window.elapsed()
      if(delay>1)return setTimeout(advance,Math.min(180,delay))
      const key=({Space:' ',ShiftLeft:'Shift',Period:'.',Slash:'/'})[code]??code.at(-1).toLowerCase()
      window.dispatchEvent(new KeyboardEvent(type,{code,key,bubbles:true}))
      edges.shift()
    }
  }
  advance()
}

async function walk(page,axis,goal) {
  const [neg,pos]=axis==='x'?['a','d']:['w','s']
  for (let attempt=0;attempt<3;attempt++) {
    const from=Number((await read(page))[axis]), sign=Math.sign(goal-from)
    if (Math.abs(from-goal)<.25) return
    const key=sign===1?pos:neg
    const run=!attempt && Math.abs(goal-from)>3
    if (run) await page.keyboard.down('Shift')
    await page.keyboard.down(key)
    try {
      await page.waitForFunction(({axis,goal,sign,run})=>{
        const n=Number(document.querySelector('.rh-town').dataset[axis])
        return (goal-n)*sign<=(run?.25:.13)
      },{axis,goal,sign,run})
    } finally {
      await page.keyboard.up(key)
      if (run) await page.keyboard.up('Shift')
    }
    await page.waitForTimeout(135)
  }
  assert.ok(Math.abs(Number((await read(page))[axis])-goal)<.32,'Walk failed on '+axis+' to '+goal)
}

async function notePositions(label) {
  const [a,b]=await both(read)
  const relative={label,performer:[+a.x,+a.z],observer:[+b.x,+b.z],
    distance:+Math.hypot(a.x-b.x,a.z-b.z).toFixed(3)}
  positions.push(relative)
  console.log(relative)
}

try {
  const p=await open()
  const room=await p.locator('#copy strong').textContent()
  const q=await open(room)
  await p.click('#haven-world')
  await both(page=>page.waitForSelector(town+'[data-zone=dunlin][data-partner=yes]'))
  if(lock){
    for(const [i,x] of [-6.4,5.7,12,13].entries())await walk(p,i%2?'z':'x',x)
    await p.keyboard.press('e')
    await p.click('.rh-speech [data-choice=dry]')
    await p.waitForSelector(town+'[data-zone=dry]')
    await walk(p,'x',0)
    await walk(p,'z',-25)
    await p.keyboard.press('e')
    await p.click('.rh-speech [data-choice=drum]')
    await p.waitForSelector(town+'[data-zone=drum]')
    await walk(p,'z',.06)
    await walk(p,'x',-2)
    await p.keyboard.press('c')
    await p.waitForSelector('#rh-solo')
    assert.equal(await p.textContent('.rh-song span'),chart.title)
  }else if(ray)await eastWatch(p)
  else {
    await both(page=>page.click('#rh-return'))
    await both(page=>page.waitForSelector('#rh-solo'))
    await q.click('#rh-explore')
    await q.waitForSelector(town)
    if (!auto) await walk(q,'z',5.8)
  }
  if(five){
    assert.equal(await q.isEnabled('#rh-fifth'),false)
    await p.click('#rh-fifth')
    assert.equal(await p.locator('.rh-keys kbd').count(),5)
  }
  await p.click('#rh-solo')
  await Promise.all([
    (async()=>{
      await p.waitForFunction(()=>window.songs.length===1,undefined,{timeout:45000})
      await p.evaluate(perform,{notes:chart.notes,keys:chart.keys})
      await p.waitForSelector('.rh-play')
      await shot(p,'stance')
    })(),
    (async()=>{
      if (auto) {
        await q.waitForSelector(town+'[data-watching=true]',{timeout:45000})
        assert.match(await q.locator('#rh-return').textContent(),/Walk to watch/)
        if(lock){
          assert.equal((await read(q)).zone,'dunlin')
          assert.match(await q.textContent('.rh-guide'),/sun wheel/)
          await shot(q,'notification')
        }else if(ray) {
          assert.equal((await read(q)).zone,'dunlin')
          assert.match(await q.textContent('.rh-guide'),/east watch above Latch/)
          assert.equal(await q.evaluate(()=>window.flight.keeper),0)
          await shot(q,'notification')
        }
        await q.click('#rh-return')
        await q.waitForSelector('.rh-route')
        if(lock){
          await q.locator('.rh-route').filter({hasText:'The Chain Drum'}).waitFor()
          await shot(q,'route')
        }else if(ray) {
          await shot(q,'route')
          assert.match(await q.textContent('.rh-route'),/East watch/)
        }
        await q.waitForSelector(town+'[data-watching=true]',{timeout:60000})
        if(lock){
          assert.equal((await read(q)).zone,'drum')
          assert.match(await q.textContent('#rh-return'),/Dredger/)
        }else if(ray) {
          const where=await read(q)
          assert.equal(where.zone,'latch')
          assert.notEqual(where.near,'windray')
          assert.match(await q.textContent('#rh-return'),/Windray/)
          const lead=await read(p)
          assert.ok(Math.hypot(lead.x-site.home.x,lead.z-site.home.z)<.3)
        }
        await notePositions('walk to watch')
        await shot(q,'arrival')
        return
      }
      await walk(q,'x',41)
      await walk(q,'z',6.06)
      await q.waitForSelector(town+'[data-watching=true]')
      await notePositions('stance')
      await shot(q,'arrival')
      await walk(q,'z',8.1)
      await walk(q,'x',43)
    })()
  ])
  await notePositions('watching')
  if (auto) assert.ok(Math.hypot(positions[0].observer[0]-site.stand.x,positions[0].observer[1]-site.stand.z)<.18)
  else assert.ok(positions[0].distance<.6)
  assert.ok(positions[1].distance>2)
  await p.waitForFunction(()=>window.elapsed()>2000)
  await Promise.all([shot(q,'watching'),shot(p,'performer')])
  await q.keyboard.press('j')
  await q.waitForSelector('.rh-journal')
  await q.keyboard.press('Escape')
  await q.waitForSelector(town+'[data-watching=true]')
  if(ray||lock) {
    await walk(q,'x',site.origin.x-1.6)
    assert.notEqual((await read(q)).near,chart.id,'A second approach opened during the solo')
  }
  await walk(q,'x',lock?-4:ray?18.6:39.3)
  await notePositions('moving')
  assert.ok((await read(q)).watching==='true')
  assert.equal(await q.locator('.rh-play').isVisible(),false)
  assert.equal(await q.evaluate(()=>window.songs.length),0)
  if (quick) {
    if(ray)await q.waitForFunction(()=>window.flight.attack>0)
    await p.click('#rh-stop')
  } else {
    await p.waitForFunction(ms=>window.elapsed()>ms,lock?32000:ray?30115:12065,{timeout:45000})
    await shot(q,'defense')
    await p.waitForFunction(ms=>window.elapsed()>ms,lock?51000:ray?39850:24200)
    await shot(q,'hold')
    if(lock){
      await shot(p,'still')
      await p.waitForFunction(()=>window.elapsed()>97500,null,{timeout:54000})
      await Promise.all([shot(p,'surge'),shot(q,'surge-observer')])
    }
    await p.waitForFunction(ms=>window.elapsed()>ms,chart.finalImpact+490,{timeout:45000})
    await shot(q,'finisher')
    await p.waitForFunction(ms=>window.elapsed()>ms,chart.finalImpact+1670)
    await shot(q,lock?'breach':ray?'school':'crossing')
    if(lock){
      await p.waitForFunction(()=>window.elapsed()>124600)
      await Promise.all([shot(p,'mill'),shot(q,'mill-observer')])
    }
    await p.waitForSelector('.rh-root #retry')
    assert.equal(await q.locator('.rh-root #retry').isVisible(),false)
  }
  await q.waitForSelector(town+'[data-watching=false]')
  await shot(q,'normal')
  if(ray) {
    assert.doesNotMatch(await q.textContent('.rh-guide'),/dueling|partner/i)
    const stopped=await q.evaluate(()=>window.flight)
    await walk(q,'x',site.origin.x-1.6)
    await q.waitForSelector(town+'[data-near=windray]')
    await q.keyboard.press('e')
    await q.waitForSelector('.rh-speech [data-choice=duel]')
    await q.keyboard.press('Escape')
    await q.keyboard.press('j')
    await q.waitForSelector('.rh-journal')
    assert.doesNotMatch(await q.textContent('.rh-journal'),/Nine knots of red|scarlet cord|wing scale/)
    await q.keyboard.press('Escape')
    if(!quick)await p.click('.rh-root #back')
    await p.click('#rh-explore')
    await both(page=>page.waitForSelector(town+'[data-zone=latch][data-partner=yes][data-watching=false]'))
    await shot(q,'return')
    const idle=await q.evaluate(()=>window.flight)
    assert.ok(idle.ray>stopped.ray,'The idle Windray stopped animating after the solo')
    for(const key of ['keeper','attack','guard','net','school'])
      assert.equal(idle[key],stopped[key],key+' remained active after the solo')
  }
  const [a,b]=seats
  const performanceEvents=packets=>packets.filter(m=>m.op==='performance')
  const wire=performanceEvents(b.rx)
  const events=ray||lock?wire.map(({action,kind,...event})=>{
    assert.equal(kind,'scene')
    assert.equal(event.id,chart.id)
    assert.equal(event.version,chart.version)
    return {...event,kind:action}
  }):wire
  assert.deepEqual(events,performanceEvents(a.tx))
  assert.equal(performanceEvents(b.tx).length,0)
  assert.ok(a.rx.some(m=>m.op==='travel' && m.speed>1 && (lock?m.zone==='drum':ray?m.zone==='latch'&&m.x>16:m.x>38)))
  assert.ok(b.rx.every(m=>['travel','performance'].includes(m.op)))
  assert.doesNotMatch(JSON.stringify(events),/score|combo|accuracy|audio|chart|inputs|seed|creator|title|artist|token/i)
  const count=events.filter(m=>m.kind==='strike').length
  assert.equal(events[0]?.kind,'pose')
  assert.equal(events.at(-1)?.kind,'stop')
  if (quick) assert.ok(count>0)
  else {
    assert.equal(count,chart.notes.length+chart.notes.filter(n=>n.end).length)
    assert.ok(events.some(m=>m.pose==='ferry'||m.pose==='rescue'))
  }
  assert.equal(await q.evaluate(()=>window.songs.length),0)
  assert.equal(await q.locator('#copy strong').textContent(),room)
  const flight=ray||lock||five?await q.evaluate(()=>window.flight):undefined
  if(five){
    assert.ok(events.every(m=>m.keys===5))
    assert.ok(events.some(m=>m.art?.active===0))
    if(!quick){
      assert.deepEqual([...new Set(events.filter(m=>m.art).map(m=>m.art.active))],[0,3,2])
      assert.ok(events.some(m=>m.event?.ghost))
      assert.ok(events.some(m=>m.event?.bonus&&m.event.defense))
      assert.ok(events.some(m=>m.event?.bonus&&!m.event.defense))
      assert.ok(events.some(m=>m.event?.lane===4))
      assert.ok(flight.hart>0&&flight.seal>0&&flight.guard>0&&flight.attack>0,JSON.stringify(flight))
    }
    assert.equal(await q.evaluate(()=>localStorage.getItem('haven.guest.codex.1.Rowan')),null)
    assert.equal(await q.evaluate(()=>localStorage.getItem('haven.guest.hunter.1.Rowan')),null)
    assert.equal(await q.locator('.rh-arts-hud:not([hidden])').count(),0)
    for(const {sockets} of seats)assert.ok(sockets.length===2&&sockets.every(ws=>!ws.isClosed()))
  }
  if(lock){
    assert.ok(flight.dredger>0&&flight.keeper>0&&flight.attack>0,JSON.stringify(flight))
    if(!quick){
      for(const t of [49200,98000,123000])assert.ok(events.some(m=>Math.abs(m.ms-t)<1000))
      assert.ok(flight.guard>0)
    }
    assert.equal(await q.evaluate(()=>localStorage.getItem('haven.guest.codex.dredger.1.Rowan')),null)
    await q.keyboard.press('j')
    await q.waitForSelector('.rh-journal')
    assert.doesNotMatch(await q.textContent('.rh-journal'),/A tooth of bronze|Sun in the millrace/)
    for(const {sockets} of seats)assert.ok(sockets.length===2&&sockets.every(ws=>!ws.isClosed()))
  }
  if(ray) {
    assert.ok(flight.keeper>0&&flight.ray>0&&flight.attack>0,JSON.stringify(flight))
    if(quick)assert.equal(flight.net+flight.school,0)
    else {
      assert.ok(flight.guard>0&&flight.net>0,JSON.stringify(flight))
      assert.equal(flight.school>0,events.some(m=>m.pose==='ferry'))
    }
    for(const {sockets} of seats)assert.ok(sockets.length===2&&sockets.every(ws=>!ws.isClosed()))
    assert.ok(b.tx.every(m=>m.op==='travel'))
    assert.equal(await q.evaluate(()=>localStorage.getItem('haven.guest.codex.windray.1.Rowan')),null)
  }
  assert.deepEqual(faults,[])
  const report={quick,positions,flight,performances:events.length,strikes:count,bytes:JSON.stringify(wire).length,
    finish:events.at(-2).pose,observerSongs:0,observerScoringPackets:0}
  await writeFile(dir+'/report.json',JSON.stringify(report,null,2))
  console.log('Independent observer test passed.',report)
} catch(error) {
  await both(async (page,i)=>{
    console.log('Client',i,await read(page).catch(()=>null),await page.locator('.rh-status').textContent({timeout:200}).catch(()=>null))
    if(ray&&i)console.log('Uploads',await page.evaluate(()=>window.flight).catch(()=>null))
    await shot(page,'failed-'+i).catch(()=>{})
  })
  throw error
} finally {await browser.close()}
