// node tools/haven/songbookWalk.js [--public <revision>]
// Two fresh profiles, a synthetic chart and the project's own recording.
// Test metadata exercises a known listing without fetching the listed media.
import {guestDuet,play,waitInTown,at} from './guestDuet.js'
import {picks} from '../../game/haven/songPicks.js'
import {loadLibrary,practicePart} from '../../game/haven/library.js'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const pick=picks.find(x=>x.keys===4)
const score=`osu file format v14
[General]
Mode: 3
AudioFilename: Private.ogg
[Metadata]
Title:Private rehearsal QA
Artist:Rhythm Haven
Creator:Local test
Version:Field test
BeatmapID:${pick.mapId}
BeatmapSetID:${pick.id}
[Difficulty]
CircleSize:4
[TimingPoints]
12,500,4,2,0,100,1,0
2012,-50,4,2,0,100,0,0
3012,-200,4,2,0,100,0,0
4012,500,4,2,0,100,1,0
[HitObjects]
64,192,1512,1,0
192,192,2012,128,0,3512:0:0:0:0:
320,192,2012,1,0
448,192,2512,1,0
64,192,4012,1,0
320,192,4512,1,0
448,192,5012,1,0
192,192,5512,1,0
64,192,6012,1,0
320,192,6012,1,0
448,192,6512,128,0,7012:0:0:0:0:
192,192,7512,1,0
448,192,8012,1,0`
const audio=Buffer.from(JSON.parse(await readFile('game/haven/music/bellhart.json','utf8')).ogg,'base64')
const root=resolve('output/playwright/haven/songbook/fixtures/Songs')
const folder=root+'/test'
await mkdir(folder,{recursive:true})
await writeFile(folder+'/test.osu',score)
await writeFile(folder+'/Private.ogg',audio)
const [{chart}]=await loadLibrary([new File([score],'test.osu'),new File([audio],'Private.ogg')])
const guests=[{name:'Gull',weapon:'hammer',mirror:true,guards:true},{name:'Tern',weapon:'daggers'}]
await guestDuet({name:'songbook',guests,required:['setlist','library','songPicks']},async({both,shot})=>{
  const idle='dialog.rh-setlist[open]:not([aria-busy])'
  await both(async seat=>{
    const {page,index,weapon}=seat
    await waitInTown(page)
    seat.sent=[]
    for(const socket of seat.sockets)socket.on('framesent',({payload})=>{
      if(typeof payload==='string'&&payload.startsWith('{'))seat.sent.push(payload)
    })
    await page.click('#rh-return')
    await page.click('#rh-library')
    await page.waitForSelector(idle)
    await page.click('[data-source=picks]')
    assert.equal(await page.locator('.rs-discovery').count(),picks.length)
    assert.equal(await page.locator('.rs-discovery a').first().getAttribute('href'),pick.url)
    await shot(seat,'picks')
    if(!index){
      const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('.rs-scan')])
      await chooser.setFiles(root)
      await page.waitForSelector('.rs-tabs [data-source=folder][aria-pressed=true]')
      await page.waitForSelector(idle)
      assert.equal(await page.locator('.rs-row').count(),1)
      await shot(seat,'folder')
      await page.click('.rs-save')
      await page.waitForSelector('.rs-save:disabled')
    }else{
      const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('.rs-import')])
      await chooser.setFiles([folder+'/test.osu',folder+'/Private.ogg'])
      await page.waitForSelector('.rs-tabs [data-source=library][aria-pressed=true]')
    }
    await page.click('[data-source=picks]')
    await page.fill('.rs-search input',String(pick.mapId))
    await page.waitForSelector('.rs-found')
    await page.click('.rs-found')
    await page.waitForSelector('#rh-track')
    assert.match(await page.textContent('#rh-track option:checked'),/Private rehearsal QA/)
    await page.click('[data-weapon='+weapon+']')
    for(const name of ['mirror','guards'])if(seat[name])await page.click('[data-mod='+name+']')
    await page.click('#rh-settings')
    await page.click('#tab1')
    assert.equal(await page.isChecked('#mapSpeed'),true)
    if(index)await page.click('#mapSpeed')
    await shot(seat,'settings')
    await page.keyboard.press('Escape')
    await page.waitForSelector('#rh-duet')
    await shot(seat,'arrangement')
  })
  await both(({page})=>page.click('#rh-duet'))
  await both(async seat=>{
    const {page,sockets,sent}=seat
    await page.waitForFunction(()=>window.scoreClock.songs===1,null,{timeout:45000})
    const {notes}=practicePart(chart,seat)
    await page.evaluate(play,{notes})
    await at(page,1590)
    await shot(seat,'onset')
    await at(page,6260)
    await shot(seat,'answer')
    await page.waitForSelector('.rh-root #retry')
    assert.equal(await page.textContent('.rh-root #miss'),'0')
    assert.equal(await page.textContent('.rh-root #accuracy'),'100.00%')
    assert.ok(sockets.every(s=>!s.isClosed()))
    const messages=sent.map(s=>JSON.parse(s)).filter(s=>s.type==='haven')
    assert.ok(messages.some(s=>s.op==='proof'))
    assert.ok(messages.some(s=>s.op==='travel'&&s.weapon===seat.weapon))
    assert.ok(messages.some(s=>s.op==='strike'&&s.event.defense===!!seat.guards))
    assert.ok(!messages.some(s=>['submit','edges'].includes(s.op)))
    assert.doesNotMatch(JSON.stringify(messages),/Private rehearsal QA|Private\.ogg|test\.osu|local-|beatmapId|beatmapSetId/i)
    console.log(seat.weapon,notes.length,'heads,',notes.filter(n=>n.end).length,'releases,',notes.filter(n=>n.defense).length,'guards')
  })
})
