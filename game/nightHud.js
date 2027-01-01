// Core office room names are also used by the objective checks.
export function room({x,z}) {
  if (Math.abs(x)<=2.35 && z<-7.6) return 'Elevator'
  if (z>=6) return x<-5?'IT':x>5?'Security':'Reception'
  if (Math.abs(x)<=2.35 || Math.abs(z)<=2.25) return 'Main hallway'
  if (z>2.25) return x<0?'Break room':'Conference'
  if (x<=-7 && z<=-6) return 'Manager’s office'
  return x<0?'Accounting':'Open office'
}

const clock = seconds => [Math.floor(seconds / 60), Math.floor(seconds % 60)]
  .map(n => String(n).padStart(2, '0')).join(':')

const css = `
  :host{position:fixed;inset:0;z-index:2;pointer-events:none;color:#e3e2d6;
    --cyan:#a0c7b0;--dim:#b3b9aa;--amber:#efb16e;--edge:clamp(15px,3.6vmin,50px);
    --label:700 1em/1.15 'Barlow Condensed',sans-serif;
    font:600 clamp(12px,1.48vmin,19px)/1.4 Barlow,sans-serif;letter-spacing:.015em;
    text-shadow:0 1px 4px #000,0 0 12px #000}
  :host([hidden]),[hidden]{display:none!important}
  *{box-sizing:border-box}
  .mono{font-family:Consolas,'Courier New',monospace;font-variant-numeric:tabular-nums}
  .tag{font:var(--label);text-transform:uppercase;letter-spacing:.18em;color:var(--dim)}
  .line{display:flex;align-items:center;gap:.65em}
  .dim{color:var(--dim)}
  .amber{color:var(--amber)}
  .aqua{color:var(--cyan)}
  .scrim,.cover{position:absolute;inset:0}
  .scrim{background:radial-gradient(ellipse at 50% 48%,transparent 38%,#0003 63%,#0009 100%),
    linear-gradient(#000b,transparent 21%,transparent 76%,#000d)}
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
  #report{background:radial-gradient(ellipse at 50% 56%,#222a23bf,#040604fa 85%);text-align:center}
  #report .line{justify-content:center}
  .stamp{font:700 min(13vmin,154px)/1 'Barlow Condensed',sans-serif;letter-spacing:.025em;
    margin:2.5vmin auto 4vmin;text-shadow:0 0 .6em #b3c5a62e}
  .stats{border-block:1px solid #79867975;padding:1.6em .25em;margin-bottom:3.2em;
    display:flex;justify-content:space-evenly;gap:1em;background:#06070566}
  .stats b{display:block;font-size:1.95em;line-height:1.5}
  .replay{font-size:1.24em;gap:2em}
  #report kbd{margin-right:.55em}
  @media(max-width:780px){#keys{gap:.64em;font-size:.88em}#lamp .tag{display:none}}
  @media(max-width:480px){#keys{max-width:77vw;flex-wrap:wrap;justify-content:end}#stealth{bottom:calc(var(--edge) + 4.6em)}}
  @media(max-height:540px){.stats{margin-bottom:1em;padding:.5em}}
`

export function createNightHud(state) {
  const host = document.createElement('div')
  host.hidden = true
  const root = host.attachShadow({mode:'open'})
  root.innerHTML = `<style>${css}</style>
    <div class="scrim"></div>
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
        <span class="line"><kbd data-button="light"></kbd>Light</span>
        <span class="line"><kbd data-button="crouch"></kbd>Crouch</span>
        <span class="line"><kbd data-button="jump"></kbd>Jump</span>
        <span class="line"><kbd data-button="run"></kbd>Sprint</span>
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
  let pad, lastStage=-1, lastNoise=-1
  function update(data) {
    const visible=(state.locked || state.gamepad) && !state.paused && !state.settingsOpen && !data.scaring
    show(host,visible)
    if (!visible) return
    const {stage,elapsed,down,peer,notice,prompt}=data
    const won=stage>=6
    if (pad!==!!state.gamepad) {
      pad=!!state.gamepad
      const keys=pad ? {use:'A',light:'B',run:'LT',crouch:'X',jump:'RB'} : {use:'E',light:'F',run:'Shift',crouch:'C',jump:'Space'}
      for(const node of buttons) text(node,keys[node.dataset.button])
    }
    show(ui.normal,!won)
    show(ui.report,won)
    show(ui.fallen,!won && down>0)
    if (won) {
      text(ui.time,clock(elapsed))
      text(ui.bites,data.catches ?? 0)
      return
    }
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
    text(ui.room,data.room || room(state.self))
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
  return {update,dispose(){host.remove()}}
}
