import test from 'node:test'
import assert from 'node:assert/strict'
import {crc32,deflateRawSync} from 'node:zlib'
import {canPracticeSync,loadLibrary,practiceProof} from '../game/haven/library.js'
import {createJudge,replayJudge} from '../game/haven/timing.js'
import {createEnsemble} from '../game/haven/ensemble.js'
import {handleHaven} from './haven.js'

// Entirely synthetic exercise with no music. The WAV contains one second
// of digital silence so it can also be used for browser playback checks.
function silence() {
  const bytes = Buffer.alloc(8044,128)
  bytes.write('RIFF')
  bytes.writeUInt32LE(8036,4)
  bytes.write('WAVEfmt ',8)
  bytes.writeUInt32LE(16,16)
  bytes.writeUInt16LE(1,20)
  bytes.writeUInt16LE(1,22)
  bytes.writeUInt32LE(8000,24)
  bytes.writeUInt32LE(8000,28)
  bytes.writeUInt16LE(1,32)
  bytes.writeUInt16LE(8,34)
  bytes.write('data',36)
  bytes.writeUInt32LE(8000,40)
  return bytes
}
function exercise(keys = 4) {
  return `\uFEFFosu file format v14
[General]
AudioFilename: sound.wav
AudioLeadIn: 750
Mode: 3
[Metadata]
Title: Exercise
TitleUnicode: 練習
Artist: Silence
Creator: QA
Version: Test: ${keys} keys
[Difficulty]
CircleSize: ${keys}
[TimingPoints]
500,400,3,2,0,100,1,0
-250,500,4,2,0,100,1,0
250,-50,4,2,0,100,0,0
[HitObjects]
// Out of order, plus a hold with the new-combo flag.
256,192,675.125,1,0,0:0:0:0:
512,192,200,132,0,800:0:0:0:0:
0,192,200,1,0,0:0:0:0:
`.replaceAll('\n','\r\n')
}
const file = (name,data) => new File([data],name)
const loose = (chart, audio = silence()) => [file('test.osu',chart),file('SOUND.WAV',audio)]

// In-memory standard ZIP writer, including data descriptors and comments.
function zip(entries) {
  const files = [], index = []
  let offset = 0
  for (const {name,data,stored = false,crc,size} of entries) {
    const path = Buffer.from(name)
    const bytes = Buffer.from(data)
    const packed = stored ? bytes : deflateRawSync(bytes)
    const header = Buffer.alloc(30), central = Buffer.alloc(46)
    const descriptor = Buffer.alloc(stored ? 0 : 16)
    header.writeUInt32LE(0x04034b50,0)
    header.writeUInt16LE(20,4)
    header.writeUInt16LE(stored ? 0x800 : 0x808,6)
    header.writeUInt16LE(stored ? 0 : 8,8)
    header.writeUInt16LE(path.length,26)
    central.writeUInt32LE(0x02014b50,0)
    header.copy(central,6,4)
    central.writeUInt32LE(crc ?? crc32(bytes),16)
    central.writeUInt32LE(packed.length,20)
    central.writeUInt32LE(size ?? bytes.length,24)
    central.writeUInt32LE(offset,42)
    if (stored) central.copy(header,14,16,28)
    else {
      descriptor.writeUInt32LE(0x08074b50,0)
      central.copy(descriptor,4,16,28)
    }
    files.push(header,path,packed,descriptor)
    index.push(central,path)
    offset += header.length + path.length + packed.length + descriptor.length
  }
  const central = Buffer.concat(index)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50)
  end.writeUInt16LE(entries.length,8)
  end.writeUInt16LE(entries.length,10)
  end.writeUInt32LE(central.length,12)
  end.writeUInt32LE(offset,16)
  end.writeUInt16LE(4,20)
  return Buffer.concat([...files,central,end,Buffer.from('Test')])
}
const audioEntry = {name:'sound.wav',data:silence()}
const chartEntry = {name:'test.osu',data:exercise()}
const pack = (...entries) => file('exercise.osz',zip(entries))

test('loose charts use audio milliseconds, map 4–7 lanes, and preserve timing changes',async()=>{
  for (let keys=4; keys<=7; keys++) {
    const [{chart,audio}] = await loadLibrary(loose(exercise(keys)))
    assert.equal(chart.keys,keys)
    assert.equal(chart.local,true)
    assert.equal(chart.title,'練習')
    assert.equal(chart.artist,'Silence')
    assert.equal(chart.difficulty,`Test: ${keys} keys`)
    assert.equal(chart.creator,'QA')
    assert.equal(chart.finalImpact,800)
    assert.equal(chart.duration,1800)
    assert.deepEqual(chart.notes,[
      {time:200,lane:0},{time:200,lane:keys-1,end:800},{time:675.125,lane:Math.floor(keys/2)}
    ])
    assert.equal(chart.bpm,120)
    assert.equal(chart.beatMs,500)
    assert.equal(chart.offset,-250)
    assert.deepEqual(chart.tempoMap.map(p=>[p.time,p.meter,p.bpm]),[[-250,4,120],[500,3,150]])
    assert.deepEqual(chart.timingPoints[1],{time:250,inherited:true,velocity:2})
    assert.ok(audio instanceof ArrayBuffer)
    assert.deepEqual(Buffer.from(audio),silence())
  }
})

test('reads stored and deflated charts in a nested .osz without extracting unrelated content',async()=>{
  const nested = keys => exercise(keys).replace('sound.wav','".\\sfx\\te\u0301st.wav"')
  const warnings = []
  const songs = await loadLibrary([pack(
    {name:'Map/expert.osu',data:nested(7),stored:true},
    {name:'Map/easy.osu',data:nested(4)},
    {name:'Map/other.osu',data:nested(8)},
    {name:'Map/SFX/TÉST.wav',data:silence()},
    {name:'Map/unrelated.mp3',data:'skipped',crc:0},
    {name:'Map/movie.avi',data:'ignored',size:0xffffffff}
  )],{onWarning:m=>warnings.push(m)})
  assert.equal(warnings.length,1)
  assert.match(warnings[0],/7K/)
  assert.deepEqual(songs.map(s=>s.chart.keys),[4,7])
  assert.equal(songs[0].audio,songs[1].audio)
  assert.deepEqual(Buffer.from(songs[0].audio),silence())
})

test('multiple packs isolate filenames, deduplicate equal contents and retain distinct recordings',async()=>{
  const changed = silence()
  changed[45] = 127
  const songs = await loadLibrary([pack(chartEntry,audioEntry), ...loose(exercise()),
    pack({...audioEntry,data:changed,stored:true},chartEntry)])
  assert.equal(songs.length,2)
  assert.notEqual(songs[0].chart.id,songs[1].chart.id)
  const [again] = await loadLibrary(loose(exercise()))
  assert.equal(again.chart.id,songs[0].chart.id)
  assert.match(again.chart.id,/^local-[a-f0-9]{32}$/)
})

test('practice proofs match identical files only, vary with each challenge and stay off charts',async()=>{
  const nonce = '0123456789abcdef'.repeat(2)
  const changed = silence()
  changed[45] = 127
  const [{chart}] = await loadLibrary(loose(exercise()))
  const [same] = await loadLibrary([pack({...chartEntry,name:'other.osu'},audioEntry)])
  const [otherChart] = await loadLibrary(loose(exercise().replace('675.125','675.126')))
  const [otherAudio] = await loadLibrary(loose(exercise(),changed))
  assert.equal(canPracticeSync(chart),true)
  const proof = await practiceProof(chart,nonce)
  assert.match(proof,/^[a-f0-9]{64}$/)
  assert.equal(proof,await practiceProof(same.chart,nonce))
  assert.notEqual(proof,await practiceProof(chart,'b'.repeat(32)))
  assert.notEqual(proof,await practiceProof(otherAudio.chart,nonce))
  assert.notEqual(proof,await practiceProof(otherChart.chart,nonce))
  assert.equal(JSON.stringify(chart).includes(proof),false)
  for (const unsupported of [null,{...chart},{...chart,local:false},JSON.parse(JSON.stringify(chart))]) {
    assert.equal(canPracticeSync(unsupported),false)
    assert.equal(await practiceProof(unsupported,nonce),null)
  }
  for (const bad of [null,'',false,123,'a'.repeat(31),'F'.repeat(32),'a'.repeat(33),[nonce]]) {
    assert.equal(await practiceProof(chart,bad),null)
  }
})

test('practice matching hashes sibling difficulties’ shared audio exactly once',async t=>{
  const original = crypto.subtle.digest.bind(crypto.subtle)
  let audioReads = 0
  t.mock.method(crypto.subtle,'digest',(algorithm,bytes)=>{
    if (bytes.byteLength===audioEntry.data.length) audioReads++
    return original(algorithm,bytes)
  })
  const songs = await loadLibrary([pack(chartEntry,{name:'hard.osu',data:exercise(7)},audioEntry)])
  const proofs = await Promise.all(songs.map(({chart})=>practiceProof(chart,'f'.repeat(32))))
  assert.equal(proofs.length,2)
  assert.notEqual(proofs[0],proofs[1])
  assert.equal(audioReads,1)
})

test('loss of crypto support leaves local play available and never returns a static identifier',async t=>{
  const nonce = 'a'.repeat(32)
  const unavailable = async()=>{ throw Error('unsupported') }
  for (const method of ['digest','importKey','sign']) {
    const stub = t.mock.method(crypto.subtle,method,unavailable)
    const [{chart,audio}] = await loadLibrary(loose(exercise()))
    assert.equal(await practiceProof(chart,nonce),null)
    assert.equal(canPracticeSync(chart),false)
    assert.equal(chart.local,true)
    assert.equal(chart.notes.length,3)
    assert.deepEqual(Buffer.from(audio),silence())
    stub.mock.restore()
  }
})

test('private practice compares two independent imports after opt-in, then synchronizes matching files',async()=>{
  let now = 10000
  const replies = [], requests = []
  const partners = [0,1].map(()=>({
    attachment:{world:'haven'}, starts:[], cancelled:[],
    serializeAttachment(data) { this.attachment = structuredClone(data) },
    deserializeAttachment() { return structuredClone(this.attachment) }
  }))
  const reply = (player,message)=>replies.push([player,message])
  for (const [i,player] of partners.entries()) {
    const channel = {online:true,peer:true,send(message) {
      requests.push(message)
      handleHaven(player,player.deserializeAttachment(),partners[1-i],message,now,reply)
      return true
    }}
    player.client = createEnsemble({channel},{
      now:()=>now, practiceProof, start:t=>player.starts.push(t), cancel:reason=>player.cancelled.push(reason)
    })
  }
  async function deliver() {
    while (replies.length) {
      const [player,m] = replies.shift()
      assert.doesNotMatch(JSON.stringify(m),/proof|chart|local-|artist|filename|title|audio|keys|duration|count/)
      await player.client.receive(m)
    }
  }
  for (let i=0;i<3;i++) {
    for (const p of partners) p.client.update()
    await deliver()
    now+=200
  }
  const [{chart:a}] = await loadLibrary(loose(exercise()))
  for (const changed of [true,false]) {
    const data = changed ? exercise().replace('675.125','675.126') : exercise()
    const [{chart:b}] = await loadLibrary([pack({...chartEntry,data},audioEntry)])
    requests.length = 0
    assert.ok(partners[0].client.ready(a))
    await deliver()
    assert.equal(partners[1].client.privateInvite,true)
    assert.equal(requests.length,1)
    assert.equal(requests[0].practice,1)
    assert.equal(partners[1].client.ready(b),true)
    await deliver()
    assert.doesNotMatch(JSON.stringify(requests),/chart|local-|artist|filename|title|audio|練習|Silence/)
    assert.equal(requests.filter(m=>m.op==='proof').length,2)
    for (const p of partners) {
      assert.equal(p.cancelled.length,1)
      assert.deepEqual(p.starts,changed ? [] : [now+4000])
    }
    now+=500
  }
})

test('replays verify across loose and archived copies of the same local chart',async()=>{
  const [{chart}] = await loadLibrary(loose(exercise()))
  const [same,other] = await loadLibrary([pack(chartEntry,audioEntry,{name:'7k.osu',data:exercise(7)})])
  const judge = createJudge(chart)
  judge.press(0,200)
  judge.press(3,200)
  judge.release(0,220)
  judge.press(2,675.125)
  judge.release(2,689)
  judge.release(3,800)
  assert.equal(judge.finish().fullCombo,true)
  assert.equal(judge.stats.counts.perfect,4)
  const record = JSON.parse(JSON.stringify(judge.replay()))
  assert.deepEqual(replayJudge(same.chart,record).stats,judge.stats)
  assert.throws(()=>replayJudge(other.chart,record),/Incompatible/)
})

test('streams larger charts and retains dense chords and every note time',async()=>{
  const headers = exercise(7).split('[HitObjects]')[0]
  const rows = Array.from({length:16000},(_,i)=>
    `${Math.floor(((i%7)+0.5)*512/7)},192,${Math.floor(i/7)*50},1,0`)
  const source = headers + '[HitObjects]\n' + rows.join('\n')
  assert.ok(deflateRawSync(Buffer.from(source)).length > 16384)
  const [{chart}] = await loadLibrary([pack(audioEntry,{...chartEntry,data:source})])
  assert.equal(chart.notes.length,rows.length)
  for (const [i,note] of chart.notes.entries()) {
    assert.equal(note.lane,i%7)
    assert.equal(note.time,Math.floor(i/7)*50)
  }
})

test('rehearsal downbeats avoid cutting through long holds or chords',async()=>{
  const headers = exercise().split('[TimingPoints]')[0]+'[TimingPoints]\n0,500,4,0,0,100,1,0\n[HitObjects]\n'
  const rows = [
    '0,192,1000,1,0','0,192,19000,128,0,21500:0:0:0:0:',
    '350,192,20000,1,0','350,192,21000,1,0','200,192,22100,1,0',
    '350,192,22100,1,0','350,192,30000,1,0'
  ]
  const [{chart}] = await loadLibrary(loose(headers+rows.join('\n')))
  assert.deepEqual(chart.phrases,[
    {start:0,first:0,count:4,name:'Section 1'},
    {start:22000,first:4,count:3,name:'Section 2'}
  ])
})

test('rejects wrong mode, unsupported lane counts, invalid holds and overlapping lane inputs',async()=>{
  for (const [source,error] of [
    [exercise().replace('Mode: 3','Mode: 0'),/osu!mania/],
    [exercise(3),/4K/],[exercise(8),/7K/],
    [exercise().replace('800:','200:'),/hold release/],
    [exercise().replace('800:','190:'),/hold release/],
    [exercise().replace('675.125','-20'),/Invalid note/],
    [exercise().replace('675.125','NaN'),/Invalid note/],
    [exercise().replace('675.125','1e900'),/Invalid note/],
    [exercise().replace('500,400','500,0'),/timing point/],
    [exercise().replace('500,400','500,1e40'),/timing point/],
    [exercise().replace('100,1,0','100,2,0'),/timing point/],
    [exercise()+'480,192,790,1,0',/overlap/],
    [exercise()+'480,192,800,1,0',/overlap/],
    [exercise()+'480,192,800.0001,1,0',/overlap/],
    [exercise()+'0,192,200,1,0',/overlap/]
  ]) await assert.rejects(loadLibrary(loose(source)),error)
})

test('only reads matching local files and rejects ambiguous or missing audio',async()=>{
  await assert.rejects(loadLibrary([]),/Select/)
  await assert.rejects(loadLibrary([file('song.osu',exercise())]),/Missing song audio/)
  await assert.rejects(loadLibrary([...loose(exercise()),file('sound.WAV',silence())]),/Duplicate/)
  for (const path of ['https://example.invalid/sound.wav','..\\sound.wav','/sound.wav','C:\\sound.wav']) {
    await assert.rejects(loadLibrary(loose(exercise().replace('sound.wav',path))),/local file/)
  }
})

test('damaged, empty, forged and oversized archives fail before returning a chart',async()=>{
  await assert.rejects(loadLibrary([file('damaged.osz',zip([chartEntry,audioEntry]).subarray(0,-1))]),/damaged/)
  for (const [change,error] of [
    [{crc:0},/damaged/],[{size:2},/damaged/],[{size:0xffffffff},/oversized/],
    [{data:''},/Empty/],[{size:123,stored:true},/damaged/]
  ]) await assert.rejects(loadLibrary([pack(chartEntry,{...audioEntry,...change})]),error)
})
