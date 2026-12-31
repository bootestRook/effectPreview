const assert=require('node:assert/strict');

module.exports=async function testCompact(page) {
  assert.equal(await page.getAttribute('#compactCast','aria-pressed'),'true');
  await page.keyboard.press('3');
  assert.equal(await page.evaluate(()=>current.skill.mode),'lightning');
  await page.fill('#query','天雷');
  assert.equal(await page.locator('.skill:visible b').textContent(),'天雷引');
  assert(await page.isVisible('[aria-label="施放天雷引"]'));
  await page.fill('#query','');
  const result=await page.evaluate(()=>{
    $('query').blur();
    const lineup=()=>[choices[2].row.hidden,slots.some(s=>s.s.mode==='lightning'),
      $('count').textContent,...plans.map(p=>p.skill.mode)];
    const single=lineup();
    // Subtract the identical frame without casting to isolate the trail from the projectile.
    const read=()=>actors.getImageData(hero.x-90,Math.round(castFX.base)-160,180,170).data;
    function sample(frame) {
      jump(frame/30);
      const pose=heroPose(current.skill.clips[0],frame/30);
      const palm=worldPoint({bone:rig.bones.indexOf('zhujue_25')},pose);
      const tipX=palm.x-hero.x+9*Math.cos(palm.angle),tipY=palm.y-castFX.base+9*Math.sin(palm.angle);
      // The new hair silhouette has gaps. Only opaque strands should block the trail.
      const mask=surface(180,170);
      drawHero(pose,mask,90,160+castFX.base-Math.round(castFX.base));
      const silhouette=mask.getImageData(0,0,180,170).data;
      const on=read();
      $('castFx').click();
      const off=read();
      $('castFx').click();
      if(!paused||t!==frame/30)throw Error('cast toggle changed frame');
      const pixels={total:0,left:0,right:0,tip:0,hair:0,covered:0,fire:0,ice:0};
      for(let i=0;i<on.length;i+=4) {
        const x=i/4%180-90,y=Math.floor(i/720)-160;
        const hair=Math.abs(x)<=16&&y>=-105&&y<=-88&&silhouette[i+3]===255;
        if(hair)pixels.covered++;
        const dr=on[i]-off[i],dg=on[i+1]-off[i+1],db=on[i+2]-off[i+2];
        if(Math.max(Math.abs(dr),Math.abs(dg),Math.abs(db))<24)continue;
        pixels.total++;
        if(x<-24)pixels.left++;
        if(x>18)pixels.right++;
        if(Math.hypot(x-tipX,y-tipY)<9)pixels.tip++;
        if(hair)pixels.hair++;
        if(dr-db>20)pixels.fire++;
        if(db-dr>20)pixels.ice++;
      }
      return pixels;
    }
    // Compare against the baked cloud and strike at the same instant.
    function thunderAt(time) {
      jump(time);
      const field=()=>actors.getImageData(70,140,560,1020).data;
      const on=field();
      $('castFx').click();
      const off=field();
      $('castFx').click();
      let left=Infinity,right=-Infinity,top=Infinity,bottom=0,total=0;
      for(let i=0;i<on.length;i+=4) {
        if(on[i+2]-off[i+2]<40)continue;
        const x=70+i/4%560,y=140+Math.floor(i/2240);
        left=Math.min(x,left);right=Math.max(x,right);
        top=Math.min(y,top);bottom=Math.max(y,bottom);
        total++;
      }
      return {left,right,top,bottom,total};
    }
    const lightning=[4/30,5/30,.2,.22,.25,.3,.35,.4,.2].map(thunderAt);
    if(actors.globalCompositeOperation!=='source-over'||actors.globalAlpha!==1)throw Error('lightning leaked blend state');
    const trails=[0,1].map(i=>{
      select(i,true);
      return [3,5,6,7.5].map(sample);
    });
    $('multi').click();
    const group=lineup();
    choices[2].check.click();
    const combined=sample(5);
    // A later gesture replaces the visible hand. The previous cast must not
    // draw a disconnected sweep on the opposite side of the hero.
    const fire=castState(plans[0],5/30,false),ice=castState(plans[1],3/30,false);
    drawActors([fire,ice],5/30,compactEffects);
    const staggered=read();
    drawActors([ice],5/30,compactEffects);
    if(read().some((v,i)=>Math.abs(v-staggered[i])>24))throw Error('orphaned fingertip trail');
    choices[2].check.click();
    $('rotationCast').click();buttons[2].click();
    jump(.15);
    $('compactCast').click();
    const restored=lineup();
    if(current.skill.mode!=='lightning'||!paused||t!==.15)throw Error('compact lost thunder focus or time');
    $('fullCast').click();
    const full=lineup();
    $('single').click();
    select(0,true);
    return {single,trails,lightning,group,combined,restored,full};
  });
  assert.deepEqual(result.single,[false,true,'3/4','lightning']);
  assert.deepEqual(result.group,[false,true,'3/4','burst','pierce','lightning']);
  assert.deepEqual(result.restored,result.group);
  assert.deepEqual(result.full,result.group);
  const [spark,rise,mid,fade,tail,off,late1,late2,seek]=result.lightning;
  for(const s of [spark,rise,mid,fade,tail]) {
    assert(s.total>0&&s.top>1010&&s.right-s.left<42&&Math.abs((s.left+s.right)/2-346.5)<5);
  }
  assert(spark.bottom>1100&&spark.top>rise.top&&rise.top>mid.top&&mid.top<1050);
  assert(mid.bottom<1080&&tail.total<fade.total&&fade.total<mid.total);
  for(const s of [off,late1,late2])assert.equal(s.total,0);
  assert.deepEqual(mid,seek);
  console.log('PASS short vertical fingertip lightning, fade, no extra sky effects and seeking');
  console.log('Compact trail areas',result.trails.map(samples=>samples.map(s=>s.total)),result.combined);
  for(const [i,[start,sweep,tail,end]] of result.trails.entries()) {
    assert(start.right>15&&start.tip>5&&start.left===0);
    assert(sweep.left>15&&sweep.right>15&&sweep.tip>5);
    assert(sweep.covered>300&&sweep.hair===0&&sweep.total<1800);
    assert(sweep[i?'ice':'fire']>sweep.total*.25);
    assert(tail.left>5&&tail.right<sweep.right&&end.total===0);
  }
  const {fire,ice,total,hair}=result.combined;
  assert(fire>total*.08&&ice>total*.08&&hair===0);
  console.log('PASS compact trails, occlusion, fire/ice cutoff, thunder shortcut, search and loadout');
};
