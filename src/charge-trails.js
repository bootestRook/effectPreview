'use strict';

// All motion comes from the cast clock, including airborne sparks and cloth.
// No accumulated history: replay, seeking, and simultaneous casts agree.
const chargeTrails=(()=>{
  const {ribbon,glow,glint,ease,noise}=castFX;
  const c=actors;
  const edge=surface(340,480);
  // A twisting strip has a bright lip, a shaded underside and a second
  // filament that breaks away as the main fabric turns edge-on.
  function silk(points,width,power,phase) {
    const lip=[],thread=[];
    for(let i=0;i<points.length;i++) {
      const p=points[i],u=i/(points.length-1);
      const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
      const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;
      const tilt=Math.sin(phase-u*9);
      const w=p.w*width;
      const offset=(n,k)=>({x:p.x-n*dy/len,y:p.y+n*dx/len,w:k});
      lip.push(offset(w*tilt*.86,p.w*.77));
      thread.push(offset(w*(1.4+.54*Math.cos(phase-u*16)),p.w));
      p.w*=.16+.84*Math.abs(tilt);
    }
    const start=points[0],end=points.at(-1);
    const g=c.createLinearGradient(start.x,start.y,end.x,end.y);
    g.addColorStop(0,'#ec8513');g.addColorStop(.24,'#fff3a9');
    g.addColorStop(.53,'#ffbd3a');g.addColorStop(.83,'#e58115');g.addColorStop(1,'#ffb63500');
    // Soft, translucent fringes preserve the silhouette against pale terrain.
    for(const w of [2.1,1.65,1.3])ribbon(points,width*w,'#ff9d0b',power*.078,'lighter');
    ribbon(points,width,g,power*.76);
    ribbon(points,width*.54,'#ffb737',power*.39,'lighter');
    ribbon(lip,1.6,'#fff3ba',power*.9,'lighter');
    ribbon(thread,.8,'#ffd472',power*.87,'lighter');
  }
  function streamers(info,age,travel,power) {
    const {width,rear}=info;
    c.save();
    for(const d of [-1,1]) {
      const path=[],t=age*12+d*1.24;
      const start=-15+10*d;
      const end=Math.min(rear+85+26*d+13*Math.sin(t*.51),travel+23);
      for(let i=0;i<=44;i++) {
        const u=i/44;
        // The wave travels backwards from the shoulders, so a fold lags
        // behind its origin instead of swaying with the entire figure.
        const wave=Math.sin(t-u*10.5),curl=Math.sin(t*1.32-u*17);
        const flutter=(13*wave+6*curl)*u;
        const x=d*(width*(.27+.7*ease(u,0,.28)-.52*ease(u,.66,1))+flutter*1.55);
        const y=start+(end-start)*u+10*Math.sin(t-u*7)*u;
        path.push({x,y,w:Math.sin(pi*u)**.58*(1.24-.58*u)});
      }
      silk(path,info.silk*(1-.17*d),power,t);
      for(let j=0;j<18;j++) {
        const n=j+24*d,u=(age*(1.4+noise(n)*1.3)+noise(n+6))%1;
        const x=d*(width*(.45+.73*noise(n+1))+u*24*Math.sin(n));
        const y=-39+u*(end+32);
        const intensity=power*Math.sin(u*pi);
        if(j%5===0)glint(x,y,2.4+5*noise(n+4),.27,intensity,'#ffbc27');
        else {
          const h=2+13*noise(n+3);
          ribbon([{x,y:y-h,w:0},{x,y,w:1},{x:x+d*1.5,y:y+h*.46,w:0}],.7+noise(n+2),'#ffcf57',intensity,'lighter');
        }
      }
    }
    c.restore();
  }
  // A strip crosses in front only around the near edge of its orbit.
  // Leave the hair, the weapon and the horse heads unobstructed.
  function coils(info,age,travel,power) {
    c.save();
    for(const [i,base] of info.coils.entries()) {
      const alpha=power*ease(travel,base-20,base+52);
      if(!alpha)continue;
      const t=age*9+i*2.7,path=[];
      for(let j=0;j<=40;j++) {
        const u=j/40,theta=(u-.5)*3.75;
        const x=info.width*.99*Math.sin(theta);
        const y=base+26*Math.cos(theta)-x*.29+9*Math.sin(t-u*4);
        path.push({x,y,w:Math.sin(pi*u)**.65*(1.08-.50*Math.cos(theta))});
      }
      silk(path,7.6,alpha*.89,t);
      const spark=path[Math.floor(20+18*Math.sin(t*.81))];
      glint(spark.x,spark.y,9,-.35,alpha*.8,'#ffcb40');
    }
    c.restore();
  }
  // Use the articulated silhouette itself for the moving gold edge and
  // traveling reflection. The center stays readable even at peak brightness.
  function light(canvas,age,power) {
    edge.clearRect(0,0,340,480);
    edge.drawImage(canvas,0,0);
    edge.save();
    edge.globalCompositeOperation='source-in';
    const y=(age*460)%660-90;
    const color=edge.createLinearGradient(0,y-73,48,y+89);
    color.addColorStop(0,'#ff940c');color.addColorStop(.39,'#ffbc25');
    color.addColorStop(.5,'#fff5a6');color.addColorStop(.64,'#ffb61c');color.addColorStop(1,'#ff9510');
    edge.fillStyle=color;edge.fillRect(0,0,340,480);
    c.save();c.globalCompositeOperation='lighter';
    c.globalAlpha=power*(.12+.045*Math.sin(age*17));
    c.drawImage(edge.canvas,-170,-140);
    edge.globalCompositeOperation='destination-out';
    edge.drawImage(canvas,1.25,2.25);
    edge.restore();
    c.globalAlpha=power*.96;c.drawImage(edge.canvas,-170,-140);
    c.globalAlpha=power*.58;c.drawImage(edge.canvas,-171,-141);
    c.restore();
  }
  function tracks(info,phase,travel,alpha) {
    for(const [offset,x,base] of info.steps) {
      const beat=phase-offset;
      if(beat<0)continue;
      const since=beat%1;
      const y=base+since*info.stride;
      const power=alpha*(1-ease(since,.05,.52))*ease(travel-y,-26,10);
      if(!power)continue;
      glow(x,y,10+28*since,8+14*since,'#ff8a08',power*.99);
      glint(x,y,12-19*since,.03,power,'#ffdb72');
      for(let j=0;j<5;j++) {
        const dx=(noise(x+j)-.5)*117*since;
        glow(x+dx,y+since*(37*j-53),2.6,5,'#ffc24b',power);
      }
    }
  }
  function wheels(age,travel,power) {
    const strength=power*ease(travel,211,267);
    if(!strength)return;
    c.save();
    for(const d of [-1,1]) {
      const x=d*91;
      glow(x,245,18,33,'#ff950e',strength*.86);
      glint(x,246,12+6*Math.sin(47*age+d),.04,strength,'#ffcd3c');
      for(let i=0;i<9;i++) {
        const t=(age*3.6+i/9)%1;
        const dx=(noise(d*22+i)*2-1)*40;
        const y=246+t*103;
        const k=x+t*dx;
        ribbon([{x:k,y,w:0},{x:k+dx*.08,y:y+12,w:1},{x:k+dx*.21,y:y+29,w:0}],
          1.4,'#ffad1b',strength*(1-t),'lighter');
      }
    }
    c.restore();
  }
  return {streamers,coils,light,tracks,wheels};
})();
