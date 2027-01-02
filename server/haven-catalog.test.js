import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as bellhart from '../game/haven/bellhart.js'
import * as quantum from '../game/haven/quantum.js'
import * as timing from '../game/haven/timing.js'
import {opening,encounters,encounter,selection,campaignChart,campaignPlan,validateChart} from '../game/haven/catalog.js'
import {selection as roomSelection,scoreFor} from './haven-verdict.js'
import {auditCatalog,chartDigest,checkRecording} from '../tools/haven/catalog.js'

const modules={'haven/timing.js':timing,'haven/quantum.js':quantum,'haven/bellhart.js':bellhart}
const {chart}=bellhart
const descriptor={id:chart.id,keys:chart.keys,duration:chart.duration,version:chart.version}
const seeded={...descriptor,weapon:'daggers',seed:0,algorithmVersion:quantum.algorithmVersion}

test('The portable module has no filesystem dependencies and identifies exact versions',async()=>{
  const source=await readFile(new URL('../game/haven/catalog.js',import.meta.url))
  const mod=await import('data:text/javascript;base64,'+source.toString('base64'))
  assert.deepEqual(mod.opening,opening)
  assert.equal(mod.campaignChart(modules),chart)
  assert.equal(encounter(chart.id,chart.version),opening)
  assert.equal(encounter(chart.id),undefined)
  for(const id of ['toString','__proto__','local-bellhart','Bellhart']) assert.equal(encounter(id,1),undefined)
  assert.equal(encounter(chart.id,'1'),undefined)
  for(const value of [opening,encounters,opening.heads,opening.releases,opening.phraseStarts])
    assert.ok(Object.isFrozen(value))
})

test('Catalog and server agree on exact authored and seeded song selections',()=>{
  assert.deepEqual(selection(descriptor),{weapon:'longsword',seed:null})
  for(const command of [descriptor,seeded,...quantum.weapons.map(weapon=>({...seeded,weapon,seed:0xffffffff}))]) {
    const accepted=selection(command)
    assert.deepEqual(accepted,roomSelection(command))
    const score=scoreFor(accepted)
    assert.equal(validateChart(score),score)
    assert.equal(score.notes.length,opening.heads[accepted.weapon])
    const publicData=campaignPlan({chart:score,duet:true},opening,modules)
    assert.deepEqual(selection(publicData),accepted)
    assert.deepEqual(Object.keys(JSON.parse(JSON.stringify(publicData))).sort(),
      Object.keys({...command,weapon:accepted.weapon}).sort())
  }
  for(const wrong of [null,{}, {...descriptor,weapon:'daggers'}, {...descriptor,algorithmVersion:1},
    ...[{version:3},{duration:65999},{id:'local-x'},{keys:7},{weapon:'constructor'},{weapon:['hammer']},
      {seed:null},{seed:-1},{seed:1.25},{seed:2**32},{seed:'17'},{algorithmVersion:2},{algorithmVersion:'1'},
      {local:true},{modifiers:{speed:1}}].map(patch=>({...seeded,...patch}))]) {
    assert.equal(selection(wrong),undefined)
    assert.equal(roomSelection(wrong),undefined)
  }
})

test('A rehearsal or partial song cannot become a campaign claim',()=>{
  for(const flag of ['local','practice','pans','loop','replay','lesson','start','end'])
    assert.equal(campaignPlan({chart,[flag]:true}),undefined)
  for(const patch of [{tutorial:true},{practice:true},{local:true},{modifiers:[]},{seed:0,algorithmVersion:2},
    {title:'Another song'},{finalImpact:chart.finalImpact-1},{notes:chart.notes.slice(1)},
    {phrases:chart.phrases.slice(1)}, {weapon:undefined}, {generatorVersion:1}])
    assert.equal(campaignPlan({chart:{...chart,...patch}}),undefined)
  for(const mutate of [
    c=>c.phrases[1].start--,c=>c.phrases[3].first++,c=>c.phrases[9].count--,
    c=>c.phrases[1].defense=true,c=>c.phrases[2].voice='',c=>c.notes[0].defense='false',
    c=>c.notes[0].lane=4,c=>c.notes[0].end=c.notes[0].time,
    c=>delete c.notes.find(n=>n.end).end,c=>c.notes[0].time=Infinity,
    c=>c.notes[1].time=c.phrases[1].start,c=>c.notes[0].end=c.notes[2].time
  ]) {
    const invalid=structuredClone(chart)
    mutate(invalid)
    assert.throws(()=>validateChart(invalid),RangeError)
    assert.equal(campaignPlan({chart:invalid},opening,modules),undefined)
  }
})

test('The installed score and seeded arrangements must match the selected timing and phrasing',()=>{
  for(const score of [chart,...quantum.weapons.map(weapon=>quantum.arrange(chart,{weapon,seed:17}))]) {
    const drifted=structuredClone(score)
    drifted.notes[0].time--
    assert.equal(campaignPlan({chart:drifted},opening,modules),undefined)
    if(score===chart) assert.throws(()=>campaignChart({...modules,[opening.chartModule]:{chart:drifted}}),/version/)
  }
  const wrongSeed=quantum.arrange(chart,{weapon:'hammer',seed:17})
  wrongSeed.seed++
  assert.equal(campaignPlan({chart:wrongSeed},opening,modules),undefined)
  assert.equal(chartDigest(chart),opening.sha256Chart)
  assert.equal(chartDigest(Object.fromEntries(Object.entries(chart).reverse())),opening.sha256Chart)
  const rewritten=structuredClone(chart)
  rewritten.phrases[2].voice='Fiddle'
  assert.equal(campaignPlan({chart:rewritten},opening,modules),undefined)
  assert.notEqual(chartDigest(rewritten),opening.sha256Chart)
})

test('Campaign audit checks unique assets, a walkable landmark and perfect play on every weapon',async()=>{
  const report=await auditCatalog()
  assert.equal(report.length,encounters.length)
  const hart=report.find(row=>row.id===opening.id)
  assert.equal(hart.location,'Reedwake Causeway')
  assert.equal(hart.frames,3168000)
  assert.equal(hart.rate,48000)
  assert.equal(hart.channels,2)
  assert.equal(hart.variants,9)
  await assert.rejects(auditCatalog([opening,opening]),/Duplicate encounter/)
  for(const patch of [{landmark:'missing'},{draw:'missing'},{sha256Chart:'stale'},{algorithmVersion:2},
    {heads:{...opening.heads,hammer:141}},{releases:{...opening.releases,daggers:1}}])
    await assert.rejects(auditCatalog([{...opening,...patch}]),/bellhart v2/)
})

test('The packaged recording must agree with both the source record and the Vorbis stream',async()=>{
  const record=JSON.parse(await readFile(new URL('../game/'+opening.music,import.meta.url),'utf8'))
  for(const patch of [{title:''},{version:3},{duration:65999},{sha256Wav:'fake'},{source:''},{ogg:''}])
    assert.throws(()=>checkRecording({...record,...patch},opening))
  for(const [change,reason] of [
    [b=>b.subarray(0,b.length-1),/Truncated/],
    [b=>{b.writeBigInt64LE(72000n,b.lastIndexOf('OggS')+6);return b},/duration/],
    [b=>{b[b.lastIndexOf('OggS')+5]=0;return b},/complete/],
    [b=>{b[b.length-8]^=1;return b},/SHA-256/]
  ]) {
    const ogg=change(Buffer.from(record.ogg,'base64')).toString('base64')
    assert.throws(()=>checkRecording({...record,ogg},opening),reason)
  }
})
