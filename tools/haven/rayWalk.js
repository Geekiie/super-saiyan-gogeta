// Run npm run haven from this checkout, then node tools/haven/rayWalk.js.
// To check an explicitly published revision, use --public <revision prefix>.
import assert from 'node:assert/strict'
import { chart } from '../../game/haven/windray.js'
import { sites } from '../../game/haven/fieldCamera.js'
import { createLatchTerrain } from '../../game/haven/latchSurvey.js'
import { read,runDuetWalk,walk } from './duetWalk.js'

const stage=createLatchTerrain(),{home,origin}=sites.latch
assert.deepEqual(origin,{x:23,y:3.6,z:-16})

async function saltRoad({page}) {
  for(const [i,target] of [-6.4,5.68,21.35,-8.94,27,-10].entries())await walk(page,i%2?'z':'x',target)
  assert.equal((await read(page)).near,'latch')
  await page.keyboard.press('e')
  await page.click('.rh-speech [data-choice=salt]')
  await page.waitForSelector('.rh-town[data-zone=latch][data-partner=yes]')
}
async function checkReturn(seat,{pos,shot,looks}) {
  const {page,index,travel}=seat
  assert.ok(Math.hypot(pos.x-home.x,pos.z-home.z)<.4,'Left the observation deck')
  assert.equal(stage.ground(+pos.x,+pos.z),origin.y)
  assert.ok(travel.some(m=>m.speed>0&&m.x>16&&m.z<0),'Missing approach on the stairs')
  assert.ok(travel.some(m=>m.look===looks[1-index]&&Math.hypot(m.x-home.x,m.z-home.z)<.4))
  await page.click('#rh-journal')
  await page.waitForSelector('.rh-journal')
  const journal=await page.textContent('.rh-journal')
  assert.match(journal,/✓\s*Nine knots of red/)
  assert.match(journal,/A knot of scarlet cord/)
  const {personal,partner}=seat.verdict
  assert.equal(journal.includes('wing scale'),personal.fullCombo&&partner.fullCombo)
  assert.doesNotMatch(journal,/The Bellhart sprang free/)
  await shot(seat,'journal')
  await page.click('.rh-journal .rh-close')
}

await runDuetWalk({
  chart,zone:'latch',name:'The Windray',
  names:['Lantern','Skipper'],aliases:['Dawn Petrel','Snow Finch'],
  art:['haven/spriteWindray.js','haven/rayEffects.js'],
  approach:saltRoad,returned:checkReturn,
  captures:[['attack',7050,true],['flute',33800],['return',45750],
    ['cut',chart.finalImpact+450],['school',chart.finalImpact+1720,true]]
})
