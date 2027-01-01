// The Dredger is caught by the wheel, not guarding it. The rising
// barley only appears after a clean finish. An observer never earns it.
export function createDrumQuest({saved,onSave,qualify,onAction}={}){
  const read=key=>saved?.version===1 && saved[key]===true
  const s={version:1,entered:read('entered'),heard:read('heard'),tried:read('tried'),
    tandem:read('tandem'),freed:read('freed'),crossing:read('freed')&&read('crossing')}
  const snapshot=()=>({...s})
  const released=()=>s.freed||s.tandem
  // Earlier books marked 'heard' even when the player had only inspected
  // the bent tooth. The call comes from the mill after the chain falls.
  s.call=released()&&s.heard&&read('call')
  const save=()=>onSave?.(snapshot())
  const duel={id:'duel',label:'Meet the Dredger.'}
  const leave={id:'go',label:'Step away.'}
  let dialogue=null
  function close(){dialogue=null;return null}
  function page(text,...choices){
    return dialogue={id:'dredger',speaker:'The Dredger',role:'The Chain Drum',text,choices}
  }
  function talk(id){
    if(id!=='dredger')return close()
    return page(released()?'The old fish turns broadside and offers the empty groove in its armour. A little farther out, the drum is turning.':
      'The drum kicks. A great ivory fish, older than the stonework, kicks with it. Every time it tries to rise, a chain pulls it under.',
      duel,{id:'listen',label:released()?'Listen through the wheel.':'Follow the chain.'},leave)
  }
  function choose(id){
    if(!dialogue?.choices.some(c=>c.id===id))return dialogue
    close()
    if(id==='listen'){
      s.heard=true
      if(released()){
        s.call=true
        onAction?.('boarding','listen')
      }
      save()
      const voice=s.crossing?'“Tavi, I’m going to throw you the line now.” A white grain sticks to the wet glass. The mill knocks out a boarding call. Tap, rest, tap, tap.':
        'A woman counts the strokes, one behind. “Again! We nearly had it.” The boarding call comes through the glass under your hand. Tap, rest, tap, tap.'
      return page(released()?voice:'A single tooth is bent around the chain. When the water goes still you can see right through to the mill. Wait for the brass to come back. Hit the tooth.',
        duel,{id:'still',label:'Rehearse the quiet passage.'},leave)
    }
    if(id==='duel')onAction?.('duel',{id:'dredger'})
    if(id==='still')onAction?.('practice',{id:'dredger',phrase:7})
    return null
  }
  function encounter(result,registered=false){
    if(result?.chart?.id!=='dredger'||result.duet?.pending||(result.duet&&result.duet.verified!==true))return false
    const record=qualify(result)
    if(!record)return false
    const {duet,stats}=result,team=duet?.verified===true
    const won=stats.hp>0&&(team?duet.victory===true:record.clears>0)
    const before=snapshot()
    s.tried=true
    if(won){
      if(!registered){
        s.freed=true
        s.crossing||=team?stats.fullCombo&&duet.personal?.fullCombo===true&&duet.partner?.fullCombo===true:record.fullComboClear
      }else if(team)s.tandem=true
    }
    if(Object.keys(s).every(k=>s[k]===before[k]))return false
    close()
    save()
    return true
  }
  return {npcs:()=>[],snapshot,encounter,close,talk,choose,
    enter(){if(!s.entered){s.entered=true;save()}},
    get dialogue(){return dialogue},
    get liberated(){return released()},
    get brood(){return s.crossing},
    get objective(){return s.call?'Carry the boarding call south to the lift and up to Dunlin.':
      released()?'Return to the wheel. Listen for the miller.':
      'Walk north to the chain. Strike the bent tooth on the final chord.'},
    journal(){
      if(!s.entered&&!released())return []
      const rows=[{id:'drum',title:'A tooth out of true',complete:released(),text:released()?
        'The chain fell away. The great fish slipped past me so close I could have put a hand on its back. Up in the shaft, a second wheel began to turn.':
        s.tried?'The fish surfaced for air between two calls of the horns. I can rehearse that passage at the chain.':
        'A bronze tooth holds the chain against a living thing. It takes all my strength just to lift a link.'}]
      if(s.crossing)rows.push({id:'drum-sun',title:'Sun in the millrace',complete:true,
        text:'For one turn of the drum I could see the mill. The water ran uphill through a field of barley. A woman held a long rope ready to cast.'})
      return rows
    },
    inventory:()=>s.freed?[{id:'drum-tooth',name:'A tooth of bronze',
      text:'A broken tooth from the chain drum. Both faces are polished smooth. At some point the wheel must have turned the other way.'}]:[]}
}
