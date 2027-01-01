import test from 'node:test'
import assert from 'node:assert/strict'
import {createDryQuest} from '../game/haven/dryQuest.js'

function visit(q,id,...choices){
  assert.ok(q.talk(id),id)
  for(const key of choices){
    assert.ok(q.dialogue.choices.some(c=>c.id===key),id+' offers '+key)
    assert.equal(q.choose(key),q.dialogue)
  }
  return q.dialogue
}
const resume=q=>createDryQuest({saved:JSON.parse(JSON.stringify(q.snapshot()))})
function cross(q){
  visit(q,'intake','fill','fill')
  visit(q,'drum','bell3','bell1','bell2')
}
function roll(q){
  visit(q,'port','fill')
  visit(q,'starboard','fill','drain')
}

test('Dry Bell provides a silent route and saves a partial call between visits',()=>{
  const q=createDryQuest()
  assert.deepEqual(q.journal(),[])
  assert.deepEqual(q.inventory(),[])
  assert.equal(q.talk('starboard'),null)
  assert.equal(q.talk('toString'),null)
  assert.equal(q.talk(['port']),null)
  assert.match(visit(q,'plate').text,/diamonds/)
  visit(q,'drum','bell3','bell1','bell2')
  assert.equal(q.visual().bridge,false)
  visit(q,'intake','fill','fill','fill')
  assert.match(q.objective,/above/)
  assert.match(visit(q,'intake','drain').text,/3 · 1 · 2/)
  visit(q,'drum','bell3','bell1','bell3')
  assert.equal(q.snapshot().strikes,'3')
  visit(q,'intake','drain','fill')
  assert.equal(q.snapshot().strikes,'')
  visit(q,'drum','bell3','bell1','go')
  const again=resume(q)
  visit(again,'drum','bell2')
  assert.equal(again.visual().bridge,true)
  visit(again,'intake')
  again.choose('drain')
  assert.equal(again.visual().load,2)
})

test('Both levers can start the turn. A wrong release can always be corrected.',()=>{
  const q=createDryQuest()
  cross(q)
  assert.equal(q.talk('altar'),null)
  assert.match(visit(q,'lintel','read').text,/sunrise/)
  visit(q,'starboard','fill','drain','fill')
  assert.equal(q.visual().turn,false)
  assert.match(visit(q,'port','fill','drain').text,/slipped/)
  assert.equal(q.visual().turn,false)
  visit(q,'port','fill')
  const again=resume(q)
  visit(again,'starboard','drain')
  visit(again,'port')
  again.choose('drain')
  assert.equal(again.visual().turn,true)
  assert.match(visit(again,'lintel').text,/underfoot/)
  assert.ok(again.journal().some(r=>r.id==='dry-chalk'))
})

test('One tap, two recipients. A preview can be changed, a gift survives revisits, each has a distinct answer',()=>{
  for(const [id,other,code,gift,reply] of [
    ['orchard','ward','221','pip','branch'],
    ['ward','orchard','122','reed','oar']
  ]){
    let saved
    const actions=[]
    const q=createDryQuest({onSave:value=>{saved=value},onAction:(...a)=>actions.push(a)})
    cross(q)
    roll(q)
    visit(q,'altar',other,'back',id)
    assert.deepEqual(q.inventory(),[])
    assert.equal(q.visual().answered,false)
    q.choose('send')
    q.choose('send')
    assert.match(q.choose('under').text,/barley/)
    assert.equal(q.visual().answered,true)
    assert.equal(actions.filter(([a])=>a==='answer').length,1)
    assert.deepEqual(actions.filter(([a])=>a==='peal'),[['peal',3],['peal',1],['peal',2]])
    const again=createDryQuest({saved})
    visit(again,'altar')
    again.choose(other)
    again.choose('send')
    assert.ok(again.inventory()[0].name.includes(gift))
    visit(again,'drum',...[...code].map(n=>'bell'+n))
    assert.ok(again.journal().at(-1).text.includes(reply))
    assert.ok(resume(again).journal().every(r=>r.complete))
    assert.equal(again.visual().bridge,true)
    assert.equal(again.visual().turn,true)
  }
})

test('Unreadable saves and unreachable states never award keepsakes or strand a keeper',()=>{
  for(const saved of [null,{}, {version:2,bridge:true},{version:1,load:'2',answer:'ward',turn:true,left:true,bridge:true,encore:true}]){
    const q=createDryQuest({saved})
    assert.equal(q.visual().answered,false)
    assert.equal(q.visual().turn,false)
    assert.equal(q.visual().bridge,false)
    cross(q)
    roll(q)
    assert.equal(q.visual().turn,true)
    const invalid=createDryQuest({saved:{...q.snapshot(),answer:'constructor',encore:true,strikes:'312'}})
    assert.deepEqual(invalid.inventory(),[])
    assert.equal(invalid.snapshot().strikes,'')
    assert.equal(invalid.snapshot().encore,false)
  }
})
