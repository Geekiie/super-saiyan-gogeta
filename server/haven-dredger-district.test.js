import test from 'node:test'
import assert from 'node:assert/strict'
import {createDryQuest} from '../game/haven/dryQuest.js'
import {createDrumQuest} from '../game/haven/drumQuest.js'
import {createDrumTerrain} from '../game/haven/drum.js'
import {createDryTerrain} from '../game/haven/dry.js'
import {createChapters} from '../game/haven/chapters.js'
import {createTravel} from '../game/haven/dunlinTravel.js'
import {createRoute} from '../game/haven/wayfinding.js'
import {separateCast,sites} from '../game/haven/fieldCamera.js'
import {createObserver,readPerformance} from '../game/haven/observe.js'
import * as mastery from '../game/haven/mastery.js'
import * as catalog from '../game/haven/catalog.js'
import {chart} from '../game/haven/dredger.js'

const qualify=result=>catalog.campaignPlan(result,catalog.dredger)&&mastery.advance(null,result,catalog.dredger)
const perfect={hp:100,stamina:0,accuracy:1,score:1000000,fullCombo:true,judged:422,total:422}
const team={verified:true,victory:true,personal:perfect,partner:perfect}

test('Only a sent cup opens the Chain Drum, including after a keeper returns',()=>{
  const data={version:1,load:2,left:true,bridge:true,turn:true}
  for(const patch of [{turn:false},{right:true},{load:3},{bridge:false},{left:false},{answer:['ward']},{answer:'constructor'}]){
    const q=createDryQuest({saved:{...data,answer:'ward',...patch}})
    assert.equal(q.snapshot().answer,null)
    assert.ok(!q.talk('altar')?.choices.some(c=>c.id==='drum'))
  }
  for(const branch of ['ward','orchard']){
    const actions=[]
    let snapshot
    const q=createDryQuest({saved:data,onSave:s=>snapshot=s,onAction:a=>actions.push(a)})
    q.talk('altar')
    q.choose('drum')
    q.choose(branch)
    q.choose('drum')
    assert.deepEqual(actions,[])
    const reply=q.choose('send')
    assert.equal(reply.choices.length,3)
    q.choose('drum')
    assert.deepEqual(actions,['answer','drum'])
    const resumed=createDryQuest({saved:snapshot})
    assert.ok(resumed.talk('altar').choices.some(c=>c.id==='drum'))
    assert.equal(resumed.snapshot().answer,branch)
  }
})

test('All routes between the lift, performance, watch and return stay on the deck',()=>{
  const terrain=createDrumTerrain()
  for(const hz of [24,60,144]){
    const deck=createTravel(terrain),p=deck.player
    const other=Object.freeze({...p})
    const offset=separateCast(sites.drum,p,other)
    assert.ok(terrain.walkable(offset.x,offset.z)&&Math.abs(other.x-offset.x)>1)
    assert.equal(other.x,p.x)
    function walk(controller,ground,point){
      const player=controller.player
      const route=createRoute(ground,player,point)
      for(let i=0;i<20*hz;i++){
        const input=route.input(player)
        if(!input)break
        controller.step(1/hz,input)
        assert.ok(ground.walkable(player.x,player.z))
      }
      assert.ok(!route.failed&&Math.hypot(player.x-point.x,player.z-point.z)<.12)
    }
    const ground=createDryTerrain()
    ground.latches(true,true)
    const steps=createTravel(ground)
    walk(steps,ground,ground.landmarks.find(o=>o.id==='altar'))
    for(const target of [sites.drum.stand,sites.drum.home,terrain.landmarks.find(o=>o.id==='exit')])
      walk(deck,terrain,target)
    walk(steps,ground,ground.landmarks.find(o=>o.id==='exit'))
  }
})

test('The rehearsal cue follows the horns. Loss, practice and incomplete duets cannot release the gate',()=>{
  const actions=[]
  const q=createDrumQuest({qualify,onAction:(...a)=>actions.push(a)})
  assert.deepEqual(q.journal(),[])
  q.enter()
  q.talk('dredger')
  q.choose('listen')
  q.choose('still')
  assert.deepEqual(actions,[['practice',{id:'dredger',phrase:7}]])
  assert.equal(chart.phrases[actions[0][1].phrase].start,46669)
  for(const patch of [{practice:true},{replay:true},{duet:{pending:true}},{duet:{verified:false}},
    {stats:{...perfect,judged:421}},{chart:{...chart,id:'windray'}}])
    assert.equal(q.encounter({chart,stats:perfect,...patch}),false)
  assert.equal(q.snapshot().tried,false)
  q.encounter({chart,stats:perfect,duet:{...team,victory:false}})
  assert.ok(q.snapshot().tried&&!q.liberated)
  q.encounter({chart,stats:{...perfect,hp:0},duet:team})
  assert.equal(q.liberated,false)
  q.encounter({chart,stats:perfect,duet:{...team,partner:{fullCombo:false}}})
  assert.ok(q.liberated&&!q.brood)
  const again=createDrumQuest({saved:q.snapshot(),qualify})
  again.encounter({chart,stats:perfect,duet:team})
  assert.ok(again.brood&&again.liberated)
  assert.equal(again.inventory().length,1)
  assert.equal(again.journal().length,2)
  assert.equal(again.encounter({chart,stats:perfect}),false)
})

test('A signed personal keepsake comes from the keeper revision, with no guest or tandem leakage',()=>{
  const data=new Map(),state={}
  const books=createChapters(state,'Reed',mastery,()=>({getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}))
  const read=()=>createDrumQuest({...books.chapter('drum'),qualify})
  const claim=()=>({chapterOwner:books.owner,chart,stats:perfect})
  const guest=read(),early=claim()
  books.encounter(guest,early)
  assert.ok(guest.brood)
  const keeper={id:'reed',revision:1}
  books.bind(keeper)
  const lock=read()
  assert.equal(books.encounter(lock,early),false)
  assert.ok(!lock.liberated)
  assert.ok(books.encounter(lock,{...claim(),duet:team}))
  assert.ok(read().liberated&&!read().brood)
  assert.deepEqual(read().inventory(),[])
  assert.equal(books.bind({...keeper,revision:2,enemies:{dredger:{clears:1,fullComboClear:true}}}),'progress')
  assert.ok(read().brood)
  assert.equal(read().inventory()[0].id,'drum-tooth')
  books.bind({...keeper,id:'other'})
  assert.ok(!read().liberated)
  books.bind(null)
  assert.ok(read().brood)
})

test('Only the public boss sends mill timing, with bounded poses through the late coda and a live remount',()=>{
  const viewer={channel:{online:true,peer:true}},wire=[]
  let other=createObserver(viewer,{catalog,now:()=>0})
  const player=createObserver({channel:{...viewer.channel,send(m){wire.push(m);other.receive(m)}}},{catalog,now:()=>0})
  for(const patch of [{practice:true},{duet:true},{replay:true},{start:500}]){
    assert.equal(player.start({chart,...patch}),false)
    assert.equal(wire.length,0)
  }
  assert.ok(player.start({chart}))
  player.update(50,49000)
  other.update(.5)
  assert.equal(other.watching.ms,49500)
  player.update(0,49600)
  other.update(.8)
  assert.equal(other.watching.ms,49600)
  other=createObserver(viewer,{catalog,now:()=>0})
  player.update(74,122020)
  assert.equal(other.watching.ms,122020)
  assert.equal(other.watching.age,124)
  player.finish(true,true,true)
  const last=wire.at(-1)
  assert.ok(other.watching.fullCombo)
  assert.equal(readPerformance({...last,age:141},catalog),undefined)
  assert.equal(readPerformance({...last,id:'windray'},catalog),undefined)
  for(const ms of [-10001,Infinity,129001,'124000',null])
    assert.equal(readPerformance({...last,ms},catalog).ms,undefined)
  assert.equal(readPerformance({...last,age:10,id:'windray'},catalog).ms,undefined)
  player.stop()
  assert.equal(other.watching,null)
})
