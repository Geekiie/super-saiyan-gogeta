// Personal story at Dunlin. Story progress belongs to a keeper, even when two
// keepers share a town. It has no authority over currency, rank or combat loot.
// The caller owns storage and the action that opens a song or a rehearsal.
const cast = {
  tavi:['Tavi','Net maker'],
  dessa:['Dessa','Stonecutter'],
  cook:['Hob','Tavern cook'],
  pilot:['Inga','Skiff pilot'],
  trader:['Bram','Pear merchant'],
  fishmonger:['Sella','Fishmonger'],
  passenger:['Linn','A passenger'],
  potter:['Perrin','Kiln hand'],
  orro:['Orro','Road surveyor'],
  villager:['Mile','Mill hand'],
  dog:['Kettle','A wet spaniel']
}
const places = {
  tavern:['The Knotted Oar','Hunter Tavern'], lock:['Shuttered lock','Lower grate'],
  latch:['Latch road','Fare board'], market:['Pear market','Tide marks'],
  mill:['Saffron Mill','The flour chute'], ferry:['Ferry landing','Mooring post'],
  tower:['Sounding tower','The height book'], wick:['Wick End','A spoon tree'],
  orchard:['Halfpenny orchard','A pear tree'], causeway:['Reedwake Causeway','The old crossing'],
  board:['Hunter board','The Knotted Oar'],carving:['Name slab','The Knotted Oar']
}

// Routes are short, authored and measured relative to the same landmarks as
// the scenery. A cycle includes two stopped actions and two smooth walks.
// [home, x0, z0, x1, z1, start-facing, end-facing, action0, action1, period, phase]
const routes = {
  tavi:['tavi',-.2,.2,-.2,1.9,-1.7,1.65,'offer','work',61,0],
  dessa:['dessa',0,-.13,-1.25,-.13,.2,-1.1,'chisel','listen',48,6],
  pilot:['ferry',-1.65,.26,-1.65,2,-.28,2.5,'wave','work',51,4],
  trader:['market',.25,-1.57,2.08,-.66,-.87,.8,'work','offer',45,4],
  fishmonger:['market',-3.4,-.18,-3.37,1.72,1.3,.8,'offer','work',48,9],
  passenger:['tavi',.76,-2.2,.76,-7.4,1.45,1.3,'fold','listen',34,2],
  potter:['wick',1.6,-.26,3.95,-.26,-1.5,1.1,'listen','work',52,13],
  orro:['tower',1.61,.79,5.61,.79,-.6,1.62,'work','wave',56,18],
  dog:['lock',.22,1.8,.03,5.84,2.8,1.7,'sniff','listen',20,3]
}

function createSchedule() {
  let site, marks, lastTime
  const journeys=new Map()
  const actors=Object.keys(routes).map(id=>({
    id,name:cast[id][0],role:cast[id][1],x:0,y:0,z:0,yaw:0,speed:0,action:'idle'
  }))
  const paused=new Map()
  return function schedule(stage,time,player,talking,state) {
    if (stage!==site) {
      site=stage
      marks=new Map(stage.landmarks.map(p=>[p.id,p]))
      lastTime=null
      journeys.clear()
      paused.clear()
    }
    const t=Number.isFinite(time)?time:0
    if (lastTime!=null && t<lastTime) paused.clear()
    const elapsed=lastTime==null ? 0 : Math.max(0,t-lastTime)
    lastTime=t
    for (const a of actors) {
      const [home,x0,z0,x1,z1,yaw0,yaw1,act0,act1,period,phase]=routes[a.id]
      const base=marks.get(home) ?? stage.spawn
      const focus=a.id===talking
      const seated=a.id==='tavi' && state.shared && !state.news
      let offset=paused.get(a.id)??0
      if (focus || seated) {
        offset+=elapsed
        paused.set(a.id,offset)
      }
      const local=((t-offset+phase)%period+period)%period
      const second=local>=period/2
      const length=Math.hypot(x1-x0,z1-z0)
      const duration=length*(a.id==='dog'?.79:1.26)
      const step=Math.max(0,1-(period/2-local%(period/2))/duration)
      const progress=step*step*(3-2*step)
      const f=second?1-progress:progress
      a.x=base.x+x0+(x1-x0)*f
      a.z=base.z+z0+(z1-z0)*f
      a.y=stage.ground(a.x,a.z)
      a.speed=length*6*step*(1-step)/duration
      a.yaw=step>0 ? Math.atan2(x1-x0,z1-z0)+(second?Math.PI:0) : second?yaw1:yaw0
      a.action=step>0?'walk':second?act1:act0
      // A public appeal brings Linn out immediately. In private she has to
      // keep working until the crew gets a signed wage. Let her cross on foot.
      const boy=a.id==='tavi'&&state.signal==='line'
      const volunteer=a.id==='passenger'&&(state.news==='public'||state.signed)
      if ((volunteer||boy) && marks.has('ferry')) {
        if (!journeys.has(a.id)) {
          const ferry=marks.get('ferry')
          const road=boy?
            [[a.x,6.5],[ferry.x-.18,6.5],[ferry.x-.18,ferry.z+1.7],[ferry.x+1.1,ferry.z+1.7]]:
            [[-5.24,5],[ferry.x,5],[ferry.x,ferry.z-.75],[ferry.x+1.5,ferry.z-.75]]
          journeys.set(a.id,{x:a.x,z:a.z,leg:elapsed>0?0:road.length,road})
        }
        const v=journeys.get(a.id), {road}=v
        // Linn has right of way at the turn off the bridge, even if the
        // player stops her to talk. The two keep separate watches after.
        const linn=journeys.get('passenger')
        const waiting=boy && (!linn || linn.leg<linn.road.length)
        let distance=focus||waiting?0:elapsed*1.25
        while (v.leg<road.length && distance>0) {
          const [x,z]=road[v.leg], dx=x-v.x,dz=z-v.z
          const left=Math.hypot(dx,dz), f=left?Math.min(1,distance/left):1
          v.x+=dx*f
          v.z+=dz*f
          if (f===1) v.leg++
          distance-=left
        }
        const next=road[v.leg]
        a.x=next?v.x:road.at(-1)[0]
        a.z=next?v.z:road.at(-1)[1]
        a.y=stage.ground(a.x,a.z)
        a.speed=next&&!waiting?1.25:0
        a.action=waiting?'work':next?'walk':boy?second?'listen':'work':second?'offer':'wave'
        a.yaw=next?Math.atan2(next[0]-a.x,next[1]-a.z):boy?-.42:-1.15
      }
      if (focus || seated) {
        a.speed=0
        a.action=seated?'sit':a.id==='dog'?'listen':'talk'
        if (focus && Number.isFinite(player?.x+player?.z))
          a.yaw=Math.atan2(player.x-a.x,player.z-a.z)
      } else if (a.speed===0) {
        if (chain(state) && !state.letters && a.id==='dog') a.action='wave'
        if (state.news==='public' && !state.crew && a.id==='fishmonger') a.action='wave'
        if (state.news==='private' && !state.crew && a.id==='trader') a.action='offer'
        if (state.spoons && !state.solved && a.id==='potter') a.action='listen'
        if (state.paid && a.id==='pilot') a.action='bow'
      }
    }
    return actors
  }
}

// Persistent fields are intentionally small. Derived objectives, inventory,
// dialogue cursors, other players, positions and result packets are transient.
const flags=['manifest','fareboard','lock','drowned','link','braced','assisted','tandem',
  'freed','crossing','letters','shared','crew','signed','paid','spoons','wet','solved','dog',
  'tower','mill','rumor','learned','enlisted','answered','knotted','thread']
function restore(saved) {
  const state={version:1,fare:null,news:null,lessons:0,signal:null,beat:0}
  for (const flag of flags) state[flag]=false
  if (!saved || saved.version!==1) return state
  for (const flag of flags) state[flag]=saved[flag]===true
  if (['passage','work'].includes(saved.fare)) state.fare=saved.fare
  if (Number.isInteger(saved.lessons) && saved.lessons>=0 && saved.lessons<=15)
    state.lessons=saved.lessons
  state.braced&&=state.link
  state.assisted&&=state.braced
  state.crossing&&=state.freed
  state.letters&&=state.assisted||state.freed||state.tandem
  state.shared&&=state.letters
  if (state.shared && ['public','private'].includes(saved.news)) state.news=saved.news
  state.crew&&=!!state.news
  state.signed&&=state.crew
  state.paid&&=state.signed
  state.knotted&&=state.paid
  if(state.knotted && ['line','slab'].includes(saved.signal))state.signal=saved.signal
  state.thread&&=!!state.signal
  if(state.signal && Number.isInteger(saved.beat) && saved.beat>=0 && saved.beat<4)state.beat=saved.beat
  state.solved&&=state.spoons&&state.wet
  state.answered&&=state.solved
  return state
}

const lessons=[
  [0,'The first toll','The middle pans go first. Tap as each sword reaches the brass line. Listen for the little bell just before my answer.'],
  [2,'Antlers lowered','Catch that pan! Shields use the same keys as swords. Miss a shield and you lose health. Two catches in a row win back the lead.'],
  [4,'Brass on the wind','The kettle has a trick to it. Hold from the first flash until the tail reaches the line. Lift your finger right on the last knock.'],
  [6,'Whitewater','Carry this tray with both hands. Side by side means strike together. It gets heavier on the way back.']
]
const letter='“Dessa, could you measure him again? I think I’ve done the sleeves too short.”'
const witness=s=>s.news==='public'?'Sella at the smoked eel stall':'Bram at the pear market'
const chain=s=>s.freed||s.assisted||s.tandem
const nameKnown=s=>s.manifest||s.fareboard
const call=['tap','rest','tap','tap']
const callCaption='Tap, rest, tap, tap.'
function watch(s) {
  if (!s.call) return 'Go down the ferry lift, through the sun wheel. Listen at the Chain Drum.'
  if (!s.paid) return 'The mill sent the Halfpenny’s call. First I need a paid watch at the ferry.'
  if (!s.knotted) return 'Give the boarding call to Tavi at the fish steps.'
  if (!s.signal) return 'Show Tavi’s knots to Dessa at the stonecutters’ table.'
  if (!s.thread) return 'At the southeast ferry landing, play the call. '+callCaption
  return s.signal==='line'?'Tavi keeps the handline at the ferry. The families have the next watch.':
    'Dessa keeps the roll beside the Knotted Oar. The families have the next watch.'
}
function objective(s) {
  if (s.paid && s.released && !s.thread) return watch(s)
  if (s.thread && !((s.spoons||s.wet)&&!s.solved)) return watch(s)
  if (s.paid) return (s.spoons||s.wet)&&!s.solved ? spoonHint(s) : 'The crew has wages. The families will decide when to sail.'
  if (s.signed) return 'Take Inga’s pay sheet to Dessa by the Knotted Oar.'
  if (s.crew) return 'Bring the pledge to Inga at the ferry landing in the southeast.'
  if (s.news) return 'Speak to '+witness(s)+'.'
  if (s.shared) return 'Decide with Dessa who should hear the news.'
  if (s.letters) return 'Take the letters to Tavi at the fish steps.'
  if (chain(s)) return 'Follow the west bank north. Check the grate at the shuttered lock.'
  if (s.braced) return 'Finish the crossing with Dessa, or face the Bellhart again.'
  if (s.link) return 'Show the broken link to Dessa by the Knotted Oar.'
  if (s.drowned) return 'Ask Tavi about the hoofprint, or return to the causeway.'
  if (nameKnown(s)||s.lock) return 'Take the southern bridge east to Reedwake Causeway.'
  if (s.fare) return 'Ask Dessa by the Knotted Oar about the number on the brass.'
  if (s.enlisted) return 'Follow the paper boats north to the grate at the shuttered lock.'
  return 'Speak to Tavi at the fish steps, or follow the paper boats.'
}
function spoonHint(s) {
  return s.solved?'The spoon whistles at the foot of the Wick End alder. A stair leads down.':
    s.wet?'Tell Perrin in Wick End what the wet handle means.':
    'Compare the spoons at the orchard across the canal.'
}

function journal(s,hunter) {
  const rows=[]
  function add(id,title,text,complete) {rows.push({id,title,text,complete:!!complete})}
  add('fare','A fare for the dead',s.fare?'Tavi gave me half a brass ticket. The number is twenty-four.':
    'Paper boats leave the fish steps and float inland.',s.fare)
  if (s.fare||s.enlisted||s.lock||nameKnown(s)||s.drowned||s.link||chain(s))
    add('ticket','The twenty-fourth ticket',chain(s)?(s.freed?'The Bellhart sprang free as the link gave way.':
      s.tandem?'We struck the chain together and the Bellhart sprang free.':
      'Dessa took the strain while I struck the last note.'):objective(s),chain(s))
  if (chain(s)) add('flour','An answer in flour',s.news?
    (s.news==='public'?'I rang the public bell. The fund froze and the crews came.':
      'The families heard first. Their stipends are safe for now.'):objective(s),s.news)
  if (s.news) add('ledger','The widow’s ledger',s.paid?
    'The first watch has a wage. No boat leaves until the families agree.':objective(s),s.paid)
  if (s.released) add('boarding','The spare beat',s.thread?
    (s.signal==='line'?'The families can feel a reply along the handline. Tavi took the watch at the ferry.':
      'Dessa cut twenty-three strokes in slate. A chime sounds at the ferry for every household that answers.')+
    ' A yellow thread came through. Only the thread.':watch(s),s.thread)
  if (s.learned||s.lessons) add('hooks','Supper on four hooks',s.lessons===15?
    'Four pans, four hooks. Hob has put my place at the Low Table.':
    'Practice with Hob inside the Knotted Oar. '+lessons.filter((_,i)=>s.lessons&(1<<i)).length+' of 4 phrases mastered.',s.lessons===15)
  if (hunter) add('trial','All Hands · Hunter rank F',
    'Hob stamped my brass. I can practice with five keys at the Hunter board, then choose 5K at the Bellhart. The middle lane rings the ship’s bell.',true)
  else if (s.lessons===15) add('trial','All Hands · Hunter rank F−',
    'Read the Hunter board across the galley. Finish Hob’s four-pan trial with at least 80% accuracy and HP left to earn rank F.',false)
  if (s.spoons||s.wet) add('spoons','The spoons at Wick End',spoonHint(s),s.solved)
  if (s.solved) add('echo','A reply in brass',s.answered?
    'The drowned wheel turned once. A voice said, “Your end is louder.” Someone on the other bank is still listening.':
    'At Wick End, follow the whistling spoon down the old intake. Listen at the sounding bench and play the bells back.',s.answered)
  if (s.dog||s.tower||s.mill||s.rumor) add('customs','Things worth remembering',[
    s.dog&&'Kettle can hear the mill through the lock.',
    s.tower&&'Arrivals write their names under bridges.',
    s.mill&&'A wheel can lift a boat by answering a bell.',
    s.rumor&&'A wet spoon can find a buried inlet.'
  ].filter(Boolean).join(' '),true)
  return rows
}
function inventory(s,hunter) {
  const items=[]
  function item(id,name,text) { items.push({id,name,text}) }
  if (s.fare) item('token','Passenger brass','Half a dovetailed ticket numbered 24. Tavi keeps its mate.')
  if (s.fareboard) item('rubbing','Fare board rubbing','The last entry reads “Tavi, line boy, age ten.”')
  if (s.link) item('link','Split link','The ferry chain bears the same dovetail as the passenger brass.')
  if (s.letters) item('letters','Barley letters',letter)
  if (s.crew&&!s.paid) item('pledge',s.signed?'Signed watch bill':'Crew pledge',s.news==='public'?
    'A market tithe to replace the frozen fund.':'An advance on the autumn pear barges.')
  if (s.paid) item('stamp','First watch seal','A fare earned from working the first paid watch.')
  if (s.knotted) item('knots','Tavi’s measure','One knot, a gap, then two close together. '+callCaption+' The long mark records his height at nineteen.')
  else if (s.call) item('knocks','The boarding call','The miller left a beat empty. '+callCaption+' I can feel it in the heel of my hand.')
  if (s.thread) item('thread',s.signal==='line'?'A blue watch ticket':'A rubbing in gold chalk',s.signal==='line'?
    'Tavi tied the stub to the line. Warm between my fingers, the other half still ticks once in a while.':
    'Twenty-three strokes from the sounding slate. A tiny bow beside one of them marks the seat Dessa’s wife used to take.')
  if (s.solved) item('spoon','Perrin’s spoon','Mine has a hole for a string. It whistles in a draught.')
  if (s.lessons===15) item('cup','Low Table cup','A loop of boat string holds it fast in a rising tide.')
  if (hunter) item('brass','Hunter’s brass · F',
    'Four pans around a little bell. Hob scratched my best mark on the back. '+(100*hunter.accuracy).toFixed(2)+'%'+(hunter.fullCombo?' · Full combo':''))
  if (s.crossing) item('print','The crossing','A print of the Halfpenny under the arch, one light for each soul aboard.')
  return items
}

// Every option is generated from the current keeper's facts. Only its public
// identifier and label reach the UI. A stale click cannot apply a past choice.
function conversation(id,s,hunter) {
  const opt=(id,label,next,changes,action)=>({id,label,next,changes,action})
  const leave=opt('leave','Take leave')
  const duel=opt('duel','Meet the Bellhart',null,null,['duel'])
  const practice=(i,label,changes)=>opt('practice-'+i,label,null,changes,['practice',{phrase:i}])
  const tune=opt('tune','Check the timing',null,null,['tuning'])
  const page=(text,...choices)=>({text,choices:choices.filter(Boolean)})
  const fare=opt('fare','What does a crossing cost?','fare')
  const go=opt('go','Keep walking')
  const wait=opt('wait','Let me think.')
  const measure=opt('knot','Tap the mill’s call on his palm.','knots',{knotted:true},['boarding','listen'])
  const crew=opt('call',s.thread?'Play the boarding call again.':'Give the boarding call.','count')
  const hand=s.signal==='line'
  if (id==='tavi') return {
    hello:()=>{
      if (s.thread) return page(hand?
        'I caught it. Right in the middle of my hand. Nine years I’ve been opening it in my sleep. Look at my palm. There’s a little yellow line.':
        'I was mending a net here when the chimes rang. You could hear that space she leaves for me all the way across the canal. I put my hand up.',
        opt('sleeve','How did you know that thread?','sleeve'),!s.fare&&fare,leave)
      if (s.signal) return page(hand?
        'I said I’d take the landing. If my hands shake, stand behind me, will you? Give her call at the post with all the blue and ivory tickets.':
        'The whole quay will hear if I answer early. I’ll wait here by the nets. Give her call under the chimes at the ferry.',
        !s.fare&&fare,leave)
      if (s.knotted) return page('Take my measure to Dessa. See the gap between the knots? Mum used to give me that beat to jump ashore.',!s.fare&&fare,leave)
      if (s.paid&&s.call) return page(s.millSight?
        'She called my name? Hang on. My hands are shaking. Could you show me what she played?':
        'A woman counting? Was there a gap after the first knock? Here, give it to me just as you felt it.',
        measure,!s.fare&&fare,leave)
      if (s.paid) return page('I’ve got my first watch. First job is to catch the line. If my hands shake, stand behind me, will you?',!s.fare&&fare,
        opt('print',s.crossing?'I saw the boat.':'How’s your mother?','coat'),leave)
      if (s.shared) return page(s.news?'I’ve written back. The ink ran a bit. Can she still read my name?':
        'Dessa knows about the money. Ask her who we can tell. I need a minute to remember my mother’s voice.',
        opt('coat','What will you tell her?','coat'),!s.fare&&fare,leave)
      if (s.letters) return page('That bundle. She tied my lunch up the same way. If you pull the short end it all comes apart.',
        opt('hand','Let him pull the short end.','read',{shared:true}),wait)
      if (chain(s)) return page('Something’s come up through the grate! Follow the west bank north, past both bridges. I’ll keep the steps clear.',!s.fare&&fare,leave)
      if (s.drowned && !s.link) return page('I pulled you out by your scarf. See the wet hoofprint? Plant your feet there next time. Listen for the bell before you move.',
        practice(0,'Try the first toll.'),duel,!s.fare?fare:leave)
      if (s.link) return page('The link on your belt has a notch. Same shape as a passenger’s brass. Show it to Dessa by the Knotted Oar.',!s.fare&&fare,duel,leave)
      if (!s.fare) return page('One way, or shall I cut you a return? The paper’s free. Fold it into a boat and it’ll find your people.',
        opt('passage','A place for someone I miss.','brass',{fare:'passage'}),
        opt('work','Have you got work?','work',{fare:'work'}),
        opt('paper','Why are the boats going inland?','boats'))
      return page(nameKnown(s)?'I was ten. Mum tossed me the rope. One foot on the quay and the boat was gone. I still wake up with my hand out.':
        'Dessa cut the names into the tavern wall. Ask her who bought number twenty-four. I can’t bear to ask her myself.',
        opt('boats','Why are the boats going inland?','boats'),duel,leave)
    },
    fare:()=>page('For you? Fold one for the ones we’re waiting for. I’ll split the brass along the seam.',
      opt('passage','Fold a ticket.','brass',{fare:'passage'}),leave),
    work:()=>page('Find the snag that’s holding the ferry chain. Start with the stonecutter by the Knotted Oar. Here, take the passenger half.',
      opt('brass','Turn the brass over.','brass')),
    brass:()=>page('Twenty-four. Hold on to that. My mother checks them on the way back.',
      opt('mother','Your mother pilots the ferry?','mother'),go),
    mother:()=>page('Nera. You can tell it’s her even in fog. When she calls us aboard, the white hart comes all the way down for its salt.',go),
    boats:()=>page('They head for the shuttered lock. My mother used to say that’s where the water goes to listen.',!s.fare&&fare,go),
    read:()=>page('“Could you measure him again?” I’m taller than Dessa now. Look at the date on this one. She wrote to me this morning.',
      opt('sit','Sit beside him.','coat'),go),
    knots:()=>page('One knot. Leave a thumb’s width. Two together. Mum gave me that spare beat to jump ashore. Take this string to Dessa. Mind the mark for my height.',go),
    sleeve:()=>page('I bit holes in my cuffs. Every time she darned them she’d use that yellow so she could count how often I’d done it. Seven on the left.',go),
    coat:()=>page(s.crossing?'You saw her lights too? All twenty-three? I always thought the last one was my own reflection.':
      'I’ve taken the string off this bundle. If I mark my height on it, she’ll know how long to make the sleeves.',go)
  }
  if (id==='dessa') return {
    hello:()=>{
      if (s.thread) return page(hand?
        'Linn sat up half the night feeling for her husband’s knock. One long scrape. He lost a thumb in the yards. She knows it’s him.':
        'Twenty-three strokes for twenty-three names. My wife answered on the first roll. I put a little bow beside hers. You can see it on your rubbing.',
        opt('consent','Did they agree to sail?','consent'),
        opt('manifest','Who was on the ferry?','names',{manifest:true}),leave)
      if (s.signal) return page(hand?
        'The tickets are up on the ferry posts. A family can hold its own string and feel who answers. Bring your hand to the wood.':
        'Strike the ferry post under the chimes. I’ll take the reply on my slab by the tavern. You’ll hear me all the way back here.',
        opt('consent','Does that mean we sail?','consent'),leave)
      if (s.knotted) return page('He’s tied it in his height string. We’ve one piece of sounding chalk. Stretch a handline over it or cut a slab for the roll? We can only set it once.',
        opt('line','A handline for the families.','line'),opt('slab','A public roll on slate.','slab'),wait)
      if (s.paid&&s.call) return page('I’d know the sound of her bow on our landing in any weather. Try that call on Tavi’s palm at the fish steps. He’ll tell you if she’s coming.',
        opt('manifest','Who was on the ferry?','names',{manifest:true}),leave)
      if (s.paid) return page('First watch has been paid. The rest is up to the families. My wife always took the bow. I’ve kept her place.',
        opt('manifest','Who was on the ferry?','names',{manifest:true}),leave)
      if (s.signed) return page('A tide and a half’s pay for each hand, even if the gate stays shut. Inga’s signed for the whole crew.',
        opt('seal','Witness the first watch.','paid',{paid:true}),wait)
      if (s.crew) return page('Take the pledge to Inga on the southeast landing. No one takes a watch on an empty promise.',leave)
      if (s.news) return page(s.news==='public'?
        'Volunteers all down the quay. The pensions stopped at the first bell. Sella sells smoked eel. Ask her about the market tithe.':
        'Every family knows. None of them can afford to put down a day’s work. Ask Bram in the pear market about paying a crew.',
        opt('consent','When do we sail?','consent'),leave)
      if (s.shared) return page('I cut my wife’s name in that hull. I started the fund. If I ring for survivors, every pension stops tonight. Could we pay the families to crew the watch?',
        opt('public','Ring the public bell?','public'),opt('private','Tell the families privately?','private'),wait)
      if (s.letters) return page('I know the hand. Nera always left the tops of her eights open. Let Tavi read them before we go any further.',leave)
      if (chain(s)) return page('I felt the link go through the soles of my boots. Try the grate north of the high bridge, on this bank. Take a dry cloth.',leave)
      if (s.link) return page('Hold that link up to the light. See the dovetail? I can brace the gate for the last few beats. Stay on your feet and give me 70% accuracy.',
        practice(9,'Finish with Dessa’s help.',{braced:true}),duel,
        opt('manifest','Whose mark is that?','names',{manifest:true}))
      return page('I’ve cut twenty-three names for that boat. Every year Tavi lays another fare on my table. Every year I give it back.',
        opt('manifest',s.fare?'My ticket says twenty-four.':'Was someone left out?','names',{manifest:true}),
        opt('tips','How do I help the hart?','tips'),leave)
    },
    names:()=>page('Twenty-two fares and Nera, the pilot. Tavi went ashore for the line. Number twenty-four belongs to him. The bell is still calling him aboard.',
      opt('tips','Where’s that bell?','tips'),go),
    line:()=>page('The families will hear by touch, one at a time. Tavi will leave the nets to hold the line at the ferry. No one in the market will know who answers.',
      opt('back','Consider both watches.','hello'),
      opt('set','Give Tavi the handline.','post',{signal:'line'}),wait),
    slab:()=>page('I’ll cut a stroke for each name. Every answer will ring the brass chimes across Dunlin. Even an empty house gets a witness. Tavi can stay by his nets.',
      opt('back','Consider both watches.','hello'),
      opt('set','Give Dessa the public roll.','post',{signal:'slab'}),wait),
    post:()=>page(hand?'Blue tickets for the near bank. Ivory for the far one. Give the call at the ferry post. Leave that spare beat for him.':
      'Hold your hand to the ferry post under the brass chimes. I’ll stand here by the other slab and take the roll. Leave him his spare beat.',go),
    tips:()=>page('Take the low bridge east. Hear the white hart out to the last chord. Wear it down and take your swing at the chain on its antler.',duel,go),
    public:()=>page('The bell brings volunteer hands by sundown. It also stops the stipends tonight. Sella may know a way to feed them. Shall I ring?',
      opt('ring','Ring it. I’ll find Sella.','rang',{news:'public'}),opt('return','What else can we do?','hello'),wait),
    private:()=>page('We can tell the families one by one. Their stipends keep coming. We’ll have no volunteers until Bram can promise a wage. Are you sure?',
      opt('quiet','Tell the families first.','quiet',{news:'private'}),opt('return','What else can we do?','hello'),wait),
    rang:()=>page('Hear the shutters opening? Tell Sella I’ll give up my share of the market tithe. We’ll need more than that.',go),
    quiet:()=>page('I’ll start with Linn. See Bram about wages. His pears won’t bruise themselves on the way upriver.',go),
    consent:()=>page('We ask every household first. My wife crossed once without saying goodbye. I won’t take anyone else that way.',go),
    paid:()=>page('Here’s your seal. This time I get to cut the names of the living. When the families agree to sail, put yours beside mine.',go)
  }

  if (id==='cook') {
    const drill=i=>practice(lessons[i][0],'Practice “'+lessons[i][1]+'”',{learned:true})
    const explain=i=>opt('hook-'+i,(s.lessons&(1<<i)?'✓ ':'')+['Strike','Guard','Hold and release','Chords'][i],'lesson'+i,{learned:true})
    const pages={
      hello:()=>page(s.lessons===15?'The Low Table’s set. That cup with the extra string is yours. For All Hands, put your mark on the Hunter board across the galley.':
        'Four pans. Four hooks. If you can get supper up the steps you can manage a stag. Learn a phrase here or take the rank trial at the Hunter board across the galley.',
        opt('hooks','Show me the four hooks.','hooks',{learned:true}),tune,leave),
      hooks:()=>page('Try a short phrase. Stay on your feet with 70% accuracy and the hook is yours. No penalty for trying again.',
        explain(0),explain(1),opt('more','Kettle and tray','more')),
      more:()=>page('Mind your knuckles. The kettle swings and the tray takes two hands.',
        explain(2),explain(3),opt('hooks','Back to the pans','hooks'))
    }
    for (let i=0;i<4;i++) pages['lesson'+i]=()=>page(lessons[i][2],drill(i),opt('hooks','Try another hook.','hooks'),leave)
    return pages
  }

  if (id==='pilot') return {
    hello:()=>{
      if (s.thread) return page('A single wet thread got through the gate. I’d keep my boots on this bank till a rope can follow it. The first watch has orders to listen.',
        duel,leave)
      if (s.signal) return page('Give the boarding call at the ferry post. A stroke for a knot. When you come to that bare patch of string, keep still.',
        duel,leave)
      if (s.signed) return page(s.paid?'Every hand got a wage, even the boy who stayed ashore. I offered him a place at my elbow. Said he’d think about it.':
        'My mark’s on the watch bill. Dessa must witness it at the Knotted Oar. Keep it above the spray.',duel,leave)
      if (s.crew) return page(s.news==='public'?'Sella’s pledged the market tithe? Then I can pay the net menders all winter.':
        'Pear freight paid in advance. Clever. I can put the families on the watch without taking food from their tables.',
        opt('sign','Will you sign for the crew?','sign',{signed:true}),wait)
      return page('I’ll row you as far as the old landing. The last stretch is yours. Long ago Nera left a pinch of salt there every night.',
        duel,opt('why','Why salt?','salt'),leave)
    },
    salt:()=>page('A young white hart used to lick it off Tavi’s palm. I’ve seen its antlers in the fog these last nine years. It still comes for supper.',go),
    sign:()=>page('I’ve signed for a watch. A crossing takes the consent of every family. Take that to Dessa, word for word.',go)
  }
  if (id==='fishmonger') return {
    hello:()=>{
      if (s.news==='public'&&!s.crew) return page('Dessa rang that bell. Now I’ve seven families asking for credit. I’d rather pay them to smoke the catch.',
        opt('tithe','Can the market tithe cover wages?','tithe'),wait)
      return page(s.news==='public'?'I promised a tenth of every eel. The boys here keep bringing me ones the length of my arm.':
        'See that stripe of tar by the steps? At noon my stall used to be level with the water. Now I need a ladder to wash a knife.',
        opt('rumor','Any other changes?','rumor',{rumor:true}),leave)
    },
    tithe:()=>page('One tenth of eel, loaf and pear. None of it leaves this quay until the last of the families has a wage. Get Inga to sign for it.',
      opt('pledge','Take the market pledge.','pledge',{crew:true}),wait),
    pledge:()=>page('Inga’s down at the southeast landing. Ask her to sign for every hand, even the ones who stay ashore.',go),
    rumor:()=>page('At Wick End the kiln hands hang spoons in the trees. Touch the handles on a dry day. One will come away wet.',go)
  }
  if (id==='trader') return {
    hello:()=>{
      if (s.news==='private'&&!s.crew) return page('Dessa let me read one of the letters. I’ve got three barges of pears to move before first frost. Think the families would take the work?',
        opt('advance','They’d need wages now.','advance'),wait)
      return page(s.news==='private'?'We’ve a crew for autumn. I’ve already bought the straw for the crates. Cross your fingers the pears keep.':
        'My pears go uphill in the empty charcoal carts. Coming down, the driver has to duck under spoons hung on strings.',
        opt('rumor','Why spoons?','rumor',{rumor:true}),leave)
    },
    advance:()=>page('An advance against the autumn freight. Half today, half after the first watch. Take my pledge to Inga at the southeast landing.',
      opt('pledge','Accept the advance.','pledge',{crew:true}),wait),
    pledge:()=>page('If I gave you a pear for the walk, you’d put it in the same pocket as my pledge. Best get going.',go),
    rumor:()=>page('Perrin says the old intake breathes straight up through the orchard. I never saw a tree take a breath.',go)
  }

  if (id==='potter') return {
    hello:()=>s.solved?page(s.answered?'A voice? I only heard one. But we used to send the apprentice down there with two lunches.':
      'Hold the spoon by its string at the foot of that alder. See it turn? The old stair’s under the moss. Mind the third step.',go):
      s.wet?page('The orchard pear, you say? Our alder has a damp spoon too. Look. Both wet handles point toward the same spot.',
        opt('solve','Trace the old intake.','solved',{spoons:true,solved:true}),wait):
        page('I’ve taken down every spoon but three. Even when the leaves are still I hear a knock. Can you try the ones across the canal?',
          opt('accept','Which tree?','tree',{spoons:true}),leave),
    tree:()=>page('The pear in Halfpenny orchard. Follow the high bridge east and head south past the mill. Compare the handles, even if you hear nothing.',go),
    solved:()=>page('Here’s the stone lip, under a hand of moss. And there’s a stair! Keep the little spoon. Hang it by the alder and follow the whistle down.',go)
  }
  if (id==='wick') return {
    hello:()=>page(s.solved?'The spoon whistles in a cold draught. Under the alder roots, the old intake rings with four different voices.':
      'Spoons hang from a low alder branch. Two pale handles, one dark. The dark one taps its neighbour. The leaves are still.',
      opt('alder','Take the kiln road',null,null,['alder']),
      s.solved?opt('resonator','Follow the whistle downstairs.',null,null,['resonator']):
        opt('spoons','Compare with the orchard.','tree',{spoons:true}),go),
    tree:()=>page(s.wet?'The dark spoon here points east. The one in the orchard points back. Perrin will want to see this.':
      'A pear tree is scratched on the back. Cross the northern bridge and turn south at the mill for Halfpenny orchard.',go)
  }
  if (id==='orchard') return {
    hello:()=>page('Three spoons hang from a pear branch. Two turn in the breeze. The dark one points west.',
      opt('feel','Touch the handles.','wet',{wet:true}),go),
    wet:()=>page(s.solved?'A bead of water runs down the handle. It smells of clay.':
      'The dark one is soaking wet. An alder leaf is carved on its back. Find Perrin, the kiln hand at Wick End, west of the northern bridge.',go)
  }
  if (id==='lock') return {
    hello:()=>s.letters?page('A few grains of barley flour cling to the grate. A bead of water lifts one grain against the current.',
      opt('again','Read the first letter again.','again'),go):
      chain(s)?page('The step below you is dry. A packet tied with string rises through the grate. There’s flour caught in the knot.',
        opt('open','Unfold the paper.','first'),wait):
        page(s.lock?'The chain tugs again. The bell answers from Reedwake Causeway, across the canal to the southeast.':
          'The paper boats are collecting here. Each time a bell rings, the water lifts a finger’s width behind the grate.',
          opt('watch','Look between the bars.','bars',{lock:true}),go),
    bars:()=>page('A length of chain has caught against the chalk. Each time it pulls tight, a bell answers from Reedwake Causeway.',go),
    first:()=>page('A child’s coat, measured nine years ago. '+letter,opt('more','Follow the string.','bundle',{letters:true})),
    bundle:()=>page('A whole armful. The boy grows an inch on each sheet. The last is dated today. Nera has written “For Tavi, at the fish steps.”',go),
    again:()=>page(letter,go)
  }
  if (id==='latch') return {
    hello:()=>page('The fare board has been polished smooth by thumbs. At the bottom, a shallow slot the shape of half a coin.',
      opt('trace',s.fare?'Fit the brass. Take a rubbing.':'Take a rubbing with chalk.','line',{fareboard:true}),
      opt('salt','Take the salt road to Latch.',null,null,['latch']),go),
    line:()=>page('The last stroke is barely there. “Twenty-four. Tavi, line boy, age ten. Paid in salt.” The next page bears a hoofprint.',
      opt('salt','Take the salt road to Latch.',null,null,['latch']),go)
  }
  if (id==='board') return {
    hello:()=>page(s.paid?'The first watch bill hangs from a nail. Tavi has signed the top line. A space beside it is just the width of your seal.':
      'A copper spoon holds a scrap of sheet music against the board. Below it, two notices share a rusty nail.',
      opt('trial',hunter?'Rank F · All Hands':'Rank trial · F− to F · All Hands','trial'),
      opt('notice','Read the keeper’s notice.','bell'),
      opt('kiln','Read the charcoal slip.','spoon',{rumor:true})),
    trial:()=>hunter?page('Hob hangs a brass bell between the pans. “That’s the one we rang for all hands. Take the middle lane for the bell. Your F is safe, even if you wake the whole quay.”',
      opt('five','Practice with five keys.',null,null,['trial',{keys:5}]),
      opt('four','Play the four-key trial again.',null,null,['trial',{keys:4}]),go):
      page('“I’ll knock four times. Then take the pans! Finish with 80% accuracy or better and HP left. I’ll stamp your F and add a bell for five keys. Try all night if you like.” — Hob',
      opt('four','Play All Hands · Four keys',null,null,['trial',{keys:4}]),go),
    bell:()=>page(hand?'“All mail to Tavi at the ferry. He’ll take a boat, a letter or a hand on the line.” A second hand has added a sketch of a knot.':
      chain(s)?'“Gate clear. Keep the lower steps dry. All mail to Tavi at the fish steps.” A fresh salt lick has been ordered for the hart.':
      '“Keeper wanted at Reedwake Causeway. Free the chain. Leave the hart. Ask for Dessa by the tavern door.”',duel,go),
    spoon:()=>page(s.solved?'Perrin has crossed out the offer and drawn a smiling spoon in its place.':
      '“Anyone finding a wet spoon on a dry day, see Perrin at Wick End. Bring it on the branch.”',go)
  }
  if (id==='tavern'||id==='carving') return {
    hello:()=>page(id==='carving'?'An unfinished slab bears the names of twenty-three people. The stone below the last name is worn smooth with handling.':
      'Twenty-three names cut into the hull. The last is Nera, pilot of the Halfpenny. A space below is exactly wide enough for one more.',
      opt('read','Read the chalk below.','chalk',{manifest:true}),go),
    chalk:()=>page('“Number twenty-four, ashore with the line.” Someone has pencilled a height against it each summer. Tavi’s last mark is well above your shoulder.',go)
  }
  if (id==='ferry') {
    const dry=opt('dry','Ride the lift to the Dry Bell.',null,null,['dry'])
    const pull=opt('pull','Pull the Bellhart rope.','bell')
    function strike(id,label){
      const beat=s.beat
      if(id!==call[beat])return opt(id,label,'slip',{beat:0},['boarding','slip',beat])
      if(beat===3)return opt(id,label,s.thread?'echo':'caught',{thread:true,beat:0},['boarding','answer',beat])
      return opt(id,label,'count',{beat:beat+1},['boarding',id,beat])
    }
    function count(slip){
      const hint=slip?'The wood goes slack. Try again. ':
        ['Find the first knot. ','A bare thumb’s width of string. ','A knot tucked under your finger. ','Two knots close together. '][s.beat]
      return page(hint+callCaption+' Beat '+(s.beat+1)+' of 4.',
        strike('tap','Tap the post.'),strike('rest','Rest for one beat.'),wait)
    }
    return {
      hello:()=>s.signal?page(s.thread?
        'A knot of yellow thread flies from the post. The gate is shut. The line between the two shores is still humming.':
        hand?'A handline runs between the posts. The blue and ivory tickets twist in pairs. Hold still and you can feel the mill turn.':
        'Brass chimes hang over a piece of dark slate. Three strokes with a space after the first. Across the canal Dessa has her mallet ready.',
        crew,dry,pull):
        page('A cage hangs from the mooring post. Cool air rises between its floorboards. Above it, a pull rope leads back to the causeway.',
          dry,pull,go),
      count:()=>count(false),
      slip:()=>count(true),
      caught:()=>page(hand?
        '“Tavi, how tall are you now?” A wet thread slips out of the post. At the other end of the line Tavi catches it. He draws it tight. “This tall, Mum.”':
        'The chimes ring. “Tavi, how tall are you now?” A wet thread catches on the post. Across the canal a boy stands on tiptoe. Dessa strikes the slate.',
        opt('touch','Touch the thread.','yellow'),go),
      yellow:()=>page(hand?
        'A loop of yellow darning thread lifts on the post. A blue ticket slides into your palm along the string. A tiny thumbprint has smudged the ink.':
        'The yellow is coming off on your fingers. Below it, gold chalk works its way up through the cuts on the slate. Press your sleeve against it.',go),
      echo:()=>page(s.encore&&s.gift==='ward'?
        'Under the sound of the mill comes a wheeze, then a perfect imitation of a gull. Three doors up from the water somebody shouts, “Pip!”':
        s.encore&&s.gift==='orchard'?'The gardener has fastened a paper label to the post. “Keeper.” Under it, in much smaller writing, “First leaf today.”':
        hand?'A blue ticket shivers. Someone on the other side has laid a thumb across the line.':
        'A chime rings out. Dessa touches a cut on the slab as a much lighter stroke comes back.',go),
      bell:()=>page(chain(s)?'A white head lifts from the reeds. The bronze tines answer one at a time.':
        'The rope tightens. Across the channel, the chain begins to move.',duel,practice(0,'Rehearse the opening.'),go)
    }
  }
  if (id==='causeway') return {
    hello:()=>page(chain(s)?'Salt has worn a hollow in the wood. The mooring chain lies slack. A white shape turns between the reeds.':
      'A bell rings over the reeds. The chain stirs, one link at a time. Something at the other end is pulling hard.',
      duel,practice(0,'Rehearse the opening.'),go)
  }
  if (id==='passenger') return {
    hello:()=>s.thread?page(hand?
      'Feel the scrape along my ticket? He lost a thumb when we worked in the yards. I taught him to do that so I’d know it was him at the door.':
      'Every house in my street had a lamp in the window when the roll began. By the end I could see clear down to the fish steps.',leave):
      s.news?page(s.news==='private'&&!s.signed?
      'If I take a watch I’ll lose half a day at the nets. Who’ll put supper on the table?':
      'I’m on the next watch. I’ll keep these tickets dry from now on. My husband will want to see the lot.',leave):
      page(
      'Fold the sides in first. My husband used to make these for the little ones. I send him one each year.',
      opt('fold','Float a boat.','fold',{enlisted:true}),leave),
    fold:()=>page('It turns against the current and slips under the bridge. Follow this bank north. The boats gather at the shuttered lock.',go)
  }
  if (id==='dog') return {
    hello:()=>page('Kettle presses an ear to the lock. One ear lifts. A slow knock, then another. Wet pawprints lead back to the grate.',
      opt('listen','Put an ear to the stone.','listen',{dog:true}),go),
    listen:()=>page(chain(s)?'The dog sneezes. There’s a dusting of flour on its nose.':
      'A wheel creaks inside the stone. Kettle answers with two small sneezes.',go)
  }
  if (id==='orro'||id==='tower') return {
    hello:()=>page(id==='orro'?'Lost? I’m measuring the way back. Turned round once so far. Twice, counting the time I set off backwards.':
      'A height book lies open to a survey of the high bridge. Someone has ruled the waterline nine times in nine different places.',
      opt('study','Study the underside of the bridge.','names',{tower:true}),go),
    names:()=>page('A column of names, written upside down. You can read them in the water. In the marshes, people sign the underside of a bridge when they arrive.',go)
  }
  if (id==='mill'||id==='villager') return {
    hello:()=>page(s.thread?(id==='mill'?'Three grains hang in the air over the chute. On the spare beat all three settle back into the sack.':
      'When your call came through I threw the brake on. Feel the spokes. The wheel across the water’s still doing a turn for every one of ours.'):
      id==='mill'?'A bronze bell hangs from the mill brake. The grain in the chute jumps once for every turn.':
      'Our wheel lifts grain. On the old survey there’s one that lifted boats. You’d need someone on the far side to turn the other half.',
      opt('wheel','What connects the two wheels?','lift',{mill:true}),go),
    lift:()=>page('Through a seam of isle chalk, a knock travels farther than a voice. A wheel that answers a boarding bell can lift a boat to the next shore.',go)
  }
  if (id==='market') return {
    hello:()=>page(s.news==='public'?'The fishmongers have pinned a blank pay sheet to the stall. Sella keeps looking up at the bell.':
      'A pear crate props up a chalkboard. Today’s prices are written above yesterday’s waterline.',
      opt('rumor','Read the note in the corner.','rumor',{rumor:true}),go),
    rumor:()=>page('“A whistling spoon for news of the old intake. Ask for Perrin by the kiln in Wick End.”',go)
  }
}

const rooms={hooks:'cook',miller:'villager',wheel:'mill'}
function roomRoster(stage) {
  const actors=stage.landmarks.filter(p=>p.id==='cook'||p.id==='miller').map(({id,x,z})=>{
    const kind=rooms[id]??id
    return {id,x,z,name:cast[kind][0],role:kind,y:stage.ground(x,z),yaw:0,speed:0,action:'idle'}
  })
  return (id,player)=>{
    for (const a of actors) {
      const talking=(rooms[id]??id)===a.role
      a.yaw=talking&&Number.isFinite(player?.x+player?.z)?
        Math.atan2(player.x-a.x,player.z-a.z):a.x>0?-.4:.4
      a.action=talking?'talk':a.id==='cook'?'tap':'work'
    }
    return actors
  }
}

// The personal story only accepts completed results from the built-in score.
// Imported songs, replays and ordinary rehearsals cannot advance the gate.
// A survival opens one opt-in exception for Dessa's assisted last phrase.
// Rehearsals retain source times but world.practice filters the phrase list.
const firstPhrases=[0,8024,12020,15959,24021,32009,35999,40003,48028,51995]
const steadyPhrases=[0,8012,12012,16012,24012,32012,36012,40012,48012,52012]
function consequence(s,result) {
  const {chart,stats,practice,replay,duet,won}=result??{}
  const phraseStarts=chart?.version===2?steadyPhrases:firstPhrases
  if (replay||chart?.id!=='bellhart'||![1,2].includes(chart.version)||!(chart.keys===4||
      (chart.keys===5&&!practice&&Array.isArray(chart.notes)&&chart.notes.some(n=>n?.lane===4)))||
      chart.local||chart.tutorial||!stats||!Number.isFinite(stats.hp)||stats.hp<0||stats.hp>100||
      !Number.isFinite(stats.accuracy)||stats.accuracy<0||stats.accuracy>1||
      !Number.isInteger(stats.total)||stats.total<=0||stats.judged!==stats.total||
      !Array.isArray(chart.notes)||!chart.notes.length||!Array.isArray(chart.phrases)||duet?.pending||
      stats.total!==chart.notes.reduce((n,p)=>n+(p?.end==null?1:2),0)) return
  if (practice) {
    if (chart.seed!=null||stats.hp<=0||stats.accuracy<.7) return
    const first=chart.notes[0]?.time
    const phrase=phraseStarts.findLastIndex(t=>t<=first)
    if (phrase<0||!chart.phrases.some(p=>p?.start===phraseStarts[phrase]&&p.count===chart.notes.length)||
        chart.notes.at(-1)?.time>=(phraseStarts[phrase+1]??chart.duration)) return
    const i=lessons.findIndex(([index])=>index===phrase)
    if (i>=0) return {learned:true,lessons:s.lessons|(1<<i)}
    if (phrase===9 && s.braced && !chain(s)) return {assisted:true}
    return
  }
  if (chart.phrases.length!==phraseStarts.length||
      !chart.phrases.every((p,i)=>p?.start===phraseStarts[i])||
      chart.notes.length!==chart.phrases.reduce((n,p)=>n+p.count,0)) return
  const victory=duet?.verified===true ? duet.victory===true : won===true&&stats.stamina===0
  // The print records the ferry the keepers actually saw at the end of
  // the fight. A duet calls it only when both parts are unbroken.
  const crossed=stats.fullCombo===true && (!duet?.verified ||
    (duet.personal?.fullCombo===true && duet.partner?.fullCombo===true))
  if (victory && stats.hp>0) return {freed:true,crossing:s.crossing||crossed}
  if (chain(s)) return
  return stats.hp>0 ? {link:true} : {drowned:true}
}

export function createDunlinQuest({saved,onSave,onAction,hunter,drum,dry}={}) {
  const state=restore(saved)
  // A keeper can finish either rescue first. Read the wheel lazily. Both
  // chapters are re-bound after a registry update and may load in any order.
  // Never persist an extra copy of the other chapter's clear or reply.
  let check=state.knotted
  const story=Object.create(state,{
    released:{get(){const wheel=drum?.();return !!(wheel?.freed||wheel?.tandem)}},
    call:{get(){return story.released && drum().call===true}},
    millSight:{get:()=>drum?.()?.crossing},
    gift:{get:()=>dry?.()?.answer},
    encore:{get:()=>dry?.()?.encore}
  })
  function read(){
    if(check){
      if(!story.call)Object.assign(state,{knotted:false,signal:null,thread:false,beat:0})
      check=false
    }
    return story
  }
  // A claim can settle while the board is open. The current keeper owns
  // the pass. Neither a story snapshot nor an old menu can grant it.
  const pass=()=>{
    const record=hunter?.()
    return record?.rank==='F'?record:null
  }
  const schedule=createSchedule()
  const interiors=new WeakMap()
  let current=null
  const snapshot=()=>{read();return {...state}}
  function apply(changes,event) {
    if (!changes || !Object.keys(changes).some(k=>state[k]!==changes[k])) return false
    Object.assign(state,changes)
    onSave?.(snapshot(),event)
    return true
  }
  const close=()=>{current=null;return null}
  function open(id,page='hello') {
    const actor=rooms[id]??id
    if (!Object.hasOwn(cast,actor) && !Object.hasOwn(places,actor)) return close()
    const [speaker,role]=cast[actor]??places[actor]
    const node=conversation(actor,read(),actor==='board'?pass():null)[page]()
    const dialogue={id,speaker,role,text:node.text,choices:node.choices.map(({id,label})=>({id,label}))}
    current={id,page,node,dialogue}
    return dialogue
  }
  function choose(choiceId) {
    const choice=current?.node.choices.find(c=>c.id===choiceId)
    if (!choice) return current?.dialogue??null
    const {id,page}=current
    if (id==='board' && choiceId==='five' && !pass()) return open(id,'trial')
    close()
    apply(choice.changes,{type:'choose',id,page,choice:choiceId})
    if (choice.action) onAction?.(...choice.action)
    return choice.next?open(id,choice.next):null
  }
  function encounter(result,registered=false) {
    if(result?.chart?.keys===5&&!pass())return false
    let next=consequence(state,result)
    // The keeper's personal clear and print arrive via the verified journal.
    // The team can still continue the local story after an assisted rescue.
    if (registered && next?.freed) next=result.duet?.verified && result.duet.victory?{tandem:true}:null
    const changed=apply(next,{type:'encounter',song:'bellhart'})
    if (changed) close()
    return changed
  }
  return {
    npcs(stage,timeSeconds,player) {
      if (!interiors.has(stage))
        interiors.set(stage,stage.landmarks.some(p=>p.id==='exit')?roomRoster(stage):null)
      const room=interiors.get(stage)
      return room?room(current?.id,player):schedule(stage,timeSeconds,player,current?.id,state.knotted?read():state)
    },
    talk:id=>open(id),choose,close,encounter,snapshot,
    answer:()=>state.solved && apply({answered:true},{type:'answer',id:'bells'}),
    nextLesson(){
      const index=lessons.findIndex((_,i)=>!(state.lessons & (1<<i)))
      return index<0?null:{index,name:lessons[index][1]}
    },
    get dialogue(){return current?.dialogue??null},
    get objective(){return objective(read())},
    get signal(){return read().signal},
    get answered(){return read().thread},
    journal:()=>journal(read(),pass()),inventory:()=>inventory(read(),pass()),
    get rewards(){return inventory(read()).filter(i=>['stamp','spoon','cup','print','thread'].includes(i.id))}
  }
}
