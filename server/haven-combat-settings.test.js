import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,mkdir} from 'node:fs/promises'
import {defaults,normalizeSettings} from '../game/haven/settings.js'

const keys=['personalFx','partyFx','enemyFx','cameraShake','cameraMotion','backgroundFx']
const values=settings=>keys.map(key=>settings[key])

test('Combat intensity migrates old saves and retains independently chosen stops',()=>{
  const legacy={...defaults(),audioOffset:37,reduceMotion:true,reduceFlashes:true}
  for(const key of keys)delete legacy[key]
  assert.deepEqual(values(normalizeSettings(legacy)),[1,1,1,1,1,1])
  const settings=normalizeSettings({...legacy,personalFx:0,partyFx:.32,enemyFx:-4,
    cameraShake:1.8,cameraMotion:'',backgroundFx:NaN})
  assert.deepEqual(values(settings),[0,.3,0,1,1,1])
  assert.equal(settings.audioOffset,37)
  assert.equal(settings.reduceMotion,true)
  assert.equal(settings.reduceFlashes,true)
  for(let i=0;i<=20;i++){
    keys.forEach((key,j)=>settings[key]=((i+j)%21)/20)
    assert.deepEqual(normalizeSettings(JSON.parse(JSON.stringify(settings))),settings)
  }
})

// HAVEN_BROWSER_RECORDS=1 runs the real shadow-DOM menu and highway preview.
// HAVEN_FX_CAPTURE=1 additionally records the layout at each viewport size.
test('Combat tab supports keyboard and controller, scoped reset, reopening and small displays',
  {skip:!process.env.HAVEN_BROWSER_RECORDS,timeout:60000},async t=>{
    const {chromium}=await import('playwright')
    const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome'})
    t.after(()=>browser.close())
    const page=await browser.newPage({viewport:{width:960,height:540}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    const dir='output/playwright/haven/combat-settings'
    const capture=process.env.HAVEN_FX_CAPTURE
    if(capture)await mkdir(dir,{recursive:true})
    const shot=async tag=>{if(capture)await page.screenshot({path:dir+'/'+tag+'.png'})}
    let css=await readFile('game/ui.css','utf8')+await readFile('game/haven/haven.css','utf8')
    for(const weight of [600,700]){
      const font=await readFile('node_modules/@fontsource/barlow/files/barlow-latin-'+weight+'-normal.woff2','base64')
      css+='@font-face{font-family:Barlow;font-weight:'+weight+';src:url(data:font/woff2;base64,'+font+')}'
    }
    await page.setContent('<style>body{margin:0;background:#132638}'+css+'</style><div class="rh-root"></div>')
    const modules={}
    for(const name of ['settings','highway']){
      const file='haven/'+name+'.js'
      modules[file]=await readFile('game/'+file,'utf8')
    }
    await page.evaluate(async sources=>{
      const modules={}
      for(const [key,source] of Object.entries(sources)){
        const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
        modules[key]=await import(url)
        URL.revokeObjectURL(url)
      }
      const api=modules['haven/settings.js']
      window.last={...api.defaults(),inputOffset:36,visualOffset:-71,music:.43}
      window.start=()=>{
        window.menu?.dispose()
        const current=structuredClone(last)
        const ctx={modules,save:()=>{window.last=structuredClone(current)}}
        window.menu=api.createSettings(ctx,document.querySelector('.rh-root'),current)
        menu.open(5)
      }
      window.pad=(key,direction=0)=>{
        const buttons=[]
        buttons[key]=true
        menu.pad(buttons,[],direction)
      }
      start()
      await document.fonts.ready
    },modules)
    const press=key=>page.keyboard.press(key)
    const selected=()=>page.locator('[role=tab][aria-selected=true]').getAttribute('id')
    const saved=()=>page.evaluate(()=>last)
    await press('End')
    assert.equal(await selected(),'tab4')
    for(const [i,key] of keys.entries()){
      await press('Tab')
      const input=page.locator('#'+key)
      assert.ok(await input.evaluate(e=>e.matches(':focus')))
      assert.equal(await input.getAttribute('aria-valuetext'),'100%')
      assert.equal(await input.getAttribute('step'),'0.05')
      await press('Home')
      for(let j=0;j<i*3;j++)await press('ArrowRight')
      assert.equal(await input.getAttribute('aria-valuetext'),(i*15)+'%')
    }
    assert.deepEqual(values(await saved()),[0,.15,.3,.45,.6,.75])
    await page.click('#tab3')
    await page.check('#reduceMotion')
    await page.check('#reduceFlashes')
    await page.click('.done')
    await page.evaluate(()=>{start(); pad(4)})
    assert.equal(await selected(),'tab4')
    assert.match(await page.textContent('.access-note'),/Reduce motion.*Reduce flashes/)
    await page.evaluate(()=>{pad(13,1);pad(15)})
    assert.equal((await saved()).personalFx,.05)
    for(const [width,height] of [[1440,900],[960,540],[768,500],[720,870],[390,844],[320,640]]){
      await page.setViewportSize({width,height})
      const layout=await page.locator('dialog').evaluate(dialog=>{
        const main=dialog.querySelector('main'),nav=dialog.querySelector('nav')
        return {width:dialog.scrollWidth-dialog.clientWidth,nav:nav.scrollWidth-nav.clientWidth,
          x:main.scrollWidth-main.clientWidth,y:main.scrollHeight-main.clientHeight}
      })
      await shot('combat-'+width)
      assert.ok(layout.width<2&&layout.x<2&&layout.nav<2,JSON.stringify({width,layout}))
      if(width>=960)assert.ok(layout.y<2,JSON.stringify({width,layout}))
    }
    await page.evaluate(()=>{for(let i=0;i<5;i++)pad(13,1);pad(14)})
    assert.equal((await saved()).backgroundFx,.7)
    await shot('pad-narrow')
    await page.evaluate(()=>{pad(13,1);pad(0)})
    assert.equal(await page.textContent('dialog .reset'),'Confirm reset')
    assert.equal((await saved()).backgroundFx,.7)
    await page.evaluate(()=>pad(0))
    assert.deepEqual(await saved(),{...defaults(),inputOffset:36,visualOffset:-71,music:.43,
      reduceMotion:true,reduceFlashes:true})
    await page.evaluate(()=>{pad(5);pad(5)})
    assert.equal(await selected(),'tab1')
    await page.evaluate(()=>pad(1))
    assert.equal(await page.isVisible('dialog'),false)
    await page.evaluate(()=>menu.dispose())
    assert.deepEqual(errors,[])
  })
