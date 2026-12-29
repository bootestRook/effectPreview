const assert=require('node:assert/strict');

module.exports=async function testCompact(page) {
  assert.equal(await page.getAttribute('#compactCast','aria-pressed'),'true');
  await page.keyboard.press('3');
  assert.equal(await page.evaluate(()=>current.skill.mode),'burst');
  await page.fill('#query','天雷');
  assert(await page.isVisible('#noResult'));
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
      const on=read();
      $('castFx').click();
      const off=read();
      $('castFx').click();
      if(!paused||t!==frame/30)throw Error('cast toggle changed frame');
      const pixels={total:0,left:0,right:0,tip:0,hair:0,fire:0,ice:0};
      for(let i=0;i<on.length;i+=4) {
        const dr=on[i]-off[i],dg=on[i+1]-off[i+1],db=on[i+2]-off[i+2];
        if(Math.max(Math.abs(dr),Math.abs(dg),Math.abs(db))<24)continue;
        const x=i/4%180-90,y=Math.floor(i/720)-160;
        pixels.total++;
        if(x<-24)pixels.left++;
        if(x>18)pixels.right++;
        // Visible fingers on the two sides of the skill2.2 swing.
        if((frame===3?Math.hypot(x-33,y+64):Math.hypot(x+53,y+92))<9)pixels.tip++;
        if(x>=-16&&x<=-8&&y>=-105&&y<=-94)pixels.hair++;
        if(dr-db>20)pixels.fire++;
        if(db-dr>20)pixels.ice++;
      }
      return pixels;
    }
    const trails=[0,1].map(i=>{
      select(i,true);
      return [3,5,6,7.5].map(sample);
    });
    $('multi').click();
    const both=lineup(),combined=sample(5);
    // A later gesture replaces the visible hand. The previous cast must not
    // draw a disconnected sweep on the opposite side of the hero.
    const fire=castState(plans[0],5/30,false),ice=castState(plans[1],3/30,false);
    drawActors([fire,ice],5/30,compactEffects);
    const staggered=read();
    drawActors([ice],5/30,compactEffects);
    if(read().some((v,i)=>Math.abs(v-staggered[i])>24))throw Error('orphaned fingertip trail');
    $('rotationCast').click();
    buttons[2].click();
    $('compactCast').click();
    const restored=lineup();
    if(current.skill.mode==='lightning')throw Error('hidden thunder still focused');
    $('fullCast').click();
    const full=lineup();
    $('single').click();
    select(0,true);
    return {single,trails,both,combined,restored,full};
  });
  assert.deepEqual(result.single,[true,false,'2/4','burst']);
  assert.deepEqual(result.both,[true,false,'2/4','burst','pierce']);
  assert.deepEqual(result.restored,result.both);
  assert.deepEqual(result.full,[false,true,'3/4','burst','pierce','lightning']);
  console.log('Compact trail areas',result.trails.map(samples=>samples.map(s=>s.total)),result.combined);
  for(const [i,[start,sweep,tail,end]] of result.trails.entries()) {
    assert(start.right>15&&start.tip>5&&start.left===0);
    assert(sweep.left>15&&sweep.right>15&&sweep.tip>5);
    assert(sweep.hair===0&&sweep.total<1800);
    assert(sweep[i?'ice':'fire']>sweep.total*.25);
    assert(tail.left>5&&tail.right<sweep.right&&end.total===0);
  }
  const {fire,ice,total,hair}=result.combined;
  assert(fire>total*.08&&ice>total*.08&&hair===0);
  console.log('PASS compact elemental sweeps, occlusion, 250 ms cutoff and thunder visibility');
};
