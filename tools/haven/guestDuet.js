// Shared two-performance browser harness for the Bellhart. Chrome profiles
// are disposable and start with virgin storage. Never seed or patch a save.
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {chart} from '../../game/haven/bellhart.js'
import {replayJudge} from '../../game/haven/timing.js'
import {read} from './duetWalk.js'
import {isRecording} from '../../shell/deferred.js'

export const town='.rh-town[data-zone=dunlin]',book='dialog.rh-arts[open]',hud='.rh-arts-hud:not([hidden])'
export const at=(page,ms)=>page.waitForFunction(t=>window.scoreClock.elapsed()>t,ms,{timeout:68000})
export const closeBook=async page=>{
  await page.keyboard.press('Escape')
  await page.waitForSelector(book,{state:'hidden'})
}

export async function waitInTown(page){
  await page.waitForSelector(town)
  await page.waitForFunction(()=>{
    const signIn=document.querySelector('#rh-passport')
    return !signIn||signIn.hidden||signIn.textContent==='Sign in'
  })
}

async function join({page,name},code){
  await page.fill('#nickname',name)
  if(code){
    await page.click('#join')
    await page.fill('#code',code)
    await page.click('#connect')
  }else await page.click('#create')
  await page.waitForSelector('#hud:not([hidden])',{state:'attached'})
  await page.waitForTimeout(750)
  await page.evaluate(()=>document.exitPointerLock())
  await page.waitForSelector('#haven-world')
}

// Keyboard events are synthetic. Their arrival times come from each
// browser's actual audio output clock and are subject to normal jitter.
export function play({notes,omit,casts=[]}){
  const edges=[]
  const key=(at,code,key,state)=>edges.push([at,code,key,state])
  for(const {time,lane,end} of notes){
    if(time===omit)continue
    const char='dfjk'[lane],code='Key'+char.toUpperCase()
    key(time,code,char,true)
    key(end??time+54,code,char,false)
  }
  for(const [at,code,char] of casts){
    key(at-100,'Space',' ',true)
    key(at,code,char,true)
    key(at+48,code,char,false)
    key(at+90,'Space',' ',false)
  }
  edges.sort((a,b)=>a[0]-b[0])
  let index=0
  function step(){
    while(index<edges.length){
      const [time,code,key,down]=edges[index],delay=time-window.scoreClock.elapsed()
      if(delay>1)return setTimeout(step,Math.min(180,delay))
      window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key,bubbles:true,cancelable:true}))
      index++
    }
  }
  step()
}

export async function verifiedReplay({page,round},mask,relic,minAccuracy=.95){
  const {verdict,part,edges,submit}=round
  assert.equal(submit.total,edges.length)
  for(const packet of [round.ready,round.start,submit.meta]){
    assert.equal(packet.arts,mask)
    assert.equal(packet.relic,relic)
  }
  assert.equal(submit.meta.keys,4)
  const inputs=edges.map(edge=>{
    const lane=(edge>>>1)&3
    return [(((edge&0x7fffffff)>>>3)-6000000)/1000,edge>=0x80000000?-lane-1:lane,edge&1]
  })
  const judge=round.judge=replayJudge(part,{...submit.meta,inputs})
  const {stats}=judge
  assert.ok(verdict.verified&&verdict.victory)
  for(const key of ['score','accuracy','hp','stamina','fullCombo'])assert.equal(verdict.personal[key],stats[key])
  assert.equal(verdict.personal.contribution,Math.min(1.25,judge.work/judge.staminaTarget))
  assert.equal(await page.textContent('.rh-root #outcome'),'Duet victory')
  const number=async id=>Number((await page.textContent('.rh-root #'+id)).replace(/[^0-9]/g,''))
  assert.equal(await number('score'),stats.score)
  assert.equal(await number('miss'),stats.misses)
  assert.ok(stats.accuracy>minAccuracy)
  assert.equal(stats.stamina,0)
  return {inputs,judge}
}

export async function guestDuet({name,guests,required=[]},scenario){
  const [mode,revision,...rest]=process.argv.slice(2)
  const live=mode==='--public'
  assert.ok(process.argv.length===2||live&&/^[0-9a-f]{7,40}$/.test(revision??'')&&!rest.length,
    'Expected no arguments or --public <revision prefix>')
  const base=live?'https://geekiie.github.io/super-saiyan-gogeta/':'http://127.0.0.1:'+Number(process.env.PORT||5173)+'/'
  const response=await fetch(base+'manifest.json?'+Date.now(),{redirect:'error',signal:AbortSignal.timeout(15000)})
  assert.ok(response.ok,'Missing manifest')
  const manifest=await response.json()
  assert.ok(!live||manifest.revision.startsWith(revision),'Unexpected revision '+manifest.revision)
  for(const file of ['arts','artsBook','artsHud','timing','ensemble',...required])assert.ok(manifest.files['haven/'+file+'.js'],file)
  const url=base+(live?'?proof='+manifest.revision:'?localRooms')
  const outside=live?/^(?!wss:\/\/super-saiyan-gogeta-(?:rooms|battle)\.ratom-us\.workers\.dev\/)/:
    /^(?!ws:\/\/127\.0\.0\.1:(?:8787|8788)\/)/
  const dir='output/playwright/haven/'+name+'/'+(live?manifest.revision.slice(0,10):'local')
  await mkdir(dir,{recursive:true})
  const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:[
    '--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows']})
  const report={revision:manifest.revision,live,rounds:[],errors:[]}
  const seats=[]
  const both=fn=>Promise.all(seats.map(fn))
  const shot=({page,index},tag)=>page.screenshot({path:dir+'/'+tag+'-'+index+'.png'})
  async function open(code){
    const index=seats.length
    const viewport=index?{width:960,height:540}:{width:1280,height:800}
    const page=await browser.newPage({viewport,serviceWorkers:'block'})
    page.setDefaultTimeout(22000)
    const seat={page,index,...guests[index],sockets:[],travel:{}}
    seats.push(seat)
    seat.downloads=[]
    const recordings=new Map(Object.entries(manifest.files).filter(([path])=>isRecording(path)).map(([path,hash])=>[hash,path]))
    page.on('request',r=>{
      const file=recordings.get(new URL(r.url()).pathname.split('/files/')[1])
      if(file)seat.downloads.push(file)
    })
    page.on('pageerror',e=>report.errors.push(e.stack||e.message))
    page.on('console',m=>{
      if(m.type()==='error'||/could not decode|webgl.*(?:invalid|lost)|sound output unavailable/i.test(m.text()))
        report.errors.push(m.text().slice(0,300))
    })
    await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort())
    await page.routeWebSocket(outside,ws=>{report.errors.push('Unexpected socket');ws.close()})
    page.on('websocket',ws=>{
      seat.sockets.push(ws)
      for(const [event,sent] of [['framesent',true],['framereceived',false]])ws.on(event,({payload})=>{
        if(typeof payload!=='string'||!payload.startsWith('{'))return
        const m=JSON.parse(payload),round=seat.round
        if(m.type==='haven'&&m.op==='travel')seat.travel[sent?'outgoing':'incoming']=m
        if(m.type!=='haven'||!round)return
        if(sent&&payload.length>512)report.errors.push('Oversized '+m.op)
        if(sent&&m.op==='ready')round.ready=m
        if(sent&&m.op==='submit')round.submit=m
        if(sent&&m.op==='edges'){
          if(m.offset!==round.edges.length)report.errors.push('Non-contiguous replay')
          round.edges.push(...m.edges)
        }
        if(!sent&&m.op==='start')round.start=m
        if(!sent&&m.op==='verdict')round.verdict=m.result
        if(!sent&&m.op==='strike')round.received.push(m.event)
        if(!sent&&m.op==='reject')report.errors.push(m.reason)
      })
    })
    await page.addInitScript(duration=>{
      const clock=window.scoreClock={songs:0}
      const start=AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start=function(...args){
        const result=start.apply(this,args)
        if(!this.loop&&Math.abs(this.buffer?.duration*1000-duration)<12){
          const ctx=this.context,when=args[0],offset=args[1]||0
          clock.songs++
          clock.elapsed=()=>{
            const {contextTime,performanceTime}=ctx.getOutputTimestamp()
            return (contextTime-when+offset)*1000+performance.now()-performanceTime
          }
        }
        return result
      }
    },chart.duration)
    const response=await page.goto(url)
    if(live){
      const html=await response.text(),boot=JSON.parse(html.match(/window\.__GAME__=(.*?);<\/script>/s)[1])
      assert.equal(boot.manifest.revision,manifest.revision)
      assert.equal(boot.streaming,true)
      assert.deepEqual(Object.keys(boot.sources).filter(isRecording),[])
      report.launchBytes=Buffer.byteLength(html)
    }
    await join(seat,code)
    return seat
  }

  async function round(armed,perform){
    for(const seat of seats)seat.round={edges:[],received:[]}
    for(const {page,index,weapon} of seats){
      if(index)await page.waitForSelector('#rh-return.rh-invite',{timeout:60000})
      await page.click('#rh-return')
      await page.click('[data-weapon='+(armed?weapon:'longsword')+']')
      await page.click('#rh-start')
    }
    const summary=await both(seat=>perform(seat,armed))
    const [a,b]=seats.map(s=>s.round)
    assert.equal(a.start.start,b.start.start)
    assert.deepEqual(a.verdict.personal,b.verdict.partner)
    assert.deepEqual(b.verdict.personal,a.verdict.partner)
    for(const [x,y] of [[a,b],[b,a]]){
      const hits=x.judge.events.filter(e=>e.grade!=='miss')
      const shared=new Set(hits.filter(e=>y.judge.events.some(f=>
        f.grade!=='miss'&&e.target===f.target&&Math.abs(e.time-f.time)<=50)).map(e=>e.target))
      assert.ok(shared.size>0)
      assert.equal(x.verdict.synchronized,shared.size)
      assert.equal(x.received.length,y.judge.events.length)
    }
    report.rounds.push(summary)
    console.log('Verified',summary)
    if(armed){
      report.downloads=seats.map(seat=>seat.downloads.slice())
      for(const files of report.downloads)assert.deepEqual(files,['audio/dunlin.json','haven/music/bellhart.json'])
      console.log('Recordings downloaded in two duets',report.downloads)
    }
    await both(async({page,sockets,weapon})=>{
      await page.click('.rh-root #back')
      if(armed&&weapon!=='longsword')await page.click('[data-weapon=longsword]')
      await page.waitForSelector('#rh-best')
      await page.click('#rh-explore')
      await page.waitForSelector(town+'[data-partner=yes]')
      assert.equal(await page.textContent('#copy strong'),room)
      assert.ok(sockets.length===2&&sockets.every(ws=>!ws.isClosed()))
    })
  }

  async function rejoin(seat){
    const {page}=seat
    await page.keyboard.press('Escape')
    await page.click('#leave')
    await page.waitForSelector('#nickname')
    await page.reload()
    await join(seat)
    await page.click('#haven-world')
    await page.waitForSelector(town)
  }

  let room
  try{
    const a=await open()
    room=await a.page.textContent('#copy strong')
    assert.match(room,/^[A-Z0-9]{6}$/i)
    await open(room)
    await a.page.click('#haven-world')
    await scenario({round,both,shot,rejoin})
    assert.deepEqual(report.errors,[])
    report.passed=true
    console.log(name,'walk complete')
  }catch(error){
    report.passed=false
    report.failure=error.message
    await Promise.allSettled(seats.map(async seat=>{
      console.error('Guest',seat.index,await read(seat.page).catch(()=>null),
        await seat.page.locator('.rh-status').textContent({timeout:600}).catch(()=>null))
      await shot(seat,'failure')
    }))
    console.error(report.errors.slice(0,4))
    throw error
  }finally{
    await browser.close()
    await writeFile(dir+'/summary.json',JSON.stringify(report,null,2))
  }
}
