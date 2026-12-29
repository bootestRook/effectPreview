'use strict';

function chariotRig(sheet,c,cut,pivot,bone) {
  // The inside thighs and outside shanks are the parts clear of the traces.
  // Project them onto four separate chains, keeping the hoof lengths fixed.
  const thigh=bone(cut(393,603,76,173,
    'M400 615 L466 619 L447 738 Q428 774 400 733Z',[],2),427,639,424,724);
  const shank=bone(cut(270,743,94,131,
    'M288 780 Q291 767 326 756 Q351 764 344 799 C337 829 371 870 324 865 Q292 862 297 842 Q304 816 288 780Z',[],2),314,775,325,856);
  const hoof=cut(286,839,83,95,'M296 884 Q312 838 350 860 L368 929 H286Z',[],1);
  const horses=[
    cut(199,0,280,717,'M204 0 H479 V391 L462 411 V450 L476 481 V649 Q462 686 380 686 Q317 663 257 652 Q219 640 217 586Z'),
    cut(546,0,269,745,'M546 0 H815 V570 L771 705 Q723 736 657 672 Q560 680 545 638 V472 L566 458 V402 L546 394Z')
  ];
  const flank=cut(392,576,94,115,'M399 585 Q459 571 473 622 Q475 675 402 675Z',[],3);
  const tails=[
    cut(169,565,213,265,'M331 585 Q345 574 365 580 Q403 728 295 754 C231 789 216 851 172 781 C233 829 176 723 270 663 Q322 624 331 585Z',[],2),
    cut(629,564,135,263,'M668 575 Q685 566 696 576 C768 635 716 717 753 781 L757 806 C717 844 656 785 637 729 Q625 703 655 648Z',[],2)
  ];
  function team(i,a) {
    const x=i?674:350;
    const lift=Math.sin(a),lean=.024*Math.cos(a+.6);
    c.save();
    c.translate(x,427);c.rotate(lean);c.scale(1,1+.055*lift);c.translate(-x,-427);
    for(const d of [-1,1]) {
      // The second hock follows the lead into suspension a fraction of a beat later.
      const b=a+d*.64,drive=Math.sin(b+.47),sweep=Math.cos(b);
      const hip=x+d*57,ankle=hip+d*(4+12*sweep);
      const knee=717+26*drive,heel=798+64*drive-16*sweep;
      const toe=ankle+d*(21*sweep-7);
      thigh(hip,628,ankle,knee);
      shank(ankle,knee,toe,heel);
      pivot(hoof,325,856,d*.31*sweep,toe-325,heel-856);
    }
    horses[i]();
    if(!i) {
      // Complete the haunch covered by the swept tail in the original pose.
      c.save();c.translate(707,0);c.scale(-1,1);flank();c.translate(-70,0);flank();c.restore();
    }
    pivot(tails[i],x,580,.23*Math.cos(a-1));
    c.restore();
    return [x+(i?-39:37)-222*lean,649+12*lift];
  }

  const yoke=cut(278,380,467,96,
    'M284 406 H318 Q351 372 383 407 H639 Q675 374 708 406 H740 V422 L708 425 Q685 489 640 445 H385 Q345 493 317 423 H284Z');
  const pole=cut(481,392,62,497,'M483 393 H541 V888 H483Z');
  const platform=cut(80,957,865,570,null,['M328 955 H596 V996 H328Z M735 955 H800 V978 H758Z']);
  const driver=cut(294,580,580,814,
    'M296 1060 Q299 1019 349 954 Q371 903 440 917 L437 951 L394 982 L374 1034 Q393 1012 435 1033 Q456 939 540 944 L606 1028 Q662 994 711 1075 L733 1047 L759 833 L763 768 L839 571 L875 586 L864 839 L815 857 L768 1050 L784 1100 L754 1168 L724 1392 L679 1385 L720 1198 L647 1199 L562 1229 L359 1194Z',[],2);
  // The facing side of each wheel is a narrow ellipse. Unproject the
  // spokes into the wheel plane before rotating, then cover with the axle cap.
  const wheels=[197,827].map((x,i)=>{
    const spokes=cut(x-28,1099,56,370);
    const cap=i?cut(798,1238,32,95,'M797 1242 Q835 1213 824 1324 L797 1328Z'):
      cut(195,1238,34,96,'M225 1240 Q187 1214 199 1326 L225 1328Z');
    return angle=>{
      c.save();
      c.translate(x,1284);c.scale(.13,1);
      c.beginPath();c.arc(0,0,179,0,2*pi);c.clip();c.rotate(angle);
      c.scale(1/.13,1);c.translate(-x,-1284);spokes();
      c.restore();cap();
      // Bands roll over the outside of the tread and disappear on the far side.
      for(let j=0;j<6;j++) {
        const a=(i?-angle:angle)+j*pi/3;
        if(Math.cos(a)<=0)continue;
        c.drawImage(sheet,232,1064,33,9,(i?853:130)+20*(i?-1:1)*(1-Math.cos(a)),
          1283+201*Math.sin(a),34,9*Math.cos(a));
      }
    };
  });
  return (phase,travel)=>{
    const a=phase*2*pi;
    const left=team(0,a),right=team(1,a+1.85);
    yoke();pole();
    c.drawImage(sheet,487,881,49,6,487,881,49,98);
    const suspension=7*Math.sin(a*2)+3*Math.sin(a*5),roll=.012*Math.cos(a*2);
    const brace=12*Math.sin(a*2-.8),twist=.024*Math.sin(a);
    const handX=400+240*twist+341*roll,handY=932+suspension+brace-112*(twist+roll);
    c.save();
    c.beginPath();
    c.moveTo(...left);
    c.quadraticCurveTo(397+7*Math.sin(a),799,handX,handY);
    c.moveTo(...right);
    c.bezierCurveTo(597,845+22*Math.cos(a),567,handY-5,handX+18,handY+6);
    c.lineCap='round';
    c.strokeStyle='#713931';c.lineWidth=18;c.stroke();
    c.strokeStyle='#85453c';c.lineWidth=13;c.stroke();
    c.strokeStyle='#925247';c.lineWidth=7;c.stroke();
    c.restore();
    pivot(()=>{
      platform();
      // Continue the top rail and the planks hidden beneath the moving driver.
      c.drawImage(sheet,613,956,50,57,328,956,270,57);
      c.drawImage(sheet,280,1013,22,166,300,1013,421,166);
      c.save();c.translate(1024,0);c.scale(-1,1);
      c.drawImage(sheet,268,1212,65,179,268,1212,65,179);c.restore();
      wheels[0](-travel/212);wheels[1](travel/212);
      pivot(driver,512,1172,twist,0,brace);
    },512,1284,roll,0,suspension);
    return {tipX:851+581*twist+693*roll,tipY:591+suspension+brace+339*(twist+roll)};
  };
}
