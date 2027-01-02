// Provisional training marks, shared by the browser and keeper service.
// Each instrument has one best whole performance per song. Never add a
// seed to a key, or assemble an imaginary perfect run out of several tries.
// Call on a confirmed campaign chart and the final, replayed judge events.
const songs=['bellhart','windray','dredger']
const weapons=['longsword','hammer','daggers']
const editions={
  bellhart:{duration:66000,finalImpact:55034,phrases:10,beatMs:500},
  windray:{duration:79000,finalImpact:69007,phrases:12,beatMs:375},
  dredger:{duration:129000,finalImpact:119999,phrases:18,beatMs:60000/144}
}
// Version-one head, hold and simultaneous-attack counts. These also bound
// every sample count accepted from device storage even if a save is damaged.
const counts=[
  [90,6,4],[142,0,46],[141,0,1],
  [214,6,6],[280,0,95],[317,0,1],
  [408,14,25],[529,0,173],[535,1,1]
]
const grades={perfect:10,great:8,good:5,miss:0}
const [speed,precision,stamina,reading,coordination,technique,chords,holds]=[0,1,2,3,4,5,6,7]
const {min,max,round}=Math
const unit=n=>min(1,max(0,n))
const integer=(n,from,to)=>Number.isInteger(n) && from<=n && n<=to
function part(song,weapon) {
  const s=songs.indexOf(song),w=weapons.indexOf(weapon)
  return s<0||w<0 ? -1 : s*weapons.length+w
}

// A missed hold head consumes both judgements. Index by note and phase,
// since an early press can arrive before another lane's earlier target.
function judgements(chart,stats,events,heads,tails) {
  const total=heads+tails
  if(chart.notes.length!==heads || stats?.total!==total || stats.judged!==total ||
     !Array.isArray(events) || events.length<heads || events.length>total)return
  const press=[],release=[]
  let earned=0,attempts=0,misses=0
  for(const e of events) {
    if(!integer(e?.index,0,heads-1) || typeof e.grade!=='string' || !Object.hasOwn(grades,e.grade))return
    const n=chart.notes[e.index],tail=e.phase==='release',list=tail?release:press
    if(!n || n.lane!==e.lane || list[e.index]!==undefined ||
        (tail ? n.end==null : e.phase!==(n.end==null?'tap':'head')) ||
        (tail?n.end:n.time)!==e.target)return
    const points=grades[e.grade],weight=e.phase==='head' && !points?2:1
    if(e.weight!==weight || e.earned!==points/10)return
    list[e.index]=points/10
    earned+=points
    attempts+=weight
    if(!points)misses++
  }
  if(attempts!==total || stats.misses!==misses || stats.fullCombo!==(misses===0) ||
      stats.accuracy!==earned/(10*total) || stats.score!==round(earned*100000/total))return
  let held=0
  for(let i=0;i<heads;i++) {
    if(press[i]===undefined)return
    if(chart.notes[i].end!=null){
      held++
      if(press[i]===0) {
        if(release[i]!==undefined)return
        release[i]=0
      }
      if(release[i]===undefined)return
    }
  }
  if(held===tails)return {press,release}
}

export function measure(chart,stats,events) {
  const song=chart?.id,weapon=chart?.weapon,index=part(song,weapon)
  if(index<0 || (chart.version!==1 && !(song==='bellhart' && chart.version===2)) || chart.keys!==4 || !Array.isArray(chart.notes) ||
     chart.local || chart.private || chart.lesson || chart.tutorial || chart.modifiers!=null || chart.generatorVersion!=null ||
     (chart.seed==null ? chart.practice || chart.algorithmVersion!=null || weapon!=='longsword' :
       !integer(chart.seed,0,0xffffffff) || chart.algorithmVersion!==1))return null
  const edition=editions[song]
  if(chart.duration!==edition.duration || chart.finalImpact!==(chart.version===2?55012:edition.finalImpact) ||
     chart.beatMs!==edition.beatMs || !Array.isArray(chart.phrases) || chart.phrases.length!==edition.phrases)return null
  const [heads,tails]=counts[index]
  const input=judgements(chart,stats,events,heads,tails)
  if(!input)return null
  const sums=Array(8).fill(0),samples=Array(8).fill(0)
  function record(axis,quality,demand) {
    sums[axis]+=quality*demand
    samples[axis]++
  }

  // One row per simultaneous attack. Use the authored guard transition,
  // not extra red notes that appeared because the player made a mistake.
  const rows=[]
  let row
  const lastFinger=Array(4).fill(-Infinity)
  let heldUntil=-Infinity
  for(const [i,n] of chart.notes.entries()){
    if(!integer(n.lane,0,3) || !Number.isFinite(n.time) || n.time<0 || n.time<row?.t ||
        n.time<=lastFinger[n.lane] || (n.end!=null&&(!Number.isFinite(n.end)||n.end<=n.time)))return null
    if(row?.t!==n.time){
      row={t:n.time,first:i,hands:0,size:0,sum:0,weakest:1,guard:!!n.defense,
        fingerGap:Infinity,underHold:n.time<heldUntil}
      rows.push(row)
    }
    row.hands|=n.lane<2?1:2
    row.size++
    row.sum+=input.press[i]
    row.weakest=min(row.weakest,input.press[i])
    row.fingerGap=min(row.fingerGap,n.time-lastFinger[n.lane])
    lastFinger[n.lane]=n.end??n.time
    if(n.end!=null){
      heldUntil=max(heldUntil,n.end)
      const crosses=chart.notes[i+1]?.time<n.end
      record(holds,min(input.press[i],input.release[i]),.55+.25*unit((n.end-n.time)/1200)+(crosses?.2:0))
    }
  }

  let left=0
  const beat=chart.beatMs
  const lane=row=>chart.notes[row.first].lane
  for(const [i,r] of rows.entries()){
    const previous=rows[i-1],before=rows[i-2]
    const gap=previous?r.t-previous.t:Infinity
    const priorGap=before?previous.t-before.t:Infinity
    const quality=r.sum/r.size
    const pace=unit((550-gap)/380)
    const quick=gap<=beat+45
    // A quick pair needs two good onsets. A chord is a single onset.
    if(gap<=330)record(speed,min(quality,previous.sum/previous.size),unit(155/gap))
    // Four seconds of actual press work. Give no endurance credit for
    // isolated notes or for a long, silent recording tail.
    while(r.t-rows[left].t>=4000)left++
    const load=r.first+r.size-rows[left].first
    if(r.t-rows[0].t>=4000 && load>=8)record(stamina,quality,unit(load/24))
    const transition=previous && r.guard!==previous.guard
    const change=before && max(gap,priorGap)>1.5*min(gap,priorGap)
    if(transition || change)record(reading,quality,.5+.25*pace+(transition?.25:0))
    const both=r.hands===3
    if(both || quick && !(r.hands&previous.hands))
      record(coordination,both?r.weakest:min(quality,previous.sum/previous.size),.45+.35*pace+(both?.2:0))
    if(r.size>1)record(chords,r.weakest,.45+.3*pace+.25*unit((r.size-1)/2))
    // A repeated finger, a change in direction during a run, or playing
    // around a held key. Mirroring a whole passage preserves these tests.
    const turn=quick && priorGap<=beat+45 && r.size===1 && previous.size===1 && before.size===1 &&
      (lane(r)-lane(previous))*(lane(previous)-lane(before))<0
    if(r.fingerGap<=400 || turn || r.underHold)
      record(technique,quality,.45+.3*pace+.15*unit((500-r.fingerGap)/300)+(r.underHold?.1:0))
  }
  const axes=sums.map((sum,i)=>samples[i]>=3?{value:round(100*sum/samples[i]),samples:samples[i]}:null)
  axes[precision]={value:round(stats.accuracy*100),samples:stats.total}
  const {score,accuracy,fullCombo}=stats
  return normalize({song,weapon,score,accuracy,fullCombo,axes})
}

function normalize(mark) {
  if(!mark || typeof mark!=='object')return null
  const {song,weapon,score,accuracy,fullCombo,axes}=mark
  const shape=counts[part(song,weapon)]
  if(!shape || !Array.isArray(axes) || axes.length!==8 || typeof fullCombo!=='boolean' ||
     !Number.isFinite(accuracy) || accuracy<0 || accuracy>1 || score!==round(accuracy*1e6) ||
     (accuracy===1 && !fullCombo) || (fullCombo && accuracy<.5))return null
  const [heads,tails,pairs]=shape,total=heads+tails
  if(axes[precision]?.value!==round(accuracy*100) || axes[precision].samples!==total)return null
  const clean=[]
  for(let i=0;i<8;i++){
    const a=axes[i]
    if(i===holds || i===chords){
      const n=i===holds?tails:pairs
      if(n<3 ? a!==null : a?.samples!==n)return null
    }else if(a===null)return null
    if(a===null)clean.push(null)
    else if(!integer(a?.value,0,100) || !integer(a.samples,3,i===precision?total:heads))return null
    else clean.push({value:a.value,samples:a.samples})
  }
  return {song,weapon,score,accuracy,fullCombo,axes:clean}
}

const better=(a,b)=>!b || a.accuracy>b.accuracy || a.accuracy===b.accuracy && a.fullCombo&&!b.fullCombo
export function improve(existing,mark) {
  const slots=Array(counts.length)
  function keep(candidate) {
    const item=normalize(candidate)
    if(!item)return
    const slot=part(item.song,item.weapon)
    if(better(item,slots[slot]))slots[slot]=item
  }
  if(Array.isArray(existing))for(const item of existing)keep(item)
  keep(mark)
  return slots.filter(Boolean)
}

// Equal weight per song. A third weapon on the easy encounter cannot
// overwhelm the evidence of a second, more demanding song.
export function sections(marks) {
  const records=improve(marks)
  return ['all',...weapons].map(id=>{
    const parts=id==='all'?records:records.filter(m=>m.weapon===id)
    const groups=songs.map(song=>parts.filter(m=>m.song===song)).filter(group=>group.length)
    let best=null
    for(const {axes,...item} of parts)if(better(item,best))best=item
    const axes=Array.from({length:8},(_,i)=>{
      let count=0,samples=0,sum=0
      for(const group of groups){
        const axis=group.map(m=>m.axes[i]).filter(Boolean)
        if(!axis.length)continue
        count++
        let songTotal=0
        for(const mark of axis){samples+=mark.samples;songTotal+=mark.value}
        sum+=songTotal/axis.length
      }
      return count?{value:round(sum/count),songs:count,samples}:null
    })
    return {id,axes,songs:groups.length,marks:parts.length,best}
  })
}
