// Latch • A dry first step. The coast shares a tide, but each keeper
// decides how to welcome the Thimble. No part of this story opens a lock.
const sites={
  finch:['Finch','Net mender'],dyer:['Sivi','Sail dyer'],
  gantry:['Net gantry','The fleet register'],arch:['Disused bridge','Middle pier'],
  ledge:['Hidden ledge','An old sounding post'],loft:['Signal loft','Homeward watch'],
  skiff:['Public skiff','Dunlin service'],windray:['East watch','A net full of stars']
}
export function tideAt(seconds) {
  return .5-.5*Math.cos((seconds%75)*(2*Math.PI/75))
}
const option=(id,label,next,changes,action)=>({id,label,next,changes,action})
const go=option('go','Keep walking')
const page=(text,...choices)=>({text,choices:[...choices.filter(Boolean),go]})
const signals=[
  null,
  {name:'Gold',label:'Gold · Call the whole market',
    confirm:'Gold calls everyone away from their stalls. Each household lays down its best sailcloth. The baby will touch every sail in Latch before she gets home.',
    landing:'Gold runs up the mast. A carpet unfurls across the quay, square by square. The baby makes it halfway along before somebody has to stop the procession and fetch a clean square.',
    finch:'Made a fool of me. Half the coast saw me cry. Still, I’ve got six aunts on washing duty now.',
    dyer:'I sewed six blue flowers on my square so I’d know it. Everyone else had done flowers too. You should’ve seen that garden.',
    keepsake:'A square of gold sailcloth',detail:'Six indigo flowers in one corner. A dotted line of little wet toes goes right through the stems.'},
  {name:'Crimson',label:'Crimson · Keep the steps quiet',
    confirm:'Crimson clears the steps for the family. The market keeps trading. Finch will lay down his good coat for the baby’s feet.',
    landing:'The crimson pennant catches. One by one the nets go up for privacy. A tiny heel presses into Finch’s coat. For a moment there’s a laugh so like his you’d swear he had an echo.',
    finch:'She caught my button. Six of us trying to get it out of her hand, and there she was, fast asleep.',
    dyer:'I thought I’d miss the singing. Then my sister whispered her name to me. I got to be the first to say it back.',
    keepsake:'A crimson thread',detail:'Sivi strung a coat button on it. The brass is polished on one side where a little fist held tight.'}
]
const call='Two close knocks, a pause, then one.'
const register='Gudgeon, one then two. Thimble, two then one. Wren, three together.'
const trail='From the middle pier, follow the wet footprints east, then north. Turn left at the end.'
const trace=option('trace','Trace the letters on my palm.','traced',{east:true})
const listen=option('listen','Put a hand on the post.','heard',{heard:true},'thimble')
const boats=[
  option('gudgeon','Gudgeon · One, then two','gudgeon'),
  option('thimble','Thimble · Two, then one','flags',{identified:true}),
  option('wren','Wren · Three together','wren')
]
function restore(saved) {
  const s={version:1,family:false,register:false,east:false,heard:false,identified:false,pennant:0,freed:false,crossing:false,tandem:false}
  if(saved?.version!==1)return s
  for(const key of ['family','register','east','heard','tandem'])s[key]=saved[key]===true
  s.freed=saved.freed===true
  s.crossing=s.freed && saved.crossing===true
  s.identified=s.heard && saved.identified===true
  if(s.identified && (saved.pennant===1||saved.pennant===2))s.pennant=saved.pennant
  return s
}
const released=s=>s.freed||s.tandem
function objective(s,low) {
  if(s.pennant)return !released(s)?'Free the Windray beyond the loft, or take the skiff to Dunlin.':
    'The Thimble is home. Take the skiff by Finch or follow the road west to Dunlin.'
  if(s.heard)return 'Climb the eastern stairs to the signal loft. '+(s.identified?'Choose a welcome.':call)
  if(s.east)return trail
  if(s.family||s.register)return low?'Read the water below the disused bridge at the middle pier.':
    'High tide. Finch can read the bridge for you on the western jetty.'
  return 'A sail is coming in. Find Finch by the skiff or Sivi on the east quay.'
}
function journal(s) {
  if(!(s.family||s.east||s.register||s.heard))return brood(s)
  const signal=signals[s.pennant]
  const rows=[{id:'thimble',title:'A dry first step',complete:!!signal,
    text:signal?s.pennant===1?'We raised gold. Every household gave a square of sailcloth for the new baby’s first landing.':
      'We raised crimson. With the nets drawn, Finch’s family had the landing to themselves.':
      s.identified?'The Thimble is coming in with a new baby aboard. I can give her a market welcome or a quiet landing.':
      s.heard?call+' There are three lines at the signal loft above the eastern stairs.':
      s.east?'The letters under the bridge spell EAST. '+trail:
      'The old bridge points to the sounding post. Look in the water at low tide, or take a hand to Finch on the western jetty.'}]
  if(s.register)rows.push({id:'net-calls',title:'The fleet in cork',text:register,complete:true})
  return rows.concat(brood(s))
}
function brood(s){
  if(!released(s))return []
  return [{id:'windray',title:'Nine knots of red',complete:true,text:s.crossing?
    'I cut the last strand clean through. The sparks in her shadow opened into wings. She had a whole school of little ones under that net.':
    !s.freed?'We pulled the last loop apart between us. The Windray rolled once in the spray and vanished over the loft.':
    'A Windray shook loose from the herring nets. Something small and bright followed her. The scarlet knot lies at my feet.'}]
}
function conversation(id,step,s,low) {
  const signal=signals[s.pennant]
  if(id==='windray')return page(s.crossing?
    'Tiny fins break the mist one after another. The last one misses the turn and flaps back to the others.':
    released(s)?'She comes back with the wind. With every turn a light flickers just behind her.':
    'The floats are up in the air. A great blue wing beats against the red cord. Each time she pulls, a hundred little sparks shiver in the mesh.',
    option('duel',released(s)?'Follow her flight.':'Cut the cord.',null,null,'duel'),
    option('practice','Rehearse the opening.',null,null,'practice'))
  if(id==='skiff')return page('A kettle steams under the stern awning. The pilot nudges a coil of rope off the dry seat. “Dunlin? Mind the tea.”',
    option('sail','Ride to the ferry landing in Dunlin.',null,null,'skiff'))
  if(id==='gantry'){
    if(step==='floats')return page(register+' Each cork stands for a knock. The space between floats tells you how long to wait.')
    return page('Three short strings of cork hang above the nets. Each has a boat’s name on a strip of horn. Even in a thick fog, a thumb could read the floats.',
      option('floats','Read the three cords.','floats',{register:true}))
  }
  if(id==='finch'){
    if(signal)return page(signal.finch)
    if(step==='traced')return page('E. A. S. T. That’s what’s cut under the bridge. I come back from the sounding post with wet boots every morning. '+trail)
    if(step==='coat')return page('My eldest had a girl out on the herring grounds. First time she touches shore, I’d like it quiet. I’ve ironed my coat. Even the pockets.')
    if(s.heard)return page('Two close and one on its own? That’s my eldest’s boat, the Thimble. Up the east steps with you. The signal loft has a line for each boat.',
      option('coat','Why the good coat?','coat',{family:true}))
    return page('See that bit of sail? Could be my daughter. Give me your palm. I can show you what’s under the old bridge, even with the tide right up.',
      trace,option('coat','Why the good coat?','coat',{family:true}))
  }
  if(id==='dyer'){
    if(signal)return page(signal.dyer)
    if(step==='square')return page('For my sister’s baby. First one born out on the fishing grounds in forty years. I’d call the market out with all the sails we own. Dad would draw the nets and give her the coat off his back.')
    if(step==='post')return page('The sounding post picks up the knock of an oar from half a mile out. At low tide the stone under the old bridge points the way. My dad Finch can trace it for you any time.')
    return page('Mind your sleeves. That blue comes out of a snail and it never goes back in. Here, help me hold this square straight.',
      option('square','Take a corner.','square',{family:true}),option('post','How do you tell the boats apart?','post',{family:true}))
  }
  if(id==='arch'){
    if(s.east)return page((low?'Four letters run the right way round in the water. EAST.':'EAST. You know the word even with the carving under water.')+' A row of boot prints starts just above the weed line. '+trail)
    if(step==='flood')return page('The swell breaks the letters apart. Finch knows the carving by touch. Find him west of here, on the skiff jetty.',
      option('study','Check the water again.','study'))
    return page(low?'The ebb has laid bare a strip of chalk. Someone carved the underside of the arch so it could be read in the water.':
      'High water. Pale strokes flicker under the arch. Finch can trace the carving for you on the western jetty.',
      option('study','Read the reflection.','study'))
  }
  if(id==='ledge'){
    if(step==='heard')return page(call+' The brass heads jump under your fingertips in the same order. A boat is calling in. The matching lines hang in the signal loft above the east stairs.')
    if(signal)return page('The post has gone still. In the quiet between waves you can hear somebody trying to sing a lullaby with a mouthful of pins.')
    return page('A wet heel print ends beside a tarred post. Two brass nails almost touch. A third sits a thumb’s width away. There’s a tremor in the wood.',listen)
  }
  if(id==='loft'){
    if(step==='landed')return page(signal.landing)
    if(signal)return page(signal.name+' flies over the landing. On the watch sheet, a second hand has added a very small mark beside the crew of the Thimble.')
    if(!s.heard)return page('Three lines sway under the bell. Each one carries a boat’s name. Pinned to a mitten is a note. “Check the sounding post first.” '+(s.east?trail:'Finch on the western jetty knows the way.'))
    if(step==='gold'||step==='crimson'){
      const n=step==='gold'?1:2
      return page(signals[n].confirm,option('back','Look at both pennants.','flags'),option('hoist','Hoist '+step+'.','landed',{pennant:n}))
    }
    if(s.identified)return page('The Thimble answers with a flutter of white. A smaller piece of linen flaps beneath it. A child born at sea is making her first landing. How shall Latch welcome her?',
      option('gold',signals[1].label,'gold'),option('crimson',signals[2].label,'crimson'))
    const prompt=step==='wren'?'Wrong spacing. The Wren has three knots touching. ':
      step==='gudgeon'?'Wrong spacing. The Gudgeon has its pair at the end. ':'Which line fits the call from the post? '
    return page(prompt+call+(s.register?'':' The net gantry on the west quay lists the calls.'),
      ...boats.map(o=>s.register?o:{...o,label:o.label.split(' · ')[0]}))
  }
}

export function createLatchQuest({saved,onSave,onAction,qualify}={}){
  const s=restore(saved)
  const snapshot=()=>({...s})
  let current=null,low=false
  const cast=['finch','dyer'].map(id=>({id,role:id,name:sites[id][0],speed:0}))
  function npcs(stage,time,player){
    const present=[]
    for(const actor of cast){
      const base=stage.landmarks.find(p=>p.id===actor.id)
      if(!base)continue
      actor.x=base.x
      actor.z=base.z
      actor.y=stage.ground(base.x,base.z)
      const speaking=current?.id===actor.id,finch=actor.id==='finch'
      actor.action=speaking?'talk':finch?'work':'fold'
      actor.yaw=speaking&&Number.isFinite(player?.x+player?.z)?
        Math.atan2(player.x-actor.x,player.z-actor.z):finch?-.74:.65
      present.push(actor)
    }
    return present
  }
  function close(){current=null;return null}
  function open(id,step){
    const [speaker,role]=sites[id]
    const node=conversation(id,step,s,low)
    const dialogue={id,speaker,role,text:node.text,choices:node.choices.map(({id,label})=>({id,label}))}
    current={id,node,dialogue}
    return dialogue
  }
  function talk(id){
    close()
    return Object.hasOwn(sites,id)?open(id):null
  }
  function choose(choiceId){
    const choice=current?.node.choices.find(c=>c.id===choiceId)
    if(!choice)return current?.dialogue??null
    const {id}=current
    close()
    let {next,changes}=choice
    if(next==='study'){
      next=low?'read':'flood'
      if(low)changes={east:true}
    }
    if(changes&&Object.keys(changes).some(k=>s[k]!==changes[k])){
      Object.assign(s,changes)
      onSave?.(snapshot(),{type:'choose',id,choice:choiceId})
    }
    if(choice.action)onAction?.(choice.action)
    return next?open(id,next):null
  }
  function encounter(result,registered=false) {
    if(!result || result.duet?.pending || result.chart?.id!=='windray')return false
    const record=qualify?.(result)
    const {duet,stats}=result,team=duet?.verified===true
    if(!record || !(stats?.hp>0) || (team?duet.victory!==true:!record.clears))return false
    // A verified rescue can finish the local story for both keepers. The
    // signed knot and scale come only from a confirmed personal record.
    if(registered){
      if(!team || released(s))return false
      s.tandem=true
    }else{
      // Guests remember the school that actually appeared after a duet.
      const full=team ? stats.fullCombo && duet.personal?.fullCombo===true && duet.partner?.fullCombo===true :
        record.fullComboClear
      if(s.freed && (!full || s.crossing))return false
      s.freed=true
      s.crossing||=!!full
    }
    close()
    onSave?.(snapshot(),{type:'encounter',song:'windray'})
    return true
  }
  return {npcs,talk,choose,close,snapshot,encounter,
    get dialogue(){return current?.dialogue??null},
    get objective(){return objective(s,low)},
    get liberated(){return released(s)},
    get brood(){return s.crossing},
    updateTide(tide){low=Number.isFinite(tide)&&tide<=.43},
    visual:()=>({trailVisible:low||s.east||s.heard,pennant:s.pennant}),
    journal:()=>journal(s),
    inventory(){
      const signal=signals[s.pennant]
      const list=signal?[{id:'sail-remnant',name:signal.keepsake,text:signal.detail}]:[]
      if(s.freed)list.push({id:'scarlet-knot',name:'A knot of scarlet cord',
        text:s.crossing?'A tiny clear wing scale glitters between two strands.':'A tuft of fine blue silk is still caught in the knot.'})
      return list
    }}
}
