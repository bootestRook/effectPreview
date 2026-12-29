'use strict';

const castFX=(()=>{
  const duration=.25;
  const base=hero.y+hero.dy;
  const clamp=v=>Math.max(0,Math.min(1,v));
  const mix=(a,b,t)=>a+(b-a)*t;
  // Effects use seconds on the same timeline as the gesture and projectile.
  function ease(age,start,end) {
    const t=clamp((age-start)/(end-start));
    return t*t*(3-2*t);
  }
  const noise=i=>{const v=Math.sin(12.9898*i)*43758.54;return v-Math.floor(v);};
  const sheets=Object.values(hero.sheets);
  const edge=surface(...[0,1].map(i=>Math.max(...sheets.map(s=>s.frame[i]))));
  function glow(x,y,w,h,color,alpha,blend='lighter') {
    actors.save();
    actors.translate(x,y);
    actors.scale(w,h);
    const g=actors.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);
    g.addColorStop(.42,color+'75');
    g.addColorStop(1,color+'00');
    actors.globalCompositeOperation=blend;
    actors.globalAlpha=alpha;
    actors.fillStyle=g;
    actors.fillRect(-1,-1,2,2);
    actors.restore();
  }
  // Short specular highlight. Draw a tapered cross, with the long axis following the surface.
  function glint(x,y,r,angle,alpha,color='#bbfaff') {
    if(alpha<=0)return;
    glow(x,y,r*.85,r*.85,color,alpha*.46);
    actors.save();
    actors.translate(x,y);
    actors.rotate(angle);
    const star=new Path2D();
    for(let i=0;i<8;i++){
      const a=i*pi/4;
      const len=i%2 ? r*.085 : i%4 ? r*.55 : r;
      star.lineTo(len*Math.cos(a),len*Math.sin(a));
    }
    paint(star,'#ffffff',alpha,'lighter');
    actors.restore();
  }
  function paint(path,color,alpha,blend='source-over') {
    actors.globalCompositeOperation=blend;
    actors.globalAlpha=alpha;
    actors.fillStyle=color;
    actors.fill(path);
  }
  // Both edges taper. Layer translucent colour, a hot fold and broken filaments.
  function ribbon(points,width,color,alpha,blend) {
    const path=new Path2D();
    for(const side of [1,-1]) {
      for(let j=0;j<points.length;j++) {
        const i=side===1?j:points.length-j-1;
        const prev=points[Math.max(0,i-1)],next=points[Math.min(points.length-1,i+1)];
        const dx=next.x-prev.x,dy=next.y-prev.y;
        const p=points[i],w=width*side*p.w/(Math.hypot(dx,dy)||1);
        path.lineTo(p.x-dy*w,p.y+dx*w);
      }
    }
    paint(path,color,alpha,blend);
  }
  // Subtract a displaced silhouette to light the edge facing the spell.
  function rim({pose,cx,cy,rimPower},hot,mid,cold) {
    if(!rimPower)return;
    const [w,h]=pose.sheet.frame,[px,py]=pose.sheet.pivot;
    const x=cx-hero.x,y=cy-base;
    edge.save();
    edge.clearRect(0,0,edge.canvas.width,edge.canvas.height);
    drawHero(pose,edge,px,py);
    edge.globalCompositeOperation='destination-out';
    edge.globalAlpha=.9;
    drawHero(pose,edge,px-x*.042,py+1.5);
    edge.globalCompositeOperation='source-in';
    const g=edge.createRadialGradient(px+x,py+y,0,px+x,py+y,98);
    g.addColorStop(0,hot);g.addColorStop(.5,mid);g.addColorStop(1,cold+'00');
    edge.fillStyle=g;
    edge.fillRect(0,0,w,h);
    edge.restore();
    actors.save();
    actors.globalCompositeOperation='lighter';
    actors.globalAlpha=rimPower*.86;
    actors.drawImage(edge.canvas,hero.x-px,base-py);
    actors.restore();
  }
  return {duration,ease,clamp,mix,noise,base,glow,glint,paint,ribbon,rim};
})();
