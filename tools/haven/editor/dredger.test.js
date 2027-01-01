import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {dredger,encounters,validateChart} from '../../../game/haven/catalog.js'
import {chart} from '../../../game/haven/dredger.js'
import {arrange,weapons} from '../../../game/haven/quantum.js'
import {chartInfo} from '../../../game/haven/timing.js'
import {compile} from './compile.js'
import {format,normalize,recordingFor,snap} from './model.js'
import {editorServer} from './serve.js'
import {trials} from './trials.js'

test('Dredger snapshots preserve the fractional tempo grid, authored timestamps and weapon arrangements',()=>{
  const scores=[...encounters,...trials]
  for (const input of [chart,...weapons.map(weapon=>arrange(chart,{weapon,seed:393}))]) {
    const out=normalize(JSON.parse(JSON.stringify(input)))
    validateChart(out,dredger)
    assert.deepEqual(out.notes,input.notes)
    assert.deepEqual(out.phrases,input.phrases)
    assert.deepEqual(chartInfo(out),chartInfo(input))
    assert.equal(snap(out,119999,4),120000)
    assert.equal(out.finalImpact,119999)
    const {report}=compile(out)
    assert.equal(report.chartChecksum,chartInfo(input).chartChecksum)
    assert.equal(report.judgements,dredger.heads[out.weapon]+dredger.releases[out.weapon])
    const edit={...out,title:'Rehearsal',version:2}
    assert.equal(recordingFor(edit,scores),dredger)
    assert.equal(recordingFor({...edit,local:true},scores),undefined)
  }
})

test('Chrome finds the Chain Drum, follows all phrases and reopens a hand-edited arrangement',
  {skip:!process.env.HAVEN_BROWSER_EDITOR,timeout:40000},async t=>{
    const {chromium}=await import('playwright')
    const server=editorServer()
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
    t.after(()=>server.close())
    const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome'})
    t.after(()=>browser.close())
    const page=await browser.newPage({viewport:{width:960,height:540}})
    page.setDefaultTimeout(8000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    const closed=()=>page.waitForSelector('#files',{state:'hidden'})
    const capture=name=>page.screenshot({path:'output/playwright/haven/editor/'+name+'.png'})
    await page.goto('http://127.0.0.1:'+server.address().port)
    await page.waitForSelector('#play:enabled')
    await page.click('#open')
    assert.equal(await page.locator('#scores button:visible').count(),encounters.length+trials.length)
    assert.equal(await page.getAttribute('#scores [aria-current=true]','data-song'),'bellhart')
    assert.equal(await page.textContent('[data-song=dredger] time'),'2:09')
    await capture('campaign-picker')
    await page.fill('#findScore','absent')
    assert.equal(await page.isVisible('#noScores'),true)
    await page.fill('#findScore','4k RIVER chain')
    assert.equal(await page.locator('#scores button:visible').count(),1)
    await page.keyboard.press('Enter')
    await closed()
    assert.equal(await page.textContent('#title'),chart.title)
    assert.equal(await page.textContent('#duration'),' / 2:09.000')
    assert.match(await page.textContent('#speed'),/144 BPM/)
    assert.equal(await page.locator('#phrases button').count(),chart.phrases.length)
    for (const start of dredger.phraseStarts.slice(1)) {
      await page.keyboard.press('PageDown')
      assert.equal(await page.textContent('#now'),format(start))
      assert.equal(await page.textContent('#start'),format(start))
    }
    assert.equal(await page.textContent('#end'),'2:09.000')
    assert.ok(await page.locator('#phrases .current').evaluate(row=>{
      const view=row.parentElement.getBoundingClientRect(), box=row.getBoundingClientRect()
      return box.top>=view.top-1 && box.bottom<=view.bottom+1
    }))
    await capture('dredger-finale')
    await page.keyboard.press('PageUp')
    assert.equal(await page.textContent('#now'),format(dredger.phraseStarts.at(-2)))
    await page.setViewportSize({width:1280,height:800})
    await page.click('#loop')
    await page.click('#play')
    await page.waitForFunction(()=>document.querySelector('#overview').ariaValueNow>106800)
    await page.click('#play')
    await capture('dredger')
    await page.click('[data-tab=arrange]')
    await page.selectOption('#weapon','hammer')
    await page.fill('#seed','393')
    await page.click('#variant [type=submit]')
    const variant=arrange(chart,{weapon:'hammer',seed:393})
    assert.match(await page.textContent('#byline'),/Seed 393/)
    await page.click('#test')
    assert.equal(await page.textContent('#testTitle'),'4K · '+variant.difficulty)
    await page.click('#closeTest')
    await page.fill('#name','Chain Drum rehearsal')
    await page.fill('#version','2')
    await page.click('#chart [type=submit]')
    await page.click('#open')
    assert.equal(await page.inputValue('#findScore'),'')
    let warning
    page.once('dialog',async d=>{warning=d.message();await d.dismiss()})
    await page.click('[data-song=windray]')
    assert.match(warning,/Discard unsaved/)
    await page.click('#files [data-close]')
    assert.equal(await page.textContent('#title'),'Chain Drum rehearsal *')
    const download=page.waitForEvent('download')
    await page.click('#export')
    const payload=await readFile(await (await download).path())
    const edited=JSON.parse(payload)
    assert.deepEqual(edited.notes,variant.notes)
    assert.equal(edited.seed,undefined)
    assert.deepEqual(edited.sourceVariant,{weapon:'hammer',seed:393,algorithmVersion:variant.algorithmVersion})
    await page.click('#open')
    await page.click('[data-song=windray]')
    await closed()
    await page.click('#open')
    await page.setInputFiles('#file',{name:'rehearsal.json',mimeType:'application/json',buffer:payload})
    await page.click('#load')
    await closed()
    assert.equal(await page.textContent('#title'),edited.title)
    assert.equal(await page.inputValue('#version'),'2')
    assert.equal(await page.textContent('#source'),dredger.name)
    assert.equal(await page.inputValue('#weapon'),'hammer')
    assert.equal(await page.inputValue('#seed'),'393')
    await page.click('[data-tab=arrange]')
    await page.click('#reset')
    assert.equal(await page.textContent('#title'),chart.title)
    assert.equal(await page.inputValue('#version'),'1')
    assert.deepEqual(errors,[])
  })
