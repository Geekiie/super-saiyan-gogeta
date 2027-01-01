// The room has two seats. Ask for the other seat's profile only while
// reading the book. No name, account ID, playlist, replay or private input
// belongs on this channel. Neither the client nor the service awards credit.
const songs=['bellhart','windray']
const weapons=['longsword','hammer','daggers']
const grades=['F','D','C','B','A','S','SS','SS+']
const integer=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi
const tuple=(x,n)=>Array.isArray(x)&&x.length===n
const hasScore=(score,fc)=>integer(score,0,1000000)&&integer(fc,0,1)&&(score<1000000||fc===1)
const packet=card=>({type:'haven',op:'profile',card})
const request=()=>({type:'haven',op:'profile'})
// 3 base-36 digits per axis. A zero means no evidence, not a score of 0.
// Fixed layout bounds a completed six-part book below the 512-byte limit.
export function pack({look,hunter,enemies},marks){
  const book=songs.map(song=>{
    const e=enemies?.[song]
    if(!e?.best)return null
    return [grades.indexOf(e.mastery),Math.min(e.clears,999999),e.best.score,
      +e.best.fullCombo,weapons.indexOf(e.best.weapon)]
  })
  const rows=marks.map(m=>[3*songs.indexOf(m.song)+weapons.indexOf(m.weapon),m.score,+m.fullCombo,
    m.axes.map(a=>(a?1+a.value+101*a.samples:0).toString(36).padStart(3,'0')).join('')])
  return [1,look,hunter?[hunter.score,+hunter.fullCombo]:null,book,rows]
}

export function unpack(data) {
  if(!tuple(data,5)||data[0]!==1)return
  const [,look,trial,book,rows]=data
  if(typeof look!=='string'||!/^[0-3][0-7]{5}$/.test(look)||!tuple(book,2)||!Array.isArray(rows)||rows.length>6)return
  let hunter=null
  if(trial!==null){
    if(!tuple(trial,2)||!hasScore(...trial)||trial[0]<800000)return
    hunter={rank:'F',score:trial[0],accuracy:trial[0]/1e6,fullCombo:!!trial[1]}
  }
  const enemies={},marks=[]
  let skillPoints=0
  for(const [i,e] of book.entries()){
    if(e===null)continue
    if(!tuple(e,5))return
    const [g,clears,score,fc,w]=e
    if(!integer(g,0,7)||!integer(clears,0,999999)||!hasScore(score,fc)||!integer(w,0,2))return
    if(clears)skillPoints++
    enemies[songs[i]]={seen:true,mastery:grades[g],clears,
      best:{weapon:weapons[w],score,accuracy:score/1e6,fullCombo:!!fc}}
  }
  const seen=new Set()
  for(const r of rows){
    if(!tuple(r,4))return
    const [part,score,fc,line]=r
    if(!integer(part,0,5)||seen.has(part)||!hasScore(score,fc)||
      typeof line!=='string'||!/^[0-9a-z]{24}$/.test(line))return
    seen.add(part)
    const song=songs[Math.floor(part/3)]
    if(!enemies[song])return
    const axes=[]
    for(let i=0;i<24;i+=3){
      const x=parseInt(line.slice(i,i+3),36)-1
      if(x<0)axes.push(null)
      else{
        const samples=Math.floor(x/101)
        if(!integer(samples,3,317))return
        axes.push({value:x%101,samples})
      }
    }
    marks.push({song,weapon:weapons[part%3],score,accuracy:score/1e6,fullCombo:!!fc,axes})
  }
  return {look,hunter,enemies,skillPoints,marks}
}

// Strictly rebuild both types of payload. Extra request fields never reach
// the reader. Profile data is advisory and is never stored on the Worker.
export function relayProfile(socket,p,peer,msg,now,send){
  if(p.world!=='haven'||peer?.deserializeAttachment()?.world!=='haven')return
  const clock=msg.card?'cardAt':'profileAt'
  if(p[clock]>now)return
  if(Object.hasOwn(msg,'card')&&!unpack(msg.card))return
  p[clock]=now+380
  socket.serializeAttachment(p)
  send(peer,msg.card?packet(msg.card):request())
}

export function createCards(ctx,claims,session,changed){
  const {state,net,modules}=ctx
  const skills=modules['haven/musicianship.js']
  let partner,reader,next=0,last=0,wasOpen=false,previous=''
  const connected=()=>state.channel?.online&&state.channel.peer&&net?.other
  const self=()=>({...claims.progress,hunter:claims.hunter,look:session.look,
    sections:skills.sections(claims.marks)})
  const peer=()=>connected()&&partner&&reader===net.other?partner:null
  function clear(){
    const had=!!partner
    partner=reader=null
    next=last=0
    previous=''
    if(had)changed()
  }
  function update(open){
    if(reader && reader!==connected())clear()
    const now=performance.now()
    if(open && connected() && (!wasOpen || now>=next)){
      next=now+(partner?4500:1100)
      state.channel.send(request())
    }
    if(partner&&now>last+11500)clear()
    wasOpen=open
  }
  function receive(m,open){
    if(m.online===false)return clear()
    if(m.op!=='profile'||!connected())return
    if(!Object.hasOwn(m,'card')){
      if(claims.restoring)return
      const card=pack({...claims.progress,hunter:claims.hunter,look:session.look},claims.marks)
      if(unpack(card))state.channel.send(packet(card))
      return
    }
    if(!open)return
    const data=unpack(m.card)
    if(!data)return
    last=performance.now()
    const key=JSON.stringify(m.card)
    if(reader===net.other && key===previous)return
    previous=key
    reader=net.other
    const {marks,...info}=data
    partner={...info,name:reader.name,authenticated:false,sections:skills.sections(marks)}
    changed()
  }
  return {self,peer,update,receive}
}
