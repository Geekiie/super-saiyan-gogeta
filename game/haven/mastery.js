// A codex grade is the best personal showing for this creature across all
// official weapons. It is independent of a ranked high score, award or level.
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

// The editor and the rolled duelling arrangements both set chart.practice.
// Only the attempt owner can distinguish a rehearsal from a complete duel.
function eligible(chart,stats) {
  if (chart?.id!=='bellhart' || chart.version!==1 || chart.keys!==4 ||
    chart.local || chart.tutorial || chart.modifiers!=null || chart.phrases?.length!==10 ||
    chart.duration!==66000 || chart.finalImpact!==55034 || !Array.isArray(chart.notes)) return false
  const {weapon,seed}=chart
  if (seed==null) {
    if (chart.practice || weapon!=='longsword') return false
  } else if (chart.algorithmVersion!==1 || !Number.isInteger(seed) || seed<0 || seed>0xffffffff) return false
  const heads=weapon==='longsword'?90:weapon==='hammer'?142:weapon==='daggers'?141:0
  const edges=weapon==='longsword'?96:heads
  if (!heads || chart.notes.length!==heads || stats?.total!==edges || stats.judged!==edges) return false
  const {score,accuracy,fullCombo,hp,stamina}=stats
  return [accuracy,hp,stamina].every(Number.isFinite) &&
    hp>=0 && hp<=100 && stamina>=0 && stamina<=100 &&
    accuracy>=0 && accuracy<=1 && typeof fullCombo==='boolean' &&
    Number.isInteger(score) && score===Math.round(accuracy*1e6) && (accuracy<1 || fullCombo)
}

export function advance(saved,{stats,chart,practice=false,replay=false}={}) {
  if (practice || replay || !eligible(chart,stats)) return saved
  const {score,accuracy,fullCombo,hp,stamina}=stats
  const cleared=hp>0 && stamina===0
  const grade=thresholds.findLastIndex(min=>accuracy>=min)
  const earned=cleared?grade:Math.min(grade,grades.indexOf('C'))
  const highest=Math.max(earned,grades.indexOf(saved?.mastery))
  const previous=saved?.best
  const improved=!previous || score>previous.score ||
    (score===previous.score && (accuracy>previous.accuracy ||
      (accuracy===previous.accuracy && fullCombo && !previous.fullCombo)))
  const best=improved?{score,accuracy,fullCombo,weapon:chart.weapon}:{...previous}
  const clears=(saved?.clears??0)+(cleared?1:0)
  const fullComboClear=storyFacts(saved).crossing || (cleared && fullCombo)
  return {seen:true,clears,fullComboClear,mastery:grades[highest],best}
}
