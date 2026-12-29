'use strict';

// Left palm in the right-facing skill2.2 clip. The registered weapon bone is the other hand.
const fireCast=(()=>{
  const palm={bone:rig.bones.indexOf('zhujue_25')};
  const amber='#ff751c';
  const {duration,ease,clamp,mix,noise,base,glow,paint,ribbon,rim}=castFX;
  const sweepStart=.075,sweepSpan=.163;
  const sweepAt=t=>1-(1-clamp(t))**1.8;
  function frame(p,pose,age) {
    if(pose.key!==p.skill.clip)return null;
    const hand=worldPoint(palm,pose);
    const f=(age-p.start)*pose.sheet.fps;
    const power=ease(age,0,.088)*(1-ease(age,.212,duration));
    const x=hand.x+7*Math.cos(hand.angle),y=hand.y-5;
    // Curl off the extended palm, then tuck the flame behind the head on the firing line.
    const target=flightPosition(p,p.flight.visibleAt);
    const t=ease(age,p.start+.03,duration-.014);
    const cx=mix(x,target.x,t),cy=mix(y-8,target.y,t)-13*Math.sin(pi*t);
    const from=clamp((age-.115)/(duration-.115))**1.35;
    const to=sweepAt((age-sweepStart)/sweepSpan);
    const strength=ease(age,sweepStart,.126)*(1-ease(age,.18,duration));
    return {pose,age,f,power,x,y,cx,cy,t,from,to,strength};
  }
  // A turn around the body, low across the robe and up past the outstretched hand.
  function curl(u,offset=0) {
    const a=-.72+5.5*u;
    const r=61+offset-17*Math.exp(-u*17);
    const x=r*Math.cos(a)-6;
    const y=-74+x*.27+.32*r*Math.sin(a)-15*ease(u,.72,1);
    return {x:hero.x+x,y:base+y};
  }
  function tongues({f,from,to,strength},behind) {
    if(!strength)return;
    for(let j=0;j<3;j++) {
      const u=mix(from,to,.32+j*.29);
      if((u>.71)!==behind)continue;
      const c=curl(u),prev=curl(Math.max(0,u-.12));
      const angle=Math.atan2(c.x-prev.x,prev.y-c.y);
      const size=(.27+.057*j)*clamp((to-from)*3.7);
      actors.save();
      actors.globalAlpha=strength*(.57+.09*j);
      particle('fire',(f+7+j)/30,c.x,c.y,size,angle);
      actors.restore();
    }
  }
  function sweep({f,from,to,strength}) {
    if(!strength)return;
    for(let k=0;k<4;k++) {
      const points=[];
      for(let i=0;i<=52;i++){
        const v=i/52,u=mix(from,to,v);
        const phase=29*u-2.55*f+2.7*k;
        const twist=Math.sin(phase)+.55*Math.sin(2.3*phase+k);
        const drift=k===0?0:Math.sin(11*u+k*2-f*.8)*(4+k*1.6);
        const p=curl(u,drift+twist*4.7);
        // The upper edge breaks into swept flames while the base stays continuous.
        const crest=Math.max(0,Math.sin(21*u-1.6*f+2*k));
        const weight=Math.sin(pi*v)**.8;
        if(k)p.y-=weight*crest**3*(5+3*k);
        p.w=weight*(1+.44*twist);
        points.push(p);
      }
      if(k===0) {
        for(let i=4;i<52;i+=5) {
          const p=points[i];
          glow(p.x,p.y,36,34,'#ff5111',strength*p.w*.08);
        }
        ribbon(points,8,'#ee380b',strength*.44);
        ribbon(points,4.6,'#ff951d',strength*.42,'lighter');
      } else {
        ribbon(points,k<3?3:1,amber,strength*.34);
        ribbon(points,k<3?1:.5,k===3?'#fff0ad':'#ffb145',strength*.58,'lighter');
      }
    }
  }
  function behind(cast) {
    const {x,y,cx,cy,power,f,t}=cast;
    actors.save();
    tongues(cast,true);
    glow(x,y,43,44,amber,power*.46*(1-t));
    glow(hero.x,hero.y-9,86,21,amber,power*.13);
    glow(cx,cy,48,46,'#ff5810',power*.58);
    actors.globalAlpha=power;
    particle('fire',(f+5)/30,cx,cy,.24+.18*power+.18*t,-.55*clamp(-f)+.72*Math.sin(pi*t));
    glow(cx,cy+6,14,14,'#fff3a4',power);
    actors.restore();
  }
  // Eject embers along the tangent, then let the lightest ones drift upwards.
  function sparks({age:time,strength}) {
    if(!strength)return;
    for(let i=1;i<=52;i++) {
      const birth=noise(i),u=sweepAt(birth);
      const age=(time-sweepStart-sweepSpan*birth)*30;
      const life=1.6+noise(i+137)*2.1;
      if(age<=0 || age>=life)continue;
      const fade=Math.sin(pi*age/life)*strength;
      const {x,y}=curl(u,(noise(i+98)-.5)*25);
      const a=5.5*u+.85+(noise(i+312)-.5)*1.5;
      const speed=(3+noise(i+597)*7)/(1+.16*age);
      const dx=speed*Math.cos(a),dy=speed*.52*Math.sin(a)-age*1.15;
      const px=x+dx*age,py=y+dy*age;
      const r=.25+.69*noise(i+82);
      const streak=new Path2D();
      streak.ellipse(px,py,r*(1+speed*.36),r*.72,Math.atan2(dy,dx),0,2*pi);
      if(r>.8)glow(px,py,5,5,'#ff6917',fade*.38);
      paint(streak,'#ffc353',fade,'lighter');
    }
  }
  function inFront(cast) {
    const {x,y,power,t}=cast;
    actors.save();
    rim(cast,'#ffcd6c',amber,'#f43d08');
    tongues(cast,false);
    sweep(cast);
    sparks(cast);
    glow(x,y,32,32,amber,power*.28*(1-t));
    actors.restore();
  }
  return {frame,behind,inFront};
})();
