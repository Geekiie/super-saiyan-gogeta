import test from 'node:test'
import assert from 'node:assert/strict'
import {createSurvey,paintSurvey} from '../game/haven/folio.js'
import {createDunlinTerrain} from '../game/haven/dunlin.js'
import {createAlderTerrain} from '../game/haven/alder.js'

const terrain={dunlin:createDunlinTerrain(),alder:createAlderTerrain()}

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
  const atlas=createSurvey(terrain)
  for(const [zone,t] of Object.entries(terrain)) {
    for(const {x,z} of t.landmarks)atlas.visit(zone,x,z)
    const page=atlas.read(zone)
    assert.deepEqual(page.landmarks.map(p=>p.id),t.landmarks.map(p=>p.id))
    assert(!page.landmarks.some(p=>!p.name))
  }
  const json=JSON.stringify(atlas.snapshot())
  assert(json.length<1900)
  assert(!json.includes('mill'))
  assert(!json.includes('keeper'))
  const reloaded=createSurvey(terrain,{saved:JSON.parse(json)})
  assert.deepEqual(reloaded.visited,['dunlin','alder'])
  for(const [zone,t] of Object.entries(terrain)){
    const first=atlas.read(zone),second=reloaded.read(zone)
    assert.equal(second.here,null)
    assert.deepEqual(first.strokes,second.strokes)
    assert.deepEqual(first.landmarks,second.landmarks)
    assert.deepEqual(paintSurvey(second,t),paintSurvey(first,t))
  }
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
