// The chart only reads the keeper's book. No marks or character state
// are written while inspecting a keeper, another weapon or a room guest.
const instruments={all:'All marks',longsword:'Longsword',hammer:'Hammer',daggers:'Daggers'}
const pages=Object.keys(instruments)
const creatures={bellhart:'Bellhart',windray:'Windray',dredger:'Dredger'}
const skills=[
  ['Speed','Landing close pairs of notes in quick succession.'],
  ['Accuracy','Timing across all notes, including missed notes and releases.'],
  ['Stamina','Keeping time through dense four-second passages.'],
  ['Reading','Following guard changes and sudden shifts in note spacing.'],
  ['Coordination','Switching hands quickly or playing with both hands together.'],
  ['Technique','Repeating a finger, reversing direction or playing around a hold.'],
  ['Chords','The weakest hit in each group of simultaneous notes.'],
  ['Holds','The weaker of the initial press and the release.']
]
const glyphs={
  all:'M12 1l2.5 8.5L23 12l-8.5 2.5L12 23l-2.5-8.5L1 12l8.5-2.5Z M6 6l2 2m10-2-2 2m2 10-2-2M6 18l2-2',
  longsword:'M7 14 17 3l5-1-1 5L10 17z M4 12l8 8m-4-4-5 5m-1-2 3 3',
  hammer:'M11 11 2 20l2 2 9-9 M6 8l6-6 2 1v2l5 5h2l1 2-6 6-2-1v-2l-5-5H7z M10 11l5-5m-2 8 5-5',
  daggers:'M5 16 4 6l1-4 3 3 1 10 M3 17l8-2m-4 1 1 6 M14 15l3-9 4-3 1 4-5 10m-5-3 7 4m-4-2-3 6',
  close:'M5 5l14 14M19 5 5 19'
}
const icon=key=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="${glyphs[key]}"/></svg>`
const count=(n,word)=>n+' '+word+(n===1?'':'s')
const score=n=>n.toLocaleString('en-US')
// Two engraved fronds curl around the top of the portrait.
const border=`<svg class="hp-fronds" viewBox="0 0 140 62" aria-hidden="true" fill="none">
  ${['','translate(140) scale(-1 1)'].map(t=>`<g transform="${t}" stroke="#c5ac73" stroke-width=".65">
    <path d="M-2 53C-1 27 19 18 34 8Q43 1 53 0C38-4 24 5 19 10C11 18 3 13 6 8C8 4 14 7 11 10Q9 11 9 9"/>
    <path d="M0 42Q-3 23 13 17Q26 12 27 8M4 31Q8 22 15 20Q24 17 26 13"/>
    <path d="M3 34Q6 24 17 19Q7 19 3 34M0 29Q-2 19 4 13Q6 18 0 29M25 14Q28 6 41 3Q36 8 25 14" fill="#8d8c6a" stroke="none"/>
    <path d="M19 1L20 5 24 6 20 7 19 11 18 7 14 6 18 5Z" stroke="none" fill="#f2d299"/>
    <circle cx="44" cy="3" r=".85" fill="#f2d299" stroke="none"/>
  </g>`).join('')}
  <path d="M69 -6L71 -6 73 -1 78 0 73 1 70 7 67 1 62 0 67 -1Z" fill="#112a32" stroke="#debd7d" stroke-width=".7"/>
  <path d="M70 -4L72 0 70 4 68 0Z" fill="#82d9ba"/>
</svg>`

// A new pixel plate at the lamp on the outer breakwater. Use the actual
// sprite artist so the portrait shares the outfit, silhouette and palette.
function breakwater(canvas,ctx,look,weapon){
  const g=canvas.getContext('2d')
  const r=(x,y,w,h,ink)=>{g.fillStyle='#'+ink;g.fillRect(Math.round(x),Math.round(y),w,h)}
  function disk(x,y,radius,ink){
    for(let i=-radius;i<=radius;i++){
      const span=Math.floor(Math.sqrt(radius*radius-i*i))
      r(x-span,y+i,span*2+1,1,ink)
    }
  }
  for(const [i,c] of ['202749','283556','344868','475f7d','5d788c','84919a','b3a09a','eeb595','ffd5a1'].entries())r(0,i*8,140,9,c)
  for(const [x,y] of [[41,11],[30,27],[36,36],[50,20],[83,13],[102,25],[121,35],[113,20],[15,41],[66,6],[91,28],[26,51]]){
    r(x,y,1,1,'ffedba')
    if(y%2){r(x-1,y,3,1,'ffedba80');r(x,y-2,1,5,'ffedba65')}
  }
  disk(98,39,17,'ffda8733');disk(98,39,14,'ffe4b650');disk(98,39,11,'ffecb8');disk(99,38,10,'fff5d0')
  for(const [x,y,w] of [[9,38,32],[26,41,20],[103,32,20],[86,43,29],[100,39,32],[0,49,58],[87,54,55]]){
    r(x,y,w,1,'ffcc9d80');r(x+7,y-2,w-13,2,'ffdeab55');r(x-3,y+2,11,1,'ffd9a377')
  }
  for(const [x,y] of [[42,40],[36,43],[114,49]]){
    r(x-2,y,2,1,'423958');r(x,y+1,1,1,'423958');r(x+1,y,2,1,'423958')
  }
  for(let x=0;x<140;x++){
    r(x,60+4*Math.sin(x*.11)+2*Math.cos(x*.32),1,16,'867888')
    r(x,68+3*Math.sin(x*.09)+Math.cos(x*.4)-Math.max(0,(x-110)*.26),1,12,'4c5772')
  }
  // Light, copper roof, lantern room, gallery, then the tapered tower.
  for(let i=0;i<8;i++)r(30,45+i,32-i*4,1,'ffd78444')
  r(25,36,1,12,'2b2943')
  for(let i=0;i<5;i++)r(25-i,39+i,1+2*i,1,'292541')
  r(21,44,9,7,'332e49');r(22,45,7,5,'ffac61');r(24,45,3,4,'fff3ac')
  for(const x of [23,27])r(x,44,1,6,'975051')
  r(18,50,15,2,'322a43')
  for(let i=0;i<20;i++){
    const w=4+Math.floor(i/6)
    r(25-w,52+i,w*2+1,1,'443f5d');r(24,52+i,w+1,1,i>6&&i<11?'9c5055':'cf8c70')
    r(25+w,52+i,1,1,'ffc784')
  }
  r(26,55,1,3,'49344c');r(26,65,2,3,'49344c')
  for(let x=0;x<56;x++)r(x,68+Math.abs(x-25)*.29+Math.cos(x*.32),1,12,'32354f')
  let seed=835
  function roll(n){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(seed*n/4294967296)}
  for(let y=74;y<98;y++){
    r(0,y,140,1,y<80?'597e8e':y<86?'3c6076':'27435b')
    for(let i=0;i<9;i++)r(roll(140),y,1+roll(12),1,roll(2)?'89cfca77':'28375977')
    r(96-roll(8),y,2+roll(13),1,roll(2)?'ffe0a4':'ffb880aa')
    r(24-roll(6),y,1+roll(5),1,'ffb77799')
  }
  for(const x of [1,120]){
    for(let i=0;i<20;i++)r(x+i,80+Math.sin(i/6)*5,1,2,'221f31')
    r(x+7,77,8,22,'201d36');r(x+9,78,4,18,'57374a')
    for(const y of [76,80,82,84])r(x+6,y,10,1,'c78153')
  }
  for(let y=96;y<112;y++){
    r(0,y,140,1,y===96?'eda56b':y%5===1?'181a2c':'44344b')
    for(let i=0;i<6;i++)r(roll(140),y,roll(20),1,roll(2)?'19152f99':'ba725966')
  }
  for(let i=-2;i<3;i++)r(51+Math.abs(i)*3,102+i,38-Math.abs(i)*6,1,'17132cda')
  for(const side of [0,1])for(let i=0;i<110;i++){
    const x=roll(36),y=84+roll(31)+x*.5
    r(side?138-x:x,y,roll(3)+1,roll(4)+1,['182038','183642','21565d','549687','fca45d'][roll(5)])
  }
  const mod=name=>ctx.modules['haven/'+name+'.js']
  const {defaultLook,resolveLook,validLook}=mod('appearance')
  const suit=resolveLook(ctx,validLook(look)?look:defaultLook)
  const sheet=mod('spriteRaster').createRaster(ctx.THREE,112,96,56,86,suit.palette)
  try{
    sheet.draw(mod('citizenFigure').drawFigure,{heads:suit.heads,role:'keeper',artist:mod('citizenProps'),
      portrait:mod('citizenPortrait'),act:'idle',time:.52,phase:.1,effort:0,run:0,
      side:Math.SQRT1_2,front:Math.SQRT1_2,weapon})
    const sprite=Object.assign(document.createElement('canvas'),{width:112,height:96})
    const rgba=new Uint8ClampedArray(sheet.texture.image.data.buffer)
    sprite.getContext('2d').putImageData(new ImageData(rgba,112,96),0,0)
    g.drawImage(sprite,14,16)
  }finally{sheet.texture.dispose()}
}

// The centre of the rose is (0,0). Only adjacent *measured* axes share
// a wedge. An unmeasured axis never closes the polygon down to zero.
const point=(i,d)=>[Math.sin(i*Math.PI/4),-Math.cos(i*Math.PI/4)].map(x=>(x*d).toFixed(2)).join(',')
function rose(){
  const octagon=r=>skills.map((_,i)=>point(i,r)).join(' ')
  let art='<circle r="149" stroke="#7a947e"/><circle r="153" stroke="#af915d" stroke-opacity=".54"/>'
  for(let i=0;i<120;i++)art+=`<path transform="rotate(${i*3})" d="M0 -149v${i%5?3:7}" stroke="#cfb47c" opacity="${i%5?.4:.9}"/>`
  for(let i=0;i<8;i++){
    art+=`<g transform="rotate(${i*45})">
      <path d="M0 -153Q-4 -163-20 -156Q-6 -157 0 -147Q6 -157 20 -156Q4 -163 0 -153" fill="#7c785b"/>
      <path d="M0 -164l4 9-4 8-4-8Z" fill="#f4d59a"/>
      <path transform="rotate(22.5)" d="M0 -137C-4 -145-17 -146-28 -140Q-14 -142 0 -137Q14 -142 28 -140C17 -146 4 -145 0 -137Z" fill="#648379"/>
      <path d="M0 0L-10 -24L0 -85L10 -24Z" fill="#78ccb5" opacity=".08"/>
    </g>`
  }
  for(let i=1;i<=5;i++)art+=`<polygon points="${octagon(i*27)}" stroke="${i===5?'#acaf88':'#49676c'}"/>`
  return art+'<g class="hp-plot"></g>'
}
function plot(axes,selected){
  const extent=i=>point(i,axes[i].value*1.35)
  let spokes='',areas='',edges='',dots=''
  for(let i=0;i<8;i++){
    const a=axes[i],next=(i+1)%8
    spokes+=`<path d="M0 0L${point(i,135)}" stroke="${i===selected?'#f8d88d':'#779291'}" ${a?'':'stroke-dasharray="4 5"'}/>`
    if(!a)continue
    const edge=extent(i)
    if(axes[next]){
      const line=`M${edge}L${extent(next)}`
      areas+=`<path fill="#38c2ab" d="${line}L0 0Z"/>`
      edges+=`<path stroke="#78ffe0" stroke-width="2.6" d="${line}"/>`
    }
    edges+=`<path d="M0 0L${edge}" stroke="#7af7d790" stroke-width="1.6"/>`
    dots+=`<g transform="translate(${edge})">${i===selected?'<circle r="10" stroke="#f5d389" stroke-width="2"/>':''}
      <path d="M0 -6L6 0L0 6L-6 0Z" stroke="#133943" stroke-width="1.6" fill="${i===selected?'#ffe493':'#bdffed'}"/></g>`
  }
  return spokes+'<g opacity=".36">'+areas+'</g>'+edges+dots
}

export function createProfile(ctx,root,{self,peer}){
  const style=document.createElement('style'),book=document.createElement('dialog')
  style.textContent=ctx.sources['haven/profile.css']
  book.className='rh-profile'
  book.setAttribute('aria-labelledby','hp-title')
  const positions=[[50,7],[78,20],[88,50],[78,80],[50,93],[22,80],[12,50],[22,20]]
  book.innerHTML=`<div class="hp-head">
    ${icon('all')}<h2 id="hp-title">Keeper profile</h2>
    <div class="hp-pair" role="group" aria-label="Keeper" hidden>
      <button data-pair="self">You</button><button data-pair="peer">Partner</button>
    </div>
    <button class="hp-close" aria-label="Close profile" title="Close profile (Esc / P)">${icon('close')}</button>
  </div>
  <div class="hp-scroll" tabindex="-1">
    <div class="hp-page">
      <div class="hp-ledger">
        <div class="hp-plate"><canvas width="140" height="112" aria-label="Keeper on the breakwater"></canvas>${border}</div>
        <div class="hp-card">
          <bdi class="hp-name"></bdi><div class="hp-owner"></div>
          <div class="hp-stats">
            <div><strong class="hp-rank"></strong>Hunter rank</div>
            <div><strong class="hp-points"></strong>Skill points</div>
          </div>
          <div class="hp-line">Codex records</div><div class="hp-records"></div>
        </div>
      </div>
      <div class="hp-practice">
        <div class="hp-tabs" role="group" aria-label="Training marks by weapon">
          ${pages.map(id=>`<button>${icon(id)}<span>${instruments[id]}</span></button>`).join('')}
        </div>
        <div class="hp-guide">Provisional practice marks · 0–100<span></span></div>
        <div class="hp-rose" role="group" aria-label="Select a skill to inspect its samples">
          <svg viewBox="-290 -220 580 440" fill="none" aria-hidden="true">${rose()}</svg>
          ${skills.map(([name],i)=>`<button style="left:${positions[i][0]}%;top:${positions[i][1]}%">${name}<strong></strong></button>`).join('')}
        </div>
        <div class="hp-reading" role="status"><strong></strong><span></span></div>
        <div class="hp-best"></div>
      </div>
    </div>
  </div>
  <div class="hp-controls"><span>← → &nbsp; Weapon</span><span>↑ ↓ &nbsp; Scroll</span><span>Enter &nbsp; Inspect</span><span hidden>Q / E &nbsp; Keeper</span><span>Esc &nbsp; Close</span></div>`
  root.append(style,book)
  const $=s=>book.querySelector(s),buttons=s=>[...book.querySelectorAll(s+' button')]
  const tabs=buttons('.hp-tabs'),labels=buttons('.hp-rose'),pair=buttons('.hp-pair')
  const scroll=$('.hp-scroll'),hint=[...book.querySelectorAll('.hp-controls span')]
  let guest=false,section=0,axis=-1,sheet,keeper,disposed=false,portrait=''
  function line(node,text,tag='div'){
    const el=document.createElement(tag)
    el.textContent=text
    node.append(el)
    return el
  }
  function owner(){
    $('.hp-name').textContent=keeper.name||'Keeper'
    $('.hp-owner').textContent=guest?'Room guest · Unverified':keeper.authenticated?'Your character':'Local guest'
    $('.hp-rank').textContent=keeper.hunter?.rank||'F−'
    $('.hp-points').textContent=keeper.skillPoints??'—'
    const rows=$('.hp-records')
    rows.replaceChildren()
    for(const [id,name] of Object.entries(creatures)){
      const item=keeper.enemies?.[id]
      if(!item?.best)continue
      const row=line(rows,'')
      line(row,item.mastery,'strong')
      const detail=line(row,name)
      line(detail,count(item.clears,'clear')+' · '+instruments[item.best.weapon]+(item.best.keys===5?' · 5K':''),'small')
      const total=line(row,score(item.best.score))
      line(total,(item.best.fullCombo?'FC · ':'')+(item.best.accuracy*100).toFixed(2)+'%','small')
    }
    if(!rows.childElementCount)line(rows,'No recorded encounters.','p')
  }
  function inspect(i){
    axis=i
    $('.hp-plot').innerHTML=plot(sheet.axes,axis)
    for(const [k,label] of labels.entries())label.setAttribute('aria-pressed',k===axis)
    const a=sheet.axes[axis]
    $('.hp-reading strong').textContent=axis===-1?(sheet.marks?'Best run per song and weapon':'No marks yet'):
      skills[axis][0]+' · '+(a?count(a.samples,'sample')+' in '+count(a.songs,'song'):'Not measured')
    const note=$('.hp-reading span')
    if(axis===-1)note.textContent=sheet.marks?'Select a skill for details. A dash means too few samples.':
      'Finish an encounter to trace a mark on the chart.'
    else if(axis===7&&!a&&section>1)note.textContent='Try the longsword to practise sustained notes and releases.'
    else if(axis===6&&!a&&section===3)note.textContent='Try the hammer for passages rich in chords.'
    else note.textContent=skills[axis][1]+(a?'':' Needs three examples in one run.')
  }
  function select(i){
    section=(i+tabs.length)%tabs.length
    const key=pages[section]
    sheet=keeper.sections.find(row=>row.id===key)??{axes:[],songs:0,marks:0}
    for(const [k,tab] of tabs.entries())tab.setAttribute('aria-pressed',section===k)
    const best=sheet.best
    const weapon=section?key:best?.weapon||'longsword'
    if(portrait!==keeper.look+weapon){
      breakwater($('canvas'),ctx,keeper.look,weapon)
      portrait=keeper.look+weapon
    }
    $('.hp-guide span').textContent=count(sheet.songs,'song')+' · '+count(sheet.marks,'run')
    for(const [k,label] of labels.entries()){
      const a=sheet.axes[k]
      label.lastElementChild.textContent=a?.value??'—'
      label.dataset.empty=String(!a)
      label.setAttribute('aria-label',skills[k][0]+', '+(a?a.value+' out of 100':'not measured'))
    }
    const record=$('.hp-best')
    record.replaceChildren()
    record.hidden=!best
    if(best){
      line(record,'Best run','small')
      line(record,creatures[best.song]+' · '+instruments[best.weapon],'span')
      line(record,score(best.score),'strong')
      if(best.fullCombo)line(record,'Full combo','b')
    }
    inspect(axis)
  }
  function refresh(){
    if(!book.open)return
    const other=peer()
    if(!other){
      guest=false
      if(pair.includes(document.activeElement))tabs[section].focus({preventScroll:true})
    }
    $('.hp-pair').hidden=hint[3].hidden=!other
    pair[0].setAttribute('aria-pressed',!guest)
    pair[1].setAttribute('aria-pressed',guest)
    keeper=guest?other:self()
    owner()
    select(section)
  }
  function switchOwner(){
    if(!peer())return
    guest=!guest
    refresh()
    scroll.scrollTop=0
  }
  function turn(delta){
    select(section+delta)
    tabs[section].focus({preventScroll:true})
    tabs[section].scrollIntoView({block:'nearest'})
  }
  function nextSkill(){
    inspect(axis===labels.length-1?-1:axis+1)
    $('.hp-reading').scrollIntoView({block:'nearest'})
  }
  function controls(controller){
    const keys=controller?['LB / RB','↑ ↓','A','X','B']:['← →','↑ ↓','Enter','Q / E','Esc']
    const names=['Weapon','Scroll','Inspect','Keeper','Close']
    hint.forEach((node,i)=>node.textContent=keys[i]+'   '+names[i])
  }
  function open(){
    if(book.open||disposed)return
    axis=-1;guest=false;section=0
    controls(false)
    book.showModal()
    refresh()
    tabs[0].focus({preventScroll:true})
    scroll.scrollTop=0
  }
  function close(){if(book.open)book.close()}
  $('.hp-close').onclick=close
  for(const [k,tab] of tabs.entries())tab.onclick=()=>select(k)
  for(const [k,label] of labels.entries())label.onclick=()=>inspect(k===axis?-1:k)
  for(const [k,button] of pair.entries())button.onclick=()=>{if(guest!==!!k)switchOwner()}
  book.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return
    controls(false)
    const key=e.code
    if(key==='Escape'||key==='KeyP')close()
    else if(key==='KeyQ'||key==='KeyE'){if(!e.repeat)switchOwner()}
    else if(key==='ArrowLeft'||key==='ArrowRight')turn(key==='ArrowLeft'?-1:1)
    else if(key==='Home'||key==='End')turn((key==='Home'?0:tabs.length-1)-section)
    else if(/^(ArrowDown|ArrowUp|PageDown|PageUp)$/.test(key))
      scroll.scrollBy(0,(key.endsWith('Up')?-1:1)*(key.startsWith('Page')?scroll.clientHeight*.8:72))
    else if(key==='Enter'&&document.activeElement===tabs[section])nextSkill()
    else return
    e.preventDefault()
    e.stopPropagation()
  }
  function pad(b,old,dir){
    if(!book.open)return
    const pressed=i=>b[i]&&!old[i]
    if(pressed(1))return close()
    if(pressed(2))switchOwner()
    else if(pressed(12)||pressed(13))scroll.scrollBy(0,pressed(12)?-128:128)
    else if(pressed(0))nextSkill()
    else if(pressed(4))turn(-1)
    else if(pressed(5))turn(1)
    else if(dir)turn(Math.sign(dir))
    else return
    controls(true)
  }
  function dispose(){
    disposed=true
    close()
    book.remove()
    style.remove()
  }
  return {get isOpen(){return book.open},open,close,pad,refresh,dispose}
}
