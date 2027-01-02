import test from 'node:test'
import assert from 'node:assert/strict'
import {crc32} from 'node:zlib'
import {indexFolder,loadLibrary,practiceProof} from '../game/haven/library.js'

const score=(id=42,keys=4)=>`osu file format v14
[General]
Mode: 3
AudioFilename: Sample.wav
[Metadata]
Title: Rehearsal
Artist: Silence
Creator: Tester
Version: ${keys} keys
BeatmapID: ${id}
BeatmapSetID: 123
[Difficulty]
CircleSize: ${keys}
[TimingPoints]
0,500,4,1,0,100,1,0
900,-50,4,1,0,100,0,0
1200,400,3,1,0,100,1,0
[HitObjects]
64,192,300,1,0
448,192,300,128,0,1599.625:0:0:0:0:
`
const audio=Buffer.alloc(60)
function fixture(path,data) {
  const file=new File([data],path.split('/').at(-1))
  Object.defineProperty(file,'webkitRelativePath',{value:path})
  return file
}

test('Songs folders index many sets without reading audio or retaining chart bodies',async t=>{
  const files=Array.from({length:5000},(_,i)=>({name:i+'.png',arrayBuffer:()=>assert.fail('Read artwork')}))
  const progress=[],reads=[]
  for(let i=1;i<=300;i++) {
    const dir='Songs/'+i+' Demo/'
    const recording=fixture(dir+'sample.WAV',audio)
    t.mock.method(recording,'arrayBuffer',async()=>{reads.push(i);return new Uint8Array([i,...audio.subarray(1)]).buffer})
    files.push(recording,fixture(dir+'demo.osu',score(i,4+i%4)))
  }
  const {rows,skipped}=await indexFolder(files,{onProgress:(...step)=>progress.push(step)})
  assert.equal(skipped,0)
  assert.equal(rows.length,300)
  assert.equal(new Set(rows.map(row=>row.id)).size,300)
  assert.deepEqual(progress.at(-1),[300,300,300])
  assert.deepEqual(reads,[])
  const row=rows.find(row=>row.beatmapId===208)
  assert.match(row.id,/^folder-/)
  assert.equal(row.beatmapSetId,123)
  assert.equal(row.notes,2)
  assert.equal(row.bpm,120)
  assert.equal(row.finalImpact,1599.625)
  assert.doesNotMatch(JSON.stringify(rows),/sample\.wav|Songs\/|timingPoints/i)
  const entry=await row.load()
  assert.deepEqual(reads,[208])
  assert.equal(new Uint8Array(entry.audio)[0],208)
  assert.equal(entry.chart.timingPoints[1].velocity,2)
  assert.equal(entry.chart.tempoMap[1].bpm,150)
  assert.equal(entry.chart.notes[1].end,1599.625)
  const [same]=await loadLibrary(files.filter(f=>f.webkitRelativePath?.startsWith('Songs/208 ')))
  assert.deepEqual(entry,same)
  const challenge='ab'.repeat(16)
  const proof=await practiceProof(entry.chart,challenge)
  assert.ok(proof)
  assert.equal(proof,await practiceProof(same.chart,challenge))
})

test('Bad songs, unsupported modes and duplicate audio names do not poison other folders',async()=>{
  const files=['a','b','c','d','e','f','g'].map(dir=>fixture(dir+'/sample.wav',audio))
  for(const [dir,chart] of Object.entries({
    a:score().replace('Sample.wav','../b/Sample.wav'),
    b:score().replace('Mode: 3','Mode: 0'),
    c:score(7,8), d:score(), e:score().replace('300,1','bad,1'),
    f:score(-1),g:score('9007199254740993').replace('123','javascript:void(0)'),
    missing:score()
  }))files.push(fixture(dir+'/score.osu',chart))
  files.push(fixture('D/SAMPLE.WAV',audio),fixture('broken.osz','broken'))
  const {rows,skipped}=await indexFolder(files)
  assert.equal(skipped,7)
  assert.equal(rows.length,2)
  assert.ok(rows.every(row=>row.beatmapId===undefined))
  assert.ok(rows.some(row=>row.beatmapSetId===undefined))
  assert.deepEqual(await indexFolder([]),{rows:[],skipped:0})
})

test('Cancelling folder progress prevents further reads',async t=>{
  const abort=new AbortController()
  const map=fixture('new.osu',score())
  const read=t.mock.method(map,'arrayBuffer')
  await assert.rejects(indexFolder([map],{signal:abort.signal,onProgress:()=>abort.abort()}),{name:'AbortError'})
  assert.equal(read.mock.callCount(),0)
})

test('Nested archives isolate relative paths and defer audio integrity checks until selected',async()=>{
  // Minimal stored ZIP. A broken sample CRC can only be detected on read.
  const files=[],directory=[]
  let offset=0
  for(const [name,data] of [['set/map.osu',Buffer.from(score())],['set/sample.wav',audio]]) {
    const local=Buffer.alloc(30),central=Buffer.alloc(46),path=Buffer.from(name)
    local.writeUInt32LE(0x04034b50)
    local.writeUInt32LE(data===audio?0:crc32(data),14)
    local.writeUInt32LE(data.length,18)
    local.writeUInt32LE(data.length,22)
    local.writeUInt16LE(path.length,26)
    central.writeUInt32LE(0x02014b50)
    local.copy(central,6,4)
    central.writeUInt32LE(offset,42)
    files.push(local,path,data)
    directory.push(central,path)
    offset+=local.length+path.length+data.length
  }
  const end=Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50)
  end.writeUInt16LE(2,8)
  end.writeUInt16LE(2,10)
  end.writeUInt32LE(Buffer.concat(directory).length,12)
  end.writeUInt32LE(offset,16)
  const {rows}=await indexFolder([fixture('Songs/backup/demo.osz',Buffer.concat([...files,...directory,end])),
    fixture('set/sample.wav',audio)])
  assert.equal(rows.length,1)
  await assert.rejects(rows[0].load(),/damaged/)
})
