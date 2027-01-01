// Use the same metre coordinates as the play space, including the L-shaped
// accounting department and the open junction outside reception.
const rooms = {
  manager:    ["Manager’s office", -9.5, -9, 'M-12 -12H-7V-6H-12Z'],
  accounting: ['Accounting', -6.8, -3.72, 'M-7 -12H-1.65V-1.5H-12V-6H-7Z'],
  office:     ['Open office', 6.825, -6.75, 'M1.65 -12H12V-1.5H1.65Z'],
  break:      ['Break room', -6.825, 3.75, 'M-12 1.5H-1.65V6H-12Z'],
  conference: ['Conference', 6.825, 3.75, 'M1.65 1.5H12V6H1.65Z'],
  it:         ['IT', -8.5, 9, 'M-12 6H-5V12H-12Z'],
  reception:  ['Reception', 0, 9, 'M-5 6H5V12H-5Z'],
  security:   ['Security', 8.5, 9, 'M5 6H12V12H5Z'],
  hall:       ['Main hallway', 0, 0, 'M-1.65 -12H1.65V-1.5H12V1.5H1.65V6H-1.65V1.5H-12V-1.5H-1.65Z']
}

function zone({x,z}) {
  if (z>=6) return x<-5?'it':x>5?'security':'reception'
  if (Math.abs(x)<=1.65 || Math.abs(z)<=1.5) return 'hall'
  if (z>1.5) return x<0?'break':'conference'
  if (x<=-7 && z<=-6) return 'manager'
  return x<0?'accounting':'office'
}

export function room(p) {
  if(Math.abs(p.x)<=1.65 && p.z<-7.6) return 'Elevator'
  return rooms[zone(p)][0]
}

const clock = seconds => [Math.floor(seconds / 60), Math.floor(seconds % 60)]
  .map(n => String(n).padStart(2, '0')).join(':')
const coord = x => 264 + 20 * x

const rect = r => `M${r.x-r.w/2} ${r.z-r.d/2}h${r.w}v${r.d}h${-r.w}Z`

// Split walls around the same doorways the collision solver uses.
function wallSegments([vertical,fixed,lo,hi,doors]) {
  let edge=lo, path=''
  function segment(end) {
    if (end>edge) path+=vertical ? `M${fixed} ${edge}V${end}` : `M${edge} ${fixed}H${end}`
  }
  for(const [mid] of [...(doors || [])].sort((a,b)=>a[0]-b[0])) {
    segment(Math.min(hi,mid-1.1))
    edge=Math.max(edge,mid+1.1)
  }
  segment(hi)
  return path
}

function plan({rooms:extra,walls:partitions}) {
  // One wing, reflected across the hall. Leave a 2.2 m gap at each door.
  const walls = `M1.65 -12V-7.6M1.65 -5.4V-1.5H3.4M5.6 -1.5H12
    M1.65 6V1.5H3.4M5.6 1.5H12M1.65 6H7.9M10.1 6H12M5 6V7.9M5 10.1V12`
  const marker = (name, color) => `
    <g id="${name}" fill="${color}">
      <path class="beam" d="M0 0L-30 -57Q0 -72 30 -57Z" opacity=".18"/>
      <circle r="12" fill="#0b110f" stroke="${color}" stroke-width="1.4"/>
      <path d="M0 -10L7 7 0 4 -7 7Z"/>
      <path class="wound" d="M-7 0H7M0 -7V7" stroke="#ff7766" stroke-width="5"/>
    </g>`
  return `<svg id="floor" viewBox="-486 -246 1500 1020" role="img" aria-label="Wren &amp; Co. office emergency plan">
    <defs>
      <pattern id="grid" width="20" height="20" x="24" y="24" patternUnits="userSpaceOnUse">
        <path d="M0 20V0H20" fill="none" stroke="#bcc3a9" stroke-opacity=".085"/>
      </pattern>
      <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <path d="M0 0V7" stroke="#cdd3b8" stroke-width="3" stroke-opacity=".18"/>
      </pattern>
      <clipPath id="building"><rect x="-456" y="-216" width="1440" height="960"/></clipPath>
    </defs>
    <rect x="-456" y="-216" width="1440" height="960" fill="#171e19"/>
    <g transform="translate(264 264) scale(20)">
      <path d="${extra.map(rect).join('')}" fill="#111612"/>
      <path d="${extra.filter(r=>r.station).map(rect).join('')}" fill="#24231c"/>
      <path d="${rooms.hall[3]}" fill="#303630"/>
      <path id="occupied" fill="#90c7aa" opacity=".21"/>
    </g>
    <g clip-path="url(#building)">
      <rect x="-456" y="-216" width="1440" height="960" fill="url(#grid)"/>
      <path id="equipment" fill="url(#hatch)" stroke="#c2c8b1" stroke-opacity=".23"/>
    </g>
    <g transform="translate(264 264) scale(20)" stroke="#b8bca9" stroke-width=".19" fill="none" stroke-linecap="square">
      <rect x="-36" y="-24" width="72" height="48" stroke-width=".32"/>
      <path d="${partitions.filter(w=>!w[5]).map(wallSegments).join('')}"/>
      <path d="${partitions.filter(w=>w[5]).map(wallSegments).join('')}" stroke="#8badad" stroke-width=".23"/>
      <path d="${walls}"/>
      <path transform="scale(-1 1)" d="${walls}"/>
      <path d="M-7 -12V-6H-8.4M-10.6 -6H-12"/>
      <path d="M-1.28 -11.87V-10.92H1.28V-11.87M0 -11.87V-10.92" stroke="#eeaa83" fill="#603326" stroke-width=".08"/>
    </g>
    <g fill="#d9ddc9" text-anchor="middle" class="room-names">
      ${Object.entries(rooms).map(([id,[name,x,z]])=>id==='manager'
        ? '<text x="74" y="80" style="font-size:17px">MANAGER’S<tspan x="74" dy="20">OFFICE</tspan></text>'
        : `<text x="${coord(x)}" y="${coord(z)+7}">${name.toUpperCase()}</text>`).join('')}
      <text x="264" y="68" fill="#f4ac86" style="font-size:14px">ELEVATOR</text>
      <g id="annexes"></g>
    </g>
    <g id="target">
      <circle r="16" fill="none" stroke="#ffd084" stroke-width="1.5" class="ping"/>
      <path d="M0 -11L11 0 0 11 -11 0Z" fill="#ffc46a" stroke="#332006" stroke-width="2"/>
      <circle r="3" fill="#412502"/>
    </g>
    ${marker('partner','#fff9ef')}${marker('you','#8ee9b5')}
    <path d="M1000 -180V-214L991 -200M1000 -214L1009 -200" stroke="#adb5a2" fill="none" stroke-width="2.4"/>
    <text x="1000" y="-158" fill="#adb5a2" font-size="18" text-anchor="middle">N</text>
    <text x="-456" y="768" fill="#adb5a2" font-size="18" letter-spacing="2">72 × 48 m · STAFF ONLY</text>
    <path d="M824 754V764H984V754M904 754V764" stroke="#adb5a2" stroke-width="3" fill="none"/>
    <text x="812" y="768" fill="#adb5a2" font-size="18" text-anchor="end">8 m</text>
  </svg>`
}

const css = `
  :host{position:fixed;inset:0;z-index:2;pointer-events:none;color:#e3e2d6;
    --cyan:#a0c7b0;--dim:#b3b9aa;--amber:#efb16e;--edge:clamp(15px,3.6vmin,50px);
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
  .scrim{background:radial-gradient(ellipse at 50% 48%,transparent 38%,#0003 63%,#0009 100%),
    linear-gradient(#000b,transparent 21%,transparent 76%,#000d)}
  #danger{background:radial-gradient(ellipse at center,transparent 36%,#6314063d 66%,#b12610b0);
    transition:opacity .2s;animation:breath 1.35s ease-in-out infinite alternate}
  @keyframes breath{to{transform:scale(1.11)}}
  #task,#tracking,#lamp,#keys,#stealth{position:absolute}
  #task{left:var(--edge);top:var(--edge);max-width:55vw}
  .company{display:inline-flex;align-items:center;gap:.42em;text-transform:none;
    font:700 1.28em/1 Georgia,'Times New Roman',serif;color:#e2decb;letter-spacing:-.035em}
  .company::before{content:'W';display:grid;place-items:center;width:1.26em;height:1.26em;
    background:#722c24;color:#efdfc3;font:700 .9em Georgia,serif;border:1px solid #d8b79973}
  #objective{font:700 1.6em/1.13 'Barlow Condensed',sans-serif;margin:.38em 0 .42em;letter-spacing:.02em}
  #ticks{display:grid;grid-template-columns:repeat(6,1fr);width:13.75em;gap:4px}
  #ticks i{height:3px;background:#414640;box-shadow:0 0 4px #000}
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
  #stealth{left:var(--edge);bottom:calc(var(--edge) + 2.65em)}
  #meter{display:flex;align-items:end;height:1.1em;gap:2px}
  #meter i{display:block;width:.3em;background:#434940;border-radius:1px;box-shadow:0 0 3px #000}
  #meter i.on{background:var(--cyan)}
  #meter i.on:nth-child(n+6){background:var(--amber)}
  #meter i.on:nth-child(n+9){background:#ff7562}
  #posture{font-size:.91em;letter-spacing:.13em}
  #posture.low{color:#a1d6af}
  #keys{right:var(--edge);display:flex;gap:1.5em;color:#d4d4c9}
  kbd{font:700 .92em/1.2 Consolas,monospace;border:1px solid #b0b3a379;color:#e3e6dc;
    border-radius:2px;background:#090b09e8;min-width:1.8em;padding:.2em .37em;text-align:center}
  #dot{position:absolute;left:50%;top:50%;width:4px;height:4px;background:#e8fff7;
    border-radius:50%;box-shadow:0 0 3px #000,0 0 0 1px #0008;transform:translate(-50%,-50%)}
  #prompt,#notice,#fallen{position:absolute;left:50%;transform:translateX(-50%);text-align:center;
    width:max-content;max-width:min(80vw,46em)}
  #prompt{top:58%;background:#0c0e0af0;border-bottom:2px solid var(--amber);font-size:1.21em;padding:.55em .95em}
  #prompt kbd{color:var(--amber);border-color:#fdc56b99}
  #notice{bottom:14%;padding:.6em 1.1em;font-size:1.24em;background:#060705dc;border-left:2px solid var(--cyan)}
  #fallen{top:42%;color:#ffbba6;background:#230603cf;padding:1em 2em;border-top:2px solid #fa7255}
  #fallen strong{font:var(--label);font-size:2.2em;letter-spacing:.08em}
  .cover{display:grid;place-content:center;background:#020403d4}
  #sheet{width:min(118vh,96vw,1650px);padding:1.12em;background:#0d100efc;border:1px solid #575d52;
    box-shadow:0 1em 8em #000c,inset 0 0 4em #0007}
  #sheet .head{border-bottom:1px solid #6d7567;padding:.25em 0 .8em}
  #sheet .head .tag{color:#d7987d;letter-spacing:.13em}
  #sheet svg{display:block;width:100%;aspect-ratio:1500/1020;margin:.4em 0;overflow:hidden}
  #zoomInfo{font-size:.9em;letter-spacing:.04em;color:#b8c9bc}
  .room-names{font:700 21px 'Barlow Condensed',sans-serif;letter-spacing:.8px;
    paint-order:stroke;stroke:#161c19;stroke-width:4px;stroke-linejoin:round}
  .ping{animation:sonar 1.8s infinite ease-out;transform-origin:0 0}
  @keyframes sonar{from{transform:scale(.75)}to{transform:scale(1.7);opacity:0}}
  #sheet .line{justify-content:space-between}
  #legend{border-top:1px solid #596355;padding-top:.8em}
  #legend .aqua{color:#8ee9b5}
  #legend span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
  #legend span::before{content:'';display:inline-block;width:.62em;height:.62em;
    border-radius:50%;background:currentColor;margin-right:.55em}
  #legend #destination::before{border-radius:0;transform:rotate(45deg)}
  #report{background:radial-gradient(ellipse at 50% 56%,#222a23bf,#040604fa 85%);text-align:center}
  #report .line{justify-content:center}
  .stamp{font:700 min(13vmin,154px)/1 'Barlow Condensed',sans-serif;letter-spacing:.025em;
    margin:2.5vmin auto 4vmin;text-shadow:0 0 .6em #b3c5a62e}
  .stats{border-block:1px solid #79867975;padding:1.6em .25em;margin-bottom:3.2em;
    display:flex;justify-content:space-evenly;gap:1em;background:#06070566}
  .stats b{display:block;font-size:1.95em;line-height:1.5}
  .replay{font-size:1.24em;gap:2em}
  #report kbd{margin-right:.55em}
  @media(max-width:780px){#keys{gap:.64em;font-size:.88em}#lamp .tag{display:none}#sheet{padding:.8em}#zoomInfo{display:none}}
  @media(max-width:480px){#keys{max-width:77vw;flex-wrap:wrap;justify-content:end}#stealth{bottom:calc(var(--edge) + 4.6em)}}
  @media(max-height:540px){#sheet{width:min(103vh,94vw);padding:.65em;font-size:10px}.stats{margin-bottom:1em;padding:.5em}}
  @media(prefers-reduced-motion:reduce){#danger,.ping{animation:none}}
`

export function createNightHud(state, floorPlan={rooms:[],walls:[]}) {
  const host = document.createElement('div')
  host.hidden = true
  const root = host.attachShadow({mode:'open'})
  root.innerHTML = `<style>${css}</style>
    <div class="scrim"></div><div id="danger"></div>
    <div id="normal">
      <div id="task">
        <div class="line tag"><span class="company">Wren &amp; Co.</span> · Night Shift</div>
        <div id="objective"></div>
        <div class="line"><div id="ticks"><i></i><i></i><i></i><i></i><i></i><i></i></div>
          <span class="mono dim" id="total"></span></div>
      </div>
      <div id="tracking"><div id="room"></div><span class="mono" id="elapsed"></span><div id="crew"></div></div>
      <div id="dot"></div>
      <div id="prompt" class="line"><kbd data-button="use"></kbd><span id="action"></span></div>
      <div id="notice" role="status"></div>
      <div id="stealth" class="line">
        <div id="meter" aria-label="Movement noise">${Array.from({length:10},(_,i)=>`<i style="height:${27+i*8}%"></i>`).join('')}</div>
        <span class="tag" id="posture"></span>
      </div>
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
        <span class="line"><kbd data-button="crouch"></kbd>Crouch</span>
        <span class="line"><kbd data-button="jump"></kbd>Jump</span>
        <span class="line"><kbd data-button="run"></kbd>Sprint</span>
      </div>
    </div>
    <div id="map" class="cover" hidden>
      <div id="sheet">
        <div class="line head"><span class="company">Wren &amp; Co.</span><span class="tag">Emergency plan</span><span id="zoomInfo"></span><span>Close <kbd data-button="map"></kbd></span></div>
        ${plan(floorPlan)}
        <div id="legend" class="line"><span class="aqua">You</span><span id="partnerKey">Partner</span>
          <span id="destination" class="amber"></span></div>
      </div>
    </div>
    <div id="fallen" hidden><strong>YOU DIED</strong><div id="recovery" class="mono"></div></div>
    <div id="report" class="cover" hidden>
      <div>
        <div class="tag line"><span class="company">Wren &amp; Co.</span> · Shift report</div>
        <div class="stamp">SHIFT COMPLETE</div>
        <div class="stats">
          <div><span class="tag">Elapsed</span><b class="mono" id="time"></b></div>
          <div><span class="tag">Tasks</span><b class="aqua mono">06/06</b></div>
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
  const extra=floorPlan.rooms
  for (const r of extra) {
    const name=r.name.toUpperCase()
    const vertical=r.d>r.w*1.7
    const span=20*(vertical?r.d:r.w)-12
    const words=name.split(' ')
    const lines=words.length>1 && name.length*11>span ?
      [words.slice(0,-1).join(' '),words.at(-1)] : [name]
    for (const [i,line] of lines.entries()) {
      const label=document.createElementNS('http://www.w3.org/2000/svg','text')
      label.setAttribute('transform',`translate(${coord(r.x)} ${coord(r.z)}) rotate(${vertical?-90:0})`)
      label.setAttribute('y',7+(i-(lines.length-1)/2)*23)
      label.style.fontSize=Math.min(23,span/(.58*line.length))+'px'
      if (r.station) label.setAttribute('fill','#f1d7a2')
      label.textContent=line
      ui.annexes.appendChild(label)
    }
  }
  let lastBoxes, pad, lastStage=-1, lastNoise=-1
  let zoom=1, center=null
  const events=new AbortController()
  function navigate(event) {
    if (host.hidden || ui.map.hidden || event.ctrlKey || event.metaKey || event.altKey) return
    const code=event.type==='wheel' ? (event.deltaY<0?'Equal':'Minus') : event.code
    const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}
    if (code==='Equal'||code==='NumpadAdd') zoom=Math.min(3,zoom+.5)
    else if(code==='Minus'||code==='NumpadSubtract') zoom=Math.max(1,zoom-.5)
    else if(code==='Digit0'||code==='Numpad0') {zoom=1; center=null}
    else if(arrows[code] && zoom>1) {
      center??={x:state.self.x,z:state.self.z}
      center.x+=arrows[code][0]*5/zoom
      center.z+=arrows[code][1]*5/zoom
    } else return
    if (zoom===1) center=null
    event.preventDefault()
    event.stopPropagation()
  }
  for(const type of ['wheel','keydown']) {
    window.addEventListener(type,navigate,{capture:true,passive:false,signal:events.signal})
  }
  function map(data) {
    const {goal,peer} = data
    const {self,nightBoxes} = state
    if (nightBoxes && nightBoxes!==lastBoxes) {
      lastBoxes=nightBoxes
      ui.equipment.setAttribute('d',nightBoxes.filter(b => b.w<6 && b.d<6).map(b =>
        `M${coord(b.x-b.w/2)} ${coord(b.z-b.d/2)}h${20*b.w}v${20*b.d}h${-20*b.w}Z`).join(' '))
    }
    const active=extra.find(r=>Math.abs(r.x-self.x)<r.w/2 && Math.abs(r.z-self.z)<r.d/2)
    const core=Math.abs(self.x)<=12 && Math.abs(self.z)<=12
    ui.occupied.setAttribute('d',core ? rooms[zone(self)][3] : active ? rect(active) : '')
    const focus=center || self
    const w=1500/zoom, h=1020/zoom
    const left=Math.min(1014-w,Math.max(-486,coord(focus.x)-w/2))
    const top=Math.min(774-h,Math.max(-246,coord(focus.z)-h/2))
    if (center) {
      center.x=(left+w/2-264)/20
      center.z=(top+h/2-264)/20
    }
    const view=[left,top,w,h].join(' ')
    if (ui.floor.getAttribute('viewBox')!==view) ui.floor.setAttribute('viewBox',view)
    text(ui.zoomInfo,pad ? data.room : zoom===1 ? 'Wheel or + / − to zoom' : zoom+'× · Arrow keys to pan · 0 to reset')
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
    const visible=(state.locked || state.gamepad) && !state.paused && !state.settingsOpen && !data.scaring
    show(host,visible)
    if (!visible) return
    const {stage,elapsed,down,threat,peer,notice,prompt}=data
    const won=stage>=6
    if (pad!==!!state.gamepad) {
      pad=!!state.gamepad
      const keys=pad ? {use:'A',map:'Y',light:'B',run:'LT',crouch:'X',jump:'RB'} : {use:'E',map:'M',light:'F',run:'Shift',crouch:'C',jump:'Space'}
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
    zoom=1
    center=null
    const noise=Math.round(10*Math.min(1,Math.max(0,state.self.noise||0)))
    if(noise!==lastNoise) {
      lastNoise=noise
      Array.from(ui.meter.children).forEach((bar,i)=>bar.classList.toggle('on',i<noise))
    }
    text(ui.posture,state.self.crouch?'Crouched':noise>7?'Loud':noise>2?'Moving':'Quiet')
    ui.posture.classList.toggle('low',!!state.self.crouch)
    if (lastStage!==stage) {
      lastStage=stage
      Array.from(ui.ticks.children).forEach((bar,i) => {
        bar.className=i<stage?'done':i===stage?'next':''
      })
      text(ui.total,stage+'/6')
    }
    text(ui.objective,data.objective)
    text(ui.elapsed,clock(elapsed))
    text(ui.room,data.room || rooms[zone(state.self)][0])
    text(ui.crew,peer ? (peer.down ? 'Partner down' : 'Partner online') : '')
    ui.crew.className=peer?.down?'amber':'dim'
    show(ui.dot,!down)
    show(ui.prompt,!down && prompt)
    text(ui.action,prompt || '')
    show(ui.notice,notice)
    text(ui.notice,notice)
    if (down>0) text(ui.recovery,data.wipe?'Shift restarting in '+Math.ceil(data.wipe)+' s':'Respawning in '+Math.ceil(down)+' s')
    ui.lamp.classList.toggle('off',!state.self.light)
    text(ui.light,state.self.light?'Light on':'Light off')
  }
  return {update,dispose(){events.abort();host.remove()}}
}
