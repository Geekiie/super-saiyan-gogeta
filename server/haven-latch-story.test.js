import test from 'node:test'
import assert from 'node:assert/strict'
import {createLatchQuest,tideAt} from '../game/haven/latchQuest.js'
import {createLatchTerrain} from '../game/haven/latchSurvey.js'
import {createTravel} from '../game/haven/dunlinTravel.js'
import {createChapters} from '../game/haven/chapters.js'
import * as mastery from '../game/haven/mastery.js'

const options=q=>q.dialogue.choices.map(c=>c.id)
function visit(q,id,...choices) {
  assert.ok(q.talk(id),id)
  for(const key of choices) {
    assert.ok(options(q).includes(key),key+' offered by '+id)
    assert.equal(q.choose(key),q.dialogue)
  }
  return q.dialogue
}
const resume=q=>createLatchQuest({saved:JSON.parse(JSON.stringify(q.snapshot()))})

test('Latch tide repeats smoothly on the shared clock without writing to the personal journal',()=>{
  const q=createLatchQuest({onSave:()=>assert.fail('A change of tide is not a choice')})
  for(const seconds of [-75,0,75,7500]){
    assert.equal(tideAt(seconds),0)
    assert.equal(tideAt(seconds+37.5),1)
  }
  for(let i=-10;i<=750;i++){
    const n=i/10,t=tideAt(n)
    assert.ok(t>=0&&t<=1)
    assert.ok(Math.abs(tideAt(n+75)-t)<1e-12)
    assert.ok(Math.abs(tideAt(n+.1)-t)<.0042)
    q.updateTide(t)
    assert.deepEqual(q.visual(),{trailVisible:t<=.43,pennant:0})
  }
  assert.deepEqual(q.inventory(),[])
  assert.deepEqual(q.journal(),[])
})

test('Finch and Sivi face the keeper, work between visits and leave all other interactions reachable',()=>{
  const t=createLatchTerrain(),travel=createTravel(t),q=createLatchQuest()
  const cast=()=>q.npcs(t,0,travel.player)
  assert.deepEqual(cast().map(p=>[p.id,p.name,p.action]),[['finch','Finch','work'],['dyer','Sivi','fold']])
  for(const mark of t.landmarks){
    assert.ok(travel.teleport(mark.x,mark.z),mark.id)
    const nearest=travel.closest(cast(),2.16)??travel.closest(t.landmarks,2.04)
    assert.equal(nearest.id,mark.id)
    if(mark.id==='exit')continue
    const d=q.talk(nearest.id)
    assert.ok(d.speaker && d.role && d.text)
    assert.equal(d.id,mark.id)
    if(mark.id==='finch'||mark.id==='dyer'){
      assert.ok(travel.teleport(mark.x-1,mark.z))
      const npc=cast().find(p=>p.id===mark.id)
      assert.equal(npc.action,'talk')
      assert.equal(npc.yaw,-Math.PI/2)
      assert.equal(npc.y,t.ground(mark.x,mark.z))
    }
    assert.equal(q.choose('go'),null)
    assert.equal(q.dialogue,null)
    assert.ok(cast().every(p=>p.action!=='talk'))
  }
  assert.deepEqual(q.npcs({landmarks:[]},0),[])
})

test('The current tide controls the reflection at the instant of reading, and Finch gives a tactile route at any tide',()=>{
  const q=createLatchQuest()
  q.updateTide(.43)
  assert.match(visit(q,'arch').text,/ebb/)
  q.updateTide(.43001)
  assert.match(q.choose('study').text,/Finch/)
  assert.equal(q.snapshot().east,false)
  q.updateTide(.43)
  assert.match(q.choose('study').text,/EAST/)
  assert.equal(q.snapshot().east,true)
  for(const height of [0,.43,.8,1]){
    const f=createLatchQuest()
    f.updateTide(height)
    assert.match(visit(f,'finch','trace').text,/E. A. S. T./)
    assert.deepEqual(f.snapshot(),q.snapshot())
    const reloaded=resume(f)
    reloaded.updateTide(1)
    assert.equal(reloaded.visual().trailVisible,true)
    assert.match(visit(reloaded,'arch').text,/under water/)
    assert.match(reloaded.objective,/east, then north/)
  }
})

test('Both homecomings require the right call, permit a change of mind and persist distinct consequences',()=>{
  const memories=[]
  for(const [choice,n,other] of [['crimson',2,'gold'],['gold',1,'crimson']]){
    const events=[],saves=[]
    const q=createLatchQuest({onSave:(s,event)=>saves.push({s,event}),onAction:op=>events.push(op)})
    q.updateTide(1)
    assert.match(visit(q,'dyer','square').text,/sister/)
    assert.match(visit(q,'finch','coat').text,/ironed/)
    assert.match(visit(q,'gantry','floats').text,/Thimble, two then one/)
    assert.match(q.journal()[1].text,/Wren, three together/)
    assert.deepEqual(optionsAfter(q,'loft'),['go'])
    assert.match(visit(q,'ledge','listen').text,/Two close knocks, a pause, then one/)
    q.choose('listen')
    assert.deepEqual(events,['thimble'])
    visit(q,'ledge','listen')
    assert.deepEqual(events,['thimble','thimble'])
    assert.match(visit(q,'loft','gudgeon','wren').text,/Wrong spacing/)
    assert.match(q.dialogue.choices[1].label,/Two, then one/)
    assert.equal(q.visual().pennant,0)
    assert.match(visit(q,'loft','thimble',other,'back',choice).text,/baby|child/)
    assert.equal(q.visual().pennant,0)
    assert.deepEqual(q.inventory(),[])
    assert.deepEqual(optionsAfter(resume(q),'loft'),['gold','crimson','go'])
    const landed=q.choose('hoist')
    assert.match(landed.text,n===1?/carpet/:/heel/)
    assert.deepEqual(q.visual(),{trailVisible:true,pennant:n})
    assert.deepEqual(saves.map(e=>e.event.choice),['square','floats','listen','thimble','hoist'])
    assert.equal(saves[0].s.pennant,0)
    assert.equal(saves.at(-1).s.pennant,n)
    assert.equal(saves.at(-1).event.id,'loft')
    const done=resume(q)
    assert.ok(done.journal().every(row=>row.complete))
    assert.equal(done.inventory().length,1)
    assert.match(done.inventory()[0].name,new RegExp(choice))
    assert.equal(done.visual().pennant,n)
    assert.deepEqual(optionsAfter(done,'loft'),['go'])
    done.choose(other)
    done.choose('hoist')
    assert.equal(done.visual().pennant,n)
    assert.match(done.objective,/Dunlin/)
    memories.push([visit(done,'finch').text,visit(done,'dyer').text,done.journal()[0].text,done.inventory()[0].text])
  }
  memories[0].forEach((s,i)=>assert.notEqual(s,memories[1][i]))
})
function optionsAfter(q,id){visit(q,id);return options(q)}

test('A curious keeper can follow the footprints first, leave by skiff and return from a saved book',()=>{
  const store=new Map()
  const disk=()=>({getItem:key=>store.get(key)??null,setItem:(k,v)=>store.set(k,v)})
  const book=()=>createChapters({journey:{}},'Tavi',mastery,disk)
  const events=[]
  const q=createLatchQuest({...book().chapter('latch'),onAction:action=>events.push(action)})
  visit(q,'skiff','sail')
  assert.equal(q.dialogue,null)
  assert.equal(q.choose('sail'),null)
  assert.equal(store.size,0)
  visit(q,'ledge','listen')
  visit(q,'skiff','sail')
  assert.deepEqual(events,['skiff','thimble','skiff'])
  const restored=createLatchQuest(book().chapter('latch'))
  assert.equal(restored.snapshot().heard,true)
  assert.match(restored.objective,/signal loft/)
  assert.match(visit(restored,'loft').text,/gantry/)
  assert.equal(restored.dialogue.choices[1].label,'Thimble')
  visit(restored,'loft','thimble','gold','hoist')
  assert.equal(store.size,1)
  const books=book()
  const guest=createLatchQuest(books.chapter('latch'))
  assert.equal(guest.visual().pennant,1)
  books.bind({id:'Tavi',revision:1})
  const signedIn=createLatchQuest(books.chapter('latch'))
  assert.equal(signedIn.visual().pennant,0)
  assert.deepEqual(signedIn.inventory(),[])
  assert.deepEqual(signedIn.journal(),[])
  assert.equal(books.chapter('story').saved.freed,false)
})

test('A stale dialogue cannot hoist a flag, launch a skiff or grant a keepsake',()=>{
  const q=createLatchQuest({onAction:()=>assert.fail('Unexpected travel or sound')})
  const clean=q.snapshot()
  for(const saved of [null,{},[],{version:2,heard:true,identified:true,pennant:1},
    {version:1,east:1,register:'yes',family:['bad'],heard:1,identified:true,pennant:2}]){
    assert.deepEqual(createLatchQuest({saved}).snapshot(),clean)
  }
  for(const code of ['gold','1',true,3,null,{},'__proto__']){
    const loaded=createLatchQuest({saved:{version:1,heard:true,identified:true,pennant:code}})
    assert.equal(loaded.visual().pennant,0)
    assert.deepEqual(loaded.inventory(),[])
  }
  for(const key of ['__proto__','constructor','exit',''])assert.equal(q.talk(key),null)
  visit(q,'skiff')
  visit(q,'loft').choices.push({id:'sail',label:'Go'})
  q.choose('sail')
  q.choose('hoist')
  q.snapshot().pennant=1
  q.visual().pennant=1
  assert.deepEqual(q.snapshot(),clean)
  assert.deepEqual(q.inventory(),[])
})
