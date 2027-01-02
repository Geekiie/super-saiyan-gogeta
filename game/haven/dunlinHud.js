const compass=`<svg viewBox="0 0 60 60" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.35">
  <circle cx="30" cy="30" r="22"/><circle cx="30" cy="30" r="18" stroke-dasharray="1 5.28"/>
  <path d="M30 1V13M1 30H13M30 59V47M59 30H47M17 43L26 26L43 17L34 34Z"/><path fill="currentColor" d="M43 17L34 34L26 26Z"/></svg>`
const paper=`<svg viewBox="0 0 32 30" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="1.6">
  <path d="M16 7C13 4 6 4 2 5V24Q12 22 16 26Q20 22 30 24V5C26 4 19 4 16 7V26M6 10L12 11M6 14L12 15M6 18L12 19M24 4V14L22 12L20 14V6"/></svg>`
const names={drum:'The Chain Drum',dry:'The Dry Bell',latch:'Latch',tavern:'The Knotted Oar',mill:'Saffron Mill',dunlin:'Dunlin',alder:'Alder Run',resonator:'The sounding vault'}
function text(el,value) {if (el.textContent!==value) el.textContent=value}
function element(tag,value) {
  const el=document.createElement(tag)
  el.textContent=value
  return el
}

// Freeze a three-quarter view of the actual speaker. Use the figure's eye
// anchor to keep shorter residents level with the rest of the cast.
const residents=new Set(['tavi','dessa','cook','pilot','trader','fishmonger','passenger','potter','orro','villager','eda','finch','dyer','dog'])
function showSpeaker(ctx,canvas,id) {
  const role=id==='hooks'?'cook':id==='miller'?'villager':id
  canvas.hidden=!residents.has(role)
  if(canvas.hidden||canvas.dataset.sitter===role)return
  const mod=name=>ctx.modules['haven/'+name+'.js']
  const portrait=mod('citizenPortrait'),dog=role==='dog'
  const palette=portrait.colors(mod('spriteKeeper').keeperColors,role)
  const raster=mod('spriteRaster').createRaster(ctx.THREE,112,96,56,86,palette)
  try {
    const pose={heads:mod('headAtlas').createHeads(ctx),role,artist:mod('citizenProps'),portrait,
      act:dog?'listen':'idle',time:.52,phase:.1,effort:0,run:0,side:Math.SQRT1_2,front:Math.SQRT1_2}
    raster.draw(dog?mod('citizenSpaniel').drawSpaniel:mod('citizenFigure').drawFigure,pose)
    const pixels=new Uint8ClampedArray(raster.texture.image.data.buffer)
    const x=dog?60:raster.pivotX+pose.hx,y=dog?65:raster.pivotY+pose.hy
    canvas.getContext('2d').putImageData(new ImageData(pixels,112,96),20-x,23-y)
    canvas.dataset.sitter=role
  }finally{raster.texture.dispose()}
}

export function createDunlinHud(ctx,root,story,actions) {
  const style=document.createElement('style')
  style.textContent=ctx.sources['haven/village.css']
  const ui=document.createElement('div')
  ui.className='rh-town'
  ui.hidden=true
  ui.innerHTML=`<header>${compass}<div><div class="rh-district"></div><h2>Dunlin</h2></div></header>
    <nav><button id="rh-style" aria-haspopup="dialog">Character <kbd>V</kbd></button><button id="rh-journal">${paper} Journal <kbd>J</kbd></button><button id="rh-return">Causeway ↗</button></nav>
    <footer><span class="rh-guide"></span><button id="rh-interact" hidden><kbd>E</kbd><span></span></button>
      <span class="rh-walk"></span></footer>
    <div class="rh-speech" role="dialog" aria-label="Conversation" hidden>
      <button type="button" class="rh-close" aria-label="End conversation">×</button>
      <canvas class="rh-speaker" width="40" height="40" aria-hidden="true" hidden></canvas>
      <div class="rh-byline"><h2></h2><span></span></div>
      <p aria-live="polite"></p><div class="rh-choices"></div>
    </div>
    <aside class="rh-journal" aria-label="Journal and keepsakes" hidden>
      <button type="button" class="rh-close" aria-label="Close journal">×</button>
      <small>Floor 01   /   Canal quarter</small><h2>Field journal</h2>
      <div class="rh-pages"><button id="rh-map" hidden>Open map <kbd>M</kbd></button>
        <button id="rh-profile" aria-haspopup="dialog">Profile <kbd>P</kbd></button>
        <button id="rh-arts" aria-haspopup="dialog">Arts <kbd>K</kbd></button></div>
      <p class="rh-next"></p><div class="rh-entries"></div>
      <h3>In your satchel</h3><div class="rh-items"></div>
      <small class="rh-storage">Story saved on this device</small>
    </aside>`
  root.append(style,ui)
  const $=s=>ui.querySelector(s)
  const speech=$('.rh-speech'),choices=$('.rh-choices'),book=$('.rh-journal')
  const target=$('#rh-interact'),go=$('#rh-return'),guide=$('.rh-guide'),walk=$('.rh-walk')
  const interact=$('#rh-interact span'),hint=$('#rh-interact kbd'),journalKey=$('#rh-journal kbd')
  const place=$('header h2'),district=$('.rh-district'),mapKey=$('#rh-map kbd')
  let selected=0
  function drawDialog(last) {
    const dialog=story.dialogue
    speech.hidden=!dialog
    ui.classList.toggle('rh-reading',!!dialog||!book.hidden)
    if (!dialog) return
    showSpeaker(ctx,$('.rh-speaker'),dialog.id)
    $('.rh-byline h2').textContent=dialog.speaker
    $('.rh-byline span').textContent=dialog.role
    $('p').textContent=dialog.text
    choices.replaceChildren(...dialog.choices.map((choice,i)=>{
      const btn=document.createElement('button')
      btn.dataset.choice=choice.id
      btn.append(element('b',String(i+1)),element('span',choice.label))
      btn.onclick=()=>{story.choose(choice.id);drawDialog(choice.id)}
      return btn
    }))
    selected=['sluice','drum','intake'].includes(dialog.id)?Math.max(0,dialog.choices.findIndex(c=>c.id===last)):0
    choices.children[selected]?.focus({preventScroll:true})
    speech.scrollTop=0
  }
  function close() {
    story.close()
    book.hidden=true
    drawDialog()
  }
  function journal() {
    if (!book.hidden) return close()
    close()
    book.hidden=false
    ui.classList.add('rh-reading')
    $('.rh-next').textContent=story.objective
    const rows=(list,items)=>list.replaceChildren(...items.map(row=>{
      const page=document.createElement('article')
      page.append(element('h4',(row.complete?'✓  ':'')+(row.name??row.title)),element('p',row.text))
      return page
    }))
    rows($('.rh-entries'),story.journal())
    rows($('.rh-items'),story.inventory())
    if (!$('.rh-items').childElementCount) $('.rh-items').append(element('p','Nothing yet.'))
    $('.rh-storage').textContent=!actions.saving()?'Device storage unavailable · Local choices last this visit':
      actions.registered()?'Personal clears and prints saved to your keeper · Choices saved on this device':
      'Story saved on this device'
    $('.rh-journal .rh-close').focus({preventScroll:true})
    book.scrollTop=0
  }
  function navigate(dir) {
    if (!book.hidden) { book.scrollBy(0,dir*108);return }
    if (!choices.children.length) return
    selected=(selected+dir+choices.children.length)%choices.children.length
    choices.children[selected].focus()
  }
  function choose(i=selected) { choices.children[i]?.click() }
  function frame({player,partner,look,partnerLook,zone,near,invited,watch,pad,watching,canWatch}) {
    const data=ui.dataset
    for (const [k,v] of Object.entries({look:look??'',partnerLook:partnerLook??'',x:player.x.toFixed(3),z:player.z.toFixed(3),zone,
      partner:partner?'yes':'no',near:near?.id??''})) if(data[k]!==v) data[k]=v
    if (data.watching!==String(!!watching)) data.watching=String(!!watching)
    text(place,zone==='dunlin'&&player.x>32?'Reedwake Causeway':names[zone])
    text(district,zone==='drum'?'The Dry Bell':zone==='dry'?'Beneath the ferry landing':(zone==='dunlin'||zone==='latch'||zone==='alder'?'Floor 01':'Dunlin')+'  ·  '+watch)
    text($('.rh-journal small'),'Floor 01   /   '+(zone==='dunlin'?'Canal quarter':names[zone]))
    text(go,invited?'Duet invitation ↗':canWatch?'Walk to watch ↗':zone==='drum'?'The Dredger ↗':zone==='latch'?'The Windray ↗':'The Bellhart ↗')
    go.classList.toggle('rh-invite',invited)
    text(guide,zone==='resonator'?'Listen at the brass bench. The four bells carry a message.':
      watching==='dredger'?'Your partner is fighting the Dredger beyond the sun wheel.':
      watching==='windray'?'Your partner is dueling at the east watch above Latch.':
      watching?'Your partner is dueling on the east causeway.':story.objective)
    text(hint,pad?'A':'E')
    text(journalKey,pad?'Y':'J')
    text(mapKey,pad?'X':'M')
    text($('#rh-profile kbd'),pad?'LB':'P')
    text($('#rh-arts kbd'),pad?'RB':'K')
    text($('#rh-style kbd'),pad?'LB':'V')
    text(walk,pad?'Left stick   Move     RB   Run     A   Talk':'WASD  Move    Shift  Run    E  Talk    Wheel  Zoom')
    target.hidden=!near
    if (near) text(interact,near.verb+near.name)
  }
  $('#rh-journal').onclick=actions.journal
  $('#rh-style').onclick=actions.style
  $('#rh-profile').onclick=actions.profile
  $('#rh-arts').onclick=actions.arts
  if (actions.map) {
    $('#rh-map').hidden=false
    $('#rh-map').onclick=actions.map
  }
  go.onclick=actions.return
  target.onclick=actions.interact
  for (const el of ui.querySelectorAll('.rh-close')) el.onclick=close
  return {frame,close,journal,drawDialog,navigate,choose,
    get conversationTop(){return speech.hidden?1:speech.getBoundingClientRect().top/Math.max(1,innerHeight)},
    get modal(){return !book.hidden||!speech.hidden}, get reading(){return !book.hidden},
    visible(flag){ui.hidden=!flag;if(!flag)close()},
    dispose(){ui.remove();style.remove()}}
}
