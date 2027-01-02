import test from 'node:test'
import assert from 'node:assert/strict'
import { defaults, normalizeSettings, rebind, calibration, audibleTime } from '../game/haven/settings.js'

test('the inset layout migrates only stock zoom settings and never changes judgement offsets',()=>{
  const prior={approach:1600,laneWidth:1,noteSize:1,highwayPosition:0,audioOffset:44,inputOffset:-17}
  const revised=normalizeSettings(prior)
  assert.deepEqual([revised.approach,revised.laneWidth,revised.noteSize,revised.highwayPosition],[1160,.81,.8,.75])
  assert.equal(revised.audioOffset,44)
  assert.equal(revised.inputOffset,-17)
  assert.equal(normalizeSettings({approach:1020}).approach,1020)
  assert.equal(normalizeSettings({...revised,approach:1600}).approach,1600)
})

test('v4 moves the stock field right and leaves custom positions alone',()=>{
  for(const version of [2,3]) for(const pos of [0,.17,.25,.37,.5,.89,1]){
    const saved={...defaults(),layoutVersion:version,approach:1600,laneWidth:1,noteSize:1,visualOffset:45,highwayPosition:pos}
    const migrated=normalizeSettings({...saved})
    const stock=version===2?.25:.5
    assert.deepEqual(migrated,{...saved,layoutVersion:5,highwayPosition:pos===stock?.75:pos})
    migrated.highwayPosition=stock
    assert.equal(normalizeSettings(migrated).highwayPosition,stock)
  }
})

test('v5 spreads stock notes apart once and preserves explicit speed, offsets and access choices',()=>{
  const access={reduceMotion:true,reduceFlashes:true,colorblind:true,visualOffset:70,inputOffset:60,audioOffset:-25}
  for(const layoutVersion of [2,3,4])for(const approach of [350,1160,1600,2210,2220,2230,3500]){
    const saved={...defaults(),...access,approach,layoutVersion}
    const result=normalizeSettings({...saved})
    assert.deepEqual(result,{...saved,layoutVersion:5,approach:approach===2220?1160:approach})
    result.approach=2220
    assert.equal(normalizeSettings(result).approach,2220)
  }
})

test('fresh layouts bind one unique key per lane and never share mutable keys', () => {
  const a = defaults(), b = defaults()
  for (let k=4; k<=7; k++) {
    const layout = a.bindings[k]
    assert.equal(layout.length,k)
    assert.equal(new Set(layout).size,k)
    assert.notEqual(layout,b.bindings[k])
    assert.equal(rebind(layout,k-1,'Digit9'),true)
    assert.notDeepEqual(layout,b.bindings[k])
  }
  assert.deepEqual(defaults(),b)
})

test('reserved inputs are refused, occupied keys swap lanes, any layout remains playable', () => {
  const keys = defaults().bindings[4]
  for (const bad of ['Escape','Enter','Tab','Backspace','ControlLeft','MetaLeft','F2','F11',
    'NumpadEnter','Digit19','KeyAA','ShiftRight','AltLeft','__proto__','toString',null]) {
    assert.equal(rebind(keys,0,bad),false)
  }
  assert.equal(rebind(keys,-1,'KeyZ'),false)
  assert.equal(rebind(keys,4,'KeyZ'),false)
  assert.deepEqual(keys,defaults().bindings[4])
  assert.equal(rebind(keys,2,'KeyD'),true)
  assert.deepEqual(keys,['KeyJ','KeyF','KeyD','KeyK'])
  for (const good of ['Space','Numpad9','ArrowLeft','IntlYen','Slash','KeyU','Digit0']) {
    assert.equal(rebind(keys,3,good),true)
    assert.equal(keys[3],good)
    assert.equal(new Set(keys).size,4)
  }
})

test('invalid saved values repair in place without resetting unrelated settings or valid key layouts', () => {
  const saved = {otherFlag:2,bindings:{
    4:['KeyA','KeyA','KeyK','KeyL'],5:['KeyD','KeyF','Escape','KeyJ','KeyK'],
    6:['KeyA','KeyS','KeyD','KeyJ','KeyK','KeyL'],7:new Array(7),
  },noteShape:'block',defenseColor:'red',offenseColor:'#ff05BC',colorblind:'true',
    reduceMotion:true,approach:NaN,hitPosition:1,laneWidth:-6,inputOffset:Infinity,music:1.5}
  const result = normalizeSettings(saved)
  assert.equal(result,saved)
  assert.deepEqual(saved,{...defaults(),otherFlag:2,bindings:{
    ...defaults().bindings,6:['KeyA','KeyS','KeyD','KeyJ','KeyK','KeyL'],
  },offenseColor:'#ff05BC',reduceMotion:true,hitPosition:.9,laneWidth:.7,music:1})
  assert.deepEqual(normalizeSettings({}),defaults())
  assert.deepEqual(normalizeSettings(JSON.parse(JSON.stringify(saved))),saved)
})

test('calibration uses one tap per beat after warmup and filters outliers before suggesting an absolute delay', () => {
  const trial = calibration(37)
  assert.equal(trial.tap(NaN),false)
  assert.equal(trial.tap(3*600+37),false)
  const samples = [54,56,52,-210,57,54,202,56,53,52,54,51]
  for (const [i,value] of samples.entries()) {
    const elapsed = (i+4)*600 + value + 37
    assert.equal(trial.tap(elapsed),true)
    assert.equal(trial.tap(elapsed+1),false)
  }
  assert.equal(trial.tap(16*600+37),false)
  assert.equal(trial.count,12)
  assert.deepEqual(trial.result(),{offset:54,samples:10,spread:2})
})

test('unreliable tests make no recommendation, early presses can have negative delays', () => {
  function analyze(samples) {
    const trial=calibration()
    samples.forEach((v,i)=>trial.tap((i+4)*600+v))
    return trial.result()
  }
  assert.equal(analyze([]),null)
  assert.equal(analyze([2,2,2,2,2]),null)
  assert.equal(analyze([269,268,266,267,268,269]),null)
  assert.equal(analyze([-230,-120,-50,65,139,245]),null)
  assert.equal(analyze([-130,-120,-70,24,24,24,24,24,24,180]),null)
  assert.deepEqual(analyze([-26,-25,-23,-22,-25,-25]),{offset:-25,samples:6,spread:1})
})

test('audio timestamps use event time regardless of frame stalls, compensate for latency on fallback', () => {
  const audio = {currentTime:5.7,baseLatency:.01,outputLatency:.09,
    getOutputTimestamp:()=>({contextTime:5.449,performanceTime:12400})}
  assert.equal(audibleTime(audio,12340,12500),5389)
  assert.equal(audibleTime(audio,12340,12570),5389)
  assert.ok(Math.abs(audibleTime(audio,performance.timeOrigin+12340,12500)-5389)<.001)
  // Stale timestamps from a paused output clock must not be projected forward.
  audio.getOutputTimestamp = () => ({contextTime:2.6,performanceTime:10000})
  assert.ok(Math.abs(audibleTime(audio,12340,12500)-5440)<.001)
  audio.getOutputTimestamp = () => ({contextTime:0,performanceTime:0})
  assert.ok(Math.abs(audibleTime(audio,12340,12500)-5440)<.001)
  delete audio.getOutputTimestamp
  assert.ok(Math.abs(audibleTime(audio,12340,12500)-5440)<.001)
})
