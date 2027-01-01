import {format,grid,atTime} from './model.js'

const cyan='#79d9fb', gold='#f4cd84', salmon='#ff9082', dim='#9cb2c0'
const mono='13px Consolas, monospace', sans='600 14px Barlow, sans-serif'
function surface(canvas,w=canvas.clientWidth,h=canvas.clientHeight) {
  const dpr=Math.min(devicePixelRatio||1,2)
  canvas.width=Math.round(w*dpr)
  canvas.height=Math.round(h*dpr)
  const g=canvas.getContext('2d')
  g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
  return g
}
function label(g,text,x,y,color=dim,font=mono,align='left') {
  g.fillStyle=color
  g.font=font
  g.textAlign=align
  g.textBaseline='middle'
  g.fillText(text,x,y)
}
function rect(g,color,x,y,w,h) {
  g.fillStyle=color
  g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
}
function diamond(g,color,x,y,r) {
  g.fillStyle=color
  g.beginPath()
  g.moveTo(x-r,y)
  g.lineTo(x,y-r)
  g.lineTo(x+r,y)
  g.lineTo(x,y+r)
  g.fill()
}
function clip(g,x,y,w,h) {
  g.beginPath()
  g.rect(x,y,w,h)
  g.clip()
}
function note(g,n,x,y,size,selected) {
  const c=n.defense?salmon:cyan, head=x(n.time), mid=y(n.lane)
  if (n.end) {
    const end=x(n.end)
    rect(g,c+'55',head,mid-size*.65,end-head,size*1.3)
    rect(g,c,head,mid-1,end-head,2)
    diamond(g,c,end,mid,size*.56)
  }
  if (selected) {
    diamond(g,'#ffdf9f',head,mid,size+5)
    diamond(g,'#193049',head,mid,size+3)
  }
  diamond(g,'#0c1521',head,mid,size+1)
  diamond(g,c,head,mid,size)
  diamond(g,n.defense?'#792e34':'#135678',head,mid,size*.55)
  if (!n.defense) diamond(g,'#e8fcff',head,mid,size*.26)
  else rect(g,'#ffddc3',head-size*.27,mid-1,size*.54,2)
}

export function peaks(buffer) {
  const step=Math.max(1,Math.round(buffer.sampleRate/500))
  const out=new Float32Array(Math.ceil(buffer.length/step))
  for (let ch=0;ch<buffer.numberOfChannels;ch++) {
    const samples=buffer.getChannelData(ch)
    for (let s=0,k=0;s<samples.length;s+=step,k++) {
      let p=out[k]
      for (let j=s;j<s+step && j<samples.length;j++) p=Math.max(p,Math.abs(samples[j]))
      out[k]=p
    }
  }
  return {data:out,hz:buffer.sampleRate/step/1000}
}

function wave(g,pcm,left,top,w,h,start,end,style) {
  if (!pcm) return
  const {data,hz}=pcm
  const stride=(end-start)*hz/w
  for (let i=0;i<w;i++) {
    const a=Math.floor(start*hz+stride*i), b=Math.ceil(start*hz+stride*(i+1))
    let p=0
    for (let j=a;j<b && j<data.length;j++) p=Math.max(p,data[j])
    const height=Math.max(1,h*p**.72)
    rect(g,style,left+i,top+(h-height)*.5,1,height)
  }
}

export function createRoll(lanes,overview) {
  let main,mini,base,summary,w,h,oh,pcm,layout
  let targets=[]
  function resize() {
    w=lanes.clientWidth
    h=lanes.clientHeight
    oh=overview.clientHeight
    main=surface(lanes)
    mini=surface(overview)
    base=surface(document.createElement('canvas'),w,h)
    summary=surface(document.createElement('canvas'),w,oh)
  }
  function redraw({chart,division,keys,start,length,layer,selected,strain}) {
    const g=base
    const left=w>640?68:48, width=w-left-18
    const top=Math.max(87,Math.min(170,h*.32)), waveY=45, waveH=top-waveY-6
    const laneH=(h-top-4)/chart.keys, end=start+length
    const size=Math.max(4,Math.min(13,laneH*.26,width/length*165))
    const x=t=>left+(t-start)*width/length, y=l=>top+(l+.5)*laneH
    layout={x,y,top,left,laneH,size,time:px=>start+(px-left)*length/width,start,end}
    rect(g,'#0d1721',0,0,w,h)
    rect(g,'#101c26',0,0,w,top)
    rect(g,'#203543',0,top-1,w,1)
    g.save()
    clip(g,left-1,0,width+2,h)
    wave(g,pcm,left,waveY,width,waveH,start,end,'#8ea5b7')
    for (let lane=0;lane<chart.keys;lane++) {
      const yy=top+lane*laneH
      if (!(lane%2)) rect(g,'#101d29',left,yy,width,laneH)
      rect(g,'#20313d',left,yy,width,1)
      if (strain?.length) {
        const cap=Math.max(1,...strain.map(s=>s.lanes[lane]))
        for (const p of strain) if(p.time+1000>start && p.time<end) {
          const amount=p.lanes[lane]/cap
          if (amount>0) rect(g,'rgba(95,194,234,'+(.1+.42*amount)+')',x(p.time),yy+laneH-5,x(1000)-x(0),3)
        }
      }
    }
    let freeX=left
    for (const mark of grid(chart,start,end,division)) {
      const px=x(mark.t)
      if (mark.beat || width/length>0.06) rect(g,mark.bar?'#3e5360':mark.beat?'#283b4a':'#1c2b38',px,top,1,h-top)
      if (mark.beat) rect(g,mark.bar?'#a28f70':'#70818a',px,waveY,1,mark.bar?9:5)
      if (mark.bar && px>=freeX) {
        // Mark fractional bar lines exactly, including the small pickup
        // on Bellhart and the Windray's alternating half-second markers.
        const stamp=format(mark.t).replace(/\.?0{1,3}$/,'')
        const right=px+3+stamp.length*7.25
        if (right<=left+width) label(g,stamp,px+3,34,mark.change?gold:dim)
        freeX=right+12
      }
    }
    for (const [i,p] of chart.phrases.entries()) {
      const x0=x(p.start), x1=x(chart.phrases[i+1]?.start??chart.duration)
      if (x1<left || x0>left+width) continue
      const c=p.defense?salmon:cyan
      rect(g,c+'16',x0,0,x1-x0,23)
      rect(g,c+'a5',x0,0,2,23)
      g.save()
      clip(g,x0,0,Math.max(0,x1-x0-4),23)
      // Suppress partial words at either edge of the visible interval.
      g.font=sans
      if (g.measureText(p.name).width+12<=Math.min(x1,w-18)-Math.max(left,x0))
        label(g,p.name,Math.max(left,x0)+8,11,c,sans)
      g.restore()
    }
    targets=[]
    for (const [i,n] of chart.notes.entries()) {
      if (n.time>end+size*length/width) break
      if ((n.end??n.time)<start-size*length/width) continue
      const voice=n.layer || chart.phrases[atTime(chart.phrases,n.time,'start')].voice
      g.globalAlpha=!layer || voice===layer || selected===i ? 1 : .2
      note(g,n,x,y,size,selected===i)
      targets.push({index:i,left:x(n.time),right:x(n.end??n.time),mid:y(n.lane)})
    }
    g.globalAlpha=1
    g.restore()
    for (let lane=0;lane<chart.keys;lane++) {
      const key=keys[lane].replace('Key','').replace('Space','SP')
      const mid=y(lane), cw=Math.min(30,laneH*.75)
      rect(g,'#314754',left/2-cw/2,mid-cw/2,cw,cw)
      rect(g,'#162531',left/2-cw/2+1,mid-cw/2+1,cw-2,cw-2)
      label(g,key,left/2,mid,'#dfe7ee',sans,'center')
    }
    const s=summary,xs=t=>t*w/chart.duration
    rect(s,'#0a121a',0,0,w,oh)
    wave(s,pcm,0,4,w,oh-8,0,chart.duration,'#577a8c')
    for (const p of chart.phrases) rect(s,p.defense?salmon:cyan,xs(p.start),oh-6,1.5,6)
    rect(s,'#6999b620',xs(start),0,xs(length),oh)
    rect(s,'#92bbce',xs(start),0,1,oh)
    rect(s,'#92bbce',xs(end)-1,0,1,oh)
    rect(s,'#324859',0,oh-1,w,1)
  }
  function draw({chart,time,range,loop,draft}) {
    if (!layout) return
    const {x,y,top,left,size}=layout
    main.drawImage(base.canvas,0,0,w,h)
    mini.drawImage(summary.canvas,0,0,w,oh)
    main.save()
    clip(main,left-1,0,w-left-16,h)
    if (draft?.length) {
      main.globalAlpha=.75
      for (const n of draft) note(main,n,x,y,size,true)
      main.globalAlpha=1
    }
    for (const [g,project,height] of [[mini,t=>t*w/chart.duration,oh],[main,x,h]]) {
      const a=project(range[0]), b=project(range[1])
      if (loop) {
        rect(g,'#ffda8613',a,0,b-a,height)
        rect(g,gold,a,0,b-a,2)
        for (const px of [a,b]) rect(g,gold+'ad',px,0,1,height)
      }
      const px=project(time)
      rect(g,gold,px,0,1,height)
      if (g===main) {
        diamond(g,gold,px,top,5)
        diamond(g,gold,px,2,6)
      }
    }
    main.restore()
  }
  function hit(px,py) {
    const {size}=layout
    let winner=-1,worst=size+5
    for (const t of targets) {
      const distance=Math.hypot(Math.max(t.left-px,0,px-t.right),Math.abs(t.mid-py))
      if (distance<worst) { worst=distance; winner=t.index }
    }
    return winner
  }
  return {resize,redraw,draw,hit,setAudio(buffer){pcm=peaks(buffer)},get layout(){return layout}}
}
