'use strict';
const $ = id => document.getElementById(id);
const map = surface(scene.width,scene.height);
const actors = $('actors').getContext('2d');
const hud = $('hud').getContext('2d');
const art = new Map();
const effects = new Map();
const hz=15, scale=scene.pixelsPerUnit;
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

// The nearest row in this fixed formation has one target. The default attack and the three initial skills all choose it.
function plan(skill,override) {
  const eligible=units.filter(u=>overlaps(u,...scene.worldOrigin,skill.search*scale));
  const target=eligible.sort((a,b)=>b.y-a.y)[0];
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
  if(skill.mode==='lightning') {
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
  }
  result.end=Math.max(skill.cast,...hits.map(h=>h.at+.2),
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
const cache=new Map();
function channels(frame) {
  if(cache.has(frame))return cache.get(frame);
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
  const pair=[shade.canvas,light.canvas];
  cache.set(frame,pair);
  if(cache.size>36)cache.delete(cache.keys().next().value);
  return pair;
}
function particle(key,age,x,y,zoom=1,angle=0) {
  const frame=effects.get(key)[Math.floor(age*30+1e-7)];
  if(!frame)return;
  const [shade,light]=channels(frame);
  actors.save();
  actors.translate(x,y);
  actors.rotate(angle);
  actors.scale(zoom,zoom);
  actors.drawImage(shade,frame.x,frame.y);
  actors.globalCompositeOperation='lighter';
  actors.drawImage(light,frame.x,frame.y);
  actors.restore();
}
function flight(p,time) {
  const f=p.flight;
  if(!f || time<f.visibleAt || time>=f.stopAt)return;
  const i=(time-p.start)*hz;
  const step=f.points[Math.floor(i)];
  const travel=step.visual+step.delta*(i%1);
  particle(f.key,time-f.visibleAt,f.origin.x+travel*f.dir.x,f.origin.y+travel*f.dir.y,1,Math.atan2(f.dir.x,-f.dir.y));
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
// Keep already launched missiles and particles alive across short custom cooldowns.
function castAges(p,time,repeat,lifetime=p.end) {
  const count=repeat ? Math.floor(time/p.interval+1e-9) : 0;
  const latest=Math.max(0,time-count*p.interval);
  const ages=[latest];
  for(let n=1;n<=count && latest+n*p.interval<lifetime;n++) ages.push(latest+n*p.interval);
  return ages.reverse();
}
function heroPose(clip,age) {
  const {sheets}=scene.hero;
  const action=sheets[clip];
  const span=action.count/action.fps;
  const idle=age>=span;
  const key=idle?'idle1':clip;
  const sheet=sheets[key];
  const frame=Math.floor((idle?age-span:age)*sheet.fps+1e-7)%sheet.count;
  return {key,sheet,frame};
}
function drawHero(pose) {
  const {sheet,frame}=pose;
  const [w,h]=sheet.frame, hero=scene.hero;
  actors.drawImage(art.get(sheet.file),frame%sheet.columns*w,Math.floor(frame/sheet.columns)*h,w,h,
    hero.x-sheet.pivot[0],hero.y+hero.dy-sheet.pivot[1],w,h);
}
function drawActors(p,time,repeat,basic) {
  const casts=castAges(p,time,repeat);
  const swords=basic ? castAges(basic,time,true) : [];
  const hits=[];
  for(const [sequence,ages] of [[p,casts],[basic,swords]]) {
    for(const age of ages)for(const hit of sequence.hits) {
      const past=age-hit.at;
      if(past>=0 && past<.2)hits.push({u:hit.u,at:time-past});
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
  for(const age of casts)for(const e of p.events) {
    if(e.key==='thunder' && age>=e.at)particle(e.key,age-e.at,e.x,e.y);
  }
  for(const u of units)monster(u,time,hits);
  for(const age of swords)flight(basic,age);
  for(const age of casts)flight(p,age);
  // A new missile can appear during an existing gesture. Finish the gesture before replaying it.
  function gestureAge(sequence,loops) {
    const interval=sequence.interval;
    const length=interval*Math.ceil(sequence.skill.cast/interval-1e-6);
    return loops ? time%length : time;
  }
  const mainAge=gestureAge(p,repeat);
  let pose=heroPose(p.skill.clip,mainAge);
  if(basic) {
    const swordAge=gestureAge(basic,true);
    if(mainAge-swordAge>=p.skill.cast && swordAge<basic.skill.cast)pose=heroPose(basic.skill.clip,swordAge);
  }
  drawHero(pose);
  for(const age of casts)for(const e of p.events) {
    if(e.key!=='thunder' && age>=e.at && age-e.at<e.life)particle(e.key,age-e.at,e.x,e.y,e.zoom);
  }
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
