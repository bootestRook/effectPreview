const { chromium }=require('playwright-core');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const base=path.resolve(__dirname,'..'),html=path.join(base,'..','核心技能预演.html');
const out=path.join(base,'.impeccable','review');
fs.mkdirSync(out,{recursive:true});
const source=fs.readFileSync(html,'utf8');
assert(!/requestPointerLock|setPointerCapture|ClipCursor|setCapture\(|cursor:\s*none|title\s*=/i.test(source));
assert(!/<(?:script|link|img)\b[^>]*(?:src|href)="(?!data:)/i.test(source));
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
 args:['--disable-features=PointerLock','--disable-background-networking','--disable-sync','--disable-extensions','--no-first-run']});
 try {
 const page=await browser.newPage({deviceScaleFactor:0.75,viewport:{width:1280,height:862},reducedMotion:'no-preference'});
 const errors=[];
 page.on('pageerror',e=>{console.log(String(e));errors.push(String(e));});
 page.on('console',e=>{if(e.type()==='error'){console.log(e.text());errors.push(e.text());}});
 await page.route('http**',route=>{errors.push('remote');return route.abort();});
 await page.addInitScript(()=>{for(const key of ['requestPointerLock','setPointerCapture'])Object.defineProperty(Element.prototype,key,{value:undefined});});
 const start=Date.now();
 await page.goto(pathToFileURL(html).href);
 await page.waitForSelector('#field[data-ready=true]',{timeout:12000});
 console.log('loaded',Date.now()-start);
 const report=await page.evaluate(()=>{
    setPaused(true);
    const plans=scene.skills.map(s=>plan(s));
    for(const p of plans)if(p.flight){
      const f=p.flight;
      if(effects.get(f.key).length/30 < f.stopAt-f.visibleAt)throw new Error(f.key+' frame data too short');
    }
    return {canvases:[...document.querySelectorAll('#field canvas')].map(c=>[c.width,c.height]),
    map:scene.mapId,actor:Object.keys(hero.sheets),units:units.length,images:art.size,
    hits:plans.map(p=>p.hits.map(h=>[h.u.type,h.u.x,h.u.y,Math.round(h.at*15),h.ratio])),
    timings:plans.map(p=>[p.skill.cd,p.skill.cycle,p.start,p.flight?.visibleAt,p.flight?.stopAt]),
    frames:[...effects].map(([k,v])=>[k,v.length]),fonts:document.fonts.check('28px main'),
    hover:document.querySelectorAll('[title]').length};
 });
 console.log(JSON.stringify(report));
 assert(report.canvases.every(([w,h])=>w===750&&h===1334));
 assert.deepEqual(report.hits.map(h=>h.length),[3,4,2,1]);
 assert.deepEqual(report.hits[2].map(h=>h[3]),[8,10]);
 assert(report.fonts && report.hover===0);
 const test=await page.evaluate(()=>{
    const summary=[];
    for(let i=0;i<4;i++) {
      select(i,true);
      const checks=[];
      for(const at of [0,.165,.31,.38,.46,.55,.67,.79,1.04,1.33,1.65,2.2]){
        jump(at);
        const r=actors.getImageData(0,0,750,1334).data;
        let dark=0,pink=0,bright=0,fire=0,ice=0,hero=0;
        for(let p=0;p<r.length;p+=16){
          const y=Math.floor(p/3000),x=p/4%750;
          if(r[p]<8&&r[p+1]<8&&r[p+2]<8)dark++;
          if(r[p]>242&&r[p+2]>242&&r[p+1]<16)pink++;
          if(y>150&&y<1140){
             if(r[p]>240&&r[p+1]>231&&r[p+2]>210)bright++;
             if(r[p]>230&&r[p+1]<170&&r[p+2]<90)fire++;
             if(r[p+2]>235&&r[p+1]>155&&r[p]<160)ice++;
          }
          if(x>298&&x<448&&y>1090&&y<1219)hero+=r[p]+r[p+1];
        }
        checks.push({dark,pink,bright,fire,ice,hero});
      }
      summary.push({dark:Math.max(...checks.map(o=>o.dark)),pink:Math.max(...checks.map(o=>o.pink)),
        fire:checks.map(o=>o.fire),ice:checks.map(o=>o.ice),hero:checks.slice(0,4).map(o=>o.hero)});
    }
    return summary;
 });
 console.log(JSON.stringify(test));
 assert(test.every(x=>x.dark<1000&&x.pink<100&&new Set(x.hero).size===4));
 assert(Math.max(...test[0].fire)>test[0].fire[0]+100);
 for(const k of [1,2])assert(Math.max(...test[k].ice)>test[k].ice[0]+40);
 const press=async sel=>page.locator(sel).evaluate(b=>b.click());
 const type=async (sel,value)=>{await page.fill(sel,value);await page.keyboard.press('Enter');};
 await press('[aria-label="施放飞剑"]');
 assert.deepEqual(await page.evaluate(()=>[index,paused,current.skill.weaponRatio]),[3,false,24]);
 const swordPixels=await page.evaluate(()=>{
   const p=plan(basicSkill),f=p.flight;
   const time=(f.visibleAt+f.stopAt)/2;
   actors.drawImage(map.canvas,0,0);
   const a=actors.getImageData(0,0,750,1334).data;
   flight(p,time);
   const b=actors.getImageData(0,0,750,1334).data;
   let diff=0;
   for(let i=0;i<b.length;i+=4)if(Math.abs(a[i+2]-b[i+2])>40)diff++;
   return diff;
 });
 console.log({swordPixels});
 assert(swordPixels>300);
 await press('#gamePause');
 assert(await page.evaluate(()=>paused));
 await press('[aria-label="施放天雷引"]');
 assert.equal(await page.evaluate(()=>index),2);
 await press('[data-speed="0.25"]');
 assert.equal(await page.evaluate(()=>speed),.25);
 await page.keyboard.press('Space');
 assert(await page.evaluate(()=>paused));
 await page.keyboard.press('1');
 await page.keyboard.press('r');
 assert(await page.evaluate(()=>!paused&&index===0&&t<.25));
 await press('#castArea');
 await press('#loop');
 await page.evaluate(()=>{speed=1;t=period()-.01;});
 await page.waitForFunction(()=>paused&&t===period());
 await press('#loop');
 await page.evaluate(()=>{t=period()-.01;});
 await page.waitForFunction(()=>!paused&&cycleTime()<.5);
 await press('#pause');
 await page.locator('#seek').focus();await page.keyboard.press('Home');await page.keyboard.press('ArrowRight');
 assert(Math.abs(await page.evaluate(()=>cycleTime())-1/30)<.00001);
 await press('[data-speed="1"]');
 await page.keyboard.press('/');
 await page.fill('#query','30101');
 assert.equal(await page.locator('.skill:visible').count(),1);
 await page.keyboard.press('Enter');
 assert.equal(await page.evaluate(()=>index),3);
 await type('#cooldown','0.15');
 assert.equal(await page.evaluate(()=>current.interval),.15);
 await press('#increase');
 assert.equal(await page.evaluate(()=>current.interval),.25);
 await press('#decrease');
 await page.keyboard.press('1');
 await type('#cooldown','0.2');
 assert.equal(await page.evaluate(()=>current.interval),.2);
 const overlap=await page.evaluate(()=>{
    setPaused(true); t=1.1;render();
    const ages=castAges(current,t,true);
    return [ages.length,ages.some(a=>a>current.flight.visibleAt&&a<current.flight.stopAt),ages.some(a=>a>current.hits[0].at)];
 });
 assert.deepEqual(overlap,[6,true,true]);
 await press('#basic');
 assert.equal(await page.evaluate(()=>basic.interval),.15);
 await type('#cooldown','-3');
 assert.equal(await page.getAttribute('#cooldown','aria-invalid'),'true');
 await press('#anchorTab');
 await press('#loop');
 await press('#loop');
 await press('#playTab');
 assert.equal(await page.getAttribute('#cooldown','aria-invalid'),'true');
 assert.equal(await page.textContent('#actualCd'),'请输入非负秒数');
 assert.equal(await page.evaluate(()=>current.cd),.2);
 await type('#cooldown','0');
 assert.equal(await page.getAttribute('#cooldown','aria-invalid'),null);
 console.log('PASS cooldown error survives tab and loop changes, clears on valid commit');
 assert.equal(await page.evaluate(()=>current.interval),1/15);
 await page.evaluate(()=>{t=.95;render()});
 await press('#loop');
 assert(await page.evaluate(()=>period()>=current.end));
 await page.reload();
 await page.waitForSelector('#field[data-ready=true]',{timeout:12000});
 assert.equal(await page.evaluate(()=>current.cd),0);
 await press('#resetCd');
 assert.equal(await page.evaluate(()=>current.interval),6.4);
 await page.keyboard.press('4');
 assert.equal(await page.evaluate(()=>current.cd),.15);
 await press('#resetCd');
 await press('#clear');
 await page.fill('#query','不存在');
 assert(await page.isVisible('#noResult'));
 await press('#clear');
 await page.fill('#query','冰');
 await page.keyboard.press('ArrowDown');
 await page.keyboard.press('Enter');
 assert.equal(await page.evaluate(()=>index),1);
 await press('#clear');
 await press('#anchorTab');
 const points=await page.evaluate(()=>{
    select(3,true);
    const arm=hero.anchors[0];
    const pos=(k,t)=>worldPoint(hero.anchors[k],heroPose('skill1.3',t));
    const positions=[0,.13,.26,.395].map(time=>pos(0,time));
    let samples=0;
    for(const [key,sheet] of Object.entries(hero.sheets)) {
      for(let frame=0;frame<sheet.count;frame++) for(const point of availablePoints) {
        const p=worldPoint(point,{key,frame});
        if(![p.x,p.y,p.angle].every(Number.isFinite)||p.x<0||p.x>750||p.y<0||p.y>1334) {
          throw new Error('invalid anchor '+key+' '+frame+' '+point.key);
        }
        samples++;
      }
    }
    return {samples,name:arm.key,positions,root:pos(5,0),core:pos(8,0),logic:pos(11,0),
      groups:[...$('point').children].map(g=>g.children.length),total:$('point').options.length};
 });
 console.log(JSON.stringify(points));
 assert.deepEqual(points.groups,[5,6,5,80,33]);
 assert.equal(points.samples,66*129);
 console.log('PASS validated',points.samples,'positions across all 66 animation frames');
 assert.equal(points.root.y,1220.25);
 assert.equal(points.logic.y,1209);
 assert.deepEqual([points.core.x,points.core.y],[447,1176.25]);
 assert.equal(new Set(points.positions.map(p=>p.x)).size,4);
 await page.selectOption('#point','2');
 await press('#allPoints');
 await page.selectOption('#sample','shock');
 await page.evaluate(()=>{jump(.15)});
 assert.equal(await page.textContent('#pointName'),'DM_ACTOR_HEAD');
 assert(await page.isVisible('#detail'));
 assert(await page.evaluate(()=>detail.getImageData(0,0,660,306).data.some(p=>p>200)));
 await page.locator('#nextFrame').focus();
 await page.keyboard.press('Space');
 assert(await page.evaluate(()=>paused&&Math.abs(t-.15-1/30)<.00001));
 await page.locator('#prevFrame').focus();
 await page.keyboard.press('Space');
 assert(await page.evaluate(()=>Math.abs(t-.15)<.00001));
 await press('#loop');
 console.log('PASS Space on frame controls steps +1/30 and -1/30 without resuming playback');
 await page.selectOption('#sample','thunder');
 assert.equal(await page.evaluate(()=>period()),56/30);
 await press('#loop');
 await page.evaluate(()=>document.activeElement.blur());
 const viewports=[['desktop',1280,862,0,.59],['anchors',1320,812,3,.35],['mobile',390,844,2,.56],
  ['library',390,844,1,.48],['native',750,1334,1,.49],['laptop',1366,640,3,.36],['narrow',940,720,1,.58]];
 for(const [name,width,height,i,time] of viewports) {
   await page.setViewportSize({width,height});
   const layout=await page.evaluate(([name,i,time])=>{
     libraryOpen(false);
     select(i); t=time;cancelAnimationFrame(raf);
     $('sample').value=name==='anchors'?'shock':'';
     $('point').value='0';$('point').dispatchEvent(new Event('change'));
     showInspector(name==='anchors');
     if(name==='library')libraryOpen(true);
     window.scrollTo(0,0);
     const rect=sel=>{const {x,y,width,height}=document.querySelector(sel).getBoundingClientRect();return [x,y,width,height].map(Math.round)};
     return {field:rect('#field'),panel:rect('aside'),library:rect('#library'),buttons:rect('.actions'),doc:[document.body.scrollWidth,document.body.scrollHeight],phase:$('phase').textContent,
       bottom:Math.ceil(document.querySelector(name==='anchors'?'#attachments':'#settings').getBoundingClientRect().bottom)};
   },[name,i,time]);
   console.log(name,JSON.stringify(layout));
   assert(layout.doc[0]<=width);
   assert(layout.buttons[1]+layout.buttons[3]<=height);
   if(width>760)assert(layout.bottom<=height+1);
   if(!process.argv.includes('logic')){
      await page.screenshot({path:path.join(out,name+'.png'),scale:'css',fullPage:true});
      if(['desktop','anchors'].includes(name))await page.screenshot({path:path.join(out,name+'.jpg'),quality:79});
   }
   if(name==='library'){
      assert(layout.library[2]>0);
      await page.locator('#closeLibrary').focus();
      await page.keyboard.press('Space');
      assert(await page.evaluate(()=>!$('field').inert&&!$('library').classList.contains('open')));
      await page.keyboard.press('Space');
      assert(await page.evaluate(()=>$('field').inert&&$('library').classList.contains('open')));
      console.log('PASS Space on compact library controls closes and reopens');
      await page.fill('#query','飞剑');
      await page.keyboard.press('Enter');
      assert(await page.evaluate(()=>index===3&&!$('field').inert));
      await page.evaluate(()=>{$('query').value='';filterList();});
   }
 }
 await page.goto(pathToFileURL(path.join(base,'index.html')).href);
 await page.waitForSelector('#field[data-ready=true]',{timeout:12000});
 assert.equal(await page.evaluate(()=>document.fonts.size),2);
 await press('[aria-label="施放天雷引"]');
 assert(await page.evaluate(()=>!paused&&current.skill.id===3000));
 assert.deepEqual(errors,[]);
 console.log('PASS');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
