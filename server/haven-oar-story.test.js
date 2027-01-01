import test from 'node:test'
import assert from 'node:assert/strict'
import {createDunlinQuest} from '../game/haven/dunlinQuest.js'

const pass=Object.freeze({rank:'F',score:946700,accuracy:.9467,fullCombo:false})
const options=page=>page.choices.map(c=>c.id)
const trial=q=>q.journal().find(r=>r.id==='trial')
const brass=q=>q.inventory().find(r=>r.id==='brass')
function read(q) {
  const page=q.talk('board')
  assert.deepEqual(options(page),['trial','notice','kiln'])
  assert.match(page.choices[0].label,/All Hands/)
  const offer=q.choose('trial')
  for(const node of [page,offer]) {
    assert.ok(node.text.length<=175)
    assert.ok(node.choices.every(c=>c.label.length>0 && c.label.length<=40))
  }
  return offer
}

test('All Hands is open from the board on the first visit and preserves both old notices',()=>{
  const acts=[],saves=[]
  const q=createDunlinQuest({hunter:()=>null,onAction:(...a)=>acts.push(a),onSave:s=>saves.push(s)})
  const before=q.snapshot()
  const offer=read(q)
  assert.match(offer.text,/80% accuracy or better and HP left/)
  assert.deepEqual(options(offer),['four','go'])
  assert.equal(q.choose('five'),offer)
  assert.equal(q.choose('four'),null)
  q.choose('four')
  assert.deepEqual(acts,[['trial',{keys:4}]])
  assert.deepEqual(q.snapshot(),before)
  assert.equal(brass(q),undefined)
  assert.equal(trial(q),undefined)
  assert.equal(saves.length,0)
  q.talk('board')
  assert.match(q.choose('notice').text,/Reedwake/)
  q.choose('duel')
  assert.deepEqual(acts.at(-1),['duel'])
  q.talk('board')
  assert.match(q.choose('kiln').text,/Perrin/)
  assert.equal(q.snapshot().rumor,true)
})

test('Hob points graduates towards the board. Passing depends on the keeper, never lessons or result packets',()=>{
  let hunter=null
  const saved={version:1,lessons:15,hunter:pass,trial:true,rank:'F'}
  const q=createDunlinQuest({saved,hunter:()=>hunter})
  assert.match(q.talk('cook').text,/Hunter board/)
  assert.equal(trial(q).complete,false)
  assert.equal(q.encounter({chart:{id:'oar',keys:4,version:1},stats:{hp:100,accuracy:1},won:true}),false)
  assert.equal(brass(q),undefined)
  const before=q.snapshot()
  assert.ok(!Object.hasOwn(before,'rank')&&!Object.hasOwn(before,'hunter'))
  hunter=pass
  assert.equal(trial(q).complete,true)
  assert.match(trial(q).text,/five keys/)
  assert.match(brass(q).text,/94\.67%/)
  assert.doesNotMatch(brass(q).text,/Full combo/)
  hunter={...pass,score:1000000,accuracy:1,fullCombo:true}
  assert.match(brass(q).text,/100\.00% · Full combo/)
  assert.deepEqual(q.snapshot(),before)
  assert.deepEqual(q.rewards.map(i=>i.id),['cup'])
  assert.equal(brass(createDunlinQuest({saved:q.snapshot()})),undefined)
  assert.deepEqual(brass(createDunlinQuest({hunter:()=>hunter})),brass(q))
})

test('The unlocked center bell belongs to the current keeper even on a stale board',()=>{
  const acts=[]
  let hunter=pass
  const q=createDunlinQuest({hunter:()=>hunter,onAction:(...a)=>acts.push(a)})
  assert.deepEqual(options(read(q)),['five','four','go'])
  assert.match(q.dialogue.text,/middle lane/)
  q.choose('five')
  read(q)
  q.choose('four')
  assert.deepEqual(acts,[['trial',{keys:5}],['trial',{keys:4}]])
  for(const other of [null,{rank:'F−'},{}]){
    hunter=pass
    read(q)
    hunter=other
    assert.deepEqual(options(q.choose('five')),['four','go'])
    assert.equal(brass(q),undefined)
    assert.equal(trial(q),undefined)
    q.choose('go')
    assert.equal(acts.length,2)
  }
})
