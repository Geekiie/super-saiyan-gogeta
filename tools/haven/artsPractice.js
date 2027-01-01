// Local, disposable guest codex. Exercise all three equip slots on real song time.
import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {chart} from '../../game/haven/bellhart.js'

const dir='output/playwright/haven/arts/keys'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:[
  '--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
const p=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:'block'})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
const shot=name=>p.screenshot({path:dir+'/'+name+'.png'})
const at=ms=>p.waitForFunction(ms=>window.beat?.()>=ms,ms,{timeout:65000})
const hud='.rh-arts-hud:not([hidden])'
const book='dialog.rh-arts[open]'
const armed=async (slot,count)=>{
  await p.waitForSelector(hud+'[data-active="'+slot+'"][data-uses="'+count+'"]',{timeout:3000})
  console.log(slot,await p.locator(hud).evaluate(el=>({...el.dataset})))
}
function score(notes){
  const keys=[]
  for(const {time,lane,end} of notes){
    const key='dfjk'[lane],code='Key'+key.toUpperCase()
    keys.push([time,key,code,true],[end??time+58,key,code,false])
  }
  keys.sort((a,b)=>a[0]-b[0])
  const tick=()=>{
    while(keys.length){
      const [time,key,code,down]=keys[0],delay=time-window.beat()
      if(delay>1)return setTimeout(tick,Math.min(delay,60))
      window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key,bubbles:true,cancelable:true}))
      keys.shift()
    }
  }
  tick()
}
try{
  await p.addInitScript(duration=>{
    if(location.hostname!=='127.0.0.1')return
    for(const prefix of ['','windray.','dredger.'])localStorage.setItem('haven.guest.codex.'+prefix+'1.Brynn',
      JSON.stringify({mastery:'SS+',clears:1,seen:true,fullComboClear:true,
        best:{score:1000000,accuracy:1,fullCombo:true,weapon:'longsword'}}))
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
      const result=start.apply(this,args)
      if(!this.loop&&Math.abs(this.buffer?.duration*1000-duration)<12){
        const ctx=this.context,when=args[0],offset=args[1]||0
        window.beat=()=>{
          const {contextTime,performanceTime}=ctx.getOutputTimestamp()
          return (contextTime-when+offset)*1000+performance.now()-performanceTime
        }
      }
      return result
    }
  },chart.duration)
  await p.goto('http://127.0.0.1:'+Number(process.env.PORT||5173)+'/?localRooms')
  await p.fill('#nickname','Brynn')
  await p.click('#create')
  await p.waitForSelector('#hud:not([hidden])',{state:'attached'})
  await p.waitForTimeout(600)
  await p.evaluate(()=>document.exitPointerLock())
  await p.click('#haven-world')
  await p.waitForSelector('.rh-town[data-zone=dunlin]')
  await p.waitForFunction(()=>!document.querySelector('.rh-passport')||
    document.querySelector('#rh-passport').textContent==='Sign in')
  await p.keyboard.press('k')
  await p.waitForSelector(book+' .ka-points[data-total="3"]')
  await p.click(book+' .ka-keys')
  await p.click(book+' [data-binding="3"]')
  await p.keyboard.press('k')
  assert.match(await p.textContent(book+' .ka-status'),/lane/)
  await p.keyboard.press('b')
  assert.equal(await p.textContent(book+' [data-binding="3"]'),'B')
  await p.click(book+' .ka-page')
  for(const i of [1,2,3])await p.click(book+' [data-art="'+i+'"]')
  await shot('keeper')
  await p.click('#rh-arts-save')
  await p.waitForSelector(book,{state:'hidden'})
  await p.click('#rh-return')
  await p.click('#rh-start')
  await p.waitForFunction(()=>!!window.beat,{},{timeout:60000})
  await p.evaluate(score,chart.notes)
  await at(-900)
  await p.keyboard.down('Space')
  await at(440)
  await p.keyboard.press('b')
  await p.keyboard.up('Space')
  await armed(2,1)
  await at(4500)
  await shot('overclock')
  await at(10800)
  await p.keyboard.press('Space+x')
  await armed(1,2)
  await at(13400)
  await shot('cold')
  await at(30700)
  await p.evaluate(()=>{
    const pad={connected:true,mapping:'standard',axes:[0,0,0,0],
      buttons:Array.from({length:17},(_,i)=>({pressed:i===3||i===13,value:i===3||i===13?1:0}))}
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]})
  })
  await armed(3,3)
  await p.evaluate(()=>{for(const b of navigator.getGamepads()[0].buttons){b.pressed=false;b.value=0}})
  await at(32900)
  await shot('riposte')
  await p.evaluate(()=>delete navigator.getGamepads)
  await at(46500)
  await p.keyboard.press('Space+/')
  await armed(3,4)
  await p.waitForSelector('.rh-root #retry')
  const summary=await p.locator('.rh-root #art-report').textContent()
  console.log(summary)
  assert.match(summary,/Overclock.*Cold Fingers.*Riposte ×2.*Empowered hits/)
  await shot('result')
  assert.deepEqual(errors,[])
} catch(error) {
  console.error(error,errors)
  await shot('error').catch(()=>{})
  process.exitCode=1
} finally {await browser.close()}
