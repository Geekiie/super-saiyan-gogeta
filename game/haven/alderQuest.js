// Alder Run • A place at the fire. The bells, journal and keepsakes are
// personal to a keeper. The grate moves the water, never the collision mesh.
const sites={
  eda:['Eda','Charcoal burner'],kiln:['Cold charcoal kiln','The ash yard'],
  spoons:['Listening alder','East bank'],seam:['Singing chalk seam','The ferry gong'],
  sluice:['Bell siphon','The high channel'],eyrie:['Vey lookout','The brass sight']
}
const bells=['Stone','Water','Spark']
const call=[1,3,3,2]
const letter='“Mara, split the salt loaf and send half up the line. A boy on the far watch is hiding his little sister in the stove cupboard. I’ve promised I won’t count her. Iven.”'
const dishes={
  stew:['smoked eel stew','A small hand pushes a bowl into the light. The other hand holds a second bowl behind it.'],
  pie:['winter pear pie','The child sets two tin plates on the sill, then leans back in to lick the crumbs off one.'],
  bread:['salt bread','A second face squeezes into the light. Two children put their palms together, then pull them apart like the halves of a loaf.']
}

function restore(saved) {
  const s={version:1,ash:false,kiln:false,alder:false,letter:false,tried:false,
    siphon:false,order:null,served:false}
  if (saved?.version!==1) return s
  for (const key of ['ash','kiln','alder','letter','tried','siphon']) s[key]=saved[key]===true
  if (s.siphon && ['stew','pie','bread'].includes(saved.order) && (saved.order!=='bread'||s.letter)) {
    s.order=saved.order
    s.served=saved.served===true
  }
  return s
}

function objective(s) {
  if (s.served) return 'Supper is on. Take the south road back to Dunlin.'
  if (s.order) return 'Take the supper order to Eda in the southwest kiln yard.'
  if (s.siphon) return 'Climb northeast to the brass sight at Vey lookout.'
  if (s.kiln && s.alder) return 'Ring the bell siphon under the aqueduct on the east bank.'
  if (s.kiln) return 'Cross the low bridge east to the listening alder.'
  if (s.ash||s.alder||s.tried) return 'Brush the sill of the cold kiln west of Eda.'
  return 'Take the left fork to Eda in the kiln yard.'
}

function journal(s) {
  const rows=[]
  if (s.ash||s.kiln||s.alder||s.tried||s.siphon) {
    rows.push({id:'ash-yard',title:'A place at the fire',complete:s.served,
      text:s.served?'We sent '+dishes[s.order][0]+' up the line. The basket came back with a spoon for me.':
        s.order?'Two children on the far watch are waiting for '+dishes[s.order][0]+'. Eda tends the last kiln.':
        s.siphon?'Opening the grate pulled a wire taut. I can follow it to the lookout on Vey ridge.':
        s.ash?'The burners found work on the docks. Who’s still knocking for supper under Eda’s empty kiln?':
          'Four knocks travel through the ground between the kiln yard and the listening alder.'})
    if (s.kiln||s.alder||s.tried) rows.push({id:'burners',title:'The burners’ call',complete:s.siphon,
      text:s.siphon?'Stone, Spark, Spark, Water. The wheel turned and the grate opened.':[
        s.kiln?'First pair on the kiln sill. Stone, then Spark.':'The first pair is hidden under the kiln soot.',
        s.alder?'Last pair on the spoon. Spark, then Water.':'The listening alder holds the last pair.'
      ].join(' ')})
  }
  if (s.letter) rows.push({id:'chalk-gong',title:'Half a loaf',complete:true,
    text:'Iven tied a note to the gong in the western seam. Someone has folded birds from the same blue paper and tucked them under an upturned boat.'})
  return rows
}

function inventory(s) {
  const items=[]
  if (s.letter) items.push({id:'blue-letter',name:'Copy of the blue letter',text:letter})
  if (s.served) items.push({id:'kiln-token',name:'Kiln token',
    text:'Fired clay stamped with a swallow. Eda scratched our first order on the back in a pinprick hand. Two portions of '+dishes[s.order][0]+'.'})
  return items
}

const option=(id,label,next,changes)=>({id,label,next,changes})
const go=option('go','Keep walking')
const page=(text,...choices)=>({text,choices:[...choices.filter(Boolean),go]})

function conversation(id,step,s) {
  if (id==='eda') {
    if (step==='sieve') return page('Four knocks. See how the dust stands up? Our old supper call. Half the marks are under soot on that kiln to the west. The rest are across the brook on the spoon tree.')
    if (step==='serve') return page('I sent two helpings. When the basket came back there were three clean spoons in it. Here, take a kiln token. The third place is yours.')
    if (step==='father') return page('Iven was my father. He ferried the burners home. We buried him with both oars, for fear he’d get halfway across and have to turn back.'+
      (s.served?' I’ll split a loaf for the next basket.':' Mother always split the bread for the watch.'))
    const father=s.letter&&option('father','Who was Iven?','father')
    if (s.served) return page('The baskets used to come down full of ash. Now every time I turn my back there’s another sprig of something green in one.',father)
    if (s.order) return page('Two of them up there? Then we’d best grease the pulley. What shall I put in the basket?',
      option('serve','Send '+dishes[s.order][0]+'.','serve',{served:true}),father)
    if (s.siphon) return page('There goes the basket line! Look through the brass rings at Vey, up on the northeast ridge. I need to know how many to cook for.',father)
    return page(s.ash||s.kiln||s.alder?
      'The old bell wheel is under the aqueduct. Put the kiln marks first, then the spoon marks. Take your time. A good supper can wait.':
      'I’ve let the last fire out. The rest of the crew found work on the docks. So who keeps knocking for supper? Here, hold the sieve level.',
      option('sieve','Level the sieve.','sieve',{ash:true}),father)
  }
  if (id==='kiln') {
    if (step==='brush') return page('Under the soot, two tiny pictures cut into the sill. A block of Stone. A single Spark. The first two strikes of the supper call. A spoon points east across the water.')
    return page('Five chalk strokes for five wagonloads. Below them a patch of soot lifts and falls like a little black lung.',
      option('brush','Brush the sill.','brush',{kiln:true}))
  }
  if (id==='spoons') {
    if (step==='lift') return page('The bowl still knocks in your palm. The last two strikes of the supper call are carved inside. A Spark, then a drop of Water. The wet handle points upstream to the bells.')
    return page('Seven spoons on each bough. On the east side, a bead of water climbs the third spoon all the way to its red string.',
      option('lift','Lift the wet spoon.','lift',{alder:true}))
  }
  if (id==='seam') {
    if (step==='read') return page(letter)
    return page('Drops strike the hollow chalk pipes one by one. On the left cord of a ferryman’s gong, a folded blue letter darkens at the edges.',
      option('read',s.letter?'Read the letter again.':'Read it and make a copy.','read',{letter:true}))
  }
  if (id==='eyrie') {
    if (s.order) return page(dishes[s.order][1])
    if (!s.siphon) return page('The three rings frame an empty watch house across the gap. A slack wire trails down to the bell wheel below. Four dents mark its brass grip.')
    return page('A child in a watch coat two sizes too big is banging a spoon on the far end of the wire. Another hand tugs the sleeve. You can signal supper with the flags.',
      option('stew','Smoked eel stew',null,{order:'stew'}),
      option('pie','Winter pear pie',null,{order:'pie'}),
      s.letter&&option('bread','Split a salt loaf',null,{order:'bread'}))
  }
}

// Only the last four strikes count. A wrong strike rolls out naturally.
// Every key stays in the same slot so a double tap always hits the same bell.
function siphonPage(s,strokes,opened) {
  const names=strokes.map(n=>bells[n-1])
  // Keep all four slots together as the feedback paragraph reflows.
  const marks=names.concat(Array(4-names.length).fill('—')).join('\u00a0·\u00a0')
  const hint=s.kiln&&s.alder?'Stone, Spark, Spark, Water.':s.kiln?'Stone, Spark, then the spoon marks.':
    s.alder?'Kiln marks first, then Spark, Water.':'Look for marks on the cold kiln and the listening alder.'
  const feedback=s.siphon?opened?'The grate drops. A taut wire hums all the way up to Vey lookout.':'The wheel holds. Water runs through the open grate.':
    strokes.length===4?'The wheel slips. '+hint:'Four strikes, at your own pace. '+hint
  const node=page(feedback+' ⟨\u00a0'+marks+'\u00a0⟩',...bells.map((label,i)=>({id:label.toLowerCase(),label,bell:i+1})))
  if (!s.siphon&&strokes.length) node.choices.push(option('clear','Clear'))
  return node
}

export function createAlderQuest({saved,onSave,ring}={}) {
  const s=restore(saved)
  const snapshot=()=>({...s})
  let current=null,strokes=[]
  const eda={id:'eda',name:'Eda',role:'eda',speed:0}
  const cast=[eda]
  function npcs(stage,time,player) {
    const base=stage.landmarks.find(p=>p.id==='eda')
    if (!base) return []
    eda.x=base.x
    eda.z=base.z
    eda.y=stage.ground(base.x,base.z)
    const talking=current?.id==='eda'
    const showing=(s.order&&!s.served)||time%18>=13
    eda.action=talking?'talk':showing?'offer':'work'
    eda.yaw=talking&&Number.isFinite(player?.x+player?.z)?
      Math.atan2(player.x-base.x,player.z-base.z):showing ? .65 : -.45
    return cast
  }
  function close() {
    current=null
    strokes=[]
    return null
  }
  function open(id,step) {
    const [speaker,role]=sites[id]
    const node=id==='sluice'?siphonPage(s,strokes,step==='opened'):conversation(id,step,s)
    const dialogue={id,speaker,role,text:node.text,choices:node.choices.map(({id,label})=>({id,label}))}
    current={id,dialogue,node}
    return dialogue
  }
  function talk(id) {
    close()
    return Object.hasOwn(sites,id)?open(id):null
  }
  function choose(choiceId) {
    const choice=current?.node.choices.find(c=>c.id===choiceId)
    if (!choice) return current?.dialogue??null
    const {id}=current
    if (choice.id==='go') return close()
    let {next,changes}=choice
    if (choice.bell) {
      strokes.push(choice.bell)
      if (strokes.length>call.length) strokes.shift()
      const opened=!s.siphon&&call.every((n,i)=>n===strokes[i])
      next=opened?'opened':null
      changes={tried:true,siphon:s.siphon||opened}
    } else if (choice.id==='clear') strokes=[]
    if (changes && Object.keys(changes).some(k=>s[k]!==changes[k])) {
      Object.assign(s,changes)
      onSave?.(snapshot(),{type:'choose',id,choice:choiceId})
    }
    if (choice.bell) ring?.(choice.bell)
    return open(id,next)
  }
  return {npcs,talk,choose,close,snapshot,
    get dialogue(){return current?.dialogue??null},
    get objective(){return objective(s)},
    get siphon(){return s.siphon},
    get order(){return s.order},
    get served(){return s.served},
    journal:()=>journal(s),inventory:()=>inventory(s)}
}
