import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {readCodex} from '../game/haven/codex.js'
import * as mastery from '../game/haven/mastery.js'
import {createCards,pack,unpack,relayProfile} from '../game/haven/callingCard.js'
import * as skills from '../game/haven/musicianship.js'
import {chart as hart} from '../game/haven/bellhart.js'
import {chart as ray} from '../game/haven/windray.js'
import {chart as dredger} from '../game/haven/dredger.js'
import {arrange,weapons} from '../game/haven/quantum.js'
import {createJudge,replayJudge} from '../game/haven/timing.js'

const entry={clears:999999,seen:true,mastery:'SS+',best:{score:1000000,accuracy:1,weapon:'longsword',fullCombo:true}}
const progress={name:'Adria',look:'110111',hunter:{rank:'F',score:1000000,fullCombo:true},
  enemies:{bellhart:entry,windray:entry,dredger:entry},skillPoints:3}

function perform(chart,skip=()=>false) {
  const judge=createJudge(chart)
  const edges=chart.notes.flatMap((n,i)=>skip(n,i)?[]:[[n.time,n.lane,'press'],[n.end??n.time+30,n.lane,'release']])
  for(const [at,lane,act] of edges.sort((a,b)=>a[0]-b[0]))judge[act](lane,at)
  judge.finish()
  const {stats,events}=replayJudge(chart,judge.replay())
  return skills.measure(chart,stats,events)
}
function allMarks(){
  return [hart,ray,dredger].flatMap(base=>weapons.map(weapon=>perform(arrange(base,{weapon,seed:84}))))
}

test('Dredger marks use complete runs, preserve sparse measurements and resist farming across seeds',()=>{
  const master=perform(dredger)
  assert.equal(master.axes[1].samples,422)
  assert.equal(master.axes[7].samples,14)
  const dropped=perform(dredger,n=>n.end!=null)
  assert.equal(dropped.accuracy,(422-28)/422)
  assert.equal(dropped.axes[7].value,0)
  assert.deepEqual(skills.improve([dropped],master),[master])
  assert.equal(perform({...dredger,version:2}),null)
  assert.equal(perform({...dredger,local:true}),null)
  let marks=[]
  for(const seed of [0,1,17,84,511,0xffffffff])for(const [i,weapon] of weapons.entries()){
    const chart=arrange(dredger,{weapon,seed})
    const mark=perform(chart),partial=perform(chart,(_,i)=>i%23===0),empty=perform(chart,()=>true)
    assert.equal(mark.score,1000000)
    assert.equal(mark.axes[1].samples,[422,529,536][i])
    assert.equal(mark.axes[6]?.samples,[25,173,undefined][i])
    assert.equal(mark.axes[7]?.samples,[14,undefined,undefined][i])
    assert.equal(empty.accuracy,0)
    assert.ok(partial.accuracy>0&&partial.accuracy<1)
    const [returned]=skills.improve(unpack(pack(progress,[partial])).marks)
    assert.equal(returned.score,partial.score)
    assert.deepEqual(returned.axes,partial.axes)
    marks=skills.improve([...marks,empty,partial],mark)
  }
  assert.equal(marks.length,3)
  const [all,sword,hammer,daggers]=skills.sections(allMarks())
  assert.deepEqual([all,sword,hammer,daggers].map(s=>[s.songs,s.marks]),[[3,9],[3,3],[3,3],[3,3]])
  assert.deepEqual(all.axes[1],{value:100,samples:96+142+141+220+280+317+422+529+536,songs:3})
  assert.equal(all.axes[7].samples,26)
  assert.equal(daggers.axes[7],null)
})

test('Room replies negotiate all nine records within 512 bytes and still serve the old two-song reader',()=>{
  const marks=allMarks(),sent=[]
  const state={channel:{online:true,peer:true,send:m=>sent.push(m)}}
  const cards=createCards({state,net:{other:{name:'Kai'}},modules:{'haven/musicianship.js':skills}},
    {progress,hunter:progress.hunter,marks},progress,()=>{})
  const route={type:'haven',op:'profile'}
  const seat={world:'haven'},socket={serializeAttachment:()=>{}},peer={deserializeAttachment:()=>seat}
  const forwarded=[]
  let time=1000
  const relay=msg=>relayProfile(socket,seat,peer,msg,time+=500,(_,out)=>forwarded.push(out))
  cards.update(true)
  relay({...sent.shift(),name:'secret'})
  assert.deepEqual(forwarded[0],{...route,v:2})
  cards.receive(forwarded.shift(),false)
  relay({...sent.shift(),v:2,alias:'secret'})
  const reply=forwarded.shift()
  assert.ok(Buffer.byteLength(JSON.stringify(reply))<=512)
  assert.doesNotMatch(JSON.stringify(reply),/Adria|secret/)
  assert.equal(reply.card[0],2)
  const copy=unpack(JSON.parse(JSON.stringify(reply.card)))
  assert.deepEqual(copy.marks,marks)
  assert.equal(copy.skillPoints,3)
  cards.receive(reply,true)
  assert.deepEqual(cards.peer().sections,skills.sections(marks))
  assert.equal(cards.peer().name,'Kai')
  // An old relay drops v, an old reader omits v, and unknown versions
  // must also get the original wire format.
  for(const request of [route,{...route,v:'2'},{...route,v:3}]){
    relay(request)
    assert.deepEqual(forwarded[0],route)
    cards.receive(forwarded.shift(),false)
    const fallback=sent.shift()
    assert.equal(fallback.card[0],1)
    assert.equal(fallback.card[3].length,2)
    assert.deepEqual(unpack(fallback.card).marks,marks.slice(0,6))
    cards.receive(fallback,true)
    assert.equal(cards.peer().skillPoints,2)
    assert.equal(cards.peer().sections[0].songs,2)
  }
  for(const mutate of [
    a=>a[0]=3,a=>a[1]='name',a=>a[3][2]=null,a=>a[3][2][1]=1000000,
    a=>a[4][6]=a[4][0],a=>a[4][8]+='0',a=>a[4][7]='9'+a[4][7].slice(1),
    a=>a[4][8]='8zzzz1'+a[4][8].slice(6),a=>a[4][7]='7!!!!1'+a[4][7].slice(6),
    a=>a[4][7]=a[4][7].slice(0,6)+'zzzz'+a[4][7].slice(10)
  ]){
    const bad=structuredClone(reply.card)
    mutate(bad)
    assert.equal(unpack(bad),undefined)
    relay({...route,card:bad})
  }
  assert.deepEqual(forwarded,[])
})

test('The Dredger remains unidentified until a completed duel. Each mastery reveals a unique illustrated page.',()=>{
  for(const record of [null,{}, {seen:false,mastery:'SS+'}, {seen:true,mastery:'G'}]){
    const hidden=readCodex({enemies:{dredger:record}},mastery,'dredger')
    assert.equal(hidden.pages.length,1)
    assert.equal(hidden.pages[0].art,'silt-shadow')
    assert.doesNotMatch(JSON.stringify(hidden),/Dredger|Tavi|sturgeon/)
  }
  const leaves=[]
  for(const [i,grade] of mastery.grades.entries()){
    const info=readCodex({enemies:{dredger:{...entry,mastery:grade}}},mastery,'dredger')
    assert.equal(info.name,'The Dredger')
    assert.equal(info.pages.length,i+1)
    assert.equal(info.rank,grade)
    assert.equal(info.best.accuracy,'100.00%')
    const leaf=info.pages.at(-1)
    assert.ok(leaf.image&&leaf.note&&leaf.title&&leaf.plate&&leaf.paragraphs.length)
    leaves.push(leaf.art)
    if(i<7)assert.doesNotMatch(JSON.stringify(info),/Tavi|nightshift/)
    else assert.equal(info.next,'')
  }
  assert.equal(new Set(leaves).size,8)
})

test('The Chain Drum has nine distinct plates, reduced motion, controller and small screen support',
  {skip:!process.env.HAVEN_BROWSER_RECORDS,timeout:60000},async t=>{
    const {chromium}=await import('playwright')
    const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome'})
    t.after(()=>browser.close())
    const page=await browser.newPage({viewport:{width:1440,height:900}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    const sources={}
    for(const id of ['mastery','codex','codexPlates','spriteRaster','spriteDredger','spriteWindray','spriteBellhart','spriteFerry',
      'appearance','headAtlas','citizenPortrait','citizenProps','citizenFigure','spriteKeeper','profile','musicianship'])
      sources['haven/'+id+'.js']=await readFile('game/haven/'+id+'.js','utf8')
    for(const name of ['codex.css','heads.json','profile.css'])sources['haven/'+name]=await readFile('game/haven/'+name,'utf8')
    sources.three=await readFile('node_modules/three/build/three.core.min.js','utf8')
    const css=await readFile('game/ui.css','utf8')+await readFile('game/haven/haven.css','utf8')
    await page.setContent('<style>body{margin:0;background:#132638}'+css+'</style><div class="rh-root"></div>')
    await page.evaluate(async ({sources,progress})=>{
      const modules={}
      for(const [key,src]of Object.entries(sources)){
        if(key!=='three'&&!key.endsWith('.js'))continue
        const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}))
        modules[key]=await import(url)
        URL.revokeObjectURL(url)
      }
      window.player={}
      window.settings={reduceMotion:true}
      const ctx={state:{settings:{haven:settings}},THREE:modules.three,modules,sources}
      window.book=modules['haven/codex.js'].createCodex(ctx,document.querySelector('.rh-root'),()=>player)
      window.openProfile=marks=>{
        const self=()=>({...player,sections:modules['haven/musicianship.js'].sections(marks)})
        const peer=()=>({...self(),name:'Kai',sections:modules['haven/musicianship.js'].sections(marks.slice(6))})
        window.profile=modules['haven/profile.js'].createProfile(ctx,document.querySelector('.rh-root'),{self,peer})
        profile.open()
      }
      window.pad=i=>{const b=[];b[i]=true;book.pad(b,[],0)}
      window.start=()=>{window.player=progress;book.open('dredger')}
      window.cel=()=>document.querySelector('.rc-left canvas').toDataURL()
      book.open('dredger')
    },{sources,progress})
    const dir='output/playwright/haven/dredger-book'
    const capture=process.env.HAVEN_CODEX_CAPTURE
    if(capture)await mkdir(dir,{recursive:true})
    const plates=new Set()
    const image=async name=>{
      const pixels=await page.evaluate(()=>cel())
      assert.ok(pixels.length>2000)
      plates.add(pixels)
      if(capture){
        await writeFile(dir+'/'+name+'.png',Buffer.from(pixels.split(',')[1],'base64'))
        await page.screenshot({path:dir+'/'+name+'-book.png'})
      }
    }
    const dialog=page.locator('.rh-codex')
    await image('shadow')
    assert.doesNotMatch(await dialog.textContent(),/Dredger/)
    await page.evaluate(()=>{pad(1);start()})
    for(let i=0;i<8;i++){
      assert.equal(await page.locator('.rc-bound').evaluate(e=>e.scrollHeight-e.clientHeight),0)
      await image('plate-'+i)
      await page.keyboard.press('ArrowRight')
    }
    assert.equal(plates.size,9)
    assert.match(await dialog.textContent(),/Tavi/)
    await page.evaluate(()=>pad(2))
    assert.match(await dialog.textContent(),/The Bellhart/)
    await page.keyboard.press('q')
    assert.match(await dialog.textContent(),/Tavi/)
    for(const [width,height] of [[1280,720],[810,600],[560,320],[390,844],[320,568]]){
      await page.setViewportSize({width,height})
      await page.keyboard.press('Home')
      if(capture)await page.screenshot({path:dir+'/small-'+width+'.png'})
      for(const selector of ['.rh-codex','.rc-label','.rc-bound']){
        const extra=await page.locator(selector).evaluate(n=>n.scrollWidth-n.clientWidth)
        assert.ok(extra<2,selector+' exceeds '+width+' by '+extra)
      }
    }
    const still=await page.evaluate(()=>cel())
    await page.waitForTimeout(225)
    assert.equal(await page.evaluate(()=>cel()),still)
    await page.evaluate(()=>{pad(1);settings.reduceMotion=false;start()})
    await page.waitForFunction(still=>window.cel()!==still,still,{timeout:4000})
    await page.evaluate(()=>book.dispose())
    await page.evaluate(marks=>openProfile(marks),allMarks())
    assert.equal(await page.locator('.hp-guide span').textContent(),'3 songs · 9 runs')
    assert.equal(await page.locator('.hp-records>div').count(),3)
    assert.match(await page.locator('.hp-records').textContent(),/Dredger/)
    for(const [width,height] of [[320,568],[560,320],[810,600],[1280,720],[1440,900]]){
      await page.setViewportSize({width,height})
      if(capture)await page.screenshot({path:dir+'/profile-'+width+'.png'})
      for(const selector of ['.hp-scroll','.hp-records','.hp-ledger','.hp-page']){
        const extra=await page.locator(selector).evaluate(n=>n.scrollWidth-n.clientWidth)
        assert.ok(extra<2,selector+' exceeds '+width+' by '+extra)
      }
    }
    await page.keyboard.press('q')
    assert.equal(await page.locator('.hp-guide span').textContent(),'1 song · 3 runs')
    assert.match(await page.locator('.hp-best').textContent(),/Dredger/)
    await page.evaluate(()=>profile.dispose())
    assert.deepEqual(errors,[])
  })
