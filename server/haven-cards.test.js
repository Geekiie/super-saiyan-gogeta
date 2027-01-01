import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createCards,pack,unpack} from '../game/haven/callingCard.js'
import {chart as hart} from '../game/haven/bellhart.js'
import {chart as ray} from '../game/haven/windray.js'
import {arrange,weapons} from '../game/haven/quantum.js'
import {createJudge,replayJudge} from '../game/haven/timing.js'
import * as skills from '../game/haven/musicianship.js'
import {handleHaven} from './haven.js'

const entry={clears:999999,mastery:'SS+',best:{score:1000000,weapon:'longsword',fullCombo:true}}
const progress={name:'private',accountId:'xxx',look:'377777',hunter:{score:1000000,fullCombo:true},
  enemies:{bellhart:entry,windray:entry},skillPoints:2}
function perform(song,weapon,miss){
  const chart=arrange(song,{weapon,seed:84}),judge=createJudge(chart)
  const edges=chart.notes.flatMap(n=>[[n.time,n.lane,'press'],[n.end??n.time+30,n.lane,'release']])
  if(!miss)for(const [at,lane,act] of edges.sort((a,b)=>a[0]-b[0]))judge[act](lane,at)
  judge.finish()
  const {stats,events}=replayJudge(chart,judge.replay())
  return skills.measure(chart,stats,events)
}
const marks=[hart,ray].flatMap(song=>weapons.map(weapon=>perform(song,weapon)))
const card=pack(progress,marks)
const packet={type:'haven',op:'profile',card}

test('Six complete records, two codex pages and a rank fit in one bounded message',()=>{
  assert.ok(Buffer.byteLength(JSON.stringify(packet))<512)
  assert.equal(JSON.stringify(card).includes('private'),false)
  const other=unpack(JSON.parse(JSON.stringify(card)))
  assert.deepEqual(other.marks,marks)
  assert.equal(other.skillPoints,2)
  assert.equal(other.look,'377777')
  assert.equal(other.hunter.score,1000000)
  assert.equal(other.enemies.windray.best.fullCombo,true)
  assert.equal(other.enemies.bellhart.mastery,'SS+')
  const miss=perform(ray,'daggers',true)
  assert.deepEqual(unpack(pack(progress,[miss])).marks,[miss])
  assert.deepEqual(unpack(pack({look:'000000'},[])).marks,[])
})
test('Profile relay strips unknown fields, validates nested values, limits both directions and respects worlds',()=>{
  const p={world:'haven'},other={world:'kart'},sent=[]
  const socket={serializeAttachment:q=>assert.equal(p,q)},peer={deserializeAttachment:()=>other}
  let now=1000
  const forward=msg=>handleHaven(socket,p,peer,msg,now,(to,body)=>{assert.equal(peer,to);sent.push(body)})
  const request={type:'haven',op:'profile'}
  forward(packet)
  other.world='haven'
  p.world='kart'
  forward(packet)
  p.world='haven'
  for(const mutate of [
    a=>a.push('alias'),a=>a[1]='0000000',a=>a[2][0]=790000,a=>a[3][0][0]=8,
    a=>a[4][0][3]='z'.repeat(24),a=>a[4][0][1]=-1,a=>a[4][0][0]=1,
    a=>a[4][0].push('name'),a=>a[4][0][2]=0,a=>a[3][0]=null,a=>a[4]=undefined
  ]){
    const bad=structuredClone(card)
    mutate(bad)
    forward({...packet,card:bad})
  }
  assert.deepEqual(sent,[])
  forward({...request,alias:'private'})
  forward({...packet,accountId:'secret'})
  forward(request)
  forward(packet)
  assert.deepEqual(sent,[request,packet])
  now+=400
  forward(request)
  assert.equal(sent.length,3)
})
test('Simultaneous book readers only see current lobby names. Offline and seat replacement remove the old book',()=>{
  function make(name){
    const out=[],net={other:{name}},state={channel:{online:true,peer:true,send:m=>out.push(m)}}
    const claims={progress,hunter:progress.hunter,marks}
    const cards=createCards({state,net,modules:{'haven/musicianship.js':skills}},claims,progress,()=>{})
    return {cards,net,out,claims,state}
  }
  const a=make('Skipper'),b=make('Fisher')
  a.cards.update(false)
  assert.equal(a.out.length,0)
  for(const {cards} of [a,b])cards.update(true)
  a.cards.receive(b.out.shift(),true)
  b.cards.receive(a.out.shift(),true)
  a.cards.receive(b.out.shift(),true)
  b.cards.receive(a.out.shift(),true)
  assert.deepEqual(a.cards.peer().sections,skills.sections(marks))
  assert.equal(a.cards.peer().name,'Skipper')
  assert.equal(b.cards.peer().name,'Fisher')
  assert.equal(b.cards.self().name,'private')
  assert.equal(a.out.length+b.out.length,0)
  a.net.other={name:'New'}
  a.cards.update(true)
  assert.equal(a.cards.peer(),null)
  b.cards.receive({online:false},true)
  assert.equal(b.cards.peer(),null)
  b.cards.receive(packet,false)
  assert.equal(b.cards.peer(),null)
  b.claims.restoring=true
  b.cards.receive(a.out.shift(),false)
  assert.equal(b.out.length,0)
})
