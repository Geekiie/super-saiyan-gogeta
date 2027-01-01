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

export async function stage(current, manifest, getFile) {
  checkManifest(manifest)
  const { sources, modules } = current || {}
  const next = { manifest, sources: {}, modules: {} }
  const available = new Map(Object.entries(current?.manifest.files ?? {}).map(([k,h]) => [h, sources[k]]))
  const pending = new Map()
  await Promise.all(Object.entries(manifest.files).map(async ([name, hash]) => {
    if (!available.has(hash) && !pending.has(hash)) {
      pending.set(hash, (async () => {
        const data = await getFile(hash, name)
        if (await digest(data) !== hash) throw Error(`Checksum mismatch for ${name}`)
        return decoder.decode(data)
      })())
    }
    const source = available.get(hash) ?? await pending.get(hash)
    next.sources[name] = source
    if (name.endsWith('.js')) {
      if (current?.manifest.files[name] === hash) {
        next.modules[name] = modules[name]
      } else {
        const url = URL.createObjectURL(new Blob([source, `\n//# sourceURL=gogeta/${name}`], {type: 'text/javascript'}))
        try { next.modules[name] = await import(url) }
        finally { URL.revokeObjectURL(url) }
      }
    }
  }))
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
          commit(await stage(null, cache.manifest, (_, name) => encoder.encode(cache[name])))
        }
      } catch (error) { console.warn('Using bundled game', error) }
    }
    if (!live) commit(await stage(null, embedded.manifest, (_, name) => encoder.encode(embedded.sources[name])))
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
      const build = await stage(live, state.pending, async hash => (await get('files/' + hash)).arrayBuffer())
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
