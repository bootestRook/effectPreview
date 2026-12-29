const assert=require('node:assert/strict');

module.exports=async function testRotation(page) {
  await page.reload();
  await page.waitForSelector('#field[data-ready=true]');
  await page.evaluate(()=>$('rotationCast').click());
  assert.equal(await page.getAttribute('#rotationCast','aria-pressed'),'true');
  const result=await page.evaluate(()=>{
    setPaused(true);
    const [fire,ice,thunder]=coreSkills;
    const cores=coreSkills.map(s=>plan(s));
    const at=(list,time,repeat=false)=>rotatingCast.active(
      list.map(p=>castState(p,time,repeat)),time
    ).sort((a,b)=>a.slot-b.slot);
    const layouts=[];
    for(let n=1;n<=4;n++) {
      const list=cores.slice(0,n);
      const points=t=>at(list,t).map(v=>[v.slot,v.skill.id,v.x-hero.x,v.y]);
      const initial=points(.02);
      if(JSON.stringify(initial)!==JSON.stringify(points(.17)))throw Error('cast position drift');
      if(at(list,.4).length)throw Error('cast outlived 400 ms');
      layouts.push(initial);
    }
    // The second and third fire casts occur during the same gesture.
    // At 0.3 s fire and ice coincide across the last -> first slot boundary.
    const rapid=[plan(basicSkill,.07),plan(fire,.1),plan(ice,.3),plan(thunder,.8)];
    const recent=t=>{
      const visible=at(rapid,t,true);
      if(new Set(visible.map(v=>v.slot)).size!==visible.length)throw Error('double-booked slot');
      return visible.filter(v=>v.age<.02).map(v=>[v.slot,v.skill.id]);
    };
    return {layouts,casts:[.11,.21,.31,.81,.31].map(recent)};
  });
  const [one,two,three,four]=result.layouts;
  for(const layout of result.layouts) {
    assert.deepEqual(layout.map(v=>v.slice(0,2)),[1000,2000,3000,'charge'].slice(0,layout.length).map((id,i)=>[i,id]));
  }
  const symmetric=(left,right)=>left[2]<0&&left[2]===-right[2]&&left[3]===right[3];
  assert.equal(one[0][2],0);
  assert(symmetric(two[0],two[1]));
  assert(symmetric(three[0],three[2])&&three[1][2]===0&&three[1][3]<three[0][3]);
  assert(symmetric(four[0],four[3])&&symmetric(four[1],four[2])&&four[1][3]<four[0][3]);
  assert.deepEqual(result.casts,[
    [[0,1000]],[[1,1000]],[[0,2000],[2,1000]],[[0,1000],[1,3000]],[[0,2000],[2,1000]]
  ]);
  const pixels=await page.evaluate(()=>{
    setMode(true);
    setPaused(true);
    const sample=()=>actors.getImageData(290,1000,170,140).data;
    return [.06,.28].map(time=>{
      t=time;render();
      const on=sample();
      $('castFx').click();
      const off=sample();
      $('castFx').click();
      const counts=[0,0,0];
      for(let i=0;i<on.length;i+=4){
        if(Math.max(Math.abs(on[i]-off[i]),Math.abs(on[i+1]-off[i+1]),Math.abs(on[i+2]-off[i+2]))<35)continue;
        const x=290+(i/4)%170;
        counts[x<352?0:x>398?2:1]++;
      }
      return counts;
    });
  });
  assert(pixels.flat().every(n=>n>50));
  // Isolate the cast layer. Ignition and breakup must light new pixels that a
  // uniform fade of the fully formed mark would leave dark.
  await page.evaluate(()=>{
    for(const skill of coreSkills) {
      const p=plan(skill);
      const sample=time=>{
        const x=hero.x-32,y=Math.round(castFX.base)-156-32;
        actors.fillStyle='#191919';
        actors.fillRect(x,y,64,64);
        rotatingCast.draw([castState(p,time,true)],time);
        return actors.getImageData(x,y,64,64).data;
      };
      const held=sample(.155);
      for(const phase of [0,.30]) {
        if(!sample(phase).some((v,i)=>v-held[i]>38))throw Error(skill.name+' missing transition at '+phase);
      }
      // Check every channel of the isolated layer, without re-rasterizing the map.
      if(sample(.4).some((v,i)=>v!==(i%4===3?255:25)))throw Error(skill.name+' visible after 400 ms');
      p.interval=.2;
      const start=sample(0);
      if(sample(.2).some((v,i)=>v!==start[i]))throw Error(skill.name+' left residue on slot reuse');
    }
    render();
  });
  console.log('PASS fixed symmetric slots, simultaneous casts, rapid repeats and seeking');
};
