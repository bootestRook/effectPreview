'use strict';
// The game registers five animated transforms and six static ones. Logic positions use
// a different origin. The raw bone/slot lists are for inspection, not extra DM points.
const hero=scene.hero, rig=hero.spine;
const availablePoints=[...hero.anchors,
  ...rig.bones.map((name,bone)=>({key:name,label:name,bone,group:'Spine 骨骼'})),
  ...rig.slots.map(s=>({key:s.name,label:s.name,bone:s.bone,group:'Spine 插槽'}))];
const detail=$('detail').getContext('2d');
function worldPoint(point,pose) {
  const [dx,dy,angle]=point.bone===undefined ? [point.dx,point.dy,0] :
      rig.clips[pose.key][pose.frame][point.bone];
  return {x:hero.x+dx,y:hero.y+hero.dy+dy,angle};
}
function marker(ctx,pos,selected,color) {
  const {x,y}=pos;
  ctx.save();
  ctx.translate(x,y);
  ctx.beginPath();
  ctx.arc(0,0,selected?6:3.25,0,Math.PI*2);
  if(selected) {
    ctx.moveTo(-11,0);ctx.lineTo(-3,0);ctx.moveTo(3,0);ctx.lineTo(11,0);
    ctx.moveTo(0,-11);ctx.lineTo(0,-3);ctx.moveTo(0,3);ctx.lineTo(0,11);
  }
  ctx.lineWidth=4;ctx.strokeStyle='#16181b';ctx.stroke();
  ctx.lineWidth=2;ctx.strokeStyle=color;
  if(selected)ctx.stroke();
  else {ctx.fillStyle=color;ctx.fill();}
  ctx.restore();
}
function sampleDuration() {
  const key=$('sample').value;
  return key&&!$('attachments').hidden ? effects.get(key).length/30 : 0;
}
function inspect(pose) {
  const point=availablePoints[Number($('point').value)];
  const pos=worldPoint(point,pose);
  const sample=$('sample').value;
  if(sample) {
    const angle=$('rotate').checked?pos.angle:0;
    for(const age of castAges(current,t,loop.checked,sampleDuration())) {
      particle(sample,age,pos.x,pos.y,point.scale??1,angle);
    }
  }
  if($('allPoints').checked) {
    for(const anchor of hero.anchors) {
      const color=anchor.group==='战斗逻辑'?'#fcaa78':anchor.bone!==undefined?'#8cfeea':'#f8f9fa';
      marker(actors,worldPoint(anchor,pose),false,color);
    }
  }
  marker(actors,pos,true,'#ffda65');
  // Keep the crop steady until the selected bone approaches an edge.
  const w=330,h=153;
  const x=Math.min(pos.x-16,Math.max(hero.x-w/2,pos.x-w+16));
  const y=Math.min(pos.y-13,Math.max(hero.y-119,pos.y-h+13));
  detail.drawImage(actors.canvas,x,y,w,h,0,0,detail.canvas.width,detail.canvas.height);
  $('coords').textContent='X '+pos.x.toFixed(1)+'   Y '+pos.y.toFixed(1)+'   '+pose.key+' · '+(pose.frame+1)+' 帧';
}

function showInspector(visible) {
  $('attachments').hidden=!visible;
  $('settings').hidden=visible;
  $('playTab').setAttribute('aria-pressed',!visible);
  $('anchorTab').setAttribute('aria-pressed',visible);
  describe();
  render();
}
function setupAttachments() {
  const groups=new Map();
  availablePoints.forEach((p,i)=>{
    let group=groups.get(p.group);
    if(!group){
      group=document.createElement('optgroup');group.label=p.group;
      groups.set(p.group,group);$('point').append(group);
    }
    const kind=p.group==='战斗逻辑'?'逻辑':p.group==='固定挂点'?'固定':'';
    const label=p.id===undefined ? p.label : kind+p.label+' · '+p.id;
    group.append(new Option(label,String(i)));
  });
  function refresh() {
    const p=availablePoints[Number($('point').value)];
    $('pointName').textContent=p.key+(p.group==='Spine 插槽'?' → '+rig.bones[p.bone]:'');
    $('rotate').disabled=p.bone===undefined;
  }
  refresh();
  $('point').onchange=()=>{refresh();render();};
  $('sample').onchange=()=>{
    describe();
    if($('sample').value){t=0;setPaused(false);}
    else render();
  };
  $('prevFrame').onclick=()=>jump(cycleTime()-1/30);
  $('nextFrame').onclick=()=>jump(cycleTime()+1/30);
  $('allPoints').onchange=$('rotate').onchange=()=>render();
  $('anchorTab').onclick=()=>showInspector(true);
  $('playTab').onclick=()=>showInspector(false);
}
