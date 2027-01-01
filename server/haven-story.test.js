import test from 'node:test'
import assert from 'node:assert/strict'
import {chart} from '../game/haven/bellhart.js'
import {arrange,weapons} from '../game/haven/quantum.js'
import {createJudge} from '../game/haven/timing.js'
import {createDunlinQuest} from '../game/haven/dunlinQuest.js'
import {createDunlinTerrain} from '../game/haven/dunlin.js'
import {createInteriorTerrain} from '../game/haven/interiors.js'
import {createTravel} from '../game/haven/dunlinTravel.js'

// Play real inputs through the same clock as a solo encounter. A consistent
// 80 ms delay makes the hart escape even though the keeper survives.
function performance(score=chart,{offset=0,skip=0,practice=false}={}) {
  const judge=createJudge(score)
  const edges=score.notes.slice(skip).flatMap(({time,end,lane})=>[
    [time+offset,'press',lane], [(end??time+30)+offset,'release',lane]
  ]).sort((a,b)=>a[0]-b[0])
  for (const [ms,action,lane] of edges) judge[action](lane,ms)
  const stats=judge.finish()
  return {chart:score,stats,practice,won:stats.hp>0&&stats.stamina===0}
}

// Match world.practice exactly, especially its filtering of the phrase list.
function rehearsal(index,options={},source=chart) {
  const start=source.phrases[index].start, end=source.phrases[index+1]?.start??source.duration
  const notes=source.notes.filter(n=>n.time>=start&&n.time<end)
  const score={...source,notes,phrases:source.phrases.filter(p=>p.start>=start&&p.start<end),
    finalImpact:notes.reduce((last,n)=>Math.max(last,n.end??n.time),0)}
  return performance(score,{practice:true,...options})
}
function visit(q,actor,...ids) {
  q.talk(actor)
  for (const id of ids) {
    assert.ok(q.dialogue?.choices.some(c=>c.id===id),actor+' should offer '+id)
    q.choose(id)
  }
  return q.dialogue
}
const ids=items=>items.map(i=>i.id)
const reload=q=>createDunlinQuest({saved:JSON.parse(JSON.stringify(q.snapshot()))})
const readLetters=q=>{
  visit(q,'lock','open','more','go')
  visit(q,'tavi','hand','sit','go')
}

test('Earning the passenger brass is optional and a ticket cannot be taken twice',()=>{
  const events=[],actions=[]
  const q=createDunlinQuest({onSave:(saved,event)=>events.push({saved,event}),
    onAction:(...args)=>{assert.equal(q.dialogue,null);actions.push(args)}})
  assert.match(q.objective,/Tavi/)
  visit(q,'causeway','duel')
  visit(q,'pilot','duel')
  assert.deepEqual(actions,[['duel'],['duel']])
  visit(q,'wick','alder')
  assert.deepEqual(actions.at(-1),['alder'])
  assert.deepEqual(events,[])
  visit(q,'passenger','fold')
  assert.match(q.objective,/north/)
  visit(q,'lock','watch')
  assert.match(q.objective,/Causeway/)
  assert.match(q.talk('lock').text,/again/)
  assert.equal(q.choose('open'),q.dialogue)
  visit(q,'tavi','work','brass','mother','go')
  assert.deepEqual(ids(q.inventory()),['token'])
  assert.equal(q.snapshot().fare,'work')
  assert.equal(events.length,3)
  assert.deepEqual(events.at(-1).event,{type:'choose',id:'tavi',page:'hello',choice:'work'})
  assert.equal(events[0].saved.fare,null)
  events.at(-1).saved.fare=null
  q.choose('passage')
  assert.equal(q.snapshot().fare,'work')
  visit(q,'dessa','manifest','tips','duel')
  assert.equal(q.snapshot().manifest,true)
  visit(q,'latch','trace')
  assert.deepEqual(ids(q.inventory()),['token','rubbing'])
  assert.ok(q.journal().find(r=>r.id==='fare').complete)
  const other=createDunlinQuest()
  visit(other,'tavi','passage')
  assert.match(other.objective,/Dessa/)
  visit(other,'latch','trace')
  assert.match(other.objective,/Causeway/)
  assert.equal(other.snapshot().manifest,false)
  assert.equal(q.snapshot().fare,'work')
})

test('Defeat, escape, assisted crossing and normal victory use different recovery paths',()=>{
  const actions=[]
  const q=createDunlinQuest({onAction:(...args)=>actions.push(args)})
  const fall=performance(chart,{skip:90})
  assert.equal(fall.stats.hp,0)
  assert.ok(q.encounter(fall))
  assert.match(q.objective,/hoofprint/)
  visit(q,'tavi','practice-0')
  assert.deepEqual(actions,[['practice',{phrase:0}]])
  assert.ok(!q.encounter(rehearsal(9)))
  const escape=performance(chart,{offset:80})
  assert.ok(escape.stats.hp>0&&!escape.won)
  assert.ok(q.encounter(escape))
  assert.match(q.objective,/broken link/)
  assert.ok(!q.encounter(rehearsal(9)))
  assert.ok(!ids(q.talk('lock').choices).includes('open'))
  visit(q,'dessa','practice-9')
  assert.deepEqual(actions.at(-1),['practice',{phrase:9}])
  assert.match(q.objective,/Dessa/)
  const next=reload(q)
  assert.ok(!next.encounter(rehearsal(9,{offset:80})))
  assert.ok(next.encounter(rehearsal(9)))
  assert.equal(next.snapshot().assisted,true)
  assert.equal(next.snapshot().freed,false)
  assert.equal(next.snapshot().lessons,0)
  assert.match(next.objective,/grate/)
  assert.deepEqual(next.rewards,[])
  readLetters(next)
  assert.equal(next.snapshot().shared,true)
  assert.ok(!next.encounter(fall))
  assert.ok(next.encounter(performance(chart,{skip:1})))
  assert.equal(next.snapshot().freed,true)
  assert.equal(next.snapshot().crossing,false)
  assert.ok(next.encounter(performance()))
  assert.deepEqual(ids(next.rewards),['print'])
  assert.ok(!next.encounter(performance()))
  assert.equal(next.snapshot().shared,true)
})

test('Hob teaches four independently replayable hooks with the actual filtered practice result',()=>{
  const actions=[]
  const q=createDunlinQuest({onAction:(...args)=>actions.push(args)})
  visit(q,'cook','tune')
  assert.deepEqual(actions,[['tuning']])
  let mask=0
  for (const i of [3,2,0,1]) {
    const phrase=i*2
    visit(q,'hooks','hooks',...(i>=2?['more']:[]),'hook-'+i,'practice-'+phrase)
    assert.deepEqual(actions.at(-1),['practice',{phrase}])
    const segment=rehearsal(phrase)
    assert.equal(segment.chart.phrases.length,1)
    assert.equal(segment.chart.phrases[0].start,chart.phrases[phrase].start)
    assert.equal(q.encounter(rehearsal(phrase,{offset:80})),false)
    assert.ok(q.encounter(segment))
    assert.equal(q.snapshot().lessons,mask|=1<<i)
    assert.equal(q.encounter(segment),false)
  }
  assert.equal(reload(q).snapshot().lessons,15)
  assert.ok(q.journal().find(r=>r.id==='hooks').complete)
  assert.deepEqual(ids(q.rewards),['cup'])
  assert.equal(q.snapshot().freed,false)
  const fresh=createDunlinQuest()
  for (const i of [1,3,5,7,8,9]) assert.ok(!fresh.encounter(rehearsal(i)))
  assert.equal(fresh.snapshot().lessons,0)
})

for (const news of ['public','private']) test('The '+news+' decision survives a reload and changes whose pledge funds the crew',()=>{
  const q=createDunlinQuest()
  assert.ok(q.encounter(performance()))
  visit(q,'lock','open')
  assert.equal(q.snapshot().letters,false)
  visit(q,'lock','open','more')
  assert.match(q.objective,/Tavi/)
  assert.deepEqual(ids(q.talk('dessa').choices),['leave'])
  visit(q,'tavi','hand')
  visit(q,'dessa','public','return','private','return',news,'wait')
  assert.equal(q.snapshot().news,null)
  const pub=news==='public', correct=pub?'fishmonger':'trader', wrong=pub?'trader':'fishmonger'
  visit(q,'dessa',news,pub?'ring':'quiet')
  const next=reload(q)
  assert.equal(next.snapshot().news,news)
  assert.match(next.objective,pub?/Sella/:/Bram/)
  assert.ok(!ids(next.talk('dessa').choices).includes(news))
  assert.ok(!ids(next.talk('pilot').choices).includes('sign'))
  visit(next,wrong,'rumor')
  assert.equal(next.snapshot().crew,false)
  visit(next,correct,pub?'tithe':'advance','pledge')
  assert.match(next.objective,/Inga/)
  assert.ok(ids(next.inventory()).includes('pledge'))
  assert.ok(!ids(next.talk('dessa').choices).includes('seal'))
  visit(next,'pilot','sign')
  assert.match(next.objective,/Dessa/)
  const end=reload(next)
  visit(end,'dessa','seal')
  assert.ok(!ids(end.inventory()).includes('pledge'))
  assert.deepEqual(ids(end.rewards),['stamp','print'])
  visit(end,'tavi','fare','passage')
  assert.equal(end.snapshot().fare,'passage')
  assert.equal(end.snapshot().news,news)
  assert.equal(end.snapshot().paid,true)
  assert.ok(end.journal().every(row=>row.complete))
  assert.ok(!ids(end.talk('dessa').choices).includes('seal'))
  assert.equal(end.choose('quiet'),end.dialogue)
  assert.deepEqual(reload(end).inventory(),end.inventory())
})

test('Official arrangements work directly and only a verified duet verdict changes a personal defeat',()=>{
  for (const weapon of weapons) {
    const score=arrange(chart,{weapon,seed:1234}),q=createDunlinQuest()
    assert.ok(q.encounter(performance(score)))
    assert.equal(q.snapshot().freed,true)
    assert.equal(q.snapshot().crossing,true)
  }
  const q=createDunlinQuest()
  const escape=performance(chart,{offset:80})
  assert.equal(q.encounter({...escape,duet:{pending:true}}),false)
  assert.equal(q.snapshot().link,false)
  q.encounter({...escape,duet:{verified:false,victory:true}})
  assert.equal(q.snapshot().freed,false)
  assert.equal(q.snapshot().link,true)
  assert.ok(q.encounter({...escape,duet:{verified:true,victory:true}}))
  assert.equal(q.snapshot().freed,true)
  const team=createDunlinQuest()
  assert.ok(team.encounter({...performance(),duet:{verified:true,victory:false}}))
  assert.equal(team.snapshot().freed,false)
})

test('A joint rescue earns the print only when the two keepers call the ferry together',()=>{
  const q=createDunlinQuest(), duet={verified:true,victory:true,personal:{fullCombo:true},partner:{fullCombo:false}}
  const run=performance()
  q.encounter({...run,duet})
  assert.equal(q.snapshot().freed,true)
  assert.equal(q.snapshot().crossing,false)
  duet.partner.fullCombo=true
  q.encounter({...run,duet})
  assert.equal(q.snapshot().crossing,true)
  duet.personal.fullCombo=false
  q.encounter({...run,duet})
  assert.equal(q.snapshot().crossing,true)
})

test('Out-of-scope results, incomplete attempts and stale choices leave the journal alone',()=>{
  const q=createDunlinQuest()
  const before=q.snapshot(), full=performance(), short=rehearsal(0)
  for (const attempt of [null,{},undefined,{...full,replay:true},{...full,practice:true},
      {...full,chart:{...chart,id:'another'}},{...full,chart:{...chart,local:true}},
      {...full,chart:{...chart,tutorial:true}},{...full,chart:{...chart,version:2}},
      {...full,chart:{...chart,phrases:null}},{...full,stats:{...full.stats,accuracy:NaN}},
      {...full,stats:{...full.stats,hp:-1}},{...full,stats:{...full.stats,judged:95}},
      {...full,stats:{...full.stats,total:95,judged:95}},{...short,practice:false},
      {...short,replay:true},rehearsal(0,{},arrange(chart,{weapon:'hammer'}))]) {
    assert.equal(q.encounter(attempt),false)
    assert.deepEqual(q.snapshot(),before)
  }
  for (const bad of ['constructor','__proto__','toString','ghost',undefined]) assert.equal(q.talk(bad),null)
  q.talk('tavi')
  const other=q.talk('dessa')
  assert.equal(q.choose('passage'),other)
  q.close()
  assert.equal(q.choose('manifest'),null)
  assert.deepEqual(q.snapshot(),before)
  assert.deepEqual(createDunlinQuest({saved:{...before,version:2,freed:true}}).snapshot(),before)
  const broken={version:1,fare:'free',news:'none',letters:true,shared:true,paid:true,signed:true,
    crew:true,braced:true,assisted:true,crossing:true,lessons:-1,solved:true,arbitrary:'drop'}
  assert.deepEqual(createDunlinQuest({saved:broken}).snapshot(),before)
})

test('Rumours, either spoon discovery order and the hearth can be explored before the chain',()=>{
  for (const first of ['orchard','potter','wick']) {
    const q=createDunlinQuest()
    visit(q,'board','kiln')
    visit(q,'market','rumor')
    visit(q,'miller','wheel')
    visit(q,'wheel','wheel')
    visit(q,'tower','study')
    visit(q,'dog','listen')
    if (first==='potter') visit(q,'potter','accept')
    if (first==='wick') visit(q,'wick','spoons')
    visit(q,'orchard','feel')
    assert.match(q.journal().find(r=>r.id==='spoons').text,/Perrin/)
    visit(q,'potter','solve')
    assert.equal(q.snapshot().solved,true)
    assert.equal(q.snapshot().freed,false)
    assert.ok(q.journal().find(r=>r.id==='spoons').complete)
    assert.deepEqual(ids(q.rewards),['spoon'])
    assert.ok(!ids(q.talk('potter').choices).includes('solve'))
    assert.deepEqual(reload(q).journal(),q.journal())
  }
})

test('Routes stay on walkable ground, stop to answer and never double a character in two rooms',()=>{
  const q=createDunlinQuest(), town=createDunlinTerrain(), trip=createTravel(town)
  const actors=q.npcs(town,0,trip.player)
  const names=new Set(actors.map(a=>a.name))
  assert.equal(names.size,9)
  const moved=new Set()
  const tavi=actors.find(a=>a.id==='tavi'), dessa=actors.find(a=>a.id==='dessa')
  for (let step=0;step<65*30;step++) {
    const next=q.npcs(town,step/30,trip.player)
    assert.equal(next,actors)
    for (const [i,a] of actors.entries()) {
      assert.ok(town.walkable(a.x,a.z),a.name+' is stuck at '+a.x+','+a.z)
      assert.equal(a.y,town.ground(a.x,a.z))
      assert.ok(Number.isFinite(a.yaw)&&a.speed>=0&&a.speed<2)
      if (a.action==='walk') moved.add(a.id)
      for (let j=0;j<i;j++)
        assert.ok(Math.hypot(a.x-actors[j].x,a.z-actors[j].z)>1.4,a.name+' overlaps '+actors[j].name)
    }
    assert.ok(trip.teleport(-7,9.1))
    assert.equal(trip.closest(actors),tavi)
    assert.ok(trip.teleport(-13.6,1.62))
    assert.equal(trip.closest(actors),dessa)
  }
  assert.equal(moved.size,actors.length)
  const before={...tavi}
  q.talk('tavi')
  q.npcs(town,94,trip.player)
  assert.equal(tavi.action,'talk')
  assert.equal(tavi.speed,0)
  assert.equal(tavi.z,before.z)
  q.close()
  q.npcs(town,94.01,trip.player)
  assert.ok(Math.abs(tavi.z-before.z)<.02)
  q.encounter(performance())
  readLetters(q)
  q.npcs(town,95,trip.player)
  assert.equal(tavi.action,'sit')
  visit(q,'dessa','public','ring')
  q.npcs(town,96,trip.player)
  assert.notEqual(tavi.action,'sit')
  for (const id of ['mill','tavern']) {
    const room=createInteriorTerrain(id), player=room.spawn
    const residents=q.npcs(room,10,player)
    assert.deepEqual(ids(residents),[id==='mill'?'miller':'cook'])
    for (const a of residents) {
      assert.ok(!names.has(a.name))
      names.add(a.name)
      assert.ok(room.walkable(a.x,a.z))
      assert.equal(q.talk(a.id).speaker,a.name)
      assert.equal(q.npcs(room,11,player)[0].action,'talk')
      q.close()
    }
    for (const p of room.landmarks.filter(l=>l.id!=='exit')) assert.ok(q.talk(p.id),p.id)
  }
  assert.equal(names.size,11)
})

test('Linn walks across the low bridge for a public call, or waits for the private wage',()=>{
  const town=createDunlinTerrain()
  for (const news of ['public','private']) {
    const q=createDunlinQuest()
    q.encounter(performance())
    readLetters(q)
    const actors=q.npcs(town,0,town.spawn)
    const linn=actors.find(a=>a.id==='passenger')
    visit(q,'dessa',news,news==='public'?'ring':'quiet','go')
    if (news==='private') {
      visit(q,'trader','advance','pledge')
      q.npcs(town,15,town.spawn)
      assert.ok(linn.x<0)
      visit(q,'pilot','sign','go')
    }
    const start=news==='private'?15:0
    for (let frame=1;frame<=900;frame++) {
      const x=linn.x,z=linn.z
      q.npcs(town,start+frame/30,town.spawn)
      assert.ok(town.walkable(linn.x,linn.z),linn.x+','+linn.z)
      assert.ok(Math.hypot(linn.x-x,linn.z-z)<.05)
      if (Math.abs(linn.x)<4) assert.equal(linn.z,5)
    }
    assert.ok(linn.x>12&&linn.z>12)
    const restored=reload(q).npcs(town,85,town.spawn).find(a=>a.id==='passenger')
    assert.equal(restored.x,linn.x)
    assert.equal(restored.z,linn.z)
  }
})

test('Every reachable reply has a label, fitting text and a working destination',()=>{
  const town=createDunlinTerrain(), mill=createInteriorTerrain('mill'), tavern=createInteriorTerrain('tavern')
  const q=createDunlinQuest(), speakers=new Set()
  for (const stage of [town,mill,tavern])
    for (const actor of [...stage.landmarks,...q.npcs(stage,0,stage.spawn)])
      if (actor.id!=='exit') speakers.add(actor.id)
  const snapshots=[q.snapshot()]
  const archive=()=>snapshots.push(q.snapshot())
  visit(q,'tavi','passage');archive()
  visit(q,'latch','trace');archive()
  q.encounter(performance(chart,{skip:90}));archive()
  q.encounter(performance(chart,{offset:80}));archive()
  q.encounter(performance(chart,{skip:1}));archive()
  visit(q,'lock','open','more');archive()
  visit(q,'tavi','hand');archive()
  const shared=q.snapshot()
  for (const [path,accept,buyer,deal] of [['public','ring','fishmonger','tithe'],['private','quiet','trader','advance']]) {
    const next=createDunlinQuest({saved:shared})
    visit(next,'dessa',path,accept); snapshots.push(next.snapshot())
    visit(next,buyer,deal,'pledge'); snapshots.push(next.snapshot())
    visit(next,'pilot','sign'); snapshots.push(next.snapshot())
    visit(next,'dessa','seal'); snapshots.push(next.snapshot())
  }
  visit(q,'orchard','feel');archive()
  visit(q,'potter','solve')
  for (const i of [0,2,4,6]) q.encounter(rehearsal(i))
  q.encounter(performance());archive()
  const seen=new Set()
  for (const saved of snapshots) for (const actor of speakers) {
    const paths=[[]]
    while (paths.length) {
      const path=paths.pop(), next=createDunlinQuest({saved})
      const node=visit(next,actor,...path)
      if (!node) continue
      const key=JSON.stringify(node)
      if (seen.has(key)) continue
      seen.add(key)
      assert.ok(node.text.length>0&&node.text.length<=175,node.text)
      assert.ok(node.speaker&&node.role)
      assert.ok(node.choices.length>0&&node.choices.length<=3)
      assert.equal(new Set(ids(node.choices)).size,node.choices.length)
      for (const choice of node.choices) {
        assert.ok(choice.label.length>0&&choice.label.length<=40,choice.label)
        assert.deepEqual(Object.keys(choice),['id','label'])
        paths.push([...path,choice.id])
      }
    }
  }
  assert.ok(seen.size>80)
})
