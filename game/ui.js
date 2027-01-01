const paths = {
  person: '<circle cx="12" cy="7.5" r="4"/><path d="M4.5 21v-2a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5v2"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  join: '<path d="M14 3h6v18h-6M3 12h12m-5-5 5 5-5 5"/>',
  chevron: '<path d="m5 5 6 7-6 7m8-14 6 7-6 7"/>',
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M4 16V5q0-2 2-2h10"/>',
  screen: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4M7 21h10M12 14V6m-4 4 4-4 4 4"/>',
  link: '<path d="m9 15 6-6m-4-2 2-2a4.25 4.25 0 0 1 6 6l-2 2m-4 4-2 2a4.25 4.25 0 0 1-6-6l2-2"/>',
  full: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  shrink: '<path d="M9 3v6H3m12-6v6h6m-6 12v-6h6m-12 6v-6H3"/>',
  settings: '<path d="m9.7 2-.6 2.3-2 .9-2.2-.8-2.3 4 1.8 1.8v3.6l-1.8 1.8 2.3 4 2.2-.8 2 .9.6 2.3h4.6l.6-2.3 2-.9 2.2.8 2.3-4-1.8-1.8v-3.6l1.8-1.8-2.3-4-2.2.8-2-.9-.6-2.3z"/><circle cx="12" cy="12" r="3.4"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.6-3L3 11m0-6v6h6m-5 2a8 8 0 0 0 14.6 3l2.4-3m0 6v-6h-6"/>',
  edit: '<path d="m4 16 13-13 4 4L8 20l-5 1zM14 6l4 4"/>',
  group: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1q0-5 5-5h4q5 0 5 5v1m.5-15q6 3.5 0 7M18 14q4 1 4 6"/>',
  pin:'<path d="M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13Z"/><circle cx="12" cy="9" r="2.5"/>',
  bolt:'<path d="M12 2h8l-7 8h7L5 23l4-10H3z" fill="currentColor"/>',
  mouse:'<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>'
}
function icon(key) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.25" fill="none" stroke-linecap="round" stroke-linejoin="round">${paths[key]}</svg>`
}

const moves = [
  ['punch', 'Punch', 'Melee', '#ff9051', 'Hold left click to chain punches. Hold right click to block.'],
  ['ki', 'Ki Blast', 'Rapid fire', '#ffe480', 'Hold left click to fire a rapid stream of small ki blasts.'],
  ['kame', 'Kamehameha', 'Balanced beam', '#52dcff', 'Balanced power and speed. Hold left click to charge up to level 10, then release to fire.'],
  ['galick', 'Galick Gun', 'Heavy beam', '#eb92ff', 'Slow beam, heavy impact. Hold left click to charge up to level 10, then release to fire.'],
  ['masenko', 'Masenko', 'Light beam', '#ffdb43', 'Fast beam, light impact. Hold left click to charge up to level 10, then release to fire.']
]

function worldMenu() {
  return `<div class="world-menu" role="group" aria-labelledby="world-title">
    <div class="row"><h2 id="world-title">Worlds</h2><small>Both players travel together</small></div>
    <div class="world-list">
      <button type="button" id="arena-world">
        <svg aria-hidden="true" viewBox="0 0 200 92" preserveAspectRatio="xMidYMid slice">
          <circle cx="132" cy="38" r="27" fill="#fff6b1"/>
          <path fill="#fff6d1" d="M0 26h12a8 8 0 0 1 14-3q15-23 29 1h13l12 4H0ZM119 17l32-2q9-10 18-5 13-14 31 1v6Z"/>
          <path fill="#d88150" d="M0 54 24 27l24 24 30-15 24 15 35-28 20 19 21-11 22 11v50H0Z"/>
          <path fill="#995059" d="m0 49 43-9 40 22 26-6 27 6 38-19 26-2v51H0Z"/>
          <path fill="#382a45" d="M0 48h11l8-18 5 14h9l8-20 9 22 23 14h55l27-10 10-29 9 21 18-9 8 6v53H0Z"/>
          <g fill="#7e2519">
            <path d="M67 17h10l-3 46H63Zm56 0h10l4 46h-11Z"/>
            <path d="M55 30h90v5H55ZM97 20h6v13h-6Z"/>
          </g>
          <path fill="#ee4923" d="M68 20h5l-3 38h-6Zm56 0h5l3 38h-6ZM55 30h90v2H55ZM48 12q52 10 104 0l-6 9q-46 6-92 0Z"/>
          <path fill="#242039" d="M44 8q56 12 112 0l-4 7q-52 10-104 0Zm49 11h14v14H93ZM56 57h88v7H56ZM42 65h116v7H42Z"/>
          <circle cx="100" cy="26" r="4" fill="#ffcb3a"/>
        </svg>
        <strong>Gogeta</strong>
      </button>
      <button type="button" id="night-world">
        <svg aria-hidden="true" viewBox="0 0 200 92" preserveAspectRatio="xMidYMid slice">
          <circle cx="83" cy="29" r="21" fill="#97ffcd" opacity=".8"/>
          <path fill="#18564d" d="M0 32h26V21h14v21h19V25h7v16h44V30h12V7h6v28h11V20h20v31h18V28h23v64H0Z"/>
          <path fill="#062629" d="M0 30h10V8h6v22h12V14h4v17h22v16h21l21-10v13h34l15-12v8l13-9v9l14-10v10h28v46H0Z"/>
          <path fill="#80e8ab" d="M17 36h7v3h-7zm12 0h7v3h-7zm12 0h7v3h-7zm103 15h7v3h-7zm13 0h7v3h-7zm13 0h7v3h-7z"/>
          <path fill="none" stroke="#c6ffee" stroke-width=".8" opacity=".4" d="M200 0 123 51M200 0 92 4M200 0l-23 70M155 0q0 19 9 24 10 7 22 11m-55-33q1 21 12 36 13 12 38 18"/>
          <g fill="#03151c" stroke="#03151c" stroke-linecap="round" stroke-linejoin="round">
            <ellipse cx="102" cy="25" rx="11" ry="14"/><circle cx="102" cy="41" r="10"/>
            <path fill="none" stroke-width="4" d="M98 33 78 15 66 28m30 6L68 25 56 44m39-7-29 1-16 24m49-21L78 51l-9 21m37-39 20-18 12 13m-30 6 28-9 12 19m-39-7 29 1 16 24m-49-21 21 10 9 21"/>
          </g>
          <path fill="#edff79" d="m95 37 6 2v3h-4zm14 0-6 2v3h4z"/>
        </svg>
        <strong>Night Shift</strong>
      </button>
      <button type="button" id="kart-world" title="Go Karts · Sunbreak GP">
        <svg aria-hidden="true" viewBox="0 0 200 92" preserveAspectRatio="xMidYMid slice">
          <defs><pattern id="finish-line" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="white"/><path fill="#152039" d="M0 0h9v9H0zm9 9h9v9H9z"/></pattern></defs>
          <circle fill="#ffed87" cx="133" cy="23" r="19"/>
          <path fill="#fff" d="M0 25h40q6-12 16-5 10-4 17 3l17 3H0Z"/>
          <path fill="#247e89" d="M0 40 45 27l28 12 33-4 32 4 28-14 34 3v20H0Z"/>
          <path fill="#00cfc0" d="M0 39h200v45H0Z"/>
          <path fill="#ffdd85" d="M0 48q63 19 200-6v50H0Z"/>
          <path fill="#44526a" d="M0 74 200 43v49H0Z"/>
          <g transform="translate(39 3) rotate(-10)"><path stroke="#13283a" stroke-width="4" d="M0 0v64"/><path fill="url(#finish-line)" d="M0 0q22 8 48 4v28q-21 4-48-4Z"/></g>
          <g transform="rotate(-7 110 44)">
            <path fill="#142039" d="M62 40h48l9-11 5 3-8 10 30 11v9H66Z"/>
            <circle cx="91" cy="25" r="15" fill="#ff4d26"/>
            <path fill="#162944" d="m87 21 19-2 2 8-20 3Z"/>
            <path fill="#ff4829" d="m56 34 32 2 14 14 21-11 26 11 8 9-90 2Z"/>
            <path fill="#ffc93e" d="m101 51 24-8 26 10-31-1-15 7Z"/>
            <path stroke="#ff4323" stroke-width="7" d="M49 30h27"/>
            <g fill="#bccadb" stroke="#101c39" stroke-width="9"><circle cx="76" cy="55" r="12"/><circle cx="136" cy="56" r="10"/></g>
          </g>
        </svg>
        <strong>Go Karts</strong>
      </button>
      <button type="button" id="haven-world" title="Rhythm Haven · Reedwake Causeway">
        <svg aria-hidden="true" viewBox="0 0 200 92" preserveAspectRatio="xMidYMid slice">
          <defs><linearGradient id="havenDusk" x2="0" y2="1"><stop stop-color="#655479"/><stop offset=".48" stop-color="#f29466"/><stop offset="1" stop-color="#ffde88"/></linearGradient></defs>
          <path fill="url(#havenDusk)" d="M0 0H200V92H0Z"/>
          <circle cx="121" cy="41" r="23" fill="#fff6bf"/>
          <path fill="#af6a6d" d="M0 50 30 22 58 56 89 40 120 66 161 26 200 56V92H0Z"/>
          <path fill="#463553" d="M0 56Q44 49 76 54T152 48L200 36V92H0Z"/>
          <path fill="#211e38" d="M9 0H58V7H53V13H50V60H30V13H25V8H9ZM169 0H200V92H185V12H169ZM77 1H81V48H77ZM65 19L79 4 94 19 88 18V22H72V18ZM71 23H87L91 36H67Z"/>
          <path d="M36 4Q83 67 199 -9M43 0Q123 54 191 4" stroke="#32243b" stroke-width="2" fill="none"/>
          <path d="M110 19V39L106 47H114L110 39M141 16V32L137 40H145L141 32" stroke="#462c40" fill="#39263d"/>
        </svg>
        <strong>Rhythm Haven</strong>
      </button>
    </div>
  </div>`
}

// Use the same small illustrations on the move picker and the equipped HUD.
function moveArt(id) {
  const art = {
    punch: `<path d="M18 76 48 47l-7-16 27-8 9-12 4 10 23-9-4 17 28 2-20 17 10 13-26-2-2 16-28-9-22 26Z" fill="currentColor"/>
      <g transform="rotate(-28 77 48)" stroke="#101b38" stroke-width="3" stroke-linejoin="round">
        <path d="M32 39h30v28H32" fill="#ffbe58"/><path d="M46 35h24v34H46Z" fill="#293f68"/>
        <path d="M55 38v28" stroke="#fff3aa" stroke-width="5"/>
        <path d="m61 38 8-12 26-5 12 6 3 29-10 11-34-2Z" fill="#ffb663"/>
        <path d="m71 45 10-6 23 1 5 16-9 10-29-2Z" fill="#dd6438"/>
        <path d="m76 26 2 13m9-15 2 14m8-14 3 14M65 44l11-8 15 2 1 9-15 1-3 6" fill="#ffe7a7"/>
      </g>`,
    ki: `<path d="M5 82 71 24l-8 14L100 20 89 60 33 85l21-15Z" fill="currentColor"/>
      <ellipse cx="89" cy="44" rx="33" ry="28" transform="rotate(-35 89 44)" fill="currentColor"/>
      <circle cx="91" cy="43" r="21" fill="white"/><path d="M76 40 33 75l56-22Z" fill="white"/>
      <path d="M41 33Q97-13 116 28m-52 54q64-13 60-50" fill="none" stroke="white" stroke-width="2"/>`,
    kame: `<path d="M13 94 54 36 89 11l28 7 2 31-34 24-50 24Z" fill="currentColor"/>
      <circle cx="90" cy="37" r="30" fill="currentColor"/><circle cx="91" cy="37" r="22" fill="white"/>
      <path d="M16 95 76 21l29 32-62 42Z" fill="white"/>
      <path d="M22 40 68 9 57 21 77 14M68 86l39-19-4 7 35-44" fill="none" stroke="currentColor" stroke-width="3"/>`,
    galick: `<path d="M17 89 105 3 83 38l59-18-41 34 17 2-81 33Z" fill="currentColor"/>
      <path d="m3 91 93-68-6 12 40-11L53 82Z" fill="white"/>
      <g transform="rotate(-35 84 45)" stroke="white" fill="none" stroke-width="2.8">
        <ellipse cx="86" cy="45" rx="9" ry="31"/><ellipse cx="62" cy="45" rx="8" ry="35"/>
      </g>`,
    masenko: `<path d="m1 83 82-55 1-18 12 13 16-21-2 22 34-12-23 24 24 1-28 11 7 24-20-17-12 23-2-17-62 32Z" fill="currentColor"/>
      <path d="M14 92 95 33l5-11 6 10 17-5-14 14 4 10-12-5-56 44Z" fill="white"/>
      <path d="M23 53 69 14 56 35M85 81l-30 4 25-14Z" fill="currentColor"/>`
  }
  return `<svg class="move-art" viewBox="0 0 150 92" aria-hidden="true">
    <path fill="currentColor" opacity=".5" d="M0 63 56 34 0 75M44 90l88-40-48 33M119 16l25-9-18 13M13 40l36-12-31 7"/>
    ${art[id]}
    <path fill="white" d="m124 55 2 9 9 2-9 2-2 9-2-9-9-2 9-2zM38 18l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>
  </svg>`
}

export function createUI(ctx) {
  const { element, modules, state, net, updates, toast } = ctx
  const $ = selector => element.querySelector(selector)
  const controls = `<span><kbd>WASD</kbd>Move</span><span>${icon('mouse')}Look</span><span><kbd>LMB</kbd>Attack</span><span><kbd>Q</kbd>Moves</span><span><kbd>F</kbd>Fly</span><span><kbd>Space</kbd>Jump</span><span><kbd>Shift</kbd>Sprint</span><span><kbd>Esc</kbd>Menu</span>`
  const padControls = '<span><kbd>LS</kbd>Move</span><span><kbd>RS</kbd>Look</span><span><kbd>RT</kbd>Attack</span><span><kbd>Y / △</kbd>Moves</span><span><kbd>B</kbd>Fly</span><span><kbd>A</kbd>Jump</span><span><kbd>LT</kbd>Boost</span><span><kbd>Start</kbd>Menu</span>'
  element.innerHTML = `
    <div class="vignette"></div>
    <div class="toolbar">
      <button id="settings" class="tool" title="Settings" aria-label="Settings">${icon('settings')}</button>
      <button id="fullscreen" class="tool" title="Fullscreen" aria-label="Fullscreen">${icon('full')}</button>
    </div>
    <main id="home">
      <h1>${modules['logo.js'].wordmark()}</h1>
      <form class="menu" autocomplete="off">
        <label class="entry" title="Player name">${icon('person')}<input id="nickname" aria-label="Player name" maxlength="16" placeholder="Enter your name" spellcheck="false">${icon('edit')}</label>
        <div id="choose" class="stack">
          <button class="action gold" id="create" type="submit">${icon('plus')}<span>Create lobby</span>${icon('chevron')}</button>
          <button class="action" id="join" type="button">${icon('join')}<span>Join lobby</span>${icon('chevron')}</button>
        </div>
        <div id="join-form" class="stack" hidden>
          <label class="entry">${icon('group')}<input id="code" aria-label="Lobby code" maxlength="6" placeholder="Lobby code" spellcheck="false"></label>
          <button id="connect" type="button" class="action gold">${icon('join')}<span>Join lobby</span>${icon('chevron')}</button>
          <button id="back" type="button" class="text-btn">${icon('back')} Back</button>
        </div>
        <div id="error" role="alert" hidden></div>
      </form>
    </main>
    <div id="hud" hidden>
      <div class="vitals">
        ${[0,1].map(slot => `<div class="fighter" data-slot="${slot}">
          <div class="fighter-name"><b>P${slot+1}</b><strong></strong><em>YOU</em><small hidden>BLOCK</small></div>
          <div class="hp" role="meter" aria-label="Player ${slot+1} HP" aria-valuemin="0" aria-valuemax="100"><i></i><span></span></div>
          <div class="ki" role="meter" aria-label="Player ${slot+1} Ki" aria-valuemin="0" aria-valuemax="100"><i></i><span></span></div>
        </div>`).join('')}
      </div>
      <div class="room">
        <button id="copy" title="Copy lobby code" aria-label="Copy lobby code"><small>Lobby code</small><strong></strong>${icon('copy')}</button>
        <div class="roster"><div>${icon('group')}<b></b></div><span></span></div>
        <div id="sharing" role="status" hidden>${icon('screen')} Sharing screen</div>
      </div>
      <div id="knockout" hidden><strong>K.O.</strong><div>Respawning in <time></time></div></div>
      <div class="crosshair"></div>
      <div id="lock-target" aria-hidden="true" hidden>
        <svg viewBox="0 0 64 64">
          <circle cx="32" cy="32" r="24" fill="none" stroke="#ffe144" stroke-width="2.6" stroke-dasharray="29 8.7" stroke-dashoffset="-4.35"/>
          <path fill="#ffe144" d="M32 1l5 11H27zM63 32l-11 5V27zM32 63l-5-11h10zM1 32l11-5v10z"/>
          <path d="m32 23 9 9-9 9-9-9Z" stroke="white" stroke-width="2" fill="#ffbd1877"/>
        </svg>
      </div>
      <div id="equipped" hidden>
        <div id="active-art"></div>
        <div><strong></strong><small>Left click to attack</small></div>
        <span><kbd>Q</kbd> Moves</span><span id="air"></span>
        <span id="view-key"><kbd>V</kbd> <b>View</b></span>
        <span id="lock-key"><kbd>R</kbd> <b>Lock on</b></span>
      </div>
      <div id="picker" hidden>
        <div class="tray" role="dialog" aria-modal="true" aria-labelledby="moves-title">
          <div class="row"><h2 id="moves-title">Moves</h2><span>Click to equip or press <kbd>1–5</kbd></span></div>
          <div class="move-grid">${moves.map(([id,name,type,color],i) => `
            <button class="move" type="button" data-kind="${id}" style="--move:${color}" aria-label="${name}" aria-keyshortcuts="${i+1}">
              <kbd>${i+1}</kbd>${moveArt(id)}<small>${type}</small><strong>${name}</strong>
            </button>`).join('')}</div>
          <p id="move-tip"></p>
          <div class="flight-keys"><span><kbd>F</kbd> Fly</span><span><kbd>Space</kbd> Rise</span><span><kbd>C</kbd> Descend</span><span><kbd>Shift</kbd> Boost</span><span><kbd>V</kbd> Switch view</span><span><kbd>R</kbd> Lock on</span></div>
        </div>
      </div>
      <div id="charge" hidden role="meter" aria-label="Beam charge" aria-valuemin="1" aria-valuemax="10">
        <div class="row"><strong></strong><small>Release to fire</small></div>
        <div class="charge-track">${'<i></i>'.repeat(10)}</div>
      </div>
      <div id="clash" hidden>
        <h2>Beam struggle</h2>
        <div class="row"><span>You</span><b>Lead by 12 to win</b><span>Rival</span></div>
        <div id="pressure" role="meter" aria-label="Beam advantage" aria-valuemin="-12" aria-valuemax="12"><i></i></div>
        <div class="mash"><kbd data-key="a">A</kbd> Alternate rapidly <kbd data-key="d">D</kbd></div>
      </div>
      <div id="escape"><button id="resume">${icon('mouse')} Click to play</button>
        <small id="duet-warning" hidden>The duet keeps playing while this menu is open.</small>
        <div id="pause-update" hidden></div>
        ${worldMenu()}
        <div class="row" style="gap:10px;white-space:nowrap">
          <button id="share">${icon('screen')}<span>Share screen</span></button>
          <button id="pause-full" title="Alt + Enter" aria-keyshortcuts="Alt+Enter"></button>
        </div>
        <div class="row" style="gap:10px;white-space:nowrap">
          <button id="invite">${icon('link')} Copy invite link</button>
          <button id="leave">Leave lobby</button>
        </div>
      </div>
    </div>
    <footer><div id="controls">${controls}</div><div class="location">${icon('pin')}Sky Temple</div></footer>
    <div id="options" hidden>
      <section role="dialog" aria-modal="true" aria-labelledby="options-title">
        <div class="row"><h2 id="options-title">Settings</h2><button id="close" aria-label="Close settings">${icon('close')}</button></div>
        <label>Mouse sensitivity <output id="sens-value"></output><input type="range" min=".2" max="3" step=".05" id="sensitivity"></label>
        <label>Field of view <output id="fov-value"></output><input type="range" min="60" max="95" step="1" id="fov"></label>
        <label class="row">Sound effects <input id="sound" type="checkbox"></label>
        <div class="row"><small id="version"></small><button id="check">${icon('refresh')}<span></span></button></div>
      </section>
    </div>
    <aside id="update" hidden><div>${icon('bolt')}<div><b>Update available</b><small></small></div></div>
      <button id="apply">Update</button>
    </aside>
    <div id="toast" role="status" hidden></div>
  `

  const nickname = $('#nickname'), code = $('#code')
  nickname.value = state.name
  code.value = state.code
  nickname.oninput = () => { state.name = nickname.value; state.error = ''; refresh() }
  code.oninput = () => {
    state.code = code.value = code.value.toUpperCase().replace(/[^A-Z0-9]/g,'')
    state.error = ''
    refresh()
  }
  function submit() {
    if (state.page === 'join' && state.code.length !== 6) {
      state.error = 'Enter the six-character lobby code.'
      refresh()
      code.focus()
      return
    }
    ctx.enter(state.page === 'join' ? state.code : '')
  }
  $('form').onsubmit = e => { e.preventDefault(); submit() }
  $('#connect').onclick = submit
  $('#join').onclick = () => {
    state.page = 'join'
    state.error = ''
    refresh()
    code.focus()
  }
  $('#back').onclick = () => {
    state.page = 'home'
    state.error = ''
    refresh()
  }
  $('#copy').onclick = async () => {
    try { await navigator.clipboard.writeText(net.code); toast('Lobby code copied') }
    catch { const sel = getSelection(); sel.selectAllChildren($('#copy strong')); toast('Press Ctrl+C to copy') }
  }
  $('#leave').onclick = ctx.leave
  $('#share').onclick = () => state.share?.toggle()
  const worlds = ['arena', 'night', 'kart', 'haven']
  for (const world of worlds) {
    $('#' + world + '-world').onclick = () => {
      if (state.inRoom && (state.world || 'arena') !== world) state.switchWorld?.(world)
    }
  }
  $('#invite').onclick = async () => {
    try {
      const base = new URLSearchParams(location.search).has('localRooms')
        ? location.href.split('#')[0] : 'https://geekiie.github.io/super-saiyan-gogeta/'
      const url = base + '#' + net.code
      await navigator.clipboard.writeText(url)
      toast('Invite link copied')
    } catch { toast('Share the six-character lobby code instead') }
  }
  $('#resume').onclick = () => {
    if (state.world!=='haven') return ctx.lock()
    state.paused=false
    refresh()
  }
  $('#pause-full').onclick = $('#fullscreen').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen({navigationUI:'hide'})
    } catch { toast('Fullscreen isn’t available here') }
  }
  $('#settings').onclick = () => { state.settingsOpen = true; refresh() }
  $('#close').onclick = () => { state.settingsOpen = false; refresh() }
  $('#options').onclick = e => { if (e.target === $('#options')) $('#close').click() }
  $('#sensitivity').value = state.settings.sensitivity
  $('#fov').value = state.settings.fov
  $('#sound').checked = state.settings.sound !== false
  $('#sound').onchange = e => {
    state.settings.sound = e.target.checked
    ctx.save()
  }
  for (const id of ['sensitivity', 'fov']) {
    $('#' + id).oninput = e => {
      state.settings[id] = +e.target.value
      ctx.save()
      refresh()
    }
  }
  const apply = $('#apply')
  apply.onclick = ctx.apply
  function updatePrompt(inRoom, hideMenu) {
    const notice = $('#update')
    const slot = $('#pause-update')
    const holder = inRoom ? slot : notice
    if (apply.parentNode !== holder) holder.append(apply)
    slot.hidden = !inRoom || !updates.pending
    notice.hidden = !updates.pending || (inRoom && !hideMenu)
    notice.classList.toggle('in-game', inRoom)
    $('#update small').textContent = inRoom
      ? (state.gamepad ? 'Start / Options to update' : 'Esc to update')
      : updates.count ? `${updates.count} changed file${updates.count === 1 ? '' : 's'}` : 'New build'
    apply.disabled = updates.applying
    apply.textContent = updates.applying ? 'Updating…' : 'Update'
  }
  $('#check').onclick = ctx.check
  const events = new AbortController()
  const fighters = [...element.querySelectorAll('.fighter')]
  let respawnTimer
  function respawnClock() {
    const until = state.health?.respawn?.[net.slot] || 0
    $('#knockout time').textContent = (Math.max(0, until - performance.now()) / 1000).toFixed(1) + 's'
  }
  function healthUI() {
    fighters.forEach((fighter, slot) => {
      const mine = slot === net.slot
      fighter.hidden = !mine && !net.other
      if (fighter.hidden) return
      fighter.querySelector('strong').textContent = mine ? state.self.name || state.name : net.other.name
      fighter.querySelector('em').hidden = !mine
      fighter.querySelector('small').hidden = !state.health?.guard?.[slot]
      for (const stat of ['hp','ki']) {
        const bar = fighter.querySelector('.' + stat)
        const value = Math.max(0, Math.min(100, state.health?.[stat]?.[slot] ?? 100))
        if (bar.getAttribute('aria-valuenow') === String(value)) continue
        bar.setAttribute('aria-valuenow', value)
        bar.querySelector('i').style.width = value + '%'
        bar.querySelector('span').textContent = Math.ceil(value) + ' ' + stat.toUpperCase()
        bar.classList.toggle('critical', value <= 20)
      }
    })
    const dead = state.inRoom && (state.world || 'arena') === 'arena' && !!state.dead
    $('#knockout').hidden = !dead
    if (dead) {
      respawnClock()
      respawnTimer ??= setInterval(respawnClock, 75)
    } else if (respawnTimer) {
      clearInterval(respawnTimer)
      respawnTimer = null
    }
    combatUI()
  }
  function shareUI() {
    const { sharing, pending } = state.share || {}
    $('#sharing').hidden = !sharing
    $('#share').disabled = !!pending
    $('#share').classList.toggle('sharing', !!sharing)
    $('#share span').textContent = sharing ? 'Stop sharing' : pending ? 'Choosing screen…' : 'Share screen'
  }
  document.addEventListener('healthui', healthUI, {signal: events.signal})
  document.addEventListener('shareui', shareUI, {signal: events.signal})
  const cards = [...element.querySelectorAll('.move')]
  const selected = () => moves.find(([kind]) => kind === state.selected) || moves[0]
  function describe(move) {
    $('#move-tip').textContent = state.gamepad ? move[4].replace('left click', 'RT').replace('right click', 'LB / L1') : move[4]
  }
  cards.forEach((card, i) => {
    card.onclick = () => (state.equip || state.controls?.equip)?.(moves[i][0])
    card.onmouseenter = card.onfocus = () => describe(moves[i])
    card.onmouseleave = card.onblur = () => describe(selected())
  })
  let lastMove, lastPad
  const meter = $('#charge')
  const segments = [...meter.querySelectorAll('i')]
  const beamColors = new Map(moves.filter(move => move[2].endsWith('beam')).map(move => [move[0], move[3]]))
  function chargeUI() {
    const beam = state.battle?.local
    const color = beamColors.get(beam?.kind)
    meter.hidden = !color || beam.firing || !state.inRoom || (state.world || 'arena') !== 'arena' || !(state.locked || state.gamepad) ||
      !!(state.paused || state.picker || state.dead || state.clash || state.settingsOpen)
    if (meter.hidden) return
    meter.style.setProperty('--energy', color)
    const level = Math.min(10, Math.max(1, beam.level || 1))
    if (meter.getAttribute('aria-valuenow') !== String(level)) {
      meter.setAttribute('aria-valuenow', level)
      meter.querySelector('strong').textContent = level === 10 ? 'Lv 10 · MAX' : 'Lv ' + level
      meter.classList.toggle('max', level === 10)
      segments.forEach((bar,i) => bar.classList.toggle('lit', i < level))
    }
    meter.style.setProperty('--charge', (beam.charge || 0) * 100 + '%')
  }
  document.addEventListener('chargeui', chargeUI, {signal: events.signal})
  function combatUI() {
    chargeUI()
    const { inRoom, picker, self } = state
    const world = state.world || 'arena'
    const outsideArena = inRoom && world !== 'arena'
    const clash = !outsideArena && state.clash
    const pad = !!state.gamepad
    const locked = inRoom && (state.locked || pad || world==='haven') && !state.paused
    if (pad !== lastPad) {
      lastPad = pad
      lastMove = null
      $('#controls').innerHTML = pad ? padControls : controls
      $('#resume').innerHTML = pad ? '<kbd>Start</kbd> Resume' : icon('mouse') + ' Click to play'
      $('#equipped span kbd').textContent = pad ? 'Y / △' : 'Q'
      $('#picker .row span').innerHTML = pad ? '<kbd>D-pad</kbd> Select · <kbd>A</kbd> Equip' : 'Click to equip or press <kbd>1–5</kbd>'
      const labels = pad ? ['B','A','X','LT','L3','R3'] : ['F','Space','C','Shift','V','R']
      $('#view-key kbd').textContent = labels[4]
      $('#lock-key kbd').textContent = labels[5]
      element.querySelectorAll('.flight-keys kbd').forEach((key,i) => { key.textContent = labels[i] })
      for (const card of cards) card.querySelector('kbd').hidden = pad
      $('#air').dataset.flying = ''
      $('.mash [data-key=a]').textContent = pad ? 'L1' : 'A'
      $('.mash [data-key=d]').textContent = pad ? 'R1' : 'D'
    }
    const choosing = !outsideArena && !!picker && !clash && inRoom && !state.dead
    const hideMenu = locked || choosing
    $('#hud').classList.toggle('outside-arena', outsideArena)
    for (const id of worlds) $('#' + id + '-world').setAttribute('aria-pressed', String(world === id))
    $('.vitals').hidden = outsideArena
    $('.room').classList.toggle('share-only', outsideArena && hideMenu)
    $('#escape').hidden = hideMenu
    $('#duet-warning').hidden = world!=='haven' || !state.havenInDuet?.()
    updatePrompt(inRoom, hideMenu)
    $('.toolbar').hidden = hideMenu
    $('.toolbar').classList.toggle('in-game', inRoom && !outsideArena)
    $('footer').hidden = outsideArena || hideMenu
    $('.crosshair').hidden = outsideArena || !locked || choosing || !!clash || !!state.dead
    $('#view-key b').textContent = state.thirdPerson ? '3rd person' : '1st person'
    $('#lock-key b').textContent = state.targetLock ? 'Unlock' : 'Lock on'
    $('#lock-key').classList.toggle('active', !!state.targetLock)
    $('#knockout').classList.toggle('with-menu', !hideMenu)
    $('.vignette').hidden = inRoom && hideMenu
    $('#picker').hidden = !choosing
    $('#equipped').hidden = outsideArena || !inRoom || !locked || !!clash || choosing || !!state.dead
    $('#clash').hidden = !clash || !inRoom || !hideMenu
    const move = selected()
    if (move !== lastMove) {
      lastMove = move
      cards.forEach(card => card.setAttribute('aria-pressed', String(card.dataset.kind === move[0])))
      $('#active-art').innerHTML = moveArt(move[0])
      $('#active-art').style.color = move[3]
      $('#equipped strong').textContent = move[1]
      $('#equipped small').textContent = beamColors.has(move[0]) ? (pad ? 'Hold RT to charge' : 'Hold LMB to charge') + ' · Release to fire'
        : move[0] === 'punch' ? (pad ? 'RT attack · Hold LB / L1 to block' : 'LMB attack · Hold RMB to block') : (pad ? 'Hold RT for rapid fire' : 'Hold LMB for rapid fire')
    }
    if (choosing) {
      const preview = $(pad ? '.move[data-pad-focus]' : '.move:hover')
      describe(moves[cards.indexOf(preview)] || move)
    }
    if ($('#air').dataset.flying !== String(!!self.flying)) {
      $('#air').dataset.flying = String(!!self.flying)
      $('#air').innerHTML = `<kbd>${pad ? 'B' : 'F'}</kbd> ${self.flying ? 'Flying' : 'Fly'}`
    }
    if (clash && inRoom) {
      const score = Math.max(-12, Math.min(12, (net.slot === 0 ? 1 : -1) * clash.score))
      $('#pressure').style.setProperty('--share', (score + 12) / 24 * 100 + '%')
      $('#pressure').setAttribute('aria-valuenow', score)
      for (const key of element.querySelectorAll('.mash kbd')) {
        key.classList.toggle('next', !clash.next || key.dataset.key === clash.next)
      }
    }
  }
  document.addEventListener('combatui', combatUI, {signal: events.signal})
  document.addEventListener('fullscreenchange', refresh, {signal: events.signal})
  document.addEventListener('keydown', e => {
    if (e.altKey && e.code === 'Enter' && !e.repeat) {
      e.preventDefault()
      $('#fullscreen').click()
      return
    }
    if (e.key !== 'Escape') return
    if (state.settingsOpen) $('#close').click()
    else if (!state.inRoom && state.page === 'join' && net.status === 'idle') $('#back').click()
  }, {signal: events.signal})

  function refresh() {
    const { inRoom, page, settingsOpen } = state
    const joining = page === 'join', busy = net.status === 'connecting'
    $('#home').hidden = inRoom
    $('#hud').hidden = !inRoom
    $('#choose').hidden = joining
    $('#join-form').hidden = !joining
    healthUI()
    shareUI()
    $('#fullscreen').innerHTML = icon(document.fullscreenElement ? 'shrink' : 'full')
    $('#pause-full').innerHTML = $('#fullscreen').innerHTML + (document.fullscreenElement ? 'Exit full screen' : 'Full screen')
    $('#options').hidden = !settingsOpen
    $('#home').inert = $('#hud').inert = $('.toolbar').inert = settingsOpen
    $('#sens-value').value = state.settings.sensitivity.toFixed(2) + '×'
    $('#fov-value').value = state.settings.fov + '°'
    $('#version').textContent = 'Build ' + updates.revision.slice(0,7)
    $('#check span').textContent = updates.checking ? 'Checking…' : 'Check for updates'
    $('#check').disabled = updates.checking || updates.applying
    $('#error').hidden = !state.error
    $('#error').textContent = state.error
    $('#toast').hidden = !state.toast
    $('#toast').textContent = state.toast
    if (inRoom) {
      $('#copy strong').textContent = net.code
      $('.roster b').textContent = net.other ? '2 / 2' : '1 / 2'
      $('.roster span').textContent = net.status === 'reconnecting' ? 'Reconnecting…' :
        net.other ? net.other.name : 'Waiting for friend'
    } else {
      if (nickname.value !== state.name) nickname.value = state.name
      if (code.value !== state.code) code.value = state.code
      $('#create span').textContent = busy ? 'Creating…' : 'Create lobby'
      $('#connect span').textContent = busy ? 'Joining…' : 'Join lobby'
      for (const input of element.querySelectorAll('form input,form button')) input.disabled = busy
    }
  }
  return { refresh, dispose() { events.abort(); clearInterval(respawnTimer) } }
}
