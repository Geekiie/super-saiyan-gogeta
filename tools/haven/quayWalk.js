// Local rehearsal with two independent pre-update journals, copied into
// clean guest contexts. No changes to the game clock or character service.
import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {read,walk} from './duetWalk.js'

const dir='output/playwright/haven/quay'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:[
  '--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows']})
const pages=[],errors=[]
const both=fn=>Promise.all(pages.map(fn))
const shot=(p,title)=>p.screenshot({path:dir+'/'+p.side+'-'+title+'.png'})
const speech='.rh-speech',town='.rh-town[data-zone=dunlin]'
const choose=(p,id)=>p.click(speech+' [data-choice='+id+']',{timeout:4000})
const saved=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('haven.story.1.'+window.guest)))
const local='http://127.0.0.1:'+Number(process.env.PORT||5173)+'/?localRooms'
async function route(p,...goals){
  for(const [i,g] of goals.entries())if(g!=null)await walk(p,i%2?'z':'x',g)
}
async function talk(p,id,...choices){
  await p.waitForSelector('.rh-town[data-near='+id+']',{timeout:3000})
  await p.keyboard.press('e')
  await p.waitForSelector(speech)
  for(const choice of choices)await choose(p,choice)
}
async function join(p,room){
  await p.fill('#nickname',p.guest)
  if(room){
    await p.click('#join')
    await p.fill('#code',room)
    await p.click('#connect')
  }else await p.click('#create')
  await p.waitForSelector('#hud:not([hidden])',{state:'attached'})
  await p.waitForTimeout(500)
  await p.evaluate(()=>document.exitPointerLock())
  if(!room)await p.click('#haven-world')
  await p.waitForSelector(town)
}
async function setup(index){
  const p=await browser.newPage({viewport:index?{width:960,height:540}:{width:1440,height:900},serviceWorkers:'block'})
  p.side=index?'slab':'line'
  p.guest=index?'Lum':'Cress'
  pages.push(p)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  await p.addInitScript(({name,index})=>{
    window.guest=name
    window.voices=[]
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
      if(!this.loop)window.voices.push({at:args[0],rate:this.playbackRate.value})
      return start.apply(this,args)
    }
    if(location.hostname!=='127.0.0.1'||localStorage.getItem('haven.story.1.'+name))return
    for(const [id,values] of Object.entries({
      story:{freed:true,fare:'work',letters:true,shared:true,news:index?'public':'private',crew:true,signed:true,paid:true},
      dry:{load:2,bridge:true,left:true,turn:true,answer:index?'ward':'orchard'},
      drum:{entered:true,heard:true,tried:true,freed:true,crossing:!index}
    }))localStorage.setItem('haven.'+id+'.1.'+name,JSON.stringify({version:1,...values}))
  },{name:p.guest,index})
  await p.goto(local)
  await join(p,index?await pages[0].textContent('#copy strong'):null)
}
async function listen(p){
  await route(p,-6.4,5.7,12,13)
  await talk(p,'ferry','dry')
  await p.waitForSelector('.rh-town[data-zone=dry]')
  await route(p,0,-25)
  await talk(p,'altar','drum')
  await p.waitForSelector('.rh-town[data-zone=drum]')
  await route(p,null,.06,-2)
  await talk(p,'dredger','listen')
  assert.match(await p.textContent(speech+' p'),/tap, rest, tap, tap/i)
  await shot(p,'heard')
  await choose(p,'go')
  await route(p,-3,11)
  await p.keyboard.press('e')
  await p.waitForSelector('.rh-town[data-zone=dry]')
  await route(p,0,15.2)
  await p.keyboard.press('e')
  await p.waitForSelector(town)
  console.log(p.side,'heard the new call')
}
async function watch(p){
  await route(p,null,5.7,-6.5,9)
  await talk(p,'tavi','knot')
  await shot(p,'measure')
  await choose(p,'go')
  await route(p,-15.8,1.65,-13.6)
  await talk(p,'dessa',p.side)
  await shot(p,'choice')
  await choose(p,'back')
  assert.equal((await saved(p)).signal,null)
  await choose(p,p.side)
  await choose(p,'set')
  await choose(p,'go')
  assert.equal((await saved(p)).signal,p.side)
  await route(p,-15.8,9,-6.4,5.7,12,13)
  await talk(p,'ferry','call','rest')
  assert.equal((await saved(p)).beat,0)
  assert.match(await p.textContent(speech+' p'),/again/)
  await p.waitForTimeout(880)
  await shot(p,'retry')
  for(const action of ['tap','rest','tap','tap']){
    await choose(p,action)
    await p.waitForTimeout(420)
  }
  assert.match(await p.textContent(speech+' p'),/how tall/i)
  const voices=await p.evaluate(()=>window.voices.filter(v=>Math.abs(v.rate-1.17)<.001).slice(-3))
  assert.equal(voices.length,3)
  for(const i of [1,2])assert.ok(Math.abs(voices[i].at-voices[0].at-[0,1,1.5][i])<.03)
  await shot(p,'answer')
  await p.waitForTimeout(1620)
  await choose(p,'touch')
  await shot(p,'thread')
  await choose(p,'go')
  const state=await saved(p)
  assert.ok(state.thread)
  assert.equal(state.beat,0)
  await p.waitForTimeout(800)
  await shot(p,'pier')
  console.log(p.side,'reply heard and saved',voices)
}
async function restore(p){
  await p.reload()
  await join(p)
  await p.keyboard.press('j')
  await p.waitForSelector('.rh-journal')
  assert.match(await p.textContent('.rh-entries'),/The spare beat/i)
  assert.match(await p.textContent('.rh-items'),p.side==='line'?/blue watch ticket/i:/rubbing in gold chalk/i)
  await shot(p,'journal')
  await p.keyboard.press('Escape')
  await route(p,-6.4,5.7,12,13)
  await talk(p,'ferry','call','tap','rest','tap','tap')
  assert.doesNotMatch(await p.textContent(speech+' p'),/how tall/i)
  await shot(p,'again')
}
try{
  await setup(0)
  await setup(1)
  await both(p=>p.waitForSelector(town+'[data-partner=yes]'))
  await both(listen)
  await both(watch)
  await both(p=>p.waitForSelector(town+'[data-partner=yes]'))
  await both(restore)
  assert.deepEqual(errors,[])
  console.log('Pass. Two reprises, independent gifts, keepsakes and choices.')
}catch(e){
  console.error(e,errors)
  await both(async p=>{
    await shot(p,'error').catch(()=>{})
    console.log(p.side,await read(p).catch(()=>null),await p.locator(speech).innerText({timeout:200}).catch(()=>null))
  })
  process.exitCode=1
}finally{await browser.close()}
