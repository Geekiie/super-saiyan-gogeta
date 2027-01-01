import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {filterSongs,songStorage} from '../game/haven/setlist.js'
import * as library from '../game/haven/library.js'

const metadata=(title,keys,favorite=false)=>({title,keys,favorite,artist:'Écho',creator:'Tester',difficulty:'Hydra',count:120})
test('songbook filters Unicode, artist, mapper, difficulty and key count without changing input order',()=>{
  const rows=[metadata('Etude 20',4),metadata('Etude 4',4),metadata('Étude 4',7,true),metadata('練習',6,true)]
  assert.deepEqual(filterSongs(rows,{query:'Echo   ETUDE'}),[rows[2],rows[1],rows[0]])
  assert.deepEqual(filterSongs(rows,{query:'hyd 4k テ'}),[])
  assert.deepEqual(filterSongs(rows,{query:'hyd tes',stars:true,keys:6}),[rows[3]])
  assert.deepEqual(filterSongs(rows,{query:'練習',keys:7}),[])
  assert.deepEqual(filterSongs(rows,{query:'ETUDE 4K'}),[rows[1],rows[0]])
  assert.equal(rows[0].title,'Etude 20')
})

// Silent, synthetic WAV. No third-party assets, clips or beatmaps.
function silence() {
  const b=Buffer.alloc(8044,128)
  b.write('RIFF')
  b.writeUInt32LE(8036,4)
  b.write('WAVEfmt ',8)
  b.writeUInt32LE(16,16)
  b.writeUInt16LE(1,20)
  b.writeUInt16LE(1,22)
  b.writeUInt32LE(8000,24)
  b.writeUInt32LE(8000,28)
  b.writeUInt16LE(1,32)
  b.writeUInt16LE(8,34)
  b.write('data',36)
  b.writeUInt32LE(8000,40)
  return b
}
function exercise(title,keys,track='test.wav') {
  return `osu file format v14
[General]
Mode: 3
AudioFilename: ${track}
[Metadata]
Title: ${title}
Artist: Écho
Creator: Tester
Version: Hydra
[Difficulty]
CircleSize: ${keys}
[HitObjects]
64,192,220,1,0,0:0:0:0:
320,192,425,128,0,900:0:0:0:0:
`
}
test('songbook rejects official, unpaired, mislabeled and modified data before any writes',async()=>{
  const store=songStorage(library)
  const [entry]=await library.loadLibrary([new File([exercise('A',4)],'score.osu'),new File([silence()],'test.wav')])
  assert.ok(entry.source instanceof ArrayBuffer)
  assert.equal(entry.audioPath,'test.wav')
  const changed=entry.audio.slice()
  new Uint8Array(changed)[200]++
  for(const bad of [{chart:{id:'bellhart'}},{audioPath:'other.wav'},{source:null},{audioPath:'../music.wav'},
    {audio:changed},{audio:Uint8Array.of(1,2,3).buffer},{chart:{...entry.chart,local:false}}]) {
    await assert.rejects(store.remember([{...entry,...bad}]),/Saving needs|Missing song|Choose a local|Could not verify/)
  }
  await assert.rejects(store.read('bellhart'),/Could not verify/)
  await assert.rejects(store.forget('../../'),/Could not verify/)
  await assert.rejects(store.favorite(17,true),/Could not verify/)
  if (!globalThis.indexedDB) {
    await assert.rejects(store.list(),/Storage is unavailable/)
    await assert.rejects(store.remember([entry]),/Storage is unavailable/)
  }
})

// Mirror the opt-in Chrome pass in haven-records.test.js. Every route is local.
test('songbook opt-in, favorites, nested names, reload, private proof, deletion and disk failures',
  {skip:process.env.HAVEN_BROWSER_RECORDS!=='1',timeout:60000},async t=>{
  const {chromium}=await import('playwright')
  const browser=await chromium.launch({channel:'chrome'})
  t.after(()=>browser.close())
  const context=await browser.newContext({viewport:{width:1360,height:800}})
  const page=await context.newPage()
  page.setDefaultTimeout(4500)
  const files=new Map(),foreign=[],errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  for (const path of ['ui.css','haven/haven.css','haven/setlist.css','haven/setlist.js','haven/library.js']) {
    files.set('/'+path,await readFile(new URL('../game/'+path,import.meta.url),'utf8'))
  }
  await context.route('**/*',route=>{
    const {pathname,origin}=new URL(route.request().url())
    if (origin!=='http://localhost' || !(files.has(pathname)||pathname==='/')) foreign.push(pathname)
    return route.fulfill(files.has(pathname) ? {contentType:pathname.endsWith('.css')?'text/css':'text/javascript',body:files.get(pathname)} :
      {contentType:'text/html',body:'<!doctype html><link rel="stylesheet" href="/ui.css"><link rel="stylesheet" href="/haven/haven.css"><div class="rh-root"><input type="file" multiple hidden></div>'})
  })
  const init=async()=>{
    await page.goto('http://localhost/')
    await page.evaluate(async()=>{
      const lib=await import('/haven/library.js')
      const {createSetlist,songStorage}=await import('/haven/setlist.js')
      const sources={'haven/setlist.css':await (await fetch('/haven/setlist.css')).text()}
      const ctx={modules:{'haven/library.js':lib},sources}
      const root=document.querySelector('.rh-root'),input=root.querySelector('input')
      const session={tracks:[{chart:{id:'bellhart'}}],index:0}
      const setlist=createSetlist(ctx,root,session,{select:i=>{session.index=i},import:()=>input.click()})
      input.onchange=async()=>{
        const entries=await lib.loadLibrary(input.files)
        session.tracks=[session.tracks[0],...entries]
        session.index=1
        setlist.refresh([])
      }
      const inspect=async name=>new Promise((resolve,reject)=>{
        const open=indexedDB.open('ssg:rhythm-haven:songbook')
        open.onerror=()=>reject(open.error)
        open.onsuccess=()=>{
          const db=open.result
          const tx=db.transaction(name,'readonly')
          const req=tx.objectStore(name).count()
          tx.oncomplete=()=>resolve(req.result)
          tx.onabort=()=>reject(tx.error)
          db.close()
        }
      })
      const proof=()=>lib.practiceProof(session.tracks[session.index].chart,'6'.repeat(32))
      Object.assign(window,{lib,session,setlist,storage:songStorage(lib),inspect,proof})
    })
  }
  const open=async()=>{
    await page.evaluate(()=>window.setlist.open())
    await page.waitForSelector('dialog[open]:not([aria-busy])')
  }
  const idle=()=>page.waitForSelector('dialog[open]:not([aria-busy])')
  const chooser=async(...maps)=>{
    const [picker]=await Promise.all([page.waitForEvent('filechooser'),page.click('.rs-import')])
    await picker.setFiles([
      ...maps.map((chart,i)=>({name:i+'.osu',mimeType:'text/plain',buffer:Buffer.from(chart)})),
      {name:'test.wav',mimeType:'audio/wav',buffer:silence()},
      {name:'ignore.wav',mimeType:'audio/wav',buffer:Buffer.from('not an audio recording')},
    ])
    await page.waitForFunction(count=>document.querySelectorAll('.rs-row').length===Math.min(count,40),maps.length)
  }
  const counts=()=>page.evaluate(()=>Promise.all(['index','charts','audio'].map(window.inspect)))
  await init()
  await open()
  await chooser(exercise('Étude',4),exercise('Prelude',5),exercise('<img src=invalid>',7))
  assert.deepEqual(await counts(),[0,0,0])
  const proof=await page.evaluate(()=>window.proof())
  assert.match(proof,/^[a-f0-9]{64}$/)
  await page.fill('.rs-search input','etude')
  assert.equal(await page.locator('.rs-row').count(),1)
  await page.click('.rs-favorite')
  assert.deepEqual(await counts(),[0,0,0])
  await page.click('.rs-starred')
  await page.fill('.rs-search input','')
  assert.equal(await page.locator('.rs-row').count(),1)
  await page.click('.rs-starred')
  assert.equal(await page.locator('.rs-row img').count(),0)
  await page.click('.rs-save-all')
  await idle()
  assert.deepEqual(await counts(),[3,3,1])
  await page.click('[data-keys="5"]')
  assert.equal(await page.textContent('.rs-title b'),'Prelude')
  await page.click('[data-keys="0"]')
  for (const width of [1360,650,370]) {
    await page.setViewportSize({width,height:740})
    const overflow=await page.evaluate(()=>[...document.querySelectorAll('dialog,.rs-tools,.rs-row,.rs-bottom')]
      .filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className))
    assert.deepEqual(overflow,[])
    if (process.env.HAVEN_SETLIST_SHOTS==='1')
      await page.screenshot({path:'output/playwright/haven/songbook-'+width+'.png'})
  }
  await init()
  await open()
  await page.click('.rs-starred')
  assert.equal(await page.textContent('.rs-title b'),'Étude')
  await page.click('.rs-track')
  await page.waitForSelector('dialog:not([open])',{state:'attached'})
  assert.equal(await page.evaluate(()=>window.proof()),proof)
  assert.equal(await page.evaluate(()=>window.session.tracks[1].chart.local),true)
  await open()
  await page.evaluate(()=>setlist.pad([false,false,false,true],[],0))
  assert.equal(await page.locator('.rs-row').count(),1)
  await page.evaluate(()=>setlist.pad([false,false,false,true],[],0))
  await page.locator('.rs-favorite').first().click()
  await idle()
  assert.equal(await page.evaluate(async()=> (await storage.list()).some(e=>e.favorite)),false)
  await page.evaluate(()=>setlist.pad([false,true],[],0))
  assert.equal(await page.locator('dialog[open]').count(),0)
  await open()
  for (let left=2;left>=0;left--) {
    await page.locator('.rs-save').first().click()
    assert.deepEqual(await counts(),[left+1,left+1,1])
    await page.click('.rs-save.confirm')
    await idle()
    assert.deepEqual(await counts(),[left,left,Number(left>0)])
  }
  assert.equal(await page.evaluate(()=>window.session.index),0)
  assert.equal(await page.evaluate(()=>window.session.tracks.length),1)
  await page.setViewportSize({width:1360,height:800})
  await chooser(...Array.from({length:48},(_,i)=>exercise('Etude '+(i+1),4+i%4)))
  await page.click('.rs-pager button:last-child')
  assert.equal(await page.locator('.rs-row').count(),8)
  await page.evaluate(()=>{
    const put=IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put=function(...args){
      IDBObjectStore.prototype.put=put
      const result=put.apply(this,args)
      this.transaction.abort()
      return result
    }
  })
  await page.click('.rs-save-all')
  await idle()
  assert.deepEqual(await counts(),[0,0,0])
  assert.match(await page.textContent('.rs-message'),/unavailable/)
  await page.click('.rs-save-all')
  await idle()
  assert.deepEqual(await counts(),[48,48,1])
  const nested=await page.evaluate(async({chart,bytes})=>{
    const [entry]=await lib.loadLibrary([new File([chart],'chart.osu'),new File([Uint8Array.from(bytes)],'sfx/test.wav')])
    await storage.remember([entry])
    const record=await storage.read(entry.chart.id)
    return [record.chart.title,record.audioPath,lib.canPracticeSync(record.chart)]
  },{chart:exercise('Nested',7,'sfx/test.wav'),bytes:[...silence()]})
  assert.deepEqual(nested,['Nested','sfx/test.wav',true])
  assert.deepEqual(await counts(),[49,49,1])
  const errorsOnSave=await page.evaluate(async ({chart,bytes})=>{
    const attempt=async (source,recording)=>{
      const [entry]=await lib.loadLibrary([new File([source],'test.osu'),new File([recording],'test.wav')])
      try {await storage.remember([entry]);return null} catch(e) {return e.message}
    }
    return [await attempt(chart,'ID3badrecording'),await attempt(chart.replace('900:','8000:'),Uint8Array.from(bytes))]
  },{chart:exercise('Damaged',6),bytes:[...silence()]})
  assert.match(errorsOnSave[0],/decode/)
  assert.match(errorsOnSave[1],/ends before/)
  assert.deepEqual(await counts(),[49,49,1])
  await page.evaluate(async()=>{
    // Concurrent transactions may both find the same last-reference state
    // unless IndexedDB has exclusive ownership of all three stores.
    const rows=await storage.list()
    await Promise.all(rows.map(row=>storage.forget(row.id)))
  })
  assert.deepEqual(await counts(),[0,0,0])
  assert.deepEqual(foreign,[])
  assert.deepEqual(errors,[])
})
