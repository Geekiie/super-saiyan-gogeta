// npm run haven, then node tools/haven/fiveWalk.js --update.
// Add --quick to seed the local rank and opening clears. The full pass earns
// these from empty books. No public patch, file changes or altered clocks.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

const digest=data=>createHash('sha256').update(data).digest('hex')
const name='haven/world.js'

export async function prepare({base,manifest,seat,report,at,shot}){
  const {page,keys,sockets}=seat
  assert.equal(new URL(base).hostname,'127.0.0.1')
  const before=manifest.files[name]
  const source=await (await fetch(base+'files/'+before,{redirect:'error'})).text()
  assert.equal(digest(source),before)
  // Mark the replacement encounter root. A version label alone would
  // not prove the game world and its event listeners were reconstructed.
  const patch=source.replace("root.className='rh-root'",line=>line+"; root.dataset.duetPatch='installed'")
  const hash=digest(patch)
  assert.notEqual(before,hash)
  const files={...manifest.files,[name]:hash}
  const next={...manifest,files,revision:digest(JSON.stringify(files)),builtAt:manifest.builtAt+1}
  const download=[],result={keys,downloads:download,revision:next.revision}
  ;(report.updates??=[]).push(result)
  let offer=false
  await page.route(base+'manifest.json*',route=>route.fulfill({json:offer?next:manifest}))
  await page.route(base+'files/*',route=>{
    if(!offer)return route.fallback()
    const id=new URL(route.request().url()).pathname.split('/').at(-1)
    download.push(Object.keys(files).find(key=>files[key]===id)??id)
    return id===hash?route.fulfill({body:patch}):route.fallback()
  })
  return async()=>{
    const connected=sockets.slice()
    assert.equal(connected.length,2)
    const code=await page.textContent('#copy strong')
    const sample=()=>page.evaluate(()=>({songs:window.take.count,time:Math.round(window.take.elapsed()),
      version:document.querySelector('#version').textContent,roots:document.querySelectorAll('.rh-root').length}))
    offer=true
    await page.waitForSelector('#update.in-game',{timeout:3000})
    await shot(seat,'offer')
    // These are actual rests. A duet keeps playing with the menu open.
    await at(page,keys===5?6610:18110)
    result.before=await sample()
    assert.equal(result.before.version,'Build '+manifest.revision.slice(0,7))
    assert.equal(result.before.roots,1)
    assert.deepEqual(download,[])
    await page.keyboard.press('Escape')
    await page.click('#pause-update #apply',{timeout:3500})
    await page.locator('#toast').filter({hasText:'Update installed'}).waitFor({timeout:5000})
    await page.click('#resume',{timeout:3000})
    await page.waitForSelector('.rh-root[data-duet-patch=installed] canvas[aria-label^="Rhythm lanes"]:visible',{timeout:3500})
    result.after=await sample()
    result.menuMs=result.after.time-result.before.time
    result.socketCount=sockets.length
    result.roomRetained=(await page.textContent('#copy strong'))===code
    assert.ok(result.roomRetained&&connected.length===sockets.length&&connected.every(ws=>!ws.isClosed()))
    assert.equal(result.after.version,'Build '+next.revision.slice(0,7))
    assert.equal(result.after.roots,1)
    assert.equal(result.before.songs,result.after.songs)
    assert.ok(result.menuMs>0)
    assert.deepEqual(download,[name])
    await shot(seat,'installed')
    console.log('Installed during '+keys+'K duet',result)
  }
}
