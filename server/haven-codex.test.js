import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdir,readFile} from 'node:fs/promises'
import {chart} from '../game/haven/bellhart.js'
import {chart as windray} from '../game/haven/windray.js'
import {encounter} from '../game/haven/catalog.js'
import {createJudge} from '../game/haven/timing.js'
import {arrange,weapons} from '../game/haven/quantum.js'
import {readCodex} from '../game/haven/codex.js'
import * as mastery from '../game/haven/mastery.js'

const {advance,storyFacts}=mastery
const snapshot=bellhart=>({enemies:{bellhart}})
function result(song,delay=0,drop=0) {
  const judge=createJudge(song)
  for (const [at,lane,down] of song.notes.slice(drop).flatMap(n=>[
    [n.time+delay,n.lane,true],
    [(n.end??n.time+65)+delay,n.lane,false]
  ]).sort(([a],[b])=>a-b)) {
    if (down) judge.press(lane,at)
    else judge.release(lane,at)
  }
  return {chart:song,stats:judge.finish()}
}

test('Bellhart discovery requires the complete official score and an eligible live attempt',()=>{
  const saved=advance(null,result(chart))
  const missed={chart,stats:createJudge(chart).finish()}
  assert.deepEqual(advance(undefined,missed),{seen:true,clears:0,fullComboClear:false,mastery:'F',
    best:{weapon:'longsword',score:0,accuracy:0,fullCombo:false}})
  for (const bad of [{practice:true},{replay:true},{stats:createJudge(chart).stats},
    {chart:{...chart,local:true}},{chart:{...chart,id:'other'}},{chart:{...chart,practice:true}},
    {chart:{...chart,notes:chart.notes.slice(1)}},{chart:{...chart,phrases:chart.phrases.slice(2)}},
    {chart:{...chart,weapon:'hammer'}},{stats:{...missed.stats,accuracy:.85}}]) {
    assert.equal(advance(saved,{...missed,...bad}),saved)
  }
})

test('Official variable duels with any weapon award the deepest leaf in one perfect performance',()=>{
  for (const song of [chart,...weapons.map(weapon=>arrange(chart,{weapon,seed:398}))]) {
    const perfect=advance(null,result(song))
    assert.deepEqual(perfect,{seen:true,clears:1,fullComboClear:true,mastery:'SS+',
      best:{weapon:song.weapon,score:1000000,accuracy:1,fullCombo:true}})
    const next=advance(perfect,result(song,38))
    assert.equal(next.clears,2)
    assert.deepEqual(next.best,perfect.best)
    assert.equal(next.mastery,'SS+')
    assert.equal(perfect.clears,1)
    const unranked=advance(perfect,{...result(song),practice:true})
    assert.equal(unranked,perfect)
  }
})

test('Crossing credit needs a personal full combo and a clear in the same duel',()=>{
  const none={freed:false,crossing:false},rescue={freed:true,crossing:false}
  const both={freed:true,crossing:true}
  const escape=result(chart,80)
  assert.equal(escape.stats.fullCombo,true)
  assert.ok(escape.stats.stamina>0)
  const failed=advance(null,{...escape,won:true,duet:{verified:true,victory:true}})
  assert.deepEqual(storyFacts(failed),none)
  assert.equal(failed.fullComboClear,false)
  const rescueOnly=advance(failed,result(chart,0,1))
  assert.deepEqual(storyFacts(rescueOnly),rescue)
  const clean=result(arrange(chart,{weapon:'daggers',seed:7}),35)
  assert.ok(clean.stats.score<rescueOnly.best.score)
  for (const skip of [{replay:true},{practice:true}]) {
    assert.equal(advance(rescueOnly,{...clean,...skip}),rescueOnly)
  }
  const print=advance(rescueOnly,clean)
  assert.deepEqual(storyFacts(print),both)
  assert.deepEqual(print.best,rescueOnly.best)
  assert.equal(print.fullComboClear,true)
  assert.equal(rescueOnly.fullComboClear,false)
  assert.deepEqual(storyFacts(advance(print,escape)),both)
})

test('Earlier keeper records recover proven SS+ crossings without merging unrelated achievements',()=>{
  const old={clears:1,mastery:'SS',best:{fullCombo:true,score:990000,accuracy:.99,weapon:'hammer'}}
  for (const record of [undefined,null,{},...['1',0,-1,Infinity,1.5].map(clears=>
    ({clears,mastery:'SS+',fullComboClear:true}))])
    assert.deepEqual(storyFacts(record),{freed:false,crossing:false})
  assert.deepEqual(storyFacts(old),{freed:true,crossing:false})
  assert.equal(storyFacts({...old,fullComboClear:'true'}).crossing,false)
  assert.equal(advance(old,result(chart,80)).fullComboClear,false)
  const perfect=Object.freeze({...old,mastery:'SS+',best:{...old.best,score:1000000,accuracy:1}})
  assert.deepEqual(storyFacts(perfect),{freed:true,crossing:true})
  const migrated=advance(perfect,result(chart,80))
  assert.equal(migrated.fullComboClear,true)
  assert.deepEqual(migrated.best,perfect.best)
  assert.equal(migrated.clears,1)
})

test('A surviving clear promotes the keeper, missed clears cap at C, and replays cannot inflate the count',()=>{
  let saved=advance(null,result(chart,35))
  assert.equal(saved.mastery,'B')
  assert.equal(saved.clears,1)
  const failed=result(chart)
  failed.stats.hp=0
  assert.equal(advance(null,failed).mastery,'C')
  failed.stats.hp=100
  failed.stats.stamina=.1
  assert.equal(advance(null,failed).mastery,'C')
  const record=advance(saved,{...result(chart),replay:true})
  assert.equal(record,saved)
  let checked=0
  for (const delay of [0,26,54,85]) for (let i=0;i<=chart.notes.length;i++) {
    const attempt=result(chart,delay,i)
    const earned=advance(null,attempt), {stats}=attempt
    assert.ok(earned)
    if (earned.clears || stats.accuracy<.8) assert.equal(earned.mastery,stats.grade)
    else assert.equal(earned.mastery,'C')
    checked++
  }
  assert.equal(checked,364)
})

test('Hidden plates reveal only the next mastery target. SS+ unlocks Nera’s original fare sketch',()=>{
  for(const entry of [null,{}, {seen:false,mastery:'SS+'}, {seen:true,mastery:'A+'}]) {
    const closed=readCodex(snapshot(entry),mastery)
    assert.deepEqual(closed.pages.map(leaf=>leaf.art),['shadow'])
    assert.doesNotMatch(JSON.stringify(closed),/Bellhart|Nera|Halfpenny/)
    assert.equal(closed.best,null)
  }
  for (const [i,grade] of mastery.grades.entries()) {
    const info=readCodex(snapshot({seen:true,mastery:grade}),mastery)
    assert.equal(info.pages.length,i+1)
    assert.equal(info.rank,grade)
    assert.equal(new Set(info.pages.map(leaf=>leaf.art)).size,i+1)
    if (grade!=='SS+') {
      assert.doesNotMatch(JSON.stringify(info),/Nera|open hand/)
      assert.ok(info.next.startsWith(mastery.grades[i+1]+' mastery'))
    } else {
      assert.equal(info.next,'')
      assert.equal(info.pages.at(-1).art,'palm')
      assert.match(info.pages.at(-1).note,/Nera/)
    }
  }
})

test('Windray resolves to distinct hidden and earned leaves, with a complete verified chart',()=>{
  const volume=encounter(windray.id,windray.version)
  const win=result(windray)
  const earned=advance(null,win,volume)
  assert.equal(earned.mastery,'SS+')
  assert.equal(earned.clears,1)
  for(const weapon of weapons){
    const attempt=result(arrange(windray,{weapon,seed:392}))
    const high=advance(null,attempt,volume)
    assert.equal(high.best.weapon,weapon)
    assert.equal(high.mastery,'SS+')
    assert.equal(high.clears,1)
    assert.equal(advance(high,{...attempt,practice:true},volume),high)
  }
  for(const unreliable of [{practice:true},{replay:true},{chart:{...windray,notes:windray.notes.slice(1)}},
    {chart:{...windray,id:chart.id}},{stats:{...win.stats,judged:1}}]){
    assert.equal(advance(earned,{...win,...unreliable},volume),earned)
  }
  assert.equal(advance(earned,win,encounter(chart.id,chart.version)),earned)
  const hidden=readCodex(snapshot(earned),mastery,'windray')
  assert.equal(hidden.pages[0].art,'wind-shadow')
  assert.doesNotMatch(JSON.stringify(hidden),/Windray|cross-stitch|Sivi/)
  const art=new Set()
  for(const [i,grade] of mastery.grades.entries()){
    const info=readCodex({enemies:{windray:{...earned,mastery:grade}}},mastery,'windray')
    assert.equal(info.pages.length,i+1)
    assert.equal(info.best.accuracy,'100.00%')
    art.add(info.pages.at(-1).art)
    if(grade!=='SS+')assert.doesNotMatch(JSON.stringify(info),/Two hems|cross-stitch/)
    else assert.equal(info.pages.at(-1).art,'cross-stitch')
  }
  assert.equal(art.size,8)
})

test('Browser codex preserves silhouettes and unlocks, every illustrated plate, keyboard and controller',
  {skip:!process.env.HAVEN_BROWSER_RECORDS,timeout:60000},async t=>{
    const {chromium}=await import('playwright')
    const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome'})
    t.after(()=>browser.close())
    const errors=[],page=await browser.newPage({viewport:{width:1440,height:900}})
    page.on('pageerror',e=>errors.push(e.message))
    const path='output/playwright/haven/codex'
    const pictures=process.env.HAVEN_CODEX_CAPTURE
    if (pictures) await mkdir(path,{recursive:true})
    const image=async id=>{if (pictures) await page.screenshot({path:path+'/'+id+'.png',animations:'disabled'})}
    const game=['haven/mastery.js','haven/codex.js','haven/codexPlates.js','haven/spriteRaster.js',
      'haven/spriteWindray.js','haven/spriteBellhart.js','haven/spriteFerry.js','ui.css','haven/haven.css','haven/codex.css']
    const sources={}
    for (const name of game) sources[name]=await readFile('game/'+name,'utf8')
    sources.core=await readFile('node_modules/three/build/three.core.min.js','utf8')
    await page.route('**/*',route=>{errors.push('Unexpected fetch');return route.abort()})
    await page.setContent('<style>body{margin:0;background:#132638}</style><div class="rh-root"><button id="trigger">Open codex</button></div>')
    await page.evaluate(async sources=>{
      const modules={}
      for (const [id,body] of Object.entries(sources)) {
        if (id.endsWith('.css')) {
          if (id==='haven/codex.css') continue
          const style=document.createElement('style')
          style.textContent=body
          document.head.append(style)
        } else {
          const url=URL.createObjectURL(new Blob([body],{type:'text/javascript'}))
          modules[id]=await import(url)
          URL.revokeObjectURL(url)
        }
      }
      const ctx={state:{settings:{haven:{reduceMotion:true}}},THREE:modules.core,modules,sources}
      const root=document.querySelector('.rh-root')
      window.makeBook=()=>modules['haven/codex.js'].createCodex(ctx,root,()=>window.player)
      window.book=makeBook()
      document.getElementById('trigger').onclick=()=>book.open()
      window.snapshot=()=>document.querySelector('.rc-left canvas').toDataURL()
      window.pad=i=>{const b=[];b[i]=true;book.pad(b,[],0)}
      window.setMotion=value=>{ctx.state.settings.haven.reduceMotion=!value}
    },sources)
    await page.click('#trigger')
    const dialog=page.locator('.rh-codex')
    await dialog.waitFor()
    assert.doesNotMatch(await dialog.textContent(),/Bellhart/)
    assert.equal(await page.locator('.rc-forward').isVisible(),false)
    const captures=new Set([await page.evaluate(()=>snapshot())])
    await image('shadow')
    assert.doesNotMatch(await dialog.textContent(),/Windray/)
    await page.keyboard.press('e')
    assert.match(await dialog.textContent(),/A second sail/)
    assert.doesNotMatch(await dialog.textContent(),/Windray/)
    captures.add(await page.evaluate(()=>snapshot()))
    await image('wind-shadow')
    await page.evaluate(()=>pad(2))
    assert.match(await dialog.textContent(),/Tracks in the silt/)
    await page.keyboard.press('Escape')
    await dialog.waitFor({state:'hidden'})
    assert.equal(await page.evaluate(()=>document.activeElement.id),'trigger')
    const perfect=advance(null,result(chart))
    const player={...snapshot(perfect),name:'Rowan <b>hello</b>',authenticated:true}
    await page.evaluate(p=>{window.player=p;book.open()},player)
    assert.equal(await page.locator('.rc-owner b').count(),0)
    await page.evaluate(()=>{pad(1);player.name='Rowan';book.open()})
    assert.match(await page.locator('.rc-copy').textContent(),/100\.00%/)
    const check=async()=>{
      const dimensions=await page.evaluate(()=>{
        const book=document.querySelector('.rc-bound')
        const rect=document.querySelector('dialog').getBoundingClientRect()
        const bounds=selector=>book.querySelector(selector).getBoundingClientRect()
        const art=bounds('figure'),writing=bounds('.rc-copy'),left=bounds('.rc-left'),right=bounds('.rc-right')
        return {overflow:book.scrollWidth-book.clientWidth,extra:book.scrollHeight-book.clientHeight,
          overlap:art.right>writing.left&&art.bottom>writing.top&&art.left<writing.right&&art.top<writing.bottom,
          clipped:art.bottom>left.bottom+.5||writing.bottom>right.bottom+.5,
          inFrame:rect.top>=-.5&&rect.bottom<=innerHeight+.5&&rect.left>=-.5&&rect.right<=innerWidth+.5}
      })
      assert.ok(dimensions.inFrame,JSON.stringify(dimensions))
      assert.ok(dimensions.overflow<=1,JSON.stringify(dimensions))
      assert.equal(dimensions.overlap,false,JSON.stringify(dimensions))
      assert.equal(dimensions.clipped,false,JSON.stringify(dimensions))
      return dimensions.extra
    }
    for (let i=0;i<8;i++) {
      assert.equal(await check(),0)
      captures.add(await page.evaluate(()=>snapshot()))
      await image('plate-'+i)
      await page.keyboard.press('ArrowRight')
    }
    assert.equal(captures.size,10)
    assert.match(await dialog.textContent(),/Nera/)
    await page.evaluate(()=>{pad(1);player.enemies.windray=player.enemies.bellhart;book.open('windray')})
    for(let i=0;i<8;i++){
      assert.equal(await check(),0)
      captures.add(await page.evaluate(()=>snapshot()))
      await image('wind-'+i)
      await page.keyboard.press('ArrowRight')
    }
    assert.equal(captures.size,18)
    assert.match(await dialog.textContent(),/Two hems/)
    await page.click('.rc-creatures [data-id=bellhart]')
    await page.keyboard.press('q')
    assert.match(await dialog.textContent(),/Two hems/)
    await page.evaluate(()=>pad(2))
    assert.match(await dialog.textContent(),/The Bellhart/)
    await page.keyboard.press('Home')
    await page.evaluate(()=>pad(5))
    assert.match(await dialog.textContent(),/The last arch/)
    await page.evaluate(()=>pad(4))
    assert.match(await dialog.textContent(),/Mastery/)
    await page.evaluate(()=>pad(1))
    await dialog.waitFor({state:'hidden'})
    await page.evaluate(record=>{player.enemies.bellhart=record;book.open()},advance(null,result(chart,35)))
    await image('duelist')
    assert.match(await dialog.textContent(),/90%/)
    await page.keyboard.press('End')
    assert.match(await dialog.textContent(),/A borrowed beat/)
    for(const [width,height] of [[1280,720],[1024,768],[840,480],[390,844],[320,568],[560,320],[667,375]]) {
      await page.setViewportSize({width,height})
      await page.keyboard.press('Home')
      await check()
      await image(width+'-first')
      await page.keyboard.press('End')
      await check()
      await image(width+'-last')
      await page.keyboard.press('e')
      await check()
      await image(width+'-windray')
      await page.keyboard.press('q')
    }
    await page.keyboard.press('ArrowDown')
    await page.waitForTimeout(200)
    assert.ok(await page.locator('.rc-bound').evaluate(e=>e.scrollTop>0))
    await page.click('.rc-scroll')
    await page.waitForSelector('.rc-scroll',{state:'hidden'})
    assert.equal(await page.locator('.rc-turn').isVisible(),true)
    await page.evaluate(()=>{book.dispose();book=makeBook();setMotion(true);book.open()})
    const sprite=await page.evaluate(()=>snapshot())
    await page.waitForFunction(sprite=>window.snapshot()!==sprite,sprite,{timeout:4000})
    await page.evaluate(()=>book.dispose())
    assert.equal(await dialog.count(),0)
    assert.deepEqual(errors,[])
  })
