// node tools/haven/profileWalk.js after npm run haven, or --public <revision prefix>.
// Only fresh guests in our own new room. Observe messages and audio origins,
// never write to storage or reach inside the game to manufacture marks.
import assert from 'node:assert/strict'
import { mkdir,writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { chart } from '../../game/haven/bellhart.js'
import { arrange } from '../../game/haven/quantum.js'
import { replayJudge } from '../../game/haven/timing.js'
import { measure } from '../../game/haven/musicianship.js'
import { swatches } from '../../game/haven/appearance.js'

const [mode,revision,...extra]=process.argv.slice(2)
const live=mode==='--public'
assert.ok(!extra.length && (process.argv.length===2 ||
  live&&/^[0-9a-f]{7,40}$/.test(revision??'')),'Expected no arguments or --public <revision prefix>')
const base=live?'https://geekiie.github.io/super-saiyan-gogeta/':'http://localhost:'+Number(process.env.PORT||5173)+'/'
const response=await fetch(base+'manifest.json?v='+Date.now(),{redirect:'error',signal:AbortSignal.timeout(15000)})
assert.ok(response.ok,'Missing manifest')
const manifest=await response.json()
assert.ok(!live||manifest.revision.startsWith(revision),'Unexpected revision '+manifest.revision)
for(const file of ['profile.js','profile.css','callingCard.js','musicianship.js'])
  assert.ok(manifest.files['haven/'+file],'Missing '+file)
const url=base+(live?'?proof='+manifest.revision:'?localRooms')
const outside=live?/^(?!wss:\/\/super-saiyan-gogeta-(?:rooms|battle)\.ratom-us\.workers\.dev\/)/:
  /^(?!ws:\/\/(?:127\.0\.0\.1|localhost):(?:8787|8788)\/)/
const dir='output/playwright/haven/profile/'+(live?manifest.revision.slice(0,10):'local')
const names=['Egret','Albatross'],aliases=['Starling','Fox Sparrow'],looks=['110243','362465']
const weapons=['longsword','hammer']
const town='.rh-town[data-partner=yes]',dialog='dialog.rh-profile[open]',peer='.hp-pair [data-pair=peer]'
const seats=[],both=fn=>Promise.all(seats.map(fn))
const shot=({page,i},tag)=>page.screenshot({path:dir+'/'+tag+'-'+i+'.png'})
const report={revision:manifest.revision,live,checks:[],errors:[],players:[]}
function check(message){report.checks.push(message);console.log(message)}
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:[
  '--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows']})

function observe(duration){
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args){
    const result=start.apply(this,args)
    if(!this.loop&&Math.abs(this.buffer?.duration*1000-duration)<12){
      const ctx=this.context,when=args[0],offset=args[1]||0
      window.elapsed=()=>{
        const stamp=ctx.getOutputTimestamp()
        return (stamp.contextTime-when+offset)*1000+performance.now()-stamp.performanceTime
      }
    }
    return result
  }
}
function packet(seat,sent,payload){
  if(typeof payload!=='string'||!payload.startsWith('{'))return
  if(aliases.some(alias=>payload.includes(alias)))report.errors.push('Private alias transmitted')
  const m=JSON.parse(payload)
  if(m.type!=='haven')return
  if(m.op==='profile'){
    if(Buffer.byteLength(payload)>512||Object.keys(m).some(k=>!(k==='v'&&m.v===2&&!Object.hasOwn(m,'card'))&&!['type','op','card'].includes(k)))
      report.errors.push('Unexpected profile packet')
    if(!sent&&m.card)seat.cards.push(m.card)
  }
  if(sent&&m.op==='ready')seat.selection=m.chart
  if(sent&&m.op==='submit')seat.submit=m
  if(sent&&m.op==='edges')seat.edges.push(...m.edges)
  if(!sent&&m.op==='verdict')seat.verdict=m.result
  if(!sent&&m.op==='reject')report.errors.push('Rejected · '+m.reason)
}
async function open(code){
  const i=seats.length,viewport=i?{width:960,height:600}:{width:1280,height:800}
  const page=await browser.newPage({viewport,serviceWorkers:'block'})
  const seat={i,page,cards:[],edges:[],sockets:[]}
  seats.push(seat)
  page.setDefaultTimeout(15000)
  page.on('pageerror',e=>report.errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,250))})
  await page.routeWebSocket(outside,ws=>{report.errors.push('Unexpected socket');ws.close()})
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort())
  page.on('websocket',ws=>{
    seat.sockets.push(ws)
    ws.on('framereceived',({payload})=>packet(seat,false,payload))
    ws.on('framesent',({payload})=>packet(seat,true,payload))
  })
  await page.addInitScript(observe,chart.duration)
  await page.goto(url)
  await page.fill('#nickname',names[i])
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
async function dress({i,page}){
  await page.waitForSelector(town)
  if(!live)await page.waitForFunction(()=>!document.querySelector('.rh-passport')||
    document.querySelector('#rh-passport').textContent==='Sign in')
  await page.click('#rh-style')
  await page.fill('.rh-tailor input',aliases[i])
  for(const [k,n] of [...looks[i]].entries())await page.click('.rh-tailor [data-choice="'+k+'"][data-value="'+n+'"]')
  await page.click('#rh-sew')
  await page.waitForSelector(town+'[data-look="'+looks[i]+'"][data-partner-look="'+looks[1-i]+'"]')
}
async function inspect(seat,other,played){
  const {page,i}=seat,owner=other?1-i:i
  const expected=played?seats[owner].mark:null
  await page.waitForFunction(([name,played])=>document.querySelector('.hp-name').textContent===name &&
    !!document.querySelector('.hp-best span')===played,[other?names[owner]:aliases[i],played])
  assert.match(await page.textContent('.hp-owner'),other?/unverified/i:/local guest/i)
  assert.equal(await page.textContent('.hp-points'),played?'1':'0')
  assert.equal(await page.textContent('.hp-rank'),'F−')
  assert.deepEqual(await page.locator('.hp-rose button strong').allTextContents(),
    Array.from({length:8},(_,k)=>String(expected?.axes[k]?.value??'—')))
  const palette=swatches.map((row,k)=>Object.values(row[looks[owner][k+1]].colors).map(c=>parseInt(c,16)))
  const present=await page.locator('.hp-plate canvas').evaluate((c,palette)=>{
    const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data,colors=new Set()
    for(let i=0;i<pixels.length;i+=4)colors.add(pixels[i]*65536+pixels[i+1]*256+pixels[i+2])
    return palette.map(ramp=>ramp.some(c=>colors.has(c)))
  },palette)
  assert.deepEqual(present,[true,true,true,true,true],'Missing portrait dyes for '+owner)
  if(played){
    assert.match(await page.textContent('.hp-records'),/Bellhart/)
    assert.equal(await page.textContent('.hp-best strong'),expected.score.toLocaleString('en-US'))
    assert.equal((await page.textContent('.hp-best span')).toLowerCase(),'bellhart · '+weapons[owner])
  }
}
async function empty(seat){
  const {page,i}=seat
  if(i){
    await page.click('#rh-journal')
    await page.click('#rh-profile')
  }else await page.keyboard.press('p')
  await page.waitForSelector(dialog)
  await inspect(seat,false,false)
  await page.waitForSelector(peer)
  await page.keyboard.press('e')
  await inspect(seat,true,false)
  await shot(seat,'empty')
  const position=()=>page.locator(town).evaluate(el=>[el.dataset.x,el.dataset.z])
  const before=await position()
  await page.keyboard.down('d')
  for(const key of ['j','v','m','c','ArrowRight','Enter'])await page.keyboard.press(key)
  await page.waitForTimeout(380)
  await page.keyboard.up('d')
  assert.deepEqual(await position(),before)
  assert.equal(await page.locator('dialog[open],.rh-journal:visible').count(),1)
  assert.equal(await page.textContent('.hp-tabs [aria-pressed=true]'),'Longsword')
  assert.match(await page.textContent('.hp-reading'),/Speed.*Not measured/)
  await page.keyboard.press('q')
  await inspect(seat,false,false)
  await page.keyboard.press(i?'p':'Escape')
  await page.waitForSelector(dialog,{state:'hidden'})
  assert.equal(await page.locator('#leave:visible').count(),0,'Closing profile paused the game')
  await page.click('#rh-return')
  await page.click('[data-weapon='+weapons[i]+']')
}
async function play(seat){
  const {page,i}=seat
  await page.waitForFunction(()=>!!window.elapsed,null,{timeout:60000})
  assert.equal(seat.selection?.id,chart.id)
  assert.equal(seat.selection.weapon,weapons[i])
  const part=i?arrange(chart,seat.selection):chart
  await page.evaluate(notes=>{
    const edges=notes.flatMap(({time,end,lane})=>[[time,lane,'keydown'],[end??time+52,lane,'keyup']])
    edges.sort((a,b)=>a[0]-b[0])
    let i=0
    function advance(){
      while(i<edges.length){
        const [target,lane,type]=edges[i],delay=target-window.elapsed()
        if(delay>1)return setTimeout(advance,Math.min(140,delay))
        const key='dfjk'[lane]
        window.dispatchEvent(new KeyboardEvent(type,{code:'Key'+key.toUpperCase(),key,bubbles:true}))
        i++
      }
    }
    advance()
  },part.notes)
  await page.waitForSelector('.rh-root #duet.verified',{timeout:80000})
  assert.ok(seat.verdict?.verified&&seat.verdict.victory)
  assert.equal(seat.submit.total,seat.edges.length)
  const inputs=seat.edges.map(edge=>[((edge>>>3)-6000000)/1000,(edge>>>1)&3,edge&1])
  const {stats,events}=replayJudge(part,{...seat.submit.meta,inputs})
  assert.equal(stats.score,seat.verdict.personal.score)
  assert.ok(stats.accuracy>.95)
  seat.mark=measure(part,stats,events)
  assert.ok(seat.mark)
  const stored=await page.evaluate(name=>JSON.parse(localStorage.getItem('haven.guest.marks.1.'+name)),names[i])
  assert.deepEqual(stored,[seat.mark])
  report.players[i]={...seat.mark,verified:true}
  await page.click('.rh-root #back')
  await page.click('#rh-explore')
  await page.waitForSelector(town)
}
async function earned(seat){
  const {i,page,cards,sockets}=seat
  await page.keyboard.press('p')
  await page.waitForSelector(dialog)
  await inspect(seat,false,true)
  await shot(seat,'earned')
  await page.click(peer)
  await inspect(seat,true,true)
  await page.locator('.hp-rose button').last().click()
  assert.match(await page.textContent('.hp-reading strong'),i?/6 samples/:/Not measured/)
  await shot(seat,'peer')
  await page.keyboard.press('End')
  assert.equal(await page.textContent('.hp-tabs [aria-pressed=true]'),'Daggers')
  assert.equal(await page.locator('.hp-rose [data-empty=true]').count(),8)
  await page.keyboard.press('Home')
  await inspect(seat,true,true)
  assert.ok(cards.length>=2)
  assert.ok(sockets.length===2&&sockets.every(ws=>!ws.isClosed()),'Connection changed')
}

try{
  const a=await open()
  const code=await a.page.textContent('#copy strong')
  assert.match(code,/^[A-Z0-9]{6}$/i)
  const b=await open(code)
  await a.page.click('#haven-world')
  await both(dress)
  await both(empty)
  check('Two portraits, private names, P and Journal entry, movement blocked, skill and weapon controls, P and Escape exit')
  await both(({page})=>page.click('#rh-start'))
  await both(play)
  check('Longsword and hammer duet, verified verdicts and stored marks match independent replay')
  await both(earned)
  check('Both local and peer displays reflect the right marks, missing evidence and codex')
  await b.page.close()
  await a.page.waitForSelector(peer,{state:'hidden'})
  await inspect(a,false,true)
  await shot(a,'disconnected')
  assert.deepEqual(report.errors,[])
  check('Partner disconnect returns reader to their own profile. No alias sent over the wire')
  report.passed=true
}catch(error){
  report.passed=false
  report.failure=error.message
  await Promise.allSettled(seats.map(async seat=>{
    console.error('Guest',seat.i,'cards',seat.cards.length,await seat.page.locator('.hp-card').textContent({timeout:500}).catch(()=>null))
    await shot(seat,'failure')
  }))
  console.error(report.errors.slice(0,5))
  throw error
}finally{
  await browser.close()
  await writeFile(dir+'/summary.json',JSON.stringify(report,null,2))
}
