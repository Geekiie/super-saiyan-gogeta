import test from 'node:test'
import assert from 'node:assert/strict'
import {chart} from '../game/haven/bellhart.js'
import {chart as windray} from '../game/haven/windray.js'
import {encounters,validateChart} from '../game/haven/catalog.js'
import * as oar from '../game/haven/oar.js'
import {trials,trialChart} from '../tools/haven/editor/trials.js'
import {createJudge,chartInfo} from '../game/haven/timing.js'
import {analyze,arrange,weapons} from '../game/haven/quantum.js'
import {atTime,grid,history,normalize,paint,snap,span,describe,recordingBytes,recordingFor} from '../tools/haven/editor/model.js'
import {editorServer} from '../tools/haven/editor/serve.js'
import {compile} from '../tools/haven/editor/compile.js'

for(const base of [chart,windray])test(base.id+' and every weapon preview survive an editor JSON round trip',()=>{
  const song=recordingFor(base,encounters)
  for(const input of [base,...weapons.map(weapon=>arrange(base,{weapon,seed:393}))]) {
    const out=normalize(JSON.parse(JSON.stringify(input)))
    validateChart(out,song)
    assert.deepEqual(chartInfo(out),chartInfo(input))
    assert.equal(compile(out).report.chartChecksum,chartInfo(input).chartChecksum)
    assert.deepEqual(out.notes,input.notes)
    assert.deepEqual(out.phrases,input.phrases)
    assert.equal(createJudge(out).stats.total,describe(out).actions)
    assert.equal(analyze(out).metrics.peakNps,describe(out).peak)
    assert.equal(out.finalImpact,base.finalImpact)
  }
})

test('bundled recordings are available to edited scores but never silently replace local songs',()=>{
  const draft=normalize({...windray,version:2,title:'Second pass',keys:7})
  assert.equal(recordingFor(draft,encounters)?.id,windray.id)
  for (const changed of [{local:true},{id:'unknown'},{duration:chart.duration}])
    assert.equal(recordingFor({...draft,...changed},encounters),undefined)
})

test('the Hunter trial and rehearsal retain their distinct original arrangements after hand edits',()=>{
  const catalog=[...encounters,...trials]
  for(const song of trials) {
    const original=trialChart(song,oar,chartInfo)
    assert.equal(song.arranger,undefined)
    const {report}=compile(original)
    assert.equal(report.chartChecksum,song.chartChecksum)
    assert.equal(report.keys,song.keys)
    assert.equal(report.practice,song.practice)
    assert.equal(report.judgements,93)
    const draft=normalize({...original,title:'Edited',version:3,keys:7})
    assert.equal(recordingFor(draft,catalog),song)
    const other=song.practice?oar.chart:oar.rehearsal
    assert.throws(()=>trialChart(song,{[song.part]:other},chartInfo),/does not match/)
    const changed=structuredClone(original)
    changed.notes[0].time++
    assert.throws(()=>trialChart(song,{[song.part]:changed},chartInfo),/does not match/)
  }
})

test('edits retain phrase anchors, sound offsets and release microtiming',()=>{
  const h=history(chart), anchor=chart.phrases[1].start
  const added={time:anchor,lane:3,end:anchor+150.234,defense:true}
  h.change(c=>c.notes.push(added))
  const c=h.chart
  assert.equal(c.phrases[1].count,chart.phrases[1].count+1)
  assert.equal(c.phrases[1].first,chart.phrases[1].first)
  assert.equal(c.phrases[2].first,chart.phrases[2].first+1)
  assert.equal(c.notes[c.phrases[1].first+1].end,added.end)
  assert.equal(c.offset,chart.offset)
  assert.equal(c.notes[0].time,chart.notes[0].time)
  assert.deepEqual(span(c,1),[anchor,c.phrases[2].start])
  assert.equal(atTime(c.phrases,anchor,'start'),1)
  assert.equal(chart.notes.length,90)
})

test('imported private practice sections without instrument annotations are editable',()=>{
  const draft=normalize({...chart,id:'local-only-1',local:true,tempoMap:[],bpm:undefined,offset:0,
    phrases:[{start:0,name:'Section 1'},{start:20000,name:'Section 2'}]})
  assert.equal(draft.local,true)
  assert.equal(draft.phrases[1].voice,'Ensemble')
  assert.equal(draft.phrases[1].first,draft.notes.findIndex(n=>n.time>=20000))
  assert.equal(draft.tempoMap[0].beatLength,500)
  assert.equal(createJudge(draft).stats.total,96)
})

test('invalid mutations are atomic and undo branches clear redo',()=>{
  const h=history(chart),before=h.chart
  const hold=chart.notes.find(n=>n.end)
  for(const mutation of [
    c=>c.notes.push({time:hold.end,lane:hold.lane}),
    c=>c.notes.push({time:hold.end+.0001,lane:hold.lane}),
    c=>c.notes.push({time:hold.time+1,lane:hold.lane}),
    c=>c.notes.push({...hold,lane:99}),
    c=>c.notes.push({time:100,end:100,lane:1}),
    c=>c.notes.push({time:-1,lane:0}),
    c=>c.notes.push({time:c.duration+1,lane:1}),
    c=>c.tempoMap.push({time:12,bpm:120,meter:3}),
    c=>c.tempoMap[0].bpm=0,
    c=>c.phrases[1].start=0,
    c=>c.version=NaN,
    c=>c.weapon={}
  ]) {
    assert.throws(()=>h.change(mutation))
    assert.equal(h.chart,before)
    assert.equal(h.canUndo,false)
  }
  h.change(c=>c.keys=7)
  h.undo()
  assert.equal(h.chart,before)
  h.redo()
  assert.equal(h.chart.keys,7)
  h.undo()
  h.change(c=>c.keys=6)
  assert.equal(h.canRedo,false)
  assert.equal(h.chart.keys,6)
})

test('piecewise tempo grid resets meter and resolves subdivisions on both sides of a change',()=>{
  const c=normalize({...chart,tempoMap:[{time:12,bpm:120,meter:4},{time:1965,bpm:150,meter:3}]})
  const ticks=grid(c,1400,3400,2)
  assert.deepEqual(ticks.map(t=>t.t),[1512,1762,1965,2165,2365,2565,2765,2965,3165,3365])
  assert.deepEqual(ticks.filter(t=>t.bar).map(t=>t.t),[1965,3165])
  assert.equal(snap(c,1960,2),1965)
  assert.equal(snap(c,1970,2),1965)
  assert.equal(snap(c,2220,2),2165)
  assert.equal(snap(c,2220,0),2220)
  assert.equal(snap(c,-1,0),0)
  assert.equal(snap(c,c.duration+1,0),c.duration)
  assert.deepEqual(c.notes,chart.notes)
})

test('brushes stay within 4–7K and emit judge-compatible chords, trills, stairs and holds',()=>{
  for(const keys of [4,5,6,7]) {
    const c=normalize({...chart,keys,notes:[]})
    for(const lane of Array.from({length:keys},(_,i)=>i)) {
      for(const tool of ['chord','trill','stair','tap']) {
        const notes=paint(c,{lane,tool,from:2012,to:12,division:2,defense:true,layer:'Bell'})
        const out=history(c).change(d=>d.notes.push(...notes))
        assert.equal(out.notes.every(n=>n.defense && n.layer==='Bell'),true)
        assert.equal(out.notes.length,tool==='chord'?2:tool==='tap'?1:9)
        assert.equal(createJudge(out).stats.total,tool==='chord'||tool==='tap'?2:9)
        if(tool==='tap')assert.deepEqual([notes[0].time,notes[0].end],[12,2012])
        if(tool==='trill')assert.equal(new Set(notes.map(n=>n.lane)).size,2)
      }
    }
  }
})

test('loopback server exposes only editor sources and selected game resources',async t=>{
  const server=editorServer()
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>server.close())
  const url='http://127.0.0.1:'+server.address().port
  for(const path of ['/','/studio.js','/model.js','/roll.js','/player.js','/trials.js','/studio.css','/favicon.svg',
    '/game/catalog.js','/game/quantum.js','/game/timing.js','/game/highway.js']) {
    assert.equal((await fetch(url+path,{method:'HEAD'})).status,200,path)
  }
  for (const song of [...encounters,trials[0]]) {
    const file=path=>url+path.replace(/^haven\//,'/game/')
    assert.equal((await fetch(file(song.chartModule),{method:'HEAD'})).status,200)
    const recording=await (await fetch(file(song.music))).json()
    assert.ok((await recordingBytes(song,recording)).byteLength>0)
    await assert.rejects(recordingBytes(song,{...recording,ogg:btoa('wrong recording')}),/does not match/)
    await assert.rejects(recordingBytes(song,{...recording,version:song.version+1}),/does not match/)
    if(song.sprite)assert.equal((await fetch(file(song.sprite))).status,404)
  }
  assert.equal((await fetch(url+'/package.json')).status,404)
  assert.equal((await fetch(url+'/',{method:'POST'})).status,405)
})

test('the compiler emits an importable, data-only chart with matching gameplay identity',async()=>{
  const input={...chart,title:'Fiddle </script> "Morning"\\n`Reeds`',local:true}
  const {source,report}=compile(input)
  assert.ok(!source.includes('</script>'))
  const result=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
  assert.equal(result.chart.title,input.title)
  assert.equal(result.chart.local,true)
  assert.equal(chartInfo(result.chart).chartChecksum,chartInfo(input).chartChecksum)
  assert.equal(report.judgements,96)
  assert.equal(report.notes,90)
  assert.throws(()=>compile({...chart,notes:[]}))
  assert.throws(()=>compile({...chart,id:'../escape'}))
})

test('Chrome preserves drafts and switches audio, timing, arrangements and playtest together',
  {skip:!process.env.HAVEN_BROWSER_EDITOR,timeout:40000},async t=>{
    const {chromium}=await import('playwright')
    const {readFile}=await import('node:fs/promises')
    const server=editorServer()
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
    t.after(()=>server.close())
    const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome'})
    t.after(()=>browser.close())
    const page=await browser.newPage({viewport:{width:1280,height:800}})
    const errors=[]
    page.setDefaultTimeout(6500)
    page.on('pageerror',e=>errors.push(e.message))
    const capture=name=>page.screenshot({path:'output/playwright/haven/editor/'+name+'.png'})
    const row=id=>'#scores [data-song='+id+']'
    const open=async id=>{
      await page.click('#open')
      await page.click(row(id))
      await page.waitForSelector('#files',{state:'hidden'})
    }

    // A slow first response used to silently wipe edits at startup.
    const delay=Promise.withResolvers()
    await page.route('**/music/bellhart.json',async route=>{
      await delay.promise
      await route.continue()
    },{times:1})
    await page.goto('http://127.0.0.1:'+server.address().port)
    await page.waitForSelector(row('windray'),{state:'attached'})
    await page.keyboard.press('1')
    delay.resolve()
    await page.waitForSelector('#play:enabled')
    assert.match(await page.textContent('#metrics'),/^91 notes/)
    await page.click('#open')
    await capture('open')
    let prompt
    page.once('dialog',async dialog=>{prompt=dialog.message();await dialog.dismiss()})
    await page.click(row('windray'))
    assert.match(prompt,/Discard unsaved/)
    assert.equal(await page.textContent('#title'),chart.title+' *')
    await page.click('#files [data-close]')
    await page.click('#undo')
    await page.click('#phrases button:last-child')
    await page.click('#loop')
    await page.click('#guard')
    await page.click('#play')
    await open('windray')
    assert.equal(await page.textContent('#title'),windray.title)
    assert.equal(await page.textContent('#duration'),' / 1:19.000')
    assert.equal(await page.textContent('#now'),'0:00.000')
    assert.equal(await page.textContent('#end'),'0:05.996')
    assert.equal(await page.getAttribute('#loop','aria-pressed'),'false')
    assert.equal(await page.getAttribute('#attack','aria-pressed'),'true')
    assert.equal(await page.getAttribute('#play','aria-label'),'Play')
    assert.equal(await page.isDisabled('#undo'),true)
    assert.equal(await page.isDisabled('#redo'),true)
    assert.equal(await page.locator('#phrases button').count(),12)
    assert.equal(await page.textContent('#phrases button:nth-child(2) time'),'0:06')
    assert.match(await page.getAttribute('#phrases button:nth-child(2)','title'),/^0:05\.996/)
    assert.match(await page.textContent('#speed'),/160 BPM/)
    await capture('windray')
    await page.click('[data-tab=arrange]')
    await page.selectOption('#weapon','daggers')
    await page.fill('#seed','393')
    await page.click('#variant [type=submit]')
    assert.match(await page.textContent('#metrics'),/^317 notes/)
    await page.click('#test')
    assert.match(await page.textContent('#testTitle'),/Spindrift/)
    await page.click('#closeTest')
    const downloaded=page.waitForEvent('download')
    await page.click('#export')
    const payload=await readFile(await (await downloaded).path())
    assert.deepEqual(chartInfo(JSON.parse(payload)),chartInfo(arrange(windray,{weapon:'daggers',seed:393})))

    await open('bellhart')
    assert.equal(await page.textContent('#duration'),' / 1:06.000')
    assert.equal(await page.inputValue('#seed'),'0')
    assert.equal(await page.inputValue('#weapon'),'longsword')
    // An invalid transfer must leave the old waveform and chart usable.
    await page.route('**/music/windray.json',route=>route.fulfill({json:{}}),{times:1})
    await page.click('#open')
    await page.click(row('windray'))
    await page.waitForSelector('#report.error')
    assert.equal(await page.textContent('#title'),chart.title)
    await page.setInputFiles('#file',{name:'windray.json',mimeType:'application/json',buffer:payload})
    await page.click('#load')
    await page.waitForSelector('#files',{state:'hidden'})
    assert.equal(await page.textContent('#title'),windray.title)
    assert.equal(await page.inputValue('#seed'),'393')
    await page.click('[data-tab=arrange]')
    await page.click('#reset')
    assert.match(await page.textContent('#metrics'),/^214 notes/)
    await page.setViewportSize({width:960,height:540})
    let requests=0
    page.on('request',r=>{if(r.url().endsWith('/game/music/oar.json'))requests++})
    for (const song of trials) {
      await page.click('#open')
      if(song.keys===4)await capture('small')
      await page.click(row('oar')+'[data-keys="'+song.keys+'"]')
      await page.waitForSelector('#files',{state:'hidden'})
      assert.equal(await page.textContent('#duration'),' / 0:46.000')
      assert.equal(await page.locator('#loads button').count(),song.keys)
      assert.equal(await page.locator('#phrases button').count(),6)
      if(song.keys===5)await capture('brass-bell')
      await page.click('[data-tab=arrange]')
      assert.equal(await page.isVisible('#variant'),false)
      await page.click('#test')
      assert.equal(await page.textContent('#testTitle'),song.keys+'K · '+song.name)
      await page.click('#closeTest')
    }
    assert.equal(requests,1)
    const trialDownload=page.waitForEvent('download')
    await page.click('#export')
    const trialFile=await readFile(await (await trialDownload).path())
    assert.deepEqual(chartInfo(JSON.parse(trialFile)),chartInfo(oar.rehearsal))
    await open('windray')
    await page.click('[data-tab=arrange]')
    assert.equal(await page.isVisible('#variant'),true)
    assert.equal(await page.textContent('#source'),'The Windray')
    await page.click('#open')
    await page.setInputFiles('#file',{name:'brass.json',mimeType:'application/json',buffer:trialFile})
    await page.click('#load')
    await page.waitForSelector('#files',{state:'hidden'})
    assert.equal(await page.locator('#loads button').count(),5)
    await page.click('[data-tab=arrange]')
    await page.click('#reset')
    assert.match(await page.textContent('#byline'),/Brass bell/)
    assert.deepEqual(errors,[])
  })
