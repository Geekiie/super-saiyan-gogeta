import test from 'node:test'
import assert from 'node:assert/strict'
import {createChapters} from '../game/haven/chapters.js'
import * as mastery from '../game/haven/mastery.js'
import {createDunlinQuest} from '../game/haven/dunlinQuest.js'
import {chart} from '../game/haven/bellhart.js'

const clear={clears:1,fullComboClear:true}
const id=(id,revision=1,record)=>({id,revision,enemies:{bellhart:record}})
function fixture() {
  const store=new Map()
  const storage={getItem:key=>store.get(key)??null,setItem:(key,value)=>store.set(key,value)}
  const open=(session={journey:{}})=>createChapters(session,'Aster',mastery,()=>storage)
  return {open,store,storage}
}
const result={chart,won:true,stats:{total:96,judged:96,hp:100,accuracy:1,stamina:0,fullCombo:true}}

test('Keeper credit is restored before choice prerequisites, never from an edited local record',()=>{
  const {open,store}=fixture()
  const books=open()
  for(const key of ['haven.story.1.Aster','haven.keeper.1.K.story']){
    store.set(key,JSON.stringify({version:1,freed:true,crossing:true,letters:true,shared:true,news:'private'}))
  }
  assert.equal(books.chapter('story').saved.news,'private')
  assert.equal(books.bind(id('K')),'switch')
  const town=()=>createDunlinQuest(books.chapter('story'))
  assert.equal(town().snapshot().freed,false)
  assert.equal(town().snapshot().letters,false)
  assert.equal(books.bind(id('K',3,clear)),'progress')
  assert.equal(town().snapshot().crossing,true)
  assert.equal(town().snapshot().news,'private')
  assert.equal(books.bind(id('K',2)),undefined)
  const chapter=books.chapter('story')
  chapter.onSave(town().snapshot())
  const local=JSON.parse(store.get('haven.keeper.1.K.story'))
  assert.equal(local.freed,undefined)
  assert.equal(local.crossing,undefined)
  assert.equal(local.news,'private')
  books.bind(null)
  assert.equal(books.chapter('story').saved.crossing,true)
})
test('A codex-only revision survives hot installs without reopening the journal or accepting older responses',()=>{
  const {open}=fixture(),session={journey:{}}
  const first=open(session)
  assert.equal(first.bind(id('A',2,clear)),'switch')
  const latest=id('A',5,{...clear,clears:3})
  assert.equal(first.bind(latest),undefined)
  assert.equal(session.activeKeeper,latest)
  const current=open(session)
  assert.equal(current.owner,'keeper:A')
  assert.equal(current.chapter('story').saved.crossing,true)
  for(const stale of [id('A',4),id('A',5),id('A',0),id('A',NaN)]){
    assert.equal(current.bind(stale),undefined)
    assert.equal(session.activeKeeper,latest)
    assert.equal(current.chapter('story').saved.crossing,true)
  }
  current.bind(id('B',1))
  first.bind(id('A',6,clear))
  first.bind(null)
  assert.equal(first.encounter({encounter:()=>assert.fail('retired view')},{chapterOwner:first.owner}),false)
  const next=open(session)
  assert.equal(next.owner,'keeper:B')
  assert.equal(next.chapter('story').saved.crossing,false)
  next.bind(null)
  assert.equal(open(session).owner,'guest:Aster')
  assert.equal(open({journey:{},activeKeeper:id('A',NaN,clear)}).owner,'guest:Aster')
})
test('A late verdict cannot grant a different player the guest print',()=>{
  const {open}=fixture()
  const books=open(),guest={...result,chapterOwner:books.owner}
  books.bind(id('A'))
  const town=createDunlinQuest(books.chapter('story'))
  assert.equal(books.encounter(town,guest),false)
  const keeper={...result,chapterOwner:books.owner}
  assert.equal(books.encounter(town,keeper),false)
  assert.equal(town.snapshot().freed,false)
  const team={...keeper,duet:{verified:true,victory:true,personal:{fullCombo:true},partner:{fullCombo:true}}}
  assert.ok(books.encounter(town,team))
  assert.match(town.objective,/shuttered lock/)
  assert.equal(town.snapshot().crossing,false)
  books.bind(id('B'))
  assert.equal(books.encounter(town,team),false)
  assert.equal(books.chapter('story').saved.tandem,undefined)
  books.bind(null)
  const fresh=createDunlinQuest(books.chapter('story'))
  assert.equal(books.encounter(fresh,keeper),false)
  assert.ok(books.encounter(fresh,guest))
  assert.ok(fresh.snapshot().crossing)
})
test('Separate local maps and choices survive hot installations and a failed write',()=>{
  const {open,storage}=fixture(),session={journey:{}}
  const books=open(session)
  books.chapter('alder').onSave({version:1,siphon:true})
  books.bind(id('A'))
  const old=books.chapter('map')
  storage.setItem=()=>{throw Error('quota')}
  books.bind(id('B'))
  old.onSave({version:1,visited:3})
  assert.equal(books.saved,true)
  const newBook=open(session)
  newBook.bind(id('A'))
  assert.equal(newBook.chapter('map').saved.visited,3)
  assert.equal(newBook.saved,false)
  assert.equal(newBook.chapter('alder').saved,null)
  newBook.bind(null)
  assert.equal(newBook.saved,true)
  assert.equal(newBook.chapter('alder').saved.siphon,true)
})
