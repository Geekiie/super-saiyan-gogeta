// npm run haven, then node tools/haven/questWalk.js [--small] [--video] [--skip-letter].
// Follow both banks on foot. Only the visible HUD and Web Audio output
// are observed. No jumps, direct story calls, fixture saves or time skips.
import assert from 'node:assert/strict'
import { mkdir,writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const small=process.argv.includes('--small')
const letter=!process.argv.includes('--skip-letter')
const viewport=small?{width:960,height:540}:{width:1440,height:900}
const dir='output/playwright/haven/quest'+(small?'-small':'')+(letter?'':'-pie')
const url='http://127.0.0.1:'+(process.env.PORT||5173)+'/?localRooms'
const faults=[],visited=[]
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',
  args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling',
    '--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
const p=await browser.newPage({viewport,...process.argv.includes('--video')&&{recordVideo:{dir,size:viewport}}})
const town=p.locator('.rh-town'),speech=p.locator('.rh-speech'),journal=p.locator('.rh-journal')
const read=()=>town.evaluate(el=>({...el.dataset}))
const shot=id=>p.screenshot({path:dir+'/'+id+'.png'})
const zone=id=>p.locator('.rh-town[data-zone="'+id+'"]').waitFor()
const press=key=>p.keyboard.press(key)
const select=id=>speech.locator('button[data-choice="'+id+'"]')
const waitClosed=el=>el.waitFor({state:'hidden'})
const log=async id=>{visited.push({id,...await read()});console.log(id)}
p.setDefaultTimeout(16000)
p.on('pageerror',e=>faults.push(e.message))
p.on('console',m=>{
  if (/Could not decode|Sound output unavailable|WebGL.*(?:ERROR|lost)/i.test(m.text())) faults.push(m.text())
})
p.on('websocket',socket=>{
  if (!socket.url().startsWith('ws://127.0.0.1:')) faults.push('Unexpected external socket')
})
await p.route(/^https?:\/\/(?!127\.0\.0\.1:)/,route=>route.abort())
await p.addInitScript(()=>{
  window.tunes=[]
  window.chimes=[]
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args) {
    const result=start.apply(this,args)
    if(this.loop && this.buffer?.duration>60) {
      const entry={duration:this.buffer.duration,ended:false}
      window.tunes.push(entry)
      this.addEventListener('ended',()=>{entry.ended=true})
    } else if(!this.loop && Math.abs(this.buffer?.duration-3.3)<.01 &&
        document.querySelector('.rh-speech:not([hidden]) button[data-choice="stone"]')) {
      window.chimes.push(this.playbackRate.value)
    }
    return result
  }
})

async function open() {
  await p.goto(url)
  await p.fill('#nickname','Sable')
  await p.click('#create')
  await p.waitForSelector('#hud:not([hidden])',{state:'attached'})
  await p.waitForTimeout(800)
  await p.evaluate(()=>document.exitPointerLock())
  await p.click('#haven-world')
  await zone('dunlin')
}
async function score() {
  // A short overlap is allowed at the crossing. The other theme must
  // actually stop, otherwise the next visit leaves another loop playing.
  await p.waitForFunction(()=>window.tunes.filter(t=>!t.ended).length===1)
  return p.evaluate(()=>window.tunes.find(t=>!t.ended).duration)
}
async function walk(axis,goal) {
  for(let i=0;i<4;i++) {
    const gap=goal-Number((await read())[axis])
    if(Math.abs(gap)<.18) return
    const key=axis==='x'?(gap>0?'d':'a'):(gap>0?'s':'w')
    const run=Math.abs(gap)>2.5
    if (run) await p.keyboard.down('Shift')
    await p.keyboard.down(key)
    try {
      await p.waitForFunction(({axis,goal,gap,run})=>{
        const at=Number(document.querySelector('.rh-town').dataset[axis])
        return Math.sign(gap)*(goal-at)<(run?.18:.10)
      },{axis,goal,gap,run},{timeout:12000})
    } finally {
      await p.keyboard.up(key)
      if (run) await p.keyboard.up('Shift')
    }
    await p.waitForTimeout(105)
  }
  assert.fail('Blocked approaching '+axis+'='+goal)
}
async function interact(id) {
  await log(id)
  assert.equal((await read()).near,id)
  await press('e')
  if (id==='exit') return zone('dunlin')
  await speech.waitFor()
  assert.ok(await speech.locator('p').textContent())
  await checkPanel(speech)
}
async function checkPanel(el) {
  const {x,y,width,height}=await el.boundingBox()
  assert.ok(x>=0 && y>=0 && x+width<=viewport.width && y+height<=viewport.height)
  assert.ok(await el.evaluate(e=>e.scrollWidth<=e.clientWidth),'Panel text truncated')
}
async function close(el=speech) {
  await press('Escape')
  await waitClosed(el)
  assert.ok(await town.isVisible())
  assert.ok(await p.locator('#resume').isHidden())
}
async function frozen() {
  const before=await read()
  await p.keyboard.down('d')
  await p.waitForTimeout(220)
  await p.keyboard.up('d')
  const after=await read()
  assert.equal(before.x,after.x)
  assert.equal(before.z,after.z)
}
async function visit(id,choice) {
  await interact(id)
  if (id==='eyrie') assert.equal(await select('bread').count(),Number(letter))
  await select(choice).click()
  await select('go').waitFor()
  await checkPanel(speech)
  await shot(choice)
  await select('go').click()
  await waitClosed(speech)
}
async function enter() {
  await interact('wick')
  await select('alder').click()
  await zone('alder')
  await waitClosed(speech)
  assert.equal(await town.locator('header h2').textContent(),'Alder Run')
}
async function atlas(label) {
  const book=p.locator('.rh-folio[open]')
  await press('m')
  await book.waitFor()
  const name=await town.getAttribute('data-zone')
  const current=book.locator('.rf-sheets [aria-pressed="true"]')
  assert.equal(await current.getAttribute('data-sheet'),name)
  await frozen()
  await shot(label)
  await press('ArrowLeft')
  assert.equal(await current.getAttribute('data-sheet'),name==='alder'?'dunlin':'alder')
  await press('l')
  assert.equal(await book.locator('.rf-names').isVisible(),false)
  await shot(label+'-clear')
  await press('l')
  await press('ArrowRight')
  assert.equal(await current.getAttribute('data-sheet'),name)
  await close(book)
}
async function reward(label) {
  await press('j')
  await journal.waitFor()
  await checkPanel(journal)
  const entries=journal.locator('.rh-entries h4')
  assert.ok((await entries.allTextContents()).some(t=>/✓\s*A place at the fire/i.test(t)))
  const items=journal.locator('.rh-items article').filter({hasText:/Kiln token/i})
  assert.equal(await items.count(),1)
  assert.match(await items.textContent(),letter?/salt bread/i:/winter pear pie/i)
  assert.equal(await journal.locator('.rh-items article').filter({hasText:/blue letter/i}).count(),Number(letter))
  await items.scrollIntoViewIfNeeded()
  await shot(label)
  await close(journal)
}
async function puzzle() {
  await interact('sluice')
  await frozen()
  await press('1')
  await press('3')
  await close()
  await interact('sluice')
  await press('3')
  await press('2')
  assert.match(await speech.locator('p').textContent(),/Spark\s*·\s*Water\s*·\s*—/)
  await select('water').click()
  await select('water').click()
  assert.match(await speech.locator('p').textContent(),/slips/)
  await shot('wrong')
  await p.evaluate(()=>{window.chimes.length=0})
  for (const key of ['1','3','3','2']) {
    await press(key)
    await p.waitForTimeout(175)
  }
  await select('go').waitFor()
  assert.match(await speech.locator('p').textContent(),/grate drops.*Stone\s*·\s*Spark\s*·\s*Spark\s*·\s*Water/i)
  assert.equal(await select('clear').count(),0)
  const lines=await speech.locator('p').evaluate(el=>{
    const text=el.firstChild
    const phrase=document.createRange()
    phrase.setStart(text,text.data.indexOf('⟨'))
    phrase.setEnd(text,text.data.indexOf('⟩')+1)
    return phrase.getClientRects().length
  })
  assert.equal(lines,1,'The bell sequence should stay on a single line')
  await checkPanel(speech)
  const rates=await p.evaluate(()=>window.chimes)
  assert.equal(rates.length,4)
  assert.ok(rates[0]<rates[3] && rates[3]<rates[1] && rates[1]===rates[2])
  await shot('open')
  await close()
  return rates
}

try {
  await open()
  await walk('x',-6.4)
  await walk('z',-9.45)
  await walk('x',-27.25)
  const dunlin=await score()
  await shot('wick')
  await enter()
  await walk('z',12.7)
  await walk('x',-11.8)
  const alder=await score()
  assert.ok(Math.abs(dunlin-72.27)<.01 && Math.abs(alder-94)<.01)
  await visit('eda','sieve')
  await walk('z',11.25)
  await walk('x',-19.6)
  await visit('kiln','brush')
  if (letter) {
    // The old kiln and shed leave only a narrow passage between them.
    await walk('x',-23.67)
    await walk('z',-2.8)
    await walk('x',-25)
    await walk('z',-12.2)
    await shot('chalk')
    await visit('seam','read')
    await walk('z',-2.8)
  }
  await walk('x',-9.45)
  await walk('z',13.45)
  await walk('x',12)
  await visit('spoons','lift')
  await press('j')
  await journal.waitFor()
  await frozen()
  const hints=await journal.locator('.rh-entries').textContent()
  assert.match(hints,/Stone, then Spark.*Spark, then Water/)
  await shot('clues')
  await close(journal)
  await walk('x',10.3)
  await walk('z',-4.4)
  await walk('x',6)
  const rates=await puzzle()
  await walk('x',10.3)
  await walk('z',-21)
  await walk('x',16)
  await walk('z',-24)
  await walk('x',20)
  await walk('z',-27.2)
  await shot('lookout')
  await visit('eyrie',letter?'bread':'pie')
  await walk('z',-24)
  await walk('x',16)
  await walk('z',-21)
  await walk('x',10.3)
  await walk('z',-1.5)
  await walk('x',-9.45)
  await walk('z',12.5)
  await walk('x',-11.8)
  await visit('eda','serve')
  await reward('keepsake')
  await atlas('survey')
  await walk('x',-8)
  await walk('z',27)
  await interact('exit')
  await reward('returned')
  await p.waitForFunction(()=>window.tunes.length>=3 && window.tunes[1].ended)
  assert.equal(await score(),dunlin)
  await enter()
  await reward('revisited')
  await walk('z',27)
  await interact('exit')
  await p.goto('about:blank')
  await open()
  await reward('restored')
  await atlas('saved-map')
  assert.deepEqual(faults,[])
  const summary={visited,dunlin,alder,rates,viewport,letter}
  await writeFile(dir+'/walk.json',JSON.stringify(summary,null,2))
  console.log('Alder Run, puzzle, reward, return and new room passed.',{dunlin,alder,rates,letter})
} catch (error) {
  console.error({faults,at:await town.evaluateAll(nodes=>nodes.map(el=>({...el.dataset}))),
    dialogue:await speech.allTextContents(),audio:await p.evaluate(()=>[window.tunes,window.chimes])})
  await shot('failed')
  throw error
} finally {
  await p.context().close()
  await browser.close()
}
