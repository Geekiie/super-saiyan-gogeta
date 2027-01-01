// Each world module loads from its own Blob URL. Keep the registry import-free
// so room workers can use the same identity and selection rules as the player.
export const opening=Object.freeze({
  id:'bellhart',version:1,name:'The Bellhart',zone:'dunlin',landmark:'causeway',
  title:'A Bell Beneath the Reeds',keys:4,weapon:'longsword',duration:66000,finalImpact:55034,
  chartModule:'haven/bellhart.js',music:'haven/music/bellhart.json',
  fifth:'haven/bellhartFive.js',fifthChecksum:'a5aa0125',
  sprite:'haven/spriteBellhart.js',draw:'drawBellhart',
  terrain:'haven/dunlin.js',survey:'createDunlinTerrain',
  phraseStarts:Object.freeze([0,8024,12020,15959,24021,32009,35999,40003,48028,51995]),
  heads:Object.freeze({longsword:90,hammer:142,daggers:141}),
  releases:Object.freeze({longsword:6,hammer:0,daggers:0}),
  arranger:'haven/quantum.js',algorithmVersion:1,chartChecksum:'c3073243',
  // SHA-256 digests pin the score and both recording versions for the offline audit.
  sha256Chart:'ed98423513c882cfe7d7825c98cabd97f95ca294f3e8a74c20aaa6256b6993d2',
  sha256Wav:'369c597ddac12a27ef3452d71043abab220d28f70477c00cdf54ea526ec04ad9',
  sha256Ogg:'124d1ae6281a75dced90b58a2c1bff3dd680b980008fa32b1b94bf5ebca5f859'
})
export const windray=Object.freeze({
  id:'windray',version:1,name:'The Windray',zone:'latch',landmark:'windray',
  title:'A Net Full of Stars',keys:4,weapon:'longsword',duration:79000,finalImpact:69007,
  chartModule:'haven/windray.js',music:'haven/music/windray.json',
  sprite:'haven/spriteWindray.js',draw:'drawWindray',
  terrain:'haven/latchSurvey.js',survey:'createLatchTerrain',
  phraseStarts:Object.freeze([0,5996,11995,18011,24007,30002,36001,42005,48006,54003,59996,65992]),
  heads:Object.freeze({longsword:214,hammer:280,daggers:317}),
  releases:Object.freeze({longsword:6,hammer:0,daggers:0}),
  arranger:'haven/quantum.js',algorithmVersion:1,chartChecksum:'b4843899',
  sha256Chart:'d9ea2c1ab8f4c8a66434eedcf4cc5e31ccd99747f4b589b4a7c26c3173ebe1b9',
  sha256Wav:'7f88bd502d6043ca004540fada5661afb98d5cb01c5f26a35488d6a06f92c009',
  sha256Ogg:'78520718a848152f9995f362296758944fd95b9fb7d8e2a7923cd73613c5b252'
})
export const dredger=Object.freeze({
  id:'dredger',version:1,name:'The Dredger',zone:'drum',landmark:'dredger',
  title:'When the River Held Its Breath',keys:4,weapon:'longsword',duration:129000,finalImpact:119999,
  chartModule:'haven/dredger.js',music:'haven/music/dredger.json',
  sprite:'haven/spriteDredger.js',draw:'drawDredger',
  terrain:'haven/drum.js',survey:'createDrumTerrain',
  phraseStarts:Object.freeze([0,6675,13336,20002,26668,33334,40001,46669,53344,60025,66684,73314,
    80018,86680,93232,100001,106694,113333]),
  heads:Object.freeze({longsword:408,hammer:529,daggers:535}),
  releases:Object.freeze({longsword:14,hammer:0,daggers:1}),
  arranger:'haven/quantum.js',algorithmVersion:1,chartChecksum:'a3103deb',
  sha256Chart:'65a9b846eaf60b91274497f65b948938d92fceaa510681f39334b37b659d3468',
  sha256Wav:'49fbdc462094a054f69267075c6f029bd24d3f90467a9471ab19d6efa243766c',
  sha256Ogg:'61b23241b3801b8578ce8fb8bb1f22fdd192b7a17e40f4487fa3499b823bc1cf'
})
export const encounters=Object.freeze([opening,windray,dredger])
export function encounter(id,version) {
  return encounters.find(entry=>entry.id===id && entry.version===version)
}

// The server uses this narrow selection to rebuild a trusted chart. It never
// plays or judges a notes array supplied over the network.
export function selection(chart,entry=opening) {
  if (!entry || !chart || chart.local || chart.tutorial || chart.modifiers!=null ||
      chart.generatorVersion!=null || chart.id!==entry.id || chart.version!==entry.version ||
      chart.duration!==entry.duration || chart.keys!==entry.keys && !(chart.keys===5 && entry.fifth)) return
  const {weapon=entry.weapon,seed=null,algorithmVersion=null}=chart
  if (typeof weapon!=='string' || !Object.hasOwn(entry.heads,weapon)) return
  if (seed===null) {
    if (weapon!==entry.weapon || algorithmVersion!==null || chart.practice) return
  } else if (!entry.arranger || algorithmVersion!==entry.algorithmVersion ||
             !Number.isInteger(seed) || seed<0 || seed>0xffffffff) return
  return {weapon,seed,...(chart.keys===5&&{keys:5})}
}

// Structural check shared by authored scores and complete generated variants.
// A section or an imported file may have the same title and a valid note list.
export function validateChart(chart,entry=opening) {
  const check=(ok,reason)=>{if (!ok) throw new RangeError((entry?.id??'Unknown encounter')+' · '+reason)}
  const picked=selection(chart,entry)
  check(picked && chart.weapon===picked.weapon && chart.title===entry.title &&
    chart.finalImpact===entry.finalImpact && (chart.practice??false)===(picked.seed!==null),
    'Unexpected campaign chart or version')
  const {notes,phrases,weapon,keys}=chart
  check(Array.isArray(notes) && notes.length===entry.heads[weapon],'Unexpected note count for '+weapon)
  check(Array.isArray(phrases) && phrases.length===entry.phraseStarts.length,'Unexpected phrase count')
  let index=0,last=-1,impact=0,releases=0
  const occupied=Array(keys).fill(-1)
  for (const [i,p] of phrases.entries()) {
    const until=entry.phraseStarts[i+1]??entry.duration
    check(p?.start===entry.phraseStarts[i] && p.first===index && Number.isInteger(p.count) &&
      p.count>0 && index+p.count<=notes.length && typeof p.name==='string' && p.name.trim() &&
      typeof p.voice==='string' && p.voice.trim(),'Invalid phrase '+(i+1))
    let allDefense=true
    for (const end=index+p.count;index<end;index++) {
      const n=notes[index]
      check(Number.isInteger(n?.lane) && n.lane>=0 && n.lane<keys && Number.isFinite(n.time) &&
        n.time>=p.start && n.time<until && n.time>=last && typeof (n.defense??false)==='boolean' &&
        Math.round(n.time*1000)>occupied[n.lane] &&
        (n.end==null || Number.isFinite(n.end) && Math.round(n.end*1000)>Math.round(n.time*1000)),
        'Invalid note '+(index+1)+' in phrase '+(i+1))
      last=n.time
      occupied[n.lane]=Math.round((n.end??n.time)*1000)
      impact=Math.max(impact,n.end??n.time)
      if (n.end!=null) releases++
      allDefense &&= !!n.defense
    }
    check((p.defense??false)===allDefense,'Inconsistent defense for phrase '+(i+1))
  }
  check(index===notes.length && impact===entry.finalImpact && releases===entry.releases[weapon],
    'Incomplete phrases, final impact or release count')
  if(keys===5)check(occupied.every(t=>t>0),'A five-key part must use each lane')
  return chart
}

// A stale Blob after a content update must not give an authored record a
// different timing identity. The replay checksum is only a consistency check.
export function campaignChart(modules,entry=opening) {
  const chart=validateChart(modules[entry.chartModule]?.chart,entry)
  if (chart.seed!=null || modules['haven/timing.js'].chartInfo(chart).chartChecksum!==entry.chartChecksum)
    throw new RangeError(entry.id+' · The installed score does not match its chart version')
  return chart
}

// A seeded weapon carries chart.practice to exclude it from the standard
// leaderboard. The enclosing plan distinguishes an actual rehearsal.
// Pass modules at the client boundary to also check the exact installed score.
export function campaignPlan(plan,entry=opening,modules) {
  if (!plan || plan.practice || plan.pans || plan.replay || plan.local || plan.lesson ||
      plan.start || plan.end || plan.loop) return
  try {
    const chart=validateChart(plan.chart,entry)
    const {id,version,keys,duration,weapon,seed,algorithmVersion}=chart
    if (modules) {
      const base=campaignChart(modules,entry)
      const part=seed==null ? base : modules[entry.arranger].arrange(base,{weapon,seed})
      const expected=keys===5 ? modules[entry.fifth].arrangeFive(part) : part
      if(keys===5 && seed==null && modules['haven/timing.js'].chartInfo(expected).chartChecksum!==entry.fifthChecksum)return
      if (expected.algorithmVersion!==algorithmVersion || expected.staminaRatio!==chart.staminaRatio) return
      if (expected!==chart) {
        const differs=(a,b,keys)=>a.some((row,i)=>keys.some(key=>row[key]!==b[i]?.[key]))
        if (differs(chart.notes,expected.notes,['lane','time','end','defense']) ||
            differs(chart.phrases,expected.phrases,['name','voice','variant'])) return
      }
    }
    return {id,version,keys,duration,weapon,seed,algorithmVersion}
  } catch { return }
}
