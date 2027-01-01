// node tools/haven/artsWalk.js [--public <revision prefix>]
// Two empty guest books. Earn a first clear, equip, and rescue the same
// creature again with two different weapons. No edited saves or clocks.
import assert from 'node:assert/strict'
import {chart} from '../../game/haven/bellhart.js'
import {arrange} from '../../game/haven/quantum.js'
import {replayJudge} from '../../game/haven/timing.js'
import {guestDuet,book,hud,at,waitInTown,closeBook,play,verifiedReplay} from './guestDuet.js'

const guests=[{name:'Dove',slot:0,weapon:'daggers'},{name:'Gannet',slot:3,weapon:'hammer'}]
const slotButton=slot=>book+' [data-art="'+slot+'"]'

await guestDuet({name:'arts',guests},async({round,both,shot,rejoin})=>{
  async function inspect(seat,clears,mask){
    const {page,name,slot}=seat
    await waitInTown(page)
    const progress=await page.evaluate(name=>({
      clears:JSON.parse(localStorage.getItem('haven.guest.codex.1.'+name))?.clears??0,
      mask:Number(localStorage.getItem('haven.arts.1.'+name))
    }),name)
    assert.deepEqual(progress,{clears,mask})
    if(clears===1){
      await page.keyboard.press('j')
      await page.click('#rh-arts')
    }else await page.keyboard.press('k')
    await page.waitForSelector(book)
    const points=page.locator(book+' .ka-points')
    assert.equal(await points.getAttribute('data-total'),String(+!!clears))
    assert.equal(await points.getAttribute('data-free'),String(+!!clears-Number(!!mask)))
    const button=page.locator(slotButton(slot))
    assert.equal(await button.getAttribute('aria-pressed'),String(!!mask))
    if(!clears){
      assert.equal(await button.getAttribute('aria-disabled'),'true')
      assert.ok(await page.isDisabled('#rh-arts-save'))
      await shot(seat,'locked')
    }
    if(clears===1&&!mask){
      await button.click()
      assert.equal(await button.getAttribute('aria-pressed'),'true')
      assert.equal(await points.getAttribute('data-free'),'0')
      assert.equal(await page.getAttribute(slotButton(1),'aria-disabled'),'true')
      await shot(seat,'equip')
      await page.click('#rh-arts-save')
      await page.waitForSelector(book,{state:'hidden'})
      assert.equal(await page.evaluate(name=>Number(localStorage.getItem('haven.arts.1.'+name)),name),1<<slot)
      return
    }
    if(mask){
      await shot(seat,'restored')
      // Unset and choose a different art, then close without saving.
      await button.click()
      await page.click(slotButton(1))
      assert.equal(await page.getAttribute(slotButton(1),'aria-pressed'),'true')
    }
    await closeBook(page)
    assert.equal(await page.evaluate(name=>Number(localStorage.getItem('haven.arts.1.'+name)),name),mask)
  }

  // Ghost Note covers one missed dagger strike. A cooldown retry and
  // an unequipped key should never enter either journal.
  async function perform(seat,armed){
    const {page,slot,round}=seat
    const mask=armed?1<<slot:undefined
    await page.waitForFunction(n=>window.scoreClock.songs===n,armed?2:1,{timeout:60000})
    assert.equal(round.ready.arts,mask)
    assert.equal(round.start.arts,mask)
    const selection=round.ready.chart
    assert.equal(selection.id,chart.id)
    assert.equal(selection.weapon,armed?seat.weapon:'longsword')
    const part=round.part=armed?arrange(chart,selection):chart
    const casts=[]
    if(armed){
      casts.push([1120,'KeyX','x'])
      if(slot===0)casts.push([2700,'KeyZ','z'],[6300,'KeyZ','z'])
      else for(const t of [10900,14800,31200,47200])casts.push([t,'Slash','/'])
    }
    await page.evaluate(play,{notes:part.notes,casts,omit:armed&&slot===0?4013:null})
    await at(page,1800)
    if(armed){
      const meter=page.locator(hud)
      const status=()=>meter.evaluate(node=>({...node.dataset}))
      const entry=await status()
      assert.equal(+entry.mask,mask)
      assert.equal(+entry.sp,100,'Unequipped key consumed SP')
      assert.equal(+entry.uses,0)
      await at(page,slot===0?3260:13100)
      const cast=await status()
      assert.equal(+cast.active,slot)
      assert.equal(+cast.uses,1)
      assert.ok(+cast.sp>=60&&+cast.sp<70)
      await shot(seat,'active')
      await at(page,slot===0?7100:15600)
      const locked=await status()
      assert.equal(+locked.uses,1)
      assert.ok(+locked.sp>+cast.sp,'SP did not regenerate')
      if(slot===0){
        assert.equal(+locked.active,-1)
        assert.equal(+locked.ghosts,1)
      }
      await shot(seat,'cooldown')
      await at(page,51750)
      const last=await status()
      assert.equal(+last.uses,slot===0?1:3)
      if(slot===0)assert.equal(+last.sp,100)
    }else{
      assert.equal(await page.isVisible(hud),false)
      await shot(seat,'standard')
    }
    await page.locator('.rh-root #retry').waitFor({timeout:65000})
    await page.locator('.rh-root #duet.verified').waitFor({timeout:9000})
    await shot(seat,armed?'arts-clear':'first-clear')
    assert.equal(await page.isVisible(hud),false)
    return verify(seat,mask)
  }

  async function verify(seat,mask){
    const {round,slot}=seat
    const {verdict,part,submit}=round
    const {inputs,judge}=await verifiedReplay(seat,mask)
    const {stats,events}=judge
    const casts=inputs.filter(([,lane])=>lane<0)
    assert.equal(casts.length,!mask?0:slot===0?1:3)
    if(mask){
      assert.ok(casts.every(([,lane,on])=>lane===-1-slot&&on===1))
      const {arts,...plain}=submit.meta
      const baseline=replayJudge(part,{...plain,inputs:inputs.filter(([,lane])=>lane>=0)})
      assert.equal(stats.accuracy,baseline.stats.accuracy)
      assert.equal(stats.misses,baseline.stats.misses)
      assert.equal(stats.maxCombo,baseline.stats.maxCombo)
      assert.ok(judge.work>baseline.work,'No combat benefit from equipped art')
      if(slot===0){
        assert.equal(events.find(e=>e.target===4013).grade,'miss')
        assert.equal(stats.fullCombo,false)
        assert.equal(events.find(e=>e.target===5025).defense,false)
        assert.equal(baseline.events.find(e=>e.target===5025).defense,true)
      }else{
        const guards=events.filter(e=>e.defense&&e.grade==='perfect'&&casts.some(([at])=>e.time>=at&&e.time<at+10000))
        assert.ok(guards.length>0)
        assert.equal(judge.work-baseline.work,60*guards.length)
      }
    }
    return {weapon:part.weapon,arts:mask??0,casts:casts.map(e=>e[0]),accuracy:stats.accuracy,
      score:stats.score,misses:stats.misses,work:judge.work,shared:verdict.synchronized}
  }

  await both(seat=>inspect(seat,0,0))
  console.log('Empty skill books verified')
  await round(false,perform)
  await both(seat=>inspect(seat,1,0))
  console.log('Equipped Ghost Note and Riposte in the same room')
  await round(true,perform)
  await both(seat=>inspect(seat,2,1<<seat.slot))
  await both(async seat=>{
    const {page}=seat
    await rejoin(seat)
    await inspect(seat,2,1<<seat.slot)
    await page.click('#rh-return')
    await page.waitForSelector('#rh-best')
    await page.click('#rh-best')
    await page.waitForSelector('.rh-play')
    await page.waitForFunction(()=>window.scoreClock.songs===1)
    await at(page,1850)
    assert.equal(await page.isVisible(hud),false,'The old replay used today’s loadout')
    await page.click('#rh-stop')
  })
  console.log('Guest skill points, loadouts and original best replays survived reload')
})
