'use strict';

// The T8 sheets are straight-alpha sprites. Their local -X axis points at the target.
function drawSword(p,time,castAt,style) {
  const {origin,dir,range,stopAt}=p.flight;
  const age=time-p.start,impact=time-stopAt;
  if(age<0 || impact+timeEpsilon>=.2)return;
  // Reach the actual swept contact on the damage tick, without the Unity binder's lag.
  const distance=range*Math.min(1,age/(stopAt-p.start));
  const prefix='fx/sword/'+style;
  const frameAt=seconds=>Math.floor((seconds+timeEpsilon)*60);
  const pommel=78.09525; // x=269 on the padded 512 × 256 sword.
  actors.save();
  actors.translate(origin.x+distance*dir.x,origin.y+distance*dir.y);
  actors.rotate(Math.atan2(dir.y,dir.x)+pi);
  actors.imageSmoothingQuality='high';
  if(impact<.085) {
    // The trail sheet includes the original 54% opacity and its own retraction fade.
    const tail=impact>=-timeEpsilon ? 2+frameAt(impact) : Math.min(2,frameAt(age)-4);
    if(tail>=0)actors.drawImage(art.get(prefix+'_trail.png'),
      tail%4*192,Math.floor(tail/4)*96,192,96,pommel-.75,-6,24,12);
    actors.save();
    actors.globalAlpha*=Math.min(1,age/.05)*(1-Math.max(0,impact)/.085);
    if(distance<pommel) {
      actors.beginPath();
      actors.rect(-17.736,-37.44,distance+17.736,74.88);
      actors.clip();
    }
    actors.drawImage(art.get(prefix+'.png'),-17.736,-37.44,182.4,74.88);
    if(style!=='base' && $('bladeFx').checked) {
      // Offset successive loops by launch time so seeking reproduces the same frame.
      const frame=frameAt(age+(castAt+p.start)*.382)%48;
      actors.drawImage(art.get(prefix+'_blade.png'),
        frame%8*256,Math.floor(frame/8)*96,256,96,-17.736,-14.04,91.2,28.08);
    }
    actors.restore();
  }
  if(impact>=-timeEpsilon) {
    const frame=frameAt(impact);
    actors.drawImage(art.get(prefix+'_hit.png'),
      frame%4*384,Math.floor(frame/4)*384,384,384,-48,-48,96,96);
  }
  actors.restore();
}
