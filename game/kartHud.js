// The overhead plan uses the actual course spline. Cache samples once so
// moving the two markers doesn't allocate vectors on every frame.
function course(curve) {
  const points=Array.from({length:360},(_,i)=>curve.getPointAt(i/360))
  const xs=points.map(p=>p.x), zs=points.map(p=>p.z)
  const left=Math.min(...xs), right=Math.max(...xs)
  const top=Math.min(...zs), bottom=Math.max(...zs)
  const scale=Math.min(218/(right-left),159/(bottom-top))
  const xy=points.map(p=>[130+(p.x-(left+right)/2)*scale,101+(p.z-(top+bottom)/2)*scale])
  const path='M'+xy.map(p=>p.map(n=>n.toFixed(1)).join(',')).join('L')+'Z'
  function position(t) {
    const n=(((t||0)%1)+1)%1*360
    const i=Math.floor(n)%360, f=n-Math.floor(n)
    const [x,z]=xy[i], [u,v]=xy[(i+1)%360]
    return 'translate('+(x+(u-x)*f)+' '+(z+(v-z)*f)+') rotate('+(Math.atan2(v-z,u-x)*180/Math.PI+90)+')'
  }
  return {path,position}
}

const fmt=t=>{
  const n=Math.max(0,Math.floor((t||0)*100))
  const pair=x=>String(Math.floor(x)).padStart(2,'0')
  return pair(n/6000)+':'+pair(n/100%60)+'.'+pair(n%100)
}

const drivers=[
  ['Pip','#b1fa36'],['Vex','#ad71ff'],['Sunny','#ffdc33'],['Dash','#ff63aa']
]
const pickups={
  empty:['#a7bcd5',`
    <path d="M32 4 57 18V46L32 60 7 46V18Z" fill="#1a3352" stroke="#94b4d5" stroke-dasharray="6 4"/>
    <path d="M23 24C23 13 42 13 42 24Q42 30 36 33Q32 35 32 39M32 47v1" stroke="#cedeef" stroke-width="6" fill="none"/>`],
  turbo:['#ffb128',`
    <path d="M3 18H35V24H3ZM9 30H29V36H9ZM2 42H28V48H2Z" fill="#ff7127" stroke="none"/>
    <path d="M8 7H25L42 31 25 56H8L23 31Z" fill="#ff7420"/>
    <path d="M28 7H45L61 31 45 56H28L43 31Z" fill="#ffe04b"/>
    <path d="M33 10H43L55 28Z M14 10H23L35 28Z" fill="#fff8c0" stroke="none"/>`],
  shell:['#58f2aa',`
    <path d="M5 40Q8 10 32 9Q56 10 59 40Z" fill="#30d798"/>
    <path d="M22 14 39 13 46 26 35 36 20 31 16 21Z" fill="#087685"/>
    <path d="M6 37 20 31M35 36 35 42M46 26 56 25M16 21 11 19" fill="none"/>
    <path d="M3 39Q32 47 61 39L59 49Q32 59 5 49Z" fill="#ffce47"/>
    <path d="M22 21 33 16 27 22Z" fill="#dcfff5" stroke="none"/>`],
  shield:['#60faff',`
    <path d="M32 3Q44 11 57 11V30Q56 48 32 61Q8 48 7 30V11Q20 11 32 3Z" fill="#4ce9ff"/>
    <path d="M32 11L50 17V29Q49 44 32 52Q15 44 14 29V17Z" fill="#1671ed" stroke="#e2ffff"/>
    <path d="M32 13V50Q17 42 16 29V19Z" fill="#22bcff" stroke="none"/>
    <path d="M20 29 28 37 43 22" fill="none" stroke="white" stroke-width="5"/>`],
  pulse:['#e894ff',`
    <circle cx="32" cy="32" r="22" fill="#9a39fa"/>
    <ellipse cx="32" cy="32" rx="31" ry="12" transform="rotate(-32 32 32)" stroke="#ff94e5" fill="none"/>
    <path d="M33 3 38 24 55 30 39 36 31 57 26 38 9 33 25 27Z" fill="#fff" stroke="#fdb8ff"/>
    <circle cx="52" cy="10" r="4" fill="#fff" stroke="none"/>`],
  mine:['#ff6572',`
    <path d="M26 23 29 4H35L39 23 53 10 59 17 47 29 60 34V41L45 42 51 54H13L19 42 4 41V34L17 29 5 17 11 10Z" fill="#b7d1eb"/>
    <circle cx="32" cy="33" r="20" fill="#473860"/>
    <circle cx="32" cy="33" r="13" fill="#ff385a" stroke="#ffaba8"/>
    <path d="M32 26V34M32 40V41" stroke="white" stroke-width="4"/>
    <path d="M10 49H54L60 58H4Z" fill="#ffad40"/>`]
}

const css=`
:host{position:fixed;inset:0;z-index:2;pointer-events:none;
  --ink:#0b1933;--orange:#ff7020;--gold:#ffdf44;--aqua:#63f6ff;
  --pad:clamp(12px,3.6vmin,54px);color:white;
  font:italic 800 clamp(12px,1.95vmin,28px)/1 "Barlow Condensed",sans-serif;
  text-transform:uppercase;font-variant-numeric:tabular-nums}
:host([hidden]),[hidden]{display:none!important}
*{box-sizing:border-box}
.tile{background:linear-gradient(115deg,#1d3356f5,#071529ef);transform:skew(-10deg);
  border:2px solid #09182d;border-radius:.42em;box-shadow:0 .18em #061424,0 .33em #06142442}
.check{background:repeating-conic-gradient(white 0 25%,#101c31 0 50%) 0 0/.78em .78em}
.yellow{background:linear-gradient(#fff383,#ffc31c 65%,#ff9721);color:var(--ink)}
.pos,.clock,#map,.dial{position:absolute}
.pos,.clock{top:var(--pad)}
.pos{left:calc(var(--pad) + .5em);display:grid;gap:.52em}
.row{display:flex;align-items:center;gap:.62em}
.place{overflow:hidden;gap:0;padding-right:.78em}
.place .check{align-self:stretch;width:1.54em;opacity:.92}
.place b{font:400 4.3em/.94 Bangers,sans-serif;padding:.1em .07em .02em .16em}
.place sup{font-size:1.45em;align-self:flex-start;padding-top:.52em}
.place small{font-size:1.5em;color:#804219;margin-left:auto;padding-left:.3em}
.laps{padding:.36em .88em;margin-left:-.55em;justify-content:space-between;font-size:1.2em;letter-spacing:.045em}
.laps strong{font-size:1.22em;color:var(--gold)}
.clock{right:var(--pad);display:grid;gap:.4em}
.clock .tile{padding:.42em .88em;justify-content:space-between;gap:1em}
.clock .tile:first-child{border-left:.36em solid var(--orange)}
.clock strong{font-size:1.84em;letter-spacing:.03em;min-width:3.9em;text-align:right}
.clock span{font-size:.98em;letter-spacing:.065em;color:#bcd3ee}
.clock .best{margin-right:.5em;padding:.32em .85em}
.clock .best strong{font-size:1.25em;color:var(--gold)}
#pickup{position:absolute;top:var(--pad);left:50%;transform:translateX(-50%);text-align:center}
#slot{padding:.35em .9em .35em .4em;gap:.75em;border-bottom:3px solid var(--accent)}
#slot svg{width:3.55em;height:3.55em;transform:skew(10deg);filter:drop-shadow(0 2px 1px #050921)}
#slot:not(.empty) svg{animation:collect .24s ease-out}
@keyframes collect{from{transform:skew(10deg) rotate(-20deg) scale(1.55)}to{transform:skew(10deg)}}
#slot .item-info{display:grid;gap:.24em;text-align:left;min-width:4.3em}
#slot b{font-size:1.54em;letter-spacing:.04em;color:var(--accent)}
#slot .use{font-size:.98em;letter-spacing:.03em}
#slot kbd{font-size:.84em;margin-right:.4em}
#slot.empty{opacity:.9;font-size:.85em}
#slot.empty .use{color:#dfedf7}
#shieldTime{margin:.52em auto 0;background:#073652ef;border:1.5px solid var(--aqua);
  border-radius:.32em;color:var(--aqua);font-size:1.08em;letter-spacing:.04em;padding:.36em .55em}
#notice{top:78%;padding:.45em 1em;color:white;background:#06152de8;border-radius:.38em;
  font-size:1.26em;letter-spacing:.025em;box-shadow:inset 0 -.16em var(--gold);max-width:44vw}
#map{left:calc(var(--pad) - 1em);bottom:calc(var(--pad) - .68em);
  width:min(32vmin,27vw);filter:drop-shadow(0 2px 4px #02081682)}
.dial{right:calc(var(--pad) - .5em);bottom:var(--pad);width:min(31vmin,28vw);
  filter:drop-shadow(0 3px 4px #0418347a);text-align:center}
.dial svg{display:block;width:100%;overflow:visible}
.dial text{font-family:'Barlow Condensed',sans-serif;font-weight:800;font-style:italic}
.dial .tank{margin:-4% 8% 0;display:flex;padding:.36em .58em;gap:.5em;align-items:center}
.tank span{font-size:.87em;letter-spacing:.045em}
.bar{flex:1;height:.8em;background:#040d20;transform:skew(-7deg);
  mask-image:repeating-linear-gradient(90deg,#000 0 7.8%,transparent 7.8% 9.09%)}
#nitro{height:100%;background:linear-gradient(#c1ffff,#20eafe 60%,#00bcdc);transform-origin:0 0}
.dial.hot #nitro{background:linear-gradient(#fff8a4,#ffc239)}
.dial.hot{filter:drop-shadow(0 0 .7em #ff822c)}
#mode{position:absolute;left:50%;bottom:98%;font:400 2em Bangers;letter-spacing:.055em;
  transform:translateX(-50%) rotate(-6deg);color:var(--gold);-webkit-text-stroke:.16em var(--ink);paint-order:stroke fill}
.center{position:absolute;left:50%;transform:translate(-50%,-50%);text-align:center}
#count{top:36%;font:400 19vmin/1 Bangers,sans-serif;color:var(--gold);
  -webkit-text-stroke:.095em var(--ink);paint-order:stroke fill;text-shadow:0 .055em var(--orange),0 .09em var(--ink)}
#count.pop{animation:punch .38s ease-out}
@keyframes punch{from{transform:translate(-50%,-50%) scale(1.28);opacity:.2}to{transform:translate(-50%,-50%);opacity:1}}
#wait{top:35%;width:max-content;max-width:94vw}
.title{font:400 min(9vmin,11vw)/1 Bangers,sans-serif;letter-spacing:.045em;transform:rotate(-4deg);
  text-shadow:0 .06em var(--orange),0 .1em var(--ink);-webkit-text-stroke:.14em var(--ink);paint-order:stroke fill}
.title em{color:var(--gold);font-style:normal}
#wait .tile{font-size:1.3em;justify-content:center;width:fit-content;margin:.85em auto 0;padding:.39em .95em;letter-spacing:.035em}
kbd{font:800 .83em/1 Barlow,sans-serif;min-width:1.7em;display:inline-block;text-align:center;
  background:#edf8ff;color:var(--ink);padding:.28em .4em;border-radius:.26em;box-shadow:0 .13em #99a9bc}
#hints{bottom:var(--pad);transform:translateX(-50%);max-width:45vw;
  display:flex;flex-wrap:wrap;justify-content:center;gap:.55em .99em;padding:.65em 1em;
  background:#07152ce8;border-radius:.45em;font-size:.96em}
#hints span{white-space:nowrap}
#hints kbd{margin-right:.44em}
#result{position:absolute;inset:0;display:grid;place-content:center;background:radial-gradient(#13233c42,#030c21ce)}
.card{width:min(64vmin,86vw);text-align:center;border-radius:.85em;overflow:hidden;
  background:linear-gradient(125deg,#24496d,#09182e 82%);border:.22em solid var(--ink);box-shadow:0 .6em #06142768}
.card .check{height:1.44em;background-size:1.44em 1.44em}
.card .track{color:var(--gold);font-size:1.12em;letter-spacing:.22em;margin:1.3em 0 .7em}
.card .title{font-size:min(8.8vmin,11vw)}
.stats{display:flex;justify-content:space-evenly;margin:2em 0 1.55em;color:#b6d2e6;letter-spacing:.06em}
.stats b{display:block;color:white;letter-spacing:.02em;font-size:2em;margin-top:.2em}
.replay{padding:.82em;font-size:1.4em;justify-content:center}
#rush{position:absolute;inset:0;overflow:hidden;background:radial-gradient(ellipse at center,transparent 48%,#ff922331);
  mask-image:radial-gradient(ellipse at center,transparent 42%,black 89%)}
#rush i{position:absolute;top:50%;left:50%;height:var(--width);width:80vmax;transform-origin:left;
  background:linear-gradient(90deg,transparent 0 20%,#fffbc395 50%,transparent 85%);
  transform:rotate(var(--angle));animation:streak .46s linear infinite;animation-delay:var(--delay)}
@keyframes streak{from{transform:rotate(var(--angle)) scaleX(.37)}to{transform:rotate(var(--angle)) scaleX(1.45)}}
@media(prefers-reduced-motion:reduce){#rush i,#count.pop,#slot:not(.empty) svg{animation:none}}
@media(max-width:620px){#hints{max-width:55vw;font-size:.8em}#map,.dial{width:24vw}.dial .tank{font-size:.78em}}
@media(max-width:460px){.pos,.clock,#pickup{font-size:2.45vw}}
`

export function createKartHud(state,curve) {
  const track=course(curve)
  const host=document.createElement('div')
  host.hidden=true
  const root=host.attachShadow({mode:'open'})
  root.innerHTML=`<style>${css}</style>
    <div id="rush" hidden>${Array.from({length:42},(_,i)=>`<i style="--angle:${i*137.51}deg;--delay:-${i*.167}s;--width:${1+i%4}px"></i>`).join('')}</div>
    <div class="pos">
      <div class="tile place yellow row"><i class="check"></i><b id="rank"></b><sup id="suffix"></sup><small id="racers"></small></div>
      <div class="tile laps row">Lap <strong id="lap"></strong></div>
    </div>
    <div class="clock">
      <div class="tile row"><span>Time</span><strong id="time"></strong></div>
      <div class="tile row best"><span>Best lap</span><strong id="best"></strong></div>
    </div>
    <div id="pickup" hidden>
      <div id="slot" class="tile row">
        <svg viewBox="0 0 64 64" stroke="#09172d" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
          ${Object.entries(pickups).map(([name,[,art]])=>`<g id="art-${name}">${art}</g>`).join('')}
        </svg>
        <div class="item-info"><b id="itemName"></b><span class="use"><kbd data-key="item"></kbd><span id="useText"></span></span></div>
      </div>
      <div id="shieldTime" hidden></div>
    </div>
    <div class="center" id="notice" role="status" hidden></div>
    <svg id="map" viewBox="0 0 260 202" aria-label="Course map">
      <g fill="none" stroke-linejoin="round">
        <path d="${track.path}" stroke="#06182c" stroke-width="17"/>
        <path d="${track.path}" stroke="#f4f7fc" stroke-width="10"/>
        <path d="${track.path}" stroke="#adcfdf" stroke-dasharray="6 4" stroke-width="2"/>
      </g>
      <g transform="${track.position(0)}"><path d="M-9 -4H9V4H-9Z" fill="#091222"/><path d="M-8 -2H8M-4 2H8" stroke="white" stroke-width="3.5" stroke-dasharray="4 4"/></g>
      ${drivers.map(([name,paint],i)=>`<circle id="cpu${i+2}" r="7" stroke="#06182c" stroke-width="2.6" fill="${paint}"><title>${name}</title></circle>`).join('')}
      <circle id="peer" r="9" fill="#63f6ff" stroke="#07182c" stroke-width="3"/>
      <path id="player" stroke-linejoin="round" d="M0 -14L12 11 0 7 -12 11Z" fill="#ff8114" stroke="#08172d" stroke-width="3"/>
    </svg>
    <div class="dial" id="dial">
      <div id="mode"></div>
      <svg viewBox="0 0 230 168">
        <defs><linearGradient id="g"><stop stop-color="#fff381"/><stop offset=".67" stop-color="#ffab12"/><stop offset="1" stop-color="#ff561c"/></linearGradient></defs>
        <path d="M26 158A101 101 0 1 1 204 158Z" fill="#09172de8" stroke="#071931" stroke-width="4"/>
        <g stroke-linecap="round" fill="none" stroke-width="11">
          <path d="M28 142A92 92 0 1 1 202 142" stroke="#3d536b"/>
          <path id="gauge" d="M28 142A92 92 0 1 1 202 142" stroke="url(#g)" pathLength="260" stroke-dasharray="0 260"/>
        </g>
        ${Array.from({length:23},(_,i)=>`<path transform="rotate(${i*9.9-108.9} 115 112)" d="M115 32v${i%2?5:10}" stroke="${i>17?'#ff895e':'#cde8ff'}" stroke-width="2.4"/>`).join('')}
        <text id="speed" x="112" y="124" text-anchor="middle" fill="white" font-size="88"></text>
        <text x="115" y="148" text-anchor="middle" fill="#bdddf2" font-size="18" letter-spacing="3">KM/H</text>
      </svg>
      <div class="tank tile"><span>Nitro</span><div class="bar"><div id="nitro"></div></div></div>
    </div>
    <div id="count" class="center" hidden></div>
    <div id="wait" class="center">
      <div class="title">Sunbreak <em>GP</em></div>
      <div class="tile row"><kbd data-key="go"></kbd><span id="ready"></span></div>
    </div>
    <div id="hints" class="center">${['Steer','Brake','Drift','Jump','Boost','Reset'].map(key=>`<span><kbd data-key="${key}"></kbd>${key}</span>`).join('')}</div>
    <div id="result" hidden><div class="card">
      <div class="check"></div><div class="track">Sunbreak GP</div>
      <div id="title" class="title"></div>
      <div class="stats"><span>Race time<b id="final"></b></span><span>Best lap<b id="record"></b></span></div>
      <div class="replay row yellow"><kbd data-key="again"></kbd>Rematch</div>
    </div></div>`
  document.body.append(host)
  const ui=Object.fromEntries([...root.querySelectorAll('[id]')].map(el=>[el.id,el]))
  const keys=root.querySelectorAll('[data-key]')
  const set=(el,value)=>{if (el.textContent!==String(value)) el.textContent=value}
  const show=(el,on)=>{if(el.hidden===!!on) el.hidden=!on}
  let pad,lastItem
  function update(d) {
    const visible=!state.paused && !state.settingsOpen && (state.locked || state.gamepad)
    show(host,visible)
    if(!visible) return
    if(pad!==!!state.gamepad) {
      pad=!!state.gamepad
      const labels=pad ? {go:'RT',Steer:'LS',Brake:'LT',Drift:'A',Jump:'LB',Boost:'X',Reset:'Y',again:'A',item:'RB'}
        : {go:'W',Steer:'A/D',Brake:'S',Drift:'Space',Jump:'Q',Boost:'Shift',Reset:'R',again:'Enter',item:'E'}
      for(const key of keys) set(key,labels[key.dataset.key])
    }
    const best=d.best==null?'--:--.--':fmt(d.best)
    show(ui.result,d.finished)
    show(ui.wait,d.waiting && !d.finished)
    show(ui.hints,d.waiting && !d.finished)
    show(ui.rush,d.boost && !d.finished)
    show(ui.dial,!d.finished)
    show(ui.map,!d.finished)
    show(ui.pickup,!d.finished && !d.waiting)
    show(ui.notice,!d.finished && !d.waiting && d.notice)
    set(ui.notice,d.notice||'')
    const item=Object.hasOwn(pickups,d.item) ? d.item : 'empty'
    if (item!==lastItem) {
      lastItem=item
      for(const name in pickups) ui['art-'+name].style.display=name===item?'':'none'
      ui.slot.style.setProperty('--accent',pickups[item][0])
      ui.slot.classList.toggle('empty',item==='empty')
      set(ui.itemName,item)
    }
    set(ui.useText,item==='empty'?'Use item':item==='shell'?(pad?'Front · B Back':'Front · F Back'):'Use')
    show(ui.shieldTime,d.shield>0)
    if(d.shield>0) set(ui.shieldTime,'Shield · '+(Math.ceil(d.shield*10)/10).toFixed(1)+'s')
    if(d.finished) {
      const driver=drivers[d.winner-2]
      set(ui.title,d.winner===state.self.slot ? 'Victory!' : driver ? driver[0]+' wins!' : 'Race complete')
      set(ui.final,fmt(d.time))
      set(ui.record,best)
    }
    show(ui.wait.querySelector('kbd'),!d.ready)
    set(ui.ready,d.ready?'Ready · Waiting for rival':'Ready up')
    const countdown=!d.waiting && !d.finished && d.countdown>-.85
    show(ui.count,countdown)
    const n=d.countdown>0?String(Math.ceil(d.countdown)):'Go!'
    if(countdown && n!==ui.count.textContent) {
      set(ui.count,n)
      ui.count.classList.remove('pop')
      void ui.count.offsetWidth
      ui.count.classList.add('pop')
    }
    set(ui.rank,d.rank)
    set(ui.suffix,['','st','nd','rd'][d.rank]||'th')
    set(ui.racers,'/ '+d.racers)
    set(ui.lap,Math.max(1,Math.min(d.laps,d.lap))+' / '+d.laps)
    set(ui.time,fmt(d.time))
    set(ui.best,best)
    if(d.finished)return
    const speed=Math.round(Math.max(0,d.speed))
    set(ui.speed,speed)
    ui.gauge.setAttribute('stroke-dasharray',Math.min(260,speed)+' 260')
    ui.nitro.style.transform='scaleX('+Math.min(1,Math.max(0,d.nitro))+')'
    ui.dial.classList.toggle('hot',!!d.boost)
    set(ui.mode,d.boost?'Boost!':d.drift?'Drift':'')
    ui.player.setAttribute('transform',track.position(d.progress))
    for(let slot=2;slot<=5;slot++){
      const bot=d.bots?.find(b=>b.slot===slot)
      const marker=ui['cpu'+slot]
      marker.style.display=bot?'':'none'
      if(bot) marker.setAttribute('transform',track.position(bot.progress))
    }
    ui.peer.style.display=d.peerProgress==null?'none':''
    if(d.peerProgress!=null) ui.peer.setAttribute('transform',track.position(d.peerProgress))
  }
  return {update,dispose:()=>host.remove()}
}
