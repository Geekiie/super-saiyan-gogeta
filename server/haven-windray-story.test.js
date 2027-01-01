import test from 'node:test'
import assert from 'node:assert/strict'
import {createChapters} from '../game/haven/chapters.js'
import {createLatchQuest} from '../game/haven/latchQuest.js'
import * as mastery from '../game/haven/mastery.js'
import * as timing from '../game/haven/timing.js'
import * as quantum from '../game/haven/quantum.js'
import {chart} from '../game/haven/windray.js'
import {chart as bellhart} from '../game/haven/bellhart.js'
import {campaignPlan,windray} from '../game/haven/catalog.js'

const modules={'haven/windray.js':{chart},'haven/timing.js':timing,'haven/quantum.js':quantum}
const qualify=result=>campaignPlan(result,windray,modules) && mastery.advance(null,result,windray)
const signed=(revision,windray,id='K')=>({id,revision,enemies:{windray}})
const bookKey='haven.keeper.1.K.latch'
function device() {
  const disk=new Map()
  const storage={getItem:key=>disk.get(key)??null,setItem:(k,v)=>disk.set(k,v)}
  const open=(session={},name='Ivy')=>createChapters(session,name,mastery,()=>storage)
  return {open,disk,storage}
}
const coast=books=>createLatchQuest({...books.chapter('latch'),qualify})
const submit=(books,q,result)=>books.encounter(q,{chapterOwner:books.owner,...result})
function welcome(q,colour) {
  q.talk('ledge')
  q.choose('listen')
  q.talk('loft')
  for(const choice of ['thimble',colour,'hoist'])q.choose(choice)
  q.close()
}
function play(part,{late=0,drop=false}={}) {
  const judge=timing.createJudge(part)
  const edges=part.notes.slice(drop?1:0).flatMap(({time,end,lane},i)=>{
    const delay=i<late*part.notes.length?72:0
    return [[time+delay,lane,true],[(end??time+20)+delay,lane,false]]
  })
  for(const [time,lane,down] of edges.sort((a,b)=>a[0]-b[0])){
    if(down)judge.press(lane,time)
    else judge.release(lane,time)
  }
  const stats=judge.finish()
  return {chart:part,stats,won:stats.hp>0 && stats.stamina===0,contribution:Math.min(1.25,judge.work/judge.staminaTarget)}
}
const solo=play(chart)
const hammers=quantum.arrange(chart,{weapon:'hammer',seed:212})
const assisted=play(hammers,{late:.7})
const knives=play(quantum.arrange(chart,{weapon:'daggers',seed:0xffffffff}))
const uneven=play(hammers,{drop:true})
const part=({chart,stats,contribution})=>({weapon:chart.weapon,fullCombo:stats.fullCombo,contribution})
function paired(a,b) {
  const victory=a.contribution+b.contribution>=2 && a.stats.hp>0 && b.stats.hp>0
  return {...a,duet:{verified:true,victory,personal:part(a),partner:part(b)}}
}

test('East watch offers practice and combat, keeping the Thimble and Windray stories independent',()=>{
  const actions=[],saves=[]
  const q=createLatchQuest({qualify,onSave:(_,event)=>saves.push(event),onAction:action=>actions.push(action)})
  for(const action of ['practice','duel']){
    const dialogue=q.talk('windray')
    assert.equal(dialogue.speaker,'East watch')
    assert.equal(dialogue.choices[0].label,'Cut the cord.')
    assert.equal(q.choose(action),null)
    assert.equal(q.choose(action),null)
  }
  assert.deepEqual(actions,['practice','duel'])
  assert.deepEqual(saves,[])
  assert.ok(q.encounter(uneven))
  assert.match(q.objective,/Find Finch/)
  assert.deepEqual(q.journal().map(r=>r.id),['windray'])
  assert.equal(q.talk('windray').choices[0].label,'Follow her flight.')
  assert.ok(q.encounter(solo))
  assert.equal(q.dialogue,null)
  assert.equal(q.encounter(uneven),false)
  assert.equal(q.encounter(knives),false)
  assert.deepEqual(saves,[{type:'encounter',song:'windray'},{type:'encounter',song:'windray'}])
  welcome(q,'crimson')
  assert.match(q.objective,/Thimble is home/)
  assert.deepEqual(q.inventory().map(item=>item.id),['sail-remnant','scarlet-knot'])
  assert.match(q.inventory()[1].text,/wing scale/)
  assert.match(q.talk('windray').text,/Tiny fins/)
  assert.ok(q.journal().every(row=>row.complete))
})

test('Old Latch snapshots preserve the welcome, and mismatched or incomplete performances change nothing',()=>{
  const old={version:1,heard:true,identified:true,pennant:1}
  const q=createLatchQuest({saved:old,qualify,onSave:()=>assert.fail('Invalid clear saved')})
  assert.match(q.objective,/Free the Windray/)
  const before=q.snapshot()
  assert.equal(before.pennant,1)
  assert.equal(before.freed,false)
  assert.equal(before.crossing,false)
  for(const saved of [{...old,freed:1,tandem:'true',crossing:true},{...old,version:2,freed:true,tandem:true}]){
    const restored=createLatchQuest({saved})
    assert.ok(!restored.snapshot().crossing && !restored.snapshot().freed && !restored.snapshot().tandem)
  }
  const incomplete={...solo,stats:{...solo.stats,judged:solo.stats.total-1}}
  const edited=structuredClone(chart)
  edited.notes[0].time++
  for(const attempt of [undefined,null,{},incomplete,assisted,play(bellhart),
    {...solo,duet:{pending:true}},{...solo,duet:{verified:true,victory:false}},
    {...assisted,duet:{verified:false,victory:true}},{...solo,stats:{...solo.stats,accuracy:NaN}},
    {...solo,stats:{...solo.stats,hp:0},duet:{verified:true,victory:true}},
    {...solo,chart:edited},{...knives,practice:true},{...solo,replay:true},{...solo,pans:true},
    ...[{local:true},{tutorial:true},{version:2},{modifiers:{}},{notes:chart.notes.slice(1)}]
      .map(patch=>({...solo,chart:{...chart,...patch}}))]){
    assert.equal(q.encounter(attempt),false)
    assert.deepEqual(q.snapshot(),before)
  }
})

test('Mixed weapon guests remember the rescue and see a scale only when both parts call the school',()=>{
  assert.ok(!assisted.won && assisted.stats.fullCombo && assisted.stats.stamina>0)
  assert.ok(!uneven.stats.fullCombo && uneven.won && knives.stats.fullCombo)
  const {open}=device()
  for(const [a,b] of [[uneven,knives],[knives,uneven]]){
    const name=a.chart.weapon,books=open({},name),q=coast(books)
    const attempt=paired(a,b)
    assert.ok(attempt.duet.victory)
    assert.equal(submit(books,q,{...attempt,duet:{pending:true}}),false)
    assert.ok(submit(books,q,attempt))
    assert.equal(q.inventory().length,1)
    assert.doesNotMatch(q.inventory()[0].text,/wing scale/)
    assert.equal(q.snapshot().crossing,false)
    const full=paired(assisted,knives)
    assert.ok(full.duet.victory)
    assert.equal(qualify(full).clears,0,'Team success cannot become a personal codex clear')
    assert.ok(submit(books,q,full))
    assert.equal(submit(books,q,full),false)
    const restored=coast(open({},name))
    assert.match(restored.inventory()[0].text,/wing scale/)
    assert.match(restored.journal()[0].text,/school/)
    assert.deepEqual(restored.snapshot(),q.snapshot())
  }
})

test('A signed team rescue is local to its keeper, while only personal claims restore collectibles elsewhere',()=>{
  const {open,disk}=device(),books=open(),guest=coast(books)
  welcome(guest,'gold')
  assert.ok(submit(books,guest,solo))
  const team=paired(assisted,knives)
  const first=signed(1,qualify(team))
  assert.equal(books.bind(first),'switch')
  const q=coast(books)
  assert.deepEqual(q.inventory(),[])
  welcome(q,'crimson')
  assert.match(q.objective,/Free the Windray/)
  for(const run of [solo,{...team,practice:true},{...team,replay:true},{...team,duet:{pending:true}},
    {...team,duet:{verified:false,victory:true}},{...team,chapterOwner:'guest:Ivy'}]){
    assert.equal(submit(books,q,run),false)
  }
  assert.ok(submit(books,q,team))
  assert.equal(submit(books,q,team),false)
  assert.match(q.objective,/Thimble is home/)
  assert.equal(q.talk('windray').choices[0].label,'Follow her flight.')
  assert.match(q.journal().find(r=>r.id==='windray').text,/between us/)
  assert.equal(q.snapshot().freed,false)
  assert.equal(q.snapshot().crossing,false)
  assert.deepEqual(q.inventory().map(item=>item.id),['sail-remnant'])
  const local=JSON.parse(disk.get(bookKey))
  assert.ok(local.tandem && !('freed' in local) && !('crossing' in local))
  disk.set(bookKey,JSON.stringify({...local,freed:true,crossing:true}))
  assert.deepEqual(coast(open({activeKeeper:first})).snapshot(),q.snapshot())
  assert.deepEqual(coast(device().open({activeKeeper:first})).journal(),[])
  const clear=signed(2,qualify(uneven))
  assert.equal(books.bind(clear),'progress')
  const other=device().open({activeKeeper:clear})
  const personal=coast(other)
  assert.equal(personal.visual().pennant,0)
  assert.equal(personal.inventory().length,1)
  assert.doesNotMatch(personal.inventory()[0].text,/wing scale/)
  assert.equal(other.chapter('story').saved.freed,false)
  assert.equal(other.bind(signed(3,qualify(knives))),'progress')
  assert.match(coast(other).inventory()[0].text,/wing scale/)
  assert.equal(books.bind(signed(1,null,'J')),'switch')
  assert.deepEqual(coast(books).journal(),[])
  assert.equal(books.bind(null),'switch')
  assert.deepEqual(coast(books).snapshot(),guest.snapshot())
})

test('Late replies and hot installs cannot retarget a Windray result or regress restored progress',()=>{
  const {open,storage}=device(),session={}
  const first=open(session),prior=coast(first),run={...solo,chapterOwner:first.owner}
  storage.setItem=()=>{throw Error('quota')}
  assert.ok(first.encounter(prior,run))
  assert.equal(first.saved,false)
  const next=open(session)
  assert.deepEqual(coast(next).snapshot(),prior.snapshot())
  assert.equal(first.encounter(prior,run),false)
  const keeper=signed(2,{clears:1,mastery:'SS+'})
  assert.equal(next.bind(keeper),'switch')
  assert.equal(next.saved,true)
  assert.equal(next.encounter(coast(next),run),false)
  assert.equal(coast(next).snapshot().crossing,true)
  first.bind(null)
  const fresh=open(session)
  assert.equal(fresh.owner,'keeper:K')
  for(const revision of [0,1,2,NaN]){
    assert.equal(fresh.bind(signed(revision,null)),undefined)
    assert.equal(coast(fresh).snapshot().crossing,true)
  }
  assert.equal(fresh.bind(signed(3,{clears:2,mastery:'SS+'})),undefined)
  assert.equal(session.activeKeeper.revision,3)
  assert.equal(fresh.bind(null),'switch')
  assert.equal(fresh.saved,false)
  assert.deepEqual(coast(fresh).snapshot(),prior.snapshot())
})
