import test from 'node:test'
import assert from 'node:assert/strict'
import {createSurvey,paintSurvey} from '../game/haven/folio.js'
import {createDunlinTerrain} from '../game/haven/dunlin.js'
import {createAlderTerrain} from '../game/haven/alder.js'
import {createLatchTerrain} from '../game/haven/latchSurvey.js'

const terrain={dunlin:createDunlinTerrain(),alder:createAlderTerrain()}
const harbor=createLatchTerrain()
const coast={...terrain,latch:harbor}

test('atlas reveals just the district and ground visited by this keeper',()=>{
  const saves=[]
  const atlas=createSurvey(terrain,{onSave:s=>saves.push(s)})
  assert.deepEqual(atlas.visited,[])
  assert.equal(atlas.read('dunlin'),null)
  const {x,z}=terrain.dunlin.spawn
  assert.equal(atlas.visit('dunlin',x,z),true)
  assert.deepEqual(atlas.visited,['dunlin'])
  assert.equal(atlas.read('alder'),null)
  const page=atlas.read('dunlin')
  const here=page.landmarks.map(p=>p.id)
  assert(here.includes('market'))
  assert(!here.includes('mill'))
  assert(!here.includes('tower'))
  const {wash}=paintSurvey(page,terrain.dunlin)
  assert.equal(wash[page.Y(z)*page.width+page.X(x)],255)
  assert.equal(wash[page.Y(-6)*page.width+page.X(14)],0)
  assert(wash.some(alpha=>alpha>0&&alpha<255))
  assert.equal(atlas.visit('dunlin',x+.4,z),false)
  assert.equal(atlas.read('dunlin').here.x,page.X(x+.4))
  assert.equal(atlas.visit('dunlin',x+1,z),true)
  assert.equal(atlas.visit('dunlin',x,z),false)
  assert.equal(saves.length,2)
  assert.equal(createSurvey(terrain,{saved:saves[0]}).read('dunlin').strokes.length,1)
})

test('ink persists in a fixed size survey with no stored names, positions or room history',()=>{
  const atlas=createSurvey(coast)
  for(const [zone,t] of Object.entries(coast)) {
    for(const {x,z} of t.landmarks)atlas.visit(zone,x,z)
    const page=atlas.read(zone)
    assert.deepEqual(page.landmarks.map(p=>p.id),t.landmarks.map(p=>p.id))
    assert(!page.landmarks.some(p=>!p.name))
  }
  const json=JSON.stringify(atlas.snapshot())
  // One bit per square metre, six per character, plus the field keys.
  const cap=Object.keys(coast).reduce((total,id)=>{
    const page=atlas.read(id)
    return total+Math.ceil(page.width*page.height/16/6)
  },64)
  assert(json.length<=cap)
  assert(cap<2700)
  assert(!json.includes('mill'))
  assert(!json.includes('keeper'))
  const reloaded=createSurvey(coast,{saved:JSON.parse(json)})
  assert.deepEqual(reloaded.visited,['dunlin','alder','latch'])
  for(const [zone,t] of Object.entries(coast)){
    const first=atlas.read(zone),second=reloaded.read(zone)
    assert.equal(second.here,null)
    assert.deepEqual(first.strokes,second.strokes)
    assert.deepEqual(first.landmarks,second.landmarks)
    assert.deepEqual(paintSurvey(second,t),paintSurvey(first,t))
  }
})

test('salt road opens on first visit, and leaves both original district saves byte-for-byte intact',()=>{
  const old=createSurvey(terrain)
  old.visit('dunlin',27,-10)
  old.visit('alder',-8,24)
  const saved=old.snapshot()
  const map=createSurvey(coast,{saved})
  assert.deepEqual(map.visited,['dunlin','alder'])
  assert.equal(map.read('latch'),null)
  assert.deepEqual(map.snapshot(),saved)
  map.visit('latch',harbor.spawn.x,harbor.spawn.z)
  assert.deepEqual(map.read('latch').landmarks.map(m=>m.id),['exit'])
  assert.equal(map.read('alder').here,null)
  assert.deepEqual(map.snapshot(),{...saved,latch:map.snapshot().latch})
  const partial=createSurvey(terrain,{saved:map.snapshot()})
  assert.equal(partial.read('latch'),null)
  assert.equal(partial.visit('latch',-26,9),false)
  assert.deepEqual(partial.visited,['dunlin','alder'])
  partial.visit('alder',-7,24)
  assert.equal(partial.snapshot().latch,map.snapshot().latch)
})

test('the old bridge reveals no hidden landing across the water',()=>{
  const map=createSurvey(coast)
  const see=id=>map.read('latch').landmarks.some(p=>p.id===id)
  map.visit('latch',0,-6)
  assert(see('arch'))
  assert(!see('ledge'))
  const page=map.read('latch')
  const first=paintSurvey(page,harbor)
  const trail=page.Y(-3.5)*page.width+page.X(6)
  const rails=page.Y(-3.5)*page.width+page.X(0)
  assert(first.wash[trail]>0)
  assert.notEqual(first.art[trail],first.art[rails])
  map.visit('latch',6,-3.5)
  const path=paintSurvey(map.read('latch'),harbor)
  assert.notEqual(first.art[trail],path.art[trail])
  assert(!see('ledge'))
  map.visit('latch',8,-10.5)
  assert(see('ledge'))
  const restored=createSurvey(coast,{saved:map.snapshot()})
  assert(restored.read('latch').landmarks.some(p=>p.id==='ledge'))
})

test('indoors keeper marker follows the threshold and never appears in both districts',()=>{
  const atlas=createSurvey(terrain)
  atlas.visit('alder',-8,24)
  for(const room of ['tavern','mill']){
    atlas.visit(room,0,0)
    assert.equal(atlas.current,'dunlin')
    assert.equal(atlas.read('alder').here,null)
    const page=atlas.read('dunlin')
    const door=page.landmarks.find(p=>p.id===room)
    assert.deepEqual(page.here,{x:door.x,y:door.y,room})
  }
  atlas.visit('alder',-8,24)
  assert.equal(atlas.current,'alder')
  assert.equal(atlas.read('dunlin').here,null)
})

test('invalid data and worlds cannot reveal unrelated areas or move the keeper',()=>{
  for(const saved of [
    null,{version:2,alder:'y'}, {version:1,alder:'?#',dunlin:'b'.repeat(50000)},
    {version:1,alder:false,dunlin:[]}
  ]){
    const atlas=createSurvey(terrain,{saved})
    for(const args of [['__proto__',0,0],['other',0,0],['alder',NaN,0],
      ['dunlin',1,Infinity],['dunlin',10000,20],['alder',0,-800]])
      assert.equal(atlas.visit(...args),false)
    assert.deepEqual(atlas.snapshot(),{version:1})
    assert.equal(atlas.current,undefined)
    assert.equal(atlas.read('toString'),null)
  }
})

test('each stroke can be recovered regardless of bit packing boundaries',()=>{
  const atlas=createSurvey(terrain)
  for(let x=-28;x<=28;x++)for(let z=-16;z<=16;z+=2)atlas.visit('dunlin',x,z)
  const copy=createSurvey(terrain,{saved:atlas.snapshot()})
  assert.equal(copy.read('dunlin').strokes.length,57*17)
  assert.deepEqual(copy.read('dunlin').strokes,atlas.read('dunlin').strokes)
})
