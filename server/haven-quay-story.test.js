import test from 'node:test'
import assert from 'node:assert/strict'
import {createDunlinQuest} from '../game/haven/dunlinQuest.js'
import {createDrumQuest} from '../game/haven/drumQuest.js'
import {createDunlinTerrain} from '../game/haven/dunlin.js'
import {createChapters} from '../game/haven/chapters.js'
import * as mastery from '../game/haven/mastery.js'
import {chart as hart} from '../game/haven/bellhart.js'
import {chart as drum} from '../game/haven/dredger.js'

const release={chart:hart,won:true,stats:{total:96,judged:96,hp:100,accuracy:1,stamina:0,fullCombo:true}}
const paid={version:1,freed:true,letters:true,shared:true,news:'public',crew:true,signed:true,paid:true}
const heard={version:1,heard:true,call:true,freed:true}
const signal=['tap','rest','tap','tap']
const ids=arr=>arr.map(o=>o.id)
function speak(q,id,...choices){
  let page=q.talk(id)
  for(const choice of choices){
    assert.ok(page?.choices.some(c=>c.id===choice),id+' should offer '+choice)
    page=q.choose(choice)
  }
  return page
}
function wages(q,news){
  assert.ok(q.encounter(release))
  speak(q,'lock','open','more')
  speak(q,'tavi','hand')
  const pub=news==='public'
  speak(q,'dessa',news,pub?'ring':'quiet')
  speak(q,pub?'fishmonger':'trader',pub?'tithe':'advance','pledge')
  speak(q,'pilot','sign')
  speak(q,'dessa','seal')
}

test('Old wheel records and pre-rescue inspections cannot teach the call',()=>{
  let wheel
  const town=createDunlinQuest({saved:paid,drum:()=>wheel.snapshot()})
  const locked=()=>assert.ok(!ids(town.talk('tavi').choices).includes('knot'))
  wheel=createDrumQuest({saved:{...heard,freed:false}})
  assert.equal(wheel.snapshot().call,false)
  speak(wheel,'dredger','listen')
  locked()
  for(const old of [{freed:true,heard:true},{tandem:true},{freed:true,crossing:true}]){
    wheel=createDrumQuest({saved:{version:1,...old}})
    locked()
    assert.match(town.objective,/Chain Drum/)
    assert.match(speak(wheel,'dredger','listen').text,/Tap, rest, tap, tap/)
    assert.match(wheel.objective,/lift/)
    assert.match(town.objective,/Tavi/)
    assert.ok(ids(town.inventory()).includes('knocks'))
    assert.ok(ids(town.talk('tavi').choices).includes('knot'))
    assert.equal(createDrumQuest({saved:wheel.snapshot()}).snapshot().call,true)
  }
})

for(const news of ['public','private'])for(const path of ['line','slab'])
  test(news+' wages can support a '+path+' watch, with a mid-call reload',()=>{
    const actions=[]
    const onAction=(...a)=>actions.push(a)
    let wheel=createDrumQuest({saved:{version:1},qualify:()=>({clears:1,fullComboClear:false}),onAction})
    const open=saved=>createDunlinQuest({saved,drum:()=>wheel.snapshot(),onAction})
    const hear=()=>{
      assert.ok(wheel.encounter({chart:drum,stats:{hp:30}}))
      speak(wheel,'dredger','listen')
      wheel=createDrumQuest({saved:wheel.snapshot(),onAction})
    }
    let q=open()
    if(path==='line'){
      hear()
      assert.ok(!ids(q.talk('tavi').choices).includes('knot'))
      wages(q,news)
    }else{
      wages(q,news)
      assert.ok(!ids(q.talk('tavi').choices).includes('knot'))
      hear()
    }
    speak(q,'tavi','knot')
    assert.equal(q.snapshot().news,news)
    assert.match(q.objective,/Dessa/)
    assert.ok(!ids(q.inventory()).includes('knocks'))
    assert.ok(ids(q.inventory()).includes('knots'))
    assert.deepEqual(actions,[['boarding','listen'],['boarding','listen']])
    assert.deepEqual(ids(speak(q,'ferry').choices),['dry','pull','go'])
    speak(q,'dessa','line','back','slab','wait')
    assert.equal(q.signal,null)
    speak(q,'dessa',path,'set','go')
    assert.equal(q.signal,path)
    assert.ok(!ids(q.talk('dessa').choices).includes('set'))
    assert.match(q.objective,/southeast ferry/)
    assert.ok(!q.answered)
    assert.equal(q.journal().find(e=>e.id==='boarding').complete,false)
    speak(q,'ferry','dry')
    speak(q,'ferry','pull','duel')
    assert.deepEqual(actions.slice(-2),[['dry'],['duel']])
    assert.match(speak(q,'ferry','call','tap','tap').text,/slack/)
    assert.deepEqual(actions.at(-1),['boarding','slip',1])
    assert.equal(q.snapshot().beat,0)
    speak(q,'ferry','call','tap','rest','wait')
    assert.equal(q.snapshot().beat,2)
    q=open(q.snapshot())
    assert.match(speak(q,'ferry','call').text,/Beat 3/)
    q.choose('tap')
    assert.match(q.choose('tap').text,/Tavi, how tall/)
    assert.deepEqual(actions.slice(-4),[['boarding','tap',0],['boarding','rest',1],['boarding','tap',2],['boarding','answer',3]])
    assert.ok(q.answered)
    assert.ok(q.journal().find(e=>e.id==='boarding').complete)
    assert.equal(q.snapshot().beat,0)
    const keepsakes=q.inventory()
    assert.match(keepsakes.find(k=>k.id==='thread').name,path==='line'?/ticket/:/rubbing/)
    const reload=open(q.snapshot())
    assert.equal(reload.signal,path)
    assert.ok(reload.answered)
    speak(reload,'ferry','call',...signal)
    assert.deepEqual(reload.inventory(),keepsakes)
    assert.equal(reload.snapshot().news,news)
    assert.match(speak(reload,'dessa','consent').text,/every household/)
  })

test('A second call recalls only the answered Dry Bell gift',()=>{
  let cup={answer:'ward'}
  const q=createDunlinQuest({saved:{...paid,knotted:true,signal:'slab',thread:true},
    drum:()=>heard,dry:()=>cup})
  const hear=()=>speak(q,'ferry','call',...signal).text
  assert.doesNotMatch(hear(),/Pip/)
  cup.encore=true
  assert.match(hear(),/Pip/)
  cup={answer:'orchard',encore:true}
  assert.match(hear(),/First leaf/)
  assert.doesNotMatch(hear(),/Pip/)
})

test('An inactive keeper, unauthorised clear or invalid chapter cannot open the signal',()=>{
  const memory=new Map()
  const cache={setItem:(k,v)=>memory.set(k,v),getItem:k=>memory.get(k)}
  const keeper=(id,dredger)=>({id,revision:1,enemies:{bellhart:{clears:1},dredger}})
  const session={},open=()=>createChapters(session,'Keeper',mastery,()=>cache)
  const a=open()
  const town=books=>{
    const wheel=createDrumQuest(books.chapter('drum'))
    return createDunlinQuest({...books.chapter('story'),drum:wheel.snapshot})
  }
  a.bind(keeper('A',{clears:1}))
  a.chapter('story').onSave({...paid,knotted:true,signal:'line',thread:true,beat:8})
  a.chapter('drum').onSave(heard)
  const q=town(open())
  assert.equal(q.snapshot().beat,0)
  assert.ok(q.answered)
  for(const key of ['freed','crossing','call','released'])assert.ok(!Object.hasOwn(JSON.parse(memory.get('haven.keeper.1.A.story')),key))
  const b=open()
  b.bind(keeper('B'))
  assert.equal(town(b).signal,null)
  b.chapter('story').onSave(q.snapshot())
  b.chapter('drum').onSave(heard)
  assert.equal(town(b).signal,null)
  assert.equal(town(b).answered,false)
  b.bind(null)
  assert.equal(town(b).signal,null)
  for(const bad of [{paid:false},{knotted:false},{signal:'other'},{version:2},{news:'false'}]){
    const broken=createDunlinQuest({saved:{...q.snapshot(),...bad},drum:()=>heard})
    assert.equal(broken.signal,null)
    assert.equal(broken.answered,false)
  }
})

test('Tavi crosses on foot only for the handline, waits for Linn and stops to talk',()=>{
  const terrain=createDunlinTerrain()
  for (const path of ['line','slab']){
    const q=createDunlinQuest({saved:{...paid,knotted:true},drum:()=>heard})
    const roster=t=>q.npcs(terrain,t,terrain.spawn)
    const actors=roster(0),tavi=actors.find(a=>a.id==='tavi')
    speak(q,'dessa',path,'set','go')
    let paused
    for(let i=1;i<=900;i++){
      if(i===216){q.talk('tavi');paused={x:tavi.x,z:tavi.z}}
      if(i===236)q.close()
      const {x,z}=tavi
      roster(i/30)
      if(i>=216 && i<236)assert.deepEqual({x:tavi.x,z:tavi.z},paused)
      assert.ok(terrain.walkable(tavi.x,tavi.z))
      assert.ok(Math.hypot(x-tavi.x,z-tavi.z)<.05)
      for(const a of actors)if(a!==tavi)
        assert.ok(Math.hypot(a.x-tavi.x,a.z-tavi.z)>1.4,a.name)
      if(Math.abs(tavi.x)<4)assert.equal(tavi.z,6.5)
    }
    const atDock=path==='line'
    assert.equal(tavi.x>12,atDock)
    const restored=createDunlinQuest({saved:q.snapshot(),drum:()=>heard})
    assert.equal(restored.npcs(terrain,30,terrain.spawn).find(a=>a.id==='tavi').x>12,atDock)
  }
})

test('Every branch fits the dialog panel with at most three unique actions and accessible timing cues',()=>{
  const base={...paid,knotted:true}
  const stages=[paid,base]
  for(const path of ['line','slab'])for(const thread of [false,true]){
    for(let beat=0;beat<4;beat++)stages.push({...base,signal:path,thread,beat})
  }
  const seen=new Set()
  for(const saved of stages)for(const actor of ['tavi','dessa','ferry','miller','pilot','passenger','board']){
    const paths=[[]]
    while(paths.length){
      const path=paths.pop()
      const q=createDunlinQuest({saved,drum:()=>heard})
      const page=speak(q,actor,...path)
      if(!page)continue
      const key=JSON.stringify([page,q.snapshot().thread,q.snapshot().signal])
      if(seen.has(key))continue
      seen.add(key)
      assert.ok(page.text.length>0&&page.text.length<=175,page.text)
      assert.ok(page.choices.length>0&&page.choices.length<=3)
      assert.equal(new Set(ids(page.choices)).size,page.choices.length)
      for(const choice of page.choices){
        assert.ok(choice.label.length>0&&choice.label.length<=40,choice.label)
        if(choice.id==='rest')assert.match(page.text,/Tap, rest, tap, tap/)
        paths.push([...path,choice.id])
      }
    }
  }
  assert.ok(seen.size>60)
})
