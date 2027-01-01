// npm run haven, then node tools/haven/oarWalk.js. For a published build
// pass --public <revision prefix>. Uses fresh guest rooms, never a live room
// code or an existing profile. No changes to saves, clocks or Web Audio.
import assert from 'node:assert/strict'
import { mkdir,writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { chart,rehearsal } from '../../game/haven/oar.js'

const town='.rh-town',tavern=town+'[data-zone=tavern]',result='.rh-root #'
const choice=id=>'.rh-choices [data-choice='+id+']'
const position=page=>page.locator(town).evaluate(el=>({...el.dataset}))

async function walk(page,axis,goal) {
  for(let i=0;i<5;i++) {
    const gap=goal-Number((await position(page))[axis])
    if(Math.abs(gap)<.22)return
    const key=axis==='x'?gap>0?'d':'a':gap>0?'s':'w',run=Math.abs(gap)>3
    if(run)await page.keyboard.down('Shift')
    await page.keyboard.down(key)
    try {
      await page.waitForFunction(({axis,goal,gap,run})=>{
        const pos=Number(document.querySelector('.rh-town').dataset[axis])
        return Math.sign(gap)*(goal-pos)<(run?.18:.09)
      },{axis,goal,gap,run},{timeout:12000})
    } finally {
      await page.keyboard.up(key)
      if(run)await page.keyboard.up('Shift')
    }
    await page.waitForTimeout(130)
  }
  assert.fail('Blocked at '+JSON.stringify(await position(page)))
}

// The keeper test shares this physical route and input driver. Enter from
// the start of Dunlin, or return to the board from Hob's pans on foot.
export async function goBoard(page) {
  await page.waitForSelector(town)
  if((await position(page)).zone==='dunlin') {
    await walk(page,'x',-15.95)
    await walk(page,'z',1.1)
    assert.equal((await position(page)).near,'tavern')
    await page.keyboard.press('e')
  }
  await page.waitForSelector(tavern)
  await walk(page,'z',-3.47)
  await walk(page,'x',4.6)
  assert.equal((await position(page)).near,'board')
  await page.keyboard.press('e')
  await page.waitForSelector(choice('trial'))
}

export async function observeOar(page) {
  await page.addInitScript(duration=>{
    const probe=window.oarProbe={takes:[],cues:[],loops:[]}
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args) {
      const result=start.apply(this,args)
      const ms=Math.round(this.buffer?.duration*1000)
      if(this.loop&&ms>60000)probe.loops.push(ms)
      if(!this.loop&&Math.abs(ms-duration)<12) {
        const ctx=this.context,when=args[0],offset=args[1]??0
        const take={ms,errors:[],space:0,ended:false}
        probe.takes.push(take)
        take.elapsed=()=>{
          const stamp=ctx.getOutputTimestamp()
          return (stamp.contextTime-when+offset)*1000+performance.now()-stamp.performanceTime
        }
        this.addEventListener('ended',()=>{take.ended=true})
      }else if(!this.loop&&probe.takes.length){
        const take=probe.takes.at(-1)
        if(!take.ended)probe.cues.push({take:probe.takes.length,at:take.elapsed(),ms})
      }
      return result
    }
  },chart.duration)
}

async function waitForTake(page,index) {
  await page.waitForFunction(n=>window.oarProbe.takes.length>=n,index,{timeout:32000})
}

// Use actual browser timestamps for every press and release, including
// held Space on the two long whistle notes. Never set event.timeStamp.
export async function playOar(page,part,playbackNumber=1) {
  await waitForTake(page,playbackNumber)
  await page.evaluate(({notes,keys,n})=>{
    const probe=window.oarProbe,take=probe.takes[n-1]
    const edges=notes.flatMap(({time,end,lane})=>[
      [time,lane,'keydown'],[end??time+54,lane,'keyup']
    ]).sort((a,b)=>a[0]-b[0])
    let i=0
    function schedule(){
      if(take.ended||probe.takes.length!==n)return
      while(i<edges.length) {
        const [at,lane,type]=edges[i],delay=at-take.elapsed()
        if(delay>1)return setTimeout(schedule,Math.min(delay,150))
        const key=(keys===5?'df jk':'dfjk')[lane]
        const code=key===' '?'Space':'Key'+key.toUpperCase()
        take.errors.push(-delay)
        if(code==='Space'&&type==='keydown')take.space++
        window.dispatchEvent(new KeyboardEvent(type,{code,key,bubbles:true,cancelable:true}))
        i++
      }
    }
    schedule()
  },{notes:part.notes,keys:part.keys,n:playbackNumber})
}

const nickname='Kay'
async function rank(page) {
  return page.evaluate(name=>JSON.parse(localStorage.getItem('haven.guest.hunter.1.'+name)),nickname)
}
async function journal(page,record) {
  await page.click('#rh-journal')
  const book=page.locator('.rh-journal')
  await book.waitFor()
  assert.equal(await book.locator('.rh-entries h4').filter({hasText:/^✓\s*All Hands · Hunter rank F$/}).count(),1)
  const seal=book.locator('.rh-items article').filter({hasText:/Hunter’s brass · F/})
  assert.equal(await seal.count(),1)
  assert.ok((await seal.textContent()).includes((100*record.accuracy).toFixed(2)+'%'))
  await seal.scrollIntoViewIfNeeded()
}
async function board(page,qualified) {
  await goBoard(page)
  await page.click(choice('trial'))
  await page.waitForSelector(choice('four'))
  assert.equal(await page.locator(choice('five')).count(),qualified?1:0)
  assert.match(await page.textContent('.rh-speech p'),qualified?/brass bell/i:/80%/)
}
async function at(page,n,ms) {
  await page.waitForFunction(({n,ms})=>window.oarProbe.takes[n-1]?.elapsed()>=ms,{n,ms},{timeout:50000})
}

async function perform(page,part,n,shot) {
  const bell=part.keys===5
  const name=bell?'five':'four'
  await page.click(choice(name))
  await playOar(page,part,n)
  await at(page,n,-1050)
  assert.equal((await position(page)).zone,'tavern')
  assert.equal(await page.textContent('.rh-vitals div+div span'),bell?'Brass bell':'Hunter trial')
  assert.equal(await page.textContent('.rh-vitals div+div b'),bell?'5 keys':'80% goal')
  const {width,height}=page.viewportSize()
  const box=await page.locator('canvas[aria-label^="Rhythm lanes"]:visible').boundingBox()
  assert.ok(box&&Math.abs(box.x-width*.117375)<1&&Math.abs(box.width-width*.2835)<1)
  assert.ok(Math.abs(box.height-height*.92)<1)
  await shot(name+'-stance')
  for(const [label,ms] of [['hold',12320],['turn',31200],['last',part.finalImpact+1590]]){
    await at(page,n,ms)
    await shot(name+'-'+label)
  }
  await page.locator(result+'retry').waitFor()
  await page.waitForTimeout(460)
  await shot(name+'-result')
  const field=id=>page.textContent(result+id)
  assert.equal(await field('title'),chart.title)
  assert.equal(await field('outcome'),bell?'Bell rehearsal':'Rank F · Trial passed')
  assert.ok((await field('credit')).includes(part.keys+'K'))
  assert.ok(await field('coaching'))
  assert.equal(await page.locator(result+'lanes > div').count(),part.keys)
  assert.ok(await page.locator(result+'practice').isHidden())
  const score=Number((await field('score')).replace(/\D/g,''))
  const miss=Number(await field('miss'))
  const errors=await page.evaluate(n=>{
    const {takes,cues}=window.oarProbe
    const take=takes[n-1]
    const hits=cues.filter(c=>c.take===n&&c.at>=1800&&c.at<41700)
    const count=ms=>hits.filter(c=>Math.abs(c.ms-ms)<8).length
    const sorted=take.errors.map(Math.abs).sort((a,b)=>a-b)
    return {take:n,started:takes.length,durationMs:take.ms,edges:sorted.length,space:take.space,
      p95Ms:Math.round(sorted[Math.floor(sorted.length*.95)]*100)/100,copper:count(750),bell:count(1500)}
  },n)
  console.log(name,{score,miss,...errors})
  assert.equal(errors.started,n,'Extra song source')
  assert.equal(errors.edges,part.notes.length*2)
  assert.equal(errors.space,bell?part.notes.filter(note=>note.lane===2).length:0)
  const judgements=lane=>part.notes.reduce((sum,p)=>sum+(!lane||lane(p.lane)?p.end==null?1:2:0),0)
  const bellEdges=bell?judgements(lane=>lane===2):0
  assert.ok(score>=950000,'Low synthetic accuracy')
  assert.ok(errors.copper>=judgements()-bellEdges-2*miss,'Missing pan cues')
  assert.ok(Math.abs(errors.bell-bellEdges)<=2*miss,'Incorrect shipbell count')
  return {keys:part.keys,score,miss,...errors}
}

async function codex(page) {
  // Guest points are computed from personal clear records. Check the
  // visible volumes and ensure there are no saved records of any kind.
  const records=await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('haven.guest.codex.')))
  assert.deepEqual(records,[])
  await page.keyboard.press('c')
  await page.click('#rh-codex')
  for(const id of ['bellhart','windray']){
    await page.click('.rc-creatures [data-id='+id+']')
    assert.equal(await page.textContent('.rc-turn'),'Unidentified')
    assert.equal(await page.locator('.rc-seal').count(),0)
  }
  await page.click('.rc-close')
  await page.click('#rh-explore')
  await page.waitForSelector(tavern)
}

async function main() {
  const [mode,revision,...extra]=process.argv.slice(2),live=mode==='--public'
  assert.ok(!extra.length&&(process.argv.length===2||
    live&&/^[0-9a-f]{7,40}$/.test(revision??'')),'Expected no arguments or --public <revision prefix>')
  const base=live?'https://geekiie.github.io/super-saiyan-gogeta/':'http://127.0.0.1:'+Number(process.env.PORT||5173)+'/'
  const response=await fetch(base+'manifest.json?v='+Date.now(),{redirect:'error',signal:AbortSignal.timeout(15000)})
  assert.ok(response.ok,'Missing manifest')
  const manifest=await response.json()
  assert.ok(!live||manifest.revision.startsWith(revision),'Unexpected revision '+manifest.revision)
  for(const file of ['haven/oar.js','haven/music/oar.json'])assert.ok(manifest.files[file],file)
  const url=base+(live?'?proof='+manifest.revision:'?localRooms')
  const outside=live?/^(?!wss:\/\/super-saiyan-gogeta-(?:rooms|battle)\.ratom-us\.workers\.dev\/)/:
    /^(?!ws:\/\/127\.0\.0\.1:(?:8787|8788)\/)/
  const dir='output/playwright/haven/oar/'+(live?manifest.revision.slice(0,10):'local')
  const viewport={width:1280,height:800}
  const report={revision:manifest.revision,live,viewport,takes:[],errors:[]}
  await mkdir(dir,{recursive:true})
  const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:[
    '--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows']})
  const page=await browser.newPage({viewport,serviceWorkers:'block'})
  const shot=name=>page.screenshot({path:dir+'/'+name+'.png'})
  const sockets=[]
  async function enter(){
    sockets.length=0
    await page.goto(url)
    await page.fill('#nickname',nickname)
    await page.click('#create')
    await page.waitForSelector('#hud:not([hidden])',{state:'attached'})
    await page.waitForTimeout(800)
    await page.evaluate(()=>document.exitPointerLock())
    const code=await page.textContent('#copy strong')
    assert.match(code,/^[A-Z0-9]{6}$/i)
    await page.click('#haven-world')
    await page.waitForSelector(town+'[data-zone=dunlin]')
    return code
  }
  async function connected(code) {
    assert.equal(await page.textContent('#copy strong'),code)
    assert.ok(sockets.length===2&&sockets.every(ws=>!ws.isClosed()),'A socket reconnected')
  }
  try{
    page.setDefaultTimeout(23000)
    page.on('pageerror',e=>report.errors.push(e.message))
    page.on('console',m=>{
      if(m.type()==='error'||/Could not decode|Sound output unavailable|WebGL.*(?:invalid|lost)/i.test(m.text()))
        report.errors.push(m.text().slice(0,300))
    })
    await page.routeWebSocket(outside,ws=>{report.errors.push('Unexpected socket');ws.close()})
    await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort())
    page.on('websocket',ws=>sockets.push(ws))
    await observeOar(page)
    const code=await enter()
    assert.equal(await rank(page),null)
    await board(page,false)
    await shot('board')
    const earned=await perform(page,chart,1,shot)
    report.takes.push(earned)
    const record=await rank(page)
    assert.equal(record?.rank,'F')
    assert.equal(record.score,earned.score)
    assert.equal(record.fullCombo,earned.miss===0)
    report.hunter=record

    // Starting a retry must not undo a previous clear. Interrupt it from
    // the in-game Return button before the next result can overwrite it.
    await page.click(result+'retry')
    await waitForTake(page,2)
    await at(page,2,2500)
    assert.equal(await page.textContent('.rh-vitals div+div span'),'Hunter trial')
    await page.click('#rh-stop')
    await page.waitForSelector(tavern)
    assert.deepEqual(await rank(page),record)
    await journal(page,record)
    await shot('journal')
    await page.click('.rh-journal .rh-close')

    await board(page,true)
    await shot('bell')
    report.takes.push(await perform(page,rehearsal,3,shot))
    await page.click(result+'back')
    await page.waitForSelector(tavern)
    await shot('return')
    assert.deepEqual(await rank(page),record,'Rehearsal altered earned rank')
    await codex(page)
    await connected(code)

    // Reload into a new room using the original guest storage and no
    // seeded choices. Confirm the journal and the unlock are both intact.
    const next=await enter()
    assert.notEqual(next,code)
    assert.deepEqual(await rank(page),record)
    await journal(page,record)
    await shot('reload')
    await page.click('.rh-journal .rh-close')
    await board(page,true)
    await shot('unlocked')
    await connected(next)
    assert.deepEqual(report.errors,[])
    console.log('Guest hunter rank, trial retry, five-key bell, unmarked codex and fresh room passed')
  }catch(e){
    report.failure=e.message
    await shot('error').catch(()=>{})
    console.error(await position(page).catch(()=>null),report.errors)
    throw e
  }finally{
    await browser.close()
    await writeFile(dir+'/summary.json',JSON.stringify(report,null,2)+'\n')
  }
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)await main()
