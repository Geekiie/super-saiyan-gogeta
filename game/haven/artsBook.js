// The book and the in-play rack use the same small enamel cuts. The light
// always falls from above the left shoulder of the player.
const cuts=[
  {name:'Ghost Note',hue:'#84f3c8',inks:['133646','17625f','20a18c','50dcb4','84f3c8','c4ffe5','fffee2'],
    effect:'Keep the initiative through one miss. It still breaks your combo and costs accuracy. A missed guard still hurts.'},
  {name:'Cold Fingers',hue:'#8ce6ff',inks:['242e69','364d97','436ec2','539ee6','8ce6ff','bef7ff','fffff3'],
    effect:'Guard notes approach 25% slower. Read them earlier and guard on the same beat.'},
  {name:'Overclock',hue:'#ff876c',inks:['501938','952137','d3333c','fb5138','ff876c','ffbf59','fff5b1'],
    effect:'Notes speed up by 25%. After 0.7 seconds, your strikes deal 15% more damage.'},
  {name:'Riposte',hue:'#ffcc74',inks:['512535','903f38','c96732','f79135','ffcc74','ffe4a3','fffde3'],
    effect:'Turn a Perfect guard into a counterattack. It hits as hard as a Perfect strike.'}
]
const directions=['←','↑','→','↓']

// One backing pixel per cell. No font, filter or resampled image is used.
export function drawArt(canvas,slot){
  canvas.width=canvas.height=28
  const g=canvas.getContext('2d')
  const palette=['100f27',...cuts[slot].inks,'293954','9dbcd2','e9faff']
  const index=new Uint8Array(28*28)
  const set=(x,y,c)=>{index[y*28+x]=c}
  const row=(x,y,s)=>{for(const c of s){if(c!=='.')set(x,y,parseInt(c,16));x++}}
  const art=(x,y,block)=>block.forEach((s,i)=>row(x,y+i,s))
  function stroke(x,y,xx,yy,ink){
    const n=Math.max(Math.abs(xx-x),Math.abs(yy-y),1)
    for(let i=0;i<=n;i++)set(Math.round(x+(xx-x)*i/n),Math.round(y+(yy-y)*i/n),ink)
  }
  function gem(x,y,r,color){
    for(let i=-r;i<=r;i++)index.fill(color,28*(y+i)+x-r+Math.abs(i),28*(y+i)+x+r-Math.abs(i)+1)
  }
  if(slot===0){
    // A wandering eighth note. Two glints cut into the flag and a tail
    // of luminous foam under the bowl echo the path of the lost ferry.
    art(2,2,[
      '............7',
      '...........676',
      '...........67565',
      '...........6755665',
      '...........675456665',
      '...........6743445665',
      '...........67423344565',
      '...........67411334455',
      '...........674..1223445',
      '...........674....12344',
      '...........674.....1244',
      '...........674.....134',
      '...........674.....13',
      '.......5666674.....2',
      '.....567776654',
      '....5677655544',
      '...46765515413',
      '...67655515413',
      '...65554444432',
      '..455444433332',
      '..54443333321',
      '.4433322211',
      '343321',
      '32'
    ])
    set(4,16,4);set(4,17,3);set(3,19,4);set(19,20,6)
    gem(7,9,1,5);set(7,9,7);set(7,7,4);set(7,11,4)
  }else if(slot===1){
    // A spreading glove of cut blue ice with a white crystal in the palm.
    art(3,2,[
      '.........56',
      '.........765',
      '.....5...764..56',
      '....675..764..765',
      '....675..754..753',
      '....6753.754.5752..56',
      '....6753.654.6752.674',
      '....4754.654.654.5753',
      '.....76436544554.674',
      '.....664365435435653',
      '.....56545655534553',
      '.66...654455533553',
      '6755..54444444443',
      '46765454455555443',
      '.4666554555544433',
      '..35665454444333',
      '...3566554443332',
      '....34556543332',
      '.....244444332',
      '......2333332',
      '.......223332',
      '......56776654',
      '......45555433',
      '.......222221'
    ])
    for(const [x,y] of [[11,13],[17,13],[11,19],[17,19],[14,11],[14,21]])stroke(14,16,x,y,6)
    gem(14,16,2,7);set(14,16,4);set(4,7,6);set(23,17,6);set(24,15,5)
  }else if(slot===2){
    // The winding crown is tilted. The flame has two distinct streamers
    // to keep the clock legible even at one pixel per cell.
    art(1,4,[
      '...............4654',
      '...............5432',
      '...33............2..33',
      '....4533....3455543444',
      '.....4554334555665432',
      '......34444444444432',
      '.44.....23333332222',
      '..6455333322222111',
      '...5666543332211',
      '....35655543321',
      '.....345555432',
      '.....234555432',
      '45553333444432',
      '.4666555443322',
      '...34666554331',
      '.....23445532',
      '......123333',
      '...233333332',
      '..345544433321',
      '....233222111'
    ])
    for(let y=-8;y<=8;y++)for(let x=-8;x<=8;x++){
      const d=x*x+y*y
      if(d>75)continue
      const lit=x+y<0
      set(x+16,y+15,d>61?lit?6:3:d>50?lit?5:4:d>40?1:d>19?2:1)
    }
    for(const [x,y] of [[16,9],[10,15],[22,15],[16,21],[12,11],[12,19],[20,19]])set(x,y,6)
    stroke(14,17,23,8,4);stroke(14,16,22,8,7);gem(16,15,2,5);gem(16,15,1,7)
    row(23,4,'65');set(25,3,6);set(5,23,5)
  }else{
    // The blade is caught mid-return, trailing a crescent of amber.
    art(1,3,[
      '.......332',
      '.....4632',
      '....563',
      '...674',
      '..674',
      '.5753',
      '.6743',
      '4753',
      '6753',
      '6754',
      '6755',
      '47554',
      '.67554',
      '.467555',
      '..467665',
      '...3456655',
      '....344566644',
      '......3455666666554433',
      '.........344555544433',
      '.............23333'
    ])
    for(let n=0;n<5;n++)stroke(8+n,16,23,1+n,[8,10,7,9,8][n])
    row(22,2,'aa');row(21,3,'aa9');set(23,1,7)
    stroke(3,24,10,17,2);stroke(3,23,10,16,5)
    gem(4,23,2,3);gem(4,23,1,6)
    stroke(6,14,13,21,2);stroke(6,13,14,21,6);stroke(7,13,14,20,5)
    gem(10,17,2,4);gem(10,17,1,7)
    stroke(19,12,19,18,5);stroke(17,15,21,15,5);gem(19,15,1,7)
  }
  for(let i=0;i<index.length;i++)if(index[i]||index[i-1]||index[i+1]||index[i-28]||index[i+28]){
    g.fillStyle='#'+palette[index[i]]
    g.fillRect(i%28,Math.floor(i/28),1,1)
  }
  return canvas
}

// Four art seals encircle a copper fork above the Knotted Oar.
function night(canvas,pendant){
  const g=canvas.getContext('2d')
  let seed=704
  const roll=n=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)%n
  function rect(x,y,w,h,c){g.fillStyle='#'+c;g.fillRect(Math.round(x),Math.round(y),w,h)}
  const disk=(x,y,r,c)=>{
    for(let i=-r;i<=r;i++){
      const half=Math.floor(Math.sqrt(r*r-i*i))
      rect(x-half,y+i,2*half+1,1,c)
    }
  }
  for(const [i,c] of ['151e35','182c42','193b50','1e4b5e','206171','2c7f89','509897','e7b583'].entries())
    rect(0,i*8,128,9,c)
  for(let i=0;i<70;i++)rect(roll(128),roll(51),1,1,['74c0c6','ffc880','fffab3'][roll(3)])
  for(const [x,y] of [[17,24],[97,13],[38,9],[111,32],[55,34]]){
    rect(x-1,y,3,1,'ffd68a');rect(x,y-2,1,5,'ffd68a');rect(x,y,1,1,'ffffda')
  }
  for(const [r,c] of [[24,'71e6c420'],[19,'71e6c431'],[16,'b9fff883'],[15,'fff6c7'],[13,'fff9de']])disk(64,32,r,c)
  for(const [x,y,w] of [[0,45,38],[21,42,37],[83,40,27],[90,44,45],[1,35,23],[76,39,26],[106,49,32]]){
    rect(x,y,w,1,'a7dfc4');rect(x+6,y-2,w-10,2,'a7dfc455');rect(x+3,y+2,10,1,'ffdda3')
  }
  // Dunlin’s gabled houses rise up on either bank.
  for(let x=0;x<128;x++){
    const y=59-Math.abs(x-64)*.24-3*Math.cos(x*.14)
    rect(x,y,1,23,'315b68')
    rect(x,y+4+2*Math.cos(x*.5),1,19,'1b3b4c')
  }
  for(const side of [0,1])for(let x=-4;x<53;x+=8+roll(7)){
    const a=side?120-x:x,h=roll(11)+3+Math.floor((50-x)/4),y=64-h
    rect(a,y,9,h,'172238');rect(a+2,y,1,h,'34525c')
    for(let i=0;i<6;i++)rect(a-1+i,y-i,11-2*i,1,'121d2e')
    for(let i=1;i<h-2;i+=4)rect(a+5,y+i,2,2,roll(5)?'ffa15f':'635767')
    rect(a+4,y-3,1,1,'ffe895')
  }
  for(let y=62;y<92;y++){
    rect(0,y,128,1,y<65?'449097':y<72?'226176':'1d455b')
    for(let i=0;i<12;i++)rect(roll(128),y,roll(13)+1,1,roll(2)?'17263899':'7ce6ca55')
    rect(54+roll(10),y,roll(10)+3,1,y<73?'ffdf9f':'ecbb7b')
    rect(61+roll(12),y,roll(6)+1,1,'fff5bb')
  }
  if(pendant){
    // A woven ribbon and brass bezel over the river. The socket is the
    // width of the actual relic, so its facets stay on the same grid.
    for(const sign of [-1,1])for(let y=39;y<79;y++){
      const x=64+sign*(4+Math.floor((y-39)*.32))
      for(let i=-6;i<=6;i++){
        if(y>73+Math.abs(i))continue
        const ink=Math.abs(i)===6?'211934':Math.abs(i)===4?'d4975c':
          y<61?'53243d':i*sign<-1?'af3847':'822b43'
        rect(x+i,y,1,1,ink)
      }
    }
    for(const [r,c] of [[27,'111b30'],[26,'865435'],[25,'ffd187'],[24,'7b4f37'],
      [23,'372735'],[22,'112838'],[19,'3f6b65'],[18,'163c47']])disk(64,33,r,c)
    for(let i=0;i<28;i++){
      const a=i*Math.PI/14
      rect(64+21*Math.sin(a),33+21*Math.cos(a),1,1,'dea966')
    }
    for(const [x,y] of [[64,8],[89,33],[64,58],[39,33]]){
      disk(x,y,4,'2d1e30');disk(x,y,3,'e6a15a');disk(x,y,2,'854635')
      disk(x,y,1,'64bbae');rect(x,y-1,1,1,'fffcdb')
    }
    if(pendant.id)g.drawImage(pendant.icon,48,17)
    else for(const sign of [-1,1])for(let i=-11;i<=11;i++){
      const y=33+sign*(11-Math.abs(i))
      rect(64+i,y,1,1,'598c88')
      rect(64+i,y+sign*3,1,1,'437477')
      if(Math.abs(i)<5)rect(64+i,33,1,1,'ffd999')
      if(Math.abs(i)<7)rect(64,33+i,1,1,'ffd999')
    }
    return
  }
  // Tall brass tuning fork in a ring of four enamel notes.
  for(const [radius,tone] of [[23,'101e2b'],[22,'ecb56f'],[21,'8f5c43'],[20,'19324a'],[18,'477976'],[17,'1c4654']])
    disk(64,31,radius,tone)
  for(let i=0;i<32;i++){
    const x=64+19*Math.sin(i*Math.PI/16),y=31+19*Math.cos(i*Math.PI/16)
    rect(x,y,1,1,'ffc880')
  }
  for(const [x,y,color] of [[64,9,'84f3c8'],[86,31,'8ce6ff'],[64,53,'ff876c'],[42,31,'ffcc74']]){
    disk(x,y,4,'392939');disk(x,y,3,'ffc16b');disk(x,y,2,'53363a');disk(x,y,1,color);rect(x,y-1,1,1,'ffffcf')
  }
  for(const [x,y,w,h] of [[62,32,5,11],[55,17,4,14],[70,17,4,14],[58,31,13,3],[56,29,5,3],[68,29,5,3]]){
    rect(x-1,y-1,w+2,h+2,'151a32');rect(x,y,w,h,'bf6234')
    rect(x,y,w-1,h-1,'ffb65e');rect(x,y,1,h-1,'fff0a1')
  }
  rect(59,29,11,3,'ffb65e');rect(59,29,11,1,'ffed97')
  rect(62,30,5,5,'ea8741');rect(62,31,1,11,'fff0a1')
  for(const y of [16,25]){
    rect(64,y-1,1,5,'ffce76');rect(63,y+1,3,1,'ffce76');rect(64,y+1,1,1,'fff7bf')
  }
  disk(64,43,3,'572b36');disk(64,43,2,'f59442');disk(64,43,1,'fff6bf')
  for(const side of [0,1])for(let i=0;i<220;i++){
    const d=roll(51),y=62+roll(30)+d*.35
    rect(side?126-d:d,y,1+roll(3),3+roll(7),['192034','184652','28766e','12273b','77aea0','fcba68'][roll(6)])
  }
}
const popcount=mask=>cuts.reduce((n,_,i)=>n+((mask>>i)&1),0)
export function createArtsBook(ctx,root,{save,remap,resetKeys,keys,allowed}){
  const style=document.createElement('style'),book=document.createElement('dialog')
  style.textContent=ctx.sources['haven/artsBook.css']
  book.className='rh-arts'
  book.setAttribute('aria-labelledby','ka-title')
  const bindings=['Hold key',...cuts.map(c=>c.name)]
  const {relics=[null],drawRelic}=ctx.modules['haven/relics.js']??{}
  const finds=relics.slice(1)
  book.innerHTML=`<div class="ka-head">
    <h2 id="ka-title">Keeper Arts</h2>
    <button class="ka-page" data-leaf="arts">Arts</button>
    ${finds.length?'<button class="ka-relics" data-leaf="relics">Relics</button>':''}
    <button class="ka-keys" data-leaf="keys">Keys</button>
    <button class="ka-close" aria-label="Close Keeper Arts" title="Close (Esc)">×</button>
  </div>
  <div class="ka-scroll">
    <div class="ka-body">
      <div class="ka-cover ka-intro">
        <div class="ka-stamp"><canvas width="128" height="92" aria-label="A golden tuning fork above Dunlin at dusk"></canvas></div>
        <bdi class="ka-name"></bdi>
        <div class="ka-points"></div>
        <p class="ka-earn">Each new enemy you clear earns one skill point. Change your arts freely in Dunlin.</p>
        <div class="ka-rule">In combat</div>
        <p>Start with 100 SP. Recover 2 per second. Use one art every 10 seconds for 40 SP.</p>
        <p>Use arts in fights and duets. They affect the rescue, never your score.</p>
      </div>
      <div class="ka-cover ka-satchel" hidden>
        <div class="ka-stamp"><canvas width="128" height="92" aria-hidden="true"></canvas></div>
        <span class="ka-worn" aria-live="polite"></span>
        <div class="ka-count"></div>
        <p class="ka-lore"></p>
        <div class="ka-rule">In combat</div>
        <p>Relics change how you fight without changing your score.</p>
        <p>A Perfect Riposte always deals the base damage of a Perfect strike.</p>
      </div>
      <div class="ka-leaf">
        <div class="ka-arts">
          <div class="ka-band"><span>Choose your arts</span><span>1 point each</span></div>
          ${cuts.map(({name,hue,effect},i)=>`<button data-art="${i}" style="--enamel:${hue}">
            <canvas aria-hidden="true"></canvas>
            <span class="ka-ink"><span class="ka-note"><strong>${name}</strong><span class="ka-chord"></span></span>
              <span class="ka-effect">${effect}</span>
            </span><span class="ka-check" aria-hidden="true"></span></button>`).join('')}
        </div>
        <div class="ka-collection" hidden>
          <div class="ka-band"><span>Rescue relics</span><span>Wear one</span></div>
          ${finds.map(({name,hue,description,enemy},i)=>`<button data-relic="${i+1}" style="--enamel:${hue}">
            <canvas aria-hidden="true"></canvas>
            <span class="ka-ink"><span class="ka-note"><strong>${name}</strong>
              <span class="ka-origin">${enemy[0].toUpperCase()+enemy.slice(1)}</span></span>
              <span class="ka-effect">${description}</span>
              <span class="ka-state"></span>
            </span><span class="ka-check" aria-hidden="true"></span></button>`).join('')}
        </div>
        <div class="ka-bind">
          <div class="ka-band"><span>Keyboard</span><span>Controller</span></div>
          ${bindings.map((label,i)=>`<div class="ka-row">
            <span>${label}</span><button data-binding="${i}" aria-label="Change ${label}"></button>
            <b>${i?directions[i-1]:'Y / △'}</b></div>`).join('')}
          <p class="ka-instructions">Select a key to change it. Choose a different key for each art and leave your note lanes free.</p>
          <p class="ka-help"></p><button class="ka-reset">Restore default keys</button>
        </div>
      </div>
    </div>
  </div>
  <div class="ka-foot">
    <span class="ka-status" role="status"></span>
    <button class="ka-undo">Undo</button>
    <button id="rh-arts-save"></button>
  </div>`
  root.append(style,book)
  const $=s=>book.querySelector(s)
  const icons=[...book.querySelectorAll('[data-art]')]
  const bindingRows=[...book.querySelectorAll('[data-binding]')]
  const pages=[...book.querySelectorAll('[data-leaf]')]
  const treasures=[...book.querySelectorAll('[data-relic]')]
  const stamp=$('.ka-stamp canvas'),scroll=$('.ka-scroll'),pointsLabel=$('.ka-points')
  const status=$('.ka-status'),apply=$('#rh-arts-save'),undo=$('.ka-undo'),reset=$('.ka-reset')
  const labels={ShiftLeft:'L Shift',ShiftRight:'R Shift',Period:'Period',Slash:'Slash'}
  const legend=code=>labels[code]??ctx.modules['haven/settings.js'].legend(code)
  let points,editable,draft,original,capture=-1,page='arts',disposed=false,pending=false,padMode=false,round=0
  let owned,originalRelic,relic,illustrated
  const unchanged=()=>draft===original&&relic===originalRelic
  night(stamp)
  for(const [i,button] of icons.entries()){
    drawArt(button.querySelector('canvas'),i)
    button.onclick=()=>toggle(i)
  }
  for(const [i,button] of treasures.entries()){
    drawRelic(button.querySelector('canvas'),i+1)
    button.onclick=()=>wear(i+1)
  }
  function hint(){
    if(pending)return 'Saving your choices…'
    if(capture!==-1)return 'Press a new key or Esc to cancel.'
    if(page==='keys')return 'Keys save immediately on this device.'
    if(!editable)return 'Return to Dunlin to change your arts and relics.'
    if(page==='arts'&&!points)return 'Try the Bellhart on Reedwake Causeway to earn your first point.'
    if(page==='relics'&&!owned.size)return 'Start with the Bellhart on Reedwake Causeway.'
    return padMode?'LB RB  Page   ·   A  Select   ·   X  Save   ·   B  Close':
      '← →  Page   ·   ↑ ↓  Move   ·   Enter  Select   ·   S  Save   ·   Esc  Close'
  }
  function illustrate(){
    $('.ka-count').textContent=owned.size+' of '+treasures.length+' collected'
    $('.ka-worn').textContent=relic?relics[relic].name:'Empty ribbon'
    $('.ka-lore').textContent=relic?relics[relic].lore:
      'Each creature leaves a gift on your first personal clear. Relics cost no skill points.'
    if(illustrated!==relic){
      night($('.ka-satchel canvas'),{id:relic,icon:treasures[relic-1]?.querySelector('canvas')})
      illustrated=relic
    }
    for(const [i,b] of treasures.entries()){
      const active=relic===i+1,locked=!owned.has(i+1)
      b.dataset.owned=String(!locked)
      b.setAttribute('aria-pressed',active)
      b.setAttribute('aria-disabled',locked||pending||!editable)
      const state=originalRelic===i+1?'Equipped':'Selected'
      b.querySelector('.ka-state').textContent=locked?'First clear required':active?
        state+(editable?(padMode?' · A to remove':' · Choose again to remove'):''):'Collected'
      b.querySelector('.ka-check').textContent=active?'✓':locked?'':'+'
    }
  }
  function render(message){
    const free=points-popcount(draft),controls=page==='keys',inspecting=page==='relics'
    pointsLabel.textContent=points?free+' of '+points+(points===1?' point free':' points free'):'No skill points yet'
    pointsLabel.dataset.total=points
    pointsLabel.dataset.free=free
    book.classList.toggle('ka-pad',padMode)
    const current=keys().map(legend)
    for(const [i,button] of icons.entries()){
      const active=!!(draft&(1<<i))
      button.setAttribute('aria-pressed',active)
      button.setAttribute('aria-disabled',pending||!editable||(!active&&!free))
      const combo=padMode?['Y',directions[i]]:[current[0],current[i+1]]
      button.querySelector('.ka-chord').textContent=combo.join(' + ')
      button.querySelector('.ka-check').textContent=active?'✓':'+'
      button.title=!editable?'View only':active?'Remove '+cuts[i].name:'Equip '+cuts[i].name
    }
    for(const [i,b] of bindingRows.entries()){
      const listening=i===capture
      b.textContent=listening?'…':current[i]
      b.setAttribute('aria-pressed',listening)
      b.setAttribute('aria-label',bindings[i]+', '+(listening?'press a key to assign':current[i]+', change key'))
    }
    for(const b of pages)b.setAttribute('aria-pressed',b.dataset.leaf===page)
    $('.ka-intro').hidden=inspecting
    $('.ka-satchel').hidden=!inspecting
    $('.ka-collection').hidden=!inspecting
    $('.ka-arts').hidden=page!=='arts'
    $('.ka-bind').hidden=!controls
    if(inspecting)illustrate()
    undo.hidden=controls||unchanged()
    undo.disabled=pending
    apply.disabled=pending||unchanged()||!editable
    apply.textContent=pending?'Saving…':relic!==originalRelic&&draft!==original?'Save both':
      relic!==originalRelic||inspecting&&unchanged()?'Save relic':'Save arts'
    apply.hidden=controls||!editable
    status.textContent=message||hint()
  }
  function toggle(i){
    if(pending)return
    if(!editable)return render()
    if(!(draft&(1<<i))&&popcount(draft)>=points)
      return render(points?'Remove another art to free a point.':null)
    draft^=1<<i
    render(cuts[i].name+((draft&(1<<i))?' selected.':' removed.')+(unchanged()?'':' Save to apply.'))
  }
  function wear(id){
    if(pending)return
    if(!owned.has(id)){
      const origin=treasures[id-1].querySelector('.ka-origin').textContent
      return render('Earn a personal clear against the '+origin+' to collect this relic.')
    }
    if(!editable)return render()
    relic=relic===id?0:id
    render(relics[id].name+(relic?' selected.':' removed.')+(unchanged()?'':' Save to apply.'))
  }
  async function commit(){
    if(!book.open||pending||unchanged()||!editable)return
    pending=true
    const request=round
    render()
    try{
      await save(draft,relic)
      if(request===round)close()
    }catch(err){
      if(request!==round)return
      pending=false
      render(err?.message||'Could not save. Try again.')
    }
  }
  function focus(node){
    node.focus({preventScroll:true})
    node.scrollIntoView({block:'nearest'})
  }
  function tab(leaf){
    page=leaf
    capture=-1
    render()
    scroll.scrollTop=0
    focus(page==='keys'?bindingRows[0]:page==='relics'?treasures[relic?relic-1:0]:icons[0])
  }
  function flip(dir){
    const index=pages.findIndex(b=>b.dataset.leaf===page)
    tab(pages[(index+dir+pages.length)%pages.length].dataset.leaf)
  }
  function open(data){
    if(disposed||book.open)return
    ++round
    points=Number.isSafeInteger(data.points)?Math.max(0,data.points):0
    editable=!!data.editable
    original=draft=(data.mask??0)&15
    if(popcount(draft)>points)original=draft=0
    owned=new Set((data.owned??[]).filter(id=>Number.isInteger(id)&&relics[id]))
    originalRelic=relic=owned.has(data.relic)?data.relic:0
    pending=false
    padMode=!!ctx.state?.gamepad
    $('.ka-name').textContent=data.name||'Keeper'
    $('.ka-help').textContent=data.bindingsHelp||'Hold the first key and tap an art. If Space plays a note, use Shift instead.'
    book.showModal()
    tab('arts')
  }
  function close(){
    ++round
    capture=-1
    if(book.open)book.close()
  }
  function move(delta){
    const items=page==='keys'?[...bindingRows,reset]:page==='relics'?treasures:icons
    const i=items.indexOf(document.activeElement)
    const index=i<0?(delta>0?0:items.length-1):(i+delta+items.length)%items.length
    focus(items[index])
  }
  function assign(code){
    if(!allowed(code,capture))return render('Choose a letter, number or free key outside your lanes.')
    if(keys().some((v,i)=>v===code&&i!==capture))return render('Another art uses that key. Try a different one.')
    if(!remap(capture,code))return render('That key is already bound. Try another.')
    const label=bindings[capture]
    capture=-1
    render(label+' now uses '+legend(code)+'.')
  }
  for(const [i,b] of bindingRows.entries()){
    b.onclick=()=>{capture=capture===i?-1:i;render()}
    b.onblur=()=>{if(capture===i){capture=-1;render()}}
  }
  reset.onclick=()=>{capture=-1;resetKeys();render('Default keys restored.')}
  undo.onclick=()=>{draft=original;relic=originalRelic;tab(page)}
  apply.onclick=commit
  for(const b of pages)b.onclick=()=>tab(b.dataset.leaf)
  $('.ka-close').onclick=close
  book.oncancel=e=>{e.preventDefault();if(capture!==-1){capture=-1;render()}else close()}
  book.onkeydown=e=>{
    if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return
    if(padMode){padMode=false;render()}
    const code=e.code
    if(code==='Tab')return
    if(capture!==-1){
      if(code==='Escape'){capture=-1;render()}
      else if(!e.repeat)assign(code)
    }else if(code==='Escape'||code==='KeyK'){if(!e.repeat)close()}
    else if(code==='ArrowUp'||code==='ArrowDown')move(code==='ArrowUp'?-1:1)
    else if(code==='ArrowLeft'||code==='ArrowRight')flip(code==='ArrowRight'?1:-1)
    else if(code==='KeyS'){if(!e.repeat)commit()}
    else if(code==='Enter'||code==='Space'){
      if(!e.repeat&&e.target.tagName==='BUTTON')e.target.click()
    }else return
    e.preventDefault()
    e.stopPropagation()
  }
  function pad(b,old,dir){
    if(!book.open)return
    const fresh=i=>b[i]&&!old[i]
    if(!padMode&&(dir||b.some((_,i)=>fresh(i)))){padMode=true;render()}
    if(fresh(1)){
      if(capture<0)return close()
      capture=-1;render()
    }else if(fresh(3))tab(page==='keys'?'arts':'keys')
    else if(fresh(4)||fresh(5))flip(fresh(5)?1:-1)
    else if(fresh(2))commit()
    else if(fresh(0)&&book.contains(document.activeElement))document.activeElement.click()
    else if(fresh(14)||fresh(15))flip(fresh(15)?1:-1)
    else if(fresh(12)||fresh(13)||dir)move(fresh(12)?-1:fresh(13)?1:Math.sign(dir))
  }
  function dispose(){disposed=true;close();book.remove();style.remove()}
  return {open,close,pad,dispose,get isOpen(){return book.open}}
}
