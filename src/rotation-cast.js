'use strict';

const rotatingCast=(()=>{
  const {base,ease,glow,glint,noise,paint,ribbon}=castFX;
  const lifetime=.4;
  // Offsets from the character's root, ordered clockwise from the lower left.
  const layouts={
    1:[[0,-156]],
    2:[[-45,-132],[45,-132]],
    3:[[-45,-132],[0,-178],[45,-132]],
    4:[[-36,-132],[-36,-178],[36,-178],[36,-132]]
  };

  function active(states,time) {
    const recent=[],next=[];
    let count=0,total=0;
    for(const {p,ages,elapsed,repeat} of states) {
      if(p.skill.mode==='basic')continue;
      count++;
      // Count actual releases, including casts inside an unfinished gesture.
      // Deriving the cursor from the clock also makes seeking and replay exact.
      total+=repeat?1+Math.floor((time+timeEpsilon)/p.interval):1;
      for(const age of ages) {
        if(age+timeEpsilon<lifetime)recent.push({skill:p.skill,age});
      }
      if(repeat)for(let dt=p.interval-elapsed;dt<lifetime;dt+=p.interval)next.push(dt);
    }
    // Stable ties retain skill-bar order. Only the last N releases can own a slot.
    recent.sort((a,b)=>Math.abs(b.age-a.age)<timeEpsilon?0:b.age-a.age);
    const live=recent.slice(-count);
    next.sort((a,b)=>a-b);
    return live.map(({skill,age},i)=>{
      const slot=(total-live.length+i)%count;
      const [dx,dy]=layouts[count][slot];
      // A faster cast can reuse this position. Finish its predecessor just in time.
      const reuse=next[count-live.length+i];
      const duration=reuse===undefined?lifetime:Math.min(lifetime,age+reuse);
      return {skill,age,slot,duration,x:hero.x+dx,y:base+dy};
    });
  }

  // Keep the fine linework in a shared high-resolution texture for each element.
  function mark(paint) {
    const c=surface(144,144);
    c.scale(3,3);
    c.translate(24,24);
    function face(d,...colors) {
      const path=new Path2D(d);
      if(colors.length===1)c.fillStyle=colors[0];
      else {
        const g=c.createLinearGradient(0,-17,0,16);
        colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
        c.fillStyle=g;
      }
      c.fill(path);
    }
    paint(face);
    return c.canvas;
  }

  const flameEdge=new Path2D('M-2 -19 C1 -11 -9 -10 -7 -1 Q-11 -3 -10 -8 C-19 5 -9 16 0 16 C12 16 17 3 9 -7 Q10 -2 6 0 C10 -8 2 -16 -2 -19Z');
  const fire=mark(face=>{
    face(flameEdge,'#ffc051','#ff7511','#f63806','#ae1905');
    face('M-1 -16 C4 -8 -7 -6 -4 2 Q-10 1 -11 -4 C-12 5 -7 14 1 14 C8 13 13 6 11 -2 Q10 3 5 4 C9 -5 4 -12 -1 -16Z',
      '#fff6b0','#ffce32','#ff8314','#ffe362');
    face('M-4 11 C-12 2 4 1 1 -10 C10 2 -5 3 2 9 Q7 7 8 3 C8 14 0 17 -4 11Z',
      '#fff593','#fffde5','#ffeb75');
    face('M-2 5 C-6 12 3 14 6 8 Q2 12 0 8 Q-1 7 -2 5Z','#fffef9');
    face('M-12 -9 Q-13 -13 -8 -16 Q-8 -12 -12 -9M10 -10 L8 -14 L11 -12Z','#ffd365');
  });
  const ice=mark(face=>{
    face('M0 -20 L9 4 L0 17 L-9 4Z','#edffff','#90f5ff','#1d78db');
    face('M0 -18 L-7 4 L-1 10Z','#84faff','#149ae7','#0652a1');
    face('M0 -18 L7 4 L1 9Z','#ffffff','#c2ffff','#389ee9');
    face('M-7 4 L0 0 L7 4 L0 15Z','#67e6ff','#d8ffff','#217fcf');
    face('M-6 4 L0 6 L0 14Z','#1680cc');
    face('M0 -20 L1.6 1 L0 12 L-1 2Z','#f8ffff');
    face('M-15 -6 L-8 1 L-4 13 L-12 7Z M15 -6 L8 1 L4 13 L12 7Z',
      '#edffff','#73eeff','#1869c5');
    face('M-15 -6 L-8 1 L-5 10Z M15 -6 L8 1 L5 10Z','#ccffff');
    face('M-10 8 L0 15 L10 8 L0 18Z','#bafaff');
  });
  const thunder=mark(face=>{
    face('M11 -19 L-2 -10 L-12 3 L-2 3 L-10 20 L12 -5 L3 -5Z',
      '#8297ff','#2527dd','#3e18d3');
    face('M10 -18 L-9 1 L0 1 L-9 19 L10 -4 L1 -4Z',
      '#eadeed','#47cfff','#b9aaff');
    face('M9 -17 L-6 0 L2 0 L-7 16 L7 -3 L-1 -3Z','#fffaff');
    face('M-5 -3 L-9 -8 L-14 -7 L-17 -14 L-15 -5 L-10 -6 L-7 0Z M5 2 L9 7 L14 4 L13 12 L17 2 L10 5 L7 0Z',
      '#c4a6ff','#86faff','#866dff');
    face('M-14 5 L-16 10 L-12 7Z M11 -10 L15 -14 L13 -9Z','#ceeaff');
  });
  function stamp(image,alpha=1) {
    actors.globalAlpha=alpha;
    actors.drawImage(image,-24,-24,48,48);
  }

  // The flame catches from the wick and burns away along a second, uneven edge.
  function ignite(t) {
    const rise=ease(t,0,.26),burn=ease(t,.52,.84);
    const heat=(.24+.76*ease(t,0,.15))*(1-ease(t,.54,.92));
    const front=12-38*rise,back=25-53*burn;
    glow(0,2,25,24,'#ff4806',heat*.8);
    const mask=new Path2D();
    for(let x=-20;x<=20;x+=2) {
      mask.lineTo(x,front+3*Math.sin(x*.5+t*15)+1.6*Math.cos(x*1.4-t*19));
    }
    for(let x=20;x>=-20;x-=2) {
      mask.lineTo(x,back+4*Math.cos(x*.7-t*22)+2*Math.sin(x*1.7));
    }
    actors.save();
    actors.clip(mask);
    stamp(fire);
    actors.clip(flameEdge);
    glow(0,burn?back:front,19,7,'#fff386',.94);
    actors.restore();

    // Staggered tongues leave the top open, even at full ignition.
    for(const side of [-1,1]) {
      const points=[];
      for(let i=0;i<=18;i++) {
        const v=i/18;
        const wave=9*v-23*t+side*2.4;
        const radius=6+rise*7+3*burn;
        const x=side*(radius*Math.sin(v*2.45)+v*4.4*Math.sin(wave));
        const y=10-(10+rise*(16+5*side+3*Math.sin(14*t)))*v-4*burn;
        points.push({x,y,w:Math.sin(pi*v)**.65*(1.38-v)*(1+.4*Math.cos(wave))});
      }
      const lick=heat*(.92-.52*ease(t,.21,.43)+.36*burn);
      ribbon(points,4.7,'#f84208',lick*.69);
      ribbon(points,2.2,'#ff8514',lick*.79,'lighter');
      ribbon(points,.84,'#ffe88a',lick,'lighter');
    }
    glint(0,6,12,-.25,1-ease(t,.06,.29),'#ffad32');
    glow(0,4-12*burn,12,14,'#ff9b16',heat*.68);
    for(let i=1;i<=13;i++) {
      const u=(t-.46-noise(i)*.22)/.32;
      if(u<=0||u>=1)continue;
      const x=(i%2?1:-1)*(3+noise(i+51)*9+10*u);
      const y=10-15*noise(i+36)-u*(12+9*noise(i+18));
      const a=Math.sin(pi*u);
      const spark=new Path2D();
      spark.ellipse(x,y,.73+noise(i+6)*.64,3.1-1.8*u,x*.047,0,2*pi);
      paint(spark,'#f64b0a',a);
      glow(x,y,4,6,'#ff5808',a*.72);
      paint(spark,'#ffbf43',a,'lighter');
    }
  }

  // The same crystal is cut into six faces. The centre forms first, then the
  // outer ridges lock in. On release each face breaks along its own seam.
  const cuts=[[0,-26],[25,-12],[25,10],[0,26],[-25,10],[-25,-12]];
  function freeze(t) {
    const growth=ease(t,0,.22),breakup=ease(t,.53,.91);
    const cold=(.28+.72*growth)*(1-ease(t,.6,.92));
    const crack=ease(t,.45,.54)*(1-ease(t,.55,.69));
    glow(0,0,26,23,'#054689',Math.sin(pi*breakup)*.35,'source-over');
    glow(0,0,25,25,'#1478ee',cold*.77);
    if(t>=.27&&t<.53)stamp(ice);
    else for(let i=0;i<cuts.length;i++) {
      const [x,y]=cuts[i],[nx,ny]=cuts[(i+1)%cuts.length];
      const delay=[0,.087,.044,.044,.087,0][i];
      const join=ease(t,delay,.18+delay);
      const split=ease(t,.53+delay*.6,.89+delay);
      const size=join*(1-split**1.7);
      if(size<=0)continue;
      actors.save();
      actors.translate((x+nx)*.47*split,2+(y+ny)*.46*split);
      actors.rotate((i%2?1:-1)*split*.76);
      actors.scale(size*(.53+.47*join),size);
      actors.translate(0,-2);
      const face=new Path2D();
      face.moveTo(0,2);face.lineTo(x,y);face.lineTo(nx,ny);
      actors.clip(face);
      stamp(ice,1-split*.42);
      glow(0,2,12,12,'#c2ffff',split);
      actors.restore();
    }
    glow(0,12-23*growth,6,10,'#64dbff',cold*.34*(1-ease(t,.22,.4)));
    glint(0,2,15,-.15,1-ease(t,.03,.2));
    glint(0,-16,10,.14,growth*(1-ease(t,.19,.39))*.71);
    glint(0,1,20,-.32,crack);
    glow(0,0,27,3,'#94ebff',crack*.6);
    for(let i=0;i<9;i++) {
      const a=2*pi*i/9+noise(i)*.46;
      const r=7+noise(i+8)*7+10*(1-growth)+12*breakup;
      const x=r*Math.cos(a),y=r*Math.sin(a)*.85;
      const light=(1-growth)*.84+Math.sin(pi*breakup);
      const b=(1+noise(i+21)*2.2)*light;
      if(!b)continue;
      actors.save();
      actors.translate(x,y);
      actors.rotate(a+1.2+breakup);
      const chip=new Path2D();
      chip.moveTo(0,-b*1.4);chip.lineTo(b*.54,0);chip.lineTo(0,b);chip.lineTo(-b*.64,0);
      paint(chip,'#167dc8',light);
      paint(chip,'#b9ffff',light*.88,'lighter');
      actors.restore();
    }
  }

  function discharge(t) {
    const strike=ease(t,0,.17),cut=ease(t,.55,.77);
    const charge=(.3+.7*strike)*(1-ease(t,.57,.91));
    const echo=ease(t,.51,.61)*(1-ease(t,.62,.82));
    glow(0,0,25,25,'#4931ff',charge*.78);
    // Strike from tip to tip. Both ends snap back into a last white contact.
    if(strike>0&&cut<1) {
      actors.save();
      const band=new Path2D();
      band.rect(-22,-21*(1-cut),44,42*strike*(1-cut));
      actors.clip(band);
      stamp(thunder,.9+.1*Math.cos(t*30));
      actors.restore();
    }
    const pulse=(.27+.73*strike)*(1-ease(t,.16,.32))+.81*echo;
    const bend=2.8*Math.sin(t*40);
    for(const side of [-1,1]) {
      const reach=.88-.22*strike+.34*echo;
      const end={x:side*(20*reach+bend),y:side*(-12+24*cut)};
      const elbow={x:side*(12+bend),y:side*(4+bend)};
      const amp=(.16+Math.sin(19*t+side)*.12+pulse*.72)*(1-ease(t,.72,.95));
      thunderCast.bolt([{x:side*6*cut,y:side*4},elbow,end],side<0?57:31,.91,amp);
      glint(end.x,end.y,5,.12,amp*.8,'#7dc5ff');
    }
    // Break the channel into two short, disconnected filaments.
    const gap=ease(t,.67,.95),arc=1-ease(t,.74,.98);
    for(const side of [-1,1]) {
      const tip={x:side*10,y:-side*19};
      const kink={x:side*(-6+gap*11)+bend,y:-side*(1+10*gap)};
      const root={x:side*gap*9,y:-side*gap*9};
      const strength=side>0?.37:.1+.27*strike;
      thunderCast.bolt([root,kink,tip],side<0?7:21,1.14*(1-.41*cut),arc*(strength-.16*strike+.62*cut));
      glint(tip.x,tip.y,6,.2,arc*cut*.75,'#97acff');
    }
    glint(9-18*strike,-18+36*strike,9,-.52,1-ease(t,.09,.24),'#91bfff');
    glint(0,0,11+9*echo,-.22,pulse,'#918cff');
  }

  const elements={burst:ignite,pierce:freeze,lightning:discharge,charge:goldenCharge.mark};
  function draw(states,time) {
    for(const {skill,age,x,y,duration} of active(states,time)) {
      const t=age/duration;
      actors.save();
      actors.translate(x,y);
      actors.imageSmoothingQuality='high';
      glow(0,0,23,24,'#201533',.68*(1-ease(t,.55,.93)),'source-over');
      elements[skill.mode](t);
      actors.restore();
    }
  }
  return {active,draw};
})();
