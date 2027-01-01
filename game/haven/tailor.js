// A small painted view through the outfitters' window. Draw directly on
// a pixel grid and composite the actual keeper texels on the sill.
function windowSeat(canvas) {
  const g=canvas.getContext('2d'),W=canvas.width,H=canvas.height
  function r(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))}
  function disc(x,y,radius,color){
    for(let j=-radius;j<=radius;j++){
      const w=Math.floor(Math.sqrt(radius*radius-j*j))
      r(x-w,y+j,2*w+1,1,color)
    }
  }
  let seed=2321
  function roll(n){seed=Math.imul(seed,1664525)+1013904223>>>0;return Math.floor(seed*n/4294967296)}
  for(const [i,color] of ['#394069','#555583','#826283','#bd7c87','#e09a85','#ffc68a','#ffde98'].entries())
    r(0,i*10,W,12,color)
  for(let i=0;i<55;i++)r(roll(W),roll(48),3+roll(25),1+roll(2),'#ffe3a022')
  disc(80,44,13,'#ffd48766');disc(80,44,10,'#ffe499');disc(80,44,8,'#fff6c9')
  for(let i=0;i<17;i++)r(52+roll(44),43+roll(12),4+roll(12),1,'#ffe0a1')
  for(const [x,y] of [[39,31],[33,34],[72,21],[78,19]]){
    r(x-2,y,2,1,'#463754');r(x,y+1,1,1,'#463754');r(x+1,y,2,1,'#463754')
  }
  for(let j=0;j<2;j++)for(let i=0;i<28;i++){
    const x=roll(W),y=48+roll(15)+j*6,h=roll(7)+2,w=roll(6)+3
    const C=j?'#5a455f':'#b07577'
    r(x,y,w,24,C)
    for(let u=0;u<h;u++)r(x+w/2-u*w/(h*2),y-h+u,1+u*w/h,1,C)
    if(!roll(3))r(x+1,y+1,1,2,'#ffbe65')
  }
  for(let y=66;y<92;y++){
    r(0,y,W,1,y<71?'#c18580':y<78?'#835e78':'#514966')
    r(77-roll(7),y,roll(11)+1,1,'#ffcd89')
    for(let j=0;j<6;j++)r(roll(W),y,roll(10)+1,1,roll(2)?'#ffcd8970':'#43375277')
  }
  for(let x=0;x<W;x++){
    const h=Math.max(0,Math.floor(44-Math.sqrt(Math.max(0,47**2-(x-56)**2))))
    r(x,0,1,h+4,'#d7a46b');r(x,0,1,h+3,'#5c414d');r(x,0,1,h+1,'#231f3a')
  }
  for(const x of [0,102]){
    r(x,0,10,94,'#242039');r(x+3,0,4,94,'#392946')
    for(const y of [21,24,30,74,79,86]){r(x-3,y,16,3,'#322038');r(x-3,y,16,1,'#986047')}
  }
  for(let i=0;i<180;i++){
    const a=roll(27)
    r(roll(2)?a:109-a,80+roll(14)-a/4,1+roll(4),1+roll(4),['#1e2438','#36324a','#514052','#8e5653'][roll(4)])
  }
  r(0,92,112,20,'#302940')
  for(let i=0;i<6;i++)r(0,92+i*3,W,1,i===0?'#e8a16c':'#644356')
  for(let i=0;i<100;i++)r(roll(W),93+roll(16),roll(17)+2,1,roll(2)?'#bf764945':'#0d122766')
  for(let j=0;j<5;j++)r(39+Math.abs(j-2)*2,97+j,34-Math.abs(j-2)*4,1,'#18152edb')
  return g.getImageData(0,0,W,H)
}

export const guardFrame={width:128,height:126,x:54,y:113}
export function drawGuard(raster,rig,heads,weapon,t){
  raster.draw(rig.drawKeeper,{heads,t,weapon,lean:2,drop:1.25*Math.sin(3.5*t),
    step:0,wake:0,arm:0,reach:49,fall:0,footTravel:0,stride:weapon==='daggers'?36:30,
    blink:t%4>3.88,angle:rig.restingAngle(weapon,t)})
}
export function createTailor(ctx,root,s) {
  const mod=k=>ctx.modules['haven/'+k+'.js']
  const {resolveLook,validLook,swatches,cuts,defaultLook}=mod('appearance')
  const d=document.createElement('dialog'),style=document.createElement('style')
  d.className='rh-tailor'
  d.setAttribute('aria-labelledby','rh-tailor-title')
  style.textContent=ctx.sources['haven/tailor.css']
  d.innerHTML=`<div class="rt-frame">
    <div class="rt-scene">
      <canvas width="112" height="110" aria-label="Keeper preview"></canvas>
      <button type="button" id="rh-portrait" aria-pressed="false" aria-label="Close-up"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="6" cy="6" r="4.5"/><path d="M9.5 9.5 15 15M3.5 6h5"/><path class="rt-plus" d="M6 3.5v5"/></svg><span>Close-up</span></button>
      <button type="button" id="rh-stance" title="Preview battle stance (F)">Battle stance</button>
      <div class="rt-spin">
        <button id="rh-turn-left" aria-label="Turn left">‹</button>
        <button id="rh-pace">Walk</button>
        <button id="rh-turn-right" aria-label="Turn right">›</button>
      </div>
    </div>
    <div class="rt-work">
      <small>Reedwake &nbsp; ✦ &nbsp; Outfitter</small>
      <h2 id="rh-tailor-title">Create your keeper</h2>
      <label class="rt-name">Name <input maxlength="24" spellcheck="false" autocomplete="off" aria-label="Keeper name"></label>
      <div class="rt-picks"></div>
      <p role="status"></p>
      <div class="rt-end">
        <button id="rh-random">Shuffle</button>
        <button id="rh-undo">Cancel</button>
        <button id="rh-sew">Save</button>
      </div>
    </div>
  </div>`
  root.append(style,d)
  const $=selector=>d.querySelector(selector)
  const canvas=$('canvas'),g=canvas.getContext('2d'),bg=windowSeat(canvas)
  const actor=mod('citizenFigure'),artist=mod('citizenProps'),portrait=mod('citizenPortrait')
  const name=$('input')
  let draft,face,sheet,pixels,dir=1,running=false,busy=false,save,timer=0,start=0,help,selected=0
  const lens=$('#rh-portrait'),image=document.createElement('canvas')
  image.width=112;image.height=110
  const art=image.getContext('2d')
  g.imageSmoothingEnabled=false
  const rig=mod('spriteKeeper'),stance=$('#rh-stance'),paceButton=$('#rh-pace')
  const weapons=['longsword','hammer','daggers']
  let detail=false,fighting=false,weapon=0,mirror=false,battle
  function zoom(value){
    detail=value
    canvas.width=detail?41:fighting?guardFrame.width:112
    canvas.height=detail?40:fighting?guardFrame.height:110
    g.imageSmoothingEnabled=false
    lens.setAttribute('aria-pressed',String(value))
    lens.querySelector('span').textContent=value?'Full body':'Close-up'
    if(sheet)paint()
  }
  lens.onclick=()=>zoom(!detail)
  function labelPose(){
    stance.textContent=fighting?'Town view':'Battle stance'
    paceButton.textContent=fighting?['Longsword','Hammer','Daggers'][weapon]:running?'Stand':'Walk'
    paceButton.title=fighting?'Preview next weapon':'Toggle walking'
  }
  function toggleStance(){
    fighting=!fighting
    labelPose()
    zoom(detail)
  }
  stance.onclick=toggleStance
  const fields=['Hair style','Hair','Skin','Eyes','Coat','Scarf']
  const groups=fields.map((field,i)=>{
    const row=document.createElement('div')
    row.className=i?'rt-dyes':'rt-cuts'
    row.setAttribute('role','group')
    row.setAttribute('aria-label',field)
    row.innerHTML='<header><b>'+field+'</b><span></span></header><div></div>'
    $('.rt-picks').append(row)
    const set=i?swatches[i-1]:cuts.map(name=>({name}))
    const buttons=set.map(({name,hex},j)=>{
      const button=document.createElement('button')
      if(!i)button.textContent=name
      else button.style.setProperty('--dye',hex)
      button.dataset.choice=i;button.dataset.value=j
      button.title=name
      button.setAttribute('aria-label',field+' · '+name)
      button.onclick=()=>change(i,j)
      row.lastElementChild.append(button)
      return button
    })
    return {row,buttons,set}
  })
  function paint() {
    const time=ctx.state.settings.haven.reduceMotion?(running?.16:0):(performance.now()-start)*.001
    if(fighting){
      drawGuard(battle,rig,face,weapons[weapon],time)
      const {width,height}=guardFrame
      pixels.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(battle.texture.image.data.buffer),width,height),0,0)
      art.putImageData(bg,0,0)
      g.save()
      if(mirror){g.translate(canvas.width,0);g.scale(-1,1)}
      if(detail)g.translate(-38,-32)
      g.drawImage(image,0,0,112,110,0,0,width,height)
      g.drawImage(pixels,0,0)
      g.restore()
      return
    }
    const yaw=dir*Math.PI/4
    sheet.draw(actor.drawFigure,{heads:face,role:'keeper',artist,portrait,act:'idle',time,phase:time*10,
      effort:running?1:0,run:0,weapon:s.weapon,side:Math.abs(Math.sin(yaw)),front:Math.cos(yaw),
      blink:time%4>3.88})
    art.putImageData(bg,0,0)
    pixels.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(sheet.texture.image.data.buffer),112,96),0,0)
    art.save()
    if(dir>4){art.translate(112,0);art.scale(-1,1)}
    art.drawImage(pixels,0,0,112,96,0,13,112,96)
    art.restore()
    if(detail)g.drawImage(image,-36,-21)
    else g.drawImage(image,0,0)
  }
  function redraw(){
    const suit=resolveLook(ctx,draft)
    if(!sheet){
      sheet=mod('spriteRaster').createRaster(ctx.THREE,112,96,56,86,suit.palette)
      const {width,height,x,y}=guardFrame
      battle=mod('spriteRaster').createRaster(ctx.THREE,width,height,x,y,suit.palette)
      pixels=document.createElement('canvas');pixels.width=width;pixels.height=height
    }else {sheet.recolor(suit.palette);battle.recolor(suit.palette)}
    face=suit.heads
    d.dataset.look=draft
    groups.forEach(({row,buttons,set},i)=>{
      row.querySelector('span').textContent=i?set[draft[i]].name:''
      buttons.forEach((button,j)=>{
        const on=j===+draft[i]
        button.tabIndex=on?0:-1
        button.setAttribute('aria-pressed',String(on))
      })
    })
    paint()
  }
  function change(i,j){
    if(busy)return
    selected=i
    const n=groups[i].buttons.length
    draft=draft.slice(0,i)+(j+n)%n+draft.slice(i+1)
    redraw()
    groups[i].buttons[draft[i]].focus({preventScroll:true})
  }
  function turn(n){
    if(fighting)mirror=!mirror
    else dir=(dir+n+8)%8
    paint()
  }
  $('#rh-turn-left').onclick=()=>turn(-1)
  $('#rh-turn-right').onclick=()=>turn(1)
  function pace(){
    if(fighting)weapon=(weapon+1)%weapons.length
    else running=!running
    labelPose()
    paint()
  }
  $('#rh-pace').onclick=pace
  $('#rh-random').onclick=()=>{if(!busy){draft=groups.map(({buttons})=>Math.floor(Math.random()*buttons.length)).join('');redraw()}}
  $('#rh-undo').onclick=()=>{if(!busy)d.close()}
  d.oncancel=e=>{if(busy)e.preventDefault()}
  d.onclose=()=>{if(!d.open){clearInterval(timer);save=null}}
  $('#rh-sew').onclick=async()=>{
    if(busy)return
    const alias=name.value.trim().replace(/\s+/g,' ')
    if(!$('.rt-name').hidden&&!mod('passport').keeperName(alias)){
      $('p').textContent='Choose a name of 1–24 characters.'
      name.focus()
      return
    }
    busy=true
    $('#rh-sew').disabled=true
    try{await save(draft,alias);d.close()}
    catch(e){$('p').textContent=e.message||'Could not save this outfit.'}
    finally{busy=false;$('#rh-sew').disabled=false}
  }
  d.onkeydown=e=>{
    if(e.target===name){
      if(e.code==='Enter'){e.preventDefault();$('#rh-sew').click()}
      return
    }
    if(e.code==='KeyF'&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
      e.preventDefault()
      if(!e.repeat)toggleStance()
      return
    }
    if(e.code==='KeyZ'&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
      e.preventDefault()
      if(!e.repeat)zoom(!detail)
      return
    }
    const i=Number(e.target.dataset.choice)
    const dx=+(e.key==='ArrowRight')-+(e.key==='ArrowLeft'),dy=+(e.key==='ArrowDown')-+(e.key==='ArrowUp')
    if(!Number.isInteger(i)||!(dx||dy))return
    e.preventDefault()
    const row=(i+dy+fields.length)%fields.length
    change(row,+draft[row]+dx)
  }
  function open(look,write,options={}){
    if(d.open)return
    draft=validLook(look)?look:defaultLook
    hints()
    clearInterval(timer)
    start=performance.now()
    dir=1;running=false;save=write
    $('.rt-name').hidden=options.name===undefined
    name.value=options.name??''
    $('h2').textContent=options.create?'Create your keeper':'Customize keeper'
    fighting=mirror=false
    weapon=Math.max(0,weapons.indexOf(s.selected?.weapon??s.weapon))
    labelPose()
    help=options.help??'Apply this look to your keeper.'
    $('p').textContent=help
    selected=0
    zoom(false)
    redraw()
    d.showModal()
    groups[0].buttons[draft[0]].focus({preventScroll:true})
    if(!ctx.state.settings.haven.reduceMotion)timer=setInterval(paint,50)
  }
  function pad(b,prev){
    const hit=i=>b[i]&&!prev[i]
    if(hit(1))return $('#rh-undo').click()
    if(hit(0))return $('#rh-sew').click()
    if(hit(4)||hit(5))return turn(hit(5)?1:-1)
    if(hit(2))return pace()
    if(hit(11))return toggleStance()
    if(hit(10))return zoom(!detail)
    if(hit(3))return $('#rh-random').click()
    const dy=+hit(13)-+hit(12),dx=+hit(15)-+hit(14)
    if(dx||dy){
      const i=(selected+dy+fields.length)%fields.length
      change(i,+draft[i]+dx)
      groups[i].buttons[draft[i]].scrollIntoView({block:'nearest'})
    }
  }
  function hints(){
    d.toggleAttribute('data-controller',!!ctx.state.gamepad)
    lens.dataset.key=ctx.state.gamepad?'L3':'Z'
    stance.dataset.key=ctx.state.gamepad?'R3':'F'
  }
  function dispose(){clearInterval(timer);sheet?.texture.dispose();battle?.texture.dispose();d.remove();style.remove()}
  return {open,pad,hints,dispose,get isOpen(){return d.open}}
}
