// node tools/haven/dunlinViews.js --portraits
// Copy the live actors' unlit texels before camera projection. Each 3× sheet
// repeats native pixels exactly so a dropped stitch or a stray outline shows.
import {mkdir,writeFile} from 'node:fs/promises'

export async function capturePortraits(page,dir,atlas) {
  await mkdir(dir,{recursive:true})
  const sheets=await page.evaluate(atlas=>{
    const {stage:{scene,camera},people,actors}=window.demo
    const position=camera.position.clone(),rotation=camera.quaternion.clone()
    camera.position.set(0,1,5)
    camera.rotation.set(0,0,0)
    const cast=[
      ['@keeper','Keeper','idle'],['@partner','Partner','idle'],['tavi','Tavi','sit'],
      ['dessa','Dessa','chisel'],['pilot','Inga','wave'],['cook','Hob','tap'],
      ['passenger','Linn','fold'],['trader','Bram','work'],['fishmonger','Sella','offer'],
      ['potter','Perrin','listen'],['orro','Orro','work'],['villager','Mile','work'],
      ['eda','Eda','offer'],['finch','Finch','idle'],['dyer','Sivi','idle'],['dog','Kettle','sniff']
    ]
    function surface(width,height) {
      const c=document.createElement('canvas')
      c.width=width;c.height=height
      const g=c.getContext('2d')
      g.imageSmoothingEnabled=false
      return g
    }
    // Keep every silhouette, including isolated sparks and equipment. Derive
    // the foot anchor from the plane rather than reimplementing the rig.
    function findFace({data,width,height},role,frame) {
      const {palette,frames}=atlas[role]
      const colors=Object.fromEntries(Object.entries(palette).map(([key,value])=>[key,parseInt(value.slice(1),16)]))
      // Match the central face to the exact atlas colors, allowing the rig's
      // whole-pixel head movement. Keep the scarf and shoulder occlusion out.
      const pixels=[]
      for(let v=8;v<23;v++)for(let u=9;u<24;u++){
        const color=colors[frames[frame][v][u]]
        if(color!==undefined)pixels.push([u-16,v-20,color])
      }
      if(pixels.length<60)throw Error('Sparse face '+role+'/'+frame)
      for(let y=12;y<height-2;y++)for(let x=7;x<width-7;x++){
        if(pixels.every(([dx,dy,c])=>{
          const j=((y+dy)*width+x+dx)*4
          return data[j+3]===255&&((data[j]<<16)|(data[j+1]<<8)|data[j+2])===c
        }))return {x,y}
      }
      return null
    }
    function faceCell(name,role,frame) {
      const {data,width,height}=scene.getObjectByName(name).material.map.image
      const center=findFace({data,width,height},role,frame)
      if(!center)return null
      const g=surface(32,32)
      const source=new Uint8ClampedArray(data.buffer,data.byteOffset,data.byteLength)
      g.putImageData(new ImageData(source,width,height),16-center.x,20-center.y)
      return {image:g.canvas,base:30}
    }
    function capture(name,role,frame) {
      const mesh=scene.getObjectByName(name)
      if(!mesh?.visible)throw Error('Missing live actor '+name)
      const texture=mesh.material.map
      const {data,width,height}=texture.image
      if(role&&!findFace(texture.image,role,frame))throw Error('Inspect face pixels for '+role+'/'+frame)
      const plane=mesh.geometry
      plane.computeBoundingBox()
      const {min,max}=plane.boundingBox
      const y=Math.round(max.y*height/(max.y-min.y))
      let l=width,r=-1,t=height,b=-1
      for(let j=0;j<height;j++)for(let i=0;i<width;i++){
        if(!data[(j*width+i)*4+3])continue
        l=Math.min(l,i);r=Math.max(r,i);t=Math.min(t,j);b=Math.max(b,j)
      }
      if(l>r || t>b)throw Error('Empty actor '+name)
      if(l===0||t===0||r===width-1||b===height-1)throw Error('Check texture edges for '+name)
      const g=surface(1+r-l,1+b-t)
      const rgba=new Uint8ClampedArray(data.buffer,data.byteOffset,data.byteLength)
      g.putImageData(new ImageData(rgba,width,height),-l,-t)
      return {image:g.canvas,base:y-t}
    }
    // Bitmap lettering keeps the same grid on every operating system.
    const letters={
      A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[14,17,16,16,16,17,14],
      D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],
      G:[14,17,16,23,17,17,14],H:[17,17,17,31,17,17,17],I:[14,4,4,4,4,4,14],
      J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],
      M:[17,27,21,21,17,17,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],
      P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],
      S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],
      V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],X:[17,17,10,4,10,17,17],
      Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31]
    }
    function caption(g,text,x,y,color){
      g.fillStyle=color
      x=Math.round(x)-text.length*3
      for(const key of text.toUpperCase()){
        letters[key].forEach((row,j)=>{
          for(let i=0;i<5;i++)if(row&(16>>i))g.fillRect(x+i,y+j,1,1)
        })
        x+=6
      }
    }
    const out={}
    function save(name,g) {
      const c=g.canvas
      const large=surface(3*c.width,3*c.height)
      large.drawImage(c,0,0,3*c.width,3*c.height)
      out[name]=c.toDataURL().split(',')[1]
      out[name+'-3x']=large.canvas.toDataURL().split(',')[1]
    }
    function board(name,headers,rows) {
      const frames=rows.flatMap(r=>r.frames)
      const cell=Math.max(48,...frames.map(f=>f.image.width+12))
      const base=Math.max(...frames.map(f=>f.base))+7
      const stride=base+Math.max(...frames.map(f=>f.image.height-f.base))+7
      const left=68
      const g=surface(left+headers.length*cell,24+stride*rows.length)
      const w=g.canvas.width
      g.fillStyle='#282833';g.fillRect(0,0,w,g.canvas.height)
      headers.forEach((label,i)=>caption(g,label,left+(i+.5)*cell,9,'#f7d793'))
      rows.forEach(({label,frames},j)=>{
        const y=24+stride*j
        g.fillStyle=j%2?'#666475':'#726f7f'
        g.fillRect(left,y,w-left,stride)
        caption(g,label,left*.5,y+Math.floor(stride*.5)-4,'#ece6db')
        frames.forEach(({image,base:b},i)=>{
          g.drawImage(image,left+cell*i+Math.floor((cell-image.width)/2),y+base-b)
        })
      })
      save(name,g)
    }
    const rows=cast.map(([,label])=>({label,frames:[]}))
    const blinks=cast.filter(([id])=>id!=='dog').map(([id,label])=>({id,label,frames:[]}))
    for(let dir=0;dir<6;dir++) {
      const acting=dir===5
      const batch=cast.map(([id,,action])=>({id,x:0,z:0,yaw:(acting?1:dir)*Math.PI/4,
        action:acting?action:'idle',speed:acting&&id.startsWith('@')?5.2:0}))
      people.update(.09,1+dir*.24,{player:batch[0],partner:batch[1],npcs:batch.slice(2),reduceMotion:!acting})
      const frame=['front','quarter','side','turn','back'][dir]
      batch.forEach(({id},i)=>{
        const role=acting||id==='dog'?null:id.replace('@','')
        rows[i].frames.push(capture('Dunlin · '+id,role,frame))
        if(role&&dir<3)blinks[i].frames.push(faceCell('Dunlin · '+id,role,frame))
      })
    }
    const columns=Math.ceil(rows.length/2)
    for(let group=0;group<2;group++){
      board(group?'wick':'crossing',['Front','Quarter','Profile','Turn','Back','Action'],rows.slice(group*columns,(group+1)*columns))
    }
    // A compact reference for checking proportions and palette overlaps.
    for(const [i,role] of cast.entries()) {
      if(rows[i].frames[0].image.height<50&&role[0]!=='dog')throw Error('Incomplete actor '+role[0])
    }
    const width=columns*74
    const roster=surface(width,2*104)
    roster.fillStyle='#6b6878';roster.fillRect(0,0,width,208)
    roster.fillStyle='#292739'
    for(const y of [86,190])roster.fillRect(0,y,width,18)
    rows.forEach(({frames,label},i)=>{
      const {image,base}=frames[1]
      const x=(i%columns)*74+37,y=Math.floor(i/columns)*104
      roster.drawImage(image,x-Math.floor(image.width/2),y+79-base)
      caption(roster,label,x,y+92,'#fff1cb')
    })
    save('roster',roster)
    // Exercise actual conversations including the tavern and mill IDs.
    // A sign opened after a person must never inherit that person's face.
    const {ctx,quest,modules}=window.demo
    const root=document.createElement('div')
    root.className='rh-root'
    document.body.append(root)
    const story={dialogue:null}
    const hud=modules['haven/dunlinHud.js'].createDunlinHud(ctx,root,story,{})
    hud.visible(true)
    const canvas=root.querySelector('.rh-speaker')
    const faces=surface(7*48,2*48)
    faces.fillStyle='#605962';faces.fillRect(0,0,faces.canvas.width,faces.canvas.height)
    function speak(id){
      story.dialogue=quest.talk(id)??{id,choices:[]}
      hud.drawDialog()
    }
    cast.slice(2).forEach(([id],i)=>{
      speak(id)
      if(canvas.hidden||canvas.dataset.sitter!==id)throw Error('Missing speaker '+id)
      const pixels=canvas.getContext('2d').getImageData(0,0,40,40)
      if(id!=='dog'&&!findFace(pixels,id,'quarter'))throw Error('Wrong portrait '+id)
      faces.drawImage(canvas,4+i%7*48,4+Math.floor(i/7)*48)
    })
    for(const [id,role] of [['hooks','cook'],['miller','villager'],['wheel',null],['tower',null]]){
      speak(id)
      if((canvas.hidden?null:canvas.dataset.sitter)!==role)throw Error('Wrong resident in '+id)
    }
    quest.close()
    hud.dispose()
    root.remove()
    save('speakers',faces)
    // Each actor has a different blink interval. Sample real updates until
    // every character has blinked in each view with a visible eye.
    for(const [dir,frame] of ['blinkFront','blinkQuarter','blinkSide'].entries()){
      const batch=blinks.map(({id})=>({id,x:0,z:0,yaw:dir*Math.PI/4}))
      const pending=new Set(blinks)
      for(let i=0;i<135&&pending.size;i++){
        people.update(.05,9+dir*7+i*.05,{player:batch[0],partner:batch[1],npcs:batch.slice(2)})
        for(const row of pending) {
          const cel=faceCell('Dunlin · '+row.id,row.id.replace('@',''),frame)
          if(!cel)continue
          row.frames.splice(dir*2+1,0,cel)
          pending.delete(row)
        }
      }
      if(pending.size)throw Error('Missing '+frame+' in '+[...pending].map(p=>p.id).join(', '))
    }
    board('blinks',['Front','Blink','Quarter','Blink','Profile','Blink'],blinks)
    const weapons=['longsword','hammer','daggers']
    const fighters=[],wild=[]
    for(const weapon of weapons) {
      actors.reset()
      const team=['Keeper','Partner','Bellhart'].map(label=>({label,frames:[]}))
      const view={phase:'playing',weapon,partnerWeapon:weapon,peer:true}
      const tick=(n,pose={})=>{
        for(let i=0;i<n;i++)actors.update(1/60,(++clock)/60,{...view,...pose})
        for(const row of team){
          const f=row.frames.length===1?'side':row.frames.length===3?'braced':null
          const role=f&&row.label!=='Bellhart'?row.label.toLowerCase():null
          row.frames.push(capture(row.label,role,f))
        }
      }
      let clock=0
      tick(1,{stance:.2})
      tick(30)
      tick(5,{upcoming:{inMs:15,lane:0}})
      for(const remote of [false,true])actors.strike({remote,lane:0,grade:'perfect'})
      tick(7)
      tick(11)
      for(const remote of [false,true])actors.strike({remote,lane:1,grade:'perfect',defense:true})
      tick(6)
      for(const [i,actor] of team.entries()){
        if(i===2){if(weapon===weapons[0])wild.push(actor);continue}
        fighters.push({label:weapon[0].toUpperCase()+weapon.slice(1),frames:actor.frames})
      }
    }
    const headings=['Draw','Stance','Lead','Strike','Recover','Defend']
    board('keeper',headings,fighters.filter((_,i)=>i%2===0))
    board('partner',headings,fighters.filter((_,i)=>i%2===1))
    board('bellhart',headings,wild)
    actors.reset()
    people.update(0,0,{})
    camera.position.copy(position);camera.quaternion.copy(rotation);camera.updateMatrixWorld()
    return out
  },atlas)
  for(const [name,png] of Object.entries(sheets))await writeFile(dir+'/'+name+'.png',Buffer.from(png,'base64'))
  console.log('Portraits',dir,Object.keys(sheets).length,'sheets')
}
