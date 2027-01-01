// Results consume the judgement log. Misses count against accuracy, even when
// they have no corresponding input, but never enter the timing histogram.
const step = 5
const radius = 25
const integer = new Intl.NumberFormat('en-US', { maximumFractionDigits:0 })
const decimal = new Intl.NumberFormat('en-US', { maximumFractionDigits:1 })
const signed = value => (value > 0 ? '+' : value < 0 ? '−' : '') + decimal.format(Math.abs(value))
const percent = value => (100 * value).toFixed(2) + '%'
const range = n => Array.from({length:n}, (_, i) => i)
const weaponName = weapon => weapon?.replace(/^./, c => c.toUpperCase())
const share = player => Number.isFinite(player.contribution)
  ? decimal.format(player.contribution*100)+'% of target' : ''

export function duetSummary(result) {
  if (!result) return null
  if (result.pending) return {outcome:'Duet', message:'Waiting for both performances to be verified…'}
  if (!result.verified) return {
    outcome:'Duet unverified',
    message:result.reason || 'Your individual performance is shown. No team result is available.'
  }
  const {personal,partner,stamina,synchronized,victory} = result
  return {
    outcome:victory ? 'Duet victory' : 'Duet defeat',
    message:`Server verified · ${integer.format(synchronized)} synchronized hit${synchronized===1?'':'s'} · ${stamina}% enemy stamina left`,
    partner:[weaponName(partner.weapon),integer.format(partner.score)+' points',percent(partner.accuracy),
      partner.hp+' HP',partner.fullCombo && 'Full combo'].filter(Boolean).join(' · '),
    personal:weaponName(personal.weapon),
    ownShare:share(personal), partnerShare:share(partner)
  }
}

// Resolve by head time, since a release can cross a phrase boundary. Practice
// clips retain song times but their note indices start again at zero.
export function practiceTarget(chart, events) {
  if (chart.tutorial || !chart.phrases?.length) return null
  const groups = chart.phrases.map(({start,name}) => ({start,name,misses:0,count:0}))
  for (const event of events) {
    const at = chart.notes[event.index].time
    const group = groups.findLast(g => g.start<=at)
    if (!group) continue
    group.count++
    if (event.grade==='miss') group.misses++
  }
  // Prefer the higher miss rate when two sections have as many misses.
  return groups.filter(g=>g.misses).sort((a,b)=>b.misses-a.misses || a.count-b.count || a.start-b.start)[0] ?? null
}

// The Hunter board awards a rank. The letter grade on this sheet still
// measures this performance, including a replay or a five-key rehearsal.
export function trialReport({chart,stats,events,won,replay,rehearsal}) {
  const outcome = rehearsal ? 'Bell rehearsal' : won ? 'Rank F · Trial passed' : 'Try again · Hunter trial'
  const mark = rehearsal ? 'bell' : won ? 'pass' : 'retry'
  const line = replay ? 'Replay · '+(rehearsal ? outcome : won ? 'Trial passed' : 'Try again') : outcome
  const misses = events.filter(e=>e.grade==='miss')
  let hint
  if (won && !rehearsal) {
    hint = replay ? 'Watch how you kept time through the last turn.' :
      'I’ll hang the brass bell. Pick five-key rehearsal at the Hunter board.'
  } else if (rehearsal && misses.some(e=>e.lane===2)) {
    hint = 'Find the bell in the middle lane. Keep two pans on either side.'
  } else if (!stats.hp) {
    hint = 'Catch the shield notes to protect your last few HP.'
  } else if (misses.some(e=>e.phase==='release')) {
    hint = 'Let each long note ring. Lift your finger when its tail reaches the line.'
  } else if (misses.length) {
    const target=practiceTarget(chart,events)
    hint = target ? 'Listen for “'+target.name+'.” Most slips came there.' :
      'Listen to the drum. Try tapping the beat with your heel.'
  } else if (stats.early>stats.late*1.5) {
    hint = 'You’re a little ahead. Wait for the notes to touch the line.'
  } else if (stats.late>stats.early*1.5) {
    hint = 'You’re a little behind. Read the next note while you strike this one.'
  } else {
    hint = won ? 'Five voices, right on time. I could hear that bell out on the quay.' :
      'Listen to the drum. Try tapping the beat with your heel.'
  }
  return {outcome:line,mark,hint}
}

export function analyzePerformance(keys, events) {
  const lanes = range(keys).map(() => ({points:0, weight:0, accuracy:null}))
  const bins = Array(radius*2 + 1).fill(0)
  let sum = 0, timed = 0, early = 0, late = 0, nearEarly = 0, nearLate = 0
  for (const e of events) {
    const lane = lanes[e.lane]
    // Keep integer tenths throughout, as the judge does for song accuracy.
    lane.points += Math.round(e.earned*10)
    lane.weight += e.weight
    if (e.grade === 'miss' || !Number.isFinite(e.delta)) continue
    const offset = Math.sign(e.delta) * Math.min(radius, Math.round(Math.abs(e.delta)/step))
    bins[radius + offset]++
    sum += e.delta
    timed++
    if (e.delta < 0) { early++; if (!offset) nearEarly++ }
    if (e.delta > 0) { late++; if (!offset) nearLate++ }
  }
  for (const l of lanes) if (l.weight) l.accuracy = l.points / (10*l.weight)
  return { lanes, bins, early, late, nearEarly, nearLate, exact:timed-early-late,
    timed, mean:timed ? sum/timed : null }
}

// The antlers, bell and leaves are mirrored around a graduated brass dial.
const antler = `<path fill="url(#brass)" d="M-11-76Q-30-80-40-94Q-33-89-24-87Q-49-104-38-122Q-42-108-30-99Q-32-108-23-116Q-34-96-10-87Q-22-89-30-95Q-24-85-11-82Z"/>
  <path fill="url(#brass)" d="M-4 80Q-90 77-94-9Q-86 73-4 78Z"/>
  <path fill="none" stroke="#ffe6a1" d="M-1 81Q-71 82-93 13"/>
  ${range(8).map(i => `<g transform="rotate(${9+i*10}) translate(0 82)">
    <path fill="url(#brass)" d="M0 0Q-7 11-22 10Q-16 1 0 0ZM-1-2Q-14 0-20-7Q-9-8-1-2Z"/>
    <path fill="none" stroke="#5e483b" stroke-width=".7" d="M-2 1l-17 8M-4-2l-13-4"/>
  </g>`).join('')}
  <path fill="none" d="M-8 81Q-17 97-49 96Q-31 105-8 90L-26 106Q-17 104-6 94" stroke="#dfb96d"/>`

const seal = `<svg viewBox="-120 -125 240 240" aria-hidden="true" class="seal">
  <defs>
    <linearGradient id="brass" x1="0" y1="0" x2=".33" y2="1">
      <stop stop-color="#f8e4b0"/><stop offset=".42" stop-color="#bc8e50"/>
      <stop offset=".76" stop-color="#ffe9ab"/><stop offset="1" stop-color="#ad713c"/>
    </linearGradient>
    <radialGradient id="enamel"><stop stop-color="#24455a"/><stop offset=".77" stop-color="#132b40"/><stop offset="1" stop-color="#071622"/></radialGradient>
  </defs>
  <g stroke="#eac98a" opacity=".5" fill="none">
    ${range(96).map(i => `<path transform="rotate(${3.75*i})" d="M0 72V${i%8===0 ? 107 : i%2===0 ? 90 : 80}" stroke-width="${i%8===0 ? 1.25 : .6}"/>`).join('')}
    <circle r="94" stroke-dasharray="1 5.15"/>
    <path d="M-116 0H116M0 98V111"/>
  </g>
  <g fill="#f3d993">
    ${[-1,1].map(side => `<g transform="scale(${side},1)"><path d="M-105-8L-102-2L-94 0L-102 2L-105 8L-108 2L-116 0L-108-2Z"/>
    <path d="M-76-83l2 6 6 2-6 2-2 6-2-6-6-2 6-2ZM-95-63l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/></g>`).join('')}
  </g>
  <g fill="none" stroke="url(#brass)">
    <circle r="75" fill="url(#enamel)" stroke-width="2"/>
    <circle r="71.5"/><circle r="64"/><circle r="60" stroke-width=".6" stroke-dasharray="1 3"/>
    ${range(24).map(i => `<path transform="rotate(${15*i})" d="M-7 67Q-4 63 0 67Q4 71 7 67Q4 63 0 67Q-4 71-7 67Z" stroke-width=".75"/>`).join('')}
  </g>
  <g>${antler}</g><g transform="scale(-1 1)">${antler}</g>
  <path d="M0-117l4 8-4 7-4-7ZM-4-98A5 5 0 0 1 4-98Q8-98 9-87Q10-82 14-80H-14Q-10-82-9-87Q-8-98-4-98ZM-14-77H14L11-74H-11ZM-4-72Q0-64 4-72ZM0 72L9 83L0 102L-9 83Z" fill="url(#brass)"/>
  <path d="M0 77L5 83L0 94L-5 83Z" fill="#4e96a4"/><path d="M0 77L1 83L-5 83Z" fill="#bffff8"/>
  <path d="M-6-85Q-5-95-2-95L-3-85Z" fill="#fff4cf"/>
  <text x="0" y="-35" text-anchor="middle" fill="#dfb96d" style="font:700 10px Barlow,sans-serif;letter-spacing:2px">GRADE</text>
  <text id="grade" x="0" y="1" fill="url(#brass)" text-anchor="middle" dominant-baseline="central"></text>
  <path d="M-23 41H-6L0 37L6 41H23M-6 41L0 45L6 41" stroke="#dfb96d" fill="none"/>
</svg>`

// A punched brass token. Each row of the frame runs from the port side
// to the centre peg. The inset die and the colour of the silk change.
const token = [
  '.......................i',
  '......................ifi',
  '.......ii............ifZd',
  '......iffi........iiiafda',
  '......idffi....iiiffffiZm',
  '......iafZfiiiiiZdddaciff',
  '.......iafZfiifdaiaiaadfZ',
  '........iafiiZdaiiicmmZZZ',
  '.........iifdaiaZZZnNNNmm',
  '........iZdaiaZZnmmMMMjji',
  '.......iZdaifZnmMMjjihhhh',
  '......iZdaifZmMMjihhhaaaa',
  '......idaiZnmMjihhabcdfZZ',
  '.....iZciZnmMjihabdfZaaii',
  '.....idafnmMjihabfZaijjjj',
  '....iZciZnMjihabfZijjjjjj',
  '....idaZnMjihabfZijjjjjjj',
  '....iafnmjihabfZijjjjjjjj',
  '....idZnMjihabZijjjjjjjjj',
  '...iZaZnmjihadfijjjjjjjjj',
  '..iffaZnMjihafijjjjjjjjjj',
  '.iZfdiZnMjihafijjjjjjjjjj',
  'ifZdaiZnmjihafijjjjjjjjjj',
  '.iadiidnmjihafijjjjjjjjjj',
  '..iaiadnMjihafijjjjjjjjjj',
  '...iZadnMjihadfijjjjjjjjj',
  '....iadnmjihabZijjjjjjjjj',
  '....iiaZmjihabfZijjjjjjjj',
  '....iaaZnMjihabfZijjjjjjj',
  '....iidiZnMjihabfZijjjjjj',
  '.....iaadnmMjihabfZaijjjj',
  '.....iadianmMjihabdfZaaii',
  '.....iZaiaZnmMjihhabcdfZZ',
  '....iffiiiaZnmMMjihhhaaaa',
  '...ifZiiZaiadZnmMMjjihhhh',
  '..ifZiifnmiiaaZZnmmMMMjji',
  '.ifZiidnNMjiiaiaZZZnNNNmm',
  '.idiifnNMjihhiaaiiicmmZZZ',
  '..iidnNMjihaadciaiaiaadfZ',
  '...ifnNMjihiadfZiiccaciff',
  '..idnNMjihadiiaaadZdadiZm',
  '..ifnMMjhadfi....iiiiafda',
  '.idnNMjhadfi.........ifZd',
  '.ifnNMjaaai...........ifi',
  '.idnMjiidi.............i',
  'idnMjhi.i',
  'iaMjhi',
  'iijhi',
  '..ii'
]
const dies = {
  pass: [
    '...............if',
    '..............iff',
    '.............iffZ',
    '............iffZd',
    '..i........iffZd',
    '.ifi......iffZd',
    'iffZi....iffZd',
    'iZffZi..iffZd',
    '.idffZiiffZd',
    '..idffZffZd',
    '...idfffZd',
    '....idZZd',
    '.....idd'
  ],
  retry: [
    '.......fffff',
    '......fZZZZZf',
    '..f..fZddddZZf',
    '..fZfZda...dZZf',
    '..ffZda.....dZZf',
    '..ffffZ......dZf',
    '..ZZZZZZ......df',
    '..dddaaa.......a',
    '..............df',
    '....a........dZf',
    '....Za......dZZf',
    '....dZa.....ZZd',
    '.....dZZdddZZd',
    '......dZZZZZd',
    '.......ddddd'
  ],
  bell: [
    '.......ffff',
    '.......Zaad',
    '......aZZZZa',
    '.....fffZZZdd',
    '....ffZddZZZda',
    '....fZffZZddda',
    '....fZfZZZddda',
    '....fZfZZZddda',
    '...fZZfZZZdddda',
    '...fddZZZdddaaa',
    '..fZZZZZZZZdZdda',
    '.fffffZZZZZZddddb',
    '.Zdddaaaaaaaaaddb',
    '......iZdda',
    '.......ddd'
  ]
}
const metals = {i:'#0a1021',a:'#52302b',b:'#975333',c:'#c5793d',d:'#eca14e',Z:'#ffd77b',f:'#fff7ca'}
const thread = {
  pass: {h:'#122038',j:'#11364b',M:'#1b6973',N:'#24a29a',m:'#49dac0',n:'#b1f8c4'},
  retry:{h:'#21162b',j:'#442033',M:'#782841',N:'#af4152',m:'#e75852',n:'#ffb176'},
  bell: {h:'#121935',j:'#242853',M:'#434792',N:'#5d65ba',m:'#79a8f5',n:'#b8e8ff'}
}
function stampToken(canvas,mark) {
  const g=canvas.getContext('2d')
  const ink={...metals,...thread[mark]}
  const put=(x,y,c)=>{
    if(c==='.')return
    g.fillStyle=ink[c]
    g.fillRect(x,y,1,1)
  }
  g.clearRect(0,0,49,49)
  token.forEach((line,y)=>[...line].forEach((c,x)=>{
    put(x,y,c)
    put(48-x,y,c)
  }))
  dies[mark].forEach((line,y)=>[...line].forEach((c,x)=>put((mark==='pass'?16:15)+x,(mark==='pass'?16:15)+y,c)))
}

const actionsList = [
  ['back', 'Back', 'M21 12H3M11 4l-8 8 8 8'],
  ['replay', 'Watch replay', 'M5 3v18l15-9z'],
  ['practice', 'Practice', 'M3 5l9 2 9-2v13l-9 2-9-2zM12 7v13'],
  ['retry', 'Retry', 'M4 10a8 8 0 1 1 1 6M4 4v6h6']
]

const labels = [
  ['perfect','Perfect'], ['great','Great'], ['good','Good'], ['miss','Miss']
]
const impact = [
  ['hp','HP left'], ['stamina','Stamina depleted'], ['damageDealt','Damage dealt'],
  ['damageAvoided','Avoided'], ['damageTaken','Taken']
]

const template = `<article role="dialog" aria-modal="true" aria-labelledby="title" aria-describedby="outcome">
  <header>
    <div id="emblem" class="emblem" role="img">${seal}<canvas hidden class="seal" id="token" width="49" height="49" aria-hidden="true"></canvas></div>
    <div class="record">
      <div class="eyebrow"><span id="outcome"></span><i></i><span id="best"></span></div>
      <h1 id="title" dir="auto"></h1><div id="credit"></div>
      <div class="numbers">
        <div><label>Score</label><strong id="score"></strong><small id="record"></small></div>
        <div><label>Accuracy</label><strong id="accuracy"></strong><small id="improvement" title="Change in percentage points from your best score"></small></div>
        <div><label id="combo-label">Max combo</label><strong id="combo"></strong><small id="combo-delta" title="Change in combo from your best score"></small></div>
      </div>
    </div>
  </header>
  <div class="judges">
    ${labels.map(([id,label]) => `<div class="${id}"><i></i><label>${label}</label><b id="${id}"></b></div>`).join('')}
  </div>
  <aside id="duet" role="status" aria-live="polite" aria-atomic="true" hidden>
    <div><label>Duet</label><span id="team"></span><b id="own-share" title="Your share of the duet target. A player can cover up to 25% of the other player’s share."></b></div>
    <div id="paired" hidden><label>Partner</label><span id="partner"></span><b id="partner-share" title="Your partner’s share of the duet target. Each player can contribute up to 125% of their share."></b></div>
  </aside>
  <div class="ledger">
    <section class="timing">
      <h2>Hit timing <button type="button" id="inspect">Note log ›</button><span id="mean"></span></h2>
      <div class="graph">
        <svg viewBox="0 0 510 84" preserveAspectRatio="none" role="img" aria-labelledby="timing-label">
          <title id="timing-label"></title>
          <path d="M0 3H510M0 29H510M0 55H510" stroke="#c5d4d52b" stroke-dasharray="2 4"/>
          <path d="M255 0V83" stroke="#f1dea5aa"/>
          <g id="bins"></g>
        </svg>
        <div class="axis"><span>−125</span><span>−75</span><span>−25</span><span>+25</span><span>+75</span><span>+125 ms</span></div>
      </div>
      <div class="split"><span id="early"></span><span id="exact"></span><span id="late"></span></div>
    </section>
    <section class="lanes">
      <h2>Lane accuracy</h2>
      <div id="lanes"></div>
    </section>
  </div>
  <div class="impact">${impact.map(([id,name]) => `<div><label>${name}</label><b id="${id}"></b></div>`).join('')}</div>
  <div class="haul">
    <aside id="relic-report" role="status" hidden><canvas aria-hidden="true"></canvas><b></b></aside>
    <span id="point-report" hidden>+1 skill point · Equip in Dunlin with K</span>
    <aside id="art-report" hidden></aside>
  </div>
  <aside id="trial" hidden>
    <div><label id="goal"></label><b id="vital"></b></div>
    <div><label>Hob</label><span id="coaching"></span></div>
  </aside>
  <footer>${actionsList.map(([id,name,path]) => `<button type="button" id="${id}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${path}"/></svg>${name}</button>`).join('')}</footer>
  <section id="log" hidden>
    <div class="tools">
      <button id="return" type="button">‹ Results</button>
      <h2>Note log</h2>
      <button id="missed" type="button" aria-pressed="false">Misses only</button>
    </div>
    <table aria-label="Per-note timing in song order">
      <thead><tr><th>Time</th><th>Lane</th><th>Note</th><th>Action</th><th>Grade</th><th>Offset</th></tr></thead>
      <tbody id="notes"></tbody>
    </table>
    <div class="tools">
      <button type="button" id="prev" aria-label="Previous notes">‹</button>
      <input id="position" type="range" min="0" aria-label="Note log page">
      <output id="range" for="position"></output>
      <button type="button" id="next" aria-label="Next notes">›</button>
    </div>
  </section>
</article>`

const css = `
:host {
  --gold:#dfb96d; --pale:#ffe6af; --mist:#c1ccda; --line:#dfb96d52;
  --aqua:#92efff; --coral:#ff9988;
  position:absolute; inset:0; display:flex; pointer-events:auto; padding:1.2em;
  background:#070f1a75; color:#fff5df; overflow:auto; overscroll-behavior:contain;
  font:600 clamp(13px,min(1.48vw,2.08vh),25px)/1.24 Barlow,Arial,sans-serif;
  font-variant-numeric:tabular-nums; scrollbar-color:#b7945a #101f2e;
}
:host([hidden]), [hidden] { display:none !important }
* { box-sizing:border-box }
article {
  position:relative; isolation:isolate; width:min(58em,100%); padding:1.25em 2.5em 1.55em; margin:auto;
  background:radial-gradient(ellipse at 12% 5%,#33597352,transparent 55%),#0a1829f2;
  border:1px solid #d8b173ac; box-shadow:0 1em 5em #0007; backdrop-filter:blur(10px);
}
article:before { content:""; position:absolute; inset:5px; border:1px solid #e0bf7e30; pointer-events:none }
article:after {
  content:""; inset:-.33em 0 auto; position:absolute; margin:auto; width:.58em; height:.58em;
  background:var(--pale); transform:rotate(45deg); box-shadow:0 0 .8em #ffe6af8a;
}
header { display:grid; grid-template-columns:30% 1fr; align-items:center; gap:4%; padding:.15em 0 1em }
.emblem { position:relative; background:radial-gradient(closest-side,#9fd9e51e 60%,transparent) }
.seal { width:100%; display:block; filter:drop-shadow(0 .15em .4em #04121ed6) }
article.trial .emblem svg { display:none }
#token { object-fit:contain; image-rendering:pixelated; margin:auto; max-width:78%; max-height:12em }
#trial { display:grid; grid-template-columns:auto 1fr; gap:1em; padding:.72em 0; border-block:1px solid var(--line); align-items:center }
#trial div:first-child { padding-right:1em; border-right:1px solid var(--line) }
#trial label { color:var(--gold); margin-bottom:.25em }
#trial b { white-space:nowrap }
#coaching { font:normal 1.06em/1.2 Georgia,serif }
.trial header { padding-block:.5em 1em }
.trial .numbers { margin-top:1em }
.record { min-width:0 }
.eyebrow,label,.split { text-transform:uppercase; font-weight:700; line-height:1.15 }
.eyebrow { display:flex; align-items:center; gap:1em; color:var(--gold); letter-spacing:.19em; font-size:.83em }
.eyebrow i { flex:1; height:1px; background:linear-gradient(90deg,#dfb96db5,#dfb96d27) }
#best { color:var(--aqua); letter-spacing:.13em }
h1,h2 { font:normal 2.46em/1.16 Georgia,"Times New Roman",serif; letter-spacing:-.03em; margin:.2em 0 .13em }
h1,#credit { white-space:nowrap; overflow:hidden; text-overflow:ellipsis }
#credit { color:var(--mist); letter-spacing:.02em }
.numbers { display:grid; grid-template-columns:1.15fr 1fr .84fr; margin-top:1.46em; gap:1em }
label { display:block; color:var(--mist); letter-spacing:.12em; font-size:.78em }
strong { display:block; margin:.04em 0 .1em; font:700 2.34em/1.1 "Barlow Condensed",Arial,sans-serif }
#score { color:var(--pale) }
small { color:var(--mist); font-weight:600; display:block; font-size:.91em; white-space:nowrap }
small.up, #early { color:var(--aqua) }
small.down, #late { color:var(--coral) }
.judges,.impact { display:flex; border-block:1px solid var(--line); padding:.66em 0; align-items:center }
.judges { background:linear-gradient(90deg,transparent,#d8eaff0b,transparent) }
.judges div { flex:1; display:flex; gap:.76em; align-items:center; justify-content:center }
.judges div+div,.impact div+div { border-left:1px solid var(--line) }
.judges i { width:.52em; height:.52em; background:currentColor; transform:rotate(45deg) }
.judges label { color:inherit; font-size:.85em }
.judges b { font:700 1.59em/1.1 'Barlow Condensed',sans-serif; color:#fff5df }
.perfect { color:#ffe5a3 }
.great { color:var(--aqua) }
.good { color:#d8d2ff }
.miss { color:var(--coral) }
#duet {
  display:flex; flex-direction:column; justify-content:center; gap:.25em; min-height:3.9em;
  padding:.45em 0; border-bottom:1px solid var(--line); color:var(--mist); font-size:.96em;
}
#duet div { display:flex; align-items:baseline }
#duet label { flex:0 0 7.8em; color:var(--gold) }
#duet span { overflow-wrap:anywhere }
#duet b { color:var(--pale); white-space:nowrap; margin-left:auto; padding-left:1em; font-size:.9em }
#duet b:empty { display:none }
#duet.verified #team { color:var(--aqua) }
#duet #partner { color:#fff5df }
@media(min-width:641px) {
  article.duet header { grid-template-columns:26% 1fr; padding:0 0 .65em }
  article.duet .seal { max-height:12.5em }
  article.duet .numbers { margin-top:1em }
  article.duet .ledger { padding:.88em 0 }
  article.duet footer { margin-top:.98em }
}
.ledger { display:grid; grid-template-columns:1.55fr 1fr; gap:2em; padding:1.2em 0 }
section { min-width:0; display:flex; flex-direction:column }
h2 { display:flex; align-items:baseline; justify-content:space-between; margin:0 0 .63em; font-size:1.35em }
#mean { font:600 .65em/1 Barlow,sans-serif; letter-spacing:.025em; color:var(--pale) }
#inspect { color:var(--aqua); font:600 .65em Barlow,sans-serif; margin:0 auto 0 1em; height:auto; background:none; border:none; padding:0 }
#inspect:hover { text-decoration:underline }
#inspect:focus-visible { outline-offset:1px }
article.reading > :not(#log) { display:none }
.tools { display:flex; align-items:center; gap:.85em; justify-content:space-between }
.tools h2 { margin:0; font-size:1.6em }
.tools button { height:2.6em; padding:0 1em }
.tools button[aria-pressed=true] { color:#09141f; background:var(--pale) }
.tools button:disabled { opacity:.38; cursor:default }
.tools input { min-width:1em; flex:1; accent-color:var(--gold); cursor:pointer }
table { width:100%; border-collapse:collapse; margin:1.25em 0; text-transform:capitalize }
td,th { text-align:left; border-bottom:1px solid #dfb96d28; padding:.56em .25em }
td:last-child,th:last-child { text-align:right }
th { color:var(--gold); letter-spacing:.1em; font-size:.84em; text-transform:uppercase; border-bottom:1px solid var(--line) }
td:last-child { text-transform:none }
tr:nth-child(even) { background:#d5ecff06 }
tr[aria-hidden=true] { visibility:hidden }
tr[aria-hidden=true] td { border-color:transparent }
.graph { flex:1; display:flex; flex-direction:column; position:relative }
.graph svg { flex:1; width:100%; height:5.1em; min-height:5.1em; overflow:visible; border-bottom:1px solid #c5d4d57d }
.graph svg:hover rect:hover { fill:var(--pale) }
.axis,.split { display:flex; justify-content:space-between; font-size:.8em }
.axis { color:#aebdcc; padding-top:.35em; position:relative; height:1.6em }
.axis span { position:absolute; white-space:nowrap }
.axis span:nth-child(2) { left:20.6%; transform:translateX(-50%) }
.axis span:nth-child(3) { left:40.2%; transform:translateX(-50%) }
.axis span:nth-child(4) { left:59.8%; transform:translateX(-50%) }
.axis span:nth-child(5) { left:79.4%; transform:translateX(-50%) }
.axis span:last-child { right:0 }
.split { color:var(--pale); letter-spacing:.09em; margin-top:.75em }
.lanes { border-left:1px solid var(--line); padding-left:2em }
#lanes { display:flex; flex-direction:column; flex:1; justify-content:space-evenly; gap:.2em }
#lanes div { display:flex; gap:.77em; align-items:center; font-size:.92em }
#lanes span { color:#e6cc94; width:1.1em }
#lanes b { text-align:right; min-width:4.35em; font-weight:600 }
#lanes i { height:.38em; flex:1; background:#bacde12b }
#lanes i:after { content:""; display:block; height:100%; width:var(--fill); background:linear-gradient(90deg,#588798,#b4eff7) }
.impact { padding:.75em 0 }
.impact div { text-align:center; flex:1 }
.impact div:nth-child(2) { flex:1.43 }
.impact label { font-size:.76em }
.impact b { display:block; font-size:1.22em; margin-top:.12em }
.haul { display:flex; align-items:center; flex-wrap:wrap; justify-content:center; column-gap:1.4em }
#relic-report:not([hidden]) { display:flex; align-items:center; gap:.55em; font-size:.96em; margin-top:.25em }
#relic-report canvas { width:2.2em; height:2.2em; image-rendering:pixelated }
#point-report { color:var(--pale); font-size:.92em; margin-top:.25em }
#art-report { color:var(--aqua); text-align:center; font-size:.93em; padding:.54em 0 0 }
@media(max-height:605px) and (min-width:641px) {
  #relic-report:not([hidden]) { margin-top:.12em }
  #relic-report canvas { width:1.7em; height:1.7em }
  .haul { column-gap:.95em }
}
footer { display:flex; align-items:center; justify-content:flex-end; margin-top:1.3em; gap:.75em }
button {
  font:700 1em Barlow,sans-serif; letter-spacing:.02em; color:#f8e4ba; background:#111e30;
  padding:0 1.4em; height:2.9em; border:1px solid #e8cc8e80;
  display:flex; align-items:center; justify-content:center; gap:.66em; cursor:pointer;
}
button svg { width:1.14em; height:1.14em }
button:hover { background:#23384c; border-color:#ffe1a8 }
button:focus-visible,button[data-pad-focus] { outline:2px solid #ffe0a0; outline-offset:3px }
#back { padding:0 .4em; border:none; background:none; margin-right:auto }
#back:hover { color:white }
#rehearse { flex:1; padding:.2em .6em; display:block; min-width:0; text-align:left; border:none; background:none }
#rehearse span { display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:var(--aqua) }
#rehearse small { font-size:.8em; margin-bottom:.06em; color:var(--mist) }
#rehearse:hover span { text-decoration:underline }
#retry { min-width:9.75em; border-color:#ffe1a3; color:#141b29; background:linear-gradient(120deg,#ffe5a3,#dfb96d) }
#retry:hover { filter:brightness(1.15) }
@media(prefers-reduced-motion:no-preference) {
  :host(:not([still])) article { animation:open .32s ease-out }
  :host(:not([still])) article:not(.inspected) .seal { animation:stamp .6s cubic-bezier(.17,.7,.18,1) }
  @keyframes open { from { opacity:0; transform:translateY(.5em) } }
  @keyframes stamp { from { opacity:0; transform:scale(1.16) } }
}
@media(max-width:805px) {
  :host { padding:.8em }
  article { padding:1em 1.65em 1.45em }
  .numbers { gap:.5em }
  .judges div { gap:.5em }
  .lanes { padding-left:1.3em }
  .ledger { gap:1.3em }
  .impact label { letter-spacing:.06em }
  footer { gap:.45em }
  footer button { padding:0 .85em }
  #retry { min-width:7.75em }
}
@media(max-height:605px) and (min-width:641px) {
  :host { padding:.35em }
  article { padding:1em 1.55em }
  header { padding-bottom:.7em; grid-template-columns:24% 1fr }
  .seal { max-height:12em }
  .numbers { margin-top:.7em }
  .ledger { padding:.75em 0 }
  .impact,.judges { padding:.4em 0 }
  footer { margin-top:.6em }
  article.duet .seal { max-height:10.4em }
  article.duet header { grid-template-columns:22% 1fr; padding-bottom:.4em }
  article.duet .numbers { margin-top:.55em }
  article.duet .ledger { padding:.55em 0 }
  article.duet footer { margin-top:.6em }
  article.duet .graph svg { min-height:4.65em; height:4.65em }
  article.duet #lanes { gap:.25em }
}
@media(max-width:710px) {
  .judges i { display:none }
}
@media(max-width:640px) {
  :host { padding:.4em; font-size:14px }
  article { padding:1.15em 1.2em }
  header { display:block; position:relative; padding:0 0 1em }
  .emblem { position:absolute; width:5.4em; left:-.36em; top:0 }
  #token { max-width:92% }
  .trial header { padding:.15em 0 .85em }
  #trial { gap:.65em }
  #trial div:first-child { padding-right:.65em }
  #coaching { font-size:1em }
  .trial #back { grid-column:span 2; margin:auto; height:2em }
  h1,#credit,.eyebrow { margin-left:77px }
  h1 { font-size:1.52em; margin-block:.33em .22em }
  .eyebrow { letter-spacing:.08em; font-size:.78em; gap:.4em }
  #best { letter-spacing:0 }
  #credit { font-size:.95em }
  .numbers { margin-top:1.19em; gap:.45em }
  strong { font-size:1.85em }
  small { font-size:.77em }
  .numbers>div:last-child { text-align:right }
  label { letter-spacing:.06em }
  .judges div { flex-direction:column; gap:.15em }
  .judges i { display:none }
  .judges label { font-size:.75em }
  #duet { font-size:.91em; gap:.42em }
  #duet label { flex-basis:6.85em }
  #duet div { display:grid; grid-template-columns:5.2em 1fr }
  #duet b { grid-column:2; margin:0; padding:0 }
  .ledger { grid-template-columns:1fr; gap:1.2em }
  .lanes { border:0; padding:0 }
  #lanes { gap:.32em }
  .impact { align-items:flex-end }
  .impact label { font-size:.7em; letter-spacing:.03em }
  .impact div:nth-child(2) { flex:1.2 }
  .impact b { font-size:1.05em }
  footer { display:grid; grid-template-columns:1fr 1fr }
  #rehearse { grid-column:span 2; grid-row:1; text-align:center; height:2em; padding:0 }
  #rehearse span,#rehearse small { display:inline }
  #rehearse span { margin-left:.5em }
  button { padding:0 .4em; height:3.1em }
  #retry { min-width:0 }
  .tools { gap:.45em }
  .tools h2 { font-size:1.2em }
  .tools button { height:3em; padding:0 .65em; font-size:.92em }
  td,th { padding:.85em .14em; font-size:.9em }
  th { letter-spacing:0; font-size:.76em }
  td:nth-child(4),th:nth-child(4) { display:none }
  #range { font-size:.81em }
}
@media(max-width:360px) {
  :host { font-size:12px }
  h1,#credit,.eyebrow { margin-left:65px }
  .impact label { letter-spacing:0 }
}
@media(min-width:361px) and (max-width:640px) and (max-height:880px) {
  :host { font-size:13px }
  .ledger { gap:.78em; padding:.73em 0 }
  h2 { margin-bottom:.42em }
  .numbers { margin-top:.92em }
  .impact { padding:.5em 0 }
  footer { margin-top:.9em }
}
@media(max-width:640px) and (max-height:760px) {
  article.duet .ledger, article.duet .judges { padding:.45em 0 }
  article.duet #duet { font-size:.86em }
  article.duet #lanes { gap:.14em }
  article.duet .graph svg { min-height:3.4em; height:3.4em }
}
@media(max-height:515px) and (min-width:641px) {
  footer { position:sticky; bottom:0; padding:.55em 0; background:#0b1929 }
  article.trial { padding:.62em 1.25em }
  .trial header { grid-template-columns:19% 1fr; gap:2%; padding:0 0 .4em }
  #token { max-height:7.6em; max-width:100% }
  .trial h1 { font-size:1.75em; margin:.06em 0 }
  .trial .numbers { margin-top:.35em }
  .trial strong { font-size:1.72em; margin:0 }
  .trial .judges,.trial .ledger,#trial { padding:.35em 0 }
  .trial h2 { margin-bottom:.32em }
  .trial .graph svg { min-height:3.7em; height:3.7em }
  .trial .split { margin-top:.32em }
  .trial footer { position:static; margin-top:.45em; padding:0 }
  .trial #lanes { gap:.1em }
}
@media(max-height:390px) and (min-width:641px) {
  .trial .graph svg { height:3em; min-height:3em }
  .trial .judges b { font-size:1.38em }
  #token { max-height:7em }
  .trial footer button { height:2.55em }
}
@media(max-height:690px) and (max-width:640px) {
  .trial .graph svg { height:3.2em; min-height:3.2em }
  .trial .ledger,.trial .judges,#trial { padding:.45em 0 }
  .trial .ledger { gap:.56em }
  .trial #lanes { gap:.2em }
  .trial footer { margin-top:.45em }
}
`

export function createResults(ctx, parent, actions) {
  const host = document.createElement('div')
  host.className='rh-results'
  host.hidden = true
  const root = host.attachShadow({mode:'open'})
  root.innerHTML = `<style>${css}</style>${template}`
  parent.append(host)
  const get = id => root.getElementById(id)
  const set = (id, text) => { get(id).textContent = text }
  const article = root.querySelector('article')
  const controls = () => {
    if (host.hidden) return []
    const selector = get('log').hidden ? '.ledger button,footer button' : '#log button,#log input'
    return Array.from(root.querySelectorAll(selector)).filter(el => !el.disabled && !el.hidden)
  }
  const buttons = () => controls().filter(el => el.tagName==='BUTTON')
  for (const [id] of actionsList) {
    const b = get(id)
    b.hidden = typeof actions[id] !== 'function'
    b.onclick = actions[id]
  }
  const rehearse = document.createElement('button')
  rehearse.id = 'rehearse'
  rehearse.type = 'button'
  rehearse.innerHTML = '<small></small><span></span>'
  get('back').after(rehearse)
  root.addEventListener('keydown', e => {
    if (e.key !== 'Tab' || host.hidden) return
    const list = controls()
    const i = list.indexOf(root.activeElement)
    if (list.length && (e.shiftKey ? i===0 : i===list.length-1)) {
      e.preventDefault()
      list[e.shiftKey ? list.length-1 : 0].focus()
    }
  })

  // Defer ordering until inspection. A missed hold and an adjacent tap can
  // be resolved in a different order from their targets. Never reorder replays.
  const pageSize = 10
  let eventsToInspect, entries
  const slider = get('position')
  function renderPage(page) {
    const lastPage = Math.max(0,Math.ceil(entries.length/pageSize)-1)
    page = Math.min(lastPage,Math.max(0,page))
    slider.max = lastPage
    slider.value = page
    slider.disabled = lastPage===0
    const start = page*pageSize
    const visible = entries.slice(start,start+pageSize)
    get('prev').disabled = page===0
    get('next').disabled = page===lastPage
    set('range',visible.length ? `${start+1}–${start+visible.length} / ${entries.length}` : 'No misses')
    const fragment = document.createDocumentFragment()
    for (const event of visible) {
      const tr = document.createElement('tr')
      const target = Math.round(event.target)
      const time = `${Math.floor(target/60000)}:${String(Math.floor(target/1000)%60).padStart(2,'0')}.${String(target%1000).padStart(3,'0')}`
      const offset = event.reason==='timeout' ? 'Timeout' : event.reason==='skipped' ? 'Skipped'
        : (event.delta>0?'+':'')+event.delta+' ms'
      const phase = event.phase==='head' ? 'Hold' : event.phase
      const action = event.ghost?'Ghost':event.defense?(event.bonus?'Riposte':'Defense'):(event.bonus?'Overclock':'Offense')
      for (const text of [time,event.lane+1,phase,action,event.grade,offset]) {
        const cell = tr.insertCell()
        cell.textContent = text
      }
      tr.cells[4].className = event.grade
      fragment.append(tr)
    }
    // Keep page controls stationary, even when only one note remains.
    for (let i=visible.length; i<Math.min(pageSize,eventsToInspect.length); i++) {
      const spacer = document.createElement('tr')
      spacer.setAttribute('aria-hidden','true')
      spacer.insertCell().textContent = '–'
      fragment.append(spacer)
    }
    get('notes').replaceChildren(fragment)
    if (!root.activeElement && !slider.disabled) slider.focus({preventScroll:true})
  }
  function listEntries(missed) {
    get('missed').setAttribute('aria-pressed', String(missed))
    entries = (missed ? eventsToInspect.filter(e=>e.grade==='miss') : [...eventsToInspect])
      .sort((a,b)=>a.target-b.target || a.lane-b.lane)
    renderPage(0)
  }
  function read(open) {
    article.classList.toggle('reading',open)
    get('log').hidden = !open
    host.scrollTop = 0
    if (open) {
      article.classList.add('inspected')
      listEntries(false)
    }
    else entries = null
  }
  get('inspect').onclick = () => { read(true); get('return').focus() }
  get('return').onclick = () => { read(false); get('inspect').focus() }
  get('missed').onclick = () => listEntries(get('missed').getAttribute('aria-pressed')!=='true')
  get('prev').onclick = () => renderPage(slider.valueAsNumber-1)
  get('next').onclick = () => renderPage(slider.valueAsNumber+1)
  slider.oninput = () => renderPage(slider.valueAsNumber)

  function plot({bins, early, late, timed, exact, mean, lanes, nearEarly, nearLate}) {
    const peak = Math.max(...bins)
    const bars = bins.map((count,i) => {
      if (!count) return ''
      const offset = (i-radius)*step
      let bottom = 83
      function bar(n, ink, label) {
        if (!n) return ''
        const height = Math.max(1,80*n/peak)
        bottom -= height
        return `<rect x="${i*10+1}" y="${bottom}" width="8" height="${height}" fill="var(--${ink})"><title>${label} · ${n} hit${n===1?'':'s'}</title></rect>`
      }
      // A tiny positive offset still counts as late. Split the central bin
      // so its gold portion agrees with the exact-hit count, even on replays.
      if (!offset) return bar(nearEarly,'aqua','Under 2.5 ms early') +
        bar(exact,'pale','Exact') + bar(nearLate,'coral','Under 2.5 ms late')
      return bar(count,offset < 0 ? 'aqua' : 'coral',signed(offset)+' ms')
    })
    get('bins').innerHTML = bars.join('')
    const average = mean==null ? 'No hits' : `Mean ${signed(Math.round(mean*10)/10)} ms`
    set('mean', average)
    set('timing-label', `${timed} hits grouped in ${step} ms intervals. ${average}.`)
    set('early', `${integer.format(early)} early`)
    set('exact', `${integer.format(exact)} exact`)
    set('late', `${integer.format(late)} late`)
    get('lanes').innerHTML = lanes.map(({accuracy}, i) =>
      `<div><span>${i+1}</span><i style="--fill:${percent(accuracy??0)}"></i><b>${accuracy==null?'—':percent(accuracy)}</b></div>`).join('')
  }

  function comparison(id, delta, format) {
    const label = get(id)
    label.className = delta > 0 ? 'up' : delta < 0 ? 'down' : ''
    label.textContent = delta==null ? '' : format(delta)
  }

  let outcome, credit
  function duet(result) {
    const summary = duetSummary(result)
    article.classList.toggle('duet',!!summary)
    get('duet').hidden = !summary
    get('duet').classList.toggle('verified',!!summary?.partner)
    get('paired').hidden = !summary?.partner
    set('team',summary?.message??'')
    set('partner',summary?.partner??'')
    set('own-share',summary?.ownShare ? 'You '+summary.ownShare : '')
    set('partner-share',summary?.partnerShare ? 'Partner '+summary.partnerShare : '')
    set('outcome',summary?.outcome??outcome)
    const line = [...credit.slice(0,3),summary?.personal??credit[3]].filter(Boolean).join(' · ')
    set('credit',line)
    get('credit').title = line
  }
  function displayLoot({loot,relic}){
    const badge=get('relic-report')
    const art=ctx.modules?.['haven/relics.js'],id=loot||relic
    const item=art?.relics[id]
    badge.hidden=!item
    get('point-report').hidden=!loot
    if(loot)set('point-report',ctx.state?.gamepad?'+1 skill point · Journal › Arts':'+1 skill point · Press K in Dunlin')
    if(!item)return
    art.drawRelic(badge.querySelector('canvas'),id)
    badge.querySelector('b').textContent=(loot?'Found ':'Equipped ')+item.name
    badge.style.color=item.hue
    badge.title=loot?'Press K in Dunlin to equip this relic.':item.description
  }
  function show({chart, stats, events, previous, practice, replay, won, saved, reduceMotion, duet:team, pans,nextHook,trial,rehearsal,arts,loot,relic,takes}) {
    displayLoot({loot,relic})
    eventsToInspect = events
    article.classList.remove('inspected')
    read(false)
    host.toggleAttribute('still', !!reduceMotion)
    const report=trial && trialReport({chart,stats,events,won,replay,rehearsal})
    const mode = replay ? 'Replay' : practice ? 'Practice' : ''
    const result = pans ? (won?'Hook earned':'Try again at 70%') : won ? 'Victory' : stats.hp<=0 ? 'Defeat' : 'Enemy escaped'
    outcome = mode ? mode+' · '+result : result
    if(chart.drill)outcome=(replay?'Replay · ':'')+(stats.fullCombo?'Clean run':stats.accuracy>=.8?'Practice complete':'Try again')
    else if(report) outcome=report.outcome
    else if(pans && replay) outcome='Replay · Four hooks'
    article.classList.toggle('trial',!!trial)
    article.setAttribute('aria-describedby',trial?'outcome best goal vital coaching':'outcome')
    get('trial').hidden=get('token').hidden=!trial
    get('art-report').hidden=!arts
    if(arts){
      const used=[...new Set(arts.names)].map(name=>{
        const count=arts.names.filter(n=>n===name).length
        return name+(count>1?' ×'+count:'')
      })
      if(arts.ghosts)used.push('Initiative saved ×'+arts.ghosts)
      if(arts.bonus)used.push('Empowered hits ×'+events.filter(e=>e.bonus).length)
      set('art-report',used.join('  ·  '))
    }
    get('back').lastChild.textContent = trial ? 'To the tavern' : 'Back'
    if(report) {
      stampToken(get('token'),report.mark)
      set('goal',rehearsal?'Brass bell':'80% + 1 HP')
      set('vital',stats.hp+' HP left')
      set('coaching',report.hint)
    }
    get('practice').hidden=!!trial||!!pans||!actions.practice
    root.querySelector('.impact').hidden=!!trial||!!pans
    set('best', takes?'Take '+takes.count+' · Best '+percent(takes.best):
      trial?'Grade '+stats.grade:pans&&!nextHook&&won&&!replay?'Low Table cup':!mode && saved ? 'New best' : '')
    get('missed').disabled = stats.misses===0
    get('inspect').hidden = !events.length
    const drill=!trial&&!pans&&!practice&&!chart.local&&actions.drill&&
      ctx.modules?.['haven/drills.js']?.recommend(chart,events,ctx.modules['haven/catalog.js'])
    const target = drill||(!trial&&!chart.drill && (pans ? won&&nextHook&&actions.teach&&{name:nextHook} : actions.rehearse && practiceTarget(chart,events)))
    rehearse.hidden = !target
    rehearse.onclick = !target ? null : drill ? ()=>actions.drill(chart,drill) : pans ? actions.teach : () => actions.rehearse(target.start)
    if (target) {
      rehearse.firstChild.textContent = drill?'Suggested drill':pans?'Next hook':target.misses===1 ? '1 miss' : target.misses+' misses'
      rehearse.title = (pans||drill?'':'Practice ')+target.name
      rehearse.lastChild.textContent = rehearse.title+' ›'
    }
    const title=chart.drill||pans&&!trial?chart.phrases[0].name:chart.title
    set('title', title)
    get('title').title = title
    const keys = chart.keys+'K'
    credit = trial?['The Knotted Oar',rehearsal?'Brass bell':'Hunter trial',keys]:pans?['The Knotted Oar','Supper on four hooks',keys]:
      [chart.artist,chart.difficulty!==keys && chart.difficulty,keys,weaponName(chart.weapon)]
    duet(team)
    set('score', integer.format(stats.score))
    set('accuracy', stats.judged===0 ? '—' : percent(stats.accuracy))
    set('combo-label', stats.fullCombo ? 'Full combo' : 'Max combo')
    set('combo', integer.format(stats.maxCombo)+'×')
    set('grade', stats.grade)
    get('emblem').setAttribute('aria-label',report?report.outcome:'Grade '+stats.grade)
    get('grade').style.font = `${[0,75,60,44][stats.grade.length]}px Georgia,serif`
    comparison('record', previous && stats.score-previous.score, d => signed(d)+' vs best')
    comparison('improvement', previous && Math.round((stats.accuracy-previous.accuracy)*10000)/100, d =>
      (d > 0 ? '+' : '')+d.toFixed(2)+' pp')
    comparison('combo-delta', previous && stats.maxCombo-previous.maxCombo, d => signed(d)+'×')
    for (const [id] of labels) set(id, integer.format(stats.counts[id]))
    for (const [id] of impact) {
      const value = id==='stamina' ? 100-stats.stamina : stats[id]
      set(id, decimal.format(value)+(id==='stamina'?'%':''))
    }
    plot(analyzePerformance(chart.keys,events))
    host.hidden = false
    host.scrollTop = 0
    buttons().at(-1)?.focus({preventScroll:true})
  }
  function hide() { host.hidden = true; eventsToInspect = entries = null }
  return {show, displayLoot, buttons, duet(result) { if (!host.hidden) duet(result) }, hide, dispose() { hide(); host.remove() }}
}
