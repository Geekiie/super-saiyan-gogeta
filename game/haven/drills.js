// A drill quotes a passage of the keeper's own arrangement. The seed, music
// clock, lane choices and phrasing have already been resolved before this step.
const lessons={
  bell:['Center bell','Let your thumb ring the bell. Keep two fingers ready on each side.'],
  sustain:['Split hands','Keep one key down as you tap the other notes. Lift at the tail.'],
  holds:['Hold and lift','Press on the first accent. Lift as the tail touches the line.'],
  repeat:['Repeated strikes','Lift just clear of the key between quick strikes on the same lane.'],
  chord:['Chord landings','When notes line up side by side, press their keys on the same beat.'],
  guard:['Guard changes','Watch the shield and sword. Keep the beat through the change.'],
  stairs:['Staircases','Follow the steps one lane at a time. Keep each finger over its key.'],
  burst:['Quick runs','Hear the first beat of the run. Keep the taps light and even.'],
}

// Full seeded arrangements are marked practice to exclude them from ranked
// records. Recognize them separately from excerpts and imported arrangements.
function eligible(c,catalog) {
  if (!c || c.local || c.tutorial || c.drill || c.modifiers!=null || (c.version!==1&&!(c.id==='bellhart'&&c.version===2)) ||
      !Array.isArray(c.notes) || !Array.isArray(c.phrases) || !c.phrases.length ||
      (c.keys!==4 && !(c.keys===5 && c.id==='bellhart'))) return false
  if(catalog){
    const entry=catalog.encounter(c.id,c.version)
    if(!entry || !(c.beatMs>0))return false
    try{return !!catalog.validateChart(c,entry)}catch{return false}
  }
  // A standalone pixel or editor preview may not carry the entire registry.
  const song=['bellhart','windray','dredger'].indexOf(c.id)
  const part=['longsword','hammer','daggers'].indexOf(c.weapon)
  if (song<0 || part<0 || c.duration!==[66000,79000,129000][song] ||
      c.finalImpact!==[c.version===2?55012:55034,69007,119999][song] || c.notes.at(-1)?.time!==c.finalImpact ||
      c.notes.length!==[[90,142,141],[214,280,317],[408,529,535]][song][part] ||
      c.phrases.length!==[10,12,18][song] || c.phrases[0]?.start!==0 || !(c.beatMs>0) ||
      c.notes.some(n=>!Number.isFinite(n?.time) || !Number.isInteger(n.lane) || n.lane<0 || n.lane>=c.keys) ||
      c.phrases.some(p=>!Number.isFinite(p?.start))) return false
  return c.seed==null ? part===0 && !c.practice && c.algorithmVersion==null :
    Number.isInteger(c.seed) && c.seed>=0 && c.seed<=0xffffffff &&
      c.algorithmVersion===1 && c.practice===true
}

// Group by attack time before testing patterns. An open jump is one chord,
// even when three fingers play it. Never count its members as a fast run.
function rows(notes) {
  const groups=[]
  for(let i=0;i<notes.length;i++){
    const {time,lane,end,defense}=notes[i]
    if(groups.at(-1)?.time!==time)groups.push({time,defense,first:i,last:i,lane,end})
    else groups.at(-1).last=i
  }
  return groups
}

function scan(chart,events,catalog){
  if(!eligible(chart,catalog))return []
  const {notes,beatMs,phrases}=chart
  const grades=new Map()
  // A missed hold head accounts for the whole note. An early release is
  // a different problem from missing the press on that same key.
  for(const e of events??[]){
    if(!Number.isInteger(e?.index))continue
    const n=notes[e.index]
    if(!n || (e.lane!=null && e.lane!==n.lane))continue
    const tail=e.phase==='release'
    const target=tail?n.end:n.time
    if(target==null || (e.target!=null && e.target!==target))continue
    const loss=e.grade==='miss'?10:e.grade==='good'?4:e.grade==='great'?1:0
    if(loss)grades.set(e.index*2+Number(tail),loss)
  }
  const best=new Map()
  const groups=rows(notes)
  function passage(start,stop,change){
    // Enclose the whole phrase. For guard changes the cut can be inside a
    // phrase, so move either boundary outward past crossing holds and chords.
    let a=groups.findIndex(r=>r.time>=start),b=groups.findLastIndex(r=>r.time<stop)
    if(a<0 || b<a)return
    for(let i=a-1;i>=0;i--){
      const row=groups[i]
      for(let k=row.first;k<=row.last;k++)if(notes[k].end>=groups[a].time)a=i
    }
    const first=groups[a].first
    let lastTime=groups[b].time
    for(let i=first;i<=groups[b].last;i++) {
      lastTime=Math.max(lastTime,notes[i].end??notes[i].time)
      while(groups[b+1]?.time<=lastTime)b++
    }
    const end=Math.min(chart.duration,lastTime+650)
    start=Math.max(0,Math.min(start,groups[a].time,end-5000))
    const patterns=new Map()
    function mark(id,from,to=from,tail=false){
      let p=patterns.get(id)
      if(!p)patterns.set(id,p={count:0,loss:0,seen:new Set()})
      p.count++
      if(!events)return
      for(let i=from;i<=to;i++){
        if(p.seen.has(i))continue
        p.seen.add(i)
        p.loss+=grades.get(i*2)??0
        if(tail)p.loss+=grades.get(i*2+1)??0
      }
    }
    if(change!=null){
      // Only errors adjacent to the transition justify this recommendation.
      const pivot=groups.findIndex(r=>r.time>=change)
      if(pivot<=a || pivot>b || groups[pivot].defense===groups[pivot-1].defense)return
      mark('guard',groups[pivot-1].first,groups[Math.min(b,pivot+1)].last)
    }else{
      let quick=a,steps=a,direction=0
      for(let i=a;i<=b;i++){
        const r=groups[i],prev=groups[i-1],next=groups[i+1]
        if(r.last>r.first)mark('chord',r.first,r.last)
        let repeated=false
        for(let j=r.first;j<=r.last;j++){
          const n=notes[j]
          if(chart.keys===5 && n.lane===2)mark('bell',j)
          if(n.end!=null){
            if(i<b && next.time<n.end){
              let k=i+1
              while(k<b && groups[k+1].time<n.end)k++
              mark('sustain',j,groups[k].last,true)
            }else mark('holds',j,j,true)
          }
          if(i>a && r.time-prev.time<beatMs*.75){
            for(let k=prev.first;k<=prev.last;k++){
              if(notes[k].lane===n.lane && notes[k].end==null)repeated=true
            }
          }
        }
        if(repeated)mark('repeat',r.first,r.last)
        const gap=i<b?next.time-r.time:Infinity
        const singles=i<b && r.first===r.last && next.first===next.last &&
          r.end==null && next.end==null && next.lane!==r.lane
        const slow=!singles || gap>beatMs*.65
        if(slow){
          if(i-quick>=3)mark('burst',groups[quick].first,r.last)
          quick=i+1
        }
        const dir=singles && Math.abs(next.lane-r.lane)===1 && gap<=beatMs*1.15?next.lane-r.lane:0
        if(!dir || dir!==direction){
          if(direction && i-steps>=2)mark('stairs',groups[steps].first,r.last)
          steps=dir?i:i+1
          direction=dir
        }
      }
    }
    for(const [id,p] of patterns){
      const score=events?p.loss:Math.min(p.count,6)
      if(events && score<2)continue
      if(best.has(id) && best.get(id).score>=score)continue
      const [name,tip]=lessons[id]
      const drill={id,name,tip,start,end,count:p.count,notes:notes.slice(first,groups[b].last+1)}
      best.set(id,{score,drill})
    }
  }
  for(const [i,p] of phrases.entries()){
    passage(p.start,phrases[i+1]?.start??chart.duration)
    if(i && p.defense!==phrases[i-1].defense)
      passage(p.start-3000,p.start+3000,p.start)
  }
  return Object.keys(lessons).filter(id=>best.has(id)).map(id=>best.get(id))
}

export function drills(chart,catalog) {
  return scan(chart,null,catalog).map(item=>item.drill)
}

export function recommend(chart,events,catalog) {
  if(!Array.isArray(events)||!events.length)return null
  return scan(chart,events,catalog).sort((a,b)=>b.score-a.score)[0]?.drill??null
}
