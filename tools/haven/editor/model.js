// Pure authoring model. Time is always in song milliseconds. Snap touches
// only the edited object so measured microtiming survives an edit round trip.
export const clamp = (n,lo,hi) => Math.max(lo,Math.min(hi,n))
export const order = (a,b) => a.time-b.time || a.lane-b.lane
export const format = (t,ms=true) => {
  const a = Math.round(Math.abs(t))
  return (t<0?'−':'')+Math.floor(a/60000)+':'+String(Math.floor(a/1000)%60).padStart(2,'0')+
    (ms?'.'+String(a%1000).padStart(3,'0'):'')
}
const check = (ok,message) => { if (!ok) throw new Error(message) }
const label = value => typeof value==='string' && value.length<=160
const timing = (time,duration) => Number.isFinite(time) && time>=0 && time<=duration

// A draft's title and version may change. A local file with the same title
// or a different time base must still supply its own audio.
export function recordingFor(chart,catalog) {
  // The trial keeps its rehearsal flag even after an edit to lane count.
  if (!chart.local) return catalog.find(song=>song.id===chart.id && song.duration===chart.duration &&
    (!song.part || song.practice===chart.practice))
}
export async function recordingBytes(song,file) {
  const error='The recording does not match '+song.title+'. Refresh the editor and try again.'
  check(file?.title===song.title && file.version===song.version && file.duration===song.duration &&
    file.sha256Wav===song.sha256Wav && typeof file.ogg==='string',error)
  const bytes=Uint8Array.from(atob(file.ogg),c=>c.charCodeAt(0))
  const hash=await crypto.subtle.digest('SHA-256',bytes)
  check(Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')===song.sha256Ogg,error)
  return bytes.buffer
}

export function validate(chart) {
  check(chart && typeof chart==='object','Open a Rhythm Haven chart JSON.')
  const {keys,duration,notes,phrases,tempoMap} = chart
  check(label(chart.id) && chart.id.length && label(chart.title) && chart.title.trim(),'Add an id and song title.')
  for (const key of ['weapon','artist','difficulty']) check(chart[key]===undefined || label(chart[key]),'Use a short '+key+' name.')
  const ratio=chart.staminaRatio??.8
  check(Number.isFinite(ratio) && ratio>=.5 && ratio<=1,'Stamina ratio must be between 0.5 and 1.')
  check(Number.isSafeInteger(chart.version) && chart.version>0,'Versions start at 1.')
  check(Number.isInteger(keys) && keys>=4 && keys<=7,'Choose four to seven lanes.')
  check(Number.isFinite(duration) && duration>0 && duration<=1800000,'Choose a song up to 30 minutes long.')
  check(Array.isArray(notes) && notes.length<=50000,'Use an array with at most 50,000 notes.')
  const last = Array(keys).fill(-1)
  let previous = -1
  for (const [i,n] of notes.entries()) {
    check(n && Number.isInteger(n.lane) && n.lane>=0 && n.lane<keys,'Move note '+(i+1)+' into the available lanes.')
    check(timing(n.time,duration) && n.time>=previous,'Keep notes in ascending order within the recording.')
    check(n.end===undefined || (timing(n.end,duration) && n.end>n.time),'Release each hold after the head and within the recording.')
    check(n.defense===undefined || typeof n.defense==='boolean','Defense must be true or false.')
    check(n.layer===undefined || label(n.layer),'Use a short instrument name.')
    check(Math.round(n.time*1000)>last[n.lane],'Overlap in lane '+(n.lane+1)+' at '+format(n.time)+'. Leave a gap after releases.')
    check(n.end===undefined || Math.round(n.end*1000)>Math.round(n.time*1000),'This hold is shorter than one microsecond.')
    last[n.lane] = Math.round((n.end ?? n.time)*1000)
    previous = n.time
  }
  check(Array.isArray(tempoMap) && tempoMap.length>0 && tempoMap.length<=20000,'Add at least one tempo point.')
  previous = -Infinity
  for (const p of tempoMap) {
    check(p && Number.isFinite(p.time) && p.time>previous && p.time<duration && p.time>=-1800000,'Keep tempo points distinct and in order.')
    check(Number.isFinite(p.bpm) && p.bpm>=10 && p.bpm<=1000,'Use a tempo from 10 to 1,000 BPM.')
    check(Number.isInteger(p.meter) && p.meter>=1 && p.meter<=32,'Choose 1 to 32 beats per bar.')
    previous = p.time
  }
  check(Array.isArray(phrases) && phrases.length>0 && phrases.length<=5000,'Add at least one phrase.')
  previous = -1
  for (const p of phrases) {
    check(p && timing(p.start,duration) && p.start<duration && p.start>previous,'Keep phrases in order within the recording.')
    check(label(p.name) && label(p.voice),'Use short names for phrases and instruments.')
    previous = p.start
  }
  check(phrases[0].start===0,'Start the first phrase at zero.')
}

// Rebuild derived indices exactly once per accepted edit, never per frame.
export function normalize(source) {
  const chart = structuredClone(source)
  check(chart && typeof chart==='object' && !Array.isArray(chart),'Open a Rhythm Haven chart JSON.')
  if (!chart.tempoMap?.length) chart.tempoMap = [{time:chart.offset??0,bpm:chart.bpm??120,meter:4}]
  if (!chart.phrases?.length) chart.phrases = [{start:0,name:'Opening',voice:'Ensemble'}]
  // Imported mania practice sections have no instrument annotation.
  if (Array.isArray(chart.phrases)) for (const p of chart.phrases) {
    if (p && typeof p==='object') p.voice??='Ensemble'
  }
  validate(chart)
  const {notes,tempoMap,phrases} = chart
  chart.notes.sort(order)
  for (const p of tempoMap) Object.assign(p,{beatLength:60000/p.bpm,inherited:false})
  Object.assign(chart,{bpm:tempoMap[0].bpm,beatMs:tempoMap[0].beatLength,offset:tempoMap[0].time})
  if (Array.isArray(chart.timingPoints)) chart.timingPoints = [
    ...chart.timingPoints.filter(p=>p?.inherited),...tempoMap
  ].sort((a,b)=>a.time-b.time)
  let first = 0, impact = 0
  for (const [i,p] of phrases.entries()) {
    p.first = first
    let allDefense = true
    while (first<notes.length && notes[first].time<(phrases[i+1]?.start ?? Infinity)) {
      const n = notes[first++]
      impact = Math.max(impact,n.end??n.time)
      allDefense &&= !!n.defense
    }
    p.count = first-p.first
    p.defense = p.count>0 && allDefense
  }
  chart.finalImpact = impact
  return chart
}

export function atTime(list,t,field='time') {
  let lo=0,hi=list.length
  while (lo<hi) {
    const mid = (lo+hi)>>>1
    if (list[mid][field]<=t) lo=mid+1
    else hi=mid
  }
  return Math.max(0,lo-1)
}
export function span(chart,i) {
  return [chart.phrases[i].start,chart.phrases[i+1]?.start??chart.duration]
}

export function snap(chart,t,division) {
  t=clamp(t,0,chart.duration)
  if (!division) return Math.round(t)
  const i = atTime(chart.tempoMap,t), p = chart.tempoMap[i]
  const step = p.beatLength/division
  const v = p.time+Math.round((t-p.time)/step)*step
  const next = chart.tempoMap[i+1]?.time ?? chart.duration
  return Math.round(clamp(next-t<Math.abs(v-t)?next:v,0,next))
}
export function grid(chart,start,end,division=1) {
  const lines=[]
  for (let i=atTime(chart.tempoMap,start);i<chart.tempoMap.length;i++) {
    const p = chart.tempoMap[i], next = chart.tempoMap[i+1]?.time ?? Infinity
    if (i && p.time>end) break
    const step = p.beatLength/(division||1)
    // Only the first point can extrapolate backwards into a pickup.
    const begin=Math.ceil((start-p.time)/step)
    for (let j=i?Math.max(begin,0):begin;;j++) {
      const t=p.time+j*step
      if (t>end || t>=next) break
      lines.push({t,beat:j%(division||1)===0,bar:j%((division||1)*p.meter)===0,change:j===0})
    }
  }
  return lines
}

// Brush pitch follows the pointer's lane, then reflects at each edge.
// One transaction represents the whole gesture, including chords and holds.
export function paint(chart,{lane,from,to=from,tool='tap',division=2,defense=false,layer}) {
  const note = (time,lane)=>({time,lane,defense,...(layer?{layer}:{})})
  const a=Math.min(from,to), b=Math.max(from,to)
  if (tool==='hold' || tool==='tap') return [{...note(a,lane),...(a<b?{end:b}:{})}]
  if (tool==='chord') return [note(a,lane),note(a,(lane+Math.ceil(chart.keys/2))%chart.keys)]
  const ticks = grid(chart,a+.5,b+.5,division||2)
  const times=[a,...ticks.map(l=>Math.round(l.t))]
  const edge=chart.keys-1, sign=lane===edge?-1:1
  return times.map((time,i)=>{
    const next = (lane+i*sign+edge*2)%(edge*2)
    return note(time,tool==='trill'?lane+(i%2)*sign:next>edge?2*edge-next:next)
  })
}

export function describe(chart) {
  const counts=Array(chart.keys).fill(0), peaks=counts.slice(), last=counts.slice().fill(-Infinity)
  const warnings=[], actions=[]
  let holds=0, defense=0, chord=0, widest=0, rushes=0, tight=0
  for (const [i,n] of chart.notes.entries()) {
    counts[n.lane]++
    const gap = n.time-last[n.lane]
    if (gap<105) rushes++
    if (n.end!==undefined) {
      holds++
      if (n.end-n.time<90) tight++
      actions.push(n.end)
    }
    if (n.defense) defense++
    last[n.lane]=n.end??n.time
    actions.push(n.time)
    chord=chart.notes[i-1]?.time===n.time?chord+1:1
    widest=Math.max(widest,chord)
  }
  if (!actions.length) warnings.push('Place a note to start playtesting.')
  if (rushes) warnings.push(rushes+' same-lane gaps below 105 ms.')
  if (tight) warnings.push(tight+' holds shorter than 90 ms.')
  actions.sort((a,b)=>a-b)
  let peak=0,start=0
  for (let i=0;i<actions.length;i++) {
    while (actions[start]<=actions[i]-1000) start++
    peak=Math.max(peak,i+1-start)
  }
  const recent=Array.from(counts,()=>[])
  for (const n of chart.notes) {
    const r=recent[n.lane]
    r.push(n.time)
    while (r[0]<=n.time-1000) r.shift()
    peaks[n.lane]=Math.max(peaks[n.lane],r.length)
  }
  return {counts,peaks,warnings,peak,widest,holds,defense,actions:actions.length}
}

export function history(initial) {
  let stack=[normalize(initial)], cursor=0
  const limit=Math.max(3,Math.min(100,Math.floor(1000000/(1+initial.notes.length))))
  return {
    get chart(){return stack[cursor]},
    get canUndo(){return cursor>0},
    get canRedo(){return cursor<stack.length-1},
    undo(){if(cursor>0) cursor--},
    redo(){if(cursor+1<stack.length) cursor++},
    change(edit){
      const draft=structuredClone(stack[cursor])
      edit(draft)
      draft.notes.sort(order)
      const next=normalize(draft)
      stack.splice(cursor+1,Infinity,next)
      if(stack.length>limit) stack.shift()
      cursor=stack.length-1
      return next
    }
  }
}
