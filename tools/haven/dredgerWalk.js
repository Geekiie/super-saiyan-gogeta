// npm run haven, then node tools/haven/dredgerWalk.js.
// --public <revision prefix> checks a specific published build.
// Two isolated guests progress from the empty book to the miller's reply,
// including both gates, a mixed full-combo duet and a separate room reload.
import assert from 'node:assert/strict'
import { chart } from '../../game/haven/dredger.js'
import { sites } from '../../game/haven/fieldCamera.js'
import { createDrumTerrain } from '../../game/haven/drum.js'
import { measure } from '../../game/haven/musicianship.js'
import { read,runDuetWalk,walk } from './duetWalk.js'

const {home,origin}=sites.drum
const stage=createDrumTerrain()
assert.equal(stage.ground(home.x,home.z),origin.y)
assert.ok(stage.walkable(home.x,home.z))
assert.equal(chart.keys,4)
const speech='.rh-speech',book='.rh-journal'
const answers=['orchard','ward'],gifts=['A Blush pear pip','A blue organ reed']
const point=p=>Math.hypot(+p.x-home.x,+p.z-home.z)

async function path(page,...goals){
  for(const [i,g] of goals.entries())if(g!==null)await walk(page,i%2?'z':'x',g)
}
async function talk(page,id,...options){
  await page.waitForSelector('.rh-town[data-near='+id+']')
  await page.keyboard.press('e')
  await page.waitForSelector(speech)
  for(const option of options)await page.click(speech+' [data-choice='+option+']')
}
async function readAndClose(page,expected){
  assert.match(await page.textContent(speech+' p'),expected)
  await page.keyboard.press('Escape')
  await page.waitForSelector(speech,{state:'hidden'})
}
async function descend(page){
  await path(page,-6.4,5.7,12,13)
  await talk(page,'ferry','dry')
  await page.waitForSelector('.rh-town[data-zone=dry]')
}
async function gate({page,index},restored=false){
  await path(page,0,-25)
  await talk(page,'altar')
  if(!restored){
    assert.equal(await page.locator(speech+' [data-choice=drum]').count(),0,'Reached the chain before making a choice')
    await page.click(speech+' [data-choice='+answers[index]+']')
    await page.click(speech+' [data-choice=send]')
    await readAndClose(page,index?/three little pipes/i:/cloth sleeve/i)
    await talk(page,'altar')
  }
  assert.equal(await page.locator(speech+' [data-choice=send]').count(),0)
  assert.match(await page.textContent(speech+' p'),index?/Pip’s last night/:/pear cutting/)
  await page.click(speech+' [data-choice=drum]')
  await page.waitForSelector('.rh-town[data-zone=drum]')
  assert.equal(await page.textContent('.rh-town header h2'),'The Chain Drum')
  const pos=await read(page)
  assert.ok(Math.hypot(pos.x-stage.spawn.x,pos.z-stage.spawn.z)<.15,'Wrong arrival landing')
}
async function approach(seat,shot){
  const {page,index}=seat
  await descend(page)
  await page.waitForSelector('.rh-town[data-zone=dry][data-partner=yes]')
  await path(page,0,3.5,-14,2)
  await talk(page,'intake','fill','fill')
  await readAndClose(page,/3 · 1 · 2/)
  await path(page,null,3.5,14,2.2)
  await talk(page,'drum','bell3','bell1','bell2')
  await readAndClose(page,/caught on its pins/)
  await path(page,null,3.5,0,-15.4)
  await talk(page,'lintel','read')
  await readAndClose(page,/sunrise/)
  await path(page,null,-13,-4)
  await talk(page,'port','fill')
  await readAndClose(page,/sunk/)
  await path(page,4)
  await talk(page,'starboard','fill','drain')
  await readAndClose(page,/ceiling/)
  await gate(seat)
  await page.waitForSelector('.rh-town[data-zone=drum][data-partner=yes]')
  await shot(seat,'approach')
  await path(page,null,home.z,home.x)
  await talk(page,'dredger','listen')
  await shot(seat,'chain')
  await readAndClose(page,/bent around the chain/)
  const pos=await read(page)
  assert.ok(point(pos)<.4 && pos.near==='dredger')
  seat.summary.gift=gifts[index]
}

async function inspectBook(seat,shot,tag){
  const {index,page}=seat
  await page.keyboard.press('j')
  await page.waitForSelector(book)
  const text=await page.textContent('.rh-entries')
  for(const title of ['A bridge of links','A tide on the ceiling','The chalk keeper','A cup to spare','A tooth out of true','Sun in the millrace'])
    assert.ok(text.includes('✓  '+title),'Missing completed entry '+title)
  const items=await page.locator('.rh-items h4').allTextContents()
  assert.deepEqual(items.filter(t=>/pip|organ reed/i.test(t)),[gifts[index]])
  assert.equal(items.filter(t=>t==='A tooth of bronze').length,1)
  await page.locator('.rh-items').scrollIntoViewIfNeeded()
  await shot(seat,tag)
  await page.click(book+' .rh-close')
}
async function marks(seat,{names,aliases,shot},restored=false){
  const {page,index}=seat
  const saved=await page.evaluate(name=>{
    const get=k=>JSON.parse(localStorage.getItem('haven.'+k+'.1.'+name))
    return {marks:get('guest.marks'),foe:get('guest.codex.dredger'),ray:get('guest.codex.windray'),
      hart:get('guest.codex'),dry:get('dry'),drum:get('drum')}
  },names[index])
  assert.equal(saved.hart,null)
  assert.equal(saved.ray,null)
  assert.equal(saved.dry.answer,answers[index])
  assert.ok(saved.drum.freed&&saved.drum.crossing,'Missing personal full combo')
  assert.equal(saved.foe.clears,1)
  assert.equal(saved.foe.best.score,seat.verdict.personal.score)
  const mark=measure(seat.part,seat.judge.stats,seat.judge.events)
  assert.ok(mark,'Complete performance failed to earn training marks')
  assert.deepEqual(saved.marks,[mark])
  await page.keyboard.press('p')
  await page.waitForSelector('dialog.rh-profile[open]')
  for(const guest of restored?[false]:[false,true]){
    const target=guest?seat.verdict.partner:seat.verdict.personal
    if(guest)await page.click('.hp-pair [data-pair=peer]')
    assert.equal(await page.textContent('.hp-name'),guest?names[1-index]:aliases[index])
    assert.equal(await page.textContent('.hp-points'),'1')
    assert.equal(await page.textContent('.hp-rank'),'F−')
    assert.equal(await page.textContent('.hp-guide span'),'1 song · 1 run')
    assert.equal((await page.textContent('.hp-best span')).toLowerCase(),'dredger · '+target.weapon)
    assert.equal(await page.textContent('.hp-best strong'),target.score.toLocaleString('en-US'))
    assert.equal(await page.textContent('.hp-best b'),'Full combo')
    if(!guest)assert.deepEqual(await page.locator('.hp-rose button strong').allTextContents(),
      mark.axes.map(a=>String(a?.value??'—')))
    if(!restored)await shot(seat,guest?'peer':'profile')
  }
  await page.keyboard.press('Escape')
  await page.waitForSelector('dialog.rh-profile[open]',{state:'hidden'})
}

async function listen(seat,shot,tag){
  await talk(seat.page,'dredger','listen')
  await shot(seat,tag)
  await readAndClose(seat.page,/Tavi.*throw you the line/)
}
async function returned(seat,helpers){
  const {page,travel,index,sockets}=seat,{looks,pos,shot}=helpers
  const {ending}=seat.summary
  // Check the scheduled audio cues on the live Web Audio graph. These are
  // the crack, the falling link and the miller's bell respectively.
  for(const [duration,offset,rate] of [[1748,180,.72],[1500,840,.78],[3300,2650,.91]])
    assert.ok(ending.some(c=>Math.abs(c.ms-duration)<10&&Math.abs(c.delay-offset)<35&&c.rate===rate),
      'Missing coda cue at '+offset+' ms: '+JSON.stringify(ending))
  assert.ok(point(pos)<.4,'Battle displaced the keeper')
  assert.ok(stage.walkable(+pos.x,+pos.z))
  assert.ok(travel.some(m=>m.zone==='dry'&&m.speed>0&&m.z<-22),'Missing partner at sun wheel')
  const arrivals=travel.filter(m=>m.zone==='drum')
  assert.ok(arrivals.some(m=>m.speed>0&&m.z>4),'Missing partner approach')
  assert.ok(arrivals.some(m=>m.look===looks[1-index]&&point(m)<.4))
  await listen(seat,shot,'miller')
  await inspectBook(seat,shot,'journal')
  await marks(seat,helpers)
  await path(page,-3,11)
  assert.equal((await read(page)).near,'exit')
  await page.keyboard.press('e')
  await page.waitForSelector('.rh-town[data-zone=dry][data-near=altar]')
  await path(page,0,15.2)
  assert.equal((await read(page)).near,'exit')
  await page.keyboard.press('e')
  await page.waitForSelector('.rh-town[data-zone=dunlin][data-near=ferry]')
  await page.waitForSelector('.rh-town[data-zone=dunlin][data-partner=yes]')
  assert.ok(sockets.length===2&&sockets.every(ws=>!ws.isClosed()),'Socket changed during ascent')
  await shot(seat,'reunion')
}
async function restore(seat,helpers){
  await marks(seat,helpers,true)
  await inspectBook(seat,helpers.shot,'restored')
  await descend(seat.page)
  await gate(seat,true)
  await path(seat.page,null,home.z,home.x)
  await listen(seat,helpers.shot,'answer')
  console.log('Restored',seat.summary.weapon,'and',seat.summary.gift,'in a new room')
}

await runDuetWalk({
  chart,name:'The Dredger',zone:'drum',requireFC:true,bossSize:[208,170],sharedTargets:350,
  names:['Barley','Miller'],aliases:['Black Tern','Red Kite'],
  art:['haven/drum.js','haven/drumQuest.js','haven/drumCraft.js','haven/drumPortal.js','haven/spriteDredger.js','haven/dredgerEffects.js'],
  approach,returned,restore,
  captures:[['attack',8000,true],['still',48000,true],['breath',64700],['fury',98000,true]],
  finish:[['cut',195],['link',820],['leap',1550,true],['mill',2600],['sun',4400,true]]
})
