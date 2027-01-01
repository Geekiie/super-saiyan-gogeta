const rooms = [
  'Switchgear', 'Discharge', 'Pumps',
  'Turbines', 'Exchange', 'Archive',
  'Lockers', 'Arrivals', 'Security'
]

const clock = seconds => [Math.floor(seconds / 60), Math.floor(seconds % 60)]
  .map(n => String(n).padStart(2, '0')).join(':')
const coord = x => 264 + 20 * x

function plan() {
  const divider = 'M0 0H46M114 0H206M274 0H366M434 0H480'
  const marker = (name, color) => `
    <g id="${name}" fill="${color}">
      <path class="beam" d="M0 0L-30 -57Q0 -72 30 -57Z" opacity=".18"/>
      <circle r="12" fill="#031216" stroke="${color}" stroke-width="1.4"/>
      <path d="M0 -10L7 7 0 4 -7 7Z"/>
      <path class="wound" d="M-7 0H7M0 -7V7" stroke="#ff7766" stroke-width="5"/>
    </g>`
  return `<svg viewBox="0 0 528 528" role="img" aria-label="Relay 09 floor plan">
    <defs>
      <pattern id="grid" width="20" height="20" x="24" y="24" patternUnits="userSpaceOnUse">
        <path d="M0 20V0H20" fill="none" stroke="#83c7d4" stroke-opacity=".18"/>
      </pattern>
      <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <path d="M0 0V7" stroke="#77b0bc" stroke-width="3" stroke-opacity=".3"/>
      </pattern>
      <clipPath id="building"><rect x="24" y="24" width="480" height="480"/></clipPath>
    </defs>
    <rect x="24" y="24" width="480" height="480" fill="#09242e"/>
    <rect id="occupied" width="160" height="160" fill="#51f2e2" opacity=".11"/>
    <g clip-path="url(#building)">
      <rect width="528" height="528" fill="url(#grid)"/>
      <path id="equipment" fill="url(#hatch)" stroke="#78bfd1" stroke-opacity=".42"/>
    </g>
    <g text-anchor="middle" fill="#89b0ba" font-size="13">
      ${[0,1,2].map(i => `<text x="${104+160*i}" y="15">${'ABC'[i]}</text>
        <text x="10" y="${108+160*i}">${i+1}</text>`).join('')}
    </g>
    <g stroke="#a1d6de" stroke-width="3.5" fill="none" stroke-linecap="square">
      <rect x="24" y="24" width="480" height="480"/>
      ${[184,344].map(n => `<path transform="translate(24 ${n})" d="${divider}"/>
       <path transform="translate(${n} 24) rotate(90)" d="${divider}"/>`).join('')}
    </g>
    <g fill="#d6f3f4" text-anchor="middle" class="room-names">
      ${rooms.map((room,i) => `<text x="${104+i%3*160}" y="${110+Math.floor(i/3)*160}">${room.toUpperCase()}</text>`).join('')}
    </g>
    <g id="target">
      <circle r="16" fill="none" stroke="#ffd084" stroke-width="1.5" class="ping"/>
      <path d="M0 -11L11 0 0 11 -11 0Z" fill="#ffc46a" stroke="#332006" stroke-width="2"/>
      <circle r="3" fill="#412502"/>
    </g>
    ${marker('partner','#f3faff')}${marker('you','#6ef5db')}
    <path d="M517 52V26L511 36M517 26L523 36" stroke="#aed2d7" fill="none" stroke-width="1.7"/>
    <text x="517" y="68" fill="#aed2d7" font-size="12" text-anchor="middle">N</text>
    <text x="24" y="522" fill="#9ebec6" font-size="12" letter-spacing="2">09 / SERVICE LEVEL</text>
    <path d="M424 512V519H504V512M464 512V519" stroke="#9ebec6" stroke-width="2" fill="none"/>
    <text x="414" y="522" fill="#9ebec6" font-size="12" text-anchor="end">4 m</text>
  </svg>`
}

const css = `
  :host{position:fixed;inset:0;z-index:2;pointer-events:none;color:#edfaf9;
    --cyan:#82e6d7;--dim:#a7c3c7;--amber:#ffca73;--edge:clamp(15px,3.6vmin,50px);
    --label:700 1em/1.15 'Barlow Condensed',sans-serif;
    font:600 clamp(12px,1.48vmin,19px)/1.4 Barlow,sans-serif;letter-spacing:.015em;
    text-shadow:0 1px 4px #000,0 0 12px #000}
  :host([hidden]),[hidden]{display:none!important}
  *{box-sizing:border-box}
  .mono,svg{font-family:Consolas,'Courier New',monospace;font-variant-numeric:tabular-nums}
  .tag{font:var(--label);text-transform:uppercase;letter-spacing:.18em;color:var(--dim)}
  .line{display:flex;align-items:center;gap:.65em}
  .dim{color:var(--dim)}
  .amber{color:var(--amber)}
  .aqua{color:var(--cyan)}
  .scrim,#danger,.cover{position:absolute;inset:0}
  .scrim{background:linear-gradient(#02090bb3,transparent 18%,transparent 82%,#010508ba)}
  #danger{background:radial-gradient(ellipse at center,transparent 36%,#6314063d 66%,#b12610b0);
    transition:opacity .2s;animation:breath 1.35s ease-in-out infinite alternate}
  @keyframes breath{to{transform:scale(1.11)}}
  #task,#tracking,#lamp,#keys{position:absolute}
  #task{left:var(--edge);top:var(--edge);max-width:55vw}
  .emblem{display:inline-block;width:1.68em;height:1em;transform:skew(-24deg);margin-left:.25em;
    background:repeating-linear-gradient(90deg,currentColor 0 21%,transparent 21% 33%)}
  #objective{font:700 1.6em/1.13 'Barlow Condensed',sans-serif;margin:.38em 0 .42em;letter-spacing:.02em}
  #ticks{display:grid;grid-template-columns:repeat(6,1fr);width:13.75em;gap:4px}
  #ticks i{height:4px;background:#335058;box-shadow:0 0 4px #000}
  #ticks .done{background:var(--cyan)}
  #ticks .next{background:var(--amber);box-shadow:0 0 7px #ffc0488a}
  #tracking{right:var(--edge);top:var(--edge);text-align:right}
  #room{font:var(--label);font-size:1.44em;text-transform:uppercase;letter-spacing:.09em}
  #elapsed{color:var(--cyan);font-size:1.06em;letter-spacing:.08em}
  #crew{margin-top:.5em;font-size:.94em}
  #lamp,#keys{bottom:var(--edge)}
  #lamp{left:var(--edge)}
  #lamp svg{width:2.1em;height:2.1em}
  #lamp.off{color:var(--dim)}
  #lamp.off .rays{display:none}
  #keys{right:var(--edge);display:flex;gap:1.5em;color:#d6e6e8}
  kbd{font:700 .92em/1.2 Consolas,monospace;border:1px solid #adc7cc8c;color:#f6ffff;
    border-radius:3px;background:#09181ed4;min-width:1.8em;padding:.2em .37em;text-align:center}
  #dot{position:absolute;left:50%;top:50%;width:4px;height:4px;background:#e8fff7;
    border-radius:50%;box-shadow:0 0 3px #000,0 0 0 1px #0008;transform:translate(-50%,-50%)}
  #prompt,#notice,#fallen{position:absolute;left:50%;transform:translateX(-50%);text-align:center;
    width:max-content;max-width:min(80vw,46em)}
  #prompt{top:58%;background:#081416ed;border-bottom:2px solid var(--amber);font-size:1.21em;padding:.55em .95em}
  #prompt kbd{color:var(--amber);border-color:#fdc56b99}
  #notice{bottom:14%;padding:.6em 1.1em;font-size:1.24em;background:#020809c9;border-left:2px solid var(--cyan)}
  #fallen{top:42%;color:#ffbba6;background:#230603cf;padding:1em 2em;border-top:2px solid #fa7255}
  #fallen strong{font:var(--label);font-size:2.2em;letter-spacing:.08em}
  .cover{display:grid;place-content:center;background:#01080bc9}
  #sheet{width:min(76vh,90vw,840px);padding:1.35em;background:#06191ff7;border:1px solid #57858e;
    box-shadow:0 1em 8em #000a,inset 0 0 4em #081d23}
  #sheet svg{display:block;width:100%;height:auto;margin:.55em 0}
  .room-names{font:700 17px 'Barlow Condensed',sans-serif;letter-spacing:1px;
    paint-order:stroke;stroke:#09242e;stroke-width:5px;stroke-linejoin:round}
  .ping{animation:sonar 1.8s infinite ease-out;transform-origin:0 0}
  @keyframes sonar{from{transform:scale(.75)}to{transform:scale(1.7);opacity:0}}
  #sheet .line{justify-content:space-between}
  #legend{border-top:1px solid #47727b;padding-top:.8em}
  #legend span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
  #legend span::before{content:'';display:inline-block;width:.62em;height:.62em;
    border-radius:50%;background:currentColor;margin-right:.55em}
  #legend #destination::before{border-radius:0;transform:rotate(45deg)}
  #report{background:radial-gradient(ellipse at 50% 56%,#173537bf,#020a0cfa 85%);text-align:center}
  #report .line{justify-content:center}
  .stamp{font:700 min(13vmin,154px)/1 'Barlow Condensed',sans-serif;letter-spacing:.025em;
    margin:2.5vmin auto 4vmin;text-shadow:0 0 .6em #82e6d741}
  .stats{border-block:1px solid #68939675;padding:1.6em .25em;margin-bottom:3.2em;
    display:flex;justify-content:space-evenly;gap:1em;background:#05141666}
  .stats b{display:block;font-size:1.95em;line-height:1.5}
  .replay{font-size:1.24em;gap:2em}
  #report kbd{margin-right:.55em}
  @media(max-width:660px){#keys{gap:.64em;font-size:.88em}#lamp .tag{display:none}#sheet{padding:.8em}}
  @media(max-height:540px){#sheet{width:min(68vh,90vw);padding:.65em;font-size:10px}.stats{margin-bottom:1em;padding:.5em}}
  @media(prefers-reduced-motion:reduce){#danger,.ping{animation:none}}
`

export function createNightHud(state) {
  const host = document.createElement('div')
  host.hidden = true
  const root = host.attachShadow({mode:'open'})
  root.innerHTML = `<style>${css}</style>
    <div class="scrim"></div><div id="danger"></div>
    <div id="normal">
      <div id="task">
        <div class="line tag"><i class="emblem aqua"></i><span class="aqua">Relay 09</span> · Night Shift</div>
        <div id="objective"></div>
        <div class="line"><div id="ticks"><i></i><i></i><i></i><i></i><i></i><i></i></div>
          <span class="mono dim" id="total"></span></div>
      </div>
      <div id="tracking"><div id="room"></div><span class="mono" id="elapsed"></span><div id="crew"></div></div>
      <div id="dot"></div>
      <div id="prompt" class="line"><kbd data-button="use"></kbd><span id="action"></span></div>
      <div id="notice" role="status"></div>
      <div id="lamp" class="line aqua">
        <svg viewBox="0 0 36 28" fill="none" stroke="currentColor" stroke-width="1.8">
          <path d="M2 11H14L20 6H24V22H20L14 17H2ZM19 8V20"/>
          <path d="M27 9L34 5M27 14H35M27 19L34 23" class="rays"/>
        </svg>
        <span class="tag" id="light"></span>
      </div>
      <div id="keys">
        <span class="line"><kbd data-button="use"></kbd>Use</span>
        <span class="line"><kbd data-button="map"></kbd>Map</span>
        <span class="line"><kbd data-button="light"></kbd>Light</span>
        <span class="line"><kbd data-button="run"></kbd>Sprint</span>
      </div>
    </div>
    <div id="map" class="cover" hidden>
      <div id="sheet">
        <div class="line"><span class="tag aqua">Relay 09 · Floor plan</span><span>Close <kbd data-button="map"></kbd></span></div>
        ${plan()}
        <div id="legend" class="line"><span class="aqua">You</span><span id="partnerKey">Partner</span>
          <span id="destination" class="amber"></span></div>
      </div>
    </div>
    <div id="fallen" hidden><strong>INCAPACITATED</strong><div id="recovery" class="mono"></div></div>
    <div id="report" class="cover" hidden>
      <div>
        <div class="tag line aqua"><i class="emblem"></i>Relay 09 · Shift report</div>
        <div class="stamp">SHIFT COMPLETE</div>
        <div class="stats">
          <div><span class="tag">Elapsed</span><b class="mono" id="time"></b></div>
          <div><span class="tag">Stations</span><b class="aqua mono">06/06</b></div>
          <div><span class="tag">Bites</span><b class="amber mono" id="bites"></b></div>
        </div>
        <div class="line replay"><span><kbd data-button="use"></kbd>Play again</span><span><kbd>Esc</kbd>Worlds</span></div>
      </div>
    </div>`
  document.body.append(host)
  const ui = Object.fromEntries([...root.querySelectorAll('[id]')].map(node => [node.id,node]))
  const buttons = [...root.querySelectorAll('[data-button]')]
  function text(node,value) {
    const next = String(value ?? '')
    if (node.textContent!==next) node.textContent=next
  }
  function show(node,visible) {
    if (node.hidden === !!visible) node.hidden=!visible
  }
  function marker(node, player) {
    node.style.display = player ? '' : 'none'
    if (!player) return
    node.setAttribute('transform',`translate(${coord(player.x)} ${coord(player.z)}) rotate(${-player.yaw*180/Math.PI})`)
    node.querySelector('.beam').style.display = player.light && !player.down ? '' : 'none'
    node.querySelector('.wound').style.display = player.down ? '' : 'none'
  }
  let lastBoxes, pad, lastStage=-1
  function map(data) {
    const {goal,peer} = data
    const {self,nightBoxes} = state
    if (nightBoxes && nightBoxes!==lastBoxes) {
      lastBoxes=nightBoxes
      ui.equipment.setAttribute('d',nightBoxes.filter(b => b.w<6 && b.d<6).map(b =>
        `M${coord(b.x-b.w/2)} ${coord(b.z-b.d/2)}h${20*b.w}v${20*b.d}h${-20*b.w}Z`).join(' '))
    }
    const cell = x => 24+160*Math.max(0,Math.min(2,Math.floor((x+12)/8)))
    ui.occupied.setAttribute('x',cell(self.x))
    ui.occupied.setAttribute('y',cell(self.z))
    marker(ui.you,self)
    marker(ui.partner,peer)
    show(ui.partnerKey,peer)
    text(ui.partnerKey,peer?.down ? 'Partner down' : 'Partner')
    ui.target.style.display=goal ? '' : 'none'
    if (goal) ui.target.setAttribute('transform',`translate(${coord(goal.x)} ${coord(goal.z)})`)
    show(ui.destination,goal)
    text(ui.destination,goal?.name || data.objective)
  }
  function update(data) {
    const visible=(state.locked || state.gamepad) && !state.paused && !state.settingsOpen
    show(host,visible)
    if (!visible) return
    const {stage,elapsed,down,threat,peer,notice,prompt,revive}=data
    const won=stage>=6
    if (pad!==!!state.gamepad) {
      pad=!!state.gamepad
      const keys=pad ? {use:'A',map:'Y',light:'B',run:'LT'} : {use:'E',map:'M',light:'F',run:'Shift'}
      for(const node of buttons) text(node,keys[node.dataset.button])
    }
    show(ui.normal,!won && !data.map)
    show(ui.report,won)
    show(ui.map,!won && data.map)
    show(ui.fallen,!won && down>0 && !data.map)
    if (won) {
      text(ui.time,clock(elapsed))
      text(ui.bites,data.catches ?? 0)
      return
    }
    ui.danger.style.opacity=down>0 ? '1' : String(Math.max(0,Math.min(1,threat||0)))
    if (data.map) return map(data)
    if (lastStage!==stage) {
      lastStage=stage
      Array.from(ui.ticks.children).forEach((bar,i) => {
        bar.className=i<stage?'done':i===stage?'next':''
      })
      text(ui.total,stage+'/6')
    }
    text(ui.objective,data.objective)
    text(ui.elapsed,clock(elapsed))
    text(ui.room,data.room)
    text(ui.crew,peer ? (peer.down ? 'Partner down' : 'Partner online') : '')
    ui.crew.className=peer?.down?'amber':'dim'
    show(ui.dot,!down)
    show(ui.prompt,!down && (prompt || revive))
    text(ui.action,prompt || (revive ? 'Revive partner' : ''))
    show(ui.notice,notice)
    text(ui.notice,notice)
    if (down>0) text(ui.recovery,'Recovery in '+Math.ceil(down)+' s')
    ui.lamp.classList.toggle('off',!state.self.light)
    text(ui.light,state.self.light?'Light on':'Light off')
  }
  return {update,dispose:()=>host.remove()}
}
