'use strict';

const thunderCast=(()=>{
  const {duration,base,ease,clamp,mix,noise,glow,glint,paint,ribbon,rim}=castFX;
  function frame(p,pose,age) {
    const charge=ease(age,0,p.start);
    const snap=ease(age,p.start+.018,p.start+.082);
    const power=ease(age,0,.085)*(1-ease(age,.19,duration));
    const cx=hero.x+mix(-15,(p.target.x-hero.x)*.23,charge);
    const cy=base-128-27*charge-24*snap;
    return {pose,hand:worldPoint(palm,pose),f:age*30,charge,snap,power,cx,cy};
  }

  // Subdivide the path at several scales. Each discharge gets a repeatable seed.
  function fracture(a,b,seed,bend,depth,out) {
    if(!depth){out.push(b);return;}
    const t=.35+noise(seed)*.3;
    const mid={
      x:mix(a.x,b.x,t)+bend*(noise(seed+47)-.5),
      y:mix(a.y,b.y,t)+bend*(noise(seed+83)-.5)
    };
    fracture(a,mid,seed+19,bend*.53,depth-1,out);
    fracture(mid,b,seed+depth*67,bend*.53,depth-1,out);
  }
  function spark(points,width,alpha) {
    if(alpha<=0)return;
    for(let i=0;i<points.length;i++) {
      const u=i/(points.length-1);
      const p=points[i];
      p.w=(1-u**3)*(.48+.73*noise(i*7));
      if(i%3===0)glow(p.x,p.y,14*width,14*width,'#325cff',alpha*.24*p.w);
    }
    ribbon(points,width*3.5,'#3630ec',alpha*.2);
    ribbon(points,width*1.95,'#186bff',alpha*.62);
    ribbon(points,width*1.28,'#38ccff',alpha*.87,'lighter');
    ribbon(points,width*.69,'#ffffff',alpha,'lighter');
  }
  function bolt(waypoints,seed,width,alpha,forks=false) {
    const points=[waypoints[0]];
    for(let i=1;i<waypoints.length;i++) {
      const a=waypoints[i-1],b=waypoints[i];
      const dist=Math.hypot(b.x-a.x,b.y-a.y);
      fracture(a,b,seed+i*91,Math.min(dist*.55,38),3,points);
    }
    if(forks)for(let j=5;j<points.length-3;j+=13) {
      const a=points[j],b=points[j+3],fork=[{...a}];
      const end={x:b.x+(noise(seed+j)-.5)*54,y:b.y+(noise(seed-j)-.5)*32};
      fracture(a,end,seed+j+31,18,3,fork);
      spark(fork,width*.38,alpha*.7);
    }
    spark(points,width,alpha);
    return points;
  }

  // Isolate the scrolls from the foot of the strike. Keep the opaque gilded
  // edges and discard the dim blue floor so the cloud beneath shows through.
  const scrolls=new Map();
  function cloudScroll(index) {
    if(scrolls.has(index))return scrolls.get(index);
    const frame=effects.get('thunder')[index],c=surface(272,144);
    const image=c.createImageData(272,144),rgba=image.data;
    for(let y=0;y<144;y++){
      const start=((y-72-frame.y)*frame.w-136-frame.x)*4;
      rgba.set(frame.pixels.subarray(start,start+272*4),y*272*4);
    }
    for(let i=0;i<rgba.length;i+=4){
      const gold=Math.max(0,rgba[i]-rgba[i+2]);
      rgba[i+3]*=clamp((rgba[i]-53)/83);
      rgba[i]+=gold;
      rgba[i+2]-=1.45*gold;
    }
    c.putImageData(image,0,0);
    scrolls.set(index,c.canvas);
    return c.canvas;
  }
  function eye({f,cx,cy,power,charge,snap}) {
    const size=(.16+.46*charge)*(1-.65*snap);
    const alpha=power*(1-snap);
    if(!alpha)return;
    actors.save();
    actors.translate(cx,cy);
    actors.scale(size,size);
    glow(0,0,108,72,'#111346',alpha*.86,'source-over');
    actors.save();
    actors.globalAlpha=alpha;
    actors.rotate(-.26+.068*f);
    particle('thunder',Math.min(8,Math.floor(f*1.55))/30,0,318,.96);
    actors.restore();
    actors.save();
    actors.scale(.78,.59);
    actors.rotate(.29*f+.84*snap-.61);
    actors.scale(1,1.68);
    actors.globalAlpha=alpha;
    actors.drawImage(cloudScroll(29-Math.min(7,Math.floor(f*1.45))),-136,-72);
    actors.restore();
    glow(0,0,34,31,'#267bff',alpha*(.53+.23*Math.sin(f*3)));
    glint(0,0,12+10*snap,-.22,alpha*(.44+.48*snap));
    actors.restore();
  }

  const palm={bone:rig.bones.indexOf('zhujue_25')};
  const weapon=hero.anchors.find(a=>a.key==='DM_ACTOR_R_WEAPON');
  // The sword flashes first. As the left palm opens, it feeds the same cloud.
  function drawLeaders({pose,hand,f,cx,cy,charge,snap,power}) {
    const x=hand.x,y=hand.y-4;
    const side=x>hero.x?1:-1;
    // The palm briefly passes behind the hair as it crosses to the left.
    const reach=side>0?1:ease(hero.x-x,14,50);
    const alpha=power*(1-snap)*mix(.2,1,reach);
    if(!alpha)return;
    const bend={x:cx+side*(41+18*charge+5*Math.sin(f*2)),y:mix(y,cy,.46)};
    const upper={x:cx+side*41,y:cy+10+5*Math.cos(f*3)};
    bolt([{x,y},bend,upper,{x:cx+side*6,y:cy}],side<0?17:51,mix(.75,1.8,reach),alpha);
    glow(x,y,31,28,'#2f6bff',alpha*.73);
    glint(x,y,17,-.36,alpha,'#7feaff');
    const flicker=power*(1-charge**2);
    if(flicker) {
      const grip=worldPoint(weapon,pose);
      const sx=grip.x+16*Math.cos(grip.angle),sy=grip.y+16*Math.sin(grip.angle);
      actors.save();
      actors.globalAlpha=flicker;
      particle('shock',(4+f)/30,sx,sy,.69,.8);
      actors.restore();
      bolt([{x:sx,y:sy},{x:sx+19,y:sy-21},{x:sx+9,y:sy-43}],45,1.23,flicker);
      glint(sx,sy,12,-.36,flicker);
    }
  }

  function upward({cx,cy,snap,power}) {
    if(!snap)return;
    const alpha=ease(snap,0,.57)*power;
    const height=120*Math.sqrt(snap);
    const drift=20*(1-power);
    const end={x:cx-12+drift,y:cy-height-drift};
    glow(cx,cy,20,87,'#3577ff',alpha*.55);
    glow(cx,cy,74,9,'#4f8aff',alpha*.57);
    bolt([{x:cx,y:cy-drift},{x:cx+12-drift*.4,y:cy-height*.32-drift},
      {x:cx-14+drift*.5,y:cy-height*.57-drift},end],123,2.58*power,alpha,true);
    glow(cx,cy-8,31,43,'#3bbcff',alpha*.84);
    glint(cx,cy,31,-.12,alpha);
  }
  function behind(cast) {
    const {power,cx,cy}=cast;
    actors.save();
    glow(cx,cy+20,113,86,'#101144',power*.49,'source-over');
    glow(hero.x,base-17,91,24,'#293dff',power*.25);
    glow(cx,cy,85,69,'#2541f1',power*.33);
    drawLeaders(cast);
    actors.restore();
    eye(cast);
    actors.save();
    upward(cast);
    actors.restore();
  }
  function inFront(cast) {
    const {f,power,cy,cx,snap,hand}=cast;
    actors.save();
    rim({...cast,cx:mix(hand.x,cx,snap),cy:mix(hand.y,cy,.3+.44*snap)},'#d6fcff','#4b80ff','#3317ff');
    for(let i=1;i<=21;i++) {
      const t=(f/10+noise(i))%1;
      const angle=noise(i+37)*2*pi;
      const r=(21+t*74)*(1-.54*snap);
      const x=cx+Math.cos(angle)*r,y=cy+42+Math.sin(angle)*r*.84-t*72;
      const alpha=power*Math.sin(pi*t);
      const speck=new Path2D();
      speck.ellipse(x,y,1+noise(i+10)*3,.68,angle,0,pi*2);
      paint(speck,i%4?'#65baff':'#ffcf76',alpha,'lighter');
      if(i%9===0)glint(x,y,8,angle,alpha*.73,'#f3bdff');
    }
    actors.restore();
  }
  return {frame,behind,inFront,bolt};
})();
