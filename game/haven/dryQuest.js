// A cup to spare. The service chain carries people across the cistern.
// Turning its casting never opens the much larger lock above Dunlin.
const sites={
  plate:['Two brass arrows','The Dry Bell'],
  intake:['West intake','Sight glass'],
  drum:['East bells','Three clappers'],
  port:['West counterweight','Port'],
  starboard:['East counterweight','Starboard'],
  lintel:['The casting','A line of chalk'],
  altar:['Sun wheel','Gatehouse']
}
const call='312'
const requests={
  orchard:{
    label:'the orchard',
    ask:'“Last cutting of the little pear with the pink middle. My father called it a Blush. I can keep it through tonight if you wet the sleeve.” The ward’s music will have to wait.',
    sent:'A cloth sleeve at the end of the orchard pipe darkens. The gardener pulls the cord twice, then once. Something small comes tumbling down the pipe.',
    note:'I sent the cup to the last Blush pear cutting. A pip came back in a twist of grafting tape.',
    gift:'A Blush pear pip',
    detail:'The gardener has marked the deep end with a tiny arrow. That end goes down.',
    code:'221',
    reply:'A woman draws a breath right against the pipe. “I’ve put your name on the tree.” A pause. “Well. I’ve put Keeper.”',
    tail:'Someone has claimed a branch for me. The little paper label says Keeper.'
  },
  ward:{
    label:'the ward',
    ask:'“Water organ’s run dry. Pip goes home tomorrow and he’s learnt the whole boat song.” The gardener will lose a night of watering.',
    sent:'Three little pipes give a wheeze. A child plays one note, then two together. A dyed reed slides out of the pipe, still warm at one end.',
    note:'I sent the cup to the ward’s water organ for Pip’s last night. He sent a reed back.',
    gift:'A blue organ reed',
    detail:'Little soft dents at one end. Held sideways, it plays a remarkably good gull.',
    code:'122',
    reply:'Pip gets all the way to the last verse of the boat song. “Who’s going to row me home?” A dozen children shout down the pipe, “WE ARE!”',
    tail:'Pip sang the boat song. Every bed on the ward took an oar.'
  }
}
const order=code=>code.split('').join(' · ')
const rule='“Sink both buckets. Let the one that sees the sunrise climb.”'
const proof='A tally strip under the sun is dated today. A green barley husk is stuck to it. Someone up the shaft still measures what comes back.'
const siteKey=id=>typeof id==='string' && Object.hasOwn(sites,id)

function restore(data){
  const s=data?.version===1?data:{}
  const load=Number.isInteger(s.load)&&s.load>=0&&s.load<=3?s.load:0
  const bridge=load===2&&s.bridge===true
  const left=bridge&&s.left===true,right=bridge&&s.right===true
  const turn=left&&!right&&s.turn===true
  const answer=turn&&typeof s.answer==='string'&&Object.hasOwn(requests,s.answer)?s.answer:null
  const encore=!!answer&&s.encore===true
  const code=answer&&!encore?requests[answer].code:load===2&&!bridge?call:''
  const strikes=typeof s.strikes==='string'&&s.strikes.length<code.length&&code.startsWith(s.strikes)?s.strikes:''
  return {version:1,visited:s.visited===true||load>0,load,strikes,bridge,left,right,turn,
    chalk:bridge&&s.chalk===true,answer,encore}
}

function objective(s){
  if(s.encore)return 'Leave by the lift at the south end of the Dry Bell.'
  if(s.answer)return 'On your way south, ring '+order(requests[s.answer].code)+' at the east bells, or head straight for the lift.'
  if(s.turn)return 'Climb the north stair through the casting. Look under the sun wheel.'
  if(s.left&&s.right)return 'Both buckets are down. Which side sees the sunrise?'
  if(s.left||s.right)return 'Fill the other bucket across the casting floor.'
  if(s.bridge)return 'Cross the chain going north. Read the chalk above the barred stair.'
  if(s.load===2)return 'Match the marks at the east bells. '+order(call)+'.'
  if(s.load===3)return 'The float is above the white line. Let some water out at the west intake.'
  return 'Follow the drop west. Bring the water up to the white line.'
}

function journal(s){
  if(!s.visited)return []
  const rows=[{id:'dry-chain',title:'A bridge of links',complete:s.bridge,
    text:s.bridge?'The service chain will hold. It leads to the casting at the foot of the north stair.':
      s.load===2?'At the white line the glass reads '+order(call)+'. Count the diamonds on the east bells, from one on the left to three on the right.':
      'The drop points west to the intake. The water belongs at the white line. The bells are east of the chain.'}]
  if(s.bridge)rows.push({id:'dry-roll',title:'A tide on the ceiling',complete:s.turn,
    text:s.turn?'The eastern bucket rose. The stair swung clear. Two sets of tide marks run in opposite directions.':
      s.chalk?rule+' Port lies west. Starboard lies east.':'A strip of dry chalk crosses the bronze above the steps. The red levers work a bucket on each side.'})
  if(s.chalk)rows.push({id:'dry-chalk',title:'The chalk keeper',complete:true,
    text:'One crew marked the waters rising in Dunlin. Another marked the same inches falling somewhere else. I found a thumbprint at both ends of the rule.'})
  if(s.turn)rows.push({id:'dry-sun',title:'A cup to spare',complete:!!s.answer,
    text:s.answer?requests[s.answer].note+' '+proof:'A sun between two ears of grain marks the gatehouse above the stair.'})
  if(s.answer)rows.push({id:'dry-reply',title:'Down the speaking pipe',complete:s.encore,
    text:s.encore?requests[s.answer].tail:'Ring '+order(requests[s.answer].code)+' at the east bells to hear the answer.'})
  return rows
}

const option=(id,label,changes,next,action)=>({id,label,changes,next,action})
const leave=option('go','Step away')
const page=(text,...choices)=>({text,choices:[...choices.filter(Boolean),leave]})

function sightGlass(s){
  if(s.bridge)return page('Two measures of water. The float sits fast under the white line. Out in the middle of the cistern each link rests neatly on the next.')
  const detail=['A little brass fish rests on the bottom.','The brass fish floats one notch below the white line.',
    'The fish kisses the white line. Three diamond stamps slide out above the glass. '+order(call)+'. The same marks hang on the east bells.',
    'The fish has gone right over the stripe. The shutters have closed.'][s.load]
  const change=n=>({load:s.load+n,strikes:''})
  return page('Water level '+s.load+' of 3. '+detail,
    s.load<3&&option('fill','Admit one measure.',change(1),'glass','knock'),
    s.load>0&&option('drain','Drain one measure.',change(-1),'glass','knock'))
}

function drum(s,step){
  const request=requests[s.answer]
  if(s.encore)return page(request.reply)
  if(s.bridge&&!request)return page('The largest bell is still humming. The service chain has caught on its pins. A dry path runs north over the links.')
  const code=request?request.code:call
  const names=['Left · One diamond','Middle · Two diamonds','Right · Three diamonds']
  function ring(label,i){
    const n=i+1
    if(s.load!==2)return option('bell'+n,label,null,'dry',n)
    const played=s.strikes+n
    if(played===code)return option('bell'+n,label,request?{strikes:'',encore:true}:{strikes:'',bridge:true},'open',n)
    // Keep the longest matching prefix so the last beat of a failed
    // attempt can also be the upbeat of the next one.
    let strikes=played
    while(!code.startsWith(strikes))strikes=strikes.slice(1)
    return option('bell'+n,label,{strikes},strikes===played?'ring':'slip',n)
  }
  const prompt=s.load!==2?'Each bell bears a different number of diamonds. Bring the west intake to the white line to engage the chain.':
    (request?'The speaking pipe is open. ':'Match the west glass. ')+order(code)+'. '+(s.strikes?'Rung so far   '+order(s.strikes)+'.':'Pull a rope to begin.')
  const result=step==='slip'?'The catch slips. ':step==='dry'?'The rope jumps. The chain lies still. ':''
  return page(result+prompt,...names.map(ring))
}

function bucket(s,id,step){
  const key=id==='port'?'left':'right'
  if(s.turn)return page(s[key]?'The full bucket rests in its cradle. The ratchet has locked.':'The empty bucket hangs high. The bars now run along the ceiling.')
  const both=s.left&&s.right,loaded=s[key]
  const detail=step==='wrong'?'The west bucket rose, and the teeth slipped. Try lifting the other side. ':
    both?'The ropes sing against each other. The pawl is loose. ':loaded?'The bucket has sunk all the way. ':'An empty bucket hangs from the pulley. '
  const changes={[key]:!loaded}
  const wrong=both&&key==='left'
  if(both&&!wrong)changes.turn=true
  return page(detail+(s.chalk?rule:'There’s writing above the stair between the levers.'),
    loaded?option('drain','Drain this bucket.',changes,wrong?'wrong':'bucket','knock'):
      option('fill','Fill this bucket.',changes,'bucket','knock'))
}

function sun(s,step){
  if(s.answer){
    const reply=requests[s.answer]
    return page(step==='sent'?reply.sent+' The wheel flashes gold.':
      reply.note+' '+(s.encore?reply.tail:'Ring '+order(reply.code)+' at the east bells for a reply.'),
      step==='sent'&&option('under','Look under the wheel.',null,'under'),
      step!=='sent'&&option('proof','Read the tally.',null,'under'),
      option('drum','Walk through to the Chain Drum.',null,null,'drum'))
  }
  if(step==='ward'||step==='orchard')return page(requests[step].ask,
    option('back','Read both requests again.',null,'compare'),
    option('send','Give the cup to '+requests[step].label+'.',{answer:step},'sent','answer'))
  return page('One cup of sweet water has caught in the return pipe. Two requests from the town hang on the tap. Enough for just one. A little plug fits either hole.',
    option('orchard','Read the orchard slip.',null,'orchard'),option('ward','Read the ward slip.',null,'ward'))
}

function conversation(id,step,s){
  if(id==='plate')return page(s.bridge?'A trail of wet boots runs north along the chain. The last heel print is a bare foot.':
    'West, a drop. East, a bell. Someone has cut a little fish beside the drop. “When its nose touches white, read the diamonds.”')
  if(id==='intake')return sightGlass(s)
  if(id==='drum')return drum(s,step)
  if(!s.bridge)return null
  if(id==='lintel'){
    if(step==='read')return page(rule+' A rule along the rim measures inches. Each inch gained by Dunlin is an inch lost on the other scale. The same thumbprint ends both rows.')
    return page(s.turn?'The dry stripe is underfoot. A second tide runs the other way up the bronze.':
      'The green of the bronze stops at a streak of white, high on the ceiling. Tide marks run down from it. The writing reads the right way up in the water.',
      option('read','Trace the chalk marks.',{chalk:true},'read'))
  }
  if(id==='port'||id==='starboard')return bucket(s,id,step)
  if(id==='altar'&&s.turn)return step==='under'?page(proof):sun(s,step)
  return null
}

export function createDryQuest({saved,onSave,onAction}={}){
  const s=restore(saved)
  let current=null
  const snapshot=()=>({...s})
  function close(){current=null;return null}
  function open(id,step){
    close()
    if(!siteKey(id))return null
    const node=conversation(id,step,s)
    if(!node)return null
    const [speaker,role]=sites[id]
    const dialogue={id,speaker,role,text:node.text,choices:node.choices.map(({id,label})=>({id,label}))}
    current={id,node,dialogue}
    return dialogue
  }
  function talk(id){
    const dialogue=open(id)
    if(dialogue&&!s.visited){
      s.visited=true
      onSave?.(snapshot(),{type:'talk',id})
    }
    return dialogue
  }
  function choose(key){
    const choice=current?.node.choices.find(c=>c.id===key)
    if(!choice)return current?.dialogue??null
    const {id}=current,{changes,next,action}=choice
    close()
    if(changes&&Object.keys(changes).some(k=>s[k]!==changes[k])){
      Object.assign(s,changes)
      onSave?.(snapshot(),{type:'choose',id,choice:key})
    }
    if(typeof action==='number')onAction?.('peal',action)
    else if(action)onAction?.(action)
    return next?open(id,next):null
  }
  return {talk,choose,close,snapshot,npcs:()=>[],
    get dialogue(){return current?.dialogue??null},
    get objective(){return objective(s)},
    visual(){
      const {load,left,right,bridge,turn,answer}=s
      return {load,left,right,bridge,turn,answered:!!answer}
    },
    journal:()=>journal(s),
    inventory(){
      const item=requests[s.answer]
      return item?[{id:'dry-'+s.answer,name:item.gift,text:item.detail}]:[]
    }}
}
