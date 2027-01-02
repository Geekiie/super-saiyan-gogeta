// Private practice imports. Only data from the supplied File objects is read.
// Deliberately ignore skins, video, scripts, storyboards and custom hitsounds.
// Format references:
// https://osu.ppy.sh/wiki/en/Client/File_formats/osu_%28file_format%29
// https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT (4.3)
const MiB = 1024 * 1024
const maxChart = 4 * MiB, maxAudio = 48 * MiB, maxTime = 30 * 60 * 1000
const audioFile = /\.(mp3|ogg|wav|flac|m4a|opus)$/i
const fields = new Set(['AudioFilename','Mode','CircleSize','Title','TitleUnicode','Artist','ArtistUnicode','Creator','Version',
  'BeatmapID','BeatmapSetID'])
const utf8 = new TextDecoder('utf-8', {fatal:true})
const encoder = new TextEncoder()
const invalidZip = 'This .osz archive is incomplete or damaged.'

function check(ok, message = invalidZip) {
  if (!ok) throw new Error(message)
}
function pathKey(name) {
  const path = name.trim().replaceAll('\\','/').replace(/^(\.\/)+/,'').normalize('NFC').toLowerCase()
  check(path && path.length <= 1024 && !/[:\x00-\x1f]/.test(path) &&
    path.split('/').every(part => part && part !== '..' && part !== '.'), 'Choose a local file in the song folder.')
  return path
}
function addFile(entries, path, entry) {
  if (!/\.osu$/i.test(path) && !audioFile.test(path)) return
  const key = pathKey(path)
  check(!entries.has(key), 'Duplicate filenames. Import each song folder separately.')
  entries.set(key,entry)
}

// Standard ZIP CRC-32, checked before parsing chart text or returning audio.
const crcTable = Uint32Array.from({length:256}, (_, n) => {
  for (let i=0; i<8; i++) n = (n >>> 1) ^ ((n & 1) ? 0xedb88320 : 0)
  return n
})
function crc32(bytes) {
  let crc = -1
  for (let i=0; i<bytes.length; i++) crc = crcTable[(crc ^ bytes[i]) & 255] ^ (crc >>> 8)
  return ~crc >>> 0
}

async function unzipEntry(file, limit, entry) {
  const {offset, size, packed, method, flags, name, crc} = entry
  check(!(flags & 1) && (method === 0 || method === 8), 'Use an unencrypted .osz with stored or deflated files.')
  check(offset + 30 <= limit && packed <= size + MiB)
  const header = new DataView(await file.slice(offset,offset+30).arrayBuffer())
  check(header.getUint32(0,true) === 0x04034b50 &&
    header.getUint16(6,true) === flags && header.getUint16(8,true) === method)
  if (!(flags & 8)) check(header.getUint32(14,true) === crc &&
    header.getUint32(18,true) === packed && header.getUint32(22,true) === size)
  const nameSize = header.getUint16(26,true)
  const start = offset + 30 + nameSize + header.getUint16(28,true)
  check(start + packed <= limit && nameSize === name.length)
  const local = new Uint8Array(await file.slice(offset+30,offset+30+nameSize).arrayBuffer())
  check(name.every((byte,i)=>byte === local[i]))
  const data = file.slice(start,start+packed)
  let bytes
  if (method === 0) {
    check(packed === size)
    bytes = new Uint8Array(await data.arrayBuffer())
  } else {
    let decoder
    try { decoder = new DecompressionStream('deflate-raw') }
    catch { throw new Error('Extract the .osz locally and select the .osu and audio files together.') }
    // Limit input per transform too. A single large compressed chunk can
    // otherwise expand in memory before the first output check runs.
    const packedBytes = new Uint8Array(await data.arrayBuffer())
    let cursor = 0
    const input = new ReadableStream({
      pull(controller) {
        if (cursor >= packed) return controller.close()
        controller.enqueue(packedBytes.subarray(cursor,cursor+8192))
        cursor += 8192
      }
    })
    bytes = new Uint8Array(size)
    const reader = input.pipeThrough(decoder).getReader()
    let written = 0
    try {
      while (true) {
        const {value,done} = await reader.read()
        if (done) break
        check(written + value.length <= size)
        bytes.set(value,written)
        written += value.length
      }
      check(written === size)
    } finally {
      await reader.cancel().catch(()=>{})
    }
  }
  check(crc32(bytes) === crc)
  return bytes.buffer
}

// Read only the central directory, then the maps and their referenced audio.
// ZIP64, multipart and encrypted archives are outside the local import format.
async function archive(file) {
  const tail = new DataView(await file.slice(Math.max(0,file.size-65557)).arrayBuffer())
  let end = tail.byteLength - 22
  while (end >= 0 && (tail.getUint32(end,true) !== 0x06054b50 ||
      end+22+tail.getUint16(end+20,true) !== tail.byteLength)) end--
  check(end >= 0 && tail.getUint32(end+4,true) === 0)
  const count = tail.getUint16(end+10,true)
  const length = tail.getUint32(end+12,true)
  const limit = tail.getUint32(end+16,true)
  check(count <= 4096 && length <= 4 * MiB, 'Too many entries in this .osz.')
  check(count === tail.getUint16(end+8,true) && limit + length === file.size - tail.byteLength + end)
  const index = new DataView(await file.slice(limit,limit+length).arrayBuffer())
  const entries = new Map()
  let at = 0
  for (let i=0; i<count; i++) {
    check(at+46 <= length && index.getUint32(at,true) === 0x02014b50)
    const u16 = n => index.getUint16(at+n,true)
    const u32 = n => index.getUint32(at+n,true)
    const next = at+46+u16(28)+u16(30)+u16(32)
    check(next <= length && u16(34) === 0 && u16(28) <= 4096)
    const name = new Uint8Array(index.buffer,at+46,u16(28))
    const entry = {name,flags:u16(8),method:u16(10),crc:u32(16),packed:u32(20),size:u32(24),offset:u32(42)}
    let path
    try { path = utf8.decode(name) }
    catch {
      check(!(entry.flags & 0x800))
      path = new TextDecoder('windows-1252').decode(name)
    }
    addFile(entries,path,{size:entry.size,read:()=>unzipEntry(file,limit,entry)})
    at = next
  }
  check(at === length)
  return entries
}

function numeric(field, message) {
  check(typeof field === 'string' && /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(field.trim()),message)
  const value = Number(field)
  check(Number.isFinite(value),message)
  return value
}
function timingPoint(row) {
  const f = row.split(',',8)
  const error = 'Invalid timing point.'
  const time = numeric(f[0],error), beatLength = numeric(f[1],error)
  check(Math.abs(time) <= maxTime && Math.abs(beatLength) >= .001,error)
  check(f[6] == null || /^[01]$/.test(f[6].trim()),error)
  const inherited = f[6] == null ? beatLength < 0 : f[6].trim() === '0'
  if (inherited) {
    check(beatLength < 0,error)
    return {time,inherited,velocity:Math.max(.01,Math.min(10,-100/beatLength))}
  }
  const meter = f[2] == null ? 4 : numeric(f[2],error)
  check(beatLength > 0 && beatLength <= maxTime && Number.isSafeInteger(meter) && meter > 0,error)
  return {time,inherited,meter,beatLength,bpm:60000/beatLength}
}
function hitObject(row, keys) {
  const [column,,start,type,,tail] = row.split(',',6)
  const error = 'Invalid note in this difficulty.'
  const x = numeric(column,error), flags = numeric(type,error)
  // Compare on the same microsecond grid as the judgement engine.
  const time = Math.round(numeric(start,error)*1000)/1000
  check(time >= 0 && time <= maxTime && Number.isInteger(flags) && flags >= 0 && flags < 256,error)
  const lane = Math.max(0,Math.min(keys-1,Math.floor(x*keys/512)))
  const kind = flags & (1|2|8|128)
  if (kind === 1) return {time,lane}
  check(kind === 128,'Only osu!mania taps and holds can be imported.')
  const end = Math.round(numeric(tail?.split(':',1)[0],'Missing hold release time.')*1000)/1000
  check(end > time && end <= maxTime,'Invalid hold release time.')
  return {time,lane,end}
}

// Choose rehearsal boundaries on downbeats near each 20-second mark.
// Keep chords together and wait out holds, even when other lanes are busy.
function practiceSections(notes,tempoMap,finalImpact) {
  const phrases = [{start:0,first:0,count:0,name:'Section 1'}]
  let latestEnd = -1, tempo = -1
  for (let i=0; i<notes.length; i++) {
    const {time,end} = notes[i]
    while (tempoMap[tempo+1]?.time <= time) tempo++
    const target = phrases.at(-1).start + 20000
    if (i && time > latestEnd && time >= target && time <= finalImpact-5000) {
      const point = tempoMap[tempo]
      let start
      if (point) {
        const bar = point.beatLength*point.meter
        const downbeat = point.time + bar*Math.floor((time-point.time+.5)/bar)
        if (downbeat > latestEnd && time-downbeat <= 2500) start = Math.min(time,downbeat)
      }
      if (start == null && (!point || time >= target+2500)) {
        start = Math.max(time-2000,(time+latestEnd)/2)
      }
      if (start != null) phrases.push({start,first:i,count:0,name:'Section '+(phrases.length+1)})
    }
    latestEnd = Math.max(latestEnd,end ?? time)
    phrases.at(-1).count++
  }
  return phrases
}

// AudioLeadIn is pre-roll, not an offset. Notes already use song milliseconds.
function parseChart(buffer) {
  let source
  try { source = utf8.decode(buffer) }
  catch { throw new Error('Save the .osu chart as UTF-8.') }
  check(/^osu file format v\d+[ \t]*(?:[\r\n]|$)/i.test(source.trimStart()),'Choose a valid .osu chart.')
  const meta = new Map(), timingPoints = [], objects = []
  let section
  for (const raw of source.matchAll(/[^\r\n]+/g)) {
    const line = raw[0].trim()
    if (!line || line.startsWith('//')) continue
    if (line.startsWith('[') && line.endsWith(']')) { section = line; continue }
    if (section === '[HitObjects]') {
      // Most mixed Songs folders contain other rulesets. Don't collect a
      // whole chart's worth of objects when its mode is already known.
      if (!objects.length && meta.has('Mode')) check(meta.get('Mode') === '3','Select an osu!mania chart.')
      check(objects.length < 50000,'This difficulty exceeds 50,000 notes.')
      objects.push(line)
    } else if (section === '[TimingPoints]') {
      check(timingPoints.length < 20000,'Too many timing points.')
      timingPoints.push(timingPoint(line))
    } else if (section === '[General]' || section === '[Metadata]' || section === '[Difficulty]') {
      const split = line.indexOf(':')
      if (split > 0) {
        const name = line.slice(0,split).trim()
        if (fields.has(name)) meta.set(name,line.slice(split+1).trim())
      }
    }
  }
  check(meta.get('Mode') === '3','Select an osu!mania chart.')
  const keys = Number(meta.get('CircleSize'))
  check(Number.isInteger(keys) && keys >= 4 && keys <= 7,'Select a 4K, 5K, 6K or 7K difficulty.')
  check(objects.length,'This difficulty has no notes.')
  const audio = pathKey((meta.get('AudioFilename') || '').replace(/^"(.*)"$/,'$1'))
  check(audioFile.test(audio),'Choose a chart with MP3, Ogg, WAV, FLAC, M4A or Opus audio.')
  const notes = objects.map(row=>hitObject(row,keys)).sort((a,b)=>a.time-b.time || a.lane-b.lane)
  const ends = Array(keys).fill(-1)
  for (const n of notes) {
    check(n.time > ends[n.lane],'Two notes overlap in the same lane.')
    ends[n.lane] = n.end ?? n.time
  }
  const finalImpact = Math.max(...ends)
  const duration = Math.ceil(finalImpact) + 1000
  timingPoints.sort((a,b)=>a.time-b.time)
  const tempoMap = timingPoints.filter(p=>!p.inherited)
  const tempo = tempoMap.findLast(p=>p.time <= notes[0].time) ?? tempoMap[0]
  // Local or unpublished maps may use -1 or 0. A reference is display
  // metadata only, never an address, replay ID or proof of a duet match.
  const ref = key => {
    const id=meta.get(key)
    return /^[1-9]\d{0,15}$/.test(id) && Number.isSafeInteger(Number(id)) ? Number(id) : undefined
  }
  const text = key => meta.get(key)?.replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,'').slice(0,160)
  return {audio,chart:{
    version:1, local:true, keys, notes, finalImpact, mapEnd:finalImpact, duration, timingPoints, tempoMap,
    beatmapId:ref('BeatmapID'), beatmapSetId:ref('BeatmapSetID'),
    phrases:practiceSections(notes,tempoMap,finalImpact),
    bpm:tempo?.bpm, beatMs:tempo?.beatLength, offset:tempo?.time ?? 0,
    title:text('TitleUnicode') || text('Title') || 'Untitled',
    artist:text('ArtistUnicode') || text('Artist') || 'Unknown artist',
    creator:text('Creator') || '', difficulty:text('Version') || keys+'K'
  }}
}
const hex = bytes => Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('')
async function digest(bytes) {
  try { return new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes)) }
  catch { return null }
}

// Keep the match key off chart objects, replay data and the network. A
// practice excerpt built by spreading a chart cannot attest to the full song.
const practiceKeys = new WeakMap()
let privateId = 0
async function identify(chart,buffer,audioHash) {
  const chartHash = audioHash && await digest(buffer)
  // Preserve the original local replay ID across importer upgrades.
  const id = chartHash && await digest(encoder.encode(hex(audioHash)+hex(chartHash)))
  if (!id) {
    chart.id = 'local-only-' + (++privateId)
    return
  }
  chart.id = 'local-' + hex(id).slice(0,32)
  const pair = new Uint8Array(64)
  pair.set(audioHash)
  pair.set(chartHash,32)
  try {
    const key = await globalThis.crypto.subtle.importKey('raw',pair,
      {name:'HMAC',hash:'SHA-256'},false,['sign'])
    practiceKeys.set(chart,key)
  } catch { /* Web Crypto support is optional for private practice. */ }
}

export function canPracticeSync(chart) {
  return chart?.local === true && practiceKeys.has(chart) && typeof globalThis.crypto?.subtle?.sign === 'function'
}

// Invoked by the room only after both players opt in. One challenge per
// attempt. Never substitute a reusable chart ID if matching is unavailable.
export async function practiceProof(chart,challenge) {
  if (!canPracticeSync(chart) || typeof challenge !== 'string' || !/^[a-f0-9]{32}$/.test(challenge)) return null
  try {
    const message = encoder.encode('Rhythm Haven practice v1/' + chart.version + '/' + challenge)
    const proof = await globalThis.crypto.subtle.sign('HMAC',practiceKeys.get(chart),message)
    return hex(new Uint8Array(proof))
  } catch {
    practiceKeys.delete(chart)
    return null
  }
}

function checkSize(entry,limit) {
  check(entry.size > 0 && entry.size <= limit,'Empty or oversized file. Use charts up to 4 MiB and audio up to 48 MiB.')
}
function looseEntry(file) {
  return {size:file.size,read:()=>file.arrayBuffer()}
}
// Each archive is a separate namespace. Sibling difficulties share encoded
// bytes. Pass audio.slice(0) to decodeAudioData to keep the source intact.
export async function loadLibrary(files, {onWarning} = {}) {
  const selected = Array.from(files)
  check(selected.length <= 256 && selected.reduce((n,f)=>n+f.size,0) <= 256*MiB,
    'Choose up to 256 files and 256 MiB at once.')
  const loose = new Map(), results = [], ids = new Set()
  let bytesLeft = 128*MiB, chartsLeft = 128, notesLeft = 200000
  let firstError
  function warn(error) {
    firstError ??= error
    onWarning?.(error.message)
  }
  async function read(entry,limit) {
    checkSize(entry,limit)
    check(entry.size <= bytesLeft,'Import fewer songs at once.')
    bytesLeft -= entry.size
    const buffer = await entry.read()
    check(buffer.byteLength === entry.size)
    return buffer
  }
  async function collect(entries) {
    const audioCache = new Map()
    for (const [path,entry] of entries) {
      if (!path.endsWith('.osu')) continue
      check(chartsLeft-- > 0,'Choose up to 128 difficulties at once.')
      try {
        const buffer = await read(entry,maxChart)
        const {audio,chart} = parseChart(buffer)
        const song = entries.get(path.slice(0,path.lastIndexOf('/')+1)+audio)
        check(song,'Missing song audio. Select the .osu and matching audio together, or choose the .osz.')
        if (!audioCache.has(song)) {
          const bytes = await read(song,maxAudio)
          audioCache.set(song,{bytes,hash:await digest(bytes)})
        }
        const {bytes,hash} = audioCache.get(song)
        await identify(chart,buffer,hash)
        if (ids.has(chart.id)) continue
        check(chart.notes.length <= notesLeft,'Import fewer notes at once.')
        notesLeft -= chart.notes.length
        ids.add(chart.id)
        results.push({chart,audio:bytes,source:buffer,audioPath:audio})
      } catch (error) { warn(error) }
    }
  }
  for (const file of selected) {
    if (/\.osz$/i.test(file.name)) {
      try { await collect(await archive(file)) }
      catch (error) { warn(error) }
    } else addFile(loose,file.webkitRelativePath || file.name,looseEntry(file))
  }
  await collect(loose)
  if (!results.length) throw firstError ?? new Error('Select a 4–7K osu!mania .osz or an .osu chart with its audio.')
  return results.sort((a,b)=>a.chart.keys-b.chart.keys || a.chart.notes.length-b.chart.notes.length)
}

// Local changes are a view of the full score. Apply them before slicing a
// practice section so that a bar never changes roles on a loop or retry.
// Each fourth measure is the opponent's answer. A tempo change is a new
// measure boundary. Keep counting measures across the change.
export function practicePart(chart,{weapon='longsword',mirror=false,guards=false}={}) {
  check(chart.local && ['longsword','hammer','daggers'].includes(weapon),'Choose a local chart and weapon.')
  const result={...chart,weapon,modifiers:{mirror:!!mirror,guards:!!guards}}
  if(!mirror&&!guards)return result
  const {keys,tempoMap}=chart
  let point=0,origin=0,bar=2000,count=0
  result.notes=chart.notes.map(n=>{
    while(point<tempoMap.length && tempoMap[point].time<=n.time) {
      const p=tempoMap[point]
      if(point>0) count+=Math.ceil(Math.max(0,p.time-origin-.5)/bar)
      origin=p.time
      bar=p.beatLength*p.meter
      point++
    }
    const measure=count+Math.floor((n.time-origin+.5)/bar)
    return {...n,lane:mirror?keys-1-n.lane:n.lane,defense:!!guards&&measure%4===3}
  })
  // Keep tied heads in the same deterministic order as a fresh import.
  if(mirror)result.notes.sort((a,b)=>a.time-b.time || a.lane-b.lane)
  return result
}

// Only these two readers survive browsing. Drop the parsed chart, source
// bytes and unrelated file handles. Reuse the normal private importer on
// selection so folder, loose and archive copies share the same duet identity.
function folderLoader(map,song,audio) {
  return async () => {
    const [entry]=await loadLibrary([
      {name:'score.osu',size:map.size,arrayBuffer:map.read},
      {name:audio,size:song.size,arrayBuffer:song.read}
    ])
    return entry
  }
}
let folderId=0
export async function indexFolder(files,{onProgress,signal}={}) {
  signal?.throwIfAborted()
  const loose=new Map(), jobs=[], rows=[]
  let skipped=0, last=performance.now()
  // Snapshot the browser's FileList before the picker is cleared. Never
  // read artwork, storyboards, videos, or an unrelated audio file.
  for (const file of Array.from(files)) {
    if (/\.osz$/i.test(file.name)) jobs.push({file})
    else if (/\.osu$/i.test(file.name) || audioFile.test(file.name)) {
      try {
        const path=pathKey(file.webkitRelativePath || file.name)
        // Ambiguous siblings only invalidate the affected difficulties.
        loose.set(path,loose.has(path)?null:looseEntry(file))
        if (path.endsWith('.osu')) jobs.push({path})
      } catch { if (/\.osu$/i.test(file.name)) skipped++ }
    }
    if (performance.now()-last>25) {
      await new Promise(resolve=>setTimeout(resolve,0))
      signal?.throwIfAborted()
      last=performance.now()
    }
  }
  async function inspect(entries,path) {
    const map=entries.get(path)
    try {
      check(map)
      checkSize(map,maxChart)
      const buffer=await map.read()
      check(buffer.byteLength===map.size)
      const {chart,audio}=parseChart(buffer)
      const song=entries.get(path.slice(0,path.lastIndexOf('/')+1)+audio)
      check(song)
      checkSize(song,maxAudio)
      const {title,artist,creator,difficulty,keys,duration,finalImpact,beatmapSetId,beatmapId,bpm}=chart
      rows.push({id:'folder-'+(++folderId),title,artist,creator,difficulty,keys,duration,finalImpact,
        beatmapSetId,beatmapId,bpm,count:chart.notes.length,notes:chart.notes.length,
        load:folderLoader(map,song,audio)})
    } catch { skipped++ }
  }
  async function index({path,file}) {
    if (path) return inspect(loose,path)
    try {
      // Keep the same archive expansion bounds even in a very large folder.
      check(file.size<=256*MiB)
      const entries=await archive(file)
      let charts=128, budget=128*MiB, found=false
      for (const [key,entry] of entries) {
        if (!key.endsWith('.osu')) continue
        found=true
        budget-=entry.size
        check(charts-- > 0 && budget>=0)
        if (signal?.aborted) return
        await inspect(entries,key)
      }
      if (!found) skipped++
    } catch { skipped++ }
  }
  // Bound transient chart memory. File reads yield to rendering in normal
  // browsers. Yield explicitly on cached files and synchronous rejections.
  onProgress?.(0,jobs.length,0)
  for (let i=0;i<jobs.length;i+=4) {
    signal?.throwIfAborted()
    await Promise.all(jobs.slice(i,i+4).map(index))
    if (i+4>=jobs.length || performance.now()-last>40) {
      onProgress?.(Math.min(i+4,jobs.length),jobs.length,rows.length)
      if (i+4<jobs.length) await new Promise(resolve=>setTimeout(resolve,0))
      last=performance.now()
    }
  }
  signal?.throwIfAborted()
  return {rows,skipped}
}
