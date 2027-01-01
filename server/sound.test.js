import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createNightAudio } from '../game/nightAudio.js'
import { createSound } from '../game/sound.js'
import { createKartAudio } from '../game/kartAudio.js'

function samples(world) {
  return JSON.parse(readFileSync(new URL('../game/audio/'+world+'.json',import.meta.url),'utf8'))
}
function recorder() {
  const events=[]
  const bank=world=>{
    const clips=samples(world)
    function play(name,options) {
      assert.ok(clips[name],world+'/'+name)
      for(const value of Object.values(options))assert.ok(Number.isFinite(value),world+'/'+name)
      events.push({name,...options})
    }
    return {play,loop:(key,name,options)=>play(name,options),stop(){},dispose(){},enable(){}}
  }
  return {bank,events}
}

test('every sound in the portable game has source credit and a Vorbis stream',()=>{
  for(const world of ['night','kart','arena','ui']) {
    const clips=Object.values(samples(world))
    assert.ok(clips.length)
    for(const {credit,ogg} of clips) {
      assert.match(credit,/CC0 · https:\/\//)
      const file=Buffer.from(ogg,'base64')
      assert.equal(file.toString('ascii',0,4),'OggS')
      assert.ok(file.includes('vorbis'))
    }
  }
})

test('arena plays separate charge, launch and sustained effects for all three weapons',t=>{
  globalThis.document={hidden:false}
  t.after(()=>{delete globalThis.document})
  const rec=recorder(),self={x:0,y:0,z:0,yaw:0,grounded:true}
  const audio=createSound({self,inRoom:true,world:'arena'},rec)
  for(const kind of ['kame','galick','masenko']) {
    const local={kind,charge:.25,level:3}
    audio.play('charge',false,kind)
    audio.update({local},.02)
    local.firing=true
    audio.play('fire',false,kind,3)
    audio.update({local},.02)
    for(const section of ['Rise','Fire','Loop'])assert.ok(rec.events.some(e=>e.name===kind+section))
  }
})

test('20 Hz partner poses produce directional footsteps at 120 fps and quiet down when crouching',t=>{
  globalThis.document=new EventTarget()
  t.after(()=>{delete globalThis.document})
  const rec=recorder(),audio=createNightAudio({settings:{}},rec)
  const self={x:0,y:0,z:0,yaw:0,grounded:true}
  const peer={...self,x:2,speed:3,light:true,crouch:false}
  function walk() {
    rec.events.length=0
    for(let i=0;i<120;i++) {
      if(i%6===0)peer.z-=peer.speed/20
      audio.update(1/120,i/120,1,self,null,0,0,peer)
    }
    return rec.events.filter(e=>e.name.startsWith('step'))
  }
  const steps=walk()
  assert.ok(steps.length>=2 && steps.every(e=>e.pan>0))
  peer.crouch=true
  peer.speed=1.1
  const quiet=walk()
  assert.ok(quiet.length && quiet[0].gain<steps[0].gain*.5)
  audio.dispose()
})

test('race audio announces countdown once and plays an acknowledged shell only once',t=>{
  globalThis.document={hidden:false}
  t.after(()=>{delete globalThis.document})
  const rec=recorder(),audio=createKartAudio({},rec)
  const me={slot:0,dist:0,side:0,speed:10,air:0,steer:0,item:null}
  const race={start:1,me,length:100,pack:{shells:[]}}
  const frame=sec=>audio.update(.016,race,{throttle:1,brake:0},sec,[me])
  for(const time of [2.95,2.8,1.9,.8,-.01,-.02])frame(time)
  me.item='shell'
  frame(-.3)
  me.item=null
  frame(-.4)
  frame(-.45)
  for(const cue of ['count3','count2','count1','go','pickup','shell'])
    assert.equal(rec.events.filter(e=>e.name===cue).length,1,cue)
})
