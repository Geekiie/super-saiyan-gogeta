// npm run haven, then node tools/haven/observe.js [--quick].
// Both clients stay in the shared world. Only the performer is given
// synthetic timed inputs. The observer crosses the bridge on normal keys.
import { chromium } from 'playwright'
import { mkdir,writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { chart } from '../../game/haven/bellhart.js'

const quick=process.argv.includes('--quick')
const auto=process.argv.includes('--walk')
const dir='output/playwright/haven/observe'+(quick?'-quick':'')+(auto?'-walk':'')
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

async function open(code) {
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  const seat={page,rx:[],tx:[]}
  seats.push(seat)
  page.setDefaultTimeout(22000)
  page.on('pageerror',e=>{if (!faults.length) console.error(e);faults.push(e.message)})
  page.on('console',m=>{if (m.type()==='error' && /WebGL|shader/i.test(m.text())) faults.push(m.text())})
  page.on('websocket',ws=>{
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
  await page.addInitScript(()=>{
    const start=AudioBufferSourceNode.prototype.start
    window.songs=[]
    AudioBufferSourceNode.prototype.start=function(...args) {
      if (this.buffer?.duration===66) window.songs.push({ctx:this.context,when:args[0],offset:args[1]||0})
      return start.apply(this,args)
    }
    window.elapsed=()=>{
      const {ctx,when,offset}=window.songs.at(-1)
      const {contextTime,performanceTime}=ctx.getOutputTimestamp()
      return (contextTime-when+offset)*1000+performance.now()-performanceTime
    }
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
  await both(page=>page.click('#rh-return'))
  await both(page=>page.waitForSelector('#rh-solo'))
  await q.click('#rh-explore')
  await q.waitForSelector(town)
  if (!auto) await walk(q,'z',5.8)
  // Run the approach concurrently. The observer should see the performer
  // walk up the same road, form a stance, and begin striking the Bellhart.
  await p.click('#rh-solo')
  await Promise.all([
    (async()=>{
      await p.waitForFunction(()=>window.songs.length===1)
      await p.evaluate(notes=>{
        for (const n of notes) for (const [type,at] of [['keydown',n.time],['keyup',n.end??n.time+75]]) {
          const code='Key'+'DFJK'[n.lane]
          setTimeout(()=>window.dispatchEvent(new KeyboardEvent(type,{
            code,key:code.at(-1).toLowerCase(),bubbles:true
          })),Math.max(0,at-window.elapsed()))
        }
      },chart.notes)
      await p.waitForSelector('.rh-play')
      await shot(p,'stance')
    })(),
    (async()=>{
      if (auto) {
        await q.waitForSelector(town+'[data-watching=true]')
        assert.match(await q.locator('#rh-return').textContent(),/Walk to watch/)
        await q.click('#rh-return')
        await q.waitForSelector('.rh-route')
        await q.waitForSelector(town+'[data-watching=true]')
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
  if (auto) assert.ok(Math.hypot(positions[0].observer[0]-40.75,positions[0].observer[1]-8.25)<.18)
  else assert.ok(positions[0].distance<.6)
  assert.ok(positions[1].distance>2)
  await p.waitForFunction(()=>window.elapsed()>2000)
  await Promise.all([shot(q,'watching'),shot(p,'performer')])
  await q.keyboard.press('j')
  await q.waitForSelector('.rh-journal')
  await q.keyboard.press('Escape')
  await q.waitForSelector(town+'[data-watching=true]')
  await walk(q,'x',39.3)
  await notePositions('moving')
  assert.ok((await read(q)).watching==='true')
  assert.equal(await q.locator('.rh-play').isVisible(),false)
  assert.equal(await q.evaluate(()=>window.songs.length),0)
  if (quick) {
    await p.click('#rh-stop')
  } else {
    await p.waitForFunction(()=>window.elapsed()>12065)
    await shot(q,'defense')
    await p.waitForFunction(()=>window.elapsed()>24200)
    await shot(q,'hold')
    await p.waitForFunction(()=>window.elapsed()>55520,undefined,{timeout:45000})
    await shot(q,'finisher')
    await p.waitForFunction(()=>window.elapsed()>56700)
    await shot(q,'crossing')
    await p.waitForSelector('.rh-root #retry')
    assert.equal(await q.locator('.rh-root #retry').isVisible(),false)
  }
  await q.waitForSelector(town+'[data-watching=false]')
  await shot(q,'normal')
  const [a,b]=seats
  const performanceEvents=packets=>packets.filter(m=>m.op==='performance')
  const events=performanceEvents(b.rx)
  assert.deepEqual(events,performanceEvents(a.tx))
  assert.equal(performanceEvents(b.tx).length,0)
  assert.ok(a.rx.some(m=>m.op==='travel' && m.x>38 && m.speed>1))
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
  assert.deepEqual(faults,[])
  const report={quick,positions,performances:events.length,strikes:count,bytes:JSON.stringify(events).length,
    finish:events.at(-2).pose,observerSongs:0,observerScoringPackets:0}
  await writeFile(dir+'/report.json',JSON.stringify(report,null,2))
  console.log('Independent observer test passed.',report)
} catch(error) {
  await both(async (page,i)=>{
    console.log('Client',i,await read(page).catch(()=>null),await page.locator('.rh-status').textContent({timeout:200}).catch(()=>null))
    await shot(page,'failed-'+i).catch(()=>{})
  })
  throw error
} finally {await browser.close()}
