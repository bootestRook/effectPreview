'use strict';

const iceCast=(()=>{
  const {duration,base,ease,clamp,mix,noise,glow,glint,paint,ribbon,rim}=castFX;
  function frame(p,pose,age) {
    const release=p.flight.visibleAt;
    const close=ease(age,release-.085,release+.016);
    const power=ease(age,0,.10)*(1-ease(age,release-.01,duration));
    // Lock the inner pair to the leading edge of the original spear as it emerges.
    const tip=flightPosition(p,Math.max(release,age));
    return {pose,age,f:age*30,release,power,close,cx:tip.x,cy:tip.y-24};
  }

  // Local coordinates run from the broken base (0,0) to the tip (0,-length).
  // Offset the ridge as the prism turns so light travels across the faces.
  function prism(x,y,length,width,angle,roll,alpha) {
    if(length<1 || alpha<=0)return;
    actors.save();
    actors.translate(x,y);
    actors.rotate(angle);
    const tip=[0,-length],heel=[0,0];
    const left=[-width,-length*.32],right=[width,-length*.24];
    const ridge=[width*.58*Math.sin(roll),-length*(.42+.06*Math.cos(roll))];
    const cut=[width*.28,-length*.13];
    const frost=actors.createLinearGradient(0,0,0,-length);
    frost.addColorStop(0,'#2d71a83a');
    frost.addColorStop(.27,'#06459b');
    frost.addColorStop(.55,'#40c8f6');
    frost.addColorStop(1,'#e5ffff');
    function face(color,opacity,...points) {
      const path=new Path2D();
      for(const pt of points)path.lineTo(...pt);
      paint(path,color,opacity*alpha);
    }
    face(frost,.73,heel,left,tip,right);
    face('#133e80',.52,left,tip,ridge);
    face('#8fffff',.34,ridge,tip,right);
    face('#daffff',.52,left,ridge,cut);
    face('#1471b9',.58,ridge,cut,right);
    face('#53e6ff',.72,heel,cut,right);
    face('#f3ffff',.6,tip,[ridge[0]-1.3,ridge[1]],cut,ridge);
    face('#f0fcff',.92,tip,left,[left[0]+1.5,left[1]],[-width*.35,-length*.7]);
    face('#ffffff',.78,tip,right,[width-1,right[1]]);
    // A travelling sliver of reflected light and the gold inclusion of the original lance.
    const v=.46+.27*Math.sin(roll);
    face('#ffffff',.51,[0,-length*v],[width*(1-v),-length*(v-.1)],ridge);
    face('#ffde91',.84,heel,[width*.53,-length*.21],[width*.33,-length*.17],ridge);
    // Refract the baked lance's moving gold and white veins inside the ice.
    actors.save();
    const mask=new Path2D();
    for(const pt of [heel,left,tip,right])mask.lineTo(...pt);
    actors.clip(mask);
    actors.translate(0,-length*.53);
    actors.scale(width/11,length/68);
    actors.globalAlpha=alpha*.52;
    particle('ice',(6+Math.sin(roll)*3)/30,0,0);
    actors.restore();
    glow(0,-length*.49,width*2.4,length*.66,'#27bfff',alpha*.22);
    glint(0,-length,Math.min(10,length*.24),.4,alpha*clamp(Math.cos(roll)*2));
    actors.restore();
  }

  function cluster({age,f,release,cx,cy},side) {
    for(let k=2;k>=0;k--) {
      const start=.013*k+.009*(1+side);
      const growth=ease(age,start,start+.095);
      const fold=ease(age,release-.079-.01*k,release+.024-.014*k+side*.005);
      const x=mix(hero.x+side*(26+k*8),cx,fold);
      const y=mix(base-36+k*4-growth*20,cy+42,fold);
      const angle=side*mix(.22+k*.36+(1-growth)*.37+side*.09,.025,fold);
      const length=(88-k*23+side*9*Math.cos(k*3))*growth*(1-.48*fold);
      const width=(11-2*k)*Math.sqrt(growth)*(1-.45*fold);
      prism(x,y,length,width,angle,f*.77+side+k*2,growth*(1-fold**2));
    }
  }

  function behind(cast) {
    const {age,f,release,power,close,cx,cy}=cast;
    actors.save();
    glow(hero.x,base-58,108,102,'#063776',power*.47,'source-over');
    glow(hero.x,base-20,100,23,'#27ccff',power*.24);
    for(const side of [-1,1]) {
      const drift=side*(44+12*close);
      actors.save();
      actors.globalAlpha=power*.38;
      particle('shard',(8+f*.8)/30,hero.x+drift,base-49+side*6,.94+.06*side,side*.18+.36);
      glow(hero.x+drift,base-82,49,73,'#3ecbff',power*.26);
      // Vapor streams up the firing axis as the facets lock together.
      const flow=ease(age,release-.09,release-.01)*power;
      if(flow>0)for(let j=0;j<2;j++) {
        const arc=[];
        for(let i=0;i<=18;i++){
          const v=i/18;
          const spread=(65-14*j+6*Math.sin(6*v+f+j*4+side))*(1-v)**1.45;
          const h=(base-49-cy-j*9)*v**1.4;
          arc.push({x:cx+side*(spread+5),y:base-56-h,w:Math.sin(v*pi)});
        }
        ribbon(arc,j?1.5:5,'#68e2ff',flow*.13,'lighter');
        ribbon(arc,.66,'#e1ffff',flow*.29,'lighter');
      }
      actors.restore();
      cluster(cast,side);
    }
    const flash=ease(age,release-.041,release)*(1-ease(age,release,release+.036));
    glow(cx,cy,45,34,'#54e5ff',flash*.36);
    glow(cx,cy,8,53,'#93faff',flash*.26);
    glow(cx,cy-8,55,3,'#6bdaff',flash*.66);
    glint(cx,cy-8,17,-.1,flash*.75);
    actors.restore();
  }

  // Chips peel away from the closing facets and fall through the cold vapour.
  function splinters({age,f,release,close,power}) {
    for(let i=1;i<=40;i++) {
      const side=i%2?1:-1;
      const out=Math.max(0,(age-release+.044)*44-noise(i+130)*1.7);
      const radius=26+noise(i)*50;
      const x=hero.x+side*(radius*(1-.48*close)+out*(5+noise(i+68)*9));
      const y=base-33-noise(i+25)*78-f*4+out*(out*1.8-13*noise(i+298));
      const fade=power*clamp((f-1.4*noise(i))/2);
      const size=(.7+noise(i+315)**4*5)*fade;
      if(size<.2)continue;
      actors.save();
      actors.translate(x,y);
      actors.rotate(side*(noise(i+108)*1.2+out*.46));
      const piece=new Path2D();
      piece.moveTo(0,-size*1.6);piece.lineTo(-size*.52,0);
      piece.lineTo(size*.14,size);piece.lineTo(size*.38,-.3*size);
      paint(piece,'#248bcd',fade*.9);
      const facet=new Path2D();
      facet.moveTo(0,-size*1.6);facet.lineTo(-size*.52,0);facet.lineTo(size*.14,size);
      paint(facet,'#acfaff',fade*.96,'lighter');
      if(i%7===0)glint(0,0,9,.6,fade*Math.sin(f*.76+i)**4);
      actors.restore();
    }
  }
  function inFront(cast) {
    actors.save();
    for(const side of [-1,1]) {
      rim({...cast,cx:hero.x+side*54,cy:base-92},'#eaffff','#58dbff','#278fff');
    }
    splinters(cast);
    actors.restore();
  }
  return {frame,behind,inFront};
})();
