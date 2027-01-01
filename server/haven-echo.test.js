import {test} from 'node:test'
import assert from 'node:assert/strict'
import {calls,lesson} from '../game/haven/echo.js'
import {createJudge} from '../game/haven/timing.js'
import {createDunlinQuest} from '../game/haven/dunlinQuest.js'
import {handleHaven} from './haven.js'
import {campaignPlan} from '../game/haven/catalog.js'
import {createSurvey} from '../game/haven/folio.js'
import {createDunlinTerrain} from '../game/haven/dunlin.js'
import {createAlderTerrain} from '../game/haven/alder.js'

test('The four bell exercises retain their fingering when slowed and never earn a campaign score',()=>{
  assert.equal(calls.length,4)
  assert.deepEqual(lesson(0).notes.map(n=>n.time),[4000,4600,5200,5800])
  assert.equal(lesson(3).notes.filter(n=>n.stroke===0).length,2)
  for(const i of calls.keys()){
    const normal=lesson(i)
    for(const slow of [true,false]) {
      const chart=lesson(i,slow)
      assert.deepEqual(chart.notes.map(n=>n.lane),normal.notes.map(n=>n.lane))
      assert.ok(chart.duration>=normal.duration)
      assert.equal(campaignPlan({chart}),undefined)
      const play=createJudge(chart)
      for(const {lane,time} of chart.notes) {
        play.press(lane,time)
        play.release(lane,time+70)
      }
      assert.equal(play.finish().accuracy,1)
      assert.equal(createJudge(chart).finish().misses,chart.notes.length)
    }
  }
})
test('An answer needs the whistling spoon, survives revisits and cannot grant a second story credit',()=>{
  const choices=q=>q.talk('wick').choices.map(c=>c.id)
  const log=[]
  const q=createDunlinQuest({saved:{version:1,answered:true,solved:true},onAction:id=>log.push(id)})
  assert.equal(q.snapshot().answered,false)
  assert.ok(!choices(q).includes('resonator'))
  assert.ok(!q.answer())
  q.choose('resonator')
  assert.deepEqual(log,[])
  q.talk('orchard')
  q.choose('feel')
  q.talk('potter')
  q.choose('solve')
  assert.ok(choices(q).includes('resonator'))
  q.choose('resonator')
  assert.deepEqual(log,['resonator'])
  assert.equal(q.answer(),true)
  assert.equal(q.answer(),false)
  const reloaded=createDunlinQuest({saved:q.snapshot()})
  assert.equal(reloaded.journal().find(r=>r.id==='echo').complete,true)
  assert.equal(reloaded.snapshot().freed,false)
  assert.equal(reloaded.inventory().filter(item=>item.id==='spoon').length,1)
})
test('Atlas puts the underground chamber at the alder while preserving nearby discoveries',()=>{
  const terrains={dunlin:createDunlinTerrain(),alder:createAlderTerrain()}
  const s=createSurvey(terrains)
  const tree=terrains.dunlin.landmarks.find(l=>l.id==='wick')
  s.visit('dunlin',tree.x,tree.z)
  const before=s.snapshot()
  s.visit('resonator',0,3)
  assert.deepEqual(s.snapshot(),before)
  const view=s.read('dunlin')
  assert.equal(view.here.room,'resonator')
  assert.equal(view.here.x,view.X(tree.x))
  assert.equal(view.here.y,view.Y(tree.z))
})
test('Room service checks the chamber footprint and strips story state from presence',()=>{
  const p={world:'haven'},received=[]
  const socket={serializeAttachment:()=>{}},peer={deserializeAttachment:()=>({world:'haven'})}
  const pose={type:'haven',op:'travel',x:0,z:3.5,speed:2,yaw:0,weapon:'hammer',zone:'resonator'}
  for(const changes of [{x:5},{x:3.1,z:4.4},{zone:'__proto__'},{zone:'constructor'},{answered:true}])
    handleHaven(socket,p,peer,{...pose,...changes},100,(_,packet)=>received.push(packet))
  assert.deepEqual(received,[pose])
})
