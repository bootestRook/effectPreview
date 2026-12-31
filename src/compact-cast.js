'use strict';

const compactEffects=(()=>{
  const {duration,ease,glow,glint,ribbon}=castFX;
  const hand={bone:rig.bones.indexOf('zhujue_25')};

  // The pointing fingers extend nine sprite pixels along the hand bone.
  function fingertip(pose) {
    const {x,y,angle}=worldPoint(hand,pose);
    return {x:x+9*Math.cos(angle),y:y+9*Math.sin(angle)};
  }
  function frame(p,pose,age) {
    if(pose.frame<2)return;
    const f=age*pose.sheet.fps+1e-7;
    const tip=fingertip(pose);
    const right=pose.frame<=3?tip:fingertip({key:pose.key,frame:3});
    const left=pose.frame>=5?tip:fingertip({key:pose.key,frame:5});
    const power=ease(f,1.7,2.9)*(1-ease(age,.2,duration));
    return {f,tip,right,left,power,hidden:pose.frame===4,fire:p.skill.mode==='burst'};
  }

  // The hand turns almost edge-on behind the hair in frame 4. Fit the hidden
  // part of the stroke between the two visible fingertips, even after seeking.
  function arc(u,right,left) {
    const x=hero.x,top=left.y-10;
    if(u<.22) {
      const t=u/.22;
      return {x:x+(right.x-x)*t,y:right.y+8*(1-t*t)};
    }
    if(u<.62) {
      const t=(u-.22)/.4,s=1-t;
      return {
        x:x+s*s*s*(right.x-x)+3*s*t*(s*(right.x+29-x)+t*46),
        y:top+s*s*s*(right.y-top)+3*s*s*t*(right.y-14-top)
      };
    }
    const t=(u-.62)/.38;
    return {x:x+(left.x-x)*t,y:top+10*t*t};
  }

  function behind({f,right,left,power,fire},paired) {
    if(f<2.45)return;
    // Extend only to the hairline until the fingers emerge on the left.
    const head=f<3 ? .23 : f<5 ? .22+.48*ease(f,2.4,4.2) : 1.01+.06*ease(f,5,6);
    const tail=.1*ease(f,3.55,4.7)+.9*ease(f,4,7.4);
    const alpha=power*ease(f,2.45,3)*(paired ? .85 : 1);
    const width=(paired ? .65 : 1)*(f<3 ? .5 : 1)*(1-.45*ease(f,6,7.5));
    const body=[],thread=[],edge=[],inner=[];
    const phase=f*2.4;
    for(let i=0;i<=56;i++){
      const v=i/56,u=tail+(head-tail)*v;
      const p=arc(u,right,left);
      const before=arc(u-.001,right,left),after=arc(u+.001,right,left);
      const dx=after.x-before.x,dy=after.y-before.y,len=Math.hypot(dx,dy);
      const nx=-dy/len,ny=dx/len;
      const shape=Math.sin(pi*v)**.62;
      const split=paired?(fire?1:-1)*2.9*shape:0;
      const wave=Math.sin(30*u-phase)+.42*Math.sin(61*u-phase*1.3);
      const bend=split+(fire ? .91 : .22)*wave*shape;
      const w=width*shape*(fire?1+.24*Math.sin(49*u-phase):1);
      const point=(offset,size)=>({x:p.x+nx*offset,y:p.y+ny*offset,w:size});
      body.push(point(bend,w));
      thread.push(point(bend+width*(1.7*Math.sin(14*u-phase*.43)-.6),w*(.72+.28*Math.sin(u*24-phase))));
      const curl=Math.cos(25*u-phase*.8);
      edge.push(point(bend+width*(3+2.4*curl)*shape,w*(.62+.38*curl)));
      inner.push(point(bend-width*(3.1+1.6*Math.sin(18*u-phase*.51))*shape,w*(.5+.5*Math.sin(34*u-phase))));
    }
    actors.save();
    // Soft colour wash, then a few fine filaments with independent tapers.
    const start=body[0],end=body.at(-1);
    const fade=Math.round(132*(1-ease(f,3.95,4.65))).toString(16).padStart(2,'0');
    function tint(color) {
      const g=actors.createLinearGradient(start.x,start.y,end.x,end.y);
      g.addColorStop(0,color+fade);
      g.addColorStop(.33,color+'da');
      g.addColorStop(.7,color);
      g.addColorStop(1,color+'77');
      return g;
    }
    const hue=tint(fire?'#fd4207':'#329eff');
    for(const radius of [10,8,6,4])ribbon(body,radius,hue,alpha*(fire ? .13 : .095));
    ribbon(body,3.5,tint(fire?'#ff5907':'#66cbff'),alpha*(fire ? .48 : .34));
    ribbon(body,2.4,tint(fire?'#ff710f':'#69dbff'),alpha*.31,'lighter');
    ribbon(thread,1.9,tint(fire?'#ff8e25':'#8be2ff'),alpha*.31,'lighter');
    ribbon(thread,.73,tint(fire?'#ffe978':'#d4f6ff'),alpha*.62,'lighter');
    ribbon(inner,.72,tint(fire?'#ffca54':'#b1ebff'),alpha*.55,'lighter');
    ribbon(edge,fire?1.45:.56,tint(fire?'#ff8616':'#b7f7ff'),alpha*.62,'lighter');
    actors.restore();
    if(!paired) {
      for(const i of [13,26,36,47]){
        const p=edge[i],a=alpha*p.w;
        if(fire)glow(p.x,p.y-2,2,1.5,'#ffab26',a);
        else glint(p.x,p.y,2.3,.16,a*.65);
      }
    }
  }

  function inFront({tip,hidden,fire,rimPower}) {
    if(hidden)return;
    const color=fire?'#ff7514':'#53cfff';
    const {x,y}=tip;
    glow(x,y,10,9,color,.34*rimPower);
    glow(x,y,4,3,fire?'#ffb32e':'#a4ffff',.48*rimPower);
    glint(x,y,4,-.36,rimPower*.58,color);
  }
  const stroke={frame,behind,inFront};
  const lightning={
    duration:.30,
    frame(p,pose,age) {
      // Sample once at release. In a shared skill1 pose the fingers emerge one frame later.
      const release=pose.key==='skill1'?5:4;
      if(pose.frame<release)return;
      const tip=fingertip({key:pose.key,frame:release});
      const start=release/pose.sheet.fps;
      const u=castFX.clamp((age-start)/(duration-start));
      const head=tip.y-36-42*u*(2-u);
      const tail=tip.y-60*ease(u,.08,.9)-10*ease(age,duration,this.duration);
      return {x:tip.x,head,tail,seed:pose.frame*17,power:1-ease(age,start+.025,this.duration)};
    },
    behind({x,head,tail,seed,power},paired) {
      // Keep the ends aligned while the middle folds back into a single kink.
      const h=tail-head,bend=Math.min(9,h*.21);
      const arc=[{x,y:tail},{x:x-bend,y:tail-h*.44},{x:x+bend*.2,y:tail-h*.57},{x,y:head}];
      actors.save();
      const width=paired ? 1.12 : 1.52;
      const points=thunderCast.bolt(arc,seed,width,power);
      ribbon(points,width*1.25,'#a6eaff',.26*power,'lighter');
      actors.restore();
    }
  };
  return {burst:stroke,pierce:stroke,lightning,charge:goldenCharge.cast};
})();
