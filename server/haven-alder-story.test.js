import test from 'node:test'
import assert from 'node:assert/strict'
import {createAlderQuest} from '../game/haven/alderQuest.js'
import {createAlderTerrain} from '../game/haven/alder.js'
import {createTravel} from '../game/haven/dunlinTravel.js'
import {createDunlinQuest} from '../game/haven/dunlinQuest.js'

const keys=['stone','water','spark']
const call=['stone','spark','spark','water']
const ids=items=>items.map(item=>item.id)
const restore=q=>createAlderQuest({saved:JSON.parse(JSON.stringify(q.snapshot()))})
function visit(q,id,...choices) {
  assert.ok(q.talk(id),id)
  for (const choice of choices) {
    assert.ok(ids(q.dialogue.choices).includes(choice),id+' should offer '+choice)
    assert.equal(q.choose(choice),q.dialogue)
  }
  return q.dialogue
}

test('Alder Run • every fixture can be reached and Eda keeps working between visits',()=>{
  const terrain=createAlderTerrain(),actor=createTravel(terrain),q=createAlderQuest()
  const {player}=actor
  for (const {id,x,z} of terrain.landmarks) {
    assert.ok(actor.teleport(x,z))
    const npcs=q.npcs(terrain,1,player)
    assert.deepEqual(ids(npcs),['eda'])
    const near=actor.closest(npcs,2.16)??actor.closest(terrain.landmarks,2.04)
    assert.equal(near.id,id)
    if (id!=='exit') {
      const d=q.talk(id)
      assert.equal(d.id,id)
      assert.ok(d.speaker && d.role && d.text)
      assert.equal(q.choose('go'),null)
    } else assert.equal(q.talk('exit'),null)
  }
  const eda=terrain.landmarks.find(p=>p.id==='eda')
  assert.ok(actor.teleport(eda.x+1,eda.z))
  const at=t=>q.npcs(terrain,t,player)[0]
  assert.equal(at(3).action,'work')
  assert.equal(at(15).action,'offer')
  assert.equal(at(15).y,terrain.ground(eda.x,eda.z))
  q.talk('eda')
  assert.equal(at(15).action,'talk')
  assert.equal(at(60).yaw,Math.PI/2)
  q.close()
  assert.equal(at(60).action,'work')
  assert.deepEqual(q.npcs({landmarks:[]},0,player),[])
})

test('Alder Run • both clue orders give readable answers, with no compulsory briefing or audio',()=>{
  for (const reverse of [false,true]) {
    let q=createAlderQuest()
    assert.match(q.objective,/Eda/)
    if (!reverse) {
      assert.match(visit(q,'eda','sieve').text,/Four knocks/)
      assert.match(q.objective,/cold kiln/)
    }
    const clues=[['kiln','brush',/Stone.*Spark/],['spoons','lift',/Spark.*Water/]]
    if (reverse) clues.reverse()
    for (let i=0;i<2;i++) {
      const [id,action,hint]=clues[i]
      assert.match(visit(q,id,action).text,hint)
      q=restore(q)
      assert.equal(q.dialogue,null)
      assert.match(q.journal().find(e=>e.id==='burners').text,hint)
      if (i===0) assert.match(q.objective,reverse?/cold kiln/:/alder/)
    }
    assert.match(q.objective,/siphon/)
    assert.match(visit(q,'sluice').text,/Stone, Spark, Spark, Water/)
    assert.match(visit(q,'sluice',...call).text,/grate drops/)
    assert.equal(q.siphon,true)
    assert.equal(restore(q).siphon,true)
    assert.match(q.objective,/Vey/)
    assert.equal(q.journal().find(e=>e.id==='burners').complete,true)
  }
})

test('Alder Run • only the right call opens the grate across all 81 possible four-stroke phrases',()=>{
  let correct=0
  for (let phrase=0;phrase<81;phrase++) {
    const taps=[],saved=[]
    const q=createAlderQuest({ring:n=>taps.push(n),onSave:s=>saved.push(s)})
    q.talk('sluice')
    for (let i=0;i<4;i++) {
      const n=Math.floor(phrase/3**i)%3
      assert.equal(q.siphon,false)
      assert.deepEqual(ids(q.dialogue.choices).slice(0,4),[...keys,'go'])
      assert.match(q.choose(keys[n]).text,new RegExp(keys[n],'i'))
      assert.equal(taps[i],n+1)
    }
    const exact=taps.join('')==='1332'
    if (exact) correct++
    assert.equal(q.siphon,exact)
    assert.equal(saved.length,exact?2:1)
    if (!exact) {
      assert.match(q.dialogue.text,/slips/)
      for (const hit of call) q.choose(hit)
      assert.equal(q.siphon,true)
    }
    // Free play is still available. No duplicate saves or accidental relock.
    for (const hit of [...keys,...call]) q.choose(hit)
    assert.equal(q.siphon,true)
    assert.equal(saved.length,2)
    assert.equal(taps.length,exact?11:15)
  }
  assert.equal(correct,1)
})

test('Alder Run • interrupted strikes cannot carry into a different interaction or install',()=>{
  const taps=[]
  let q=createAlderQuest({ring:n=>taps.push(n)})
  visit(q,'sluice',...call.slice(0,3),'clear','water')
  assert.equal(q.siphon,false)
  assert.deepEqual(taps,[1,3,3,2])
  for (const stop of ['close','switch','reload']) {
    visit(q,'sluice',...call.slice(0,3))
    if (stop==='close') q.close()
    if (stop==='switch') q.talk('eyrie')
    if (stop==='reload') q=restore(q)
    assert.equal(q.choose('water'),q.dialogue)
    assert.equal(q.siphon,false)
    visit(q,'sluice','water')
    assert.equal(q.siphon,false)
  }
  q.close()
  assert.equal(q.choose('stone'),null)
  assert.equal(q.talk('__proto__'),null)
  assert.equal(q.talk('constructor'),null)
  assert.equal(q.talk('dog'),null)
})

test('Alder Run • the blue letter gives a third order, optional family history and a keepsake',()=>{
  const q=createAlderQuest()
  assert.equal(ids(visit(q,'eyrie').choices).includes('stew'),false)
  visit(q,'sluice',...call)
  assert.deepEqual(ids(visit(q,'eyrie').choices),['stew','pie','go'])
  q.choose('bread')
  assert.equal(q.snapshot().order,null)
  assert.match(visit(q,'seam','read').text,/Mara.*Iven/)
  assert.match(visit(q,'eda','father').text,/father/)
  const next=restore(q)
  assert.deepEqual(ids(next.inventory()),['blue-letter'])
  assert.match(visit(next,'eyrie','bread').text,/second face/)
  assert.match(next.objective,/Eda/)
  const terrain=createAlderTerrain()
  assert.equal(next.npcs(terrain,1)[0].action,'offer')
  visit(next,'eda','serve','go')
  assert.equal(next.npcs(terrain,1)[0].action,'work')
  const complete=restore(next)
  assert.deepEqual(ids(complete.inventory()),['blue-letter','kiln-token'])
  assert.match(complete.inventory()[1].text,/salt bread/)
  assert.match(complete.objective,/Dunlin/)
  assert.equal(complete.journal().length,3)
  assert.ok(complete.journal().every(row=>row.complete))
  assert.deepEqual(ids(visit(complete,'eda').choices),['father','go'])
  assert.match(complete.choose('father').text,/next basket/)
})

test('Alder Run • independent progress, one token, stable supper order and no Dunlin key collisions',()=>{
  const dunlin=createDunlinQuest()
  visit(dunlin,'wick','spoons')
  visit(dunlin,'orchard','feel')
  visit(dunlin,'potter','solve')
  const other=createAlderQuest()
  for (const [order,dish] of [['stew','smoked eel stew'],['pie','winter pear pie']]) {
    const events=[]
    const q=createAlderQuest({onSave:(s,e)=>events.push([s,e])})
    visit(q,'sluice',...call)
    visit(q,'eyrie',order)
    assert.equal(q.choose('pie'),q.dialogue)
    assert.equal(q.snapshot().order,order)
    visit(q,'eda','serve','go')
    visit(q,'seam','read','go')
    visit(q,'seam','read','go')
    assert.equal(events.length,5)
    assert.deepEqual(events.map(([,e])=>e.choice),['stone','water',order,'serve','read'])
    assert.equal(events[0][0].siphon,false)
    assert.equal(restore(q).snapshot().order,order)
    assert.ok(q.inventory().find(row=>row.id==='kiln-token').text.includes(dish))
    const combined=[...q.inventory(),...q.journal(),...dunlin.journal(),...dunlin.inventory()]
    assert.equal(new Set(ids(combined)).size,combined.length)
    assert.equal(other.siphon,false)
    assert.deepEqual(other.journal(),[])
    assert.deepEqual(other.inventory(),[])
  }
})

test('Alder Run • local saves reject invalid flags, future versions, stale UI and impossible rewards',()=>{
  const initial=createAlderQuest().snapshot()
  for (const saved of [null,[],{version:2,siphon:true},{version:1,kiln:1,siphon:'yes',order:'pie',served:true}])
    assert.deepEqual(createAlderQuest({saved}).snapshot(),initial)
  for (const order of ['bread','__proto__',true,null]) {
    const q=createAlderQuest({saved:{version:1,siphon:true,order,served:true}})
    assert.deepEqual(q.inventory(),[])
    assert.equal(q.order,null)
    assert.equal(q.served,false)
    const page=q.talk('kiln')
    page.choices.push({id:'serve',label:'Invalid reward'})
    q.choose('serve')
    q.snapshot().served=true
    assert.equal(q.snapshot().served,false)
  }
})
