// node tools/haven/relicWalk.js [--public <revision prefix>]
// Both guests earn their own clapper, but only the second wears it.
// No saved games, clocks, notifications or server responses are patched.
import assert from 'node:assert/strict'
import {chart} from '../../game/haven/bellhart.js'
import {replayJudge} from '../../game/haven/timing.js'
import {guestDuet,book,hud,at,waitInTown,closeBook,play,verifiedReplay} from './guestDuet.js'

const guests=[{name:'Reed',weapon:'longsword'},{name:'Bracken',weapon:'longsword'}]
const clapper=book+' [data-relic="1"]',cold=book+' [data-art="1"]'
const save='#rh-arts-save'
async function progress({page,name},clears,relic=0,arts=0){
  assert.deepEqual(await page.evaluate(name=>({
    clears:JSON.parse(localStorage.getItem('haven.guest.codex.1.'+name))?.clears??0,
    relic:Number(localStorage.getItem('haven.relic.1.'+name)),
    arts:Number(localStorage.getItem('haven.arts.1.'+name))
  }),name),{clears,relic,arts})
}

await guestDuet({name:'relics',guests,required:['relics']},async({round,both,shot,rejoin})=>{
  async function open(seat,clears){
    const {page,index}=seat
    const wearing=clears===2&&!!index
    await waitInTown(page)
    await progress(seat,clears,wearing?1:0,wearing?2:0)
    await page.keyboard.press('k')
    await page.waitForSelector(book)
    assert.equal(await page.getAttribute(cold,'aria-pressed'),String(wearing))
    if(index&&clears===1)await page.click(cold)
    await page.click(book+' .ka-relics')
    await page.waitForSelector(clapper)
    for(const id of [1,2,3]){
      const button=page.locator(book+' [data-relic="'+id+'"]')
      assert.equal(await button.getAttribute('aria-disabled'),String(id!==1||!clears))
      assert.equal(await button.getAttribute('aria-pressed'),String(id===1&&wearing))
    }
    if(!clears){
      assert.ok(await page.isDisabled(save))
      await shot(seat,'locked')
      return closeBook(page)
    }
    if(!index){
      // Leaving the book with an unsaved selection must not change the
      // other seat or the equipment sent with this seat's next request.
      await page.click(clapper)
      await shot(seat,'discard')
      await closeBook(page)
      return progress(seat,clears)
    }
    if(wearing)await shot(seat,'restored')
    await page.click(clapper)
    assert.equal(await page.getAttribute(clapper,'aria-pressed'),String(!wearing))
    await shot(seat,wearing?'remove':'equip')
    await page.click(save)
    await page.waitForSelector(book,{state:'hidden'})
    await progress(seat,clears,wearing?0:1,2)
  }

  async function perform(seat,repeat){
    const {page,index,round}=seat
    const wearing=repeat&&!!index
    await page.waitForFunction(n=>window.scoreClock.songs===n,repeat?2:1,{timeout:60000})
    assert.equal(round.ready.chart.id,chart.id)
    assert.equal(round.ready.chart.weapon,'longsword')
    round.part=chart
    // The same six omissions bring both players below the 125% contribution
    // cap. The missed guard at 12.020 s also reveals the exact HP trade-off.
    const skipped=repeat?[8024,12020,15959,19062,36774,40003]:[]
    await page.evaluate(play,{notes:chart.notes.filter(n=>!skipped.includes(n.time)),
      casts:wearing?[[10680,'KeyX','x']]:[]})
    await at(page,13100)
    assert.equal(await page.isVisible(hud),wearing)
    if(wearing)assert.equal(await page.getAttribute(hud,'data-active'),'1')
    await shot(seat,repeat?'guard':'first')
    await page.locator('.rh-root #retry').waitFor({timeout:65000})
    await page.locator('.rh-root #duet.verified').waitFor({timeout:9000})
    const badge=page.locator('.rh-root #relic-report')
    if(!repeat||wearing){
      await badge.waitFor()
      assert.match(await badge.textContent(),repeat?/Equipped Felt Clapper/:/Found Felt Clapper/)
      assert.ok(await badge.locator('canvas').evaluate(c=>c.width===32&&c.height===32&&
        c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v)))
    }else assert.ok(await badge.isHidden(),'Repeated rescue granted a duplicate relic')
    await shot(seat,repeat?'repeat':'reward')
    const {judge,inputs}=await verifiedReplay(seat,wearing?2:undefined,wearing?1:undefined,repeat ? .90 : .95)
    const {stats,events,work}=judge
    assert.equal(await page.textContent('.rh-root #damageTaken'),String(stats.damageTaken))
    assert.equal(inputs.filter(([,lane])=>lane<0).length,wearing?1:0)
    if(repeat){
      const miss=events.find(e=>e.target===12020)
      assert.ok(miss.defense&&miss.grade==='miss')
      assert.equal(miss.damageTaken,wearing?8:9)
      assert.ok(round.verdict.personal.contribution<1.25)
    }
    if(wearing){
      // Replay the identical input timestamps with the same art, changing
      // only the clapper. The scoring and initiative must stay identical.
      const {relic,...meta}=round.submit.meta
      const plain=replayJudge(chart,{...meta,inputs})
      for(const key of ['score','accuracy','maxCombo','misses'])assert.equal(stats[key],plain.stats[key])
      assert.deepEqual(events.map(e=>e.defense),plain.events.map(e=>e.defense))
      const guards=events.filter(e=>e.defense)
      assert.equal(stats.hp-plain.stats.hp,guards.filter(e=>e.grade==='miss').length)
      const reduction=guards.reduce((sum,e)=>sum+Math.round(e.earned*10),0)
      assert.ok(reduction>0)
      assert.equal(plain.work-work,reduction)
    }
    return {relic:round.submit.meta.relic??0,score:stats.score,hp:stats.hp,work,
      contribution:round.verdict.personal.contribution,shared:round.verdict.synchronized}
  }

  await both(seat=>open(seat,0))
  await round(false,perform)
  await both(seat=>open(seat,1))
  await both(async seat=>{
    const {travel,index}=seat
    const expected={outgoing:index?1:undefined,incoming:index?undefined:1}
    for(const key of Object.keys(expected)){
      delete travel[key]
      const until=Date.now()+10000
      while((!travel[key]||travel[key].relic!==expected[key])&&Date.now()<until)
        await seat.page.waitForTimeout(100)
      assert.equal(travel[key]?.zone,'dunlin')
      assert.equal(travel[key].relic,expected[key])
    }
    console.log('Travel',seat.name,'sent',travel.outgoing.relic??0,'received',travel.incoming.relic??0)
    await shot(seat,'worn')
  })
  console.log('Both earned a clapper, only Bracken equipped it and Cold Fingers')
  await round(true,perform)
  await both(async seat=>{
    await rejoin(seat)
    await open(seat,2)
    if(seat.index){
      const {page}=seat
      await page.keyboard.press('k')
      await page.waitForSelector(book)
      assert.equal(await page.getAttribute(cold,'aria-pressed'),'true')
      await page.click(book+' .ka-relics')
      assert.equal(await page.getAttribute(clapper,'aria-pressed'),'false')
      assert.equal(await page.getAttribute(clapper,'aria-disabled'),'false')
      await closeBook(page)
    }
  })
  console.log('Clapper survived reload and could be removed without losing ownership or the art')
})
