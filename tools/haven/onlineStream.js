// npm run build -- --web, npm run haven, then node tools/haven/onlineStream.js.
// Use the release URLs and origin rules, with all traffic confined to dist and
// the local room workers. Do not run a development launcher in either pass.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { isRecording } from '../../shell/deferred.js'

const base='https://geekiie.github.io/super-saiyan-gogeta/'
const standalone=resolve('dist/Super-Saiyan-Gogeta.html')
const manifest=JSON.parse(await readFile('dist/manifest.json','utf8'))
const digest=text=>createHash('sha256').update(text).digest('hex')
const web=await readFile('dist/index.html','utf8'),full=await readFile(standalone,'utf8')
const parse=html=>JSON.parse(html.match(/window\.__GAME__=(.*?);<\/script>/s)[1])
const online=parse(web),portable=parse(full)
const moduleName='haven/spriteKeeper.js',dunlin='audio/dunlin.json',hart='haven/music/bellhart.json'
assert.equal(online.streaming,true,'Build with --web')
assert.notEqual(portable.streaming,true)
for (const build of [online,portable]) {
  assert.equal(build.dev,false)
  assert.deepEqual(build.manifest,manifest)
  for (const [name,hash] of Object.entries(manifest.files)) {
    if (build===online && isRecording(name)) assert.ok(!Object.hasOwn(build.sources,name),name)
    else assert.equal(digest(build.sources[name]),hash,name)
  }
}
assert.ok(Buffer.byteLength(web)<Buffer.byteLength(full))
const patch=online.sources[moduleName]+'\n/* isolated hosted update test */\n'
const files={...manifest.files,[moduleName]:digest(patch)}
const updated={...manifest,files,revision:digest(JSON.stringify(files)),builtAt:Math.max(Date.now(),manifest.builtAt+1)}

async function visit(page,offline) {
  let offered=manifest
  const downloads=[],sockets=[],errors=[]
  if (!offline) await page.context().grantPermissions(['local-network-access'],{origin:new URL(base).origin})
  page.setDefaultTimeout(30000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('websocket',socket=>sockets.push(socket))
  await page.routeWebSocket(/^(?!ws:\/\/127\.0\.0\.1:(?:8787|8788)\/)/,ws=>{
    errors.push('Unexpected socket '+ws.url())
    ws.close()
  })
  await page.addInitScript(()=>{
    const ports={'super-saiyan-gogeta-rooms.ratom-us.workers.dev':8787,
      'super-saiyan-gogeta-battle.ratom-us.workers.dev':8788}
    window.WebSocket=class extends WebSocket {
      constructor(address,...args) {
        const url=new URL(address),port=ports[url.hostname]
        if(!port || url.protocol!=='wss:') throw Error('Expected a production worker URL')
        super('ws://127.0.0.1:'+port+url.pathname+url.search,...args)
      }
    }
    const start=AudioBufferSourceNode.prototype.start
    window.score=[]
    AudioBufferSourceNode.prototype.start=function(...args) {
      const result=start.apply(this,args)
      if(this.buffer?.duration>60)
        window.score.push(Math.round(this.buffer.duration)*(this.loop?-1:1))
      return result
    }
  })
  await page.route(/^https?:/,async route=>{
    const url=new URL(route.request().url())
    const path=url.origin+url.pathname
    if(path===base+'manifest.json') return offline?route.abort():route.fulfill({json:offered})
    if(!offline && path===base) return route.fulfill({body:web,contentType:'text/html'})
    if(!offline && path.startsWith(base+'files/')) {
      const hash=path.slice((base+'files/').length)
      const name=Object.keys(offered.files).find(name=>offered.files[name]===hash)
      if(name) {
        downloads.push(name)
        return route.fulfill({body:hash===files[moduleName]?patch:await readFile('dist/files/'+hash)})
      }
    }
    errors.push('Unexpected request '+path)
    return route.abort()
  })
  const check=(...expected)=>assert.deepEqual(downloads,offline?[]:expected)
  const heard=(duration,n=1)=>page.waitForFunction(([d,n])=>window.score.filter(t=>t===d).length>=n,[duration,n])
  const version=async build=>assert.equal(await page.textContent('#version'),'Build '+build.revision.slice(0,7))
  async function enter() {
    await page.fill('#nickname','Iris')
    await page.click('#create')
    await page.waitForSelector('#hud:not([hidden])',{state:'attached'})
    await page.waitForTimeout(800)
    await page.evaluate(()=>document.exitPointerLock())
    await page.waitForSelector('#haven-world')
    check()
    await page.click('#haven-world')
    await heard(-87)
    check(dunlin)
    await page.click('#rh-return')
    await page.click('#rh-start')
    await heard(66)
    await page.waitForSelector('canvas[aria-label^="Rhythm lanes"]:visible')
    check(dunlin,hart)
    for (const port of [8787,8788])
      assert.ok(sockets.some(s=>s.url().startsWith('ws://127.0.0.1:'+port+'/')&&!s.isClosed()))
  }
  await page.goto(offline?pathToFileURL(standalone).href:base+'?localRooms')
  await version(manifest)
  await enter()
  if(!offline) {
    const room=await page.textContent('#copy strong')
    const connected=sockets.slice()
    await page.click('#rh-stop')
    await heard(-87,2)
    offered=updated
    await page.waitForSelector('#update.in-game')
    await version(manifest)
    check(dunlin,hart)
    await page.keyboard.press('Escape')
    await page.click('#pause-update #apply')
    await page.locator('#toast').filter({hasText:'Update installed'}).waitFor()
    await version(updated)
    assert.equal(await page.textContent('#copy strong'),room)
    assert.ok(sockets.length===connected.length && connected.every(s=>!s.isClosed()),'Worker reconnected during patch')
    await page.click('#resume')
    await heard(-87,3)
    await page.click('#rh-start')
    await heard(66,2)
    check(dunlin,hart,moduleName)
    console.log('Hosted release',{bytes:Buffer.byteLength(web),downloads:[...downloads],playback:await page.evaluate(()=>window.score)})
    // Serve the old HTML again. Only a successful IndexedDB restore can
    // display the new revision before the next explicit Update click.
    await page.keyboard.press('Escape')
    await page.click('#leave')
    await page.waitForSelector('#nickname')
    downloads.length=0
    sockets.length=0
    await page.reload()
    await version(updated)
    await enter()
    await page.waitForSelector('#update',{state:'hidden'})
  }
  assert.deepEqual(errors,[])
  console.log(offline?'Portable release':'Reloaded hosted release',{bytes:Buffer.byteLength(offline?full:web),downloads,
    playback:await page.evaluate(()=>window.score)})
}

const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',
  args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
try {
  for(const offline of [false,true]) {
    const page=await browser.newPage({viewport:{width:1056,height:660},serviceWorkers:'block'})
    try { await visit(page,offline) }
    finally { await page.close() }
  }
} finally { await browser.close() }
