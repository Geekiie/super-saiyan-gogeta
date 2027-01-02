const crest = `<svg viewBox="0 0 82 62" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
 <path d="M29 36C15 35 6 27 4 18M27 31Q12 25 14 6M20 26Q14 24 11 13M29 24Q22 20 23 10M53 36C67 35 76 27 78 18M55 31Q70 25 68 6M62 26Q68 24 71 13M53 24Q60 20 59 10"/>
 <path d="M41 9l4 7-4 6-4-6zM28 42c8-8 1-20 13-20s5 12 13 20Z M28 46h26M36 46q5 12 10 0M18 42l23 17 23-17"/>
 <path fill="currentColor" d="M41 0l1 5-1 1-1-1zM36 39q3-10 1-12l3-1-1 13Z"/></svg>`
const sun=`<svg viewBox="0 0 82 62" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
 <circle cx="41" cy="25" r="15"/><path d="M41 1v7m-11-5 3 6M52 3l-3 6M23 9l5 5m26 0 5-5M24 20l-7-3m41 3 7-3"/>
 <path d="m41 11 4 10 9 4-9 4-4 10-4-10-9-4 9-4zM4 28c18-1 17 16 37 16s19-17 37-16c-12 8-11 23-37 24-26-1-25-16-37-24Z"/>
 <path d="m24 51 17 9 17-9M17 35l9 8m39-8-9 8"/></svg>`
const wing=`<svg viewBox="0 0 82 62" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
 <path d="M41 19C30 18 20 8 3 9c13 9 7 24 26 26q8 2 12 15 4-13 12-15C72 33 66 18 79 9 62 8 52 18 41 19Z"/>
 <path d="M41 53v7M41 10l5 7-5 8-5-8zM14 15q4 12 13 14M68 15q-4 12-13 14M26 20l7 4M56 20l-7 4M34 30l7 7 7-7"/>
 <g fill="currentColor"><path d="m41 1 2 4-2 2-2-2z"/><circle cx="23" cy="21" r="1"/><circle cx="59" cy="21" r="1"/></g></svg>`
const glyph = paths=>`<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">${paths}</svg>`
const tune = glyph('<path d="M3 5h7m4 0h7M3 12h11m4 0h3M3 19h3m4 0h11"/><circle cx="12" cy="5" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="19" r="2"/>')
const note = glyph('<path d="M8 18V6l12-3v12M8 10l12-3"/><ellipse cx="5" cy="18" rx="3" ry="2.45"/><ellipse cx="17" cy="15" rx="3" ry="2.45"/>')
const sword = glyph('<path d="M4 20l5-5m-4-4 8 8m-6-6 11-11 4 0v4L11 17M3 19l2 2"/>')
const shield = glyph('<path d="M12 2l8 3v6q-1 7-8 11-7-4-8-11V5zM12 7v9"/>')
const plus = glyph('<path d="M4 12h16M12 4v16"/>')
const implementsArt={
  longsword:glyph('<path d="M2 21l6-6m-4-4 9 9m-7-7L17 2h5v5L11 18M9 15 19 5M2 19l3 3"/><path fill="currentColor" stroke="none" d="m10 16 12-14v5L11 18Z"/>'),
  hammer:glyph('<path d="m2 20 10-10 2 2L4 22zM6 5l4-4 13 13-4 4zM8 7l4-4m5 13 4-4"/><path fill="currentColor" stroke="none" d="M6 5l4-4 2 2-4 4zm11 11 4-4 2 2-4 4z"/>'),
  daggers:glyph('<path d="M2 3l7 3 8 10-2 2L5 10zM22 3l-7 3-2 3 3 3 3-2zM8 13l-2 3 3 2 2-3m-7-1 7 6m9-6-7 6m3-3 4 5m-12-5-4 5"/>')
}
const bookIcon=glyph('<path d="M2 4q5-1 10 2 5-3 10-2v15q-5-1-10 2-5-3-10-2zM12 6v15M5 8l4 1M5 12l4 1M15 9l4-1M15 13l4-1"/>')
const star=glyph('<path d="m12 1 2 8 8 3-8 2-2 9-2-9-8-2 8-3Z"/><path d="M3 3v4M1 5h4m14 12v4m-2-2h4"/>')
const cloak=glyph('<path d="M8 7Q7 1 12 1t4 6l3 3 3 10-7 2-3-9-3 9-7-2 3-10zM8 7l4 4 4-4M6 14l5-4m7 4-5-4"/>')
const pulse=glyph('<path d="M1 12h4l2-5 3 12L14 3l3 13 2-4h4"/>')
const time = t=>Math.floor(Math.max(0,t)/60000)+':'+String(Math.floor(Math.max(0,t)/1000)%60).padStart(2,'0')
const duration = ms=>time(Math.round(ms/1000)*1000)
const legend = k=>k.replace(/^(Key|Digit)/,'').replace('Arrow','').replace('Numpad','N')
export function createHud(ctx,parent,actions) {
  const style = document.createElement('style')
  style.textContent = ctx.sources['haven/haven.css']
  const ui = document.createElement('div')
  ui.className = 'rh-stage'
  ui.innerHTML = `
  <div class="rh-ready" role="region" aria-label="Encounter">
    <div class="rh-intro">
      <div class="rh-brand">${crest}Rhythm Haven</div>
      <div class="rh-chapter">Floor 01 <i></i> Reedwake Causeway</div>
      <h1>The Bellhart</h1>
      <p>The ferry sank nine years ago. Every dusk, the stag still rings for one last passenger.</p>
      <div class="rh-rule"></div>
      <div class="rh-song">${note}<span></span></div>
      <select id="rh-track" aria-label="Choose a song" hidden></select>
      <div class="rh-detail"></div>
      <div class="rh-loadout" role="group" aria-label="Weapon arrangement">
        <button data-weapon="longsword" title="Prelude · 90 notes, six holds" aria-pressed="true">${implementsArt.longsword}Longsword</button>
        <button data-weapon="hammer" title="Anvil · 142 notes, heavy chords" aria-pressed="false">${implementsArt.hammer}Hammer</button>
        <button data-weapon="daggers" title="141 notes, rapid alternation" aria-pressed="false">${implementsArt.daggers}Daggers</button>
        <button id="rh-fifth" aria-pressed="false" aria-label="Use five keys">5K</button>
      </div>
      <div class="rh-remix" role="group" aria-label="Local beatmap changes" hidden>
        <button data-mod="mirror" aria-pressed="false">${glyph('<path d="M12 2v20M8 5v14H2Zm8 0v14h6Z"/>')} Mirror lanes</button>
        <button data-mod="guards" aria-pressed="false">${shield} Guard phrases</button>
      </div>
      <div class="rh-instruct">
        <div class="rh-keys"></div>
        <span>${sword} Strike</span><span>${shield} Guard</span>
      </div>
      <div class="rh-how">Tap either color on the line. Release holds at the tip.</div>
      <div class="rh-actions">
        <button id="rh-start"><span>Begin duel</span><b>↵</b></button>
        <button id="rh-practice">Practice</button>
      </div>
      <div class="rh-options">
        <button id="rh-learn">${shield} Learn</button>
        <button id="rh-settings">${tune} Tuning</button>
        <button id="rh-import" title="Choose local osu!mania beatmaps and audio">${plus} Import song</button>
        <button id="rh-library" hidden>${note}Songbook</button>
        <button id="rh-codex">${bookIcon}Codex</button>
        <button id="rh-equip" title="Equip arts in Dunlin (K)" aria-haspopup="dialog">${star}Arts</button>
        <button id="rh-dress" aria-haspopup="dialog">${cloak}Character</button>
        <button id="rh-passport" hidden>${cloak}Keeper</button>
        <button id="rh-solo" hidden>${sword}Fight solo</button>
        <button id="rh-best" hidden>${pulse}Best replay</button>
        <button id="rh-duet" hidden title="Both players choose the same private beatmap. No music is shared.">Practice duet</button>
        <button id="rh-decline" hidden>Decline</button>
      </div>
      <input type="file" id="rh-files" multiple hidden accept=".osz,.osu,.mp3,.ogg,.wav,.flac,.m4a,.opus">
      <div class="rh-status" role="status"></div>
      <button id="rh-explore">${glyph('<circle cx="12" cy="12" r="9"/><path d="M17 7l-3.5 6.5L7 17l3.5-6.5Z M12 1v4M12 19v4M1 12h4M19 12h4"/>')} Back to world</button>
    </div>
    <div class="rh-corner"><kbd>Esc</kbd> World menu</div>
  </div>
  <button class="rh-route" hidden></button>
  <div class="rh-play" hidden role="region" aria-label="Battle">
    <div class="rh-stats"><span>Score <b></b></span>${pulse}<span>Accuracy <b></b></span></div>
    <div class="rh-vitals">
      <div><em aria-hidden="true"></em><span>Bell keeper</span><b></b><i></i></div>
      <div><em aria-hidden="true"></em><span>The Bellhart</span><b></b><i></i></div>
      <output class="rh-count" aria-live="off"></output>
    </div>
    <div class="rh-hint" hidden></div>
    <div class="rh-foot">${note}<span></span><small></small><button id="rh-last" hidden>Finish take</button><button id="rh-stop">Return</button><div><i></i></div></div>
  </div>
  <dialog class="rh-dialog"><form method="dialog">
    <button class="rh-x" value="cancel" aria-label="Close">×</button>
    <div class="rh-chapter">Rehearsal<i></i><b id="rh-part"></b></div>
    <h2>Practice a phrase</h2>
    <label class="rh-weapon">Arrangement<select id="rh-arrange">
      <option value="">Original · Longsword</option>
      <option value="longsword">Longsword · Variation</option>
      <option value="daggers">Daggers</option>
      <option value="hammer">Hammer</option>
    </select></label>
    <label>Section<select id="rh-phrase" aria-describedby="rh-drill-tip"></select></label>
    <figure class="rh-roll">
      <figcaption><b></b><span></span></figcaption>
      <canvas width="438" height="98" aria-label="Note positions by key, read from left to right"></canvas>
      <p id="rh-drill-tip" aria-live="polite"></p>
    </figure>
    <label class="rh-check"><input type="checkbox" id="rh-loop"> Repeat this section</label>
    <button type="button" class="rh-gold" id="rh-rehearse">Start practice</button>
  </form></dialog>`
  parent.append(style,ui)
  const $ = selector=>ui.querySelector(selector)
  const ready = $('.rh-ready'), play = $('.rh-play'), modal = $('dialog')
  const start = $('#rh-start'), picker = $('#rh-track'), file = $('#rh-files')
  const fifth=$('#rh-fifth')
  fifth.onclick=actions.fifth
  const buttons = [...ready.querySelectorAll('button')]
  const mods=ui.querySelectorAll('[data-mod]')
  for(const button of mods)button.onclick=()=>actions.localMod(button.dataset.mod)
  const fields = ui.querySelectorAll('.rh-stats b,.rh-vitals b')
  const bars = ui.querySelectorAll('.rh-vitals i,.rh-foot i')
  const foot = $('.rh-foot span'), stamp = $('.rh-foot small'), count = $('.rh-count')
  const set = (el,value)=>{if (el.textContent!==value) el.textContent=value}
  let opponentName='The Bellhart',chart, phrases, disabled=false
  function status(text) { $('.rh-status').textContent=text }
  function rank(){
    if(fifth.hidden)return
    const pass=actions.unlocked?.()
    fifth.disabled=disabled||!pass
    set(fifth,pass?'5K':'5K · F')
    const help=pass?'Toggle center bell. Each duet player chooses separately.':'Pass All Hands at the Hunter board in the Knotted Oar to unlock five keys.'
    if(fifth.title!==help)fifth.title=help
  }
  function select(tracks,idx,settings,padKeys,arrangement) {
    chart=arrangement??tracks[idx].chart
    const base=tracks[0].chart,entry=ctx.modules['haven/catalog.js'].encounter(base.id,base.version)
    const ray=base.id==='windray',boss=base.id==='dredger'
    $('.rh-vitals em').innerHTML=implementsArt[chart.weapon]??note
    $('.rh-vitals div+div em').innerHTML=boss?sun:ray?wing:crest
    opponentName=entry?.name??'The Bellhart'
    if($('.rh-intro').dataset.id!==base.id){
      $('.rh-intro').dataset.id=base.id
      $('.rh-brand').innerHTML=(boss?sun:ray?wing:crest)+'Rhythm Haven'
      $('.rh-intro .rh-chapter').lastChild.nodeValue=boss?' The Chain Drum · Dry Bell':ray?' East watch · Latch':' Reedwake Causeway'
      $('.rh-intro h1').textContent=opponentName
      $('.rh-intro p').textContent=boss?
        'An old fish is caught between the teeth of the wheel. Follow the reed when the horns fall quiet. Strike the bronze on the final chord.':ray?
        'A net meant for herring has caught the wind. Cut the scarlet cord before she dives again.':
        'The ferry sank nine years ago. Every dusk, the stag still rings for one last passenger.'
    }
    const width=35*settings.laneWidth
    $('.rh-stats').style.width=width+'%'
    $('.rh-stats').style.left=(44-width)*settings.highwayPosition+'%'
    $('.rh-song span').textContent = chart.title
    $('#rh-learn').hidden=boss || ray || chart.keys!==4 || !!chart.local || !ctx.modules['haven/tutor.js']
    $('#rh-equip').hidden=!!chart.local
    $('.rh-weapon').hidden=!!chart.local
    $('.rh-remix').hidden=!chart.local
    for(const button of mods)button.setAttribute('aria-pressed',String(!!chart.modifiers?.[button.dataset.mod]))
    fifth.hidden=!entry?.fifth||!!chart.local
    fifth.setAttribute('aria-pressed',String(chart.keys===5))
    rank()
    for (const button of ui.querySelectorAll('[data-weapon]')) {
      const weapon=button.dataset.weapon
      const label=weapon==='longsword'?'Melody and holds':weapon==='hammer'?'Heavy chords':'Rapid alternation'
      button.title=chart.local?'Change the weapon animation and keep the mapped notes.':label+' · '+entry.heads[weapon]+' notes'
      button.setAttribute('aria-pressed', String(chart.weapon===button.dataset.weapon))
      button.onclick=()=>actions.weapon(button.dataset.weapon)
    }
    if(!modal.open)arrange.value=chart.seed==null?'':chart.weapon
    picker.hidden = tracks.length===1
    $('.rh-song').hidden = !picker.hidden
    picker.replaceChildren(...tracks.map(({chart:c},i)=>new Option(
      c.title+' · '+(i===idx?chart:c).keys+'K '+(i===idx?chart:c).difficulty, String(i))))
    picker.selectedIndex=idx
    $('.rh-detail').textContent = [chart.local?'Local practice':chart.difficulty,chart.keys+' keys',
      chart.bpm ? Math.round(chart.bpm)+' BPM' : chart.artist, duration(chart.finalImpact??chart.duration),
      chart.notes.length+' notes'].map(s=>s.replaceAll(' ','\u00a0')).join('  ·  ')
    $('.rh-how').textContent=chart.seed!=null?'Variable chart · Unranked, no personal best saved.':
      'Tap either color on the line. Release holds at the tip.'
    if(chart.local) $('.rh-how').textContent=chart.modifiers?.guards?
      'Guard every fourth measure. The original hit times stay fixed.':
      chart.modifiers?.mirror?'Lanes are reversed. The original hit times stay fixed.':'Original beatmap. Change weapons without moving notes.'
    if(!fifth.hidden&&chart.keys===5){
      const center=padKeys?.[2]??legend(settings.bindings[5][2])
      $('.rh-how').textContent='Ring the center bell with '+center+'. '+(chart.seed!=null?'Variable chart · Unranked.':'Your partner can stay on four keys.')
    }
    $('.rh-keys').replaceChildren(...(padKeys??settings.bindings[chart.keys].map(legend)).map(k=>{
      const key=document.createElement('kbd')
      key.textContent=k
      return key
    }))
    const hints=ui.querySelectorAll('.rh-instruct span')
    hints[0].style.color=settings.colorblind?'#61dcff':settings.offenseColor
    hints[1].style.color=settings.colorblind?'#ffbf45':settings.defenseColor
    if(!modal.open)book=chart
    labels=padKeys??settings.bindings[chart.keys].map(legend)
    inks=settings.colorblind?['#61dcff','#ffbf45']:[settings.offenseColor,settings.defenseColor]
    $('#rh-best').hidden = true
    if(modal.open)preview()
    else $('#rh-loop').checked=false
    status('')
  }
  start.onclick=actions.start
  // The selected weapon and its seed stay locked to the diagram until
  // the player chooses to change parts. Draw the score in musical time.
  let book,labels,inks,patterns=[]
  const section=$('#rh-phrase'),arrange=$('#rh-arrange')
  const drill=()=>patterns.find(item=>section.value==='drill:'+item.id)
  function segment(){
    const i=Number(section.value)
    return drill()??{name:phrases[i]?.name??'Whole song',
      start:phrases[i]?.start??0,end:i<0?book.duration:phrases[i+1]?.start??book.duration}
  }
  function preview(){
    const pick=segment(),{start,end,name}=pick
    const notes=pick.notes??book.notes.filter(n=>n.time>=start&&n.time<end)
    const figure=$('.rh-roll'),paper=$('.rh-roll canvas'),g=paper.getContext('2d')
    // Include the release even when the next phrase starts under the hold.
    const tail=notes.reduce((t,n)=>Math.max(t,n.end??n.time),start)
    const step=17,left=42,w=paper.width-left-7,span=Math.max(1,end-start,tail-start)
    paper.height=step*book.keys+6
    set($('figcaption b'),pick.tip?time(start)+'  ·  '+time(end):name)
    set($('figcaption span'),notes.length+' notes  ·  '+duration(span))
    set($('#rh-drill-tip'),pick.tip??(patterns.length?'For a shorter exercise, choose a pattern at the end of the section list.':
      'Read from left to right. Long strokes end where you lift your finger.'))
    figure.classList.toggle('rh-focus',!!pick.tip)
    g.font='bold 13px Barlow, sans-serif'
    g.textAlign='right'
    for(let i=0;i<book.keys;i++){
      const y=i*step+3
      g.fillStyle='#d8c69f'
      g.fillText(labels[i],left-9,y+13,32)
      g.fillStyle=i%2?'#172639':'#112031'
      g.fillRect(left,y,w,step-1)
    }
    const x=t=>left+Math.round((w-6)*(t-start)/span)
    g.fillStyle='#435266'
    for(let i=0;i<=8;i++)g.fillRect(left+Math.floor((w-1)*i/8),3,1,paper.height-7)
    const size=notes.length>140?2:notes.length>60?4:6
    for(const n of notes){
      const a=x(n.time),b=n.end?Math.min(left+w-2,x(n.end)):a,y=11+n.lane*step
      g.fillStyle=inks[+!!n.defense]??(n.defense?'#ff766c':'#51ceff')
      if(n.end){
        g.fillRect(a,y-1,Math.max(1,b-a),3)
        g.fillRect(b,y-4,2,9)
      }
      g.fillRect(a,y-4,size,8)
      if(n.defense&&size>=4)g.clearRect(a+1,y-2,size-2,4)
      else if(size>=4){g.fillStyle='#d9faff';g.fillRect(a,y-4,size,1)}
    }
    $('#rh-rehearse').disabled=!notes.length
  }
  function parts(){
    const old=section.value
    phrases=book.phrases??Array.from({length:Math.ceil(book.duration/20000)},(_,i)=>({start:i*20000,name:'Section '+(i+1)}))
    section.replaceChildren(new Option('Whole song','-1'),
      ...phrases.map((p,i)=>new Option(time(Math.round(p.start/1000)*1000)+'   '+p.name,String(i))))
    patterns=book.local?[]:ctx.modules['haven/drills.js']?.drills(book,ctx.modules['haven/catalog.js'])??[]
    if(patterns.length){
      const group=document.createElement('optgroup')
      group.label='Pattern drills'
      group.append(...patterns.map(p=>new Option('Practice  ·  '+p.name,'drill:'+p.id)))
      section.append(group)
    }
    if([...section.options].some(o=>o.value===old))section.value=old
    set($('#rh-part'),book.keys+' keys')
    preview()
  }
  function rehearse(original){
    book=original?.notes&&!original.drill&&!original.local&&!original.tutorial&&original.id===chart.id?original:chart
    arrange.value=book.seed==null?'':book.weapon
    section.value=''
    parts()
    modal.showModal()
    section.focus({preventScroll:true})
  }
  function changePart(dir){
    if(book.local)return
    arrange.selectedIndex=(arrange.selectedIndex+dir+arrange.length)%arrange.length
    arrange.onchange()
    arrange.focus()
  }
  function browse(dir){
    section.selectedIndex=Math.max(0,Math.min(section.length-1,section.selectedIndex+dir))
    section.focus()
    preview()
  }
  arrange.onchange=()=>{book=actions.part(arrange.value);parts()}
  section.onchange=preview
  $('#rh-practice').onclick=()=>rehearse()
  $('#rh-rehearse').onclick=()=>{
    const {start,end}=segment(),loop=$('#rh-loop').checked,chosen=drill()
    modal.close()
    if(chosen)return actions.drill(book,chosen,loop)
    actions.practice(start,end,loop,'',book)
  }
  $('#rh-settings').onclick=actions.settings
  $('#rh-learn').onclick=actions.learn
  $('#rh-import').onclick=()=>file.click()
  $('#rh-explore').onclick=actions.explore
  $('#rh-solo').onclick=actions.solo
  $('.rh-route').onclick=()=>{actions.back();actions.explore()}
  $('#rh-best').onclick=actions.best
  $('#rh-duet').onclick=actions.duet
  $('#rh-decline').onclick=actions.decline
  $('#rh-stop').onclick=actions.back
  $('#rh-last').onclick=actions.finishLoop
  file.onchange=()=>{
    const files=Array.from(file.files)
    file.value=''
    if (files.length) actions.import(files)
  }
  picker.onchange=()=>actions.select(picker.selectedIndex)
  function lock(value) {
    if (value===disabled) return
    disabled=value
    for (const button of buttons) if (button!==start) button.disabled=value
    picker.disabled=value
  }
  function readyView({peer,waiting,invited,busy,best,canSync,privateInvite}) {
    start.disabled=busy
    lock(busy||waiting)
    rank()
    $('#rh-best').hidden = !best
    $('#rh-duet').hidden = !(peer && canSync && !waiting)
    $('#rh-solo').hidden = !peer || !!chart.local || waiting
    set($('#rh-duet'),privateInvite?'Join duet':'Practice duet')
    $('#rh-decline').hidden = !invited || waiting
    set(start.firstElementChild,busy?'Preparing…':waiting?'Cancel request':chart.local?'Play locally':
      privateInvite?'Begin duel':invited?'Join duet':peer?'Ready for duet':'Begin duel')
  }
  function phase(name) {
    ready.hidden=name!=='ready'
    play.hidden=name!=='playing' && name!=='intro'
    $('.rh-route').hidden=name!=='approach'
  }
  function travel(distance,pad,pans,id) {
    const route=$('.rh-route')
    if (!route.hidden) set(route,(pans?'Hob’s galley':id==='dredger'?'The Chain Drum':id==='windray'?'East watch':'Reedwake Causeway')+'  ·  '+(distance?distance+' m  ·  ':'')+(pad?'B':'C')+' to stop')
  }
  const opponent=$('.rh-vitals div+div span')
  function battle({stats,song,title,clock,total,mode,loop,take,pad,hint,pans,alias,trial,rehearsal}) {
    set($('.rh-vitals span'),alias||'Bell keeper')
    $('.rh-hint').hidden=!hint
    set($('.rh-hint'),hint)
    set(fields[0],String(stats.score).padStart(7,'0'))
    set(fields[1],(100*stats.accuracy).toFixed(2)+'%')
    set(fields[2],Math.ceil(stats.hp)+' HP')
    set(opponent,trial?(rehearsal?'Brass bell':'Hunter trial'):pans?'Hob’s lesson':opponentName)
    set(fields[3],trial?(rehearsal?'5 keys':'80% goal'):pans?'70% goal':Math.ceil(stats.stamina)+' STA')
    bars[0].style.transform='scaleX('+stats.hp/100+')'
    bars[1].style.transform='scaleX('+(pans?stats.score/1e6:stats.stamina/100)+')'
    bars[2].style.transform='scaleX('+Math.min(1,Math.max(0,clock/total))+')'
    set(foot,(take?'Take '+take+'   /   ':mode?mode+'   /   ':'')+(title||song))
    set(stamp,time(Math.min(clock,Math.round(total/1000)*1000))+'  /  '+duration(total))
    set(count,clock<0?String(Math.ceil(-clock/1000)):'')
    $('#rh-last').hidden=!loop
    set($('#rh-last'),pad?'Y · Finish take':'Finish take')
    set($('#rh-stop'),pad&&take?'B · Return':'Return')
  }
  return {select,phase,battle,status,readyView,travel,get modal(){return modal.open},
    rehearse,browse,changePart,buttons:()=>buttons.filter(b=>!b.closest('[hidden]')&&!b.disabled), dispose(){ui.remove();style.remove()}}
}
