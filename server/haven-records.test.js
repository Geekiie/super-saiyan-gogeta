import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'
import { chart } from '../game/haven/bellhart.js'
import { createRecords } from '../game/haven/records.js'
import * as timing from '../game/haven/timing.js'

function play(chart, offset=0) {
  const judge = timing.createJudge(chart)
  for (const note of chart.notes) {
    judge.press(note.lane, note.time+offset)
    judge.release(note.lane, (note.end ?? note.time+20)+offset)
  }
  judge.finish()
  return {stats:judge.stats, replay:judge.replay()}
}
const perfect = play(chart)
const great = play(chart, 40)
const good = play(chart, 72)
const empty = {previous:null, saved:false}

test('an approved song retains its highest completed result and exact replay', async () => {
  const records = createRecords(timing)
  assert.equal(await records.get(chart),null)
  assert.deepEqual(await records.submit(chart, good.stats, good.replay),{previous:null, saved:true})
  assert.deepEqual(await records.submit(chart, great.stats, great.replay),{previous:good.stats, saved:true})
  assert.deepEqual(await records.submit(chart, good.stats, good.replay),{previous:great.stats, saved:false})
  assert.deepEqual(await records.submit(chart, great.stats, great.replay),{previous:great.stats, saved:false})
  const result = await records.get(chart)
  assert.deepEqual(result, great)
  result.stats.score = 123
  result.replay.inputs.length = 0
  assert.deepEqual(await records.get(chart),great)
  assert.equal((await records.submit(chart, perfect.stats, perfect.replay)).saved,true)
  records.dispose()
  assert.equal(await records.get(chart),null)
  assert.deepEqual(await records.submit(chart, perfect.stats, perfect.replay),empty)
  const next = createRecords(timing)
  assert.deepEqual(await next.get(chart),perfect,'session fallback survives a world change')
  assert.equal((await next.get(chart)).stats.score,1_000_000)
  next.dispose()
})

test('personal best retains its original arts and activation times, including after a page remount',async()=>{
  const song={...chart,id:'standard-arts'}
  const judge=timing.createJudge(song,{arts:12})
  judge.cast(2,214.5)
  judge.cast(3,11200.125)
  for(const note of song.notes){
    judge.press(note.lane,note.time)
    judge.release(note.lane,note.end??note.time+20)
  }
  const stats=judge.finish(), replay=judge.replay()
  const records=createRecords(timing)
  assert.deepEqual(await records.submit(song,stats,{...replay,arts:1}),empty)
  assert.equal((await records.submit(song,stats,replay)).saved,true)
  records.dispose()
  const page=createRecords(timing)
  const result=await page.get(song)
  assert.deepEqual(result,{stats,replay})
  assert.deepEqual(result.replay.inputs.filter(s=>s[1]<0),[[214.5,-3,1],[11200.125,-4,1]])
  const restored=timing.replayJudge(song,result.replay)
  assert.equal(restored.work,judge.work)
  assert.ok(restored.artsAt(20000).bonus>0)
  page.dispose()
})

test('scope includes version, chart checksum, rules, keys and weapon', async () => {
  const records = createRecords(timing)
  const base = {...chart, id:'scope'}
  const run = play(base)
  assert.equal((await records.submit(base,run.stats,run.replay)).saved,true)
  for (const edit of [
    {version:2}, {keys:5}, {weapon:'hammer'}, {duration:chart.duration+10},
    {notes:chart.notes.slice(1)}, {staminaRatio:.97}
  ]) {
    const next = {...base,...edit}
    assert.equal(await records.get(next),null)
    assert.deepEqual(await records.submit(next,run.stats,run.replay),empty)
    const fresh = play(next, 40)
    assert.equal((await records.submit(next,fresh.stats,fresh.replay)).saved,true)
    assert.deepEqual(await records.get(next),fresh)
  }
  const changed = createRecords({...timing, defaultRules:{...timing.defaultRules,version:2}})
  assert.equal(await changed.get(base),null)
  assert.deepEqual(await records.get(base),run)
  records.dispose()
  changed.dispose()
})

test('practice, generated arrangements and imported charts never reach storage', async t => {
  let opens = 0
  const original = Object.getOwnPropertyDescriptor(globalThis,'indexedDB')
  Object.defineProperty(globalThis,'indexedDB',{configurable:true,get(){opens++; throw Error('Disabled')}})
  t.after(() => {
    if (original) Object.defineProperty(globalThis,'indexedDB',original)
    else delete globalThis.indexedDB
  })
  const records = createRecords(timing)
  for (const edit of [
    {practice:true}, {local:true}, {id:'local-abcdef'}, {id:'x'.repeat(100000)},
    {seed:0}, {algorithmVersion:1}, {generatorVersion:1}, {modifiers:['practice']}
  ]) {
    const other = {...chart,...edit}
    const run = play(other)
    assert.deepEqual(await records.submit(other,run.stats,run.replay),empty)
    assert.equal(await records.get(other),null)
  }
  assert.equal(opens,0)
  const clean = {...chart, id:'blocked'}
  const run = play(clean)
  assert.equal((await records.submit(clean,run.stats,run.replay)).saved,true)
  assert.deepEqual(await records.get(clean),run)
  assert.equal(opens,2)
  records.dispose()
})

test('corruption, exaggerated input counts and false scores cannot replace a real record', async () => {
  const records = createRecords(timing)
  const base = {...chart,id:'malformed'}
  const run = play(base)
  const low = play(base,72)
  assert.equal((await records.submit(base,low.stats,low.replay)).saved,true)
  assert.deepEqual(await records.submit(base,run.stats,low.replay),empty)
  for (const edit of [
    {finished:false}, {time:null}, {time:Infinity}, {time:chart.duration+120001},
    {commitMs:701}, {graceMs:0}, {windows:{perfect:60,great:90,good:120}},
    {inputs:Array(100001)}, {inputs:[[0,0,1],[0,0,0],[-1,0,1]]},
    {inputs:[[-120001,0,1]]}, {inputs:[[0,4,1]]}, {inputs:[[0,0,2]]},
    {inputs:[null]}, {inputs:[[NaN,0,1]]}, {chartChecksum:'deadbeef'},
    {modifiers:{text:'s'.repeat(3000001)}}
  ]) {
    assert.deepEqual(await records.submit(base,run.stats,{...run.replay,...edit}),empty)
  }
  assert.deepEqual(await records.get(base),low)
  // Unknown fields are excluded without traversing or cloning them.
  const unsafe = {audio:new Uint8Array(2000000),trick:()=>{}}
  unsafe.self=unsafe
  assert.equal((await records.submit(base,{...run.stats,unsafe},{...run.replay,unsafe})).saved,true)
  assert.deepEqual(await records.get(base),run)
  records.dispose()
})

test('ties on rounded scores go to higher accuracy, exact ties keep the first replay', async () => {
  // Force rounding onto a coarse scale so the edge case needs only 90 notes.
  const records = createRecords({...timing,replayJudge(...args) {
    const judge = timing.replayJudge(...args)
    judge.stats.score = 1
    return judge
  }})
  const base = {...chart,id:'ties'}
  for (const [offset, saved] of [[72,true],[40,true],[35,false],[72,false]]) {
    const run = play(base,offset)
    run.stats.score=1
    assert.equal((await records.submit(base,run.stats,run.replay)).saved,saved)
  }
  assert.deepEqual((await records.get(base)).replay,play(base,40).replay)
  records.dispose()
})

// Optional Chrome pass. Install Playwright in the development environment,
// then set HAVEN_BROWSER_RECORDS=1 before running this file with node --test.
test('two browser tabs serialize IndexedDB writes, survive reload and recover damaged data',
  {skip:process.env.HAVEN_BROWSER_RECORDS !== '1'}, async t => {
  const {chromium} = createRequire(import.meta.url)('playwright')
  const browser = await chromium.launch({channel:'chrome'})
  t.after(() => browser.close())
  const context = await browser.newContext()
  const files = new Map()
  for (const name of ['records','timing','bellhart']) {
    files.set('/'+name+'.js',await readFile(new URL('../game/haven/'+name+'.js',import.meta.url),'utf8'))
  }
  await context.route('**/*',route => {
    const path = new URL(route.request().url()).pathname
    return route.fulfill(files.has(path) ? {contentType:'text/javascript',body:files.get(path)} :
      {contentType:'text/html',body:'<!doctype html><title>Local record test</title>'})
  })
  const pages = await Promise.all([context.newPage(), context.newPage()])
  const init = async page => {
    await page.goto('http://localhost/')
    await page.evaluate(async () => {
      const timing = await import('/timing.js')
      window.chart = (await import('/bellhart.js')).chart
      window.records = (await import('/records.js')).createRecords(timing)
    })
  }
  await Promise.all(pages.map(init))
  const submit = (page,run) => page.evaluate(({stats,replay}) => records.submit(chart,stats,replay),run)
  const read = page => page.evaluate(() => records.get(chart))
  assert.equal(await read(pages[0]),null)
  const results = await Promise.all([submit(pages[0],great),submit(pages[1],perfect)])
  assert.equal(results[1].saved,true)
  assert.equal(results.filter(r => !r.previous).length,1)
  await Promise.all(pages.map(init))
  for (const page of pages) assert.deepEqual(await read(page),perfect)
  for (const content of ['{bad JSON', 'x'.repeat(3000001), JSON.stringify({...perfect.replay,keys:6})]) {
    await pages[0].evaluate(async data => {
      const [entry] = await indexedDB.databases()
      const open = indexedDB.open(entry.name)
      await new Promise((resolve,reject) => {
        open.onsuccess = () => {
          const db = open.result
          const tx = db.transaction('best','readwrite')
          const store = tx.objectStore('best')
          const key = store.getAllKeys()
          key.onsuccess = () => store.put(data,key.result[0])
          tx.oncomplete = () => resolve()
          tx.onabort = () => reject(tx.error)
          db.close()
        }
        open.onerror = () => reject(open.error)
      })
    },content)
    assert.equal(await read(pages[1]),null)
    assert.equal((await submit(pages[1],good)).saved,true)
    assert.deepEqual(await read(pages[0]),good)
  }
  // A quota error aborts the whole transaction after a successful read.
  // Keep the improved run available in the affected tab and flush it once
  // storage recovers, even if the next performance was weaker.
  await pages[1].evaluate(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function () {
      IDBObjectStore.prototype.put = put
      this.transaction.abort()
    }
  })
  assert.deepEqual(await submit(pages[1],perfect),{previous:good.stats,saved:true})
  assert.deepEqual(await read(pages[1]),perfect)
  assert.deepEqual(await read(pages[0]),good)
  assert.deepEqual(await submit(pages[1],great),{previous:perfect.stats,saved:false})
  await init(pages[1])
  for (const page of pages) assert.deepEqual(await read(page),perfect)
})
