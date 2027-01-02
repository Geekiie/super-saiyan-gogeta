// Private practice. Nothing is saved on import or on starring a session song.
// Keep an index separate from the original bytes so browsing a large collection
// never pulls its recordings, note data or authentication keys into memory.
const dbName='ssg:rhythm-haven:songbook'
const MiB=1024*1024
const local=id=>typeof id==='string' && /^local-[0-9a-f]{32}$/.test(id)
const validSize=(bytes,max)=>bytes instanceof ArrayBuffer && bytes.byteLength>0 && bytes.byteLength<=max*MiB
const words=value=>String(value).normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'')
const compare=new Intl.Collator(undefined,{numeric:true,sensitivity:'base'})
const blocked='Storage is unavailable. You can still play imported songs this session.'
const missing='This song is no longer saved. Import it again to play.'
const unreadable='Could not verify this recording and chart. Forget the copy and import the originals again.'
const time=ms=>Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')
const recordingSize=n=>n<MiB ? Math.ceil(n/1024)+' KB' : (n/MiB).toFixed(1)+' MB'

function summary({chart},favorite) {
  const {id,title,artist,creator,difficulty,keys,finalImpact,notes,beatmapId,beatmapSetId}=chart
  return {id,title,artist,creator,difficulty,keys,finalImpact,count:notes.length,favorite,beatmapId,beatmapSetId}
}
function metadata(row) {
  return local(row?.id) && [row.title,row.artist,row.creator,row.difficulty].every(s=>typeof s==='string' && s.length<=160) &&
    Number.isInteger(row.keys) && row.keys>=4 && row.keys<=7 && Number.isFinite(row.finalImpact) &&
    row.finalImpact>=0 && row.finalImpact<=1800000 && Number.isInteger(row.count) && row.count>=1 &&
    row.count<=50000 && typeof row.favorite==='boolean' && /^[a-f0-9]{64}$/.test(row.recording)
}
export function filterSongs(rows,{query='',keys=0,stars=false}={}) {
  const terms=words(query).trim().split(/\s+/)
  return rows.filter(row=>{
    if ((keys && keys!==row.keys) || (stars && !row.favorite)) return false
    const text=words([row.title,row.artist,row.creator,row.difficulty,row.keys+'K',row.beatmapId,row.beatmapSetId].join(' '))
    return terms.every(term=>text.includes(term))
  }).sort((a,b)=>Number(!a.favorite)-Number(!b.favorite) || compare.compare(a.title,b.title) ||
    compare.compare(a.artist,b.artist) || a.keys-b.keys || a.count-b.count || compare.compare(a.difficulty,b.difficulty))
}

// Only exact difficulties get a play button. The set ID alone can cover
// very different charts. No request goes out to check local availability.
export function matchPicks(picks,rows) {
  const byId=new Map(),byName=new Map()
  for(const row of rows){
    if(row.beatmapId)byId.set(row.beatmapId,row)
    else if(row.beatmapSetId)byName.set(row.beatmapSetId+'/'+row.keys+'/'+words(row.difficulty),row)
  }
  return picks.map(pick=>{
    const found=byId.get(pick.mapId)??byName.get(pick.id+'/'+pick.keys+'/'+words(pick.difficulty))
    const match=found?.keys===pick.keys && (!found.beatmapSetId||found.beatmapSetId===pick.id)?found:null
    return {...pick,id:'pick-'+pick.mapId,beatmapId:pick.mapId,beatmapSetId:pick.id,match}
  })
}

// All writes including last-reference cleanup are one transaction. A second
// tab can mark a favorite or forget a difficulty without leaving orphan audio.
function transact(names,mode,perform) {
  return new Promise((resolve,reject)=>{
    let expired=false,tx,result
    const timer=setTimeout(fail,6000)
    function fail() {
      expired=true
      clearTimeout(timer)
      const quota=tx?.error?.name==='QuotaExceededError'
      try {tx?.abort()} catch {}
      reject(Error(quota?'Storage is full. Forget some saved songs and try again.':blocked))
    }
    try {
      const request=globalThis.indexedDB.open(dbName,1)
      request.onblocked=request.onerror=fail
      request.onupgradeneeded=()=>{
        const db=request.result
        db.createObjectStore('index',{keyPath:'id'}).createIndex('recording','recording')
        db.createObjectStore('charts')
        db.createObjectStore('audio')
      }
      request.onsuccess=()=>{
        const db=request.result
        try {
          if (expired) return
          tx=db.transaction(names,mode)
          tx.onabort=fail
          tx.oncomplete=()=>{clearTimeout(timer);resolve(result)}
          const stores=Object.fromEntries(names.map(name=>[name,tx.objectStore(name)]))
          perform(stores,value=>{result=value})
        } catch {fail()}
        finally {db.close()}
      }
    } catch {fail()}
  })
}

const all=['index','charts','audio']
const asFile=(name,bytes)=>({name,size:bytes.byteLength,arrayBuffer:async()=>bytes})
// Reject mislabeled files before the more expensive decoding and proof checks.
function container(bytes) {
  const b=new Uint8Array(bytes,0,Math.min(bytes.byteLength,12))
  const start=String.fromCharCode(...b)
  return start.startsWith('OggS') || start.startsWith('ID3') || start.startsWith('fLaC') ||
    start.slice(4,8)==='ftyp' || (start.startsWith('RIFF') && start.slice(8,12)==='WAVE') ||
    (b[0]===255 && (b[1]&224)===224)
}
async function recordingId(audio) {
  const digest=await crypto.subtle.digest('SHA-256',audio)
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')
}

export function songStorage(library) {
  async function list() {
    return transact(['index'],'readonly',({index},done)=>{
      const req=index.getAll()
      req.onsuccess=()=>done(req.result.filter(metadata))
    })
  }
  async function restore(entries) {
    const {audio,audioPath}=entries[0]
    if (entries.some(e=>!local(e.chart?.id) || !validSize(e.source,4)) || !validSize(audio,48) ||
        typeof audioPath!=='string' || audioPath.length>1024 || !container(audio)) throw Error(unreadable)
    // Reuse the normal importer. It enforces note, path and size bounds,
    // re-derives the private duet key and marks the chart as local practice.
    // Sibling difficulties share the same audio hash during this pass.
    const charts=entries.map((entry,i)=>asFile(i+'.osu',entry.source))
    const checked=await library.loadLibrary([...charts,asFile(audioPath,audio)])
    const ids=new Map(entries.map(e=>[e.source,e.chart.id]))
    if (checked.length!==entries.length || checked.some(e=>!e.chart.local || ids.get(e.source)!==e.chart.id))
      throw Error(unreadable)
    return checked
  }
  async function read(id) {
    if (!local(id)) throw Error(unreadable)
    const data=await transact(all,'readonly',({index,charts,audio},done)=>{
      const row=index.get(id),source=charts.get(id)
      row.onsuccess=()=>{
        if (!metadata(row.result)) return
        const recording=audio.get(row.result.recording)
        recording.onsuccess=()=>done({chart:source.result,audio:recording.result})
      }
    })
    if (!data) throw Error(missing)
    const [entry]=await restore([{chart:{id},source:data.chart?.source,audioPath:data.chart?.audioPath,audio:data.audio}])
    return entry
  }
  async function remember(entries,stars=new Set()) {
    const groups=new Map(),rows=new Map(),songs=new Map()
    for (const entry of entries) {
      const {audio,chart}=entry
      if (!chart?.local || !local(chart.id)) throw Error('Saving needs a secure browser. Try localhost or HTTPS.')
      if (!groups.has(audio)) groups.set(audio,[])
      groups.get(audio).push(entry)
    }
    let decoder
    for (const [audio,group] of groups) {
      const checked=await restore(group)
      if (!globalThis.indexedDB || !globalThis.OfflineAudioContext) throw Error(blocked)
      // Decode each distinct recording once at a low sample rate, with no
      // speakers or playback, before committing anything from the batch.
      decoder??=new OfflineAudioContext(1,1,12000)
      let duration
      try {duration=(await decoder.decodeAudioData(audio.slice(0))).duration}
      catch {throw Error('This browser cannot decode one of the recordings. Choose a different file.')}
      if (checked.some(e=>duration*1000+250<e.chart.finalImpact)) throw Error('A recording ends before its last note.')
      const recording=await recordingId(audio)
      songs.set(recording,audio)
      for (const entry of checked) {
        const {chart,source,audioPath}=entry
        const row={...summary(entry,stars.has(chart.id)),recording}
        rows.set(row.id,{row,source,audioPath})
      }
    }
    return transact(all,'readwrite',({index,charts,audio})=>{
      for (const [key,bytes] of songs) audio.put(bytes,key)
      for (const {row,source,audioPath} of rows.values()) {
        const old=index.get(row.id)
        old.onsuccess=()=>{
          if (old.result?.favorite) row.favorite=true
          index.put(row)
          charts.put({source,audioPath},row.id)
        }
      }
    })
  }
  async function favorite(id,value) {
    if (!local(id)) throw Error(unreadable)
    const saved=await transact(['index'],'readwrite',({index},done)=>{
      const req=index.get(id)
      req.onsuccess=()=>{
        if (!metadata(req.result)) return
        index.put({...req.result,favorite:!!value})
        done(true)
      }
    })
    if (!saved) throw Error(missing)
  }
  async function forget(id) {
    if (!local(id)) throw Error(unreadable)
    return transact(all,'readwrite',({index,charts,audio})=>{
      const req=index.get(id)
      req.onsuccess=()=>{
        const key=req.result?.recording
        charts.delete(id)
        index.delete(id)
        if (typeof key!=='string') return
        const count=index.index('recording').count(key)
        count.onsuccess=()=>{if (!count.result) audio.delete(key)}
      }
    })
  }
  return {list,read,remember,favorite,forget}
}

const glyph=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.55" aria-hidden="true"><path d="${d}"/></svg>`
const star=glyph('M12 2l3.1 6.55L22 9.6l-5 5.08L18.18 22 12 18.53 5.82 22 7 14.68 2 9.6l6.9-1.05z')
const book=`<svg viewBox="0 0 60 54" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.45" aria-hidden="true">
  <path d="M30 47C21 41 14 40 3 42V12l4-.5m46 0 4 .5v30c-11-2-18-1-27 5ZM30 43C23 37 16 36 7 37V7c10-1 17 1 23 7 6-6 13-8 23-7v30c-9-1-16 0-23 6V14"/>
  <path d="M13 16q7 0 12 4m-12 2q7 0 12 4m-12 2q7 0 12 4m16-4V16l6 4-6 1"/>
  <ellipse cx="38" cy="29" rx="3" ry="2.4" fill="currentColor"/><path d="M30 1v6m-5-3 2 3m8-3-2 3M24 47l6 4 6-4"/>
</svg>`
const pageSize=40
export function createSetlist(ctx,root,session,actions) {
  const library=ctx.modules['haven/library.js'],storage=songStorage(library)
  const picks=ctx.modules['haven/songPicks.js']?.picks??[]
  const stars=session.songStars??=new Set()
  const style=document.createElement('style')
  style.textContent=ctx.sources['haven/setlist.css']
  const dlg=document.createElement('dialog')
  dlg.className='rh-setlist'
  dlg.setAttribute('aria-labelledby','rs-title')
  dlg.innerHTML=`
    <div class="rs-heading">
      ${book}<div><div class="rh-chapter">Private practice</div><h2 id="rs-title">Songbook</h2></div>
      <button class="rs-close" aria-label="Close songbook">${glyph('M5 5l14 14M19 5 5 19')}</button>
    </div>
    <div class="rs-tabs" role="group" aria-label="Song source">
      <button data-source="library">My songs</button>
      <button data-source="folder">Songs folder</button>
      <button data-source="picks" ${picks.length?'':'hidden'}>osu! picks</button>
    </div>
    <div class="rs-tools">
      <label class="rs-search">${glyph('M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0Zm-2.2 5.3L22 22')}
        <input type="search" aria-label="Search songbook" autocomplete="off" placeholder="Song, artist, mapper or difficulty" maxlength="160" autofocus>
      </label>
      <div class="rs-key" role="group" aria-label="Filter by key count">
        ${[0,4,5,6,7].map(n=>`<button data-keys="${n}">${n?n+'K':'All'}</button>`).join('')}
      </div>
      <button class="rs-starred">${star} Favorites</button>
    </div>
    <div class="rs-page">
      <div class="rs-caption"><span role="status"></span><button class="rs-save-all" hidden></button></div>
      <div class="rs-list" aria-label="Choose a song" role="list"></div>
      <div class="rs-pager" hidden><button>Previous</button><span></span><button>Next</button></div>
    </div>
    <div class="rs-message" role="status"></div>
    <div class="rs-bottom">
      <p></p>
      <button class="rs-scan">${glyph('M2 19V5h7l3 3h10v11H2Zm0-8h20')} Choose folder</button>
      <button class="rh-gold rs-import">${glyph('M12 4v16M4 12h16')} Import songs</button>
    </div>
    <input type="file" class="rs-directory" webkitdirectory multiple hidden>`
  root.append(style,dlg)
  const $=selector=>dlg.querySelector(selector)
  const list=$('.rs-list'),filter=$('input'),all=$('.rs-save-all'),notice=$('.rs-message')
  const keys=[...dlg.querySelectorAll('[data-keys]')],favorites=$('.rs-starred'),pager=$('.rs-pager')
  const tabs=[...dlg.querySelectorAll('[data-source]')],picker=$('.rs-directory'),scan=$('.rs-scan')
  let source='library',controller
  const folder=()=>session.folderSongs??[]
  scan.hidden= !('webkitdirectory' in picker)
  let saved=new Map(),busy=false,closed=false,page=0,lanes=0,starred=false,confirm=null,serial=0
  const imports=()=>session.tracks.filter(t=>t.chart.local)
  const incoming=()=>imports().filter(t=>!saved.has(t.chart.id))
  function reset() {
    page=lanes=0
    starred=false
    confirm=null
    filter.value=''
    list.scrollTop=0
  }
  function redraw(focus) {
    const entries=imports(),pending=incoming()
    const featured=source==='picks',disk=source==='folder'
    for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.source===source))
    favorites.hidden=source!=='library'
    $('.rs-bottom p').textContent=featured
      ? 'Open a listing on osu!, then import your .osz. For duets, both players need the same difficulty and recording.'
      : disk?'Choose osu!stable’s Songs folder or an exported collection. Audio opens only when you select or save a chart.'
      : pending.length?'Save imports to keep them in this browser after the next import. Your files stay on this device.'
      : 'Import a 4–7K osu!mania .osz or a .osu with its audio. Files stay on this device.'
    const local=new Map(saved)
    for (const entry of entries) {
      const id=entry.chart.id
      if (!saved.has(id)) local.set(id,summary(entry,stars.has(id)))
    }
    const rows=disk?folder():featured?matchPicks(picks,[...folder(),...local.values()]):[...local.values()]
    const filtered=filterSongs(rows,{query:filter.value,keys:lanes,stars:starred})
    if(featured)filtered.sort((a,b)=>a.stars-b.stars)
    const count=filtered.length,pages=Math.max(1,Math.ceil(count/pageSize))
    page=Math.min(page,pages-1)
    const shown=filtered.slice(page*pageSize,(page+1)*pageSize)
    for (const button of keys) button.setAttribute('aria-pressed',String(Number(button.dataset.keys)===lanes))
    favorites.setAttribute('aria-pressed',String(starred))
    const counter=count===rows.length ? String(count) : count+' of '+rows.length
    $('.rs-caption span').textContent=counter+(count===1?' chart':' charts')+'  ·  '+(featured?
      filtered.filter(r=>r.match).length+' on device':disk?'This session':saved.size+' saved')
    all.hidden=source!=='library'||pending.length<2
    if (!all.hidden) {
      const bytes=[...new Set(pending.flatMap(entry=>[entry.audio,entry.source]))].reduce((n,data)=>n+(data?.byteLength??0),0)
      all.textContent='Save '+pending.length+' imports · '+recordingSize(bytes)
    }
    pager.hidden=pages===1
    pager.firstElementChild.disabled=!page
    pager.lastElementChild.disabled=page===pages-1
    pager.querySelector('span').textContent=(page+1)+' / '+pages
    const at=list.scrollTop
    list.replaceChildren(...shown.map(row=>{
      if(featured||disk)return discoveryRow(row,featured)
      const line=document.createElement('div')
      const persistent=saved.has(row.id),isConfirm=confirm===row.id
      line.className='rs-row'
      line.setAttribute('role','listitem')
      line.dataset.id=row.id
      line.innerHTML=`
        <button class="rs-favorite" aria-pressed="${row.favorite}">${star}</button>
        <button class="rs-track">
          <span class="rs-lanes">${row.keys}K</span>
          <span class="rs-title"><b></b><small></small></span>
          <span class="rs-notes">${row.count} notes</span>
          <span class="rs-length">${time(row.finalImpact)}</span>
        </button>
        <button class="rs-save${persistent?' saved':''}${isConfirm?' confirm':''}">${isConfirm?'Forget?':persistent?'Forget':'Save'}</button>`
      const action=line.lastElementChild,song=line.querySelector('.rs-track'),mark=line.firstElementChild
      const subtitle=[row.artist,row.difficulty,row.creator?'by '+row.creator:''].filter(Boolean).join('  ·  ')
      song.querySelector('b').textContent=row.title
      song.querySelector('small').textContent=subtitle
      song.title=[row.title,subtitle].join('  ·  ')
      if (session.tracks[session.index]?.chart.id===row.id) song.setAttribute('aria-current','true')
      song.onclick=()=>choose(row.id)
      const label=row.title+' · '+row.difficulty
      mark.setAttribute('aria-label','Favorite '+label)
      mark.title=persistent?'Toggle favorite':'Toggle favorite for this session'
      mark.onclick=()=>favorite(row)
      action.setAttribute('aria-label',(isConfirm?'Confirm removal of ':persistent?'Forget ':'Save ')+label)
      action.title=persistent?'Forget this copy in your browser':'Remember this chart and recording on this device'
      action.onclick=()=>persistent?forget(row):remember([entries.find(t=>t.chart.id===row.id)])
      return line
    }))
    if (!shown.length) {
      const empty=document.createElement('div')
      empty.className='rs-empty'
      empty.innerHTML=rows.length ? '<strong>No matches</strong><button style="margin:auto">Clear filters</button>' :
        disk?'<strong>Browse your local collection</strong>Choose a folder containing mania charts and their audio.':
        '<strong>Bring your own score</strong>For a duet, both players choose the same chart and recording.'
      if (rows.length) empty.querySelector('button').onclick=()=>{reset();redraw();filter.focus()}
      else if(disk&&scan.hidden)empty.textContent='Folder selection is unavailable here. Use Import songs to choose your files.'
      else if(!disk&&picks.length) {
        const link=document.createElement('button')
        link.textContent='Explore osu! picks →'
        link.onclick=()=>switchSource('picks')
        empty.append(link)
      }
      list.append(empty)
    }
    list.scrollTop=at
    if (focus) {
      const row=[...list.children].find(el=>el.dataset.id===focus.id)
      const button=row?.querySelector(focus.selector)??list.querySelector('.rs-track')??filter
      button.focus({preventScroll:true})
      button.scrollIntoView({block:'nearest'})
    }
  }
  function discoveryRow(row,featured) {
    const line=document.createElement('div')
    const item=featured?row.match:row
    line.className='rs-row rs-discovery'
    line.setAttribute('role','listitem')
    line.dataset.id=row.id
    line.innerHTML=`<button class="rs-track">
      <span class="rs-lanes"></span><span class="rs-title"><b></b><small></small></span>
      <span class="rs-notes"></span><span class="rs-length"></span></button>`
    const track=line.firstElementChild
    const subtitle=[row.artist,row.difficulty,row.creator?'by '+row.creator:''].filter(Boolean).join('  ·  ')
    track.querySelector('.rs-lanes').textContent=row.keys+'K'
    track.querySelector('b').textContent=row.title
    track.querySelector('small').textContent=subtitle
    track.querySelector('.rs-notes').textContent=featured?row.stars.toFixed(2)+' ★':row.count+' notes'
    track.querySelector('.rs-length').textContent=featured?(item?'Play':'↗'):time(row.finalImpact)
    track.title=[row.title,subtitle].join('  ·  ')
    if(featured){
      const link=document.createElement('a')
      link.href=row.url
      link.target='_blank'
      link.rel='noopener noreferrer'
      link.textContent='osu! ↗'
      link.setAttribute('aria-label','Open '+row.title+' on osu! in a new tab')
      line.append(link)
      track.classList.toggle('rs-found',!!item)
      if(!item){
        track.setAttribute('aria-label',link.getAttribute('aria-label'))
        track.onclick=()=>link.click()
        return line
      }
    }else{
      const save=document.createElement('button')
      save.className='rs-save'
      save.textContent=saved.has(row.localId)?'Saved':'Save'
      save.disabled=saved.has(row.localId)
      save.onclick=()=>remember([],row)
      line.append(save)
    }
    track.onclick=()=>choose(item.id,item)
    if(session.tracks[session.index]?.chart.id===(item.localId??item.id))track.setAttribute('aria-current','true')
    return line
  }
  // Dismissal cancels late UI work, never an already requested storage write.
  async function run(task,message='') {
    if (closed || !dlg.open || busy || session.selecting) return
    const token=++serial
    const current=()=>!closed && dlg.open && token===serial
    busy=true
    dlg.setAttribute('aria-busy','true')
    notice.textContent=message
    try {await task(current)}
    catch (error) {if (current()) notice.textContent=error.message||blocked}
    finally {
      if (current()) {
        busy=false
        dlg.removeAttribute('aria-busy')
      }
    }
  }
  async function reload(current) {
    const data=await storage.list()
    if (current()) saved=new Map(data.map(row=>[row.id,row]))
    return current()
  }
  function choose(id,row) {
    run(async current=>{
      const folderEntry=row?.load?await row.load():null
      if(!current())return
      if(folderEntry)row.localId=id=folderEntry.chart.id
      let index=session.tracks.findIndex(t=>t.chart.id===id)
      if (index<0) {
        const entry=folderEntry??await storage.read(id)
        if (!current()) return
        // Keep the current import batch and just one additional disk song.
        session.tracks=session.tracks.filter(track=>track!==session.fromSongbook)
        session.fromSongbook=entry
        index=session.tracks.push(entry)-1
      }
      actions.select(index)
      dlg.close()
    },'Opening score…')
  }
  function remember(entries,row) {
    run(async current=>{
      if(row){
        const entry=await row.load()
        if(!current())return
        row.localId=entry.chart.id
        entries=[entry]
      }
      await storage.remember(entries,stars)
      if (!await reload(current)) return
      for (const entry of entries) stars.delete(entry.chart.id)
      confirm=null
      notice.textContent='Saved in this browser.'
      redraw({id:row?.id??entries[0].chart.id,selector:'.rs-track'})
    },'Saving a copy in this browser…')
  }
  function favorite(row) {
    run(async current=>{
      confirm=null
      if (saved.has(row.id)) {
        await storage.favorite(row.id,!row.favorite)
        if (!await reload(current)) return
      } else {
        if (row.favorite) stars.delete(row.id)
        else stars.add(row.id)
        notice.textContent='Save this arrangement to keep its favorite status between sessions.'
      }
      redraw({id:row.id,selector:'.rs-favorite'})
    })
  }
  function forget(row) {
    if (busy || session.selecting) return
    if (confirm!==row.id) {
      confirm=row.id
      notice.textContent='Choose Forget again to remove this chart from this browser. Your original files stay intact.'
      redraw({id:row.id,selector:'.rs-save'})
      return
    }
    run(async current=>{
      await storage.forget(row.id)
      if (!await reload(current)) return
      stars.delete(row.id)
      const index=session.tracks.findIndex(t=>t.chart.id===row.id)
      if (index>=0) {
        if (session.tracks[index]===session.fromSongbook) session.fromSongbook=null
        session.tracks.splice(index,1)
        actions.select(index===session.index?0:session.index-Number(index<session.index))
      }
      confirm=null
      notice.textContent='Removed this browser’s copy.'
      redraw({id:row.id,selector:'.rs-track'})
    })
  }
  function change() {
    confirm=null
    page=0
    list.scrollTop=0
    if (!busy) notice.textContent=''
    redraw()
  }
  function switchSource(next){
    source=next
    reset()
    change()
  }
  for(const tab of tabs)tab.onclick=()=>switchSource(tab.dataset.source)
  scan.onclick=()=>{if(!busy&&!session.selecting)picker.click()}
  picker.onchange=()=>{
    const files=Array.from(picker.files)
    picker.value=''
    if(!files.length)return
    run(async current=>{
      controller=new AbortController()
      const result=await library.indexFolder(files,{signal:controller.signal,onProgress:(done,total,found)=>{
        if(current())notice.textContent='Checked '+done+' / '+total+' files · '+found+' playable'
      }})
      if(!current())return
      if(!result.rows.length){
        notice.textContent='No playable 4–7K osu!mania charts found. Choose a Songs folder or import an exported .osz.'
        return
      }
      session.folderSongs=result.rows
      switchSource('folder')
      notice.textContent=result.skipped?result.skipped+' unsupported or incomplete files skipped.':''
    },'Reading chart details…')
  }
  dlg.onclose=()=>{controller?.abort();controller=null}
  function open() {
    if (closed || dlg.open || session.selecting) return
    busy=false
    reset()
    saved=new Map()
    dlg.showModal()
    redraw()
    run(async current=>{
      if (!await reload(current)) return
      notice.textContent=''
      redraw()
    },'Checking saved songs…')
  }
  function refresh(notices=[]) {
    if (closed) return
    const live=new Set(imports().map(t=>t.chart.id))
    for (const id of stars) if (!live.has(id)) stars.delete(id)
    if (!session.tracks.includes(session.fromSongbook)) session.fromSongbook=null
    if (dlg.open) {
      source='library'
      reset()
      notice.textContent=notices[0]??''
      redraw()
    }
  }
  function pad(buttons,prev,dir) {
    const pressed=i=>buttons[i]&&!prev[i]
    if (pressed(1)) return dlg.close()
    if (pressed(3)&&!favorites.hidden) return favorites.click()
    const choices=[...dlg.querySelectorAll('button,a')].filter(button=>!button.disabled&&!button.closest('[hidden]'))
    const active=document.activeElement
    const pos=choices.indexOf(active)
    if (dir) choices[(Math.max(0,pos)+dir+choices.length)%choices.length]?.focus()
    if (pressed(0)) (pos>=0?active:list.querySelector('.rs-track')??$('.rs-import')).click()
  }
  filter.oninput=change
  filter.onkeydown=e=>{
    if (e.isComposing) return
    if (e.key==='Enter'||e.key==='ArrowDown') {
      e.preventDefault()
      const first=list.querySelector('.rs-track')
      if (e.key==='Enter') first?.click()
      else first?.focus()
    }
  }
  list.onkeydown=e=>{
    if (e.key!=='ArrowDown' && e.key!=='ArrowUp') return
    e.preventDefault()
    const line=e.target.closest('.rs-row')
    const target=e.key==='ArrowDown'?line?.nextElementSibling:line?.previousElementSibling
    if (target) target.querySelector('.rs-track').focus()
    else if (e.key==='ArrowUp') filter.focus()
  }
  keys.forEach(button=>button.onclick=()=>{lanes=Number(button.dataset.keys);change()})
  favorites.onclick=()=>{starred=!starred;change()}
  pager.firstElementChild.onclick=()=>{page--;list.scrollTop=0;redraw()}
  pager.lastElementChild.onclick=()=>{page++;list.scrollTop=0;redraw()}
  $('.rs-close').onclick=()=>dlg.close()
  $('.rs-import').onclick=()=>{if (!busy && !session.selecting) actions.import()}
  all.onclick=()=>remember(incoming())
  return {open,refresh,pad,get isOpen(){return dlg.open},dispose(){
    closed=true
    controller?.abort()
    dlg.remove()
    style.remove()
  }}
}
