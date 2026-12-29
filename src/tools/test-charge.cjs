const assert=require('node:assert/strict');

module.exports=async function testCharge(page) {
  await page.reload();
  await page.waitForSelector('#field[data-ready=true]');
  assert(await page.isHidden('#chargeForm'));
  assert(await page.isHidden('#chargeLayers'));
  await page.keyboard.press('5');
  assert.equal(await page.textContent('#chosen'),'黄金力士');
  assert.equal(await page.locator('#chargeForm button:visible').count(),3);
  assert(await page.isChecked('#chargeLight'));
  const result=await page.evaluate(()=>{
    const {skill,start,charge}=current;
    const {origin,dir,stopAt}=charge;
    const speed=skill.speed*scale,r=skill.radius*scale;
    const mid=start+(origin.y-640)/speed;
    const positions=[start,mid,stopAt].map(time=>chargePosition(current,time));
    // First contact from below, including the target's two rounded corners.
    const expected=units.flatMap(u=>{
      const dx=Math.max(0,Math.abs(u.cx-origin.x)-u.rx);
      if(dx>r)return [];
      const edge=u.cy+u.ry+Math.sqrt(r*r-dx*dx);
      const at=start+(origin.y-edge)/speed;
      return at<=stopAt?[{u,at}]:[];
    });
    const controls=[...$('chargeForm').querySelectorAll('button')];
    const read=()=>actors.getImageData(235,450,280,360).data;
    jump(mid);
    const frames=controls.map((button,i)=>{
      button.click();
      if(!paused||t!==mid||current.form!==i||button.getAttribute('aria-pressed')!=='true')
        throw Error('charge form changed the paused frame');
      if(current.hits.length!==expected.length)throw Error('unexpected charge hit count');
      for(const {u,at} of expected) {
        const hit=current.hits.find(h=>h.u===u);
        if(!hit||hit.at<at-timeEpsilon||hit.at>at+1/hz+timeEpsilon)
          throw Error('charge missed first contact at '+u.x+','+u.y);
      }
      if($('marks').children.length!==new Set(current.hits.map(h=>h.at)).size)
        throw Error('charge timeline marks');
      const on=read();
      $('chargeLight').click();
      const off=read();
      $('chargeLight').click();
      if(!paused||t!==mid||current.form!==i)throw Error('toggle moved the selected pose');
      let added=0;
      for(let n=0;n<on.length;n+=4)if(on[n]-off[n]>40)added++;
      if(added<450)throw Error('missing light on form '+i);
      return on;
    });
    const differences=frames.map((a,i)=>{
      const b=frames[(i+1)%frames.length];
      let pixels=0;
      for(let n=0;n<a.length;n+=4)if(Math.abs(a[n]-b[n])>30)pixels++;
      return pixels;
    });
    jump(start);jump(mid);
    const delta=read().reduce((sum,v,n)=>sum+Math.abs(v-frames[2][n]),0)/frames[2].length;
    setPaused(false);controls[0].click();
    const replay=[paused,t,current.form];
    // With no monsters there is still a full, fixed +Z charge.
    const monsters=units.splice(0);
    try {
      const empty=plan(skill);
      return {origin,dir,positions,differences,delta,replay,hits:expected.length,
        empty:[empty.hits.length,chargePosition(empty,mid),empty.charge.stopAt===stopAt]};
    } finally {units.push(...monsters);}
  });
  assert.deepEqual(result.origin,{x:375,y:1068});
  assert.deepEqual(result.dir,{x:0,y:-1});
  const [start,mid,end]=result.positions;
  assert.deepEqual(start,result.origin);
  assert(mid.x===375&&Math.abs(mid.y-640)<1e-6&&end.x===375&&end.y<mid.y);
  assert(result.hits>1&&result.differences.every(n=>n>500)&&result.delta<.5);
  assert.deepEqual(result.empty,[0,mid,true]);
  assert.deepEqual(result.replay,[false,0,0]);
  // Remove world travel and particles. The painted feet and wheel faces
  // themselves must change even with the camera fixed to the moving point.
  const motion=await page.evaluate(()=>{
    const sheets=current.skill.textures.map(key=>art.get(key));
    const ctx=surface(1200,1600);
    const poses=chargeRig(sheets,ctx);
    // The two-handed thrust stays on the line of advance for a whole stride.
    for(let i=0;i<24;i++) {
      const {tipX,tipY}=poses[0](i/24);
      if(Math.abs(tipX-465)>32||tipY>60||tipY< -100)throw Error('spear left charge lane');
    }
    function sample(form,phase,rect) {
      ctx.clearRect(0,0,1200,1600);
      poses[form](phase,phase*840);
      return ctx.getImageData(...rect).data;
    }
    // Both legs, forward and rear spear grips, horse hocks, head, both draft horses, wheels.
    return [[0,125,1070,325,460],[0,450,1070,325,460],[0,404,232,243,197],
      [0,649,689,221,222],[1,319,1250,342,276],
      [1,403,0,218,235],[2,215,711,250,225],[2,556,711,250,225],[2,177,1103,41,353]]
      .map(([form,...rect])=>{
        const a=sample(form,.18,rect),b=sample(form,.68,rect);
        let changed=0;
        for(let i=0;i<a.length;i+=4)if(Math.abs(a[i+3]-b[i+3])>60||Math.abs(a[i+1]-b[i+1])>60)changed++;
        return changed;
      });
  });
  assert(motion.every(n=>n>100),JSON.stringify(motion));
  const group=await page.evaluate(()=>{
    $('multi').click();
    buttons[4].click();
    $('rotationCast').click();
    $('basic').click();
    jump(.15);
    const active=rotatingCast.active(plans.map(p=>castState(p,t,true)),t);
    buttons[0].click();
    return [t,paused,$('chargeForm').hidden,basic.skill.mode,...active.map(a=>a.skill.mode)];
  });
  assert.deepEqual(group,[.15,true,true,'basic','burst','pierce','lightning','charge']);
  console.log('PASS wall charge, three forms, fixed +Z hits, seeking and four simultaneous casts');
};
