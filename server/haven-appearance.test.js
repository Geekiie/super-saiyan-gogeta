import { test } from 'node:test'
import assert from 'node:assert/strict'
import { play, service } from './keeper-fixture.js'

test('Keeper appearance stays attached to the account, separate from combat progress', {timeout:60000}, async t=>{
  const {seat,restart}=await service(t)
  const a=seat(),b=seat()
  const look='377777'
  const update=async value=>(await a.send('look',{look:value})).character

  await t.test('Both forms require exactly six allowed indices when a look is supplied',async ()=>{
    for (const bad of [null,0,123456,true,['000000'],{},'', '00000','0000000','000000\n',
      '400000','080000','008000','000800','000080','000008','０12345','1\u00002345','a12345']) {
      assert.deepEqual(await a.send('create',{name:'Nera',look:bad},400),{error:'invalid_look'})
      assert.deepEqual(await a.send('look',{look:bad},400),{error:'invalid_look'})
    }
    assert.equal(await a.view(),null)
    assert.deepEqual(await a.send('look',{},400),{error:'invalid_look'})
    assert.deepEqual(await a.send('look',{look},409),{error:'character_required'})
    assert.deepEqual(await a.send('look',{look,accountId:b.accountId},401),{error:'sign_in'})
    for(const extra of [{name:'Nera'},{skillPoints:90},{enemies:{}},{revision:5}])
      assert.deepEqual(await a.send('look',{look,...extra},400),{error:'invalid_request'})
  })

  await t.test('New and untouched keepers, retries and independent revisions survive a restart',async ()=>{
    const {character}=await a.send('create',{name:'Tavi',look})
    assert.deepEqual(character,{id:character.id,name:'Tavi',look,version:1,revision:1,skillPoints:0,enemies:{}})
    assert.deepEqual(await update(look),character)
    const plain=await b.create('Tavi')
    assert.equal(Object.hasOwn(plain,'look'),false)
    const edits=await Promise.all(Array.from({length:6},()=>update('000000')))
    const changed={...character,look:'000000',revision:2}
    for (const result of edits) assert.deepEqual(result,changed)
    await restart()
    assert.deepEqual(await a.view(),changed)
    assert.deepEqual(await b.view(),plain)
  })

  await t.test('Simultaneous customization and replay retries keep one award and both changes',async ()=>{
    const attempt=await a.start()
    await a.elapse(60000)
    const replay=play()
    await Promise.all([a.finish(attempt,replay),update('105434'),a.finish(attempt,replay),update('105434')])
    const keeper=await a.view()
    assert.equal(keeper.revision,4)
    assert.equal(keeper.look,'105434')
    assert.equal(keeper.skillPoints,1)
    assert.equal(keeper.enemies.bellhart.clears,1)
    assert.equal(keeper.enemies.bellhart.mastery,'SS+')
    assert.equal((await a.counts()).length,1)
    const revised=await update('304512')
    assert.deepEqual(revised,{...keeper,look:'304512',revision:5})
    assert.deepEqual((await a.finish(attempt,replay)).character,revised)
    assert.deepEqual(await a.send('look',{look:'999999'},400),{error:'invalid_look'})
    assert.deepEqual(await a.view(),revised)
  })

  await t.test('v2 migration preserves current points, codex, receipts and an unfinished attempt',async ()=>{
    const prior=await a.start()
    await a.elapse(60000)
    const replay=play()
    const {character:{look:discarded,...before}}=await a.finish(prior,replay)
    assert.equal(discarded,'304512')
    const grants=await a.counts()
    const attempt=await a.start()
    await a.elapse(60000)
    await a.legacy(2)
    await restart()
    assert.deepEqual(await a.view(),before)
    assert.deepEqual((await a.finish(prior,replay)).character,before)
    assert.deepEqual(await a.counts(),grants)
    assert.deepEqual(await update('132106'),{...before,look:'132106',revision:before.revision+1})
    const {character}=await a.finish(attempt,play())
    assert.equal(character.look,'132106')
    assert.equal(character.revision,before.revision+2)
    assert.equal(character.enemies.bellhart.clears,before.enemies.bellhart.clears+1)
    assert.deepEqual(await a.counts(),grants)
    await restart()
    assert.deepEqual(await a.view(),character)
  })
})
