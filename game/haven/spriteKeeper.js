const palette={
  rim:'ffe79f', ink:'181229',black:'272037',edge:'472944',wash:'6e4452',
  pewter:'637291',steel:'aec7d9',shine:'fff8d0',blue:'648dad',sky:'78eff0',
  glow:'ebffff',bone:'c99573',shell:'f0d9a4',ivory:'fffad9',sun:'fff4a6',
  gold:'eba94a',brass:'a7562c',patina:'602e34',
  boot:'632f36',leather:'90402b',seam:'bd6334',bark:'422438',
  teal0:'102136',teal1:'153c50',teal2:'16606c',teal3:'2c9291',teal4:'61bda7',
  crimson:'8a1a34',red:'de252a',silk:'ff5330',fire:'ffa641',
  cheek:'c9624c',skin:'f5965b',light:'ffd49c',brow:'381832',hair:'302037',
  lock:'563144',lustre:'a1554b'
}
export const keeperColors=palette
export const partnerColors={...palette,
  crimson:'481e73',red:'773fbb',silk:'b57bff',fire:'f5b9ff',teal1:'352454',teal2:'643877',
  teal3:'934c95',teal4:'fd93c1',hair:'6d3947',lock:'a85d56',lustre:'ffbb72',sky:'ffa7ee'
}

function head({at,poly:p,line:l,dot:d},x,y,turn,blink) {
  at(x,y,turn)
  // Face, temple, ear and single visible eye.
  p('ink',-8,-7,7,-6,11,-2,11,2,12,4,11,5,10,8,5,10,-6,8,-9,3)
  p('cheek',-6,-4,8,-4,10,0,10,3,11,4,10,5,9,8,4,9,-5,7)
  p('skin',-4,-2,9,-2,9,4,11,4,8,7,3,7,0,5)
  p('light',5,0,9,-1,9,3,11,4,9,5,8,8,4,8,2,5)
  l('cheek',3,4,6,5)
  l('brow',5,0,9,1)
  if(!blink){
    d('ivory',4,1,5,4)
    d('ink',6,1,3,4)
    d('teal3',7,4,2)
    d('shine',6,1)
  }else l('brow',5,2,8,3)
  l('brow',8,6,9,6)
  // Windswept layered haircut. The raised tuft and earring hold the silhouette.
  p('ink',-11,-4,-15,-5,-10,-8,-12,-10,-5,-10,-9,-14,-2,-13,3,-11,5,-15,7,-11,11,-10,14,-5,11,-6,13,0,9,-2,8,-3,4,1,5,-3,1,4,0,7,-4,6,-6,9,-8,5,-14,6,-11,2,-16,2)
  p('hair',-13,-4,-8,-7,-10,-8,-1,-9,-5,-12,2,-10,6,-12,6,-9,10,-9,12,-6,9,-8,11,-3,7,-6,5,-2,6,-6,1,1,0,4,-3,3,-6,6,-6,2,-11,4,-9,0,-13,1,-8,-4)
  p('lock',-10,-5,-4,-8,0,-8,-2,-11,3,-9,7,-9,9,-6,4,-7,5,-5,0,-5,-4,-2,-3,-5)
  l('lustre',-9,-6,-5,-7)
  d('lustre',-1,-6,3)
  d('lustre',5,-8,2)
  l('lock',-8,0,-4,-2)
  l('lustre',-11,2,-9,1)
  l('bone',-6,-11,-3,-11)
  p('cheek',-2,1,1,2,1,6,-1,5)
  d('light',-2,1,2)
  d('gold',-2,5,2,2)
  d('sun',-2,5)
  d('sky',-2,7,1,2)
}

function scarf({at,poly:p,line:l},x,y,t,wake,together) {
  at(x,y)
  // Wind phases travel along each free end from the knot out to its tip.
  for(let k=0;k<2;k++){
    const end=(k?43:52)-(together?11:0)
    const path=[]
    for(let j=0;j<=end;j++){
      const u=j/end
      const y=(k?2:7)+(k?1:17)*u-9*Math.sin(Math.PI*u) +
        u*(4*Math.sin(t*4-j*.14+k)+3*Math.sin(t*5-j*.24))-u*wake*8+(together?u*6:0)
      path.push([Math.round(-j-3),Math.round(y)])
    }
    for(let j=0;j<end;j++){
      const [u,v]=path[j],[a,b]=path[j+1]
      const width=Math.min(k?6:4,end-j+1)
      const fold=Math.sin(t*4-j*.14+k)
      l('ink',u,v-1,a,b+width)
      l('crimson',u,v,a,b+width-1)
      if(width>2)l(fold<-.2?'silk':'red',u,v,a,b+width-3)
      if(fold<-.65)l('fire',u,v,a,b)
      if(j===end-7 || j===end-9)l('gold',u,v,a,b+width-2)
    }
  }
  p('crimson',-7,-4,5,-3,12,0,7,5,-6,7,-10,2)
  p('red',-8,-3,-3,-4,6,-2,11,0,4,2,1,4,-10,1)
  l('silk',-6,-2,5,0,2)
  l('fire',-4,-3,0,-2)
  l('silk',0,3,7,1)
}

function leg({at,poly:p,line:l,dot:d},hipX,hipY,kneeX,kneeY,heelX,heelY,far) {
  at()
  const cloth=far?'teal0':'teal1', bright=far?'teal1':'teal2'
  l('ink',hipX,hipY,kneeX,kneeY,11)
  l(cloth,hipX,hipY,kneeX,kneeY,8)
  l(bright,hipX+2,hipY+1,kneeX+3,kneeY-1,3)
  l('ink',kneeX,kneeY,heelX,heelY,9)
  l('bark',kneeX,kneeY,heelX,heelY,7)
  l(far?'boot':'leather',kneeX-1,kneeY+2,heelX-2,heelY,3)
  l(far?'leather':'seam',kneeX+2,kneeY+4,heelX+2,heelY,1)
  at(kneeX,kneeY)
  p('ink',-6,-3,4,-4,6,-2,4,3,-1,5,-5,2)
  p('leather',-5,-2,4,-3,5,-1,2,2,-1,3,-4,1)
  l('seam',-3,-2,3,-3)
  l(far?'brass':'gold',-4,0,4,-1)
  d('sun',1,-1)
  at(heelX,heelY)
  p('ink',-4,-3,4,-2,5,0,10,1,11,4,-5,4)
  p(far?'boot':'leather',-3,-2,3,-2,5,1,8,1,10,3,-4,3)
  l('bark',-3,2,3,2)
  l(far?'brass':'gold',-3,-2,3,-1)
  d('seam',6,1,3)
  d('bone',8,1)
}

function blade({at,poly:p,line:l,dot:d},x,y,angle,reach) {
  at(x,y,angle)
  const tip=reach
  // Slightly flared leaf blade, polished edge and full length turquoise fuller.
  p('ink',2,-4,tip-9,-3,tip+2,0,tip-10,4,2,4)
  p('blue',3,-3,tip-10,-2,tip,0,tip-10,3,3,3)
  p('steel',4,-2,tip-11,-2,tip,0,6,1)
  p('glow',5,-3,tip-10,-2,tip,0,9,0)
  p('shine',8,2,tip-5,1,tip-9,3,6,3)
  p('sky',7,0,tip-2,0,tip-11,1,6,1)
  p('brass',3,-4,12,0,3,4)
  p('gold',4,-3,10,0,4,3)
  l('ink',-9,0,5,0,5)
  l('boot',-8,0,3,0,3)
  l('gold',-8,-1,-8,1,3)
  d('sky',-9,-1,2,2)
  p('ink',3,-9,9,-7,6,-5,7,-2,10,0,7,2,6,5,9,7,3,9,1,5,1,-5)
  p('brass',4,-8,7,-7,5,-5,6,-1,8,0,6,2,5,5,7,7,4,8,2,4,2,-4)
  l('gold',3,-6,3,6,2)
  l('sun',4,-7,6,-7)
  l('gold',4,7,6,7)
  d('teal0',2,-2,4,4)
  d('sky',3,-1,2,2)
  d('glow',3,-1)
}

function hammer({at,poly:p,line:l,dot:d},x,y,angle){
  at(x,y,angle)
  // A ferry caulker's mallet with a rebuilt head. Black iron in two
  // leaves, bound in brass, with polished faces and a chalk inlay.
  l('ink',-14,0,38,0,6)
  l('bark',-13,0,37,0,4)
  l('leather',-12,-1,34,-1,2)
  l('seam',-11,-1,34,-1)
  for(let i=-11;i<25;i+=4)l('brass',i,-1,i-2,2)
  l('gold',-13,-2,-13,3,2)
  l('shine',-14,-2,-14,0)
  p('ink',20,-4,29,-5,29,6,20,4)
  p('brass',21,-3,29,-4,29,5,21,3)
  l('gold',22,-3,22,2,2)
  l('sun',21,-3,21,0)
  l('gold',25,-4,25,3)
  p('ink',26,-14,31,-18,41,-18,46,-14,46,-4,43,0,46,4,46,14,41,18,31,18,26,14)
  p('edge',27,-13,31,-16,41,-16,44,-13,44,-4,41,0,44,4,44,13,41,16,31,16,27,13)
  p('pewter',28,-13,32,-16,40,-16,43,-13,42,-5,39,0,41,6,40,11,32,13,28,11)
  p('steel',29,-13,33,-15,40,-15,42,-13,40,-10,29,-9)
  p('teal0',30,-9,42,-11,38,-1,41,9,32,11,29,8)
  p('teal2',30,-7,40,-9,38,-4,33,-2,30,5)
  p('ink',24,-18,28,-21,43,-21,48,-18,48,-12,25,-12)
  p('blue',25,-17,29,-20,43,-20,46,-17,46,-14,26,-14)
  l('steel',26,-17,45,-17,2)
  l('shine',30,-20,42,-20)
  p('ink',25,11,48,11,48,18,44,21,28,21,24,18)
  p('edge',26,12,46,12,46,17,43,19,28,19,25,17)
  l('blue',27,16,45,16,2)
  l('steel',27,16,40,16)
  l('shine',27,16,30,16)
  for(const i of [-12,11]){
    l('brass',25,i,47,i,3)
    l('gold',26,i-1,45,i-1)
    l('sun',27,i-1,31,i-1)
  }
  p('ink',26,0,35,-9,44,0,35,9)
  p('brass',27,0,35,-8,43,0,35,8)
  p('gold',27,0,35,-8,42,0,35,4)
  p('teal0',30,0,35,-5,40,0,35,5)
  p('sky',31,0,35,-4,38,0,35,3)
  l('glow',32,0,35,-3,2)
  d('shine',35,-5)
}

function dagger({at,poly:p,line:l,dot:d},x,y,angle,far){
  at(x,y,angle)
  l('ink',-8,0,7,0,5)
  l('boot',-7,0,6,0,3)
  l('gold',-8,-1,-8,1,2)
  p('ink',3,-4,19,-3,26,-5,31,-9,29,-3,25,1,18,4,6,5)
  p('blue',5,-3,20,-2,27,-4,29,-6,26,-1,18,3,7,4)
  p(far?'steel':'glow',7,-3,19,-2,27,-4,19,0,7,2)
  l('sky',7,2,19,0)
  l('shine',21,1,27,-2)
  p('ink',-1,-6,5,-8,10,-6,6,-5,6,3,10,7,7,8,2,5,1,-2)
  p('brass',0,-6,5,-7,9,-6,5,-5,5,3,8,7,3,4,2,-2)
  l('gold',3,-6,4,4,2)
  l('sun',0,-6,4,-7)
  d('teal0',2,-2,4,4)
  d('sky',3,-1,2,2)
}

function sleeve({at,line:l,dot:d,poly:p},x,y,ex,ey,hx,hy,far) {
  at()
  l('ink',x,y,ex,ey,11)
  l(far?'teal0':'teal2',x,y,ex,ey,8)
  l(far?'teal1':'teal3',x-3,y,ex-3,ey,2)
  l('ink',ex,ey,hx,hy,9)
  l(far?'bark':'boot',ex,ey,hx,hy,7)
  l('leather',ex,ey-2,hx,hy-2,3)
  const dx=hx-ex,dy=hy-ey
  at(ex,ey,Math.atan2(dy,dx))
  p('ink',-3,-6,4,-6,6,0,4,5,-3,4)
  p(far?'wash':'bone',-2,-5,3,-5,4,2,-2,3)
  p(far?'leather':'shell',-2,-4,0,-5,2,-4,2,1,-2,1)
  l('gold',3,-4,3,3)
  at(hx,hy,Math.atan2(dy,dx))
  d('ink',-4,-4,7,8)
  d(far?'boot':'leather',-3,-3,5,6)
  d('gold',-5,-3,2,6)
  d('seam',-2,-2,3,2)
  d('bone',-1,-2,2)
}

export function drawKeeper(brush,pose) {
  const {at,poly:p,line:l,dot:d}=brush
  const {t,lean,drop,step,wake,arm,angle,reach,blink,fall}=pose
  const baseX=Math.round(lean*.5),hipY=-28+Math.round(drop)
  const sx=baseX+Math.round(lean),sy=hipY+Math.round(21*(1-Math.cos(lean*.025)))-17
  const stance=Math.round(5*step)
  const lift=Math.round(6*Math.max(0,Math.sin(step*Math.PI)))
  leg(brush,baseX+4,hipY,11+baseX+stance,-17+drop*.66,12+stance,-4-lift,true)
  leg(brush,baseX-4,hipY,-7+baseX*.5,-16+drop*.5,-14-stance,-4,false)
  const knives=pose.weapon==='daggers',heavy=pose.weapon==='hammer'
  const fx=sx+(knives?19:16),fy=sy+(knives?4:7)+arm*.33
  if(knives)dagger(brush,fx,fy,-.72-angle*.51,true)
  sleeve(brush,sx+6,sy+1,sx+11,sy+9,fx,fy,true)
  // Split tail and wind-tossed mantle.
  at(baseX,hipY)
  const trail=Math.round(3*Math.sin(t*4)+wake*6)
  p('ink',-11,-15,6,-11,13,7,16,11,7,17,-2,11,-11,17,-18,13,-26,16,-20,6,-28,4,-16,-4)
  p('teal0',-10,-8,6,-9,13,6,14,11,7,15,-4,8,-14,14,-21,13)
  p('teal2',-3,-4,5,-6,11,9,8,13,0,8)
  l('gold',8,11,13,9)
  p('ink',-8,-17,-16,-9,-29,-4-trail,-38,2-trail,-25,3-trail,-32,10,-23,9,-16,15,-8,12,-1,0)
  p('teal1',-9,-15,-18,-6,-34,0-trail,-22,1-trail,-27,8,-20,7,-15,14,-10,11,-2,0)
  p('teal2',-10,-11,-18,-4,-29,0-trail,-20,0-trail,-26,7,-14,3,-15,12,-8,8,-4,0)
  p('teal3',-12,-9,-26,0-trail,-17,-2-trail,-23,4,-11,-2)
  l('gold',-23,6,-16,3)
  l('gold',-16,3,-14,9)
  l('teal4',-14,-5,-30,-1-trail)
  p('shell',-8,-4,-3,0,-6,9,-10,12,-15,8)
  p('bone',-7,-3,-5,1,-8,10,-10,11)
  l('brass',-8,8,-12,7)
  // Main coat follows the line of the spine.
  at(baseX,hipY,lean*.043)
  p('ink',-10,-18,-6,-23,7,-22,11,-17,9,-12,8,2,0,6,-10,2)
  p('teal2',-9,-18,-6,-22,6,-21,10,-16,8,-10,7,2,0,4,-9,2)
  p('bone',-7,-19,7,-19,9,-16,6,-3,-6,-2)
  p('shell',-8,-18,6,-19,9,-16,7,-13,8,-11,3,-7,5,-5,-4,-5)
  p('ivory',-4,-17,7,-16,7,-12,1,-13,-2,-10)
  l('teal0',1,-18,4,-4,2)
  l('gold',3,-17,6,-6)
  l('boot',-8,-13,7,-5,3)
  l('seam',-6,-12,6,-6)
  l('ink',-8,-1,7,-3,6)
  l('leather',-8,-1,7,-3,4)
  l('gold',-7,-2,7,-4)
  d('brass',2,-6,5,6)
  d('gold',3,-5,4,4)
  d('teal1',4,-4,2,2)
  d('boot',-10,-2,6,6)
  d('leather',-10,-2,6,3)
  d('gold',-8,-1)
  head(brush,sx+2,sy-12,lean*.022+fall*.33,blink)
  scarf(brush,sx,sy-5,t,wake,pose.together)
  // Leading spaulder and vambrace rotate independently from the weapon.
  // Keep the point clear of the paving on downward swings, including
  // recovery from a low guard. The wrist rises as the blade rotates.
  const hx=sx+13+Math.round(wake*3)
  const lowest=heavy?21*Math.cos(angle)+47*Math.sin(angle):Math.sin(angle)*(reach+2)
  const hy=Math.min(sy+12+Math.round(arm),-Math.ceil(lowest)-(fall?1:3))
  if(heavy)hammer(brush,hx,hy,angle)
  else if(knives)dagger(brush,hx,hy,angle,false)
  else blade(brush,hx,hy,angle,reach)
  sleeve(brush,sx-6,sy,sx-3+wake*3,sy+12+arm*.45,hx,hy,false)
  at(sx-6,sy,lean*.03)
  p('ink',-7,-3,-2,-7,4,-6,7,-2,7,4,1,7,-8,4)
  p('bone',-6,-3,-2,-6,4,-5,6,0,6,3,0,5,-7,3)
  p('shell',-6,-2,-2,-5,3,-4,4,-1,-1,2,-6,1)
  p('ivory',-5,-2,-2,-5,2,-4,3,-2,-3,0)
  l('brass',-7,2,1,5)
  l('gold',-6,2,1,4)
  l('gold',1,4,5,2)
  d('brass',-2,0,3,3)
  d('sun',-1,0,2,2)
  // Pass the true contact point back to lighting, including elevation of
  // the wrist near the ground. The curved knife tip has its own offset.
  const u=knives?30:heavy?35:reach-3,v=knives?-8:0
  return {x:hx+u*Math.cos(angle)-v*Math.sin(angle),
    y:-hy-u*Math.sin(angle)-v*Math.cos(angle)}
}
