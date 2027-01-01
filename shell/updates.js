import { isRecording } from './deferred.js'

// The transport, DOM root and frame loop outlive every playable build.
const decoder = new TextDecoder('utf-8', { fatal: true })
const encoder = new TextEncoder()
const isHash = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)

export function checkManifest(m) {
  if (m?.version !== 1 || !/^[0-9a-f]{7,64}$/.test(m.revision) ||
      !Number.isSafeInteger(m.builtAt) || !m.files || !isHash(m.files['runtime.js'])) {
    throw Error('Unsupported game manifest')
  }
  for (const [name, hash] of Object.entries(m.files)) {
    if (!/^[\w/-]+\.(js|css|json|svg)$/.test(name) || !isHash(hash)) throw Error('Invalid game file')
  }
  return m
}

export async function digest(bytes) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  return Array.from(hash, n => n.toString(16).padStart(2, '0')).join('')
}

async function verified(getFile, hash, name) {
  const data = await getFile(hash, name)
  if (await digest(data) !== hash) throw Error(`Checksum mismatch for ${name}`)
  return decoder.decode(data)
}

function load(slot, getFile, hash, name) {
  return slot.promise ??= verified(getFile, hash, name).catch(error => {
    delete slot.promise
    throw error
  })
}

// Keep the active area's banks and recent songs warm across code patches.
// Each slot belongs only to builds still using that hash. Never evict an
// in-flight request, even if the player moves rapidly between areas.
let access = 0
function retain(deferred, slot) {
  slot.used = ++access
  let oldest, count = 0
  for (const item of deferred.values()) {
    if (!item.used) continue
    count++
    if (!oldest || item.used < oldest.used) oldest = item
  }
  if (count > 4) {
    delete oldest.promise
    delete oldest.used
  }
}

// Capture this build only. Old worlds can finish loading after an install
// without looking up a path in a newer manifest or retaining prior builds.
function reader({ manifest, sources, deferred }, getFile) {
  return async name => {
    if (typeof name !== 'string' || !Object.hasOwn(manifest.files, name)) throw Error('Unknown game file')
    if (Object.hasOwn(sources, name)) return sources[name]
    const hash = manifest.files[name]
    const slot = deferred.get(hash)
    const text = await load(slot, getFile, hash, name)
    retain(deferred, slot)
    return text
  }
}

export async function stage(current, manifest, getFile, initial) {
  checkManifest(manifest)
  const { sources, modules } = current || {}
  const next = { manifest, sources: {}, modules: {}, deferred: new Map() }
  const available = new Map(Object.entries(sources ?? {}).map(([name,text]) => [current.manifest.files[name], text]))
  const pending = new Map()
  const eager = initial ? (_, name) => {
    if (typeof initial.sources[name] !== 'string') throw Error(`Missing game file: ${name}`)
    return encoder.encode(initial.sources[name])
  } : getFile
  await Promise.all(Object.entries(manifest.files).map(async ([name, hash]) => {
    const unchanged = current?.manifest.files[name] === hash
    const slot = pending.get(hash) ?? current?.deferred?.get(hash) ?? {}
    pending.set(hash, slot)
    // An edit or addition always goes through verification before commit.
    // Unchanged recordings share at most one request across live updates.
    const omitted = !current && (initial?.dev || initial?.streaming===true) && !Object.hasOwn(initial.sources, name)
    if (isRecording(name) && !available.has(hash) && (omitted || unchanged && current.deferred?.has(hash))) {
      next.deferred.set(hash, slot)
      return
    }
    const source = available.get(hash) ?? await load(slot, eager, hash, name)
    next.sources[name] = source
    if (name.endsWith('.js')) {
      if (unchanged) {
        next.modules[name] = modules[name]
      } else {
        const url = URL.createObjectURL(new Blob([source, `\n//# sourceURL=gogeta/${name}`], {type: 'text/javascript'}))
        try { next.modules[name] = await import(url) }
        finally { URL.revokeObjectURL(url) }
      }
    }
  }))
  next.readSource = reader(next, getFile)
  return next
}

// One transaction commits the manifest and just the changed file bodies.
// Private browsing or quota failures still allow an in-memory update.
async function openCache() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('super-saiyan-gogeta-v1', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('game')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
  })
}

async function readCache() {
  const db = await openCache()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('game')
    const store = tx.objectStore('game')
    const keys = store.getAllKeys(), values = store.getAll()
    tx.oncomplete = () => resolve(Object.fromEntries(keys.result.map((k,i) => [k, values.result[i]])))
    tx.onabort = () => reject(tx.error)
    db.close()
  })
}

async function saveCache(build) {
  const db = await openCache()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('game', 'readwrite')
    const store = tx.objectStore('game')
    const request = store.get('manifest')
    request.onsuccess = () => {
      const old = request.result
      if (old && old.builtAt > build.manifest.builtAt) return
      for (const key of Object.keys(old?.files || {})) {
        if (!(key in build.sources)) store.delete(key)
      }
      for (const [key, text] of Object.entries(build.sources)) {
        if (old?.files[key] !== build.manifest.files[key]) store.put(text, key)
      }
      store.put(build.manifest, 'manifest')
    }
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error)
    db.close()
  })
}

export function createUpdater({ embedded, install, refresh, toast }) {
  const { dev } = embedded
  const base = dev ? new URL('./', location.href).href : 'https://geekiie.github.io/super-saiyan-gogeta/'
  const state = { pending: null, checking: false, applying: false, revision: '', count: 0 }
  let live, queued = false

  function commit(build) {
    install(build, live)
    live = build
    state.revision = build.manifest.revision
    state.pending = null
  }

  async function boot() {
    if (!dev) {
      try {
        const cache = await readCache()
        if (cache.manifest && cache.manifest.builtAt > embedded.manifest.builtAt) {
          // Hosted builds persist a sparse journal. A download always
          // requires the complete game, even on a shared storage origin.
          commit(await stage(null, cache.manifest, getFile, { sources: cache, streaming:embedded.streaming }))
        }
      } catch (error) { console.warn('Using bundled game', error) }
    }
    if (!live) commit(await stage(null, embedded.manifest, getFile, embedded))
    refresh()
    setInterval(() => check(), dev ? 1000 : 8000)
    window.addEventListener('focus', () => check())
    check()
  }

  async function get(path) {
    const response = await fetch(base + path, {
      cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(12000)
    })
    if (!response.ok) throw Error(`Update server returned ${response.status}`)
    return response
  }

  async function getFile(hash) {
    return (await get('files/' + hash)).arrayBuffer()
  }

  async function check(manual = false) {
    if (state.checking || state.applying || !live) return
    const wasPending = state.pending
    state.checking = true
    if (manual) refresh()
    try {
      const m = checkManifest(await (await get(`manifest.json?v=${Date.now()}`)).json())
      if (m.revision === live.manifest.revision) {
        state.pending = null
        if (manual) toast('You’re up to date')
      } else if (dev || m.builtAt >= live.manifest.builtAt) {
        state.count = Object.entries(m.files).filter(([name,hash]) => live.manifest.files[name] !== hash).length
        state.pending = m
      } else if (manual) toast('You have a newer build')
    } catch (error) {
      if (manual) toast('Update check failed. Try again shortly.')
    } finally {
      state.checking = false
      if (manual || state.pending || wasPending) refresh()
      if (queued) {
        queued = false
        await apply()
      }
    }
  }

  async function apply() {
    if (state.applying || !state.pending) return
    if (state.checking) { queued = true; return }
    state.applying = true
    refresh()
    try {
      const build = await stage(live, state.pending, getFile)
      commit(build)
      if (!dev) {
        try { await saveCache(live) }
        catch { toast('Updated for this session. Local storage unavailable.'); return }
      }
      toast('Update installed')
    } catch (error) {
      console.error(error)
      toast('Update failed. Your current game is still running.')
    } finally {
      state.applying = false
      refresh()
    }
  }

  return { state, boot, apply, check: () => check(true) }
}
