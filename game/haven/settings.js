// Settings are kept in state.settings.haven, outside the mounted world.
// KeyboardEvent.code identifies physical positions, including on non-US layouts.
export function defaults() {
  return {
    bindings: {
      4:['KeyD','KeyF','KeyJ','KeyK'],
      5:['KeyD','KeyF','Space','KeyJ','KeyK'],
      6:['KeyS','KeyD','KeyF','KeyJ','KeyK','KeyL'],
      7:['KeyS','KeyD','KeyF','Space','KeyJ','KeyK','KeyL'],
    },
    layoutVersion:5,approach:1160, hitPosition:.8, laneWidth:.81, noteSize:.8, highwayPosition:.75,
    noteShape:'gem', offenseColor:'#51ceff', defenseColor:'#ff766c',
    visualOffset:0, inputOffset:0, audioOffset:0, music:.85, effects:.58, noteGuide:.5,
    colorblind:false, reduceMotion:false, reduceFlashes:false, mapSpeed:true,
    personalFx:1, partyFx:1, enemyFx:1, cameraShake:1, cameraMotion:1, backgroundFx:1,
  }
}
const combatFields=['personalFx','partyFx','enemyFx','cameraShake','cameraMotion','backgroundFx']
const ranges = {
  approach:[350,3500,10], hitPosition:[.6,.9,.01], laneWidth:[.7,1.25,.01],
  noteSize:[.6,1.5,.01], highwayPosition:[0,1,.01],
  visualOffset:[-300,300,1], inputOffset:[-250,250,1], audioOffset:[-300,300,1],
  music:[0,1,.01], effects:[0,1,.01], noteGuide:[0,1,.01],
  ...Object.fromEntries(combatFields.map(key=>[key,[0,1,.05]])),
}
const aliases = {
  ArrowLeft:'←', ArrowRight:'→', ArrowDown:'↓', ArrowUp:'↑',
  Backquote:'`', Minus:'−', Equal:'=', BracketLeft:'[', BracketRight:']',
  Backslash:'\\', Semicolon:';', Quote:"'", Comma:',', Period:'.', Slash:'/',
  Space:'Space', IntlBackslash:'<>', IntlRo:'Ro', IntlYen:'¥',
  NumpadAdd:'N+', NumpadSubtract:'N−', NumpadMultiply:'N×', NumpadDivide:'N÷', NumpadDecimal:'N.',
}
export function assignable(code) {
  return typeof code === 'string' &&
    (/^(Key[A-Z]|Digit[0-9]|Numpad[0-9])$/.test(code) || Object.hasOwn(aliases,code))
}
export function legend(code) {
  return aliases[code] ?? code.replace(/^(Key|Digit)/,'').replace('Numpad','N')
}
const shapes = ['gem','bar','circle']
const clamp = (value,min,max) => Math.max(min,Math.min(max,value))

export function normalizeSettings(settings) {
  const fresh = defaults()
  // The 2.22 s default shipped with layouts 2–4. Migrate once so setting
  // it back to 2.22 s explicitly in the new layout survives a remount.
  if ([2,3,4].includes(settings.layoutVersion) && settings.approach===2220) settings.approach=fresh.approach
  // Migrate only each version's default inset. Keep any other placement,
  // including a previously centered layout chosen by a v2 player.
  if (settings.layoutVersion===3 || settings.layoutVersion===2) {
    const oldInset=settings.layoutVersion===3?.5:.25
    if (settings.highwayPosition===oldInset) settings.highwayPosition=fresh.highwayPosition
  } else if (settings.layoutVersion==null || settings.layoutVersion===1) {
    for (const [key,previous] of Object.entries({approach:1600,laneWidth:1,noteSize:1,highwayPosition:0}))
      if (settings[key]===previous) settings[key]=fresh[key]
  }
  for (const [key,value] of Object.entries(fresh)) {
    const saved = settings[key]
    if (key==='layoutVersion') {
      settings.layoutVersion=value
    } else if (key === 'bindings') {
      for (const [k,codes] of Object.entries(value)) {
        const keys = saved?.[k]
        if (Array.isArray(keys) && keys.length === codes.length &&
            new Set(keys).size === keys.length && Array.from(keys).every(assignable)) value[k] = keys.slice()
      }
      settings[key] = value
    } else if (key in ranges) {
      settings[key] = Number.isFinite(saved) ? clamp(saved,...ranges[key]) : value
      if (combatFields.includes(key)) settings[key]=Math.round(settings[key]*20)/20
    } else if (key === 'noteShape') {
      settings[key] = shapes.includes(saved) ? saved : value
    } else if (typeof value === 'boolean') {
      settings[key] = typeof saved === 'boolean' ? saved : value
    } else {
      settings[key] = typeof saved === 'string' && /^#[0-9a-f]{6}$/i.test(saved) ? saved : value
    }
  }
  return settings
}

// Swapping an occupied key always leaves a playable configuration.
export function rebind(keys, lane, code) {
  if (!Number.isInteger(lane) || lane < 0 || lane >= keys.length || !assignable(code)) return false
  const other = keys.indexOf(code)
  if (other >= 0) keys[other] = keys[lane]
  keys[lane] = code
  return true
}

const period = 600, warmup = 4, beatCount = 12
function median(values) {
  const sorted = values.slice().sort((a,b)=>a-b)
  const mid = Math.floor(sorted.length/2)
  return sorted.length%2 ? sorted[mid] : (sorted[mid-1]+sorted[mid])/2
}
// Return an absolute input offset. Existing input correction must not influence
// this measurement. A single physical tap can only occupy one click.
export function calibration(audioOffset = 0) {
  const taps = new Map()
  return {
    tap(elapsedMs) {
      const elapsed = elapsedMs - audioOffset
      const beat = Math.round(elapsed/period)
      if (!Number.isFinite(beat) || beat < warmup || beat >= warmup + beatCount || taps.has(beat)) return false
      taps.set(beat, elapsed - beat*period)
      return true
    },
    get count() { return taps.size },
    result() {
      if (taps.size < 6) return null
      const values = [...taps.values()]
      const center = median(values)
      const mad = median(values.map(v=>Math.abs(v-center)))
      const stable = values.filter(v=>Math.abs(v-center) <= Math.max(15,Math.min(60,3*mad)))
      const offset = Math.round(median(stable))
      if (mad > 32 || stable.length < Math.max(6,values.length*.67) || Math.abs(offset)>250) return null
      return { offset, samples:stable.length, spread:Math.round(mad) }
    },
  }
}

const signed = v => `${v>0?'+':''}${v} ms`
const display = (key,v) => key==='approach' ? `${(v/1000).toFixed(2)} s`
  : key.endsWith('Offset') ? signed(v) : `${Math.round(v*100)}%`

function slider(key,label,hint='') {
  const [min,max,step] = ranges[key]
  return `<div class="field">
    <label for="${key}">${label}</label><span data-for="${key}" aria-hidden="true"></span>
    <input id="${key}" type="range" data-setting min="${min}" max="${max}" step="${step}"
      ${hint ? 'aria-describedby="hint-'+key+'"' : ''}>
    ${hint ? `<small id="hint-${key}">${hint}</small>` : ''}
  </div>`
}
function toggle(key,label) {
  return `<label class="switch">${label}<input id="${key}" data-setting type="checkbox" role="switch"></label>`
}
const pageNames = ['Keys','Highway','Timing','Sound & access','Combat']
const resetFields = [
  ['bindings'],
  ['approach','hitPosition','laneWidth','noteSize','highwayPosition','noteShape','offenseColor','defenseColor','mapSpeed'],
  ['audioOffset','visualOffset','inputOffset'],
  ['music','effects','noteGuide','colorblind','reduceMotion','reduceFlashes'],
  combatFields,
]
const template = `
<dialog aria-labelledby="haven-settings-title">
  <header>
    <svg width="30" height="32" viewBox="0 0 32 34" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
      <path d="M10 1C-3 7 3 22 12 26L8 31H24L20 26C29 22 35 7 22 1M4 9Q16 12 28 9M12 26Q16 27 20 26"/>
      <path stroke-width="1" d="M10 10V24M14 11V26M18 11V26M22 10V24M16 2l2 4-2 4-2-4Z"/>
    </svg>
    <h2 id="haven-settings-title">Rhythm settings</h2><i></i>
    <button aria-label="Close settings" class="close"><svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 2L16 16M2 16L16 2" stroke="currentColor" stroke-width="1.6"/></svg></button>
  </header>
  <nav role="tablist" aria-label="Settings">
    ${pageNames.map((name,i)=>`<button role="tab" id="tab${i}" aria-controls="page${i}">${name}</button>`).join('')}
  </nav>
  <main>
    <div class="content">
      <section role="tabpanel" aria-labelledby="tab0" id="page0">
        <h3>Key bindings</h3>
        <p>Choose a layout to edit. Each song uses its own lane count.</p>
        <div class="segments" role="group" aria-label="Layout">
          ${[4,5,6,7].map(n=>`<button data-count="${n}">${n}K</button>`).join('')}
        </div>
        <div class="keybed" role="group" aria-label="Lane keys"></div>
        <p class="message" role="status" tabindex="0"></p>
        <small>Select a lane, then press a key. Choosing a key in use swaps the two lanes. Press Esc to cancel.</small>
      </section>
      <section role="tabpanel" aria-labelledby="tab1" id="page1" hidden>
        ${slider('approach','Approach time','Lower for faster notes and wider gaps. The song stays in time.')}
        ${slider('hitPosition','Hit line')}
        ${slider('laneWidth','Lane width')}
        ${slider('noteSize','Note size')}
        ${slider('highwayPosition','Highway position')}
        <div class="shape">
          <label for="noteShape">Shape</label>
          <select id="noteShape" data-setting><option value="gem">Gem</option><option value="bar">Bar</option><option value="circle">Circle</option></select>
          <label>Strike <input type="color" id="offenseColor" data-setting></label>
          <label>Guard <input type="color" id="defenseColor" data-setting></label>
        </div>
        <small class="color-hint" role="status"></small>
        ${toggle('mapSpeed','Follow osu!mania scroll changes')}
        <small>Turn off for constant speed. Hit times stay the same.</small>
      </section>
      <section role="tabpanel" aria-labelledby="tab2" id="page2" hidden>
        <div class="timing">
          <div>
            ${slider('audioOffset','Audio delay','Increase for sound that arrives late. Set this before the tap test.')}
            ${slider('inputOffset','Input delay','Increase if taps consistently register late.')}
            ${slider('visualOffset','Visual lead','Increase to see notes reach the line earlier.')}
          </div>
          <div class="wizard">
            <h3>Calibration</h3>
            <p class="directions">Listen for four clicks, then tap Space or the pad on each of the next twelve beats.</p>
            <div class="pendulum" aria-hidden="true" hidden><div></div></div>
            <div class="test">
              <button class="start gold">Tap test</button>
              <button class="check">Visual test</button>
              <button class="pad gold" hidden>Tap</button>
              <button class="stop" hidden>Stop</button>
              <button class="apply" hidden></button>
            </div>
            <p class="feedback" role="status"></p>
          </div>
        </div>
      </section>
      <section role="tabpanel" aria-labelledby="tab3" id="page3" hidden>
        <div class="access">
          <div>
            <h3>Sound</h3>
            ${slider('music','Music')}
            ${slider('noteGuide','Note accents','Marks each target in the score. Set to zero to mute.')}
            ${slider('effects','Effects')}
            <small class="muted" hidden>Game sound is off. Enable sound in the main menu to hear music and effects.</small>
          </div>
          <div>
            <h3>Visibility</h3>
            ${toggle('colorblind','Colorblind mode')}
            ${toggle('reduceMotion','Reduce motion')}
            ${toggle('reduceFlashes','Reduce flashes')}
          </div>
        </div>
      </section>
      <section role="tabpanel" aria-labelledby="tab4" id="page4" hidden>
        <div class="combat">
          <div>
            <h3>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M2 2l5 1 12 12-4 4L3 7ZM15 19l4-4m-6 6 8-8m-4 4 5 5M10 14l-3 3m7-7 7-8-1 5-4 5m-5 9-8-8m4 4-5 5"/>
              </svg>
              Attack effects
            </h3>
            ${slider('personalFx','Your attacks')}
            ${slider('partyFx','Party attacks')}
            ${slider('enemyFx','Enemy attacks')}
            <small>Change how much of each attack you see. Note timing stays the same.</small>
          </div>
          <div>
            <h3>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M2 9V4h5m10 0h5v5m0 6v5h-5M7 20H2v-5m2 1 6-8 4 6 2-3 4 5Z"/>
                <circle cx="16" cy="7.5" r="1.4"/>
              </svg>
              Camera & scenery
            </h3>
            ${slider('cameraShake','Screen shake')}
            ${slider('cameraMotion','Camera movement')}
            ${slider('backgroundFx','Background motion')}
            <small>Set movement to 0% for an instant cut. Lower motion to quiet the scenery.</small>
          </div>
        </div>
        <small class="access-note"></small>
      </section>
      <aside>
        <div class="preview" aria-hidden="true"></div>
        <button class="motion" aria-label="Play note preview" title="Play note preview" hidden>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M2 0L12 6L2 12Z"/></svg>
        </button>
      </aside>
    </div>
  </main>
  <footer><button class="reset">Reset this page</button>
    <small class="pad-help" hidden>LB / RB · Pages　 ↑ ↓ · Move　 ← → · Adjust　 B · Back</small>
    <button class="done gold">Done</button>
  </footer>
</dialog>`

const styles = `
:host{all:initial;pointer-events:auto}
*{box-sizing:border-box}
[hidden]{display:none!important}
dialog{--gold:#dfb96d;--paper:#fff1d5;--line:#dfb96d4d;--soft:#b7c6d2;--ink:#08131f;
  color-scheme:dark;width:min(850px,calc(100vw - 24px));max-width:none;max-height:calc(100dvh - 24px);
  padding:6px;margin:auto;overflow:hidden;color:var(--paper);font:600 16px/1.35 Barlow,sans-serif;
  background:radial-gradient(ellipse at 10% 0%,#1c3546,transparent 70%),#0a1725f7;
  border:1px solid #cba462;outline:1px solid var(--line);outline-offset:-6px;
  box-shadow:0 18px 80px #000a;pointer-events:auto}
dialog[open]{display:flex;flex-direction:column}
dialog::backdrop{background:#030813ba}
header,footer,nav,.shape,.segments,.test,.keybed,.switch{display:flex;align-items:center}
header{padding:17px 26px 12px;gap:14px;color:var(--gold)}
header i{flex:1;height:1px;background:linear-gradient(90deg,var(--line),transparent)}
header i:before{display:block;content:'';height:6px;width:6px;background:var(--gold);transform:translateY(-50%) rotate(45deg)}
h2,h3{font:normal 28px/1.2 Georgia,serif;color:var(--paper);margin:0}
h3{font-size:23px;margin-bottom:14px}
p,small{color:var(--soft);margin:0 0 18px;line-height:1.45}
small{display:block;font-size:14px;margin:0}
button,input,select{cursor:pointer;color:inherit;font:inherit;accent-color:var(--gold);margin:0}
button,select{background:#091623;border:1px solid var(--line);padding:9px 16px;min-height:36px}
button:hover,select:hover{background:#233440;border-color:var(--gold)}
button:disabled,input:disabled{opacity:.5;cursor:default}
:focus-visible,dialog.pad-mode :focus{outline:2px solid var(--paper);outline-offset:2px}
.close{border:0;background:none;display:grid;place-items:center;padding:8px;width:36px;height:36px}
nav{border-bottom:1px solid var(--line);padding:0 14px;gap:6px;justify-content:space-between}
[role=tab]{flex:auto;position:relative;background:none;border:0;padding:12px 6px;
  color:var(--soft);font-weight:700;font-size:14px;letter-spacing:.09em;text-transform:uppercase}
[role=tab][aria-selected=true]{color:var(--gold);box-shadow:inset 0 -2px var(--gold)}
[role=tab][aria-selected=true]:after{content:'';position:absolute;left:50%;bottom:-4px;width:7px;height:7px;
  transform:rotate(45deg);background:var(--gold);border:1px solid var(--ink)}
main{overflow:auto;overscroll-behavior:contain;min-height:0;scrollbar-color:#a18551 #0a1520}
.content{padding:20px 30px;min-height:410px;display:flex;gap:32px}
section{min-width:0;flex:1;align-self:center}
aside{width:34%;min-width:230px;border:1px solid var(--line);position:relative;background:#060f1a;overflow:hidden}
.preview{position:absolute;inset:0}
.motion{position:absolute;bottom:3px;right:3px;width:29px;height:29px;min-height:0;
  display:grid;place-items:center;padding:0;color:var(--gold);background:#0b1727ee}
#page0{padding:0 6px}
.segments button{flex:auto;padding:9px 5px}
button[aria-pressed=true]{border-color:var(--gold);color:var(--gold);background:#dfb96d1f}
.keybed{gap:6px;margin:32px 0 22px}
.keybed button{flex:1;min-width:0;position:relative;padding:6px 0 10px;
  height:68px;background:#081624;font:normal 24px Georgia,serif;text-align:center;box-shadow:inset 0 -4px #ffffff12}
.keybed button.wide{flex:1.32;font:700 15px Barlow,sans-serif}
.keybed button:before{display:block;content:attr(data-number);font:700 11px/1 Barlow,sans-serif;
  margin-bottom:7px;color:var(--gold);opacity:.84}
.keybed button[aria-pressed=true]{background:#724d1b;color:white}
.keybed button.pressed{background:var(--gold);color:var(--ink);transform:translateY(2px)}
.keybed button.pressed:before{color:inherit}
.message{color:var(--paper);margin-bottom:8px}
.field{display:grid;grid-template-columns:1fr auto;align-items:center;margin-bottom:9px}
.field span{color:var(--gold);font-variant-numeric:tabular-nums}
.field input,.field small{grid-column:1/-1}
input[type=range]{appearance:none;background:none;height:24px;width:100%;touch-action:pan-y}
input[type=range]::-webkit-slider-runnable-track{height:3px;background:linear-gradient(to right,var(--gold) var(--fill),#435462 var(--fill))}
input[type=range]::-moz-range-track{height:3px;background:linear-gradient(to right,var(--gold) var(--fill),#435462 var(--fill))}
input[type=range]::-webkit-slider-thumb{appearance:none;height:13px;width:13px;border:2px solid var(--gold);
  transform:rotate(45deg);margin-top:-5px;background:var(--ink);box-shadow:0 0 0 1px var(--ink)}
input[type=range]::-moz-range-thumb{height:10px;width:10px;border:2px solid var(--gold);border-radius:0;transform:rotate(45deg);background:var(--ink)}
.shape{gap:8px;flex-wrap:wrap;margin-top:16px}
.shape label{display:flex;align-items:center;gap:8px}
.shape label:has(input){margin-left:auto}
input[type=color]{padding:2px;background:none;height:34px;width:36px;border:1px solid var(--line)}
select{padding:5px}
.color-hint{margin-top:4px}
.timing,.access,.combat{display:grid;grid-template-columns:1fr 1fr;gap:46px}
.timing .field,.access .field{margin-bottom:20px}
.timing>div+div,.access>div+div,.combat>div+div{border-left:1px solid var(--line);padding-left:36px}
.combat{gap:36px}
.combat h3{display:flex;align-items:center;gap:10px;margin-bottom:20px}
.combat svg{width:23px;height:23px;fill:none;stroke:var(--gold);stroke-width:1.55;stroke-linejoin:round;stroke-linecap:round}
.combat .field{margin-bottom:14px}
.combat .field:focus-within{color:var(--gold)}
.combat input[type=range]{margin-top:3px;scroll-margin-block:32px}
.combat input:focus-visible,dialog.pad-mode .combat input:focus{outline:1px solid var(--paper);outline-offset:2px}
.access-note{margin-top:20px;padding-top:12px;border-top:1px solid var(--line);color:var(--gold)}
.access-note:empty{display:none}
.access h3{margin-bottom:24px}
.switch{justify-content:space-between;gap:1em;cursor:pointer;min-height:54px;border-bottom:1px solid #ffffff15}
.switch input{appearance:none;width:45px;height:24px;background:#080f19;border:1px solid #526577;padding:4px 7px}
.switch input:before{content:'';display:block;margin-top:2px;width:10px;height:10px;transform:rotate(45deg);background:#8d9ba9}
.switch input:checked{border-color:var(--gold);background:#75542955}
.switch input:checked:before{background:var(--gold);margin-left:auto}
.test{gap:10px;flex-wrap:wrap}
.test button{height:52px}
.pendulum{position:relative;height:46px;margin:12px 12px 18px;
  background:linear-gradient(90deg,transparent 49%,#dfb96d26 49% 51%,transparent 51%),
    linear-gradient(90deg,transparent,var(--line),transparent) center/100% 1px no-repeat}
.pendulum:before{content:'';position:absolute;left:50%;height:100%;width:1px;background:var(--gold)}
.pendulum div{position:absolute;left:0;top:50%;width:14px;height:14px;background:#ffedbf;
  border:1px solid white;box-shadow:0 0 16px #dfb96d6e;transform:translate(-50%,-50%) rotate(45deg)}
.pad{touch-action:none;min-width:115px;user-select:none}
.feedback{font-size:15px;color:var(--paper);margin:14px 0 0;min-height:3em}
footer{justify-content:space-between;border-top:1px solid var(--line);padding:14px 28px}
.reset{border-color:transparent;color:var(--soft);background:none;text-decoration:underline;text-underline-offset:4px}
.gold{color:var(--ink);border-color:#ffdf99;background:#dfb96d;font-weight:700;min-width:115px}
.gold:hover{background:#ffdc97}
@media(max-width:720px){
  .content{padding:18px;gap:18px;flex-direction:column;min-height:0}
  section{width:100%}
  aside{width:min(100%,325px);align-self:center;height:330px;min-width:0;flex-shrink:0}
  .timing,.access,.combat{grid-template-columns:1fr;gap:6px}
  .timing>div+div,.access>div+div,.combat>div+div{border:none;padding:6px 0}
  .combat>div+div{margin-top:10px;border-top:1px solid var(--line);padding-top:16px}
  .combat h3{font-size:20px;margin-bottom:12px}
  .combat .field{margin-bottom:9px}
  #page0{padding:0}
  [role=tab]{font-size:12px;letter-spacing:.02em;padding:10px 2px}
  nav{padding:0 6px;gap:3px}
  h2{font-size:22px}
  header{padding:10px 12px;gap:10px}
  footer{padding:10px}
  .pad-help{display:none}
  button{padding:8px 10px}
  .keybed{gap:4px}
  .keybed button.wide{font-size:12px;flex:1.6}
}
@media(max-width:420px){
  header{gap:5px;padding-inline:8px}
  h2{font-size:20px}
  [role=tab]{font-size:11px;letter-spacing:0;padding-inline:2px}
  nav{gap:1px;padding:0 4px}
  footer{padding-inline:6px}
  .reset,.done{font-size:14px}
  .done{min-width:78px}
}
@media(min-width:721px) and (max-height:605px){
  header{padding-block:6px}
  footer{padding-block:8px}
  [role=tab]{padding-block:8px}
  .content:has(#page4:not([hidden])){min-height:0;padding-block:14px}
  .combat h3{margin-bottom:12px}
  .combat .field{margin-bottom:9px}
  .access-note{margin-top:10px;padding-top:8px}
}
@media(max-width:720px) and (max-height:750px){
  .content:has(#page4:not([hidden])){padding:12px}
  .combat{gap:0}
  .combat h3{margin-bottom:6px}
  .combat>div+div{margin-top:10px;padding-top:10px}
  .combat .field{margin-bottom:6px;font-size:14px}
  .combat input[type=range]{height:21px}
  .access-note{margin-top:5px;padding-top:7px}
}
@media(max-height:510px){
  header{padding-block:3px}
  h2{font-size:20px}
  footer{padding-block:6px}
  [role=tab]{padding-block:6px}
}
@media(max-height:300px){dialog[open]{overflow:auto}main{overflow:visible;min-height:auto}}
`

// Convert to the audible Web Audio clock before comparing against scheduled clicks.
export function audibleTime(audio, timestamp, now = performance.now()) {
  if (timestamp > 1e12) timestamp -= performance.timeOrigin
  const stamp = audio.getOutputTimestamp?.()
  if (stamp?.contextTime > 0 && stamp.performanceTime <= now+20 && now-stamp.performanceTime < 180) {
    return stamp.contextTime*1000 + timestamp - stamp.performanceTime
  }
  return (audio.currentTime-(audio.baseLatency||0)-(audio.outputLatency||0))*1000 + timestamp-now
}

function startClicks(audio, volume) {
  // Identical short transients with a fixed onset. Schedule on the device clock
  // in advance so layout, garbage collection and frame rate cannot shift them.
  const transient = audio.createBuffer(1,Math.round(.036*audio.sampleRate),audio.sampleRate)
  const data = transient.getChannelData(0)
  for (let i=0; i<data.length; i++) {
    const t=i/audio.sampleRate
    data[i]=Math.sin(t*2*Math.PI*1250)*Math.exp(-t*160)*Math.min(1,t*3800)*.36*volume
  }
  const start = audio.currentTime + .35
  for (let i=0; i<beatCount+warmup; i++) {
    const node = audio.createBufferSource()
    node.buffer = transient
    node.connect(audio.destination)
    node.start(start+i*period/1000)
  }
  return start*1000
}

export function createSettings(ctx,parent,settings,onClose) {
  normalizeSettings(settings)
  const host = document.createElement('div')
  const root = host.attachShadow({mode:'open'})
  root.innerHTML = '<style>'+styles+'</style>'+template
  parent.append(host)
  const $ = selector => root.querySelector(selector)
  const all = selector => Array.from(root.querySelectorAll(selector))
  const dialog = $('dialog'), tabs = all('[role=tab]'), reset = $('.reset')
  const instructions = $('.directions').textContent
  const preview = ctx.modules?.['haven/highway.js']?.createHighway({preview:true},$('.preview'))
  const listeners = new AbortController()
  const pressed = new Set()
  let count = 4, page = 0, capture = -1, trial, result, frame, chart
  let previewFrame, previewStart
  let confirmReset = false
  function save() {
    confirmReset = false
    reset.textContent = page ? 'Reset this page' : 'Reset '+count+'K'
    ctx.save()
  }
  function refresh(control) {
    const key = control.id, value = settings[key]
    if (control.type === 'checkbox') control.checked = value
    else control.value = value
    if (control.type === 'range') {
      const label = display(key,value)
      const part = (value-control.min)/(control.max-control.min)
      control.style.setProperty('--fill',part*100+'%')
      control.setAttribute('aria-valuetext',label)
      $('[data-for='+key+']').textContent = label
    }
  }
  function paint() {
    if (!dialog.open || page>1 || !preview) return
    const time = previewFrame ? (performance.now()-previewStart)%2400 : 0
    preview.draw({phase:'playing',chart,time,keys:settings.bindings[count],settings,pressed})
  }
  function sampleChart() {
    const notes = [
      [0,.09],[count-1,.23],[1,.34,.59],[count-2,.46],[0,.65],[count-1,.78],[2,.88],
    ].map(([lane,t,end],i)=>({lane,time:t*1160,...(end&&{end:end*1160}),defense:i>=3}))
    if (previewFrame) {
      notes.length = 0
      // Keep the test pattern's spacing constant so approach time affects speed.
      for (let i=0; i<24; i++) {
        const lane = [0,count-1,1,2,count-1,0,count-2,1][i%8]
        notes.push({lane,time:i*300,defense:i%8>=4})
      }
    }
    chart = {keys:count,notes}
    paint()
  }
  function animate() {
    paint()
    previewFrame = requestAnimationFrame(animate)
  }
  function playPreview(play) {
    cancelAnimationFrame(previewFrame)
    previewStart = performance.now()
    previewFrame = play ? requestAnimationFrame(animate) : null
    const control = $('.motion')
    control.title = play ? 'Pause note preview' : 'Play note preview'
    control.setAttribute('aria-label',control.title)
    $('.motion path').setAttribute('d',play ? 'M1 0H5V12H1ZM7 0H11V12H7Z' : 'M2 0L12 6L2 12Z')
    sampleChart()
  }
  function paletteHint() {
    $('.color-hint').textContent = settings.colorblind ? 'Colorblind mode overrides these colors.'
      : settings.offenseColor===settings.defenseColor ? 'Choose different colors to distinguish strike and guard.' : ''
    const limits=[settings.reduceMotion&&'Reduce motion',settings.reduceFlashes&&'Reduce flashes'].filter(Boolean)
    $('.access-note').textContent=limits.length?'Active in Sound & access · '+limits.join(' · '):''
  }
  function refreshAll() {
    for (const control of all('[data-setting]')) refresh(control)
    $('.muted').hidden = ctx.state?.settings?.sound !== false
    paletteHint()
    sampleChart()
  }
  function updateKeys(message='Try your keys here.') {
    const keys = settings.bindings[count]
    for (const [i,b] of all('[data-lane]').entries()) {
      const label = legend(keys[i])
      b.textContent = capture===i ? '…' : label
      b.setAttribute('aria-pressed',String(capture===i))
      b.setAttribute('aria-label',`Lane ${i+1}, ${label}. Rebind`)
      b.classList.toggle('wide',label.length>1)
      b.classList.toggle('pressed',pressed.has(i))
    }
    $('.message').textContent = message
    paint()
  }
  function setCount(n) {
    capture = -1
    count = n
    pressed.clear()
    confirmReset = false
    reset.textContent = page ? 'Reset this page' : 'Reset '+count+'K'
    for (const b of all('[data-count]')) b.setAttribute('aria-pressed',String(+b.dataset.count===count))
    $('.keybed').innerHTML = Array.from({length:count},(_,i)=>
      `<button data-number="${i+1}" data-lane="${i}"></button>`).join('')
    sampleChart()
    updateKeys()
  }
  function stopTest(message='') {
    if (trial) {
      cancelAnimationFrame(frame)
      trial.audio?.close().catch(()=>{})
      trial = null
    }
    result = null
    $('.directions').textContent = instructions
    $('.feedback').textContent = message
    $('.start').hidden = $('.check').hidden = false
    $('.pendulum').hidden = true
    $('.pad').hidden = $('.stop').hidden = $('.apply').hidden = true
    for (const input of all('#page2 input')) input.disabled = false
    reset.disabled = false
  }
  function finishTest() {
    if (trial.visual) {
      stopTest('Visual lead set to '+signed(settings.visualOffset)+'.')
      $('.check').focus()
      return
    }
    const measured = trial.analysis.result()
    stopTest()
    if (measured) {
      result = measured
      $('.feedback').textContent = `${result.samples} steady taps · Typical deviation ${result.spread} ms`
      $('.apply').textContent = 'Apply '+signed(result.offset)
      $('.apply').hidden = false
      $('.check').hidden = true
    } else {
      $('.feedback').textContent = 'No steady reading. Try again and tap with at least six clicks.'
    }
    $('.start').focus()
  }
  function testFrame() {
    if (!trial || !trial.start) return
    const elapsed = audibleTime(trial.audio,performance.now()) - trial.start - settings.audioOffset
    if (elapsed >= period*(warmup+beatCount-.5)) return finishTest()
    if (trial.visual) {
      // Cross center once per click. Use the exact visual offset convention
      // from play, with no CSS interpolation to introduce extra latency.
      const phase = (elapsed + settings.visualOffset)/period
      $('.pendulum div').style.left = (50 + 50*Math.sin(Math.PI*phase))+'%'
    } else if (!trial.ready && elapsed >= period*(warmup-.5)) {
      trial.ready = true
      $('.feedback').textContent = 'Tap with each click.'
    }
    frame = requestAnimationFrame(testFrame)
  }
  async function startTest(visual) {
    stopTest()
    if (ctx.state?.settings?.sound === false) return stopTest('Enable sound in the main menu first.')
    if (!settings.music) return stopTest('Turn up the music volume in Sound & access first.')
    const active = trial = {analysis:calibration(settings.audioOffset),visual}
    $('.start').hidden = $('.check').hidden = true
    $('.stop').hidden = false
    $('.pad').hidden = visual
    $('.pendulum').hidden = !visual
    for (const input of all('#page2 input')) input.disabled = !(visual && input.id==='visualOffset')
    if (visual) {
      $('.directions').textContent = 'Adjust Visual lead with the arrow keys until the diamond crosses the line on each click.'
      $('#visualOffset').focus()
    } else {
      if (dialog.classList.contains('pad-mode')) {
        $('.directions').textContent = 'Listen for four clicks, then tap A, a trigger or a bumper on each of the next twelve beats.'
      }
      $('.feedback').textContent = 'Listen for four clicks.'
      $('.pad').focus()
    }
    reset.disabled = true
    try {
      const audio = active.audio = new AudioContext({latencyHint:'interactive'})
      await audio.resume()
      if (active !== trial) return
      audio.onstatechange = () => {
        if (trial === active && audio.state !== 'running') stopTest('Audio interrupted. Start the test again.')
      }
      active.start = startClicks(audio,settings.music)
      testFrame()
    } catch {
      if (active === trial) stopTest('Audio unavailable. Check your output device and try again.')
    }
  }
  function tap(timestamp) {
    if (trial?.start && trial.analysis.tap(audibleTime(trial.audio,timestamp)-trial.start)) {
      $('.pad').textContent = `${trial.analysis.count} / ${beatCount}`
    }
  }
  function setPage(n) {
    stopTest()
    if (previewFrame) playPreview(false)
    page = n
    for (const [i,tab] of tabs.entries()) {
      tab.tabIndex = i===page ? 0 : -1
      tab.setAttribute('aria-selected',String(i===page))
      $('#page'+i).hidden = i!==page
    }
    $('aside').hidden = page>1 || !preview
    $('.motion').hidden = page!==1
    $('main').scrollTop = 0
    setCount(count)
    tabs[n].focus()
  }
  function close() {
    if (!dialog.open) return
    stopTest()
    if (previewFrame) playPreview(false)
    dialog.close()
    onClose?.()
  }
  function back() {
    if (capture>=0) { capture = -1; updateKeys('Canceled.') }
    else if (trial) {
      const start = trial.visual ? $('.check') : $('.start')
      stopTest('Test canceled.')
      start.focus()
    } else close()
  }
  function padMode(on) {
    dialog.classList.toggle('pad-mode',on)
    $('.pad-help').hidden = !on
  }
  let repeatAt = 0
  function pad(buttons,previous,direction) {
    if (!dialog.open) return
    const hit = n => buttons[n] && !previous[n]
    const now = performance.now()
    const horizontal = buttons[14] ? -1 : buttons[15] ? 1 : 0
    const adjust = hit(14)||hit(15)||horizontal && now>=repeatAt
    if (hit(9)) return close()
    if (!direction && !adjust && !hit(0) && !hit(1) && !hit(4) && !hit(5) && !hit(6) && !hit(7)) return
    padMode(true)
    if (hit(1)) return back()
    if (trial && !trial.visual) {
      if (hit(0) || hit(4) || hit(5) || hit(6) || hit(7)) tap(now)
      return
    }
    if (hit(4)||hit(5)) return setPage((page+(hit(4)?-1:1)+tabs.length)%tabs.length)
    const focus = root.activeElement
    if (adjust) {
      repeatAt = now + (hit(14)||hit(15) ? 420 : 85)
      if (tabs.includes(focus)) return setPage((page+horizontal+tabs.length)%tabs.length)
      if (focus?.type==='range' || focus?.type==='color' || focus?.tagName==='SELECT') {
        if (focus.type==='range') {
          if (horizontal>0) focus.stepUp()
          else focus.stepDown()
        } else if (focus.type==='color') {
          const colors = ['#51ceff','#ff766c','#ffbf45','#8effb3','#d699ff','#fffcf1']
          focus.value = colors[(colors.indexOf(focus.value)+horizontal+colors.length)%colors.length]
        } else focus.selectedIndex = (focus.selectedIndex+horizontal+focus.length)%focus.length
        focus.dispatchEvent(new Event('input',{bubbles:true}))
        return
      }
    }
    if (direction) {
      const controls = all('button,input,select').filter(el=>!el.disabled && el.tabIndex>=0 && el.getClientRects().length)
      const idx = controls.indexOf(focus)
      controls[(idx+direction+controls.length)%controls.length]?.focus()
    } else if (hit(0) && focus?.matches('button,input[type=checkbox]')) focus.click()
  }
  function down(e) {
    if (!dialog.open || e.isComposing) return
    padMode(false)
    e.stopImmediatePropagation()
    const code = e.code
    if (code==='Escape') {
      e.preventDefault()
      if (e.repeat) return
      back()
      return
    }
    if (e.metaKey || e.altKey || e.ctrlKey) return
    if (capture>=0) {
      if (code==='Tab') { capture=-1; updateKeys(); return }
      e.preventDefault()
      if (e.repeat) return
      const keys=settings.bindings[count], other=keys.indexOf(code)
      if (rebind(keys,capture,code)) {
        const message = other>=0 && other!==capture
          ? `Swapped lanes ${capture+1} and ${other+1}.`
          : `Lane ${capture+1} now uses ${legend(code)}.`
        capture = -1
        updateKeys(message)
        save()
      } else $('.message').textContent = 'Reserved key. Try a letter, number, arrow or punctuation key.'
      return
    }
    const lane = settings.bindings[count].indexOf(code)
    if (trial && !trial.visual && (code==='Space' || lane>=0) && root.activeElement !== $('.stop')) {
      e.preventDefault()
      if (!e.repeat) tap(e.timeStamp)
      return
    }
    const tab = tabs.indexOf(root.activeElement)
    if (tab>=0 && ['ArrowLeft','ArrowRight','Home','End'].includes(code)) {
      e.preventDefault()
      setPage(code==='Home' ? 0 : code==='End' ? tabs.length-1 :
        (tab+(code==='ArrowRight'?1:-1)+tabs.length)%tabs.length)
    } else if (!page && lane>=0 && !e.repeat) {
      if (code==='Space' && root.activeElement?.tagName==='BUTTON') return
      e.preventDefault()
      pressed.add(lane)
      updateKeys('Lane '+(lane+1)+' · '+legend(code))
    }
  }
  function up(e) {
    if (!dialog.open) return
    e.stopImmediatePropagation()
    if (pressed.delete(settings.bindings[count].indexOf(e.code))) updateKeys()
  }
  const captureOptions = {capture:true,signal:listeners.signal}
  window.addEventListener('keydown',down,captureOptions)
  window.addEventListener('keyup',up,captureOptions)
  window.addEventListener('blur',()=>{
    if (!dialog.open) return
    if (trial) stopTest('Test interrupted. Return to the game and try again.')
    capture = -1
    pressed.clear()
    updateKeys()
  },{signal:listeners.signal})
  const observer = new ResizeObserver(paint)
  observer.observe($('.preview'))
  dialog.addEventListener('cancel',e=>{ e.preventDefault(); back() })
  dialog.addEventListener('pointerdown',()=>padMode(false))
  dialog.addEventListener('click',e=>{
    const button = e.target.closest('button')
    if (!button) return
    if (button !== reset && confirmReset) {
      confirmReset = false
      reset.textContent = page ? 'Reset this page' : 'Reset '+count+'K'
    }
    if (tabs.includes(button)) setPage(tabs.indexOf(button))
    else if (button.matches('.done,.close')) close()
    else if (button.matches('.motion')) playPreview(!previewFrame)
    else if (button.matches('[data-count]')) setCount(+button.dataset.count)
    else if (button.matches('[data-lane]')) {
      const lane = +button.dataset.lane
      capture = capture===lane ? -1 : lane
      pressed.clear()
      updateKeys(capture<0 ? 'Canceled.' : 'Press a new key for lane '+(lane+1)+'.')
    } else if (button===reset) {
      if (!confirmReset) {
        confirmReset = true
        reset.textContent = 'Confirm reset'
        return
      }
      const fresh = defaults()
      if (!page) settings.bindings[count] = fresh.bindings[count]
      else for (const key of resetFields[page]) settings[key] = fresh[key]
      stopTest()
      setCount(count)
      refreshAll()
      save()
    } else if (button.matches('.start,.check')) {
      $('.pad').textContent = 'Tap'
      startTest(button.matches('.check'))
    } else if (button.matches('.stop')) {
      stopTest('Test canceled.')
      $('.start').focus()
    } else if (button.matches('.apply') && result) {
      settings.inputOffset = result.offset
      refresh($('#inputOffset'))
      save()
      stopTest('Input delay set to '+signed(settings.inputOffset)+'.')
      $('.start').focus()
    } else if (button.matches('.pad') && !e.detail) tap(e.timeStamp)
  })
  $('.pad').addEventListener('pointerdown',e=>{
    if (e.isPrimary && e.button===0) tap(e.timeStamp)
  })
  dialog.addEventListener('focusout',e=>{
    if (capture>=0 && e.target.matches('[data-lane]')) {
      capture = -1
      updateKeys()
    }
  })
  dialog.addEventListener('input',e=>{
    const input = e.target
    if (!input.matches('[data-setting]')) return
    settings[input.id] = input.type==='range' ? input.valueAsNumber
      : input.type==='checkbox' ? input.checked : input.value
    if (result) stopTest()
    refresh(input)
    paletteHint()
    sampleChart()
    save()
  })
  return {
    open(keyCount=4) {
      if (listeners.signal.aborted || dialog.open) return
      count = Number.isInteger(keyCount) && keyCount>=4 && keyCount<=7 ? keyCount : 4
      padMode(!!ctx.state?.gamepad)
      dialog.showModal()
      setPage(0)
      refreshAll()
    },
    get isOpen() { return dialog.open },
    pad,
    close,
    dispose() {
      stopTest()
      cancelAnimationFrame(previewFrame)
      listeners.abort()
      observer.disconnect()
      if (dialog.open) dialog.close()
      preview?.dispose()
      host.remove()
    },
  }
}
