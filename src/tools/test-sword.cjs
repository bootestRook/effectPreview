const assert=require('node:assert/strict');

module.exports=async function testSword(page) {
  await page.reload();
  await page.waitForSelector('#field[data-ready=true]');
  assert(await page.isHidden('#swordOptions'));
  await page.keyboard.press('4');
  assert(await page.isVisible('#swordOptions'));
  assert.equal(await page.getAttribute('[data-sword=original]','aria-pressed'),'true');

  const check=await page.evaluate(()=>{
    jump(.31);
    const seed=swingSeed,plan=current;
    const {origin,dir,range,stopAt}=plan.flight;
    const selectStyle=id=>document.querySelector('[data-sword='+id+']').click();
    // Trace the actual image layers on the battle canvas, including overlapping shots.
    const names=new Map([...art].filter(([key])=>key.startsWith('fx/sword/'))
      .map(([key,image])=>[image,key.split('/').pop().slice(0,-4)]));
    const layers=[];
    const draw=actors.drawImage;
    actors.drawImage=function(image,...args) {
      if(names.has(image))layers.push(names.get(image));
      return draw.call(this,image,...args);
    };
    const at=time=>{layers.length=0;t=time;render();return layers.slice();};
    const variants=[];
    try {
      for(const id of ['base','fire','ice','electric']) {
        selectStyle(id);
        if(!paused||t!==.31||swingSeed!==seed||current!==plan)throw Error('changed sword clock or pose');
        const flight=at(.31);
        const pixels=()=>actors.getImageData(330,875,80,140).data;
        const on=pixels();
        $('bladeFx').click();
        const off=pixels();
        $('bladeFx').click();
        const blade=on.some((v,i)=>Math.abs(v-off[i])>30);
        variants.push({id,flight,blade,impact:at(stopAt),last:at(stopAt+11/60),end:at(stopAt+.2)});
        jump(.31);
      }
      setCd(.1);
      selectStyle('fire');
      setPaused(false);
      t=.2;selectStyle('ice');
      t=.3;selectStyle('electric');
      const mixed=at(.4);
      $('loop').click();
      setPaused(true);
      const single=at(.3);
      $('loop').click();
      setPaused(true);
      selectStyle('base');
      const compared=at(.4);
      $('resetCd').click();
      return {variants,mixed,single,compared,count:names.size,stopAt,y:origin.y+dir.y*range};
    } finally {actors.drawImage=draw;}
  });
  assert.equal(check.count,15);
  assert.equal(check.stopAt,.4);
  assert(Math.abs(check.y-776)<1e-6);
  for(const {id,flight,blade,impact,last,end} of check.variants) {
    const layers=[id+'_trail',id];
    if(id!=='base')layers.push(id+'_blade');
    assert.deepEqual(flight,layers);
    assert.equal(blade,id!=='base');
    assert.deepEqual(impact,[...layers,id+'_hit']);
    assert.deepEqual(last,[id+'_hit']);
    assert.deepEqual(end,[]);
  }
  assert.deepEqual(check.mixed.filter(k=>!k.endsWith('_trail')&&!k.endsWith('_blade')),
    ['fire','fire_hit','ice','electric']);
  assert.deepEqual(check.single,['electric_trail','electric','electric_blade']);
  assert(check.compared.length>3&&check.compared.every(k=>k.startsWith('base')));

  const viewport=page.viewportSize();
  await page.setViewportSize({width:940,height:640});
  const group=await page.evaluate(()=>{
    $('multi').click();buttons[4].click();jump(.31);
    $('basic').click();
    document.querySelector('[data-sword=ice]').click();
    return [t,paused,plans.length,$('count').textContent,!$('swordOptions').hidden,
      $('settings').getBoundingClientRect().bottom<=innerHeight];
  });
  assert.deepEqual(group,[.31,true,5,'4/4',true,true]);
  await page.setViewportSize({width:320,height:640});
  assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth &&
    [...$('swordStyle').children].every(btn=>btn.scrollWidth<=btn.clientWidth)));
  await page.setViewportSize(viewport);
  console.log('PASS four swords, blade layers, impact, in-flight styles, paused comparison and full loadout');
};
