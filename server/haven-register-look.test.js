import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdir,readFile } from 'node:fs/promises'

// The register owns drafts, saves, account identity and the live portrait.
// Substitute only the editor dialog and account replies to exercise a
// delayed save and an account change while a second modal has focus.
test('Keeper drafts stay local until creation and existing appearances survive reload',
  {skip:process.env.HAVEN_BROWSER_PASSPORT!=='1',timeout:30000},async t=>{
  const {chromium}=await import('playwright')
  const {build}=await import('esbuild')
  const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome'})
  t.after(()=>browser.close())
  const page=await browser.newPage({viewport:{width:1080,height:720}})
  page.setDefaultTimeout(4000)
  const errors=[],posts=[]
  page.on('pageerror',e=>errors.push(e.message))
  const read=f=>readFile(new URL('../game/'+f,import.meta.url),'utf8')
  const [ui,haven,styles]=await Promise.all(['ui.css','haven/haven.css','haven/passport.css'].map(read))
  const bundle=await build({stdin:{resolveDir:process.cwd(),contents:`
    import * as THREE from 'three'
    import {createPassport} from './game/haven/passport.js'
    import * as spriteRaster from './game/haven/spriteRaster.js'
    import * as spriteKeeper from './game/haven/spriteKeeper.js'
    import * as citizenFigure from './game/haven/citizenFigure.js'
    import * as citizenPortrait from './game/haven/citizenPortrait.js'
    import * as citizenProps from './game/haven/citizenProps.js'
    import * as headAtlas from './game/haven/headAtlas.js'
    import * as appearance from './game/haven/appearance.js'
    import heads from './game/haven/heads.json'
    const modules={}
    for(const [key,value] of Object.entries({spriteRaster,spriteKeeper,citizenFigure,citizenPortrait,citizenProps,headAtlas,appearance}))
      modules['haven/'+key+'.js']=value
    const root=document.querySelector('.rh-root'),editor=document.querySelector('#editor')
    window.changes=[]
    window.passport=createPassport({THREE,modules,localRooms:true,sources:{
      'haven/heads.json':JSON.stringify(heads),'haven/passport.css':${JSON.stringify(styles)}}},
      root,{changed:(a,c)=>window.changes.push(c?.look),customize(initial,save){
        window.initial=initial
        editor.showModal()
        window.apply=async look=>{
          try {await save(look); editor.close();return 'done'}
          catch(e){return e.message}
        }
      }})
    document.querySelector('#register').onclick=passport.open
  `},bundle:true,write:false,format:'iife'})
  const html=`<!doctype html><style>${ui}${haven} body{background:#445c65}</style>
    <div class="rh-root"><button id="register">Register</button></div>
    <dialog id="editor"><button id="child">Select</button></dialog><script src="/app.js"></script>`
  let account={id:'abc',displayName:'Mina'},character=null,deny=false
  await page.route('**/*',route=>{
    const req=route.request(),path=new URL(req.url()).pathname
    if(path==='/') return route.fulfill({contentType:'text/html',body:html})
    if(path==='/app.js')return route.fulfill({contentType:'text/javascript',body:bundle.outputFiles[0].text})
    if(path==='/haven/account/session')return route.fulfill({json:{account,expiresAt:Date.now()+90000}})
    if(path==='/haven/character/view')return route.fulfill({json:{character}})
    if(path!=='/haven/character/look'&&path!=='/haven/character/create')return route.abort()
    const body=req.postDataJSON()
    posts.push([path,body])
    if(deny)return route.fulfill({status:429,json:{error:'rate_limited'}})
    character=character?{...character,look:body.look,revision:character.revision+1}:
      {id:'k',name:body.name,look:body.look,skillPoints:0,revision:1}
    return route.fulfill({json:{character}})
  })
  const photo=async name=>{
    if(process.env.HAVEN_PASSPORT_SHOTS==='1'){
      const dir='output/playwright/haven/passport'
      await mkdir(dir,{recursive:true})
      await page.screenshot({path:dir+'/'+name+'.png'})
    }
  }
  const apply=value=>page.evaluate(look=>window.apply(look),value)
  const portrait=()=>page.locator('.rp-keeper canvas').evaluate(c=>{
    const rgb=c.getContext('2d').getImageData(0,0,c.width,c.height).data
    return rgb.reduce((h,n)=>Math.imul(31,h)+n,0)
  })
  const focus=()=>page.evaluate(()=>document.activeElement.id)
  const pad=buttons=>page.evaluate(b=>passport.pad(b,[],b.length?0:1),buttons)
  await page.goto('http://localhost:5173/?localRooms')
  await page.click('#register')
  await page.waitForSelector('#rh-create-look')
  const original=await portrait()
  await page.fill('#rh-keeper-name','Reed')
  await pad([])
  assert.equal(await focus(),'rh-create-look')
  await pad([true])
  assert.equal(await focus(),'child')
  await page.keyboard.press('Escape')
  await page.waitForSelector('#editor',{state:'hidden'})
  assert.equal(await focus(),'rh-create-look')
  assert.equal(await portrait(),original)
  await page.keyboard.press('Enter')
  assert.match(await apply('bad'),/colors/)
  assert.equal(await apply('135627'),'done')
  const draft=await portrait()
  assert.notEqual(draft,original)
  assert.deepEqual(posts,[])
  await photo('look-draft')
  await page.click('#rh-create-keeper')
  await page.waitForSelector('#rh-edit-look')
  assert.deepEqual(posts,[['/haven/character/create',{accountId:'abc',name:'Reed',look:'135627'}]])
  assert.equal(await portrait(),draft)
  await page.click('#rh-edit-look')
  assert.equal(await page.evaluate(()=>window.initial),'135627')
  deny=true
  assert.match(await apply('074003'),/Too many requests/)
  assert.equal(await focus(),'child')
  assert.equal(await portrait(),draft)
  deny=false
  assert.equal(await apply('074003'),'done')
  assert.equal(await focus(),'rh-edit-look')
  const next=await portrait()
  assert.notEqual(next,draft)
  assert.deepEqual(posts.at(-1),['/haven/character/look',{accountId:'abc',look:'074003'}])
  assert.equal(await page.evaluate(()=>window.changes.at(-1)),'074003')
  await photo('look-saved')
  await page.reload()
  await page.click('#register')
  await page.waitForSelector('#rh-edit-look')
  assert.equal(await portrait(),next)
  await page.setViewportSize({width:345,height:580})
  await photo('look-narrow')
  assert.ok(await page.locator('.rh-passport').evaluate(d=>d.scrollWidth<=d.clientWidth+1))
  await page.keyboard.press('Escape')
  await page.waitForSelector('.rh-passport',{state:'hidden'})
  // A separate game menu can use the same endpoint without opening the
  // register. A stale editor targeting another keeper must never send.
  await assert.rejects(page.evaluate(()=>passport.saveLook('314154','other')),/session changed/)
  await page.evaluate(()=>passport.saveLook('074003','k'))
  assert.equal(posts.length,3)
  await page.evaluate(()=>passport.saveLook('012343','k'))
  assert.deepEqual(posts[3],['/haven/character/look',{accountId:'abc',look:'012343'}])
  assert.equal(await page.evaluate(()=>passport.isOpen),false)
  await page.click('#register')
  await page.click('#rh-edit-look')
  assert.equal(await page.evaluate(()=>window.initial),'012343')
  account={id:'new',displayName:'Fern'}
  character=null
  await page.evaluate(()=>passport.refresh())
  assert.match(await apply('314154'),/session changed/)
  assert.equal(posts.length,4)
  await page.keyboard.press('Escape')
  await page.waitForSelector('#rh-create-look')
  assert.equal(await portrait(),original)
  assert.equal(await page.inputValue('#rh-keeper-name'),'Fern')
  assert.deepEqual(errors,[])
})
