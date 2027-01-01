// The keeper's book is a view onto the last confirmed character snapshot.
// Reading, paging and dismissing it have no authority to record a sighting.
const unknown={
  name:'An empty plate',title:'Tracks in the silt',plate:'First impression',art:'shadow',
  image:'A black silhouette stands at the edge of the water. Something hangs from its many branches.',
  paragraphs:[
    'A double print, sharp at the toes. I followed it out to the last arch. There the prints simply stopped.',
    'A little later I heard the ring of bronze, though nobody in Dunlin had pulled the rope.'
  ],
  note:'Finish a duel at Reedwake Causeway to identify this creature.'
}

const leaves=[
  {
    title:'The Bellhart',plate:'At the landing',art:'hart',
    image:'A white stag watches from the shallows, three bells hanging from its copper antlers.',
    paragraphs:['At dusk the white hart walks out to meet a boat that sank nine years ago. Each evening, it rings for one last passenger.'],
    note:'A Bell Beneath the Reeds'
  },{
    title:'The last arch',plate:'The lower town',art:'map',
    image:'A street map of Dunlin. From the fish steps, the red line crosses the southern bridge and heads east to the causeway.',
    paragraphs:[
      'The fish steps are on the west bank. Take the southern bridge east and follow the road between the orchard and the fruit stalls.',
      'Look between the last three arches. The water hides a landing, and the hart’s shadow ends where the old boards do.'
    ],
    note:'Ask Tavi at the fish steps what a crossing costs.'
  },{
    title:'A fork of gold',plate:'Antler & hoof',art:'antler',
    image:'A detailed study of a golden fork pendant and two impressions of a split hoof.',
    paragraphs:[
      'What looks like gold is a skin of bronze. I found a sliver on the mooring post. Inside it the antler was white and full of little holes.',
      'The two halves of a hoof spread on mud and close on stone. Listen for the change. The quiet steps come just before the charge.'
    ],
    note:'The post is polished smooth at the height of a child’s hand.'
  },{
    title:'A borrowed beat',plate:'The first answer',art:'charge',
    image:'The stag lowers its head to charge. The bell on the forward tine swings out toward the keeper.',
    paragraphs:[
      'The boarding call keeps four beats to a bar at 120 BPM. In Prelude, the fiddle climbs at eight seconds. Four seconds later the hart answers in reverse.',
      'Guard the reply with the same four keys. After a miss, two clean guards put you back on the attack when the forced defense ends.'
    ],
    note:'Try “Antlers lowered” on the copper pans at the Knotted Oar.'
  },{
    title:'A boat of lights',plate:'The Halfpenny',art:'boat',
    image:'The unmoored ferry under a sunset arch. Twenty-three pale lights span its canopy.',
    paragraphs:[
      'When the hart tires, the link under its forward tine hangs loose. Strike the chain. The animal will find its own way home.',
      'Once, in the instant after the bell hit the stones, I saw an entire boat under the arch. Twenty-three lamps burned along its rail.'
    ],
    note:'Win with a full combo to keep a print of the crossing in your satchel.'
  },{
    title:'The second shore',plate:'Two chalk rubbings',art:'chalk',
    image:'Matching zigzags in the chalk inside the bell and on a dock timber below the waterline.',
    paragraphs:[
      'I took a rubbing inside the bell and another from a streak of white under the dock. Lay one over the other and every turn falls into place.',
      'Isle chalk keeps the shape of a sound. Something on the far side of the lock has struck the same pattern often enough to leave a mark.'
    ],
    note:'After the chain breaks, follow the west bank north to the shuttered lock.'
  },{
    title:'Paid in salt',plate:'The missing fare',art:'ticket',
    image:'Two halves of a brass passenger token fit together. A narrow fare slip bears the number twenty-four.',
    paragraphs:[
      'Dessa cut twenty-three names into the tavern wall. At the foot of the fare board on Latch road I found a twenty-fourth.',
      '“Tavi, line boy, age ten. Paid in salt.” A wet hoof had pressed clean through the next leaf. He had gone ashore to catch his mother’s line.'
    ],
    note:'Compare the fare board to the name slab inside the Knotted Oar.'
  },{
    title:'The open hand',plate:'From Nera’s book',art:'palm',
    image:'On the back of a fare sheet, a small boy in a storm cap offers salt from his open hand to the young white hart.',
    paragraphs:[
      '“Tavi says that if he holds still enough, he can feel the whiskers count the grains. We were late away again.”',
      'Below the sketch is a second note in the same hand, written nine years later.',
      '“I ring for him every dusk. I think the old hart is still waiting for us both.”'
    ],
    note:'Nera, pilot of the Halfpenny  ·  Reverse of a fare sheet'
  }
]

const seaShadow={
  name:'An empty plate',title:'A second sail',plate:'In the updraft',art:'wind-shadow',
  image:'Above the roofs of Latch a dark wing eclipses the sun.',
  paragraphs:[
    'The Thimble left with one sail. The lookout counted two on the way home.',
    'I climbed the eastern stairs to see for myself. When the pilot turned into the wind, the top sail kept going.'
  ],
  note:'Finish a duel beyond the signal loft in Latch to identify this creature.'
}
const windLeaves=[
  {
    title:'The Windray',plate:'A sail of silk',art:'windray',
    image:'A turquoise ray with red crescents on its fins circles the windmills of Latch. Three glass floats trail from its jaw.',
    paragraphs:['All the way in from the herring grounds she kept pace with the Thimble. When the boat stopped, she began to circle.'],
    note:'A Net Full of Stars'
  },{
    title:'The sea watch',plate:'Above the loft',art:'watch',
    image:'A chart of the piers of Latch. A red route crosses the long quay and goes up the east stair to the watch.',
    paragraphs:[
      'Follow the salt road from Dunlin’s fare board. In Latch keep to the long quay until you pass the sail dyer with the blue fingers.',
      'Climb either stair to the signal loft. Walk round the bell to the boards where the wind comes straight up through the cracks.'
    ],
    note:'Her shadow sometimes gets there before you do.'
  },{
    title:'A false eye',plate:'The wing at rest',art:'wing',
    image:'The scarlet crescent around a gold star on a turquoise fin. An inset depicts a much smaller amber eye.',
    paragraphs:[
      'The great eye on each wing is a patch of dark scales. A wave passes through them just before she turns, as if the star inside had winked.',
      'The real eye, no bigger than a thumbnail, is tucked behind the curl that gathers the wind.'
    ],
    note:'Sivi has tried six times to mix that particular blue.'
  },{
    title:'Against the wind',plate:'The upward turn',art:'swoop',
    image:'The ray banks over the water. A white trail traces a dive and climb past the last windmill.',
    paragraphs:[
      'Four plucked strings. A little space. The same four again. By the end of the second call my foot had found the beat.',
      'Listen for the flute when the drums fall away. With the longsword, keep counting through the turn and lift each finger as the note ends.'
    ],
    note:'Four beats to a bar   ·   160 BPM'
  },{
    title:'Three glass floats',plate:'The broken mesh',art:'floats',
    image:'Red, turquoise and cobalt glass floats hang from a torn fishing net. A strand of red line has slipped free.',
    paragraphs:[
      'Finch knew the floats at once. He made the red one at sixteen. The next two he bought with his first winter’s pay.',
      'He taught me to find the one thread that holds a whole row of knots. When the ray tires and the line goes slack, it takes one cut.'
    ],
    note:'“Glass lasts. It’s the string you have to watch.”   ·   Finch'
  },{
    title:'A fourth knock',plate:'The sounding post',art:'wake',
    image:'The Thimble in profile. Ripples spread between the boat and three brass studs on a wooden post.',
    paragraphs:[
      'Two knocks close together, a pause, then one. The Thimble was still half a mile out when we heard her oar through the post.',
      'I left my hand on the wood. Something tapped back from just beneath the boards. So lightly I thought it was my pulse.'
    ],
    note:'The net gantry lists three calls. None has a fourth knock.'
  },{
    title:'Under the corks',plate:'A nursery in the wake',art:'school',
    image:'Small luminous rays spill through a gap in the net and wheel into the stars.',
    paragraphs:[
      'The smallest could have slept in my palm. They had folded themselves into the mesh like letters and gone quite still.',
      'When the last stitch came free they rose in a bright, ragged line. Their mother went on circling until the slowest caught up.'
    ],
    note:'Win with a full combo to see the school take flight.'
  },{
    title:'Two hems',plate:'From Sivi’s workbasket',art:'cross-stitch',
    image:'Two lengths of linen embroidered with a large ray and a small one. Six blue flowers surround them.',
    paragraphs:[
      '“I stitched the little one into my niece’s first sailcloth. Dad kept stealing glances at it when he thought I wasn’t looking.”',
      '“I did the big one inside his good coat. When he carries her, they fly together.”'
    ],
    note:'Sivi, sail dyer of Latch   ·   Thread on linen'
  }
]
const siltShadow={
  name:'An empty plate',title:'The moving bank',plate:'Below the wheel',art:'silt-shadow',
  image:'A jagged back rises from a pool of brass-coloured light under a stone arch.',
  paragraphs:[
    'The pilot told me to sound the bottom with an oar before I put my foot down. Where the chalk said twelve feet, I counted two.',
    'I leaned on the blade. The bottom rolled over.'
  ],
  note:'Finish a duel at the chain drum in the Dry Bell to identify this creature.'
}
const siltLeaves=[
  {
    title:'The Dredger',plate:'The keeper of the bed',art:'dredger',
    image:'The pale plates of a great sturgeon rise above the green water. Long whiskers trail from its shovel nose.',
    paragraphs:['Every spring a single sturgeon clears the ferry channel. This year the mud came up to the first rung of the boarding ladder.'],
    note:'When the River Held Its Breath'
  },{
    title:'The wet road',plate:'Beneath Dunlin',art:'cistern',
    image:'A plan of the Dry Bell. Two side rooms flank a chain crossing on the path from the ferry lift to the sun wheel.',
    paragraphs:[
      'Ride down from the ferry landing. The intake lies west and the bells east. Line up the brass fish with the white mark and copy the three stamps.',
      'Across the chain, look for the chalk above the stair. The drum is on the far side of the sun wheel.'
    ],
    note:'I keep this plan folded inside my hat. Everything else gets wet.'
  },{
    title:'Rings of bone',plate:'A lost scute',art:'scute',
    image:'A pale ridged plate with thirteen growth lines rests beside a branching stem of pondweed.',
    paragraphs:[
      'I took one of the white shields for a piece of the old lock. A strand of pondweed had worked its roots into a crack.',
      'Thirteen ridges run around the point. The newest one is so thin I had to hold the plate up to the light to catch it.'
    ],
    note:'The back of the shield is as smooth as the inside of an eggshell.'
  },{
    title:'Hold the beat',plate:'Turning upstream',art:'upstream',
    image:'The sturgeon pitches up into a shaft of light, its warm fins spread over the black chain.',
    paragraphs:[
      'The drum sounds once a turn. Halfway through the song I lost it. All I could hear was a high thin voice, like someone singing into a bottle.',
      'I kept time with my heel. By the time the low strings came back I was ready for them.'
    ],
    note:'Four beats to a bar   ·   144 BPM'
  },{
    title:'A bent tooth',plate:'The worn link',art:'pawl',
    image:'A bent bronze tooth catches a steel link. The edges of the tooth shine on both sides.',
    paragraphs:[
      'A tooth bent round the chain. Every time the fish tried to turn, the whole weight of the drum came down on its back.',
      'Both faces of the tooth are polished smooth. Someone, somewhere, has been turning this wheel the other way.'
    ],
    note:'Wait for the final chord. Strike the bronze.'
  },{
    title:'Across the bed',plate:'The mill answers',art:'grist',
    image:'A waterwheel turns under a mill with a steep red roof. An ear of barley arches over the far bank.',
    paragraphs:[
      'Three taps rang up the shaft after the drum came loose. The last came back twice. The second time there was a wooden creak behind it.',
      'I drew the mill the way I heard it. Someone on the far side is going to laugh at the size of that wheel.'
    ],
    note:'There was barley in the seam of the gate again this morning.'
  },{
    title:'Six breaths',plate:'The open iris',art:'daywheel',
    image:'A ring of golden shutters opens like petals. Sunlight falls in a widening path across the water.',
    paragraphs:[
      'For six breaths the wheel above us opened. Each shutter threw a little crescent of daylight on the next.',
      'I had forgotten what a shadow looked like under my own feet.'
    ],
    note:'Win with a full combo to see the far mill.'
  },{
    title:'The small hours',plate:'A child’s drawing',art:'nightshift',
    image:'A wax drawing of the brass fish and its enormous parent, held together with a length of thread.',
    paragraphs:[
      '“Please tie the little one on very tight this time. She got as far as the second bend last night and I had to go in after her.”',
      'The pilot kept this drawing. Under the fold she had written, “Half past two. Found him asleep on the intake. Both fish accounted for.”'
    ],
    note:'Tavi, aged eight   ·   Wax on the back of a watch bill'
  }
]
const volumes={
  bellhart:{region:'Reedwake',unknown,leaves},
  windray:{region:'Latch',unknown:seaShadow,leaves:windLeaves},
  dredger:{region:'Dry Bell',unknown:siltShadow,leaves:siltLeaves}
}
const instruments={longsword:'Longsword',daggers:'Daggers',hammer:'Hammer'}
const comma=n=>n.toLocaleString('en-US')
export function readCodex(progress,mastery,id='bellhart') {
  if(!Object.hasOwn(volumes,id))id='bellhart'
  const {unknown,leaves}=volumes[id]
  const entry=progress?.enemies?.[id]
  const rank=entry?.seen===true?mastery.grades.indexOf(entry.mastery):-1
  if (rank<0) return {name:unknown.name,rank:'',pages:[unknown],best:null,next:unknown.note}
  const {best}=entry
  const nextGrade=mastery.grades[rank+1]
  const gate=nextGrade && Math.round(100*mastery.thresholds[rank+1])
  return {
    name:leaves[0].title, rank:entry.mastery,
    pages:leaves.slice(0,rank+1),
    clears:Number.isSafeInteger(entry.clears)&&entry.clears>=0?comma(entry.clears):'0',
    best:best && Number.isInteger(best.score) && best.score>=0 && best.score<=1e6 &&
      Number.isFinite(best.accuracy) && best.accuracy>=0 && best.accuracy<=1 &&
      Object.hasOwn(instruments,best.weapon) ? {
        score:comma(best.score),accuracy:(best.accuracy*100).toFixed(2)+'%',
        weapon:instruments[best.weapon]+(best.keys===5?' · 5K':''),fullCombo:best.fullCombo===true
      }:null,
    next:nextGrade?`${nextGrade} mastery  ·  ${gate}% accuracy${gate>=80?' and a personal clear':''}`:''
  }
}

const glyph=path=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`
const crest=`<svg viewBox="0 0 86 38" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true">
 <path d="M7 3q0 16 16 16l12 2m-20-5L3 12m14 5L13 5m11 14q-6-7-3-15m6 14l2-8m0 3l5-6M79 3Q79 19 63 19L51 21m20-5l12-4m-14 5 4-12M62 19q6-7 3-15m-6 14-2-8m0 3-5-6"/>
 <path d="M43 1l3 5-3 5-3-5zM33 25q3-2 3-8a7 7 0 0 1 14 0q0 6 3 8Zm-2 3h24m-15 1q3 8 6 0M26 24l17 13 17-13"/><path d="M40 20v-4l2-3"/></svg>`
function fibers() {
  // A paper grain tile is shared across both leaves, independent of the ink.
  const tile=document.createElement('canvas')
  tile.width=tile.height=180
  const c=tile.getContext('2d')
  let seed=63
  const random=()=>((seed=Math.imul(16807,seed)>>>0)/4294967296)
  for (let i=0;i<11500;i++) {
    c.fillStyle=i%2?'#95643810':'#fffcd644'
    c.fillRect(Math.floor(random()*180),Math.floor(random()*180),i%19?1:2+random()*4,1)
  }
  return tile.toDataURL()
}

const wingCrest=`<svg viewBox="0 0 86 38" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true">
 <path d="M43 5l3 6-3 6-3-6zM43 30L34 19Q19 17 4 4Q7 19 26 23L39 29L43 35L47 29L60 23Q79 19 82 4Q67 17 52 19ZM15 16l6 2M71 16l-6 2"/>
 <path d="M34 29l-5 4-4-3m27-1 5 4 4-3M32 13l2-3 2 3-2 3zm18 0 2-3 2 3-2 3z"/></svg>`

const wheelCrest=`<svg viewBox="0 0 86 38" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
 <circle cx="43" cy="19" r="10"/><path d="M43 1v5m0 26v5m-18-18h5m26 0h5M30 6l4 4m18 18 4 4M30 32l4-4m18-18 4-4M43 12l3 5 4 2-4 2-3 5-3-5-4-2 4-2z"/>
 <path d="M2 16q8-8 19 0m44 0q11-8 19 0M9 22q6-5 12 0l10 6m24 0 10-6q6-5 12 0M20 7l2 3 2-3-2-3zm42 0 2 3 2-3-2-3z"/></svg>`

export function createCodex(ctx,root,progress) {
  const mastery=ctx.modules['haven/mastery.js']
  const style=document.createElement('style'),book=document.createElement('dialog')
  style.textContent=ctx.sources['haven/codex.css']
  book.className='rh-codex'
  book.setAttribute('aria-label','Keeper’s codex')
  book.innerHTML=`
    <div class="rc-label"><span>Keeper’s codex</span>
      <span class="rc-owner"></span>
      <div class="rc-creatures" role="group" aria-label="Creature records" aria-keyshortcuts="Q E"></div>
      <button type="button" class="rc-close" aria-label="Close codex">Close ${glyph('M5 5l14 14M5 19 19 5')}</button>
    </div>
    <div class="rc-cover" aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Home End">
      <div class="rc-bound">
        <div class="rc-left">
          <div class="rc-running"><i></i><span></span><i></i></div>
          <figure>
            <canvas width="216" height="180" role="img"></canvas>
            <figcaption></figcaption>
          </figure>
        </div>
        <article class="rc-right">
          <div class="rc-running"><i></i><span></span><i></i></div>
          <div class="rc-copy" aria-live="polite" aria-atomic="true"></div>
          <div class="rc-flourish" aria-hidden="true">${crest}</div>
        </article>
      </div>
    </div>
    <nav aria-label="Codex pages">
      <button type="button" class="rc-back" aria-label="Previous page">${glyph('M20 12H4m7-7-7 7 7 7')} Previous</button>
      <div class="rc-count">
        <span class="rc-turn" aria-live="polite"></span>
        <button class="rc-scroll" aria-label="Read further down the page" hidden>Read ${glyph('M5 8l7 7 7-7')}</button>
      </div>
      <button type="button" class="rc-forward" aria-label="Next page">Next ${glyph('M4 12h16m-7-7 7 7-7 7')}</button>
    </nav>`
  root.append(style,book)
  const $=s=>book.querySelector(s)
  const copy=$('.rc-copy'),canvas=$('canvas'),bound=$('.rc-bound')
  const prev=$('.rc-back'),next=$('.rc-forward'),exit=$('.rc-close')
  const scroll=$('.rc-scroll')
  let artist
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let data,index,disposed=false,animation
  const ids=Object.keys(volumes).filter(id=>id!=='dredger'||ctx.modules['haven/spriteDredger.js'])
  const tabs=ids.map(id=>{
    const button=add('button','','',$('.rc-creatures'))
    button.type='button'
    button.dataset.id=id
    button.onclick=()=>select(id)
    return button
  })
  const positions=new Map()
  let current,active
  function select(id) {
    if(active===id)return
    if(active)positions.set(active,index)
    active=id
    data=readCodex(current,mastery,id)
    index=Math.min(positions.get(id)??0,data.pages.length-1)
    for(const button of tabs)button.setAttribute('aria-pressed',String(button.dataset.id===id))
    $('.rc-left .rc-running span').textContent='Floor 01  ·  '+volumes[id].region
    $('.rc-flourish').innerHTML=id==='dredger'?wheelCrest:id==='windray'?wingCrest:crest
    paint()
  }
  function change(delta) {
    const i=(ids.indexOf(active)+delta+ids.length)%ids.length
    select(ids[i])
    tabs[i].focus({preventScroll:true})
  }
  function scrollHint(){
    if (!book.open) return
    const end=bound.scrollHeight<=bound.clientHeight+bound.scrollTop+1
    if (end && document.activeElement===scroll) {
      const target=next.disabled?(prev.disabled?exit:prev):next
      target.focus({preventScroll:true})
    }
    scroll.hidden=end
    $('.rc-turn').hidden=!end
  }
  const resize=new ResizeObserver(scrollHint)
  resize.observe(bound)
  resize.observe(copy)
  bound.onscroll=scrollHint
  scroll.onclick=()=>bound.scrollBy(0,bound.clientHeight*.7)
  function add(tag,text,cls='',parent=copy) {
    const el=document.createElement(tag)
    el.textContent=text
    el.className=cls
    parent.append(el)
    return el
  }
  function summary() {
    const {best,rank,clears}=data
    const block=add('div','','rc-personal')
    const seal=add('div',rank,'rc-seal',block)
    seal.setAttribute('aria-label','Mastery '+rank)
    seal.setAttribute('role','img')
    const right=add('div','','rc-numbers',block)
    add('div','Mastery   ·   '+clears+(clears==='1'?' clear':' clears'),'rc-sub',right)
    if (best) {
      add('div',best.score+'   ·   '+best.accuracy,'rc-best',right)
      add('div','Best with '+best.weapon+(best.fullCombo?'  ·  Full combo':''),'',right)
    }
    if (data.next) {
      const line=add('div','','rc-next')
      add('span','Next leaf','rc-sub',line)
      add('span',data.next,'',line)
    } else add('div','All '+data.name.replace(/^The /,'')+' leaves collected','rc-next',copy)
  }
  function paint() {
    const leaf=data.pages[index],count=data.pages.length
    const canMove=!ctx.state.settings?.haven?.reduceMotion && !reduced.matches
    $('.rc-right .rc-running span').textContent=index?data.name:'Field notes'
    $('figcaption').textContent='Plate '+String(index+1).padStart(2,'0')+'   ·   '+leaf.plate
    copy.replaceChildren()
    add('h2',leaf.title)
    if (!index && data.rank) add('div',leaf.note,'rc-track')
    for (const line of leaf.paragraphs) add('p',line)
    if (!index && data.rank) summary()
    else add('div',leaf.note,'rc-note')
    canvas.setAttribute('aria-label',leaf.image)
    artist??=ctx.modules['haven/codexPlates.js'].createPlates(ctx,canvas)
    artist.view(leaf.art,canMove)
    prev.disabled=index===0
    next.disabled=index===count-1
    prev.hidden=next.hidden=count===1
    $('.rc-turn').textContent=count>1?`Leaf ${index+1} of ${count}`:
      data.rank?'First leaf':'Unidentified'
    bound.scrollTop=0
    scrollHint()
    animation?.cancel()
    if (canMove) animation=bound.animate([{opacity:.76,transform:'translateY(.16em)'},{opacity:1,transform:'none'}],{duration:150,easing:'ease-out'})
  }
  function turn(delta) {
    if (!book.open || index+delta<0 || index+delta>=data.pages.length) return
    index+=delta
    const focused=document.activeElement
    paint()
    if (focused===prev && prev.disabled) next.focus({preventScroll:true})
    if (focused===next && next.disabled) prev.focus({preventScroll:true})
  }
  function open(id) {
    if (book.open||disposed) return
    current=progress()
    active=null
    positions.clear()
    for(const button of tabs){
      const key=button.dataset.id
      const info=readCodex(current,mastery,key)
      const label=info.rank?info.name.replace(/^The /,''):volumes[key].region
      button.textContent=label
      button.title=label+' · Q / E or controller X to change creature'
    }
    const owner=$('.rc-owner')
    owner.textContent=(current?.name||'Keeper')+'   ·   '+(current?.authenticated?'Character':'Guest')
    owner.title=owner.textContent
    if (!book.style.getPropertyValue('--grain')) book.style.setProperty('--grain','url('+fibers()+')')
    book.showModal()
    select(ids.includes(id)?id:'bellhart')
    exit.focus({preventScroll:true})
  }
  function stop() {
    animation?.cancel()
    artist?.stop()
  }
  exit.onclick=()=>book.close()
  book.onclose=()=>{if (!book.open) stop()}
  prev.onclick=()=>turn(-1)
  next.onclick=()=>turn(1)
  book.onkeydown=e=>{
    if (e.altKey||e.ctrlKey||e.metaKey||e.isComposing) return
    if(e.code==='KeyQ'||e.code==='KeyE'){
      e.preventDefault()
      if(!e.repeat)change(e.code==='KeyQ'?-1:1)
    } else if (e.key==='ArrowLeft'||e.key==='ArrowRight') {
      e.preventDefault()
      turn(e.key==='ArrowLeft'?-1:1)
    } else if (e.key==='Home'||e.key==='End') {
      e.preventDefault()
      const delta=(e.key==='Home'?0:data.pages.length-1)-index
      if (delta) turn(delta)
    } else if (/^(ArrowDown|ArrowUp|PageDown|PageUp)$/.test(e.key)) {
      e.preventDefault()
      bound.scrollBy(0,(e.key.endsWith('Up')?-1:1)*(e.key.startsWith('Page')?bound.clientHeight*.85:60))
    }
  }
  function pad(b,old,dir) {
    if (!book.open) return
    const pressed=n=>b[n]&&!old[n]
    if (pressed(1)) return book.close()
    if (pressed(2)) return change(1)
    if (pressed(12)||pressed(13)) {
      bound.scrollBy(0,pressed(12)?-120:120)
      return
    }
    if (pressed(4)) turn(-1)
    else if (pressed(5)||pressed(0)) turn(1)
    else if (dir) turn(Math.sign(dir))
  }
  function dispose() {
    if (disposed) return
    disposed=true
    resize.disconnect()
    if (book.open) book.close()
    stop()
    artist?.dispose()
    style.remove()
    book.remove()
  }
  return {open,get isOpen(){return book.open},pad,dispose}
}
