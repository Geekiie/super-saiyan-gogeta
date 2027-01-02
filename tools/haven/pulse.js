// node tools/haven/pulse.js [--preview]
// Check the actual buffers submitted to Web Audio in a fresh Chrome session.
// This measures scheduling and decoded samples, not speaker or display latency.
import {chromium} from 'playwright'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {arrange} from '../../game/haven/quantum.js'
import {arrangeFive} from '../../game/haven/bellhartFive.js'
import {chart as bellhart} from '../../game/haven/bellhart.js'
import {chart as windray} from '../../game/haven/windray.js'
import {chart as dredger} from '../../game/haven/dredger.js'
import {chart as oar,rehearsal} from '../../game/haven/oar.js'

const read=name=>readFile(new URL('../../game/'+name,import.meta.url),'utf8')
const source=await read('haven/transport.js')
const preview=process.argv.includes('--preview')
const files={}
for(const bank of ['arena','haven','ui']) {
  const path='audio/'+bank+'.json'
  files[path]=await read(path)
}
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',
  args:['--autoplay-policy=no-user-gesture-required']})
try {
  const page=await browser.newPage()
  let count=0
  for(const chart of [bellhart,windray,dredger,oar]) {
    const path='haven/music/'+chart.id+'.json'
    const parts=chart===oar?[oar,rehearsal]:[chart,...['daggers','hammer'].map(weapon=>arrange(chart,{weapon}))]
    if(chart===bellhart)parts.push(...parts.map(arrangeFive))
    const result=await page.evaluate(async({source,sources,parts,preview})=>{
      const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
      const {createTransport}=await import(url)
      URL.revokeObjectURL(url)
      const proto=AudioBufferSourceNode.prototype,start=proto.start,starts=[]
      proto.start=function(when,seek){
        starts.push({when,seek,buffer:this.buffer,ctx:this.context})
        return start.apply(this,arguments)
      }
      const track=createTransport()
      const entry={chart:parts[0]}
      const rows=[]
      let pcm,rate
      function pair(){
        const [song,guide]=starts.splice(0)
        if(!guide||song.ctx!==guide.ctx||song.when!==guide.when||song.seek!==guide.seek)
          throw Error('Song and percussion diverged')
        return guide.buffer
      }
      try {
        for(const chart of parts) {
          await track.prepare(entry,sources,null,chart)
          track.setVolume(.8,.5)
          const now=performance.now()
          track.play(now+250)
          const buf=pair(),data=buf.getChannelData(0)
          rate=buf.sampleRate
          if(Math.abs(track.position(now)-track.position(now+performance.timeOrigin))>1)
            throw Error('Timestamp mismatch')
          const times=new Set(chart.notes.flatMap(n=>n.end==null?[n.time]:[n.time,n.end]))
          let worst=0
          for(const ms of times) {
            const from=Math.round(ms*rate/1000)
            const first=data.subarray(from,from+Math.ceil(rate*.008)).findIndex(x=>Math.abs(x)>.05)
            if(first<0)throw Error(chart.id+' missing accent at '+ms+' ms')
            worst=Math.max(worst,1000*first/rate)
          }
          rows.push({song:chart.id,weapon:chart.weapon,keys:chart.keys,targets:times.size,latestMs:+worst.toFixed(3)})
          track.pause()
          track.resume()
          pair()
          track.play(performance.now(),chart.notes[5].time)
          if(pair()!==buf)throw Error('Practice seek lost the selected part')
          track.stop()
          if(preview&&!pcm){
            const bytes=new Uint8Array(Int16Array.from(data,v=>Math.round(v*32767)).buffer)
            let binary=''
            for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384))
            pcm=btoa(binary)
          }
        }
        await track.prepare(entry,sources,null,{...entry.chart,local:true})
        track.play(performance.now())
        if(starts.length!==1)throw Error('Private performance inherited an accent track')
        return {rows,pcm,rate}
      } finally {
        proto.start=start
        track.dispose()
      }
    },{source,sources:{...files,[path]:await read(path)},parts,preview:preview&&chart===bellhart})
    assert.equal(result.rows.length,parts.length)
    console.table(result.rows)
    count+=result.rows.reduce((n,row)=>n+row.targets,0)
    if(result.pcm){
      await mkdir('output/sync',{recursive:true})
      await writeFile('output/sync/guide.pcm',Buffer.from(result.pcm,'base64'))
      execFileSync('ffmpeg',['-v','error','-y','-i','pipe:0','-f','s16le','-ar',String(result.rate),
        '-ac','1','-i','output/sync/guide.pcm','-filter_complex',
        '[1:a]volume=0.5,pan=stereo|c0=c0|c1=c0[c];[0:a][c]amix=inputs=2:duration=first:normalize=0,volume=0.85[a]',
        '-map','[a]','-q:a','1','output/Bellhart-timing.mp3'],{input:Buffer.from(JSON.parse(await read(path)).ogg,'base64')})
    }
  }
  console.log(count,'accent times verified')
} finally {await browser.close()}
