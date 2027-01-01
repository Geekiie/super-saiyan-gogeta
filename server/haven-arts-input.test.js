import assert from 'node:assert/strict'
import {test} from 'node:test'
import {bindArts,createArts} from '../game/haven/arts.js'
import * as controls from '../game/haven/settings.js'
import {chart} from '../game/haven/bellhart.js'
import {createJudge} from '../game/haven/timing.js'

test('arts reserve lane keys in all four layouts, keep remaps through settings migration and recover from conflicts',()=>{
  const settings=controls.defaults()
  let saves=0
  const input=bindArts(settings,controls,()=>saves++)
  assert.deepEqual(input.keys(),['Space','KeyZ','KeyX','Period','Slash'])
  assert.equal(input.keys(5)[0],'ShiftLeft')
  assert.equal(input.remap(0,'AltLeft'),false)
  assert.equal(input.remap(1,'KeyK'),false)
  assert.equal(input.remap(1,'ShiftRight'),false)
  assert.equal(input.remap(1,'KeyX'),false)
  assert.equal(input.remap(1,'NumLock'),false)
  assert.equal(input.remap(0,'ShiftRight'),true)
  assert.equal(input.remap(1,'KeyL'),true)
  controls.normalizeSettings(settings)
  assert.deepEqual(input.labels(4),['R Shift','L','X','.','/'])
  assert.notEqual(input.keys(7)[1],'KeyL')
  controls.rebind(settings.bindings[4],2,'KeyL')
  assert.notEqual(input.keys(4)[1],'KeyL')
  input.resetKeys()
  assert.equal(saves,3)
  settings.artsKeys=['Space','Space',7,{},'KeyQ']
  for(const count of [4,5,6,7]){
    settings.bindings[count]=['Space','KeyQ','KeyZ','KeyX','Period','Slash','KeyV'].slice(0,count)
    const keys=input.keys(count)
    assert.equal(new Set(keys).size,5)
    for(const key of keys){
      assert.ok(key)
      assert.equal(settings.bindings[count].includes(key),false)
    }
  }
})

test('Resetting 5K restores its own defaults and preserves the four-lane book',()=>{
  const settings=controls.defaults()
  const four=bindArts(settings,controls,()=>{})
  const five=bindArts(settings,controls,()=>{},()=>5)
  four.remap(0,'ShiftRight')
  four.remap(3,'KeyB')
  assert.deepEqual(five.keys(),['ShiftLeft','KeyZ','KeyX','Period','Slash'])
  assert.equal(five.remap(0,'Space'),false)
  assert.equal(five.remap(3,'Comma'),true)
  assert.equal(four.keys()[3],'KeyB')
  five.resetKeys()
  assert.equal(five.keys()[3],'Period')
  assert.equal(four.keys()[0],'ShiftRight')
})

test('Every default keyboard chord casts its own art, including the period key',()=>{
  for(const [slot,code] of ['KeyZ','KeyX','Period','Slash'].entries()){
    const settings=controls.defaults()
    const ctx={state:{settings:{haven:settings}},modules:{
      'haven/settings.js':controls,
      'haven/artsBook.js':{createArtsBook:()=>({})},
      'haven/artsHud.js':{createArtsHud:()=>({draw:()=>{}})}
    }}
    const s={phase:'playing',plan:{chart,arts:1<<slot},judge:createJudge(chart,{arts:1<<slot}),
      impact:chart.finalImpact,until:chart.duration,audio:{position:()=>1100}}
    const input=createArts(ctx,null,s,{}, {play:()=>{}})
    input.key({code:'Space'},true)
    input.key({code},true)
    assert.equal(s.judge.casts[0].slot,slot)
  }
})

test('hold through count-in, calibrated cast, controller cadence, pause, reset and playback all use one clock',()=>{
  const settings={...controls.defaults(),inputOffset:40,audioOffset:50}
  const ctx={state:{settings:{haven:settings}},modules:{
    'haven/settings.js':controls,
    'haven/artsBook.js':{createArtsBook:()=>({})},
    'haven/artsHud.js':{createArtsHud:()=>({draw:()=>{}})}
  }}
  let clock=-300
  const s={phase:'intro',plan:{chart,arts:9},judge:createJudge(chart,{arts:9}),
    impact:chart.finalImpact,until:chart.duration,audio:{position:()=>clock}}
  const fx=[]
  const input=createArts(ctx,null,s,{}, {play:name=>fx.push(name)})
  const key=(code,down=true,repeat=false)=>input.key({code,repeat},down)
  assert.equal(key('Space'),true)
  key('KeyZ')
  assert.equal(s.judge.casts.length,0)
  clock=500
  s.phase='playing'
  assert.equal(key('KeyK'),false)
  key('KeyX')
  key('KeyZ',true,true)
  assert.equal(s.judge.casts.length,0)
  key('KeyZ')
  assert.equal(s.judge.casts[0].time,410)
  assert.equal(input.frame(410,true).active,0)
  input.reset()
  clock=12000
  key('KeyZ')
  const pad={3:true,13:true}
  ctx.state.paused=true
  input.pad(pad,{})
  ctx.state.paused=false
  input.pad(pad,pad)
  assert.equal(s.judge.casts.length,1)
  input.pad(pad,{})
  assert.equal(input.frame(12000,true).active,3)
  s.plan.replay={}
  clock=30000
  key('Space')
  key('Slash')
  input.pad(pad,{})
  assert.deepEqual(fx,['copper','copper'])
  assert.deepEqual(input.report().names,['Ghost Note','Riposte'])
})
