// node tools/haven/catalog.js
// Check the shipped campaign locally. No user library, network or browser.
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {campaignChart,campaignPlan,encounters,selection,validateChart} from '../../game/haven/catalog.js'
import * as timing from '../../game/haven/timing.js'
import {validate} from './editor/model.js'

const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const check=(ok,message)=>{if(!ok) throw new Error(message)}
const label=s=>typeof s==='string' && !!s.trim()
const id=s=>typeof s==='string' && /^[a-z][a-z0-9_-]{0,47}$/.test(s)
const asset=path=>new URL('../../game/'+path,import.meta.url)
// Ignore property insertion order. Keep the authored order of every array.
export function chartDigest(chart) {
  return digest(JSON.stringify(chart,(_,v)=>v && typeof v==='object' && !Array.isArray(v) ?
    Object.fromEntries(Object.keys(v).sort().map(key=>[key,v[key]])) : v))
}

export function checkRecording(recording,entry) {
  check(recording?.title===entry.title && recording.version===entry.version &&
    recording.duration===entry.duration && label(recording.source) &&
    recording.sha256Wav===entry.sha256Wav,'Recording metadata disagrees with the catalog')
  check(label(recording.ogg),'Missing Ogg data')
  const bytes=Buffer.from(recording.ogg,'base64')
  check(bytes.length && bytes.toString('base64')===recording.ogg,'Invalid recording encoding')
  // Walk page boundaries rather than searching compressed samples for "OggS".
  let serial,rate,frames,channels,page=0
  for (let at=0;at<bytes.length;page++) {
    check(at+27<=bytes.length && bytes.toString('ascii',at,at+4)==='OggS' &&
      bytes[at+4]===0 && bytes.readUInt32LE(at+18)===page,'Invalid Ogg page '+page)
    const flags=bytes[at+5],body=at+27+bytes[at+26]
    let end=body
    for(let i=at+27;i<body;i++) end+=bytes[i]
    check(end<=bytes.length,'Truncated Ogg page '+page)
    if (!page) {
      check(flags===2 && end>=body+30 && bytes[body]===1 &&
        bytes.toString('ascii',body+1,body+7)==='vorbis','Expected a Vorbis recording')
      serial=bytes.readUInt32LE(at+14)
      rate=bytes.readUInt32LE(body+12)
      channels=bytes[body+11]
    }
    check(bytes.readUInt32LE(at+14)===serial && !!(flags&4)===(end===bytes.length),
      'Expected one complete Ogg stream')
    frames=Number(bytes.readBigInt64LE(at+6))
    at=end
  }
  check(rate>0 && channels>0 && Number.isSafeInteger(frames) &&
    Math.abs(frames*1000/rate-entry.duration)<=.5,'Vorbis duration disagrees with the score')
  const actual=digest(bytes)
  check(actual===entry.sha256Ogg,'Changed Ogg data, SHA-256 '+actual)
  return {channels,rate,frames}
}

// Compare the packaged chart, installed generator and a recorded perfect play
// on the same terms. Keep full path enumeration in the weapon test suite.
function play(score,entry,modules) {
  validateChart(score,entry)
  const packet=campaignPlan({chart:score},entry,modules)
  const pick=selection(packet,entry)
  check(pick?.weapon===score.weapon && pick.seed===(score.seed??null),'Invalid campaign descriptor')
  const judge=timing.createJudge(score)
  const edges=score.notes.flatMap(n=>[[n.time,n.lane,'press'],[n.end??n.time+.001,n.lane,'release']])
  for(const [ms,lane,method] of edges.sort(([a],[b])=>a-b)) judge[method](lane,ms)
  const stats=judge.finish()
  const replay=timing.replayJudge(score,judge.replay())
  check(stats.fullCombo && stats.accuracy===1 && stats.total===entry.heads[score.weapon]+entry.releases[score.weapon] &&
    replay.stats.score===stats.score && replay.stats.judged===stats.total,'Could not replay '+score.weapon)
}

async function audit(entry) {
  const modules={'haven/timing.js':timing}
  for (const file of [entry.chartModule,entry.sprite,entry.terrain,entry.arranger].filter(Boolean)) {
    check(/^haven\/(?:[\w-]+\/)*[\w-]+\.js$/.test(file),'Invalid module path')
    modules[file]=await import(asset(file))
  }
  check(Object.hasOwn(modules[entry.sprite],entry.draw) &&
    typeof modules[entry.sprite][entry.draw]==='function','Missing enemy sprite')
  check(Object.hasOwn(modules[entry.terrain],entry.survey),'Missing zone survey')
  const terrain=modules[entry.terrain][entry.survey]()
  const mark=terrain?.landmarks.find(p=>p.id===entry.landmark)
  check(mark && terrain.walkable(mark.x,mark.z),'Missing or obstructed landmark')
  const chart=campaignChart(modules,entry)
  validate(chart)
  const actual=chartDigest(chart)
  check(actual===entry.sha256Chart,'Changed score, SHA-256 '+actual)
  check(entry.music==='haven/music/'+entry.id+'.json','Recording path differs from transport')
  const source=await readFile(asset(entry.music),'utf8')
  const stream=checkRecording(JSON.parse(source),entry)
  play(chart,entry,modules)
  const weapons=Object.keys(entry.heads)
  let variants=0
  if(entry.arranger) {
    const generator=modules[entry.arranger]
    check(Number.isSafeInteger(entry.algorithmVersion) && entry.algorithmVersion>0 &&
      generator.algorithmVersion===entry.algorithmVersion &&
      weapons.every(weapon=>generator.weapons.includes(weapon)),'Missing weapon or generator version')
    for(const weapon of weapons) for(const seed of [0,117,0xffffffff]) {
      play(generator.arrange(chart,{weapon,seed}),entry,modules)
      variants++
    }
  }
  return {id:entry.id,version:entry.version,location:mark.name,title:chart.title,duration:chart.duration,
    ...stream,phrases:chart.phrases.length,heads:entry.heads,releases:entry.releases,variants}
}

export async function auditCatalog(entries=encounters) {
  check(Array.isArray(entries) && entries.length,'No registered encounters')
  for(const field of ['id','music','chartModule','sha256Ogg','sha256Wav']) {
    check(new Set(entries.map(e=>e[field])).size===entries.length,'Duplicate encounter '+field)
  }
  const reports=[]
  for(const entry of entries) {
    try {
      check(id(entry.id) && !entry.id.startsWith('local-') && label(entry.name) &&
        id(entry.zone) && id(entry.landmark) && id(entry.weapon) && Number.isInteger(entry.duration) &&
        /^[0-9a-f]{64}$/.test(entry.sha256Wav) && Object.hasOwn(entry.heads,entry.weapon) &&
        Object.keys(entry.heads).length===Object.keys(entry.releases).length,'Invalid encounter metadata')
      for(const weapon of Object.keys(entry.heads)) {
        check(id(weapon) && Number.isSafeInteger(entry.heads[weapon]) && entry.heads[weapon]>0 &&
          Number.isSafeInteger(entry.releases[weapon]) && entry.releases[weapon]>=0 &&
          entry.releases[weapon]<=entry.heads[weapon] && (weapon===entry.weapon || entry.arranger),
          'Invalid note counts for '+weapon)
      }
      reports.push(await audit(entry))
    } catch (e) { throw new Error(entry.id+' v'+entry.version+' · '+e.message,{cause:e}) }
  }
  return reports
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  try { console.log(JSON.stringify(await auditCatalog(),null,2)) }
  catch(error) {console.error(error.message);process.exitCode=1}
}
