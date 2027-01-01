// Optional local accounts. Server cookies stay HttpOnly, and credentials never
// enter the reusable Haven session, broadcaster or private song library.
export function passportAvailable(where=globalThis.location) {
  return where?.protocol==='http:' && where.hostname==='localhost' &&
    new URLSearchParams(where.search).has('localRooms')
}

export function keeperName(value,account=false) {
  if (typeof value!=='string') return ''
  const name=value.normalize('NFC').trim()
  if (!name || !/[^\s\p{M}]/u.test(name) || [...name].length>(account?32:24) ||
      /[\p{Cc}\p{Cf}\p{Cs}]/u.test(name) ||
      (!account && /[<>\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}]/u.test(name))) return ''
  return name
}

const errors={
  invalid_request:'Check the details and try again.',
  invalid_look:'Choose the colors and hairstyle again.',
  ceremony_expired:'Your passkey request expired. Start again.',
  verification_failed:'That passkey couldn’t be verified. Try signing in again.',
  already_registered:'That passkey already belongs to an account. Sign in with it instead.',
  already_signed_in:'You’re already signed in. Refresh to see the current account.',
  rate_limited:'Too many requests. Please wait a little before trying again.',
  forbidden:'Open the game directly on localhost to use a passkey.',
  unavailable:'Can’t reach the local account service. You can still play as a guest.',
  sign_in:'Your session changed. Please check the account and try again.',
  already_created:'This account already has a keeper. Refresh to see who’s on file.',
  NotAllowedError:'The passkey prompt closed or timed out. Try again when ready.',
  InvalidStateError:'Your device already has a passkey. Try signing in.',
  NotSupportedError:'Passkeys are unavailable here. You can still play as a guest.',
  SecurityError:'This browser couldn’t open a passkey prompt on localhost.',
  AbortError:'The passkey request was canceled.'
}
const error=code=>Object.assign(new Error(),{code})
const invalid=account=>account?'Enter an account name of 1–32 characters.':'Use 1–24 characters without angle brackets or hidden symbols.'
const unavailable='This browser needs passkey support to sign in. You can still play as a guest.'

// The menu shares the same palette, figure and gear as the town. Rasterize
// only when opened. No extra WebGL context or animation loop.
function drawKeeper(ctx,canvas,look) {
  const mod=name=>ctx.modules?.['haven/'+name+'.js']
  const raster=mod('spriteRaster'),actor=mod('citizenFigure'),portrait=mod('citizenPortrait')
  const palette=mod('spriteKeeper')?.keeperColors, artist=mod('citizenProps')
  if (!ctx.THREE || !raster || !actor || !palette || !portrait || !artist) return
  const figure=mod('appearance')?.resolveLook?.(ctx,look)
  const {width,height}=canvas
  const sheet=raster.createRaster(ctx.THREE,width,height,37,80,figure?.palette??portrait.colors(palette,'keeper'))
  try {
    sheet.draw(actor.drawFigure,{role:'keeper',partner:false,artist,portrait,heads:figure?.heads??mod('headAtlas').createHeads(ctx),act:'idle',phase:.1,time:.68,
      effort:0,run:0,front:Math.SQRT1_2,side:Math.SQRT1_2,weapon:ctx.state?.havenSession?.weapon??'longsword'})
    canvas.getContext('2d')?.putImageData(new ImageData(
      new Uint8ClampedArray(sheet.texture.image.data.buffer),width,height),0,0)
    canvas.hidden=false
  } finally { sheet.texture.dispose() }
}

const tailor=`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">
  <path d="M3 21l4-1 12-12-3-3L4 17zM4 17l3 3M13 8l3 3M16 5l2-2a2.12 2.12 0 013 3l-2 2M4 3v6M1 6h6M17 15v6m-3-3h6"/>
</svg>`

const markup=`
  <button type="button" class="rp-close" aria-label="Close account">×</button>
  <div class="rp-heading">
    <svg aria-hidden="true" viewBox="0 0 64 72" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round">
      <path d="M32 2C27 11 17 10 8 10v11a6 6 0 010 12v22L32 69l24-14V33a6 6 0 010-12V10C47 10 37 11 32 2Z"/>
      <path d="M32 9c-5 4-12 6-19 6v4m0 16v17l19 11 19-11V35m0-16v-4c-7 0-14-2-19-6Z" stroke-opacity=".63"/>
      <path d="M32 18l2 4-2 4-2-4Z M21 39c7-8-1-13 11-13s4 5 11 13Z M21 42h22M28 43q4 6 8 0M21 50l11 7 11-7M17 31l4 2m26-2-4 2"/>
    </svg>
    <div><small>Dunlin &nbsp; / &nbsp; Local server</small><h2 id="rh-passport-title">Keeper register</h2></div>
  </div>
  <div class="rp-body">
    <div data-rp="guest" hidden>
      <p>Sign in or create a keeper before adventuring to record clears. Guest progress stays separate.</p>
      <div class="rp-actions">
        <button class="rh-gold" id="rh-signin">Sign in with a passkey</button>
        <button class="rp-link" id="rh-register">New account</button>
      </div>
      <p class="rp-help">Your guest journal and private songs stay on this device.</p>
    </div>
    <form data-rp="register" hidden>
      <label for="rh-account-name">Account name</label>
      <input id="rh-account-name" autocomplete="off" autocapitalize="words" spellcheck="false" dir="auto" maxlength="64" required>
      <p class="rp-help">Use a nickname you’ll recognize in your passkey manager. Keep access to this passkey. There’s no account recovery yet.</p>
      <div class="rp-actions">
        <button class="rh-gold" id="rh-enroll">Create passkey</button>
        <button class="rp-link" type="button" id="rh-back-signin">Back</button>
      </div>
    </form>
    <div data-rp="signed" hidden>
      <div class="rp-owner">Signed in as <bdi></bdi></div>
      <div class="rp-keeper">
        <canvas width="64" height="84" aria-hidden="true" hidden></canvas>
        <form data-rp="create" hidden>
          <label for="rh-keeper-name">Keeper name</label>
          <input id="rh-keeper-name" autocomplete="off" autocapitalize="words" spellcheck="false" dir="auto" maxlength="48" required>
          <button class="rp-tailor" id="rh-create-look" type="button" aria-haspopup="dialog" hidden>${tailor}Customize appearance</button>
          <p class="rp-help">One keeper per account. Your name is permanent.</p>
          <button class="rh-gold" id="rh-create-keeper">Create keeper</button>
        </form>
        <div data-rp="keeper" hidden>
          <small>Bell keeper</small>
          <h3><bdi></bdi></h3>
          <div class="rp-details"></div>
          <button class="rp-tailor" id="rh-edit-look" type="button" aria-haspopup="dialog" hidden>${tailor}Edit appearance</button>
        </div>
      </div>
      <p class="rp-help">Guest progress stays separate. Your guest journal and private songs stay on this device.</p>
      <div class="rp-session">
        <button class="rp-link" id="rh-signout">Sign out</button>
        <label><input type="checkbox" id="rh-signout-all"> On all devices</label>
      </div>
    </div>
    <div class="rp-status" role="status" aria-live="polite"></div>
    <button type="button" class="rp-link" id="rh-passport-retry" hidden>Refresh account</button>
  </div>
  <button type="button" class="rp-leave">Continue as guest</button>`

export function createPassport(ctx,root,{changed,customize}={}) {
  if (!passportAvailable() || ctx?.localRooms!==true || window.top!==window.self) return {
    get isOpen(){return false},get account(){return null},get character(){return null},
    open(){},dispose(){},pad(){},refresh(){},async saveLook(){throw new Error(errors.sign_in)}
  }
  const styles=document.createElement('style')
  styles.textContent=ctx.sources['haven/passport.css']
  const dialog=document.createElement('dialog')
  dialog.className='rh-passport'
  dialog.setAttribute('aria-labelledby','rh-passport-title')
  dialog.innerHTML=markup
  root.append(styles,dialog)
  const $=selector=>dialog.querySelector(selector)
  const byName=name=>$('[data-rp="'+name+'"]')
  const guest=byName('guest'),register=byName('register'),signed=byName('signed')
  const create=byName('create'),keeper=byName('keeper'),retry=$('#rh-passport-retry')
  const signIn=$('#rh-signin'),all=$('#rh-signout-all')
  const displayName=$('#rh-account-name'),name=$('#rh-keeper-name')
  const createLook=$('#rh-create-look'),editLook=$('#rh-edit-look')
  const status=$('.rp-status'),leave=$('.rp-leave'),close=$('.rp-close')
  const pk=globalThis.PublicKeyCredential
  const supported=!!(window.isSecureContext && pk?.parseCreationOptionsFromJSON &&
    pk.parseRequestOptionsFromJSON && pk.prototype?.toJSON && navigator.credentials?.create && navigator.credentials?.get)
  const events=new AbortController()
  let sync
  try { sync=new BroadcastChannel('haven.passport.1') } catch {}
  let account=null,character=null,expiry,expiryTimer,sessionKey
  let disposed=false,busy=false,showRegistration=false,needsRefresh=true,challenge
  let queuedRefresh
  let lastCheck=0,portraitDrawn=false,draft

  async function post(path,body={},signal) {
    const timeout=new AbortController()
    const timer=setTimeout(()=>timeout.abort(),12000)
    try {
      const response=await fetch('/haven/'+path,{method:'POST',credentials:'same-origin',
        mode:'same-origin',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',
        headers:{'Content-Type':'application/json'},body:JSON.stringify(body),
        signal:signal?AbortSignal.any([signal,timeout.signal]):timeout.signal})
      const data=await response.json()
      if (!response.ok || data?.error) throw error(data?.error||'unavailable')
      if (!data || typeof data!=='object' || Array.isArray(data)) throw error('unavailable')
      return data
    } catch(e) {
      if (timeout.signal.aborted) throw error('unavailable')
      throw e
    } finally { clearTimeout(timer) }
  }
  function publish(next,person,expiresAt) {
    if (disposed) return
    const key=JSON.stringify([next?.id,next?.displayName,person?.id,person?.revision,person?.name,person?.look])
    if (person || next?.id!==account?.id) draft=undefined
    if (next?.id!==account?.id || person?.id!==character?.id || person?.look!==character?.look) portraitDrawn=false
    if (next?.id!==account?.id) {
      displayName.value=''
      name.value=keeperName(next?.displayName)
      all.checked=false
      showRegistration=false
    }
    account=next
    character=person
    expiry=expiresAt
    clearTimeout(expiryTimer)
    if (expiresAt) expiryTimer=setTimeout(refresh,Math.max(50,Math.min(expiresAt-Date.now(),2_147_000_000)))
    if (key!==sessionKey) {
      sessionKey=key
      changed?.(account,character)
    }
  }
  function show(message='') {
    const ready=account!==null
    guest.hidden=ready||showRegistration||needsRefresh
    register.hidden=ready||!showRegistration||needsRefresh
    signed.hidden=!ready
    create.hidden=!ready||!!character||needsRefresh
    keeper.hidden=!character
    createLook.hidden=editLook.hidden=!customize||needsRefresh
    $('.rp-keeper').hidden=create.hidden&&keeper.hidden
    $('.rp-owner bdi').textContent=account?.displayName??''
    $('.rp-keeper h3 bdi').textContent=character?.name??''
    const count=character?.skillPoints
    $('.rp-details').textContent=Number.isSafeInteger(count)&&count>=0?
      count+' skill point'+(count===1?'':'s'):''
    leave.textContent=account||busy?'Return to game':'Continue as guest'
    status.textContent=message||(!ready&&!supported?unavailable:'')
    retry.hidden=!needsRefresh||busy
    for (const el of dialog.querySelectorAll('input,button')) {
      if (el!==close && el!==leave) el.disabled=busy||(!supported && guest.contains(el))
    }
    if (ready&&dialog.open&&!portraitDrawn) {
      drawKeeper(ctx,$('canvas'),character?.look??draft)
      portraitDrawn=true
    }
  }
  function focusDefault() {
    if (!dialog.open || disposed) return
    const el=busy?close:!retry.hidden?retry:!register.hidden?displayName:
      !guest.hidden&&supported?signIn:!create.hidden?name:leave
    el.focus({preventScroll:true})
  }
  async function session(data) {
    if (disposed) return
    lastCheck=Date.now()
    showRegistration=false
    if (data.account===null) {
      needsRefresh=false
      return publish(null,null)
    }
    const {account:a,expiresAt}=data
    if (!a || typeof a.id!=='string' || !a.id || !keeperName(a.displayName,true) ||
        !Number.isFinite(expiresAt) || expiresAt<=Date.now()) throw error('sign_in')
    const user=Object.freeze({id:a.id,displayName:a.displayName})
    try {
      const {character:c}=await post('character/view',{accountId:user.id},events.signal)
      if (c!==null && (!c || typeof c.id!=='string'||!c.id||!keeperName(c.name))) throw error('unavailable')
      needsRefresh=false
      publish(user,c&&Object.freeze(c),expiresAt)
    } catch (e) {
      needsRefresh=true
      if (e.code==='sign_in' || expiresAt<=Date.now()) publish(null,null)
      else publish(user,null,expiresAt)
      throw e
    }
  }
  async function task(fn,progress,propagate=false) {
    if (disposed||busy) return
    busy=true
    show(progress)
    let message=''
    try { message=await fn() }
    catch (e) {
      if (disposed) {
        if (propagate) throw new Error(errors.sign_in)
        return
      }
      const code=typeof e.code==='string'?e.code:e.name
      if (code==='sign_in') {
        needsRefresh=true
        publish(null,null)
      }
      if (code==='already_created'||code==='already_signed_in') needsRefresh=true
      message=code==='invalid_name'?invalid(!account):
        Object.hasOwn(errors,code)?errors[code]:errors.unavailable
      if (propagate) throw new Error(message)
    } finally {
      busy=false
      challenge=null
      if (!disposed) {
        show(message)
        if (queuedRefresh) {
          const queued=queuedRefresh
          queuedRefresh=null
          queued.resolve(refresh())
        } else focusDefault()
      }
    }
  }
  function refresh() {
    if (busy) {
      queuedRefresh??=Promise.withResolvers()
      return queuedRefresh.promise
    }
    return task(async()=>{
      try { await session(await post('account/session',{},events.signal)) }
      catch (e) {
        needsRefresh=true
        if (!sessionKey || expiry && expiry<=Date.now()) publish(null,null)
        throw e
      }
    },'Checking the keeper register…')
  }
  function authenticate(kind) {
    if (!supported || busy) return
    const enrolling=kind==='register'
    const label=keeperName(displayName.value,true)
    if (enrolling&&!label) {show(invalid(true));displayName.focus();return}
    task(async()=>{
      challenge=new AbortController()
      const {signal}=challenge
      const {options}=await post('account/'+kind+'/options',enrolling?{displayName:label}:{},signal)
      signal.throwIfAborted()
      const credential=enrolling?
        await navigator.credentials.create({publicKey:pk.parseCreationOptionsFromJSON(options),signal}):
        await navigator.credentials.get({publicKey:pk.parseRequestOptionsFromJSON(options),signal})
      signal.throwIfAborted()
      if (!credential) throw error('NotAllowedError')
      // Closing the prompt can cancel the ceremony up to here. Once sent,
      // reconcile the server result even if the player closed the dialog.
      challenge=null
      show('Verifying your passkey…')
      const response=await post('account/'+kind+'/verify',{credential:credential.toJSON()},events.signal)
      if (disposed) return
      sync?.postMessage('changed')
      await session(response)
    },'Follow the passkey prompt on your device.')
  }
  function submitKeeper() {
    const label=keeperName(name.value)
    if (!label) {show(invalid(false));name.focus();return}
    if (!account || character || busy || needsRefresh) return
    task(async()=>{
      const {character:c}=await post('character/create',{name:label,accountId:account.id,look:draft},events.signal)
      if (!c?.id || typeof c.id!=='string' || !keeperName(c.name)) throw error('unavailable')
      if (disposed) return
      publish(account,Object.freeze(c),expiry)
      sync?.postMessage('changed')
    },'Entering your keeper in the register…')
  }
  function checkLook(look) {
    if (!ctx.modules?.['haven/appearance.js']?.validLook(look)) throw new Error(errors.invalid_look)
    if (disposed || !account || needsRefresh) throw new Error(errors.sign_in)
    if (busy) throw new Error('The register is updating. Please try again in a moment.')
  }
  async function saveLook(look,expectedKeeperId=character?.id) {
    checkLook(look)
    if (!character || character.id!==expectedKeeperId) throw new Error(errors.sign_in)
    if (character.look===look) return
    await task(async()=>{
      const {character:c}=await post('character/look',{accountId:account.id,look},events.signal)
      if (c?.id!==expectedKeeperId || c.look!==look || !keeperName(c.name) ||
          !Number.isSafeInteger(c.revision) || c.revision<=character.revision) throw error('unavailable')
      if (disposed) throw error('sign_in')
      publish(account,Object.freeze(c),expiry)
      sync?.postMessage('changed')
      return 'Appearance saved.'
    },'Saving your appearance…',true)
  }
  function editAppearance() {
    if (!customize || busy || !account || needsRefresh) return
    const owner=account.id,keeperId=character?.id
    customize(character?.look??draft,async look=>{
      // A sign-out or a creation in another tab invalidates this draft.
      if (account?.id!==owner || character?.id!==keeperId) throw new Error(errors.sign_in)
      if (keeperId) return saveLook(look,keeperId)
      checkLook(look)
      draft=look
      portraitDrawn=false
      show()
    })
  }
  function signout() {
    if (!account || busy) return
    task(async()=>{
      const result=await post('account/signout',all.checked?{all:true}:{},events.signal)
      if (result.account!==null) throw error('unavailable')
      if (disposed) return
      await session(result)
      sync?.postMessage('changed')
      return 'Signed out.'
    },'Signing out…')
  }
  function back() {
    if (!dialog.open) return
    challenge?.abort()
    if (showRegistration&&!busy) {
      showRegistration=false
      show()
      focusDefault()
    } else dialog.close()
  }
  function open() {
    if (disposed||dialog.open) return
    showRegistration=false
    portraitDrawn=false
    all.checked=false
    dialog.showModal()
    if (!busy && (needsRefresh||Date.now()-lastCheck>30000)) refresh()
    else if (!busy) show()
    focusDefault()
  }
  register.onsubmit=e=>{e.preventDefault();authenticate('register')}
  create.onsubmit=e=>{e.preventDefault();submitKeeper()}
  createLook.onclick=editLook.onclick=editAppearance
  $('#rh-register').onclick=()=>{
    if (!displayName.value) displayName.value=keeperName(ctx.state?.self?.name,true)
    showRegistration=true
    show()
    focusDefault()
    displayName.select()
  }
  displayName.oninput=name.oninput=()=>{status.textContent=''}
  $('#rh-back-signin').onclick=back
  signIn.onclick=()=>authenticate('login')
  $('#rh-signout').onclick=signout
  close.onclick=leave.onclick=()=>{challenge?.abort();dialog.close()}
  retry.onclick=refresh
  dialog.oncancel=e=>{e.preventDefault();back()}
  dialog.onclose=()=>{
    if (!dialog.open) {challenge?.abort();showRegistration=false}
  }
  dialog.onkeydown=dialog.onpointerdown=()=>dialog.classList.remove('rp-pad')
  function pad(buttons,prev,dir) {
    if (!dialog.open) return
    const hit=i=>buttons[i]&&!prev[i]
    if (hit(1)||hit(9)) return back()
    if (!dir&&!hit(0)) return
    dialog.classList.add('rp-pad')
    const usable=[...dialog.querySelectorAll('button,input')].filter(el=>!el.disabled&&!el.closest('[hidden]'))
    const current=usable.indexOf(document.activeElement)
    if (dir) usable[(Math.max(0,current)+dir+usable.length)%usable.length]?.focus()
    if (hit(0)) usable[current]?.click()
  }
  function dispose() {
    disposed=true
    clearTimeout(expiryTimer)
    queuedRefresh?.resolve()
    queuedRefresh=null
    events.abort()
    challenge?.abort()
    sync?.close()
    if (dialog.open) dialog.close()
    dialog.remove()
    styles.remove()
  }
  if (sync) sync.onmessage=e=>{if(e.data==='changed') refresh()}
  window.addEventListener('focus',()=>{
    if (!busy && !dialog.open && Date.now()-lastCheck>60000) refresh()
  },{signal:events.signal})
  refresh()
  return {open,pad,dispose,refresh,saveLook,get restoring(){return !sessionKey},get isOpen(){return dialog.open},get account(){return account},
    get character(){return character}}
}
