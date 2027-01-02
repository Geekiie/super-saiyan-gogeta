// npm run build, npm run haven, then node tools/haven/stream.js.
// The standalone file still needs a room. Redirect its two sockets to the
// loopback workers and deny all HTTP(S), including the public update check.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

const local='http://127.0.0.1:'+(process.env.PORT||5173)
const bundle=pathToFileURL(resolve(process.argv.includes('--web')?'dist/Super-Saiyan-Gogeta.html':'dist/index.html')).href
const dunlin='audio/dunlin.json',alder='audio/alder.json',hart='haven/music/bellhart.json'
const moduleName='haven/spriteKeeper.js'
const digest=text=>createHash('sha256').update(text).digest('hex')
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',
  args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']})

// Take the kiln road through the ordinary Wick End interaction. Keep the
// movement checks in world metres so they also work on software renderers.
async function kilnRoad(page) {
  for (const [key,axis,target,direction] of [['d','x',-6.4,1],['w','z',-9.45,-1],['a','x',-27.25,-1]]) {
    await page.keyboard.down('Shift')
    await page.keyboard.down(key)
    await page.waitForFunction(([axis,target,direction])=>{
      const pos=Number(document.querySelector('.rh-town').dataset[axis])
      return direction*(target-pos)<.18
    },[axis,target,direction])
    await page.keyboard.up(key)
    await page.keyboard.up('Shift')
  }
  await page.waitForSelector('.rh-town[data-near="wick"]')
  await page.keyboard.press('e')
  await page.click('.rh-speech [data-choice="alder"]')
  await page.waitForSelector('.rh-town[data-zone="alder"]')
}

async function visit(page,portable) {
  const errors=[],downloads=[],sockets=[]
  let current,patch,attempt=0,alderFailure
  page.setDefaultTimeout(25000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('websocket',socket=>sockets.push(new URL(socket.url()).origin))
  await page.routeWebSocket(/^(?!ws:\/\/127\.0\.0\.1:(?:8787|8788)\/)/,ws=>{
    errors.push('Socket outside local test workers')
    ws.close()
  })
  await page.addInitScript(portable=>{
    if (portable) {
      const hosts={'super-saiyan-gogeta-rooms.ratom-us.workers.dev':8787,
        'super-saiyan-gogeta-battle.ratom-us.workers.dev':8788}
      window.WebSocket=class extends WebSocket {
        constructor(address,...args) {
          const url=new URL(address),port=hosts[url.hostname]
          if (!port) throw Error('Unexpected socket')
          super('ws://127.0.0.1:'+port+url.pathname+url.search,...args)
        }
      }
    }
    // Observe real Web Audio sources, including loops after a scene rebuild.
    window.score=[]
    const duels=new Set()
    window.duels=duels
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args) {
      const result=start.apply(this,args)
      if(this.buffer?.duration>60)
        window.score.push(Math.round(this.buffer.duration)*(this.loop?-1:1))
      if (Math.round(this.buffer?.duration)===66) duels.add(this.buffer)
      return result
    }
  },portable)
  await page.route(/^https?:/,async route=>{
    const {origin,pathname}=new URL(route.request().url())
    if(pathname.startsWith('/files/')) {
      const hash=pathname.slice(7)
      const name=Object.keys(current?.files??{}).find(key=>current.files[key]===hash)
      downloads.push(name??hash)
      if (!portable && origin===local) {
        if(name===alder && !alderFailure) {
          alderFailure=performance.now()
          return route.fulfill({status:404,body:'Missing'})
        }
        if (name===hart) {
          attempt++
          if(attempt===1) {
            // Still valid JSON and playable audio, but no longer the advertised bytes.
            const original=await route.fetch()
            return route.fulfill({body:(await original.text())+' '})
          }
          if(attempt===2) return route.fulfill({status:404,body:'Missing'})
        }
        if (name===moduleName) return route.fulfill({body:patch})
        return route.continue()
      }
    }
    if(portable||origin!==local) return route.abort()
    if(pathname==='/manifest.json' && current) return route.fulfill({json:current})
    return route.continue()
  })
  // Read the exact manifest that this tab received. Another edit on disk
  // while the test runs must not alter the simulated one-file update.
  const response=await page.goto(portable?bundle:local+'/?localRooms')
  const html=portable?await readFile('dist/index.html','utf8'):await response.text()
  const embedded=JSON.parse(html.match(/window\.__GAME__=(.*?);<\/script>/s)[1])
  current=embedded.manifest
  assert.equal(embedded.dev,!portable)
  for(const id of [dunlin,alder,hart,'audio/dry.json','haven/music/dredger.json','audio/latch.json','haven/music/windray.json','haven/music/oar.json']) {
    assert.ok(current.files[id])
    assert.equal(Object.hasOwn(embedded.sources,id),portable,id)
    if(portable) assert.equal(digest(embedded.sources[id]),current.files[id])
  }
  const check=(...expected)=>assert.deepEqual(downloads,portable?[]:expected)
  const heard=(duration,n=1)=>page.waitForFunction(([d,n])=>window.score.filter(t=>t===d).length>=n,[duration,n])
  await page.fill('#nickname','Sander')
  await page.click('#create')
  await page.waitForSelector('#hud:not([hidden])',{state:'attached'})
  await page.waitForTimeout(800)
  await page.evaluate(()=>document.exitPointerLock())
  await page.waitForSelector('#haven-world')
  const code=await page.locator('#copy strong').textContent()
  check()
  await page.click('#haven-world')
  await heard(-72)
  check(dunlin)
  await kilnRoad(page)
  await heard(-94)
  if(!portable) assert.ok(performance.now()-alderFailure>=2900,'Ambient retry fired too early')
  check(dunlin,alder,alder)
  await page.keyboard.down('s')
  await page.waitForSelector('.rh-town[data-near="exit"]')
  await page.keyboard.up('s')
  await page.keyboard.press('e')
  await page.waitForSelector('.rh-town[data-zone="dunlin"]')
  await heard(-72,2)
  await page.click('#rh-return')
  await page.waitForSelector('#rh-start')
  check(dunlin,alder,alder)
  if(!portable) {
    for(const message of [/Checksum mismatch/,/404/]) {
      await page.click('#rh-start')
      await page.locator('.rh-status').filter({hasText:message}).waitFor()
      await page.waitForSelector('#rh-start:enabled')
      assert.ok(await page.locator('.rh-route').isHidden())
      assert.deepEqual(await page.evaluate(()=>window.score),[-72,-94,-72])
    }
    check(dunlin,alder,alder,hart,hart)
  }
  await page.click('#rh-start')
  await heard(66)
  await page.click('#rh-stop')
  await heard(-72,3)
  check(dunlin,alder,alder,hart,hart,hart)
  if(!portable) {
    const root=await page.locator('.rh-root').elementHandle()
    await page.keyboard.press('Escape')
    patch=embedded.sources[moduleName]+'\n/* isolated music cache test */\n'
    const files={...current.files,[moduleName]:digest(patch)}
    current={...current,files,revision:digest(JSON.stringify(files)),builtAt:Date.now()}
    await page.click('#apply')
    await page.waitForFunction(root=>!root.isConnected,root)
    await root.dispose()
    assert.equal(await page.locator('#copy strong').textContent(),code)
    await page.click('#resume')
    await heard(-72,4)
  }
  await page.click('#rh-start')
  await heard(66,2)
  await page.waitForSelector('canvas[aria-label^="Rhythm lanes"]:visible')
  check(dunlin,alder,alder,hart,hart,hart,moduleName)
  assert.equal(await page.evaluate(()=>window.duels.size),1,'Decoded song should survive rematch')
  assert.deepEqual(errors,[])
  assert.ok(sockets.includes('ws://127.0.0.1:8787')&&sockets.includes('ws://127.0.0.1:8788'))
  assert.ok(sockets.every(origin=>/^ws:\/\/127\.0\.0\.1:878[78]$/.test(origin)))
  console.log(portable?'Standalone file':'Local launcher',{bytes:Buffer.byteLength(html),downloads,
    playback:await page.evaluate(()=>window.score)})
}

try {
  for (const portable of [false,true]) {
    const page=await browser.newPage({viewport:{width:1056,height:660}})
    try { await visit(page,portable) }
    finally { await page.close() }
  }
} finally { await browser.close() }
