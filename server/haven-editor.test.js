import test from 'node:test'
import assert from 'node:assert/strict'
import {chart} from '../game/haven/bellhart.js'
import {createJudge,chartInfo} from '../game/haven/timing.js'
import {analyze,arrange,weapons} from '../game/haven/quantum.js'
import {atTime,grid,history,normalize,paint,snap,span,describe} from '../tools/haven/editor/model.js'
import {editorServer} from '../tools/haven/editor/serve.js'
import {compile} from '../tools/haven/editor/compile.js'

test('opening arrangement and every weapon preview survive an editor JSON round trip',()=>{
  for(const input of [chart,...weapons.map(weapon=>arrange(chart,{weapon,seed:393}))]) {
    const out=normalize(JSON.parse(JSON.stringify(input)))
    assert.deepEqual(chartInfo(out),chartInfo(input))
    assert.deepEqual(out.notes,input.notes)
    assert.deepEqual(out.phrases,input.phrases)
    assert.equal(createJudge(out).stats.total,describe(out).actions)
    assert.equal(analyze(out).metrics.peakNps,describe(out).peak)
    assert.equal(out.finalImpact,chart.finalImpact)
  }
})

test('edits retain phrase anchors, sound offsets and release microtiming',()=>{
  const h=history(chart), anchor=chart.phrases[1].start
  const added={time:anchor,lane:3,end:anchor+150.234,defense:true}
  h.change(c=>c.notes.push(added))
  const c=h.chart
  assert.equal(c.phrases[1].count,chart.phrases[1].count+1)
  assert.equal(c.phrases[1].first,chart.phrases[1].first)
  assert.equal(c.phrases[2].first,chart.phrases[2].first+1)
  assert.equal(c.notes[c.phrases[1].first+1].end,added.end)
  assert.equal(c.offset,chart.offset)
  assert.equal(c.notes[0].time,chart.notes[0].time)
  assert.deepEqual(span(c,1),[anchor,c.phrases[2].start])
  assert.equal(atTime(c.phrases,anchor,'start'),1)
  assert.equal(chart.notes.length,90)
})

test('imported private practice sections without instrument annotations are editable',()=>{
  const draft=normalize({...chart,id:'local-only-1',local:true,tempoMap:[],bpm:undefined,offset:0,
    phrases:[{start:0,name:'Section 1'},{start:20000,name:'Section 2'}]})
  assert.equal(draft.local,true)
  assert.equal(draft.phrases[1].voice,'Ensemble')
  assert.equal(draft.phrases[1].first,draft.notes.findIndex(n=>n.time>=20000))
  assert.equal(draft.tempoMap[0].beatLength,500)
  assert.equal(createJudge(draft).stats.total,96)
})

test('invalid mutations are atomic and undo branches clear redo',()=>{
  const h=history(chart),before=h.chart
  const hold=chart.notes.find(n=>n.end)
  for(const mutation of [
    c=>c.notes.push({time:hold.end,lane:hold.lane}),
    c=>c.notes.push({time:hold.end+.0001,lane:hold.lane}),
    c=>c.notes.push({time:hold.time+1,lane:hold.lane}),
    c=>c.notes.push({...hold,lane:99}),
    c=>c.notes.push({time:100,end:100,lane:1}),
    c=>c.notes.push({time:-1,lane:0}),
    c=>c.notes.push({time:c.duration+1,lane:1}),
    c=>c.tempoMap.push({time:12,bpm:120,meter:3}),
    c=>c.tempoMap[0].bpm=0,
    c=>c.phrases[1].start=0,
    c=>c.version=NaN,
    c=>c.weapon={}
  ]) {
    assert.throws(()=>h.change(mutation))
    assert.equal(h.chart,before)
    assert.equal(h.canUndo,false)
  }
  h.change(c=>c.keys=7)
  h.undo()
  assert.equal(h.chart,before)
  h.redo()
  assert.equal(h.chart.keys,7)
  h.undo()
  h.change(c=>c.keys=6)
  assert.equal(h.canRedo,false)
  assert.equal(h.chart.keys,6)
})

test('piecewise tempo grid resets meter and resolves subdivisions on both sides of a change',()=>{
  const c=normalize({...chart,tempoMap:[{time:12,bpm:120,meter:4},{time:1965,bpm:150,meter:3}]})
  const ticks=grid(c,1400,3400,2)
  assert.deepEqual(ticks.map(t=>t.t),[1512,1762,1965,2165,2365,2565,2765,2965,3165,3365])
  assert.deepEqual(ticks.filter(t=>t.bar).map(t=>t.t),[1965,3165])
  assert.equal(snap(c,1960,2),1965)
  assert.equal(snap(c,1970,2),1965)
  assert.equal(snap(c,2220,2),2165)
  assert.equal(snap(c,2220,0),2220)
  assert.equal(snap(c,-1,0),0)
  assert.equal(snap(c,c.duration+1,0),c.duration)
  assert.deepEqual(c.notes,chart.notes)
})

test('brushes stay within 4–7K and emit judge-compatible chords, trills, stairs and holds',()=>{
  for(const keys of [4,5,6,7]) {
    const c=normalize({...chart,keys,notes:[]})
    for(const lane of Array.from({length:keys},(_,i)=>i)) {
      for(const tool of ['chord','trill','stair','tap']) {
        const notes=paint(c,{lane,tool,from:2012,to:12,division:2,defense:true,layer:'Bell'})
        const out=history(c).change(d=>d.notes.push(...notes))
        assert.equal(out.notes.every(n=>n.defense && n.layer==='Bell'),true)
        assert.equal(out.notes.length,tool==='chord'?2:tool==='tap'?1:9)
        assert.equal(createJudge(out).stats.total,tool==='chord'||tool==='tap'?2:9)
        if(tool==='tap')assert.deepEqual([notes[0].time,notes[0].end],[12,2012])
        if(tool==='trill')assert.equal(new Set(notes.map(n=>n.lane)).size,2)
      }
    }
  }
})

test('loopback server exposes only editor sources and selected game resources',async t=>{
  const server=editorServer()
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>server.close())
  const url='http://127.0.0.1:'+server.address().port
  for(const path of ['/','/studio.js','/model.js','/roll.js','/player.js','/studio.css','/favicon.svg',
    '/game/bellhart.js','/game/music/bellhart.json','/game/quantum.js','/game/timing.js','/game/highway.js']) {
    assert.equal((await fetch(url+path,{method:'HEAD'})).status,200,path)
  }
  assert.equal((await fetch(url+'/package.json')).status,404)
  assert.equal((await fetch(url+'/',{method:'POST'})).status,405)
})

test('the compiler emits an importable, data-only chart with matching gameplay identity',async()=>{
  const input={...chart,title:'Fiddle </script> "Morning"\\n`Reeds`',local:true}
  const {source,report}=compile(input)
  assert.ok(!source.includes('</script>'))
  const result=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
  assert.equal(result.chart.title,input.title)
  assert.equal(result.chart.local,true)
  assert.equal(chartInfo(result.chart).chartChecksum,chartInfo(input).chartChecksum)
  assert.equal(report.judgements,96)
  assert.equal(report.notes,90)
  assert.throws(()=>compile({...chart,notes:[]}))
  assert.throws(()=>compile({...chart,id:'../escape'}))
})
