'use strict';

// Work in the three paintings' native pixel coordinates. The contours follow
// armor seams, allowing a little overlap at joints that turn away from the camera.
function chargeRig(sheets,c) {
  function pieces(sheet) {
    return (x,y,w,h,outline,holes=[],feather=0)=>{
      const ctx=surface(w,h);
      ctx.translate(-x,-y);
      ctx.drawImage(sheet,x,y,w,h,x,y,w,h);
      if(feather)ctx.filter='blur('+feather+'px)';
      if(outline) {
        ctx.globalCompositeOperation='destination-in';
        ctx.fill(new Path2D(outline));
      }
      ctx.globalCompositeOperation='destination-out';
      for(const path of holes)ctx.fill(new Path2D(path));
      return ()=>c.drawImage(ctx.canvas,x,y);
    };
  }
  function pivot(draw,x,y,angle,dx=0,dy=0) {
    c.save();c.translate(x+dx,y+dy);c.rotate(angle);c.translate(-x,-y);
    draw();c.restore();
  }
  // Map a painted bone onto two projected joints. Only its projected length
  // changes when the limb swings towards or away from the overhead camera.
  function bone(draw,x,y,bx,by) {
    const rest=Math.atan2(by-y,bx-x),length=Math.hypot(bx-x,by-y);
    return (ax,ay,tx,ty)=>{
      c.save();
      c.translate(ax,ay);c.rotate(Math.atan2(ty-ay,tx-ax));
      c.scale(Math.hypot(tx-ax,ty-ay)/length,1);c.rotate(-rest);c.translate(-x,-y);
      draw();
      c.restore();
    };
  }
  return [
    runnerRig(c,pieces(sheets[0]),pivot,bone),
    cavalryRig(c,pieces(sheets[1]),pivot,bone),
    chariotRig(sheets[2],c,pieces(sheets[2]),pivot,bone)
  ];
}

// Material beneath the overlapping armor plates becomes visible at full flexion.
function joint(c,x,y,rx,ry,lit,shade) {
  const g=c.createRadialGradient(x-rx*.32,y-ry*.42,0,x,y,Math.max(rx,ry));
  g.addColorStop(0,lit);g.addColorStop(1,shade);
  c.fillStyle=g;c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*pi);c.fill();
}

function runnerRig(c,cut,pivot,bone) {
  // Both closed fists and the shaft move as one rigid assembly. The arms
  // slide beneath the pauldrons while the waist counter-rotates on each step.
  const arms=cut(337,0,524,1000,
    'M484 0 H650 L661 378 L795 665 L856 985 L781 1000 L745 886 L655 919 Q564 905 521 844 L506 805 L612 701 L661 720 L690 780 L708 769 L636 582 L641 545 Q633 509 609 493 L579 397 L559 454 Q490 462 460 487 L430 514 L345 523 L363 391 L481 302Z');
  const chest=cut(242,432,465,517,
    'M250 674 Q255 553 348 507 Q404 483 444 501 Q456 471 476 480 Q496 452 539 457 L577 451 L582 470 Q630 486 639 541 L643 594 L626 644 L668 675 Q709 708 681 765 Q672 695 630 707 Q562 740 533 830 L550 863 L598 893 L571 921 Q396 941 305 849 L283 785Z');
  const belt=cut(242,770,425,345,
    'M283 778 L327 828 Q453 905 573 883 L643 933 L665 1039 L605 1105 Q626 981 495 1031 Q439 1071 406 1014 Q364 1055 290 964 L296 911 L271 915 Q228 805 283 778Z');
  const thigh=bone(cut(382,1010,231,263,
    'M406 1055 L575 1040 Q627 1157 579 1217 Q499 1134 409 1217Z',[],10),500,1052,498,1196);
  const shin=bone(cut(415,1173,165,215,
    'M419 1263 Q436 1175 500 1181 Q573 1184 575 1264 L553 1376 L448 1379Z'),499,1210,501,1353);
  const boot=cut(433,1320,148,215,'M444 1368 Q492 1283 557 1361 L580 1534 H433Z');
  return phase=>{
    const a=phase*2*pi,drive=Math.cos(2*a),twist=Math.sin(a);
    const dx=14*Math.cos(a),dy=18*drive;
    for(const side of [-1,1]) {
      const step=side>0?a:a+pi;
      const push=Math.sin(step),sweep=Math.cos(step);
      // The foot stays planted through push-off, turns sole-up, folds
      // below the belt and then reaches forward into the next contact.
      const kneeX=465+side*(137-35*push+15*sweep)+dx;
      const kneeY=1048+138*push-17*sweep;
      const heelX=465+side*(133-17*push+18*sweep)+dx;
      const heelY=1142+190*push-25*drive;
      const hipX=437+side*104+dx;
      joint(c,hipX,963+dy,103,104,'#5b4b47','#342a2c');
      joint(c,kneeX,kneeY-29,95,102,'#655553','#342a2c');
      const reach=Math.min(1,Math.max(0,(kneeY-975)/110));
      thigh(kneeX+(hipX-kneeX)*reach,Math.min(957+dy,kneeY-78),kneeX,kneeY);
      joint(c,heelX,heelY,49,50,'#7a5e4c','#403339');
      shin(kneeX,kneeY,heelX,heelY);
      c.save();c.translate(heelX,heelY);c.rotate(side*(.18*sweep-.1));
      c.scale(.95,.72+.28*push);c.translate(-501,-1353);boot();c.restore();
    }
    // Align the tip with the +Z lane. Rock the hips opposite the shoulders
    // and absorb the vertical recoil in the elbows, keeping both grips shut.
    const toSheet=c.getTransform().inverse();
    c.save();c.translate(465+dx,676+dy);c.rotate(-.14);c.translate(-465,-676);
    joint(c,441,896,148,111,'#814d3f','#43302c');
    pivot(belt,437,912,-.057*twist);
    const pitch=.04*twist,thrust=30*Math.sin(2*a-.22);
    joint(c,622,769,57,56,'#e59a64','#793c25');
    joint(c,474,494-.66*thrust,49,42,'#de8854','#934432');
    c.save();
    c.translate(672,770-thrust);c.rotate(-.015*twist);c.translate(-672,-770);
    arms();
    const tip=toSheet.multiply(c.getTransform()).transformPoint({x:560,y:8});
    c.restore();
    pivot(chest,440,886,pitch,0,-.55*thrust);
    c.restore();
    return {tipX:tip.x,tipY:tip.y};
  };
}

function cavalryRig(c,cut,pivot,bone) {
  const neck=cut(392,31,232,382,'M393 31 H621 V269 L594 272 L612 397 L410 386 L442 270 L398 270Z');
  const mane=cut(416,270,174,136,'M453 274 L577 300 L566 401 L474 399 L418 387 L468 350Z',[],4);
  const saddle=cut(269,780,433,219,'M358 801 Q495 824 638 800 L691 967 L651 975 L519 949 L345 978 L281 970Z');
  const rider=cut(194,5,639,940,
    'M660 6 H814 L826 943 L724 939 Q659 933 649 804 L608 788 Q514 837 400 788 L338 794 L288 941 L201 927 L209 389 L374 362 L408 388 L405 435 L382 468 L422 472 Q470 378 543 407 L625 483 L673 494Z');
  // The left haunch in the original is hidden by the tail. Reconstruct the
  // missing volume from the exposed half before swinging the tail across it.
  const rump=cut(506,903,198,290,'M506 911 L662 938 Q727 1076 614 1156 L559 1187 L506 1163Z');
  const tail=cut(240,951,329,409,
    'M474 960 C542 934 586 1068 526 1140 C488 1198 445 1261 377 1298 L307 1306 L298 1348 L247 1331 L248 1191 Q282 1220 323 1170 Q343 1117 411 1064 Q467 1018 474 960Z',[],2);
  const hock=bone(cut(508,1113,142,197,'M530 1151 Q557 1102 639 1142 Q633 1233 563 1290 Q499 1291 530 1151Z',[],3),578,1149,550,1258);
  const cannon=bone(cut(374,1295,98,155,'M386 1314 Q408 1290 452 1303 L472 1440 L397 1444Z',[],3),418,1315,435,1426);
  const hoof=cut(388,1400,104,129,'M395 1435 Q411 1392 472 1421 L491 1519 L394 1526Z');
  return phase=>{
    const a=phase*2*pi;
    const surge=Math.sin(a),heave=Math.cos(a-.5),settle=Math.sin(a-.92);
    c.save();
    c.translate(7*Math.cos(a),-23*surge);
    // Offset hind-leg beats, then fold both hocks during suspension.
    for(const right of [false,true]) {
      const s=a+(right?1.31:0),reach=Math.sin(s),sweep=Math.cos(s);
      const kneeX=586+27*sweep,kneeY=1228+66*reach-23*sweep;
      const ankleX=593+20*reach-9*sweep,ankleY=kneeY+98+62*reach+9*sweep;
      c.save();
      if(!right){c.translate(990,0);c.scale(-1,1);}
      joint(c,581,1108,63,80,'#e5a662','#a76a3e');
      joint(c,kneeX,kneeY-5,36,42,'#d69350','#955932');
      hock(584,1100,kneeX,kneeY);
      cannon(kneeX,kneeY,ankleX,ankleY);
      pivot(hoof,435,1434,-.31*sweep,ankleX-435,ankleY-1434);
      c.restore();
    }
    c.save();c.translate(1014,0);c.scale(-1,1);rump();c.restore();
    rump();
    joint(c,503,989,61,111,'#e8ae6f','#b16e40');
    pivot(tail,501,968,.30*Math.sin(a-1.4)-.18);
    joint(c,499,788,167,69,'#87553d','#503020');
    saddle();
    const offset=18*settle+10*surge;
    const tilt=.045*Math.sin(a-.4);
    joint(c,510,441,106,110,'#dcac75','#a76d47');
    c.save();
    c.translate(510,390);c.rotate(tilt);c.scale(1,1+.115*heave);c.translate(-510,-390);
    neck();c.restore();
    pivot(mane,505,311,tilt,0,19+7*surge);
    // Join the bit to the moving fist on the near side and to the saddle
    // on the far side. The rider's shoulder covers the far rein.
    c.beginPath();
    c.moveTo(424+142*tilt,249-16*heave);c.quadraticCurveTo(405,353,370+11*heave,409+offset);
    c.moveTo(597+142*tilt,249-16*heave);c.quadraticCurveTo(615,403,663,518+offset);
    c.strokeStyle='#6b382a';c.lineCap='round';c.lineWidth=17;c.stroke();
    c.strokeStyle='#965043';c.lineWidth=9;c.stroke();
    pivot(rider,505,775,.031*heave,0,offset);
    c.restore();
    return {tipX:715+7*Math.cos(a)+23*heave,tipY:17-23*surge+offset};
  };
}
