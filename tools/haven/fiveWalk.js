// npm run haven, then node tools/haven/fiveWalk.js. Only disposable local
// guest saves are seeded. With --public <revision>, --update or --drop,
// start with empty books, play the opening duel and earn Hunter rank F.
// --update and --drop default to localhost. Add --quick for local seed data.
// --public-drop <revision> only cuts the two disposable guests' own links.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright'
import {chart} from '../../game/haven/bellhart.js'
import {arrangeFive} from '../../game/haven/bellhartFive.js'
import {arrange} from '../../game/haven/quantum.js'
import {replayJudge} from '../../game/haven/timing.js'
import {read,walk} from './duetWalk.js'
import {goBoard,observeOar,playOar} from './oarWalk.js'
import {chart as trial} from '../../game/haven/oar.js'

const [mode,revision,...rest]=process.argv.slice(2)
const live=mode==='--public'||mode==='--public-drop'
const drop=mode==='--drop'||mode==='--public-drop'
const probe=mode==='--update'?await import('./duetUpdate.js'):drop?await import('./dropWalk.js'):null
const fresh=live||!!probe&&revision!=='--quick'
assert.ok(!rest.length&&(process.argv.length===2||live&&/^[0-9a-f]{7,40}$/.test(revision??'')||
  !live&&probe&&(!revision||revision==='--quick')),'Expected --update or --drop [--quick], --public or --public-drop <revision prefix> or no arguments')
const base=live?'https://geekiie.github.io/super-saiyan-gogeta/':'http://127.0.0.1:'+Number(process.env.PORT||5173)+'/'
const response=await fetch(base+'manifest.json?'+Date.now(),{redirect:'error',signal:AbortSignal.timeout(15000)})
assert.ok(response.ok)
const manifest=await response.json()
assert.ok(!live||manifest.revision.startsWith(revision),'Unexpected revision '+manifest.revision)
for(const file of ['bellhartFive.js','oar.js','music/oar.json'])assert.ok(manifest.files['haven/'+file])
const outside=live?/^(?!wss:\/\/super-saiyan-gogeta-(?:rooms|battle)\.ratom-us\.workers\.dev\/)/:
  /^(?!ws:\/\/127\.0\.0\.1:(?:8787|8788)\/)/
const dir='output/playwright/haven/five/'+(live?(drop?'drop-':'')+manifest.revision.slice(0,10):probe?mode.slice(2)+(fresh?'':'-quick'):'local')
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:[
  '--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows']})
const report={revision:manifest.revision,live,fixture:fresh?null:'One Bellhart clear each. Only the host has rank F.',errors:[]}
const seats=[]
const both=fn=>Promise.all(seats.map(fn))
const shot=({page,keys},name)=>page.screenshot({path:dir+'/'+name+'-'+keys+'.png'})
const town='.rh-town[data-zone=dunlin][data-partner=yes]'
const book='dialog.rh-arts[open]',rack='.rh-arts-hud:not([hidden])',fifth='#rh-fifth'
const at=(page,ms)=>page.waitForFunction(t=>window.take.elapsed()>=t,ms,{timeout:69000})

function fixture({name,keys}){
  if(location.hostname!=='127.0.0.1')return
  const best={score:1000000,accuracy:1,fullCombo:true}
  localStorage.setItem('haven.guest.codex.1.'+name,JSON.stringify({seen:true,clears:1,mastery:'SS+',
    fullComboClear:true,best:{...best,weapon:'longsword'}}))
  if(keys===5)localStorage.setItem('haven.guest.hunter.1.'+name,JSON.stringify({...best,rank:'F'}))
}

function listen(duration){
  const take=window.take={count:0}
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args){
    const result=start.apply(this,args)
    if(!this.loop&&Math.abs(this.buffer?.duration*1000-duration)<12){
      const context=this.context,when=args[0],offset=args[1]||0
      take.count++
      take.elapsed=()=>{
        const {contextTime,performanceTime}=context.getOutputTimestamp()
        return (contextTime-when+offset)*1000+performance.now()-performanceTime
      }
    }
    return result
  }
}

function packet(seat,sent,payload){
  if(typeof payload!=='string'||!payload.startsWith('{'))return
  const msg=JSON.parse(payload)
  if(msg.type!=='haven')return
  if(sent){
    seat.longest=Math.max(seat.longest,Buffer.byteLength(payload))
    if(msg.op==='ready'||msg.op==='submit'){
      if(seat[msg.op])report.errors.push('Duplicate '+msg.op)
      if(msg.op==='submit'&&seat.retryHeader){
        if(msg.total!==seat.retryHeader.total||
          JSON.stringify(msg.meta)!==JSON.stringify(seat.retryHeader.meta))report.errors.push('Changed retry header')
        seat.retryHeader=null
      }
      seat[msg.op]=msg
    }
    if(msg.op==='edges'){
      if(msg.offset!==seat.edges.length||msg.edges.length>32)report.errors.push('Invalid edge chunk')
      if(seat.retryEdges&&msg.edges.some((edge,i)=>msg.offset+i<seat.retryEdges.length&&
        seat.retryEdges[msg.offset+i]!==edge))report.errors.push('Changed replay input during retry')
      seat.edges.push(...msg.edges)
    }
  }else{
    if(msg.op==='reject')report.errors.push(drop?'Worker rejected request':'Worker rejected '+msg.reason)
    if(msg.op==='start')seat.start={start:msg.start,keys:msg.keys,arts:msg.arts}
    // Sent chunks might not have reached the verifier. Only its own
    // acknowledgement authorizes replaying a matching prefix or header.
    if(drop&&msg.op==='resumed'&&seat.submit){
      const offset=msg.offset
      if(!Number.isInteger(offset)||offset < -1||offset>seat.edges.length){
        report.errors.push('Invalid acknowledged offset')
        return
      }
      if(!seat.retryEdges||seat.edges.length>seat.retryEdges.length)seat.retryEdges=seat.edges.slice()
      if(offset===-1){
        seat.retryHeader=seat.submit
        seat.submit=null
      }
      seat.edges.length=Math.max(0,offset)
    }
    if(msg.op==='verdict')seat.verdict=msg.result
    if(msg.op==='strike')seat.received.push(msg.event)
  }
}

async function open(code){
  const viewport=code?{width:960,height:540}:{width:1280,height:800}
  const page=await browser.newPage({viewport,serviceWorkers:'block'})
  page.setDefaultTimeout(22000)
  const seat={page,edges:[],sockets:[],received:[],longest:0,...(code?
    {name:'Piper',keys:4,weapon:'hammer',slot:3}:{name:'Wren',keys:5,weapon:'longsword',slot:0})}
  seats.push(seat)
  page.on('pageerror',e=>{
    if(drop)return report.errors.push('Guest '+seat.keys+' runtime error')
    report.errors.push(e.stack??e.message)
    console.error('Guest',seat.keys,'runtime error',e.stack??e.message)
  })
  page.on('console',m=>{
    if(m.type()==='error'||/could not decode|webgl.*(?:invalid|lost)|sound output unavailable/i.test(m.text()))
      report.errors.push(drop?'Guest '+seat.keys+' console error':m.text().slice(0,300))
  })
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort())
  await page.routeWebSocket(outside,ws=>{
    report.errors.push('Unexpected socket')
    ws.close()
  })
  page.on('websocket',ws=>{
    seat.sockets.push(ws)
    for(const [event,sent] of [['framesent',true],['framereceived',false]])
      ws.on(event,({payload})=>packet(seat,sent,payload))
  })
  if(probe)seat.probe=await probe.prepare({base,manifest,seat,seats,report,at,shot})
  if(!fresh)await page.addInitScript(fixture,{name:seat.name,keys:seat.keys})
  if(fresh&&!code)await observeOar(page)
  await page.addInitScript(listen,chart.duration)
  await page.goto(base+(live?'?proof='+manifest.revision:'?localRooms'))
  await page.fill('#nickname',seat.name)
  if(code){
    await page.click('#join')
    await page.fill('#code',code)
    await page.click('#connect')
  }else await page.click('#create')
  await page.waitForSelector('#hud:not([hidden])',{state:'attached'})
  await page.waitForTimeout(750)
  await page.evaluate(()=>document.exitPointerLock())
  await page.waitForSelector('#haven-world')
  return seat
}

async function configure(seat){
  const {page,slot,weapon,keys}=seat
  await page.waitForSelector(town)
  if(!live)await page.waitForFunction(()=>!document.querySelector('.rh-passport')||
    document.querySelector('#rh-passport').textContent==='Sign in')
  await page.keyboard.press('k')
  await page.waitForSelector(book+' .ka-points[data-total="1"][data-free="1"]')
  await page.click(book+' [data-art="'+slot+'"]')
  await page.click('#rh-arts-save')
  await page.waitForSelector(book,{state:'hidden'})
  await page.click('#rh-return')
  await page.waitForSelector(fifth)
  assert.ok(await page.isEnabled('#rh-start'))
  assert.equal(await page.isEnabled(fifth),keys===5)
  await page.click('[data-weapon='+weapon+']')
  if(keys===5){
    await page.click(fifth)
    // Changing weapons must keep the same number of lanes.
    for(const id of ['daggers','hammer','longsword']){
      await page.click('[data-weapon='+id+']')
      assert.equal(await page.getAttribute(fifth,'aria-pressed'),'true')
      assert.equal(await page.locator('.rh-keys kbd').count(),5)
    }
  }else{
    await page.locator(fifth).evaluate(el=>el.click())
    assert.equal(await page.getAttribute(fifth,'aria-pressed'),'false')
  }
  assert.deepEqual(await page.locator('.rh-keys kbd').allTextContents(),
    keys===5?['D','F','Space','J','K']:['D','F','J','K'])
  assert.ok((await page.textContent('.rh-detail')).replace(/\s/g,' ').includes(keys+' keys'))
  await shot(seat,'ready')
}

// The same physical Space key plays the melody on one client and modifies
// a technique on the other. Browser timestamps are left untouched.
function play({notes,keys,unarmed}){
  const events=[]
  function press(time,code,key,end=time+50,shift=false){
    events.push([time,code,key,true,shift],[end,code,key,false,shift])
  }
  for(const {lane,time,end} of notes){
    const key=(keys===5?'df jk':'dfjk')[lane]
    press(time,key===' '?'Space':'Key'+key.toUpperCase(),key,end)
  }
  if(!unarmed&&keys===5){
    press(920,'ShiftLeft','Shift',1240,true)
    press(1080,'KeyZ','Z',1140,true)
  }else if(!unarmed){
    press(10800,'Space',' ',11100)
    press(10900,'Slash','/')
  }
  events.sort((a,b)=>a[0]-b[0])
  let i=0
  function step(){
    while(i<events.length){
      const [time,code,key,down,shiftKey]=events[i],delay=time-window.take.elapsed()
      if(delay>1)return setTimeout(step,Math.min(delay,120))
      window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key,shiftKey,bubbles:true,cancelable:true}))
      i++
    }
  }
  step()
}

async function perform(seat){
  const {page,keys,weapon,slot}=seat
  await page.waitForFunction(n=>window.take.count===n,fresh?2:1,{timeout:60000})
  const shape=seat.ready.chart
  assert.equal(shape.keys,keys)
  assert.equal(shape.id,chart.id)
  assert.equal(shape.weapon,weapon)
  assert.equal(seat.start.keys,keys===5?5:undefined)
  assert.equal(seat.ready.arts,1<<slot)
  assert.equal(seat.start.arts,1<<slot)
  const part=seat.part=keys===5?arrangeFive(chart):arrange(chart,shape)
  await page.evaluate(play,{notes:part.notes,keys})
  await at(page,keys===5?3880:13200)
  await page.waitForSelector(rack+'[data-active="'+slot+'"][data-uses="1"]')
  assert.equal(await page.textContent(rack+' .ra-chords > kbd'),keys===5?'L Shift':'Space')
  await shot(seat,'active')
  await Promise.all([seat.probe?.(),at(page,25000).then(()=>shot(seat,'holds'))])
  await page.locator('.rh-root #duet.verified').waitFor({timeout:41000})
  await page.waitForTimeout(350)
  await shot(seat,'verified')
  assert.equal(await page.locator('.rh-root #lanes > div').count(),keys)
  assert.ok((await page.textContent('.rh-root #credit')).includes(keys+'K'))
  assert.equal(await page.textContent('.rh-root #outcome'),'Duet victory')
  assert.match(await page.textContent('.rh-root #art-report'),keys===5?/Ghost Note/:/Riposte/)
}

function decode(edge,keys){
  assert.ok(Number.isInteger(edge)&&edge>=0&&edge<=0xffffffff)
  if(keys===5){
    const code=edge&15
    assert.ok(code<14)
    return [((edge>>>4)-6000000)/1000,code<10?code>>>1:9-code,code<10?code&1:1]
  }
  const lane=(edge>>>1)&3
  return [(((edge&0x7fffffff)>>>3)-6000000)/1000,edge>=0x80000000?-lane-1:lane,edge&1]
}

async function verify(seat){
  const {page,keys,part,submit,edges,slot,verdict,longest,name}=seat
  assert.ok(longest<=512)
  assert.equal(submit.total,edges.length)
  assert.equal(submit.meta.keys,keys)
  assert.equal(submit.meta.arts,1<<slot)
  const inputs=edges.map(edge=>decode(edge,keys))
  assert.deepEqual(inputs.filter(([,lane])=>lane<0).map(e=>e.slice(1)),[[-slot-1,1]])
  const counts=Array.from({length:keys},(_,i)=>part.notes.filter(n=>n.lane===i).length)
  assert.ok(counts.every(n=>n>0))
  for(const [i,count] of counts.entries()){
    for(const down of [0,1])
      assert.equal(inputs.filter(([,lane,on])=>lane===i&&on===down).length,count)
  }
  const replay={...submit.meta,inputs}
  const judge=seat.judge=replayJudge(part,replay)
  const {stats}=judge
  assert.ok(verdict.verified&&verdict.victory)
  assert.ok(stats.accuracy>.95&&stats.stamina===0)
  assert.equal(verdict.personal.keys,keys===5?5:undefined)
  for(const key of ['score','accuracy','hp','stamina','fullCombo'])assert.equal(verdict.personal[key],stats[key])
  assert.equal(verdict.personal.contribution,Math.min(1.25,judge.work/judge.staminaTarget))
  assert.equal(Number((await page.textContent('.rh-root #score')).replace(/\D/g,'')),stats.score)
  const guest=await page.evaluate(name=>({
    codex:JSON.parse(localStorage.getItem('haven.guest.codex.1.'+name)),
    hunter:JSON.parse(localStorage.getItem('haven.guest.hunter.1.'+name)),
    arts:Number(localStorage.getItem('haven.arts.1.'+name))
  }),name)
  assert.equal(guest.codex.clears,2)
  assert.equal(guest.hunter?.rank,keys===5?'F':undefined)
  assert.equal(guest.arts,1<<slot)
  if(keys===5){
    const saved=await page.evaluate(()=>new Promise((resolve,reject)=>{
      const open=indexedDB.open('ssg:rhythm-haven:records')
      open.onerror=()=>reject(open.error)
      open.onsuccess=()=>{
        const db=open.result,read=db.transaction('best').objectStore('best').getAll()
        read.onerror=()=>reject(read.error)
        read.onsuccess=()=>resolve(read.result.map(v=>JSON.parse(v)))
        db.close()
      }
    }))
    assert.deepEqual(saved.filter(r=>r.keys===5),[replay])
    if(fresh)assert.deepEqual(saved.filter(r=>r.keys===4),[seat.original])
  }
  return {keys,weapon:part.weapon,score:stats.score,misses:stats.misses,accuracy:stats.accuracy,
    counts,casts:judge.casts,packetsMaxBytes:longest,edges:edges.length,shared:verdict.synchronized}
}

async function back(seat,code){
  const {page,sockets}=seat
  await page.click('.rh-root #back')
  await page.click('#rh-explore')
  await page.waitForSelector(town)
  assert.equal(await page.textContent('#copy strong'),code)
  if(drop){
    const connected=sockets.filter(ws=>!ws.isClosed()).map(ws=>{
      const url=new URL(ws.url())
      return live?url.hostname:url.port
    }).sort()
    assert.deepEqual(connected,live?
      ['super-saiyan-gogeta-battle.ratom-us.workers.dev','super-saiyan-gogeta-rooms.ratom-us.workers.dev']:
      ['8787','8788'])
  }else assert.ok(sockets.length===2&&sockets.every(ws=>!ws.isClosed()))
  await page.keyboard.press('k')
  await page.waitForSelector(book+' .ka-points[data-total="1"][data-free="0"]')
  await page.keyboard.press('Escape')
}

async function earnPoints(a,b){
  await both(async({page})=>{
    await page.waitForSelector(town)
    assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage).filter(k=>
      /^haven\.(guest\.(codex|hunter)|arts)\./.test(k))),[])
    await page.click('#rh-return')
    await page.waitForSelector(fifth)
    assert.ok(await page.isDisabled(fifth))
    await page.click('[data-weapon=longsword]')
  })
  await a.page.click('#rh-start')
  await b.page.locator('#rh-start span').filter({hasText:'Join duet'}).waitFor({timeout:60000})
  await b.page.click('#rh-start')
  report.opening=await both(async seat=>{
    const {page}=seat
    await page.waitForFunction(()=>window.take.count===1,null,{timeout:60000})
    assert.equal(seat.ready.chart.keys,4)
    assert.equal(seat.ready.arts,undefined)
    await page.evaluate(play,{notes:chart.notes,keys:4,unarmed:true})
    await page.locator('.rh-root #duet.verified').waitFor({timeout:70000})
    await shot(seat,'first')
    const {submit,edges,verdict}=seat
    assert.ok(verdict.victory&&verdict.verified)
    assert.equal(submit.total,edges.length)
    assert.equal(submit.meta.arts,undefined)
    const replay=seat.original={...submit.meta,inputs:edges.map(e=>decode(e,4))}
    const {stats}=replayJudge(chart,replay)
    assert.equal(stats.score,verdict.personal.score)
    assert.ok(stats.accuracy>.95&&stats.hp>0&&stats.stamina===0)
    await page.click('.rh-root #back')
    await page.waitForSelector('#rh-best')
    await page.click('#rh-explore')
    await page.waitForSelector(town)
    Object.assign(seat,{ready:null,submit:null,start:null,verdict:null,received:[],edges:[]})
    return {score:stats.score,shared:verdict.synchronized}
  })
  console.log('Two fresh guests earned their first point in a four-key duet',report.opening)
}

async function earnRank(seat){
  const {page,name}=seat
  await walk(page,'x',-6.4)
  await walk(page,'z',9)
  await goBoard(page)
  await page.click('.rh-choices [data-choice=trial]')
  await page.waitForSelector('.rh-choices [data-choice=four]')
  assert.equal(await page.locator('.rh-choices [data-choice=five]').count(),0)
  await page.click('.rh-choices [data-choice=four]')
  await playOar(page,trial)
  await page.locator('.rh-root #retry').waitFor({timeout:59000})
  assert.equal(await page.textContent('.rh-root #outcome'),'Rank F · Trial passed')
  await shot(seat,'hunter')
  report.hunter=await page.evaluate(name=>JSON.parse(localStorage.getItem('haven.guest.hunter.1.'+name)),name)
  assert.equal(report.hunter?.rank,'F')
  await page.click('.rh-root #back')
  await page.waitForSelector('.rh-town[data-zone=tavern]')
  await walk(page,'z',3.8)
  await page.waitForSelector('.rh-town[data-near=exit]')
  await page.keyboard.press('e')
  await page.waitForSelector(town)
  console.log('Host earned rank F at the Knotted Oar',report.hunter)
}

try{
  const a=await open()
  const code=await a.page.textContent('#copy strong')
  assert.match(code,/^[A-Z0-9]{6}$/i)
  const b=await open(code)
  await a.page.click('#haven-world')
  if(fresh){
    await earnPoints(a,b)
    await earnRank(a)
  }
  await both(configure)
  console.log('Rank gate and independent lane bindings verified')
  await a.page.click('#rh-start')
  await b.page.locator('#rh-start span').filter({hasText:'Join duet'}).waitFor({timeout:60000})
  await b.page.click('#rh-start')
  await both(perform)
  report.players=await both(verify)
  assert.ok(Number.isFinite(a.start.start))
  assert.equal(a.start.start,b.start.start)
  for(const [here,peer] of [[a,b],[b,a]]){
    assert.deepEqual(here.verdict.personal,peer.verdict.partner)
    const signature=({index,lane,phase})=>[index,lane,phase].join('/')
    const observed=here.received.map(signature),expected=peer.judge.events.map(signature)
    if(drop){
      let cursor=0
      for(const event of observed){
        const i=expected.indexOf(event,cursor)
        assert.ok(i>=cursor,'Missing, repeated or out-of-order strike '+event)
        cursor=i+1
      }
      assert.ok(observed.length>0)
      ;(report.strikes??=[]).push({keys:here.keys,received:observed.length,expected:expected.length})
    }else assert.deepEqual(observed,expected)
  }
  const shared=new Set(a.judge.events.filter(e=>e.grade!=='miss'&&b.judge.events.some(f=>
    f.grade!=='miss'&&e.target===f.target&&Math.abs(e.time-f.time)<=50)).map(e=>e.target))
  assert.ok(shared.size>0)
  for(const seat of seats)assert.equal(seat.verdict.synchronized,shared.size)
  console.log('Independent replays, strike order and duet verdicts verified',report.players)
  await both(seat=>back(seat,code))
  // The local fixture has no 4K best. The public opening earned a separate
  // one, without a Shift modifier or a technique activation.
  const page=a.page
  await page.click('#rh-return')
  if(await page.getAttribute(fifth,'aria-pressed')!=='true')await page.click(fifth)
  await page.waitForSelector('#rh-best')
  await page.click(fifth)
  if(fresh)await page.waitForSelector('#rh-best')
  else{
    await page.waitForTimeout(400)
    assert.ok(await page.isHidden('#rh-best'))
  }
  await page.click(fifth)
  await page.click('#rh-best')
  await page.waitForFunction(n=>window.take.count===n,fresh?3:2)
  await at(page,2900)
  await page.waitForSelector(rack+'[data-active="0"][data-uses="1"]')
  assert.equal(await page.textContent(rack+' .ra-chords > kbd'),'L Shift')
  await shot(a,'replay')
  await page.click('#rh-stop')
  assert.deepEqual(report.errors,[])
  report.passed=true
  console.log('Five-key personal best, restored art and separate four-key book verified')
}catch(error){
  report.passed=false
  report.failure=error.message
  await Promise.allSettled(seats.map(async seat=>{
    if(!drop)console.error('Guest',seat.keys,await read(seat.page).catch(()=>null),
      await seat.page.locator('.rh-status').textContent({timeout:500}).catch(()=>null))
    await shot(seat,'failure')
  }))
  console.error(report.errors.slice(0,4))
  throw error
}finally{
  await browser.close()
  await writeFile(dir+'/summary.json',JSON.stringify(report,null,2))
}
