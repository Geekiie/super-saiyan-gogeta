import test from 'node:test'
import assert from 'node:assert/strict'
import {handleHaven} from './haven.js'
import {createChapters} from '../game/haven/chapters.js'
import {createDryTerrain} from '../game/haven/dry.js'
import {createDryQuest} from '../game/haven/dryQuest.js'
import {createTravel} from '../game/haven/dunlinTravel.js'
import {createRoute} from '../game/haven/wayfinding.js'

test('Dry Bell relay sends deck positions without puzzle state, each keeper sees only the floors they opened',()=>{
  const actor={world:'haven'},socket={serializeAttachment:p=>Object.assign(actor,p)}
  const peer={deserializeAttachment:()=>({world:'haven'})}
  let now=0
  function relay(x,z){
    const pose={type:'haven',op:'travel',zone:'dry',x,z,speed:0,yaw:0,weapon:'hammer'}
    const sent=[]
    handleHaven(socket,actor,peer,{...pose,bridge:true,turn:true,answer:'orchard',y:999},now+=100,
      (to,msg)=>{assert.equal(to,peer);sent.push(msg)})
    if(sent.length)assert.deepEqual(sent,[pose])
    return sent[0]
  }
  // Water on both sides of the chain, parked buckets, stair rail and lift wall.
  for(const [x,z] of [[-2,-4],[2,-4],[-5,-13],[5,-13],[1.9,-19],[2,16],[0,-28],[0,NaN],['0',2]]){
    assert.equal(relay(x,z),undefined)
  }
  const deck=createDryTerrain()
  for(const [bridge,turn] of [[false,false],[false,true],[true,false],[true,true]]){
    deck.latches(bridge,turn)
    for(const [x,z,visible] of [[0,-4,bridge],[-4,-13,bridge],[4,-13,bridge],[0,-15.7,bridge],
        [0,-19,bridge&&turn],[4,-24,bridge&&turn],[-14,1,true],[14,1,true],[0,16,true]]){
      const guest=createTravel(deck),packet=relay(x,z)
      assert.ok(packet)
      assert.equal(guest.receive(packet),visible,'guest at '+x+','+z+' with gates '+bridge+','+turn)
      if(visible)assert.equal(guest.partner.y,deck.ground(x,z))
      else assert.equal(guest.partner,null)
    }
  }
})

test('Closed gates stop a sprint through a dropped frame and reject stale positions on load',()=>{
  const deck=createDryTerrain()
  for(const [bridge,edge,x,z] of [[false,.43,4,-13],[true,-16.28,0,-26]]){
    deck.latches(bridge,false)
    const travel=createTravel(deck,{spawn:{x,z}})
    assert.equal(travel.player.z,deck.spawn.z)
    for(let i=0;i<30;i++)travel.step(.25,{down:-1,run:true})
    assert.ok(travel.player.z>=edge&&travel.player.z<edge+.03)
    assert.equal(travel.player.speed,0)
    assert.equal(travel.teleport(x,z),false)
  }
})

test('Two keepers can resume on the casting, make separate decisions and reunite at the lift',()=>{
  const saves=new Map()
  const storage={getItem:key=>saves.get(key)??null,setItem:(key,value)=>saves.set(key,value)}
  function load(name,spawn){
    const books=createChapters({},name,null,()=>storage)
    const q=createDryQuest(books.chapter('dry')),deck=createDryTerrain()
    function sync(){
      const {bridge,turn}=q.visual()
      deck.latches(bridge,turn)
    }
    sync()
    const travel=createTravel(deck,{spawn}),p=travel.player
    function visit(id,...choices){
      const dest=deck.landmarks.find(mark=>mark.id===id)
      const path=createRoute(deck,p,dest)
      for(let i=0;i<1200;i++){
        const input=path.input(p)
        if(!input)break
        const y=p.y
        travel.step(1/60,input)
        assert.ok(deck.walkable(p.x,p.z)&&Math.abs(y-p.y)<.05)
      }
      assert.ok(!path.failed&&Math.hypot(p.x-dest.x,p.z-dest.z)<.1,'Could not reach '+id)
      assert.equal(travel.closest()?.id,id)
      if(id==='exit')return
      assert.ok(q.talk(id))
      for(const key of choices){
        assert.ok(q.dialogue.choices.some(c=>c.id===key),id+' offers '+key)
        q.choose(key)
      }
      q.close()
      sync()
    }
    return {visit,q,p,travel}
  }
  const pair=[]
  for(const [name,answer,reply] of [['Alder','orchard','221'],['Skerry','ward','122']]){
    const first=load(name)
    assert.equal(first.travel.teleport(4,-13),false)
    first.visit('plate')
    first.visit('intake','fill','fill')
    first.visit('drum','bell3','bell1','bell2')
    first.visit('lintel','read')
    first.visit('port','fill')
    const second=load(name,first.p)
    assert.deepEqual(second.p,{...first.p,speed:0})
    assert.equal(second.travel.teleport(0,-26),false)
    second.visit('starboard','fill','drain')
    second.visit('altar',answer,'send')
    assert.equal(second.p.y,2)
    const last=load(name)
    last.visit('altar')
    assert.equal(last.q.snapshot().answer,answer)
    last.visit('drum',...[...reply].map(n=>'bell'+n))
    last.visit('exit')
    assert.ok(last.q.journal().every(entry=>entry.complete))
    pair.push(last.travel)
  }
  const [a,b]=pair
  assert.ok(a.receive(b.player)&&b.receive(a.player))
  assert.equal(a.partner.z,b.player.z)
  assert.equal(b.partner.z,a.player.z)
  assert.deepEqual(load('Alder').q.inventory().map(item=>item.id),['dry-orchard'])
  assert.deepEqual(load('Skerry').q.inventory().map(item=>item.id),['dry-ward'])
})
