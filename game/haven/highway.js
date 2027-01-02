// Time always comes from the encounter clock. No timer, animation loop or
// hit testing lives here. Both replays and previews use this same renderer.
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))
const defaultApproach = 1160
const sans = 'Barlow, Arial, sans-serif'
const labels = {
  Space:'Spc', Semicolon:';', Quote:"'", Comma:',', Period:'.', Slash:'/',
  Backslash:'\\', Backquote:String.fromCharCode(96), Minus:'−', Equal:'=',
  BracketLeft:'[', BracketRight:']', ArrowLeft:'←', ArrowRight:'→',
  ArrowUp:'↑', ArrowDown:'↓', IntlBackslash:'<>', IntlRo:'Ro', IntlYen:'¥',
  NumpadAdd:'N+', NumpadSubtract:'N−', NumpadMultiply:'N×', NumpadDivide:'N÷', NumpadDecimal:'N.'
}
const grades = {
  perfect:['PERFECT','#ffe5a3'], great:['GREAT','#92efff'],
  good:['GOOD','#d8d2ff'], miss:['MISS','#ff9483']
}
const severity = {perfect:0,great:1,good:2,miss:3}
const color = (hex, fallback) => /^#[0-9a-f]{6}$/i.test(hex) ? hex : fallback
function swatch(hex, fallback) {
  const result = color(hex,fallback)
  const [r,g,b] = result.slice(1).match(/../g).map(value => parseInt(value,16))
  // Preserve the selected hue, lifting its floor to keep it legible on ink.
  const brightness = .213*r+.715*g+.072*b
  if (brightness>=125) return result
  const lift = (125-brightness)/(255-brightness)
  return '#' + [r,g,b].map(channel =>
    Math.round(channel+(255-channel)*lift).toString(16).padStart(2,'0')).join('')
}

function path(g, points) {
  g.beginPath()
  g.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1])
}
function fill(g, style, points) {
  path(g, points)
  g.closePath()
  g.fillStyle = style
  g.fill()
}
function line(g, style, points, width = 1) {
  path(g, points)
  g.strokeStyle = style
  g.lineWidth = width
  g.stroke()
}
function rect(g, style, x, y, w, h) {
  g.fillStyle = style
  g.fillRect(x, y, w, h)
}
function diamond(g, style, x, y, w, h = w) {
  fill(g, style,[x-w,y, x,y-h, x+w,y, x,y+h])
}
function wash(g, x1, y1, x2, y2, ...colors) {
  const gradient = g.createLinearGradient(x1,y1,x2,y2)
  colors.forEach((stop,i) => gradient.addColorStop(i/(colors.length-1), stop))
  return gradient
}
function text(g, value, x, y, size, style, font, maxWidth, align = 'center') {
  g.fillStyle = style
  g.font = 'bold ' + size + 'px ' + font
  g.textAlign = align
  g.textBaseline = 'middle'
  g.fillText(value, x, y, maxWidth)
}
function layer(w, h, scale, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(w * scale)
  canvas.height = Math.ceil(h * scale)
  const g = canvas.getContext('2d')
  g.scale(canvas.width / w, canvas.height / h)
  paint(g)
  return canvas
}

// A miniature of the causeway on the back of the glass. Draw the ink once,
// in whole texels. Keep its value range well below even a dim custom note.
function crossing(g,box) {
  const {w,edge,hit,top}=box
  const width=w-edge*2,height=hit-top
  const W=192,H=Math.max(72,Math.round(height*W/width))
  const paper=document.createElement('canvas')
  paper.width=W
  paper.height=H
  const p=paper.getContext('2d')
  const tide=Math.floor(H*.68),moonX=127,moonY=Math.round(tide*.44)
  let seed=1469
  const roll=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n)
  rect(p,wash(p,0,0,0,tide,'#080f20','#12233c','#253856','#51455b'),0,0,W,tide)
  const aura=p.createRadialGradient(moonX,moonY,0,moonX,moonY,62)
  aura.addColorStop(0,'#82e1ff30')
  aura.addColorStop(1,'#82e1ff00')
  rect(p,aura,0,0,W,tide)
  for(let i=0;i<76;i++)rect(p,'#9bc6df48',roll(W),roll(tide),1,1)
  const r=Math.min(Math.floor(tide*.19),17)
  for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){
    if(x*x+y*y>r*r || (x-.39*r)**2+(y+.26*r)**2<=r*r)continue
    rect(p,'#98c9dc66',moonX+x,moonY+y,1,1)
  }
  for(let i=0;i<36;i++){
    const x=roll(W),y=moonY+roll(34)-6
    rect(p,'#bcb2db13',x,y,roll(28)+3,1)
    rect(p,'#cedbea0c',x-5,y+1,roll(40)+3,1)
  }
  // Distant hills, terraced roofs and bell towers. Hand-shaped silhouettes
  // keep the highest spires at the margins, clear of the central columns.
  for(let x=0;x<W;x++){
    const crest=Math.round((21+8*Math.sin(x*.07)+5*Math.cos(x*.19)+roll(4))*Math.min(1,H/180))
    rect(p,'#212d46',x,tide-crest,1,crest)
  }
  for(const side of [0,1]){
    p.save()
    if(side){p.translate(W,0);p.scale(-1,1)}
    for(let x=-6;x<(side?46:63);x+=9){
      const roof=tide-14-Math.round((60-x)*.26)-roll(21)
      rect(p,'#122239',x,roof,11,tide-roof)
      for(let i=0;i<6;i++)rect(p,'#122239',x+i,roof-1-i,11-i*2,1)
      if(roll(2))rect(p,'#bd94698c',x+4,roof+4,1,2)
    }
    const x=side?17:22,roof=tide-(side?55:74)
    rect(p,'#0b182e',x,roof,12,tide-roof)
    rect(p,'#0b182e',x-2,roof,16,2)
    rect(p,'#0b182e',x-1,roof+10,14,2)
    for(let i=0;i<8;i++)rect(p,'#0b182e',x-2+i,roof-2*i,16-2*i,2)
    rect(p,'#0b182e',x+5,roof-21,1,8)
    for(let i=0;i<3;i++)rect(p,'#8b796c',x+1+4*i,roof+4,2,5)
    p.restore()
  }
  for(let x=0;x<W;x++){
    const d=x%38-19
    const arch=Math.round(Math.sqrt(Math.max(0,17*17-d*d)))
    rect(p,'#0b1528',x,tide-23,1,23-arch)
    if(x%5===0)rect(p,'#0b1528',x,tide-25,1,2)
  }
  rect(p,'#101931',0,tide-26,W,1)
  rect(p,wash(p,0,tide,0,H,'#30425c','#172a43','#0b1426'),0,tide,W,H-tide)
  for(let i=0;i<380;i++){
    const x=roll(W),y=tide+roll(H-tide)
    rect(p,Math.abs(x-moonX)<13?'#7cb8ca38':'#050f234f',x,y,roll(9)+1,1)
  }
  g.save()
  g.globalAlpha=.48
  g.imageSmoothingEnabled=false
  g.drawImage(paper,edge,top,width,height)
  g.restore()
}

function backdrop(g, box) {
  const {w,h,u,edge,lanes,lane,top,hit,keyH,footer} = box
  const mid = w / 2
  rect(g, wash(g,0,0,0,h,'#101e30fe','#040b19f8','#071324fa','#091324fd'), 0,0,w,h)
  crossing(g,box)
  for (let i=0; i<lanes; i++) {
    const x = edge + i * lane
    if (Math.min(i,lanes-1-i)%2) rect(g,'#749ec611',x,top,lane,hit-top)
    rect(g,wash(g,x,0,x+lane,0,'#03081954','#03081900','#03081900','#03081954'),x,top,lane,hit-top)
    if (i) {
      const center = 2*i === lanes
      line(g,center?'#c0e1fe59':'#acc7e13f',[x,top,x,hit+keyH],center?1.25:1)
    }
  }
  rect(g,wash(g,0,top,0,top+40*u,'#070c19cf','#070c1900'),edge,top,w-2*edge,40*u)
  rect(g,wash(g,0,hit-100*u,0,hit,'#2c639100','#29689631'),edge,hit-100*u,w-2*edge,100*u)
  rect(g,wash(g,0,hit,0,h,'#15273c','#0c1523','#070d1b'),edge,hit,w-edge*2,h-hit)
  const rail = wash(g,0,0,0,h,'#f6d795','#785939','#c89959','#7f684a','#efc482')
  line(g,'#97774e',[0,.5,w,.5])
  line(g,'#c9904759',[edge,top-.5,w-edge,top-.5])
  line(g,'#bea26b63',[edge,hit+keyH,w-edge,hit+keyH])
  const base = hit+keyH+footer
  if (h-base>35*u) {
    // Keep the timing meter close to a raised receptor. Continue the rails
    // to the bottom of the viewport, leaving the extra glass quiet.
    const rule = wash(g,0,base,w,base,'#b89b6e00','#b89b6eaa','#b89b6e00')
    line(g,rule,[edge,base,w-edge,base])
    diamond(g,'#b89b6e',mid,base,5*u)
    diamond(g,'#071121',mid,base,3*u)
    line(g,wash(g,mid,base,mid,h,'#b89b6e88','#b89b6e00'),[mid,base+7*u,mid,h])
  }
  for (const side of [1,-1]) {
    g.save()
    g.translate(side===1?0:w,0)
    g.scale(side,1)
    rect(g,'#081121f5',0,0,edge,h)
    rect(g,rail,u,0,1.2*u,h)
    rect(g,'#b3915e69',edge-1,0,1,h)
    for (const y of [top,hit]) {
      diamond(g,'#d7b47b',edge*.55,y,edge*.44,12*u)
      diamond(g,'#12223d',edge*.55,y,edge*.22,7*u)
    }
    g.scale(u,u)
    line(g, '#f4d697',[2,27,2,14,15,1,58,1])
    line(g, '#987850',[8,22,8,15,18,5,34,5])
    diamond(g, '#f1c780',37,5,4,1.5)
    diamond(g, '#e9c482',5.6,5.5,2.8)
    g.restore()
  }
}

// Each character is one palette index on a square grid. Sword and shield
// have their own 5, 7, 9 and 13 pixel drawings. The narrower cuts are painted
// separately to keep a one-pixel guard when seven lanes share a small view.
// Wings read outer edge to centre. Repeat only the last pixel across the
// long flat facet of a wide note. No symbol is stretched with the lane.
// Reserve the miniature for fields that cannot fit the regular designs.
const miniature={
  sword:[
    '...ii',
    '..iii',
    'iii..',
    '.ii..',
    'i..i.'
  ],
  shield:[
    '.iii.',
    'ihhbi',
    'ihbbi',
    '.ibi.',
    '..i..'
  ],
  blade:['....','..ww','.whh','wlcc','.lmm','..cl','....'],
  cup:['.www','whhh','hlcc','.lcm','.cmm','..cl','....'],
  bar:['.ww','whh','hlc','lcc','cmm','cbm','.ll'],
  circle:['..www..','.whhlh.','whllcch','hlccccm','hlcmmbm','.lmbbm.','..cll..']
}
const stamps=[
  {
    sword:[
      '.....ii',
      '....ihi',
      '.i.iii.',
      '..iii..',
      '..ii...',
      '.ii.i..',
      'ii.....'
    ],
    shield:[
      '..iii..',
      'iiiiiii',
      'iwhibbi',
      'ihlibbi',
      '.ilibi.',
      '..iii..',
      '...i...'
    ],
    blade:[
      '........',
      '...wwwww',
      '..whhhhh',
      '.whlllll',
      'wlcccccc',
      '.lmbbmmm',
      '..hbmmmc',
      '...cllll',
      '........'
    ],
    cup:[
      '.wwwwwww',
      'whhhhhhh',
      'whllllll',
      '.hlccccc',
      '.lhmcccc',
      '..lmbmmm',
      '...clmmm',
      '.....cll',
      '........'
    ],
    bar:[
      '.ww',
      'whh',
      'hlc',
      'hlc',
      'lcc',
      'lcm',
      'cbm',
      'cmc',
      '.ll'
    ],
    circle:[
      '...wwww...',
      '..whhhhw..',
      '.whhllllh.',
      'whllllllch',
      'whlcccccch',
      'hlcccccmmm',
      'hlccmmmbbm',
      '.lcmmmbbm.',
      '..lccbbm..',
      '...lmml...'
    ]
  },{
    sword:[
      '.......ii',
      '......ihi',
      '.....ihii',
      '....ihii.',
      '.i.ihii..',
      '.iiiii...',
      '..ii.....',
      '.i.ii....',
      'i...i....'
    ],
    shield:[
      '...iii...',
      '.iiiiiii.',
      'iwwhibmbi',
      'ihhlibmbi',
      'ihlcibmbi',
      '.ilcibbi.',
      '..icibi..',
      '...iii...',
      '....i....'
    ],
    blade:[
      '............',
      '....wwwwwwww',
      '...wwhhhhhhh',
      '..whhhhhllll',
      '.whllhllllll',
      'whlcclcccccc',
      '.lmbmmcccccc',
      '..hbbmmmbmmm',
      '...hmbmmmmmc',
      '....clllllll',
      '............'
    ],
    cup:[
      '.wwwwwwwwwww',
      'whhhhhhhhhhh',
      'whllhhhhllll',
      '.hlclhhlllll',
      '.hlccllccccc',
      '..lmccmccccc',
      '..clbmmmmmmm',
      '...clmbmmmcc',
      '.....clmmccc',
      '.......cllll',
      '............'
    ],
    bar:[
      '.wwww',
      'whhhh',
      'whlll',
      'hlccc',
      'hlccc',
      'lcccc',
      'lcccc',
      'lmcmm',
      'cbmmm',
      'cmbmc',
      '.clll'
    ],
    circle:[
      '....wwwww....',
      '..wwhhhhhhh..',
      '.wwhhllllllh.',
      '.whhllllllch.',
      'whhllcccccclh',
      'whllcccccccch',
      'hlccccccccccm',
      'hlcccccccmmmb',
      'hlccccmmmmmmb',
      '.lcmmmmmmmmb.',
      '.lmmmmmmbbbl.',
      '..lcmbbbbbl..',
      '....clllc....'
    ]
  },{
    sword:[
      '..........iii',
      '.........ihhi',
      '........ihhii',
      '.......ihhii.',
      '......ihhii..',
      '.....ihhii...',
      '.ii.ihhii....',
      '..iiihii.....',
      '...iiii......',
      '..ii.iii.....',
      'iiii..ii.....',
      'iii..........',
      '.i...........'
    ],
    shield:[
      '.....iii.....',
      '...iiiiiii...',
      '.iiiiwwiiiii.',
      'iiwwwhibbmbii',
      'iihhhlibbmbii',
      'iihlclibbmbii',
      'iihcclibbmbii',
      '.ilcclibbmbi.',
      '.iicclibbmii.',
      '..iiclibbii..',
      '...iicibii...',
      '....iiiii....',
      '......i......'
    ],
    blade:[
      '................',
      '......wwwwwwwwww',
      '.....wwhhhhhhhhh',
      '....wwhhwhhhhhhh',
      '...whhhlhhllllll',
      '..whhlllhhllllll',
      '.whllcccllllllll',
      'whlccccclccccccc',
      '.hlmmmccmccccccc',
      '..lbbmmmcmmmmmmm',
      '...lbbmmmbbmmmmm',
      '....hbbmmmbbbmmc',
      '.....hmbbmmmcccl',
      '......clllllllll',
      '................'
    ],
    cup:[
      '..wwwwwwwwwwwwww',
      '.wwhhhhhhhhhhhhh',
      'whhhhhhhwhhhhhhh',
      'whhlllllhhhlllll',
      '.hhlcccchhhlllll',
      '.hlccccccllccccc',
      '..lccccccclccccc',
      '..lmccccccmccccc',
      '...lmmcccmmbmmmm',
      '...clbbbbmmmmbmm',
      '....chbbbmmmmmmm',
      '......clbmmmmmcc',
      '........clcccccl',
      '...........cllll',
      '................'
    ],
    bar:[
      '.wwwwww',
      'whhhhhh',
      'whwllll',
      'hhlllll',
      'hhlcccc',
      'hlccccc',
      'hlccccc',
      'lcccccc',
      'lcmcccc',
      'lcmmmmm',
      'cmmbmmm',
      'cbmmmbm',
      'cbbmmmc',
      'cmmbmcc',
      '.clllll'
    ],
    circle:[
      '......wwwww......',
      '....wwhhhhhhh....',
      '...wwhhhhllllh...',
      '..wwwhllllllclh..',
      '.whwhllllllccllh.',
      '.whhllcccccccclh.',
      'whhllcccccccccclh',
      'whllccccccccccclh',
      'whlcccccccccccccl',
      'hlccccccccccccmmb',
      'hlccccccccccmmmmb',
      '.hlccccccmmmmmmb.',
      '.lcmmmmmmmmmmmbb.',
      '..lcmmmmmmmbbbc..',
      '...llmmmbbbbbc...',
      '....lcbbbbblc....',
      '......clllc......'
    ]
  }
]
function shade(hex,amount) {
  return '#'+hex.slice(1).match(/../g).map(byte=>{
    const n=parseInt(byte,16)
    return Math.round(n*(1-Math.abs(amount))+255*Math.max(0,amount)).toString(16).padStart(2,'0')
  }).join('')
}
export function notePalette(ink) {
  return {i:'#11172f',b:shade(ink,-.47),m:shade(ink,-.21),c:ink,l:shade(ink,.26),
    h:shade(ink,.57),w:shade(ink,.91)}
}

// Pick the largest readable design close to the requested size. Art and
// ink both stay at integer pixel scales all the way to the backing store.
function fit(target,limit,field) {
  let best,loss=Infinity
  for (const stamp of stamps) {
    const n=stamp[field].length
    const scale=clamp(Math.round(target/n),1,Math.max(1,Math.floor(limit/n)))
    // At 720p the medium and small drawings are often shown at 2x.
    // Avoid scaling them up further when a detailed cut is close.
    const delta=Math.abs(n*scale-target)+Math.max(0,scale-2)*3
    if(n<=limit && delta<=loss) {best={stamp,scale};loss=delta}
  }
  return best??{stamp:miniature,scale:1}
}
function wings(stamp,field,w) {
  return stamp[field].map((line,y)=>{
    const center=line.at(-1)
    const half=Math.floor(w/2)
    const wing=line.slice(0,half).padEnd(half,center)
    const mid=field==='cup'&&y===stamp.cup.length-1?'l':
      field==='blade'&&y===0?'w':center
    const cap=mid!==center?Math.min(half,2):0
    const left=cap?wing.slice(0,-cap)+mid.repeat(cap):wing
    return left+mid.repeat(w%2)+[...left].reverse().join('')
  })
}
export function noteSprite(shape,guard,width,height,faceHeight=height) {
  const field=shape==='bar'?'bar':shape==='circle'?'circle':guard?'cup':'blade'
  const circle=field==='circle'
  const target=Math.round(faceHeight*(circle?.76:shape==='bar'?.6:.74))
  const {stamp,scale}=fit(target,Math.min(width,height),field)
  const w=circle?stamp.circle[0].length:Math.max(stamp.blade.length,Math.floor(width/scale))
  const rows=circle?stamp.circle.slice():wings(stamp,field,w)
  // Extend the bright and shadow facets before inking the glyph. Keep the
  // original width and square pixels even between integer sprite scales.
  if(!circle && faceHeight<height) {
    const middle=rows.length>>1
    const extra=Math.min(Math.round(rows.length*.3),Math.floor(height/scale)-rows.length)
    const upper=rows[middle],lower=rows[middle+1]
    for(let i=0;i<extra;i++)rows.splice(middle+1,0,i<extra/2?lower:upper)
  }
  const glyph=guard?stamp.shield:stamp.sword
  const x=Math.floor((w-glyph.length)/2),y=Math.floor((rows.length-glyph.length)/2)
  for(const [v,row] of glyph.entries()) {
    const line=[...rows[y+v]]
    for(let u=0;u<row.length;u++) if(row[u]!=='.')line[x+u]=row[u]
    rows[y+v]=line.join('')
  }
  // Tiny collapsed panels can be narrower than the smallest cel.
  const limit=Math.max(1,Math.floor(width/scale))
  const crop=Math.floor((w-limit)/2)
  return {rows:limit<w?rows.map(line=>line.slice(crop,crop+limit)):rows,scale}
}

function pixels({rows,scale},palette) {
  const canvas=document.createElement('canvas')
  canvas.width=rows[0].length*scale
  canvas.height=rows.length*scale
  const g=canvas.getContext('2d')
  for(let y=0;y<rows.length;y++){
    const row=rows[y]
    for(let x=0;x<row.length;){
      const start=x,key=row[x++]
      while(row[x]===key)x++
      if(key!=='.')rect(g,palette[key],start*scale,y*scale,(x-start)*scale,scale)
    }
  }
  return canvas
}
function emblem(guard,size,ink) {
  const {stamp,scale}=fit(size,size+2,'sword')
  const palette=notePalette(ink)
  return pixels({rows:guard?stamp.shield:stamp.sword,scale},
    {...palette,i:ink,w:'#11172f',h:'#11172f',b:palette.h,m:palette.h,l:palette.m,c:palette.b})
}
function stampAt(g,box,canvas,x,y) {
  const {sx,sy}=box
  const u=Math.round(x*sx-canvas.width/2),v=Math.round(y*sy-canvas.height/2)
  g.drawImage(canvas,u/sx,v/sy,canvas.width/sx,canvas.height/sy)
}

function crown(g, box, next, change, combo) {
  const {w,u,edge,top,colors} = box
  const y = top*.52
  const x = edge+22*u
  const right = w-edge-13*u
  const ink=colors[+next]
  rect(g,wash(g,edge,0,w*.46,0,ink+'18',ink+'00'),edge,0,w*.43,top)
  line(g,wash(g,edge,0,w*.45,0,ink,ink+'00'),[edge,top-1,w*.45,top-1],1.4*u)
  stampAt(g,box,box.signs[+next],x,y)
  text(g,next?'GUARD':'STRIKE',x+18*u,y+u,17*u,ink,sans,70*u,'left')
  const split = right - 113*u
  if (change != null) {
    const center = (x+84*u+split)/2
    line(g,'#c4ad82',[center-22*u,y,center-2*u,y],1.2*u)
    line(g,'#c4ad82',[center-6*u,y-4*u,center-1*u,y,center-6*u,y+4*u],1.2*u)
    stampAt(g,box,box.ahead[+change],center+17*u,y)
  }
  line(g,'#cfb37965',[split,y-11*u,split,y+11*u])
  diamond(g,'#cdb284',split,y,2.5*u)
  text(g, String(combo),right-54*u,y+u,27*u,'#fff1d0',sans,51*u,'right')
  text(g, 'COMBO',right,y+u,13*u,'#d9be8c',sans,48*u,'right')
}

function dimensions(width, height, dpr, lanes, preview, settings, gap) {
  const area = preview ? width : width*.44
  const w = Math.round((preview?width*.80:width*.35)*clamp(settings.laneWidth ?? .81,.7,1.25))
  const position = clamp(settings.highwayPosition ?? .75,0,1)
  const left = Math.max(0,Math.round((area-w)*position))
  const origin = preview ? 0 : Math.round(.08*height)
  const u = Math.min(w/330, height/780)
  const edge = 11*u, top = 51*u, lane = (w-edge*2)/lanes
  const hit = Math.round(clamp(settings.hitPosition ?? .8,.6,.9)*height)-origin
  const keyH = Math.min(53*u, (height-origin-hit)*.5)
  const h = height-origin
  const footer = Math.min(h-hit-keyH,112*u)
  const shape = settings.noteShape || 'gem'
  // Use one fixed source cel size throughout the performance, including
  // before a possible cast. Leave a clear display pixel after rounding.
  const velocity=(hit-top)/Math.max(1,settings.approach??defaultApproach)
  const limit=Number.isFinite(gap)?Math.max(7/dpr,.75*velocity*gap-2/dpr):Infinity
  const size = u*clamp(settings.noteSize ?? .8,.6,1.5)
  const noteH = Math.min(limit,lane * (shape==='circle' ? .95 : 1.18),
    size*(shape==='circle'?55:43))
  const faceH = shape==='circle'?noteH:Math.min(noteH,size*33)
  const noteW = Math.max(1,lane - Math.min(lane*.09,7*u))
  const colors = settings.colorblind ? ['#61dcff','#ffbf45'] :
    [swatch(settings.offenseColor,'#51ceff'),swatch(settings.defenseColor,'#ff766c')]
  const box = {w,h,u,left,origin,edge,lanes,lane,top,hit,keyH,footer,noteW,noteH,colors}
  box.base = layer(w,h,dpr,g => backdrop(g,box))
  box.sx=box.base.width/w
  box.sy=box.base.height/h
  box.jewels=colors.map((ink,i)=>pixels(noteSprite(shape,!!i,Math.floor(noteW*box.sx),
    Math.floor(noteH*box.sy),Math.floor(faceH*box.sy)),notePalette(ink)))
  box.halos=colors.map(ink=>{
    const glow=box.base.getContext('2d').createRadialGradient(0,0,0,0,0,1)
    glow.addColorStop(0,ink+'70')
    glow.addColorStop(1,ink+'00')
    return glow
  })
  box.signs=colors.map((ink,i)=>emblem(!!i,22*u*dpr,ink))
  box.ahead=colors.map((ink,i)=>emblem(!!i,17*u*dpr,ink))
  return box
}

function keys(g,box,bindings,pressed,bursts,now,settings) {
  const {w,u,edge,lane,lanes,hit,keyH,colors} = box
  for (let i=0; i<lanes; i++) {
    const x = edge + (i+.5)*lane
    const down = pressed?.has(i)
    const event = bursts[i], age = now - event?.time
    const glow = age>=0 ? Math.max(0,1-age/300) : 0
    const ink = !glow && event?.phase!=='head' ? colors[0] :
      event?.grade==='miss' ? '#ff5e50' : colors[+!!event?.defense]
    const strength = down?1:glow
    if (strength && !settings.reduceFlashes) {
      g.globalAlpha = strength * .45
      rect(g,wash(g,0,hit-180*u,0,hit,ink+'00',ink),x-lane/2,hit-180*u,lane,180*u)
      g.globalAlpha = 1
    }
    const a = lane*.46, b = keyH*.34
    const y = hit+keyH*.51+(down&&!settings.reduceMotion?keyH*.055:0), cut = Math.min(4*u,a*.2)
    const face = [x-a,y-b+cut, x-a+cut,y-b, x+a-cut,y-b, x+a,y-b+cut,
      x+a,y+b-cut, x+a-cut,y+b, x-a+cut,y+b, x-a,y+b-cut, x-a,y-b+cut]
    fill(g,down ? wash(g,0,y-b,0,y+b,ink+'b7',ink+'33') :
      wash(g,0,y-b,0,y+b,'#314258','#1d2c42','#132137'),face)
    line(g,down?ink:'#8ba5be78',face,down?1.6*u:1)
    line(g,down?'#ffffff':'#dfbe82b0',[x-a+cut,y-b,x+a-cut,y-b])
    if(!down)line(g,'#030b17bc',[x-a+cut,y+b+2*u,x+a-cut,y+b+2*u],3*u)
    const binding = bindings?.[i] ?? ['D','F','J','K'][i] ?? String(i+1)
    const label = labels[binding] ?? binding.replace(/^(Key|Digit)/,'').replace('Numpad','N')
    text(g,label,x,y+u,Math.min(20*u,b*1.33),down?'#fff':'#fff1d8',sans,a*1.65)
  }
  rect(g,'#0b1224',edge,hit-4*u,w-2*edge,8*u)
  rect(g,'#af8450',edge,hit-2.5*u,w-2*edge,5*u)
  rect(g,'#fff3bf',edge,hit-1.2*u,w-2*edge,2.4*u)
  for (let i=1; i<lanes; i++) {
    const x = edge+lane*i
    diamond(g,'#f8dc9e',x,hit,5*u,7*u)
    diamond(g,'#273956',x,hit,3*u,4*u)
  }
}

function hitFX(g, box, bursts, now, settings) {
  if (settings.reduceFlashes) return
  const {edge,u,lane,hit,colors} = box
  for (let i=0; i<bursts.length; i++) {
    const event = bursts[i]
    if (!event) continue
    const age = (now-event.time)/280
    if (age<0 || age>1) continue
    const x = edge+(i+.5)*lane
    const ink = event.grade==='miss' ? '#ff755e' : colors[+!!event.defense]
    g.globalAlpha = 1-age
    rect(g,ink,x-lane*.5,hit-4*u,lane,8*u)
    rect(g,'white',x-lane*.5,hit-u,lane,2*u)
    if (!settings.reduceMotion && event.grade!=='miss') {
      const fly=age*(2-age), radius=lane*(.14+.31*fly)
      // A shield opens outwards. A sword sends a fan of small sparks up
      // the lane. The incoming head always draws last, in front of both.
      if(event.defense || event.phase==='release'){
        const arc=14*u+26*u*fly
        line(g,ink,[x-radius,hit,x-radius*.75,hit-arc*.64,x,hit-arc,x+radius*.75,hit-arc*.64,x+radius,hit],2*u)
        diamond(g,'#fffadb',x,hit-arc,3*u,5*u)
      }
      for (let k=0; k<9; k++) {
        const dx = (k-4)*lane*.11
        const lift = u*(44+Math.sin(k*9+1)*22+(event.grade==='perfect'?16:0))
        const tail = Math.max(0,fly-.19*(1-age))
        const tone=k%2?ink:'#fff6c8'
        line(g,tone,[x+dx*tail,hit-lift*tail,x+dx*fly,hit-lift*fly],u*(2-age))
        diamond(g,tone,x+dx*fly,hit-lift*fly,(2.1-age)*u,(4-age*3)*u)
      }
      diamond(g,ink,x,hit,lane*.49*(1-age),10*u*(1-age))
      diamond(g,'#fffdea',x,hit,lane*.39*(1-age),6*u*(1-age))
    }
  }
  g.globalAlpha = 1
}

function hold(g,box,x,y1,y2,ink,held) {
  const {lane,top,u,noteH} = box
  const half = lane*.34
  // Clip the long body geometrically even across multi-minute practice holds.
  const y = Math.max(top,y1)
  if (y2>y) {
    const side = ink + (held?'d6':'93')
    const mid = ink + (held?'85':'3c')
    rect(g,wash(g,x-half,0,x+half,0,side,mid,ink+'25',mid,side),x-half,y,half*2,y2-y)
    for (const direction of [-1,1]) {
      const rim = x+direction*half
      line(g,ink,[rim,y,rim,y2],u*1.75)
      line(g,ink+'99',[rim-direction*4*u,y,rim-direction*4*u,y2],u)
    }
    const d=Math.min(6*u,half*.34)
    if (y2-y>d*6) {
      const midway=y2-d*4
      for(let i=0;i<2;i++){
        const at=midway-i*d
        line(g,held?'#ffffffc0':ink+'bc',[x-d,at,x,at+d*.6,x+d,at],1.6*u)
      }
    }
  }
  if (y1+noteH<top) return
  const r = Math.min(7*u,noteH*.23)
  const a = half*1.2
  fill(g,'#091832',[x-a,y1, x-a+r,y1-r, x+a-r,y1-r, x+a,y1, x+a-r,y1+r, x-a+r,y1+r])
  line(g,ink,[x-a,y1, x-a+r,y1-r, x+a-r,y1-r, x+a,y1, x+a-r,y1+r, x-a+r,y1+r, x-a,y1],2*u)
  const liftInk = held?'#ffffff':ink
  if (held) {
    const v = Math.min(a*.35,r*.8)
    line(g,liftInk,[x-a*.77,y1,x-1.8*v,y1],2*u)
    line(g,liftInk,[x+a*.77,y1,x+1.8*v,y1],2*u)
    line(g,liftInk,[x-v,y1+v*.48,x,y1-v*.48,x+v,y1+v*.48],2*u)
  } else line(g,liftInk,[x-a*.65,y1,x+a*.65,y1],2*u)
}

// Draw faint beat ticks and full bar lines from red timing points. Density
// and iteration caps also bound work for extreme user-provided tempo maps.
function beats(g,box,points,time,end,yAt) {
  if (!points?.length) return
  const {w,edge,u} = box
  let lo = 0, hi = points.length
  while (lo < hi) {
    const mid = (lo+hi) >>> 1
    if (points[mid].time <= time) lo = mid+1
    else hi = mid
  }
  let budget = 48
  for (let i=Math.max(0,lo-1); i<points.length && points[i].time<end && budget>0; i++) {
    const {time:start,beatLength,meter=4} = points[i]
    const until = Math.min(end,points[i+1]?.time ?? Infinity)
    budget--
    if (beatLength < 80) continue
    const first = Math.max(0,Math.ceil((time-start)/beatLength))
    for (let j=first; start+j*beatLength<until && budget>0; j++,budget--) {
      const y = yAt(start+j*beatLength)
      const down = j%meter===0
      if (down) line(g,'#cfe6ff20',[edge,y,w-edge,y])
      const width = (down ? 18 : 8)*u
      const shade = down ? '#d7b27d99' : '#99c5e777'
      line(g,shade,[edge,y,edge+width,y])
      line(g,shade,[w-edge-width,y,w-edge,y])
    }
  }
}

function feedback(g,box,events,time,settings) {
  const {w,u,hit,keyH,footer:area} = box
  const compact = area < 75*u
  const mid = compact ? w*.26 : w/2
  let event = events.at(-1)
  // A simultaneous perfect must not erase a missed chord component. Afford
  // the weakest judgement in each chord a short, consistent reading window.
  if (event) {
    const latest = event
    for (let i=events.length-2; i>=0 && latest.time-events[i].time<120; i--) {
      const candidate = events[i]
      const sameChord = Number.isFinite(latest.target)
        ? candidate.target===latest.target
        : Math.abs(latest.inputTime-candidate.inputTime)<55
      if (sameChord && severity[candidate.grade]>severity[event.grade]) event = candidate
    }
  }
  const active = event && time-event.time < 900
  const y = hit+keyH + area*(compact ? .52 : .32)
  const [label,ink] = active ? grades[event.grade] : ['','#b89b6e']
  const size = Math.min((compact?18:25)*u,area*.44)
  if (active) {
    const delta = Math.round(event.delta)
    const timed = event.grade!=='miss' && Number.isFinite(delta)
    const wide = timed && !compact
    const pulse = settings.reduceMotion?0:Math.max(0,1-(time-event.time)/140)
    text(g,label,mid-(wide?29*u:0),y+u,size*(1+.1*pulse*pulse),ink,sans,w*.43)
    if (wide) {
      text(g,(delta>0?'+':'')+delta+' ms',mid+73*u,y+u,14*u,'#ddd7c8',sans,55*u)
    }
  } else {
    const a = w*.17
    const gleam = wash(g,mid-a,y,mid+a,y,'#c5a36100','#c5a361','#c5a36100')
    line(g,gleam,[mid-a,y,mid+a,y])
    diamond(g,ink,mid,y,8*u,6*u)
    diamond(g,'#11192a',mid,y,4*u,3*u)
    for (const side of [-1,1]) diamond(g,ink,mid+15*u*side,y,2.5*u)
  }
  const cx = compact?w*.73:w/2, cy = compact?y:hit+keyH+area*.72
  const a = Math.min(w*(compact ? .19 : .26),123*u)
  rect(g,'#90585c',cx-a,cy-1.5*u,a*2,3*u)
  rect(g,'#73b2d5',cx-a*.5,cy-1.5*u,a,3*u)
  rect(g,'#f2d092',cx-a*.22,cy-1.5*u,a*.44,3*u)
  line(g,'#ffefca',[cx,cy-6*u,cx,cy+6*u],1.5*u)
  if (!compact) {
    text(g,'EARLY',cx-a-10*u,cy+u,12*u,'#b1bbca',sans,44*u,'right')
    text(g,'LATE',cx+a+10*u,cy+u,12*u,'#b1bbca',sans,44*u,'left')
  }
  for (const mark of events) {
    const age = time-mark.time
    if (age<0 || age>2200 || mark.grade==='miss' || !Number.isFinite(mark.delta)) continue
    const x = cx + a*clamp(mark.delta/(mark.phase==='release'?125:100),-1,1)
    g.globalAlpha = 1-age/2200
    if (mark===event) diamond(g,'#fffbeb',x,cy,3.5*u,9*u)
    else line(g,'#f4f9ff',[x,cy-6*u,x,cy+6*u],u)
  }
  g.globalAlpha = 1
}

// Holds may span thousands of intervening notes in other lanes. Each lane
// is independently sorted by *both* start and end (no in-lane overlap).
function indexLanes(notes,count) {
  const lanes = Array.from({length:count},()=>[])
  notes.forEach((n,i) => lanes[n.lane].push(i))
  return lanes
}
export function closestGap(notes) {
  const previous=[]
  let gap=Infinity
  for(const {time,end,lane} of notes){
    if(previous[lane]!=null)gap=Math.min(gap,time-previous[lane])
    previous[lane]=end??time
  }
  return gap
}
function lowerBound(notes,indices,t) {
  let lo = 0, hi = indices.length
  while (lo < hi) {
    const mid = (lo+hi) >>> 1
    const n = notes[indices[mid]]
    if ((n.end || n.time) < t) lo = mid+1
    else hi = mid
  }
  return lo
}

// All lanes, including the beat ticks, share one increasing distance map.
// A red arrival slows its lead-in. Mixed chords and simultaneous releases
// share that spacing so a blue head cannot pass a red one on the way down.
function guardRows(notes) {
  const rows=[]
  for(const [i,{time,end,defense}] of notes.entries()) {
    rows.push({i,at:time,head:time,guard:!!defense})
    if(end!=null)rows.push({i,at:end,head:time,guard:!!defense})
  }
  return rows.sort((a,b)=>a.at-b.at)
}
const ease=x=>(x=clamp(x,0,1),x*x*(3-2*x))
const normal=ms=>ms

// osu!mania scales scroll relative to the tempo heard for the largest
// total duration. Include the lead-in and group near-identical tempos
// at microsecond precision. Practice extracts keep the full song's scale.
// https://github.com/ppy/osu/blob/master/osu.Game/Beatmaps/Beatmap.cs
function commonBeat(points,end) {
  const durations=new Map()
  let start=0,beat,min=Infinity,max=0
  function add(until) {
    if(beat!=null)durations.set(beat,(durations.get(beat)??0)+Math.max(0,until-start))
  }
  for(const p of points) {
    if(p.time>end)break
    if(p.inherited)continue
    if(beat!=null) {
      add(p.time)
      start=Math.max(0,p.time)
    }
    beat=Math.round(p.beatLength*1000)/1000
    min=Math.min(min,p.beatLength)
    max=Math.max(max,p.beatLength)
  }
  add(end)
  let longest=-1,base=500
  for(const [value,duration] of durations)
    if(duration>longest){longest=duration;base=value}
  return durations.size?clamp(base,min,max):base
}

// Integrate each segment once. All heads, tails and beat lines use the
// same coordinate, including notes that cross several speed changes.
// https://github.com/ppy/osu/blob/master/osu.Game/Rulesets/Timing/MultiplierControlPoint.cs
const uniform={at:normal,timeAt:normal}
export function mapScroll(chart,enabled=true) {
  const points=chart.timingPoints
  if(!chart.local||enabled===false||!points?.length)return uniform
  const end=chart.mapEnd??chart.finalImpact??chart.duration
  const base=commonBeat(points,end)
  const segments=[]
  let beat=base,position=0
  for(let i=0;i<points.length;) {
    const time=points[i].time
    if(time>end)break
    // A tempo point resets SV to 1. An inherited point at the same
    // instant overrides that reset regardless of their order in the file.
    let tempo,sv=1
    do {
      const point=points[i++]
      if(point.inherited)sv=point.velocity
      else tempo??=point.beatLength
    } while(points[i]?.time===time)
    beat=tempo??beat
    const speed=clamp(base/beat*sv,.01,1000)
    const prev=segments.at(-1)
    if(prev?.speed===speed)continue
    if(prev)position+=(time-prev.time)*prev.speed
    segments.push({time,position,speed})
  }
  if(!segments.length||segments.length===1&&segments[0].speed===1)return uniform
  function find(value,key) {
    let lo=0,hi=segments.length
    while(lo+1<hi) {
      const mid=(lo+hi)>>>1
      if(segments[mid][key]<=value)lo=mid
      else hi=mid
    }
    return segments[lo]
  }
  return {
    at(ms) {
      const s=find(ms,'time')
      return s.position+(ms-s.time)*s.speed
    },
    timeAt(pos) {
      const s=find(pos,'position')
      return s.time+(pos-s.position)/s.speed
    }
  }
}

// Return distance in ordinary song milliseconds, measured from the line.
// Never move the judgement line or change the timestamps given to the judge.
export function createScroll(notes) {
  let rows
  return (judge,time,approach,artTime=time)=>{
    const cast=judge?.casts?.findLast(c=>c.time<=artTime)
    if(!cast||artTime>=cast.until||(cast.slot!==1&&cast.slot!==2))return normal
    const age=artTime-cast.time, remaining=cast.until-artTime
    // Blend the near field over the combat wind-up. Propagate the change
    // more slowly to far notes on long approaches so none move backwards.
    if(cast.slot===2)return d=>d<=0?d:
      d+.25*Math.min(d,remaining)*ease(age/Math.max(700,.5*d))

    rows??=guardRows(notes)
    const changes=judge.changesMs
    const cold=.25*ease(age/460)
    // The judge exposes a changed initiative 700 ms before commitment.
    // Blend the new information into the existing spacing. An alternating
    // sum also handles a second change before the first has finished.
    const settle=Math.max(700,approach*.9)
    function guard({guard,head,i}) {
      if(guard)return 1
      if(!changes)return +!!judge.defense?.(i)
      let weight=0
      for(let k=0;k<changes.length && changes[k]<=head;k++)
        weight+=(k%2?-1:1)*ease((artTime-changes[k]+700)/settle)
      return clamp(weight,0,1)
    }
    let lo=0,hi=rows.length
    while(lo<hi){
      const mid=(lo+hi)>>>1
      if(rows[mid].at<=time)lo=mid+1
      else hi=mid
    }
    const spans=[]
    let from=0,saved=0
    while(lo<rows.length && from<remaining && from<approach*2){
      const at=rows[lo].at
      let weight=0
      do weight=Math.max(weight,guard(rows[lo++]))
      while(lo<rows.length && rows[lo].at===at)
      const to=Math.min(at-time,remaining)
      if(weight){
        const amount=weight*cold
        spans.push({from,to,saved,amount})
        saved+=(to-from)*amount
      }
      from=to
    }
    if(!spans.length)return normal
    return d=>{
      for(const s of spans){
        if(d<=s.to)return d-s.saved-s.amount*Math.max(0,d-s.from)
      }
      return d-saved
    }
  }
}

export function createHighway(ctx,parent) {
  const canvas = document.createElement('canvas')
  canvas.style.cssText = 'position:absolute;display:none;pointer-events:none'
  canvas.setAttribute('aria-label','Rhythm lanes, initiative, combo and timing')
  parent.appendChild(canvas)
  const g = canvas.getContext('2d')
  let box, layoutID, notes, chartSize, columns, scroll, gap, source, cold, previousTime = -Infinity
  let score,speed
  const preview = !!ctx?.preview
  const events = [], bursts = [], queued = []
  const visible = []
  function reset() {
    events.length = bursts.length = 0
    previousTime = -Infinity
  }
  function hit(event) {
    // Calibration may separate the input and visual clocks by hundreds
    // of ms. Start the response on the next visual frame regardless.
    if (queued.length>=24) queued.shift()
    queued.push(event)
  }
  function draw(view) {
    const {phase,chart,time,pressed,judge,settings = {}} = view
    if ((phase!=='playing' && phase!=='intro') || !chart) {
      queued.length = 0
      if (canvas.style.display!=='none') {
        canvas.style.display = 'none'
        reset()
      }
      return
    }
    const width = parent.clientWidth, height = parent.clientHeight
    if (!width || !height) return
    const dpr = Math.min(2,window.devicePixelRatio || 1)
    const lanes = chart.keys
    if (notes !== chart.notes || chartSize !== chart.notes.length || columns.length !== lanes) {
      notes = chart.notes
      chartSize = notes.length
      columns = indexLanes(notes, lanes)
      scroll = createScroll(notes)
      gap = closestGap(notes)
      reset()
    }
    if(score!==chart) {
      score=chart
      speed=mapScroll(chart)
    }
    if(source!==judge){
      source=judge
      cold=!!(judge?.artsAt?.(0).mask&2)
    }
    const spacing=cold?gap:Infinity
    const id = [width,height,dpr,lanes,settings.laneWidth,settings.highwayPosition,
      settings.hitPosition,settings.noteSize,settings.noteShape,settings.colorblind,
      settings.offenseColor,settings.defenseColor,spacing,cold&&settings.approach].join('|')
    if (id!==layoutID) {
      layoutID = id
      box = dimensions(width,height,dpr,lanes,preview,settings,spacing)
      canvas.width = box.base.width
      canvas.height = box.base.height
      Object.assign(canvas.style,{left:box.left+'px',top:box.origin+'px',
        width:box.w+'px',height:box.h+'px'})
      g.setTransform(box.sx,0,0,box.sy,0,0)
      g.imageSmoothingEnabled=false
    }
    if (canvas.style.display!=='block') canvas.style.display = 'block'
    if (time<previousTime) reset()
    previousTime = time
    for (const event of queued) {
      const mark = {...event,inputTime:event.time,time}
      events.push(mark)
      bursts[event.lane] = mark
    }
    queued.length = 0
    if (events.length>24) events.splice(0,events.length-24)
    const {w,h,edge,lane,top,hit:lineY,keyH,noteH,colors} = box
    const approach=Math.max(1,settings.approach ?? defaultApproach)
    const velocity = (lineY-top)/approach
    const distance=scroll(judge,time,approach,view.artTime)
    const map=settings.mapSpeed===false?uniform:speed
    const origin=map.at(time)
    const yAt = ms => lineY-distance(map.at(ms)-origin)*velocity
    const extent=(lineY-top+noteH)/velocity
    // Invert once for the visible interval. Even Cold Fingers preserves
    // at least three quarters of every gap between consecutive targets.
    let reach=extent
    if(distance!==normal){
      let a=0,b=extent/.75
      for(let i=0;i<18;i++){
        const mid=(a+b)/2
        if(distance(mid)<extent)a=mid
        else b=mid
      }
      reach=b
    }
    const cutoff=map.timeAt(origin+reach)
    let next, first = Infinity, change
    visible.length = 0
    for (const indices of columns) {
      const start = lowerBound(notes,indices,time-175)
      for (let k=start; k<indices.length; k++) {
        const i = indices[k], n = notes[i]
        if (n.time>cutoff) break
        const state = judge?.status?.(i) ?? 'pending'
        if (state!=='pending' && state!=='held') continue
        const guard = !!(judge?.defense?.(i) ?? n.defense)
        const target = state==='held' ? n.end : n.time
        if (target<=cutoff && target<first) {
          next = guard
          first = target
        }
        visible.push({n,guard,held:state==='held'})
      }
    }
    g.clearRect(0,0,w,h)
    g.drawImage(box.base,0,0,w,h)
    if (next!=null && visible.some(note=>note.guard!==next)) change = !next
    crown(g,box,next ?? visible[0]?.guard ?? events.at(-1)?.defense ?? false,
      change,judge?.stats?.combo ?? 0)
    keys(g,box,view.keys,pressed,bursts,time,settings)
    g.save()
    g.beginPath()
    g.rect(edge,top,w-2*edge,lineY-top+keyH*.38)
    g.clip()
    if (!settings.reduceMotion) beats(g,box,chart.tempoMap,time,cutoff,yAt)
    hitFX(g,box,bursts,time,settings)
    // Draw upcoming notes back to front so a dense stream can't obscure
    // the next required input. Judged holds stay pinned to the line.
    for (let j=visible.length-1; j>=0; j--) {
      const {n,guard,held} = visible[j]
      const x = edge+(n.lane+.5)*lane
      const y = held ? lineY : yAt(n.time)
      const end = n.end==null ? y : yAt(n.end)
      if (n.end>n.time) hold(g,box,x,end,y,colors[+guard],held)
      if (held && end<lineY-noteH*.43) {
        const cap = Math.min(noteH*.23,lane*.14)
        diamond(g,colors[+guard],x,lineY,lane*.48,cap)
        diamond(g,'#feffed',x,lineY,lane*.32,cap*.65)
      } else if (!held) {
        const gem=box.jewels[+guard],half=gem.width/(2*box.sx),rise=gem.height/box.sy
        // A dim wash underneath each note separates the cut glass from
        // the field while keeping every source pixel completely opaque.
        const washH=Math.min(1.26*rise,lane*.52)
        g.save()
        g.translate(x,y)
        g.scale(half*1.24,washH)
        rect(g,box.halos[+guard],-1,-1,2,2)
        g.restore()
        stampAt(g,box,gem,x,y)
      }
    }
    g.restore()
    feedback(g,box,events,time,settings)
  }
  function dispose() {
    reset()
    visible.length = queued.length = 0
    score = speed = notes = columns = scroll = box = source = layoutID = undefined
    canvas.remove()
    canvas.width = canvas.height = 0
  }
  return {draw,hit,dispose}
}
