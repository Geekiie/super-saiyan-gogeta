// A codex grade is the best personal showing for this creature across all
// official weapons and key counts. It is independent of a ranked high score,
// award or level.
// Call only once per completed attempt, using the trusted chart and the
// judge's own result. This reducer neither authenticates nor stores inputs.
export const grades=Object.freeze(['F','D','C','B','A','S','SS','SS+'])
export const thresholds=Object.freeze([0,.60,.70,.80,.90,.95,.98,1])

// A best performance can be a full combo that left stamina on the hart.
// Before clear history included the combo flag, only SS+ proved both
// conditions happened in one duel. Read older records without rewriting them.
export function storyFacts(record) {
  const freed=Number.isSafeInteger(record?.clears) && record.clears>0
  return {freed,crossing:freed && (record.fullComboClear===true || record.mastery==='SS+')}
}

// Preserve the original two-argument API during a hot install. The game
// and character Worker supply a catalog entry for each new encounter.
const firstEdition={
  id:'bellhart',version:1,keys:4,fifth:'haven/bellhartFive.js',duration:66000,finalImpact:55034,weapon:'longsword',
  phraseCount:10,algorithmVersion:1,heads:{longsword:90,hammer:142,daggers:141},
  releases:{longsword:6,hammer:0,daggers:0}
}

// The editor and the rolled duelling arrangements both set chart.practice.
// Only the attempt owner can distinguish a rehearsal from a complete duel.
function eligible(chart,stats,entry) {
  if (!entry || !chart || chart.id!==entry.id || chart.version!==entry.version ||
    chart.local || chart.tutorial || chart.modifiers!=null || !Array.isArray(chart.phrases) ||
    chart.phrases.length!==(entry.phraseStarts?.length??entry.phraseCount) ||
    chart.duration!==entry.duration || chart.finalImpact!==entry.finalImpact || !Array.isArray(chart.notes)) return false
  if (chart.keys!==entry.keys && !(entry.fifth && chart.keys===5 && chart.notes.some(n=>n?.lane===4))) return false
  const {weapon,seed}=chart
  if (seed==null) {
    if (chart.practice || weapon!==entry.weapon || chart.algorithmVersion!=null) return false
  } else if (chart.algorithmVersion!==entry.algorithmVersion || !Number.isInteger(seed) || seed<0 || seed>0xffffffff) return false
  if (!Object.hasOwn(entry.heads,weapon)) return false
  const heads=entry.heads[weapon],edges=heads+entry.releases[weapon]
  if (!heads || chart.notes.length!==heads || stats?.total!==edges || stats.judged!==edges) return false
  const {score,accuracy,fullCombo,hp,stamina}=stats
  return [accuracy,hp,stamina].every(Number.isFinite) &&
    hp>=0 && hp<=100 && stamina>=0 && stamina<=100 &&
    accuracy>=0 && accuracy<=1 && typeof fullCombo==='boolean' &&
    Number.isInteger(score) && score===Math.round(accuracy*1e6) && (accuracy<1 || fullCombo)
}

const currentHart={...firstEdition,version:2,finalImpact:55012}
export function advance(saved,{stats,chart,practice=false,replay=false}={},entry=chart?.version===2?currentHart:firstEdition) {
  if (practice || replay || !eligible(chart,stats,entry)) return saved
  const {score,accuracy,fullCombo,hp,stamina}=stats
  const cleared=hp>0 && stamina===0
  const grade=thresholds.findLastIndex(min=>accuracy>=min)
  const earned=cleared?grade:Math.min(grade,grades.indexOf('C'))
  const highest=Math.max(earned,grades.indexOf(saved?.mastery))
  const previous=saved?.best
  const improved=!previous || score>previous.score ||
    (score===previous.score && (accuracy>previous.accuracy ||
      (accuracy===previous.accuracy && fullCombo && !previous.fullCombo)))
  // Older saves have no key count. Leave their four-key shape intact.
  const best=improved?{score,accuracy,fullCombo,weapon:chart.weapon,...(chart.keys===5&&{keys:5})}:{...previous}
  const clears=(saved?.clears??0)+(cleared?1:0)
  const fullComboClear=storyFacts(saved).crossing || (cleared && fullCombo)
  return {seen:true,clears,fullComboClear,mastery:grades[highest],best}
}
