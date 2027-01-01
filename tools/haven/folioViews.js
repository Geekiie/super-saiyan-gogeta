// Isolated visual regression check. No dev server, saved character, or
// room connection is needed. Run with node tools/haven/folioViews.js.
import assert from 'node:assert/strict'
import {mkdir,readFile} from 'node:fs/promises'
import {chromium} from 'playwright'

const dir='output/playwright/haven/folio'
await mkdir(dir,{recursive:true})
const programs={}
for(const name of ['haven.css','village.css','folio.css','dunlin.js','alder.js','latchSurvey.js','folio.js']){
  programs['haven/'+name]=await readFile('game/haven/'+name,'utf8')
}
const browser=await chromium.launch({headless:true})
try {
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.setContent(`<!DOCTYPE html><style>*{box-sizing:border-box}
    body{margin:0;background:#575944} ${programs['haven/haven.css']} ${programs['haven/village.css']}</style>
    <div class="rh-root"><button type="button" id="origin">Journal</button></div>`)
  await page.evaluate(async sources=>{
    const modules={}
    for(const name of Object.keys(sources).filter(key=>key.endsWith('.js'))){
      const path=URL.createObjectURL(new Blob([sources[name]],{type:'text/javascript'}))
      modules[name]=await import(path)
      URL.revokeObjectURL(path)
    }
    const ctx={modules,sources,state:{settings:{haven:{reduceMotion:true}}}}
    window.latch=modules['haven/latchSurvey.js'].createLatchTerrain()
    window.folio=modules['haven/folio.js'].createFolio(ctx,document.querySelector('.rh-root'),{
      onSave(snapshot){window.lastSave=snapshot}
    })
    document.querySelector('#origin').focus()
    folio.visit('dunlin',-9,9)
    folio.open('dunlin')
  },programs)
  const heading=page.locator('.rf-banner h2')
  async function capture(name){
    await page.waitForFunction(()=>document.querySelector('.rf-image').width>0)
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    const data=await page.evaluate(()=>{
      const dialog=document.querySelector('dialog')
      const rect=dialog.getBoundingClientRect()
      const labels=[...document.querySelectorAll('.rf-names span,.rf-you:not([hidden])')].map(p=>p.getBoundingClientRect())
      return {overflow:rect.left<0||rect.right>innerWidth||rect.top<0||rect.bottom>innerHeight||dialog.scrollWidth>dialog.clientWidth+1,
        clash:labels.some((a,i)=>labels.slice(i+1).some(b=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top))}
    })
    assert.deepEqual(data,{overflow:false,clash:false},name)
    await page.screenshot({path:dir+'/'+name+'.png'})
  }
  await capture('fresh')
  assert.equal(await page.locator('.rf-sheets button').count(),1)
  assert(!await page.locator('.rh-folio').innerText().then(t=>/Alder Run|Saffron Mill/.test(t)))
  await page.keyboard.press('Escape')
  assert.equal(await page.evaluate(()=>document.activeElement.id),'origin')
  await page.evaluate(()=>{
    for(let x=-9;x<=14;x++)folio.visit('dunlin',x,5)
    for(let z=5;z>=-6;z--)folio.visit('dunlin',14,z)
    folio.open('dunlin')
  })
  await capture('crossing')
  await page.getByRole('button',{name:'Show place names'}).click()
  assert(await page.locator('.rf-names').isHidden())
  await page.keyboard.press('l')
  assert(await page.locator('.rf-names span').first().isVisible())
  await page.keyboard.press('m')
  assert(!await page.evaluate(()=>folio.isOpen))
  await page.evaluate(()=>{
    for(let x=-30;x<=30;x+=5)for(let z=-17;z<=16;z+=4)folio.visit('dunlin',x,z)
    for(let x=30;x<=49;x++)folio.visit('dunlin',x,6)
    folio.visit('tavern',0,0)
    folio.open('tavern')
  })
  await capture('dunlin')
  await page.evaluate(()=>folio.pad({3:true},{},0))
  await capture('art')
  await page.evaluate(()=>folio.pad({3:true},{},0))
  await page.evaluate(()=>{
    folio.close()
    for(let x=-32;x<=32;x+=6)for(let z=-30;z<=29;z+=5)folio.visit('alder',x,z)
    folio.visit('alder',16,-1)
    folio.open('alder')
  })
  await capture('alder')
  await page.keyboard.press('ArrowLeft')
  assert.equal(await heading.innerText(),'Dunlin')
  assert(await page.locator('.rf-you').isHidden())
  await page.keyboard.press('End')
  assert.equal(await heading.innerText(),'Alder Run')
  await page.keyboard.press('Home')
  assert.equal(await heading.innerText(),'Dunlin')
  await page.getByRole('button',{name:'Alder Run'}).click()
  assert.equal(await heading.innerText(),'Alder Run')
  await page.setViewportSize({width:390,height:844})
  await capture('mobile')
  await page.evaluate(()=>folio.pad({4:true},{},0))
  assert.equal(await heading.innerText(),'Dunlin')
  await capture('narrow')
  await page.setViewportSize({width:844,height:390})
  await capture('short')
  await page.evaluate(()=>folio.pad({1:true},{},0))
  assert(!await page.evaluate(()=>folio.isOpen))
  await page.setViewportSize({width:1440,height:900})
  await page.evaluate(()=>{
    folio.visit('latch',latch.spawn.x,latch.spawn.z)
    folio.open('latch')
  })
  assert.equal(await heading.innerText(),'Latch')
  assert.equal(await page.locator('.rf-sheets button').count(),3)
  assert.match(await page.locator('.rf-image').getAttribute('aria-label'),/Dunlin/)
  assert.doesNotMatch(await page.locator('.rf-image').getAttribute('aria-label'),/The Windray/)
  await capture('salt-road')
  await page.evaluate(()=>{
    folio.close()
    for(const line of latch.routes)for(let j=1;j<line.length;j++) {
      const [x,z]=line[j-1],[u,v]=line[j]
      const n=Math.ceil(Math.hypot(u-x,v-z))
      for(let i=0;i<=n;i++) {
        const a=x+(u-x)*i/n,b=z+(v-z)*i/n
        if(latch.walkable(a,b))folio.visit('latch',a,b)
      }
    }
    folio.visit('latch',0,-6)
    folio.open('latch')
  })
  assert.doesNotMatch(await page.locator('.rf-image').getAttribute('aria-label'),/Hidden ledge/)
  await capture('salt-piers')
  await page.evaluate(()=>{
    folio.close()
    for(const [x,z] of latch.trail)folio.visit('latch',x,z)
    folio.visit('latch',2,8)
    folio.open('latch')
  })
  assert.match(await page.locator('.rf-image').getAttribute('aria-label'),/Hidden ledge/)
  assert.match(await page.locator('.rf-image').getAttribute('aria-label'),/The Windray/)
  await capture('latch')
  await page.keyboard.press('l')
  await capture('latch-art')
  await page.keyboard.press('l')
  await page.getByRole('button',{name:'Latch',exact:true}).click()
  await page.keyboard.press('ArrowRight')
  assert.equal(await heading.innerText(),'Dunlin')
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.sheet),'dunlin')
  await page.evaluate(()=>folio.pad({4:true},{},0))
  assert.equal(await heading.innerText(),'Latch')
  await page.keyboard.press('Home')
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.sheet),'dunlin')
  await page.keyboard.press('End')
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.sheet),'latch')
  for(const [width,height] of [[390,844],[320,640],[844,390],[720,500],[1024,768]]){
    await page.setViewportSize({width,height})
    await capture('latch-'+width)
  }
  await page.keyboard.press('Escape')
  await page.evaluate(()=>{folio.open('alder');folio.dispose()})
  assert.equal(await page.locator('.rh-folio').count(),0)
  assert.deepEqual(errors,[])
  console.log('Atlas input, layout and lifecycle passed. Captured views in '+dir)
} finally {await browser.close()}
