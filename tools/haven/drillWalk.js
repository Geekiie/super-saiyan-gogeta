// npm run haven, then node tools/haven/drillWalk.js [--quick]
// Disposable solo guests. Full mode adds a real-time, deliberately weak
// performance in a separate context. Never speed up either clock.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright'
import {chart} from '../../game/haven/bellhart.js'
import {drills} from '../../game/haven/drills.js'

const quick=process.argv.includes('--quick')
const base='http://127.0.0.1:'+Number(process.env.PORT||5173)
const dir='output/playwright/haven/drills/'+(quick?'quick':'full')
const report={revision:(await (await fetch(base+'/manifest.json')).json()).revision,errors:[]}
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:[
  '--enable-unsafe-swiftshader','--disable-background-timer-throttling',
  '--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
const shot=(p,id)=>p.screenshot({path:dir+'/'+id+'.png'})
const modal='.rh-dialog[open]', result='.rh-root #outcome', hint='.rh-play .rh-hint'
const tap=(p,id)=>p.click('.rh-root #'+id)
const tip=p=>p.locator(hint).innerText()

function observe({name,rank}){
  if(location.hostname!=='127.0.0.1')return
  if(rank)localStorage.setItem('haven.guest.hunter.1.'+name,
    JSON.stringify({rank:'F',score:1000000,accuracy:1,fullCombo:true}))
  let count=0
  window.practice={count}
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(when,offset,...args){
    const result=start.call(this,when,offset,...args)
    if(!this.loop&&Math.abs(this.buffer?.duration-66)<.01){
      const ctx=this.context
      window.practice={count:++count,offset:offset||0,elapsed(){
        const {contextTime,performanceTime}=ctx.getOutputTimestamp()
        return (contextTime-when+(offset||0))*1000+performance.now()-performanceTime
      }}
    }
    return result
  }
}

async function open(name,rank=false){
  const page=await browser.newPage({viewport:{width:960,height:540},serviceWorkers:'block'})
  page.setDefaultTimeout(22000)
  await page.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
  await page.routeWebSocket(/^(?!ws:\/\/127\.0\.0\.1:(?:8787|8788)\/)/,ws=>{
    report.errors.push('Unexpected external socket')
    ws.close()
  })
  page.on('pageerror',e=>report.errors.push(String(e)))
  page.on('request',r=>{
    if(rank&&/\/haven\/character\/(start|finish)/.test(r.url()))report.errors.push('Practice requested a claim')
  })
  page.on('websocket',ws=>ws.on('framesent',({payload})=>{
    if(!rank||typeof payload!=='string'||!payload.startsWith('{'))return
    const {type,op}=JSON.parse(payload)
    if(type==='haven'&&['ready','performance','submit','edges','strike'].includes(op))
      report.errors.push('Practice emitted '+op)
  }))
  await page.addInitScript(observe,{name,rank})
  await page.goto(base+'/?localRooms')
  await page.fill('#nickname',name)
  await page.click('#create')
  await page.waitForSelector('#hud:not([hidden])',{state:'attached'})
  await page.waitForTimeout(720)
  await page.evaluate(()=>document.exitPointerLock())
  await page.click('#haven-world')
  await page.waitForFunction(()=>!document.querySelector('.rh-passport')||
    document.querySelector('#rh-passport').textContent==='Sign in')
  await page.click('#rh-return')
  await page.waitForSelector('#rh-start')
  return page
}

// Observe both durable progression and the browser's separate replay store.
async function progression(page){
  return page.evaluate(async()=>{
    const data=Object.fromEntries(Object.entries(localStorage).filter(([k])=>/^haven\.(guest|arts|relic)\./.test(k)))
    const name='ssg:rhythm-haven:records'
    if((await indexedDB.databases()).some(d=>d.name===name)){
      const read=r=>new Promise((resolve,reject)=>{
        r.onsuccess=()=>resolve(r.result)
        r.onerror=()=>reject(r.error)
      })
      const db=await read(indexedDB.open(name))
      data.replays=await read(db.transaction('best').objectStore('best').getAllKeys())
      db.close()
    }else data.replays=[]
    return data
  })
}

function play({notes,breakHolds=false}){
  const take=window.practice
  const edges=[]
  for(const n of notes){
    const key='dfjk'[n.lane]
    edges.push([n.time,key,true],[breakHolds?n.time+46:n.end??n.time+46,key,false])
  }
  edges.sort((a,b)=>a[0]-b[0])
  function step(){
    if(take!==window.practice)return
    while(edges.length){
      const [ms,key,down]=edges[0],wait=ms-take.elapsed()
      if(wait>1)return setTimeout(step,Math.min(wait,120))
      window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{
        key,code:'Key'+key.toUpperCase(),bubbles:true,cancelable:true}))
      edges.shift()
    }
  }
  step()
}
async function start(page,button,count){
  await tap(page,button)
  await page.waitForFunction(n=>window.practice.count===n,count,{timeout:50000})
  await page.waitForSelector('.rh-play:not([hidden])')
}
async function choose(page,id){
  await tap(page,'rh-practice')
  await page.waitForSelector(modal)
  const values=await page.locator('#rh-phrase option').evaluateAll(list=>
    list.filter(o=>o.value.startsWith('drill:')).map(o=>o.value))
  assert.ok(values.length>1)
  const option=id?'drill:'+id:values[0]
  assert.ok(values.includes(option),option)
  await page.selectOption('#rh-phrase',option)
  await page.waitForSelector('#rh-drill-tip')
  assert.ok((await page.innerText('#rh-drill-tip')).length>8)
  const safe=await page.locator(modal).evaluate(dialog=>{
    const rect=dialog.getBoundingClientRect()
    return rect.top>=0&&rect.left>=0&&rect.bottom<=innerHeight+1&&rect.right<=innerWidth+1
  })
  assert.ok(safe,'Practice dialog spills outside the viewport')
  return values
}
async function stats(page){
  await page.waitForSelector(result)
  const read=id=>page.locator('.rh-root #'+id).innerText()
  return {outcome:await read('outcome'),score:await read('score'),accuracy:await read('accuracy'),
    credit:await read('credit'),lanes:await page.locator('.rh-root #lanes > div').count()}
}

async function padCheck(page){
  await page.bringToFront()
  await tap(page,'rh-practice')
  await page.selectOption('#rh-arrange','daggers')
  const first=await page.locator('#rh-phrase option[value^="drill:"]').first().getAttribute('value')
  await page.selectOption('#rh-phrase',first)
  const preview=()=>page.evaluate(()=>({
    weapon:document.querySelector('#rh-arrange').value,pattern:document.querySelector('#rh-phrase').value,
    cue:document.querySelector('#rh-drill-tip').innerText,loop:document.querySelector('#rh-loop').checked
  }))
  await page.locator('#rh-loop').check()
  const initial=await preview()
  await page.evaluate(()=>{
    const pad={connected:true,mapping:'standard',axes:[0,0,.7,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]})
  })
  const press=i=>page.evaluate(async button=>{
    const device=navigator.getGamepads()[0]
    device.axes.fill(0)
    device.buttons[button]={pressed:true,value:1}
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
    await frame();await frame()
    device.buttons[button]={pressed:false,value:0}
    await frame();await frame()
  },i)
  await page.waitForFunction(()=>document.querySelector('.rh-keys kbd').innerText==='LT',null,{timeout:5000})
  assert.deepEqual(await preview(),initial)
  await press(4)
  assert.equal((await preview()).weapon,'longsword')
  await press(5)
  assert.deepEqual(await preview(),initial)
  await press(3)
  assert.deepEqual(await preview(),{...initial,loop:false})
  await press(3)
  assert.deepEqual(await preview(),initial)
  await press(13)
  const selected=await preview()
  await shot(page,'gamepad')
  assert.notEqual(selected.pattern,initial.pattern)
  assert.notEqual(selected.cue,initial.cue)
  assert.equal(selected.weapon,'daggers')
  assert.ok(selected.loop)
  await press(1)
  await page.waitForSelector(modal,{state:'hidden',timeout:3000})
  await page.evaluate(()=>delete navigator.getGamepads)
  report.simulatedPad={initial,selected}
}

async function practice(){
  const p=await open('Harp',true)
  const first=await progression(p)
  const list=drills(chart)
  const part=list.find(d=>d.notes.some(n=>n.end))??list[0]
  const values=await choose(p,part.id)
  assert.equal(values.length,list.length)
  assert.ok((await p.innerText('#rh-drill-tip')).includes(part.tip))
  await shot(p,'menu')
  await start(p,'rh-rehearse',1)
  await p.evaluate(play,{notes:part.notes})
  await p.waitForSelector(hint)
  assert.equal(await tip(p),part.tip)
  await p.waitForFunction(t=>window.practice.elapsed()>=t,part.notes[0].time-690)
  await shot(p,'active')
  report.four=await stats(p)
  assert.equal(report.four.lanes,4)
  assert.ok(parseFloat(report.four.accuracy)>85)
  assert.ok(await p.isHidden('.rh-root #point-report'))
  assert.ok(await p.isHidden('.rh-root #relic-report'))
  await shot(p,'results')
  await start(p,'replay',2)
  report.replay=await stats(p)
  for(const k of ['accuracy','score','credit','lanes'])assert.equal(report.four[k],report.replay[k])
  await start(p,'retry',3)
  await p.waitForSelector(hint)
  assert.equal(await tip(p),part.tip)
  await tap(p,'rh-stop')
  await p.waitForSelector('#rh-start')
  assert.ok(await p.isHidden('#rh-best'))
  assert.deepEqual(await progression(p),first)
  await choose(p,part.id)
  await p.locator('#rh-loop').check()
  await start(p,'rh-rehearse',4)
  await p.evaluate(play,{notes:part.notes,breakHolds:true})
  await p.waitForSelector('#rh-last')
  await p.waitForFunction(()=>window.practice.count===5 && document.querySelector('.rh-hint').textContent.startsWith('Last '))
  await p.evaluate(play,{notes:part.notes})
  await p.waitForSelector(hint,{state:'visible'})
  const feedback=await tip(p)
  assert.match(feedback,/Last \d+\.\d\d%.*Best /)
  assert.ok(parseFloat(feedback.slice(5))<100)
  assert.match(await p.innerText('.rh-foot span'),/Take 2/)
  await shot(p,'between-takes')
  await tap(p,'rh-last')
  await p.waitForSelector('#rh-last',{state:'hidden'})
  const last=await stats(p)
  const banner=await p.innerText('.rh-root #best')
  assert.match(banner,/Take 2 · Best /i)
  assert.ok(parseFloat(last.accuracy)>parseFloat(feedback.slice(5)))
  assert.ok(banner.endsWith(last.accuracy))
  await shot(p,'last-take')
  report.repeat={feedback,banner,last}
  await start(p,'replay',6)
  const repeated=await stats(p)
  assert.equal(repeated.score,last.score)
  assert.equal(await p.innerText('.rh-root #best'),'')
  await tap(p,'back')
  await p.waitForSelector('#rh-start')
  assert.deepEqual(await progression(p),first)
  await tap(p,'rh-practice')
  await p.waitForSelector(modal)
  await p.keyboard.press('Escape')
  await p.waitForSelector(modal,{state:'hidden'})
  await p.waitForSelector('#rh-start')
  await tap(p,'rh-fifth')
  let takes=6
  report.five=[]
  for(const weapon of ['daggers','hammer']){
    await p.click('[data-weapon="'+weapon+'"]')
    assert.equal(await p.locator('.rh-keys kbd').count(),5)
    const drills=await choose(p)
    await shot(p,'menu-'+weapon)
    await start(p,'rh-rehearse',++takes)
    await p.waitForSelector(hint)
    const advice=await tip(p)
    assert.ok(advice.length>8)
    if(weapon==='daggers'){
      const performance=await stats(p)
      assert.equal(performance.lanes,5)
      assert.match(performance.credit,/Daggers/i)
      await shot(p,'misses-5')
      await tap(p,'back')
    }else await tap(p,'rh-stop')
    await p.waitForSelector('#rh-start')
    assert.deepEqual(await progression(p),first)
    report.five.push({weapon,drills,advice})
  }
  console.log('Drill checks',report.four,report.five)
  await padCheck(p)
}

async function recommendation(){
  const p=await open('Lark')
  await start(p,'rh-start',1)
  await p.evaluate(play,{notes:chart.notes,breakHolds:true})
  await p.waitForSelector(result,{timeout:70000})
  const full=await stats(p)
  const choice=p.locator('.rh-root #rehearse')
  await choice.waitFor({timeout:3000})
  const advice=await choice.innerText()
  await shot(p,'recommendation')
  const before=await progression(p)
  await choice.click()
  if(await p.isVisible(modal))await tap(p,'rh-rehearse')
  await p.waitForFunction(()=>window.practice.count===2)
  await p.waitForSelector(hint)
  const cue=await tip(p)
  assert.ok(drills(chart).some(d=>d.tip===cue&&d.notes.some(n=>n.end)),'Expected a release drill')
  await shot(p,'suggested')
  await stats(p)
  assert.deepEqual(await progression(p),before)
  report.recommendation={full,advice,cue}
  console.log('Recommendation',report.recommendation)
}

try{
  const runs=await Promise.allSettled(quick?[practice()]:[practice(),recommendation()])
  for(const r of runs)if(r.status==='rejected')report.errors.push(r.reason.stack)
  if(report.errors.length)for(const [i,c] of browser.contexts().entries())await shot(c.pages()[0],'failure-'+i)
  assert.deepEqual(report.errors,[])
  report.passed=true
}finally{
  await browser.close()
  await writeFile(dir+'/summary.json',JSON.stringify(report,null,2))
}
