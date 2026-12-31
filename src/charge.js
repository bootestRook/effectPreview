'use strict';

const goldenCharge=(()=>{
  const {glint,glow,noise,ribbon,ease}=castFX;
  const c=actors,body=surface(340,480);
  // The moving contact point stays on the centerline. Strides, hoofprints
  // and ribbon dimensions are measured in the 750px battlefield.
  const forms=[
    {x:465,y:676,size:.168,stride:210,width:71,rear:136,silk:10,coils:[34],
      steps:[[.44,-24,69],[.94,24,69]]},
    {x:505,y:495,size:.195,stride:213,width:79,rear:191,silk:12,coils:[77],
      steps:[[.02,-17,151],[.81,17,151]]},
    {x:512,y:427,size:.25,stride:202,width:117,rear:269,silk:15,coils:[54,204],
      steps:[[.2,-55,99],[0,-26,99],[.91,26,99],[.71,55,99]]}
  ];
  let poses,point;
  function setup(skill) {
    const sheets=skill.textures.map(key=>art.get(key));
    poses=chargeRig(sheets,body);
    const spear=surface(138,289);
    spear.drawImage(sheets[0],500,1,138,289,0,0,138,289);
    point=spear.canvas;
    const icon=surface(144,144);
    icon.translate(72,72);
    const g=icon.createRadialGradient(-16,19,4,0,0,72);
    g.addColorStop(0,'#ffb122');g.addColorStop(.54,'#9f4615');g.addColorStop(1,'#361e1a');
    icon.beginPath();icon.arc(0,0,69,0,2*pi);icon.clip();
    icon.fillStyle=g;icon.fillRect(-72,-72,144,144);
    icon.rotate(.42);
    icon.drawImage(point,-38,-66,76,175);
    icon.strokeStyle='#ffdf9f';icon.lineWidth=7;icon.stroke();
    art.set(skill.icon,icon.canvas);imagesData[skill.icon]=icon.canvas.toDataURL();
  }

  // A gold spear tip serves as both the fingertip spark and the rotating cast mark.
  function mark(t) {
    const rise=ease(t,0,.35),exit=ease(t,.48,1);
    const y=10*(1-rise)-11*exit,alpha=(.35+.65*rise)*(1-exit);
    glow(0,y,16,23,'#ff870e',alpha*.8);
    c.save();c.globalAlpha=alpha;c.drawImage(point,-12,y-22,24,45);c.restore();
    glint(0,y+13-26*rise,10,.08,1-exit,'#ffdb55');
    for(const d of [-1,1])glint(d*(6+10*exit),3-14*exit,6,.42*d,alpha,'#ffca42');
  }
  const hand={bone:rig.bones.indexOf('zhujue_25')};
  const cast={
    frame(p,pose,age) {
      if(pose.frame<2||(pose.key==='skill1'&&pose.frame===4))return;
      const {x,y,angle}=worldPoint(hand,pose);
      return {cx:x+9*Math.cos(angle),cy:y+9*Math.sin(angle),power:1-ease(age,.17,.25),age};
    },
    behind({cx,cy,power}) {glow(cx,cy,18,19,'#ffaf24',.42*power);},
    inFront({cx,cy,age,rimPower}) {
      c.save();c.translate(cx,cy);c.scale(.52,.52);
      mark(age/.25);
      c.restore();
      glint(cx,cy,8,-.25,rimPower,'#ffdb51');
    }
  };

  function impact(hit,age,alpha) {
    const t=(age-hit.at)/.2;
    if(t<0||t>=1)return;
    const {cx,cy,ry}=hit.u;
    const x=cx,y=cy+.22*ry;
    const power=alpha*(1-t)**1.5;
    glow(x,y,47,44,'#ff9414',power);
    glint(x,y,48-23*t,-.39,power,'#ffcd4c');
    c.save();
    for(let i=0;i<9;i++) {
      const a=i*2.4,dx=Math.cos(a),dy=Math.sin(a);
      const r=(12+Math.sqrt(t)*47)*(.6+noise(i)*.6);
      const spark=[0,.64,1].map(f=>({x:x+dx*(r-21+21*f),y:y+dy*(r-21+21*f),w:f===.64?1:0}));
      ribbon(spark,2.4,'#ffde58',power,'lighter');
    }
    c.restore();
  }

  function paintBody(form,phase,travel,alpha,zoom,power,age) {
    const {x,y,size}=forms[form];
    body.clearRect(0,0,340,480);
    body.save();
    body.translate(170,140);body.scale(size,size);body.translate(-x,-y);
    const {tipX,tipY}=poses[form](phase,travel/size);
    body.restore();
    // Open the silhouette through the wall, including the rear wheels.
    const wall=140+travel/zoom;
    if(wall<494) {
      body.save();body.globalCompositeOperation='destination-out';
      const fade=body.createLinearGradient(0,wall-14,0,wall+67);
      fade.addColorStop(0,'transparent');fade.addColorStop(1,'black');
      body.fillStyle=fade;body.fillRect(0,0,340,480);body.restore();
    }
    c.save();c.globalAlpha=alpha;c.drawImage(body.canvas,-170,-140);c.restore();
    if(power>0) {
      chargeTrails.light(body.canvas,age,power);
      const tip=(tipY-y)*size;
      const shine=power*(.72+.28*Math.sin(age*27))*ease(wall-140-tip,0,24);
      glow((tipX-x)*size,tip+10,18,32,'#ffae1b',shine);
      glint((tipX-x)*size,tip,12,-.29,shine,'#ffe769');
    }
  }
  function draw(p,time,density) {
    const age=time-p.start;
    const {origin,stopAt}=p.charge;
    const lit=$('chargeLight').checked;
    if(lit&&age<.23&&time>=.07) {
      const power=ease(time,.07,p.start)*(1-ease(age,0,.23))*(1-density*.78);
      glow(origin.x,origin.y,108,31,'#ff9b0c',power);
      glint(origin.x,origin.y,63,.02,power,'#ffbc3c');
    }
    if(age<0||time>=stopAt)return;
    const {x,y}=chargePosition(p,time);
    const form=p.form,info=forms[form];
    const travel=origin.y-y,phase=travel/info.stride;
    const rise=ease(age,0,.14),zoom=(.65+.35*rise)*(1-.36*density);
    const alpha=(1-density*.55)*(1-ease(time,stopAt-.27,stopAt))*ease(age,0,.065);
    const power=lit?alpha*rise*(1-density):0;
    c.save();c.translate(x,y);
    const shadow=Math.min(travel,info.rear*.72);
    glow(0,shadow,info.width,info.rear*.42,'#422819',.62*alpha,'source-over');
    if(power>0)chargeTrails.tracks(info,phase,travel,power);
    c.scale(zoom,zoom);
    if(power>0) {
      glow(0,info.rear*.34,info.width*1.58,info.rear*.87+60,'#ff9f06',.55*power);
      chargeTrails.streamers(info,age,travel,power);
    }
    paintBody(form,phase,travel,alpha,zoom,power,age);
    if(power>0) {
      chargeTrails.coils(info,age,travel,power);
      if(form===2)chargeTrails.wheels(age,travel,power);
    }
    c.restore();
    if(lit)for(const hit of p.hits)impact(hit,time,1-.75*density);
  }
  return {setup,cast,mark,draw};
})();
