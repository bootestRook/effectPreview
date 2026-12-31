'use strict';
const $ = id => document.getElementById(id);
const map = surface(scene.width,scene.height);
const actors = $('actors').getContext('2d');
const hud = $('hud').getContext('2d');
const art = new Map();
const effects = new Map();
const hz=15, scale=scene.pixelsPerUnit;
const timeEpsilon=1e-9;
const units = scene.monsters.map(u => {
  const m=scene.models[u.type];
  return {...u,m,cx:u.x,cy:u.y-m.halfHeight,rx:m.halfWidth,ry:m.halfHeight};
});
const seconds = ticks => ticks/hz;
const ticks = duration => Math.ceil(duration*hz-1e-6);

function overlaps(u,x,y,radius) {
  const dx=Math.max(0,Math.abs(x-u.cx)-u.rx);
  const dy=Math.max(0,Math.abs(y-u.cy)-u.ry);
  return dx*dx+dy*dy<=radius*radius;
}

// A swept sphere against the target box is a ray against two slabs and four round corners.
function contact(u,origin,dir,r) {
  const x=origin.x-u.cx, y=origin.y-u.cy;
  function slab(a,b) {
    const x0=dir.x ? (-a-x)/dir.x : Math.abs(x)<=a ? -Infinity : Infinity;
    const x1=dir.x ? (a-x)/dir.x : Infinity;
    const y0=(-b-y)/dir.y, y1=(b-y)/dir.y;
    const start=Math.max(0,Math.min(x0,x1),Math.min(y0,y1));
    return start<=Math.min(Math.max(x0,x1),Math.max(y0,y1)) ? start : Infinity;
  }
  let at=Math.min(slab(u.rx+r,u.ry),slab(u.rx,u.ry+r));
  for(const a of [x-u.rx,x+u.rx]) for(const b of [y-u.ry,y+u.ry]) {
    const d=-(a*dir.x+b*dir.y);
    const delta=r*r-(a*a+b*b-d*d);
    if (d>=0 && delta>=0) at=Math.min(at,Math.max(0,d-Math.sqrt(delta)));
  }
  return at;
}

function plan(skill,override,form=0) {
  const target=skill.mode==='charge' ? null : units
    .filter(u=>overlaps(u,...scene.worldOrigin,skill.search*scale)).sort((a,b)=>b.y-a.y)[0];
  const start=seconds(skill.spawn);
  const cd=override ?? skill.cd;
  const interval=override==null ? seconds(skill.cycle) : Math.max(seconds(1),cd);
  const events=[], hits=[], phases=[{at:0,name:skill.mode==='basic'?'挥剑':'施法'}];
  const result={target,start,cd,interval,events,hits,phases,skill};
  function event(key,at,x,y,zoom=1,life=Infinity) {
    events.push({key,at,x,y,zoom,life});
  }
  function area(center,time) {
    const at=time+seconds(ticks(skill.splashDelay));
    for(const u of units) {
      if(!overlaps(u,center.x,center.y,skill.splashRadius*scale))continue;
      hits.push({u,at,ratio:skill.damage[1]});
      if(skill.buff) {
        const zoom=skill.shockScale*Math.min(u.rx,u.ry)*2/scale;
        event('shock',at,u.cx,u.cy-skill.shockOffset*scale,zoom,skill.shockLife);
      }
    }
  }
  if(skill.mode==='charge') {
    // The chain across the middle of the wall starts at y=1068. World +Z is screen up.
    const origin={x:scene.worldOrigin[0],y:1068},dir={x:0,y:-1};
    const stopAt=start+skill.distance/skill.speed;
    result.charge={origin,dir,stopAt};
    result.form=form;
    phases.push({at:start,name:['跑步冲锋','骑马冲锋','战车冲锋'][form]});
    for(const u of units) {
      const distance=contact(u,origin,dir,skill.radius*scale);
      if(distance>skill.distance*scale)continue;
      hits.push({u,at:start+seconds(ticks(distance/(skill.speed*scale))),ratio:skill.damage[0]});
    }
    hits.sort((a,b)=>a.at-b.at);
  } else if(skill.mode==='lightning') {
    event('thunder',start,target.x,target.y);
    const at=start+seconds(ticks(skill.strikeDelay));
    for(const u of units) if(overlaps(u,target.x,target.y,skill.radius*scale)) hits.push({u,at,ratio:skill.damage[0]});
    area(target,at);
    phases.push({at:start,name:'聚雷'},{at,name:'落雷'},{at:at+seconds(ticks(skill.splashDelay)),name:'麻痹'});
  } else {
    const origin={x:scene.hero.x,y:scene.hero.y-skill.offset*scale};
    const dx=target.cx-origin.x,dy=target.cy-origin.y,len=Math.hypot(dx,dy);
    const dir={x:dx/len,y:dy/len};
    const queue=units.map(u=>({u,d:contact(u,origin,dir,skill.radius*scale)})).sort((a,b)=>a.d-b.d);
    const firstContact=queue[0].d;
    const points=[];
    let distance=0, visual=0, visibleAt, stopAt;
    for(let tick=skill.spawn;distance<skill.distance*scale;tick++) {
      const at=seconds(tick);
      const recent=skill.through ? hits.filter(h=>at-h.at<skill.slowTime).length : 0;
      const loss=recent ? Math.min(skill.speed*skill.slowMax,recent/skill.slowDivisor) : 0;
      distance+=(skill.speed-loss)*scale/hz;
      // EntityTransformBinder catches up over 1.5 fixed steps.
      points.push({visual,delta:(distance-visual)/1.5});
      visual+=(distance-visual)/1.5;
      if(visibleAt===undefined && distance>=skill.reveal*scale) visibleAt=at;
      while(queue.length && queue[0].d<=distance) {
        const {u}=queue.shift();
        hits.push({u,at,ratio:skill.damage[0]});
        if(skill.mode==='burst') {
          event('burst',at,u.x,u.y);
          area(u,at);
        } else if(skill.mode==='pierce') {
          event('shard',at,u.cx,u.cy,1,skill.hitLife);
          phases.push({at,name:'命中第 '+hits.length+' 个目标'});
        }
        if(hits.length>=skill.through+1) { stopAt=at; break; }
      }
      if(stopAt!==undefined || distance>=skill.distance*scale || origin.y+distance*dir.y < -200) {
        stopAt=at; break;
      }
    }
    phases.splice(1,0,{at:visibleAt,name:{fire:'火球飞行',ice:'冰刺飞行',blade:'飞剑飞行'}[skill.flight]});
    if(skill.mode==='basic')phases.push({at:stopAt,name:'飞剑命中'});
    if(skill.mode==='burst') phases.push({at:stopAt,name:'爆炸'});
    result.flight={origin,dir,points,visibleAt,stopAt,key:skill.flight};
    if(skill.mode==='basic')result.flight.range=firstContact;
  }
  result.end=Math.max(skill.cast,result.charge?.stopAt??0,...hits.map(h=>h.at+.2),
    ...events.map(e=>e.at+Math.min(e.life,effects.get(e.key).length/30)));
  if(result.end<cd)phases.push({at:result.end,name:'冷却中'});
  phases.push({at:Math.max(cd,result.end),name:'就绪'});
  return result;
}

// Decode lossless dual-pass Unity captures. RGB stores emitted light, A stores occlusion.
async function unpack(name,encoded) {
  const zip=Uint8Array.fromBase64 ? Uint8Array.fromBase64(encoded) : Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
  const data=await new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const frames=[];
  for(let i=0;i<data.byteLength;) {
    const [x,y,w,h]=new Int32Array(data,i,4);
    const pixels=new Uint8ClampedArray(data,i+16,w*h*4);
    frames.push({x,y,w,h,pixels});
    i+=pixels.length+16;
  }
  effects.set(name,frames);
}
function surface(w,h) {
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  return c.getContext('2d');
}
// The baked clips contain a fixed set of frames. Concurrent casts reuse each pair
// even when the visible effects together span more than one clip.
function channels(frame) {
  if(frame.channels)return frame.channels;
  const {pixels,w,h}=frame;
  const light=surface(w,h), shade=surface(w,h);
  const a=new ImageData(w,h), b=new ImageData(w,h);
  a.data.set(pixels);
  for(let p=3;p<pixels.length;p+=4) {
    b.data[p]=pixels[p];
    a.data[p]=255;
  }
  light.putImageData(a,0,0);
  shade.putImageData(b,0,0);
  frame.channels=[shade.canvas,light.canvas];
  return frame.channels;
}
function particle(key,age,x,y,zoom=1,angle=0,opacity=1) {
  const frame=effects.get(key)[Math.floor(age*30+1e-7)];
  if(!frame||!opacity)return;
  const [shade,light]=channels(frame);
  actors.save();
  actors.globalAlpha*=opacity;
  actors.translate(x,y);
  actors.rotate(angle);
  actors.scale(zoom,zoom);
  actors.drawImage(shade,frame.x,frame.y);
  actors.globalCompositeOperation='lighter';
  actors.drawImage(light,frame.x,frame.y);
  actors.restore();
}
function chargePosition(p,time) {
  const {origin,dir}=p.charge;
  const travel=(time-p.start)*p.skill.speed*scale;
  return {x:origin.x+dir.x*travel,y:origin.y+dir.y*travel};
}
function flightPosition(p,time) {
  const f=p.flight;
  const i=(time-p.start)*hz;
  const step=f.points[Math.floor(i)];
  const travel=step.visual+step.delta*(i%1);
  return {x:f.origin.x+travel*f.dir.x,y:f.origin.y+travel*f.dir.y};
}
function flight(p,time,density=0,castAt=0) {
  const f=p.flight;
  if(p.skill.mode==='basic') {
    const style=swordStyleAt(castAt+p.start);
    if(style!=='original')return drawSword(p,time,castAt,style);
  }
  if(!f || time+timeEpsilon<f.visibleAt || time+timeEpsilon>=f.stopAt)return;
  const {x,y}=flightPosition(p,time);
  const size=1-density*(f.key==='fire'?.47:.31);
  particle(f.key,time-f.visibleAt,x,y,size,Math.atan2(f.dir.x,-f.dir.y));
}
function drawEvents(states,behind) {
  for(const {p,ages,density} of states)for(const age of ages)for(const e of p.events) {
    const storm=e.key==='thunder';
    const elapsed=age-e.at;
    if(storm!==behind || elapsed< -timeEpsilon || elapsed>=e.life)continue;
    let size=e.zoom,opacity=1;
    if(density && e.key!=='shock') {
      // Fade only the afterglow. The thunder clip starts charging before its hit.
      const since=storm?age-p.hits[0].at:elapsed;
      const span=Math.max(.1,p.interval);
      size*=1-.36*density;
      opacity=1-density*castFX.ease(since,.32*span,span);
    }
    particle(e.key,elapsed,e.x,e.y,size,0,opacity);
  }
}
const redMask=surface(256,280);
function monster(u,t,hits) {
  const {m}=u;
  const image=art.get(m.idle[(u.frame+Math.floor(t*m.fps))%m.idle.length]);
  const w=m.width*m.scale,h=m.height*m.scale;
  const x=u.x-w*m.pivotUnity[0],y=u.y-h*(1-m.pivotUnity[1]);
  actors.drawImage(image,x,y,w,h);
  const since=Math.min(...hits.filter(h=>h.u===u && t>=h.at).map(h=>t-h.at));
  if(since>=.2)return;
  redMask.clearRect(0,0,256,280);
  redMask.drawImage(image,0,0,w,h);
  redMask.globalCompositeOperation='source-in';
  redMask.fillStyle='#f00';
  redMask.fillRect(0,0,256,280);
  redMask.globalCompositeOperation='source-over';
  actors.save();
  actors.globalCompositeOperation='lighter';
  actors.globalAlpha=since<.05?1:Math.pow(1-since,Math.floor(since*30));
  actors.drawImage(redMask.canvas,x,y);
  actors.restore();
}
// Use the same boundary for the timeline, the HUD and the effect frames.
function cycleAge(time,interval) {
  return Math.max(0,time-Math.floor((time+timeEpsilon)/interval)*interval);
}
// Keep already launched missiles and particles alive across short custom cooldowns.
function castAges(p,time,repeat,lifetime=p.end) {
  if(!repeat)return [time];
  const latest=cycleAge(time,p.interval);
  const ages=[latest];
  for(let n=1;n*p.interval<=time+timeEpsilon && latest+n*p.interval<lifetime;n++)ages.push(latest+n*p.interval);
  return ages.reverse();
}
function castState(p,time,repeat,compact=false) {
  // Fast projectiles can repeat inside one gesture.
  const span=p.interval*Math.max(1,Math.ceil(p.skill.cast/p.interval-1e-6));
  const index=repeat?Math.floor((time+timeEpsilon)/span):0;
  const gesture=Math.max(0,time-index*span);
  // A fresh seed per playback gives each swing a repeatable choice when seeking.
  const {clips}=p.skill;
  const clip=clips.length===1?clips[0]:clips[Math.floor(castFX.noise(swingSeed+index)*clips.length)];
  const ages=castAges(p,time,repeat);
  const density=compact&&repeat&&p.skill.mode!=='basic'?1-castFX.ease(p.interval,.22,.64):0;
  return {p,ages,density,repeat,elapsed:ages.at(-1),gesture,clip};
}
function heroPose(clip,age) {
  const {sheets}=scene.hero;
  const action=sheets[clip];
  const frame=Math.floor(age*action.fps+1e-7);
  if(frame<action.count)return {key:clip,sheet:action,frame};
  return {key:'idle',sheet:sheets.idle,frame:(frame-action.count)%sheets.idle.count};
}
function drawHero(pose,ctx=actors,x=scene.hero.x,y=scene.hero.y+scene.hero.dy) {
  const {sheet,frame}=pose;
  const [w,h]=sheet.frame;
  ctx.drawImage(art.get(sheet.file),frame%sheet.columns*w,Math.floor(frame/sheet.columns)*h,w,h,
    x-sheet.pivot[0],y-sheet.pivot[1],w,h);
}
function drawActors(states,time,casting) {
  const hits=[];
  for(const {p,ages} of states) {
    for(const age of ages)for(const hit of p.hits) {
      const past=age-hit.at;
      if(past>=-timeEpsilon && past<.2)hits.push({u:hit.u,at:time-Math.max(0,past)});
    }
  }
  actors.drawImage(map.canvas,0,0);
  const shadow=art.get(scene.shadow);
  actors.globalAlpha=.8;
  for(const u of units) {
    const w=u.type==='guard'?91:65;
    actors.drawImage(shadow,u.x-w/2,u.y+(u.type==='bird'?8:-14),w,27);
  }
  actors.globalAlpha=1;
  drawEvents(states,true);
  for(const u of units)monster(u,time,hits);
  // Simultaneous core casts share a pose, but each keeps its own wind-up and impacts.
  let main,sword;
  for(const state of states) {
    if(state.p.skill.mode==='basic')sword=state;
    else if(!main||state.gesture<main.gesture-timeEpsilon)main=state;
  }
  if(!main || (sword && main.gesture-sword.gesture+timeEpsilon>=main.p.skill.cast))main=sword;
  const pose=heroPose(main.clip,main.gesture);
  const windups=[];
  if(casting && casting!==rotatingCast)for(const {p,gesture} of states) {
    const fx=casting[p.skill.mode];
    if(!fx || gesture>=(fx.duration??castFX.duration))continue;
    // Only the gesture on screen can leave a fingertip trail.
    if(casting===compactEffects && gesture-main.gesture>timeEpsilon)continue;
    const frame=fx.frame(p,pose,gesture);
    if(frame)windups.push({fx,frame});
  }
  for(const {fx,frame} of windups)fx.behind(frame,windups.length>1);
  for(const {p,ages,density} of states)if(p.charge) {
    for(const age of ages)goldenCharge.draw(p,age,density);
  }
  // The released spear must stay clear of the frost and converging facets.
  for(const {p,ages,density} of states)for(const age of ages)flight(p,age,density,time-age);
  drawHero(pose);
  // Limit additive light on the robe when more than one element is casting.
  const light=Math.max(1,windups.reduce((sum,w)=>sum+w.frame.power,0));
  for(const {fx,frame} of windups) {
    frame.rimPower=frame.power/light;
    fx.inFront?.(frame);
  }
  if(casting===rotatingCast)rotatingCast.draw(states,time);
  drawEvents(states,false);
  return pose;
}

const pi=Math.PI;
function place(ctx, layer) {
  const [x,y,w,h] = layer.rect;
  const img = art.get(layer.file);
  if (layer.rotate) {
    ctx.translate(x+w/2,y+h/2);
    ctx.rotate(layer.rotate*pi/180);
    ctx.drawImage(img,-w/2,-h/2,w,h);
  } else if (layer.leftRight) {
    const edge = layer.leftRight;
    const cap = Math.min(w/2,edge);
    const mid = img.width/2;
    ctx.drawImage(img,0,0,edge,img.height,x,y,cap,h);
    if (w > 2*cap) {
      const sw = Math.max(2,img.width-2*edge);
      ctx.drawImage(img,mid-sw/2,0,sw,img.height,x+cap-.25,y,w-2*cap+.5,h);
    }
    ctx.drawImage(img,img.width-edge,0,edge,img.height,x+w-cap,y,cap,h);
  } else {
    if (layer.fraction) {
      ctx.beginPath();
      ctx.moveTo(x+w/2,y+h/2);
      ctx.arc(x+w/2,y+h/2,w,pi/2,pi/2+2*pi*layer.fraction);
      ctx.clip();
    }
    ctx.drawImage(img,x,y,w,h);
  }
}

function drawText(l) {
  const [x,y,w,h] = l.rect;
  const cx = l.align==='left' ? x : x+w/2;
  const cy = y+h/2;
  hud.font = l.size+'px '+l.font;
  hud.textAlign = l.align;
  hud.textBaseline = 'middle';
  hud.lineJoin = 'round';
  if (l.name === 'levelName' || l.name === 'energy' || l.name === 'xpLevel' || l.name==='cost' || l.name.startsWith('skillLevel')) {
    hud.strokeStyle = l.name==='levelName' ? '#ffffff80' : '#1b1724db';
    hud.lineWidth = l.name==='levelName' ? 1.5 : 3;
    hud.strokeText(l.text,cx,cy);
  }
  hud.fillStyle = l.color;
  hud.fillText(l.text,cx,cy);
}
