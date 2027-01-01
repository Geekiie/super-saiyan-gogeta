// The judgement clock owns both the effect and its lockout. Resuming a
// paused song, seeking a replay or rebuilding the HUD cannot spend SP.
const names=['Ghost Note','Cold Fingers','Overclock','Riposte']
const inks=['#84f3c8','#8ce6ff','#ff876c','#ffcc74']
const padKeys=['Y','←','↑','→','↓']
const defaults=['Space','Z','X','.','/']
const label=(el,value)=>{if(el.textContent!==value)el.textContent=value}
const attr=(el,key,value)=>{if(el.dataset[key]!==String(value))el.dataset[key]=value}

export function createArtsHud(ctx,root){
  const style=document.createElement('style')
  style.textContent=ctx.sources['haven/artsHud.css']
  const rack=document.createElement('div')
  rack.className='rh-arts-hud'
  rack.hidden=true
  rack.setAttribute('role','group')
  rack.setAttribute('aria-label','Keeper arts')
  rack.innerHTML=`
    <div class="ra-meter">
      <strong></strong>
      <div class="ra-pool" aria-hidden="true"><i></i></div>
      <span class="ra-state"></span><b class="ra-clock"></b>
    </div>
    <div class="ra-chords">
      <kbd></kbd><span>+</span>
      ${names.map((name,i)=>`<div data-slot="${i}" style="--ink:${inks[i]}">
        <kbd></kbd><canvas aria-hidden="true"></canvas><span>${name}</span>
      </div>`).join('')}
    </div>
    <i class="ra-window" aria-hidden="true"></i>`
  root.append(style,rack)
  const get=s=>rack.querySelector(s)
  const slots=Array.from(rack.querySelectorAll('[data-slot]'))
  const chords=rack.querySelectorAll('kbd')
  const amount=get('strong'),pool=get('.ra-pool i')
  const state=get('.ra-state'),clock=get('.ra-clock'),remaining=get('.ra-window')
  const {drawArt}=ctx.modules['haven/artsBook.js']
  slots.forEach((slot,i)=>drawArt(slot.querySelector('canvas'),i))
  let previous='',lastTick=-1

  function draw(info){
    if(!info?.mask){
      if(!rack.hidden)rack.hidden=true
      return
    }
    const {active,mask,time,until,start,uses,ghosts,pad,modifier,notice}=info
    const keys=pad?padKeys:info.keys??defaults
    const layout=mask+'|'+keys.join('|')
    if(previous!==layout){
      previous=layout
      attr(rack,'mask',mask)
      attr(rack,'count',slots.filter((_,i)=>mask&(1<<i)).length)
      chords.forEach((key,i)=>label(key,i&&keys[i]==='Space'?'Spc':keys[i]))
      for(const [i,slot] of slots.entries()){
        slot.hidden=!(mask&(1<<i))
        slot.setAttribute('aria-label',names[i]+' · '+keys[0]+' + '+keys[i+1])
      }
    }
    const sp=Math.floor(info.sp)
    const locked=uses>0&&until>time
    const spent=locked&&active<0
    const slot=spent?0:active
    const windup=active===2&&time<start+700
    const tick=locked?Math.ceil((until-time)/100):0
    if(rack.hidden)rack.hidden=false
    if(rack.dataset.sp!==String(sp)){
      attr(rack,'sp',sp)
      label(amount,sp+' SP')
      pool.style.transform='scaleX('+sp/100+')'
    }
    if(rack.dataset.active!==String(active)){
      attr(rack,'active',active)
      slots.forEach((el,i)=>el.classList.toggle('ra-lit',i===active))
    }
    attr(rack,'modifier',!!modifier)
    attr(rack,'until',until)
    attr(rack,'uses',uses)
    attr(rack,'ghosts',ghosts)
    attr(rack,'locked',locked)
    attr(rack,'low',sp<40)
    if(rack.dataset.emphasis!==String(slot)){
      attr(rack,'emphasis',slot)
      rack.style.setProperty('--ink',inks[slot]??'#ffdc99')
    }
    if(tick!==lastTick){
      lastTick=tick
      label(clock,tick?(tick/10).toFixed(1)+'s':'')
      remaining.style.transform='scaleX('+Math.min(1,tick/100)+')'
    }
    const warning=!spent&&notice&&notice!==names[slot]
    const effect=spent?'Ghost spent':windup?'Speeding up':rack.dataset.count==='1'?'Active':names[slot]
    label(state,warning?notice:locked?effect:sp<40?'Need 40 SP':'40 SP · 10s')
  }
  return {draw,dispose(){rack.remove();style.remove()}}
}
