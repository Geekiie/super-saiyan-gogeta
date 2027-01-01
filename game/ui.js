const paths = {
  person: '<circle cx="12" cy="7.5" r="4"/><path d="M4.5 21v-2a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5v2"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  join: '<path d="M14 3h6v18h-6M3 12h12m-5-5 5 5-5 5"/>',
  chevron: '<path d="m5 5 6 7-6 7m8-14 6 7-6 7"/>',
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M4 16V5q0-2 2-2h10"/>',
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

export function createUI(ctx) {
  const { element, modules, state, net, updates, toast } = ctx
  const $ = selector => element.querySelector(selector)
  const controls = `<span><kbd>WASD</kbd>Move</span><span>${icon('mouse')}Look</span><span><kbd>Space</kbd>Jump</span><span><kbd>Shift</kbd>Sprint</span><span><kbd>Esc</kbd>Menu</span>`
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
      <div class="room">
        <button id="copy" title="Copy lobby code" aria-label="Copy lobby code"><small>Lobby code</small><strong></strong>${icon('copy')}</button>
        <div class="roster"><div>${icon('group')}<b></b></div><span></span></div>
      </div>
      <div class="crosshair"></div>
      <div id="escape"><button id="resume">${icon('mouse')} Click to play</button>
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
        <div class="row"><small id="version"></small><button id="check">${icon('refresh')}<span></span></button></div>
      </section>
    </div>
    <aside id="update" hidden><div>${icon('bolt')}<div><b>Update available</b><small></small></div></div>
      <button id="apply">Update <kbd>U</kbd></button>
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
  $('#invite').onclick = async () => {
    try {
      const url = 'https://geekiie.github.io/super-saiyan-gogeta/#' + net.code
      await navigator.clipboard.writeText(url)
      toast('Invite link copied')
    } catch { toast('Share the six-character lobby code instead') }
  }
  $('#resume').onclick = ctx.lock
  $('#fullscreen').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch { toast('Fullscreen isn’t available here') }
  }
  $('#settings').onclick = () => { state.settingsOpen = true; refresh() }
  $('#close').onclick = () => { state.settingsOpen = false; refresh() }
  $('#options').onclick = e => { if (e.target === $('#options')) $('#close').click() }
  $('#sensitivity').value = state.settings.sensitivity
  $('#fov').value = state.settings.fov
  for (const id of ['sensitivity', 'fov']) {
    $('#' + id).oninput = e => {
      state.settings[id] = +e.target.value
      ctx.save()
      refresh()
    }
  }
  $('#apply').onclick = ctx.apply
  $('#check').onclick = ctx.check
  const events = new AbortController()
  document.addEventListener('fullscreenchange', refresh, {signal: events.signal})
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return
    if (state.settingsOpen) $('#close').click()
    else if (!state.inRoom && state.page === 'join' && net.status === 'idle') $('#back').click()
  }, {signal: events.signal})

  function refresh() {
    const { inRoom, page, locked, settingsOpen } = state
    const joining = page === 'join', busy = net.status === 'connecting'
    $('#home').hidden = inRoom
    $('#hud').hidden = !inRoom
    $('#choose').hidden = joining
    $('#join-form').hidden = !joining
    $('#escape').hidden = locked
    $('.toolbar').hidden = locked
    $('footer').hidden = locked
    $('.crosshair').hidden = !locked
    $('.vignette').hidden = inRoom && locked
    $('#fullscreen').innerHTML = icon(document.fullscreenElement ? 'shrink' : 'full')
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
    $('#update').hidden = !updates.pending
    $('#update small').textContent = updates.count ? `${updates.count} changed file${updates.count === 1 ? '' : 's'}` : 'New build'
    $('#apply').disabled = updates.applying
    $('#apply').innerHTML = updates.applying ? 'Updating…' : 'Update <kbd>U</kbd>'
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
  return { refresh, dispose: () => events.abort() }
}
