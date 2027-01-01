// Isolated profile regression views with synthetic records, the shipped
// pixel-artist modules, and Three textures. No WebGL, accounts or server.
import assert from 'node:assert/strict'
import {mkdir,readFile} from 'node:fs/promises'
import {chromium} from 'playwright'

const out='output/playwright/haven/profile'
await mkdir(out,{recursive:true})
const sources={}
for(const file of ['appearance.js','headAtlas.js','heads.json','citizenPortrait.js','citizenProps.js','citizenFigure.js',
  'spriteRaster.js','spriteKeeper.js','profile.js','profile.css','musicianship.js'])
  sources['haven/'+file]=await readFile('game/haven/'+file,'utf8')
const three=await readFile('node_modules/three/build/three.core.min.js','utf8')
let css=await readFile('game/ui.css','utf8')+await readFile('game/haven/haven.css','utf8')
for(const w of [600,700,800]){
  const data=await readFile('node_modules/@fontsource/barlow/files/barlow-latin-'+w+'-normal.woff2','base64')
  css+='@font-face{font-family:Barlow;font-weight:'+w+';src:url(data:font/woff2;base64,'+data+')}'
}
const browser=await chromium.launch({headless:true})
try{
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.setContent(`<!doctype html><style>body{background:#515549}${css}</style>
    <div class="rh-root"><button id="origin">Journal</button></div>`)
  await page.evaluate(async ({sources,three})=>{
    async function load(source){
      const path=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
      try{return await import(path)}finally{URL.revokeObjectURL(path)}
    }
    const modules={}
    for(const key of Object.keys(sources))if(key.endsWith('.js'))modules[key]=await load(sources[key])
    const ctx={modules,sources,THREE:await load(three)}
    const sections=modules['haven/musicianship.js'].sections
    window.blank={name:'Sable',look:'000000',sections:sections([]),skillPoints:0,enemies:{},hunter:null}
    window.me=blank
    window.other=null
    const run=(song,weapon,accuracy,n,chords,holds,values)=>({song,weapon,accuracy,score:Math.round(accuracy*1e6),
      fullCombo:accuracy>=.95,axes:values.map((v,i)=>v==null?null:{value:v,samples:[14,n,18,43,15,13,chords,holds][i]})})
    const marks=[
      run('bellhart','longsword',.9625,96,4,6,[52,96,47,83,65,47,91,92]),
      run('windray','longsword',.825,220,6,6,[48,83,62,58,68,78,66,86]),
      run('windray','hammer',.89,280,95,0,[38,89,58,70,65,74,79,null]),
      run('bellhart','daggers',.8,141,1,0,[75,80,47,80,62,0,null,null])
    ]
    window.sample={name:'Adria',look:'325213',authenticated:true,skillPoints:2,
      sections:sections(marks),hunter:{rank:'F',score:921000,accuracy:.921,fullCombo:false},
      enemies:{bellhart:{clears:7,mastery:'S',best:marks[0]},windray:{clears:1,mastery:'A',best:marks[2]}}}
    window.partner={...sample,authenticated:false,name:'Rook',look:'153131',sections:sections([marks[2]]),
      enemies:{windray:sample.enemies.windray},skillPoints:1,hunter:null}
    window.profile=modules['haven/profile.js'].createProfile(ctx,document.querySelector('.rh-root'),{
      self:()=>window.me,peer:()=>window.other
    })
    document.querySelector('#origin').focus()
    profile.open()
    await document.fonts.ready
  },{sources,three})
  const marks=page.locator('.hp-rose button strong')
  const capture=async name=>{
    const issues=await page.evaluate(()=>{
      const failures=[]
      const inside=document.querySelector('dialog')
      const box=inside.getBoundingClientRect()
      if(box.left<0||box.top<0||box.right>innerWidth||box.bottom>innerHeight)failures.push('outside viewport')
      for(const item of inside.querySelectorAll('.hp-head,.hp-scroll,.hp-tabs,.hp-page,.hp-ledger,.hp-practice,.hp-controls'))
        if(item.scrollWidth>item.clientWidth+1)failures.push(item.className+' overflow')
      const labels=Array.from(document.querySelectorAll('.hp-rose button'),x=>x.getBoundingClientRect())
      labels.forEach((a,i)=>{
        if(labels.slice(i+1).some(b=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top))
          failures.push('overlap at label '+i)
      })
      return failures
    })
    await page.screenshot({path:out+'/'+name+'.png'})
    assert.deepEqual(issues,[],name)
  }
  await capture('empty')
  assert.deepEqual(await marks.allTextContents(),Array(8).fill('—'))
  assert(await page.locator('.hp-pair').isHidden())
  assert(!/Bellhart|Windray/.test(await page.locator('dialog').innerText()))
  await page.keyboard.press('Escape')
  assert.equal(await page.evaluate(()=>document.activeElement.id),'origin')
  await page.evaluate(()=>{window.me=sample;window.other=partner;profile.open()})
  const portrait=()=>page.locator('canvas').evaluate(el=>el.toDataURL())
  const first=await portrait()
  await capture('keeper')
  assert.equal(await page.locator('.hp-guide span').textContent(),'2 songs · 4 runs')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  assert.match(await page.locator('.hp-reading').innerText(),/28 samples in 2 songs/)
  await capture('longsword')
  await page.keyboard.press('e')
  assert.equal(await page.locator('.hp-name').textContent(),'Rook')
  assert.notEqual(await portrait(),first)
  await page.keyboard.press('ArrowRight')
  await page.getByRole('button',{name:/Holds/}).click()
  assert.deepEqual((await marks.allTextContents()).slice(-2),['79','—'])
  assert.match(await page.locator('.hp-owner').textContent(),/Unverified/)
  await capture('guest')
  await page.evaluate(()=>{window.other=null;profile.refresh()})
  assert.equal(await page.locator('.hp-name').textContent(),'Adria')
  await page.evaluate(()=>profile.pad({5:true},{},0))
  assert.deepEqual((await marks.allTextContents()).slice(-3),['0','—','—'])
  await page.evaluate(()=>profile.pad({0:true},{},0))
  await capture('daggers')
  await page.evaluate(()=>{window.other=partner;profile.refresh();profile.pad({2:true},{},0)})
  assert.equal(await page.locator('.hp-name').textContent(),'Rook')
  await page.evaluate(()=>profile.pad({1:true},{},0))
  assert(!await page.evaluate(()=>profile.isOpen))
  await page.evaluate(()=>profile.open())
  for(const [width,height] of [[1280,720],[820,650],[390,844],[320,568],[667,375]]){
    await page.setViewportSize({width,height})
    await capture('keeper-'+width+'x'+height)
    await page.keyboard.press('PageDown')
    await capture('lower-'+width+'x'+height)
    await page.keyboard.press('PageUp')
  }
  await page.evaluate(()=>{window.me={...sample,name:'W'.repeat(24)};profile.refresh()})
  await capture('long-name')
  await page.keyboard.press('p')
  assert(!await page.evaluate(()=>profile.isOpen))
  await page.evaluate(()=>{profile.open();profile.dispose();profile.open()})
  assert.equal(await page.locator('.rh-profile').count(),0)
  assert.deepEqual(errors,[])
  console.log('Profile controls, guest switching, chart and portrait checks passed. Views in '+out)
}finally{await browser.close()}
