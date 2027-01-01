// Keyboard modifiers are separate from chart lanes, including the central
// bell in five and seven keys. Never swallow an assigned note for an art.
const base=['Space','KeyZ','KeyX','Period','Slash']
const reserve=['ShiftLeft','ShiftRight','KeyC','KeyV','KeyB','KeyN','Comma','KeyM',
  'Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0']
const dpad=[14,12,15,13]
export const names=['Ghost Note','Cold Fingers','Overclock','Riposte']
const shift=code=>code==='ShiftLeft'||code==='ShiftRight'

export function bindArts(settings,controls,save,countForBook=()=>4){
  const lanes=()=>settings.bindings[countForBook()]
  const allowed=(code,index=0)=>(controls.assignable(code)||(index===0&&shift(code)))&&!lanes().includes(code)
  function keys(count=countForBook()){
    const src=count===4?settings.artsKeys:settings.artsByWidth?.[count]
    const taken=new Set(settings.bindings[count])
    const out=base.map((code,i)=>{
      const key=Array.isArray(src)&&(controls.assignable(src[i])||(i===0&&shift(src[i])))?src[i]:code
      if(taken.has(key))return null
      taken.add(key)
      return key
    })
    // Prefer preserving a later explicit assignment over a replacement
    // chosen for an earlier conflict.
    return out.map((code,i)=>{
      if(code)return code
      const free=[base[i],...reserve].find(k=>!taken.has(k)&&(!shift(k)||i===0))
      taken.add(free)
      return free
    })
  }
  function remap(index,code){
    if(!Number.isInteger(index)||index<0||index>4||!allowed(code,index))return false
    const value=keys()
    if(value.some((key,i)=>key===code&&i!==index))return false
    value[index]=code
    const count=countForBook()
    if(count===4)settings.artsKeys=value
    else settings.artsByWidth={...settings.artsByWidth,[count]:value}
    save()
    return true
  }
  function resetKeys(){
    const count=countForBook()
    if(count===4)delete settings.artsKeys
    else if(settings.artsByWidth)delete settings.artsByWidth[count]
    save()
  }
  function labels(count){
    return keys(count).map(k=>shift(k)?(k==='ShiftLeft'?'L Shift':'R Shift'):controls.legend(k))
  }
  return {keys,allowed,remap,resetKeys,labels}
}

export function createArts(ctx,root,s,claims,bell){
  const {state,modules}=ctx
  const settings=state.settings.haven
  let width=4
  const controls=bindArts(settings,modules['haven/settings.js'],()=>ctx.save(),()=>width)
  const hud=modules['haven/artsHud.js'].createArtsHud(ctx,root)
  const editable=()=>['dunlin','mill','tavern'].includes(s.journey?.zone)
  let owner
  const book=modules['haven/artsBook.js'].createArtsBook(ctx,root,{
    ...controls,save:async (mask,relic)=>{
      if(owner!==s.activeKeeper?.id||!editable()||state.paused)throw Error('Return to Dunlin and reopen Arts.')
      await claims.equip(mask,relic)
    }
  })
  function open(){
    if(claims.restoring)return ctx.toast('Checking keeper register…')
    const {skillPoints:points,name}=claims.progress
    owner=s.activeKeeper?.id
    width=s.phase==='ready'&&s.selected?.keys===5?5:4
    book.open({mask:claims.arts,relic:claims.relic,owned:claims.owned,points,name,editable:editable(),
      bindingsHelp:width===5?'Editing 5K shortcuts. The center bell uses its own key.':
        'Editing 4K shortcuts. Choose 5K at the Bellhart to adjust its keys separately.'})
  }
  let modifier=false,padHeld=false,notice='',expires=0
  let codes=[],labels=[],part
  function reset(){modifier=padHeld=false;expires=0;part=null}
  function prepare(){
    if(part!==s.plan){
      part=s.plan
      codes=controls.keys(part.chart.keys)
      labels=controls.labels(part.chart.keys)
    }
  }
  function listening(){
    return (s.phase==='intro'||s.phase==='playing')&&!state.paused&&!s.ending&&!s.frozen&&s.plan?.arts&&!s.plan.replay&&s.judge?.cast
  }
  function use(slot,stamp){
    const ms=s.audio.position(stamp)-settings.audioOffset-settings.inputOffset
    if(ms<0||ms>=s.impact)return
    let message
    if(!(s.plan.arts&(1<<slot)))message='Art unequipped'
    else if(s.judge.cast(slot,ms)){
      bell.play('copper',{gain:.33*settings.effects,rate:[1.41,1.19,1.68,.89][slot],pan:.21})
      message=names[slot]
    }else message=s.judge.artsAt(ms).until>ms?'Art in use':'Need 40 SP'
    expires=ms+920
    notice=message
  }
  function key(e,down){
    if(!down&&e.code===codes[0])modifier=false
    if(!listening())return false
    prepare()
    if(e.code===codes[0]){
      modifier=down
      return true
    }
    if(!modifier||!down)return false
    const slot=codes.indexOf(e.code)-1
    if(slot<0)return false
    if(!e.repeat)use(slot,e.timeStamp)
    return true
  }
  function pad(buttons,prev){
    if(!listening())return
    padHeld=!!buttons[3]
    if(!padHeld)return
    for(const [i,k] of dpad.entries())if(buttons[k]&&!prev[k])use(i,performance.now())
  }
  function frame(time,visible){
    if(book.isOpen&&s.activeKeeper?.id!==owner)book.close()
    if(!visible||!s.judge?.artsAt||!s.plan?.arts)return hud.draw(null)
    prepare()
    const status=s.judge.artsAt(time)
    hud.draw({...status,time,keys:labels,pad:state.gamepad,modifier:modifier||padHeld,
      notice:time<expires&&time>=0?notice:'',reduceMotion:settings.reduceMotion,reduceFlashes:settings.reduceFlashes})
    if(status.active>=0)return {...status,time}
  }
  function report(){
    const casts=s.judge?.casts
    if(!casts?.length)return
    const {ghosts,bonus}=s.judge.artsAt(s.until)
    return {names:casts.map(c=>names[c.slot]),ghosts,bonus}
  }
  return {open,book,reset,key,pad,releasePad(){padHeld=false},frame,report,dispose(){book.dispose();hud.dispose()}}
}
