// The original nickname keys always belong to guests. Only local decisions
// live on this device. Restore campaign milestones from the authenticated
// keeper record before checking the prerequisites of later story branches.
export function createChapters(session,name,mastery,storage=()=>localStorage) {
  const journey=session.journey??={}
  const cache=journey.books??=new Map()
  const view=session.chapterView={}
  let owner,facts
  function bind(character) {
    // A replaced view may finish a request after the new one took over.
    if(session.chapterView!==view)return
    if(character && (!character.id || !Number.isSafeInteger(character.revision) || character.revision<1))return
    const id=character?.id?'keeper:'+character.id:'guest:'+name
    const switched=owner!==id
    if (!switched && (!character || session.activeKeeper.revision>=character.revision)) return
    owner=id
    // Keep the newest server snapshot across a hot install even when the
    // revision changed only codex details and the open journal can stay put.
    session.activeKeeper=character??null
    const next=character?{
      story:mastery.storyFacts(character.enemies?.bellhart),
      latch:mastery.storyFacts(character.enemies?.windray),
      drum:mastery.storyFacts(character.enemies?.dredger)
    }:null
    const changed=switched || Object.keys(next??{}).some(k=>facts[k].freed!==next[k].freed ||
      facts[k].crossing!==next[k].crossing)
    facts=next
    if(changed)return switched?'switch':'progress'
  }
  if(!bind(session.activeKeeper))bind(null)
  function chapter(id) {
    const registered=!!facts,story=registered&&Object.hasOwn(facts,id)
    const key=registered?'haven.keeper.1.'+owner.slice(7)+'.'+id:'haven.'+id+'.1.'+name
    let record=cache.get(key)
    if(!record){
      // Carry unsaved guest data through a hot install of this module.
      record={value:registered?null:journey[id],owner}
      if(!record.value)try{record.value=JSON.parse(storage().getItem(key))}
      catch {record.failed=true}
      cache.set(key,record)
    }
    const value=record.value
    const saved=story?{...(value?.version===1?value:{}),version:1,...facts[id]}:value
    return {saved,onSave(snapshot){
      if(story){
        const {freed,crossing,...local}=snapshot
        record.value=local
      }else record.value=snapshot
      try{storage().setItem(key,JSON.stringify(record.value));record.failed=false}
      catch {record.failed=true}
    }}
  }
  function encounter(town,result) {
    if(session.chapterView!==view || result?.chapterOwner!==owner)return false
    return town.encounter(result,!!facts)
  }
  return {chapter,encounter,bind,
    get owner(){return owner},
    get registered(){return !!facts},
    get saved(){return ![...cache.values()].some(r=>r.owner===owner&&r.failed)}
  }
}
