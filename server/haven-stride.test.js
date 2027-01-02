import test from 'node:test'
import assert from 'node:assert/strict'
import { stepAt } from '../game/haven/citizenFigure.js'

test('A supporting boot stays fixed to the street at each keeper speed',()=>{
  for(const speed of [.45,1.2,2.45,3.2,4,5.6]){
    const run=Math.max(0,Math.min(1,(speed-3)/2.4))
    const effort=Math.min(1,Math.sqrt(speed/2.45))
    const period=(1.66+.69*run)*Math.max(.42,effort)/speed
    const contact=stepAt(0,run).travel*effort
    for(let i=0;i<=120;i++){
      const t=i/120*period
      const foot=stepAt(t/period,run)
      if(foot.lift>0)break
      // The sprite is 69 pixels tall for a keeper occupying 1.72 metres.
      const worldX=foot.travel*effort*1.72/69+t*speed
      assert.ok(Math.abs(worldX-contact*1.72/69)<.01,'support drifts at '+speed)
    }
  }
})

test('Boot lifts, rolls from its toe and levels out before the next planting',()=>{
  for(const run of [0,.25,.5,.75,1]){
    const steps=Array.from({length:401},(_,i)=>stepAt(i/400,run))
    assert.ok(Math.abs(steps.at(-1).travel-steps[0].travel)<1e-8)
    assert.ok(Math.abs(steps.at(-1).toe)<1e-8)
    assert.ok(Math.abs(steps.at(-1).lift)<1e-8)
    const peak=steps.reduce((a,b)=>a.lift>b.lift?a:b)
    assert.ok(peak.lift>=7+7*run)
    assert.ok(peak.travel<0,'heel rises behind the knee')
    assert.ok(steps.some(p=>p.toe>.5))
    assert.ok(steps.some(p=>p.toe<-.15))
    assert.ok(steps.slice(1).every((p,i)=>Math.abs(p.travel-steps[i].travel)<.5))
  }
})
