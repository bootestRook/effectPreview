const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path');
const {pathToFileURL}=require('node:url');

module.exports=async function testLoadout(page) {
  await page.reload();
  await page.waitForSelector('#field[data-ready=true]');
  const frames=await page.evaluate(()=>{
    $('rotationCast').click();
    $('multi').click();
    setPaused(true);
    const original=channels,seen=new Set(),clip=new Map();
    for(const [key,frames] of effects)for(const frame of frames)clip.set(frame,key);
    function at(time) {
      seen.clear();t=time;render();
      return [...seen].sort();
    }
    // Observe the actual renderer, including impacts that outlive a subsequent cast.
    channels=frame=>{seen.add(clip.get(frame));return original(frame);};
    try {
      return [at(.32),at(.82),at(4.25),at(4.6),at(6.72),at(13.12)];
    } finally {channels=original;}
  });
  assert.deepEqual(frames,[
    ['fire','ice','thunder'],['burst','shard','shock','thunder'],
    ['thunder'],['ice','thunder'],['fire'],['fire','ice','shock','thunder']
  ]);
  const comparison=await page.evaluate(()=>{
    const before=t;
    for(const s of coreSkills)saved.set(s.id,.2);
    preparePlans();
    t=1.16;
    const compare=style=>{
      $(style).click();
      if(!paused||t!==1.16)throw Error('cast style changed the shared clock');
      return actors.getImageData(210,660,330,560).data;
    };
    const a=compare('compactCast'),b=compare('fullCast'),c=compare('compactCast');
    for(const s of coreSkills)saved.delete(s.id);
    preparePlans();
    $('rotationCast').click();
    t=before;render();
    return [a.some((v,i)=>Math.abs(v-b[i])>80),a.every((v,i)=>v===c[i])];
  });
  assert.deepEqual(comparison,[true,true]);
  const controls=await page.evaluate(()=>{
    const initial=[$('count').textContent,...plans.map(p=>p.interval)];
    $('basic').click();
    buttons[1].click();
    const focus=[t,paused,current.skill.id,plans.length,$('count').textContent,basic.interval];
    jump(.2);
    const seekTime=t;
    choices[3].check.click();
    const swordOff=[t,$('basic').checked,plans.length,$('count').textContent];
    $('cooldown').value='0.2';
    $('cooldown').dispatchEvent(new Event('change'));
    const edited=plans.map(p=>p.interval);
    t=1.1;render();
    const overlaps=plans.map(p=>castAges(p,t,true).length);
    $('resetCd').click();
    $('loop').click();
    const end=period();
    jump(end);
    const stopped=choices.slice(0,3).map(c=>c.remaining.textContent);
    $('loop').click();
    choices[1].check.click();
    choices[2].check.click();
    const one=[current.skill.id,choices[0].check.disabled,slots.length];
    choices[1].check.click();
    $('single').click();
    const single=plans.length;
    $('multi').click();
    $('replay').click();
    return {initial,focus,seekTime,swordOff,edited,overlaps,end,stopped,one,single,
      replay:[t,paused,...plans.map(p=>p.skill.id)]};
  });
  assert.deepEqual(controls.initial,['3/4',96/15,64/15,60/15]);
  assert.deepEqual(controls.focus,[13.12,true,2000,4,'3/4',10/15]);
  assert.equal(controls.seekTime,13);
  assert.deepEqual(controls.swordOff,[13,false,3,'3/4']);
  assert.deepEqual(controls.edited,[6.4,.2,4]);
  assert.deepEqual(controls.overlaps,[1,6,1]);
  assert.equal(controls.end,6.4);
  assert.deepEqual(controls.stopped,['就绪','就绪','就绪']);
  assert.deepEqual(controls.one,[1000,true,2]);
  assert.equal(controls.single,1);
  assert.deepEqual(controls.replay,[0,false,1000,2000]);

  // Fill the fourth slot with the actual charge. Only the fifth core is synthetic.
  const src=path.resolve(__dirname,'..');
  const extra="scene.skills.push({...scene.skills[0],name:'测试9001',id:9001});\n";
  await page.route('**/preview.js',route=>route.fulfill({contentType:'application/javascript',
    body:extra+fs.readFileSync(path.join(src,'preview.js'),'utf8')}));
  await page.goto(pathToFileURL(path.join(src,'index.html')).href);
  await page.waitForSelector('#field[data-ready=true]');
  await page.unroute('**/preview.js');
  const full=await page.evaluate(()=>{
    $('rotationCast').click();
    $('multi').click();$('basic').click();
    choices[4].check.click();
    choices[5].check.click();buttons[5].click();
    const capped=[$('count').textContent,choices[5].check.disabled,buttons[5].disabled,
      slots[3].rect[1],...plans.map(p=>p.skill.id)];
    choices[1].check.click();
    buttons[5].click();
    return [capped,[current.skill.id,slots.length,...plans.map(p=>p.skill.id)]];
  });
  assert.deepEqual(full,[['4/4',true,true,493,310001,1000,2000,3000,'charge'],
    [9001,5,310001,1000,3000,'charge',9001]]);
  const switched=await page.evaluate(()=>{
    $('compactCast').click();
    if(!choices[1].check.disabled||current.skill.id!==9001)throw Error('lost full loadout');
    choices[1].check.click();
    $('rotationCast').click();
    return [$('count').textContent,choices[2].check.checked,...plans.map(p=>p.skill.id)];
  });
  assert.deepEqual(switched,['4/4',true,310001,1000,3000,'charge',9001]);
  console.log('PASS multi-skill timing, overlap, controls and four core slots plus independent weapon');
};
