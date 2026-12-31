'use strict';
const catalog=$('catalog'), seek=$('seek'), input=$('cooldown'), loop=$('loop');
const rates=[...document.querySelectorAll('[data-speed]')];
const basicSkill=scene.skills.find(s=>s.mode==='basic');
const coreSkills=scene.skills.filter(s=>s.mode!=='basic');
const coreSlots=scene.hud.filter(l=>/^slot\d+$/.test(l.name));
const capacity=coreSlots.length;
// Keep the original fire, ice and lightning lineup until another core is chosen.
const loadout=new Set(coreSkills.slice(0,3));
const fullEffects={burst:fireCast,pierce:iceCast,lightning:thunderCast,charge:goldenCharge.cast};
const castStyles={rotationCast:rotatingCast,compactCast:compactEffects,fullCast:fullEffects};
let castEffects=compactEffects;
const equipped=()=>coreSkills.filter(s=>loadout.has(s));
const compact=matchMedia('(max-width:905px)');
const saved=new Map();
const storageKey='t8.preview.cooldown.';
let current,basic,plans=[],multi=false,index=0,chargeForm=0,t=0,speed=1,last=0,raf=0,paused=false,swingSeed;
let swordStyle='original',swordChanges=[];
const buttons=[], choices=[], slots=[];
const labelTime=n=>Number(n.toFixed(4)).toString();
const cdOf=s=>saved.get(s.id)??s.cd;
function rewind() {
  t=0;last=0;
  swordChanges=[];
  swingSeed=Math.random();
}
function swordStyleAt(launch) {
  return swordChanges.find(change=>launch<=change.until+timeEpsilon)?.style??swordStyle;
}
function setupSword() {
  const buttons=$('swordStyle').querySelectorAll('button');
  $('bladeFx').onchange=render;
  $('bladeFx').disabled=true;
  for(const button of buttons)button.onclick=()=>{
    // Keep launched swords intact during playback. Paused comparisons change the entire frame.
    if(paused)swordChanges=[];
    else if(swordStyle!==button.dataset.sword) {
      const sword=basic??current;
      swordChanges=swordChanges.filter(change=>change.until+sword.end>t && change.until<t);
      swordChanges.push({until:t,style:swordStyle});
    }
    swordStyle=button.dataset.sword;
    for(const b of buttons)b.setAttribute('aria-pressed',b===button);
    $('bladeFx').disabled=swordStyle==='original'||swordStyle==='base';
    render();
  };
}
function period() {
  if(loop.checked)return current.interval;
  if(!multi)return Math.max(current.interval,current.end,sampleDuration());
  return Math.max(sampleDuration(),...plans.map(p=>Math.max(p.interval,p.end)));
}
function cycleTime() {
  return loop.checked?cycleAge(t,current.interval):Math.min(t,period());
}
function restore() {
  for(const s of scene.skills) {
    try {
      const str=localStorage.getItem(storageKey+s.id);
      if(str!==null && Number.isFinite(+str) && +str>=0 && +str!==s.cd)saved.set(s.id,+str);
    } catch { /* File storage is optional. The in-memory controls still work. */ }
  }
}
function showCooldown() {
  input.value=labelTime(current.cd);
  input.removeAttribute('aria-invalid');
  $('cdStatus').classList.remove('error');
  $('defaultCd').textContent=(current.charge?'预演默认 ':'游戏默认 ')+current.skill.cd+' 秒';
  $('actualCd').textContent='施放间隔 '+current.interval.toFixed(2)+' 秒';
  $('resetCd').disabled=!saved.has(current.skill.id);
  $('decrease').disabled=current.cd===0;
}
function setCd(value) {
  const s=current.skill;
  if(value===s.cd)saved.delete(s.id);
  else saved.set(s.id,value);
  try {
    if(saved.has(s.id))localStorage.setItem(storageKey+s.id,String(value));
    else localStorage.removeItem(storageKey+s.id);
  } catch { /* Keep the override for this session. */ }
  preparePlans();
  rewind();
  showCooldown();
  describe();
  render();
}
function commit() {
  const value=input.value.trim();
  if(!/^(?:\d+\.?\d*|\.\d+)$/.test(value)||!Number.isFinite(+value)||+value>Number.MAX_SAFE_INTEGER) {
    input.setAttribute('aria-invalid','true');
    $('cdStatus').classList.add('error');
    $('resetCd').disabled=false;
    $('actualCd').textContent='请输入非负秒数';
    return;
  }
  const next=Number(Number(value).toFixed(4));
  if(next!==current.cd)setCd(next);
  else showCooldown();
}
function setupCd() {
  input.onchange=commit;
  input.onkeydown=e=>{
    if(e.key==='Enter'){e.preventDefault();input.blur();}
    if(e.key==='Escape'){showCooldown();input.blur();}
    if(e.key==='ArrowUp'||e.key==='ArrowDown'){
      e.preventDefault();adjust(e.key==='ArrowUp'?1:-1);
    }
  };
  function adjust(dir) {
    const value=Math.max(0,current.cd+dir*.1);
    setCd(Number(value.toFixed(4)));
  }
  $('increase').onclick=()=>adjust(1);
  $('decrease').onclick=()=>adjust(-1);
  $('resetCd').onclick=()=>setCd(current.skill.cd);
}
function skillImage(s) {
  const img=new Image();
  img.alt='';img.src=imagesData[s.icon];return img;
}
function libraryOpen(show) {
  const open=compact.matches&&show;
  $('library').classList.toggle('open',open);
  $('openLibrary').setAttribute('aria-expanded',open);
  $('field').inert=document.querySelector('aside').inert=open;
  if(open)$('query').focus({preventScroll:true});
  else if(compact.matches)$('openLibrary').focus({preventScroll:true});
}
function filterList() {
  const q=$('query').value.trim().toLowerCase();
  $('clear').hidden=!q;
  let count=0;
  for(const group of catalog.querySelectorAll('section')) {
    let n=0;
    for(const row of group.querySelectorAll('.skillRow')) {
      row.hidden=!row.dataset.terms.includes(q);
      if(!row.hidden)n++;
    }
    group.hidden=!n;
    group.querySelector('h3 span').textContent=n;
    count+=n;
  }
  $('noResult').hidden=!!count;
}
function setupLibrary() {
  $('single').onclick=()=>setMode(false);
  $('multi').onclick=()=>setMode(true);
  const groups=new Map();
  scene.skills.forEach((s,i)=>{
    let section=groups.get(s.group);
    if(!section) {
      section=document.createElement('section');
      const heading=document.createElement('h3');
      heading.className='group';heading.append(s.group,document.createElement('span'));
      section.append(heading);catalog.append(section);groups.set(s.group,section);
    }
    const row=document.createElement('div'),btn=document.createElement('button');
    row.className='skillRow';
    row.dataset.terms=[s.name,s.group,s.entry,s.id,...s.parts].join(' ').toLowerCase();
    btn.className='skill';
    const label=document.createElement('div'),nameEl=document.createElement('b'),note=document.createElement('small');
    nameEl.textContent=s.name;
    label.append(nameEl,note);
    btn.append(skillImage(s),label);
    if(i<9) {
      const shortcut=document.createElement('kbd');
      shortcut.textContent=i+1;
      btn.append(shortcut);
    }
    const remaining=document.createElement('span');
    remaining.className='remaining';
    remaining.setAttribute('aria-hidden','true');
    btn.append(remaining);
    btn.onclick=()=>{choose(i);libraryOpen(false);};
    const toggle=document.createElement('label'),check=document.createElement('input');
    check.type='checkbox';
    check.setAttribute('aria-label',s===basicSkill?'开启飞剑普攻':'携带'+s.name);
    check.onchange=()=>equip(s,check.checked);
    toggle.append(check);
    row.append(btn,toggle);
    section.append(row);buttons.push(btn);
    choices.push({row,check,remaining,note});
  });
  const empty=document.createElement('p');
  empty.id='noResult';empty.className='empty';empty.textContent='未找到技能，请更换名称或编号。';
  catalog.append(empty);
  filterList();
  const search=$('query');
  search.oninput=filterList;
  $('clear').onclick=()=>{search.value='';filterList();search.focus();};
  $('openLibrary').onclick=()=>libraryOpen(true);
  $('closeLibrary').onclick=()=>libraryOpen(false);
  compact.addEventListener('change',()=>libraryOpen(false));
  function navigate(e) {
    if(e.isComposing)return;
    const visible=buttons.filter(b=>!b.parentElement.hidden&&!b.disabled);
    if(!visible.length)return;
    if(e.target===search && e.key==='Enter'){e.preventDefault();visible[0].click();search.blur();return;}
    if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;
    e.preventDefault();
    const pos=visible.indexOf(e.target);
    const n=pos<0?(e.key==='ArrowDown'?0:visible.length-1):(pos+(e.key==='ArrowDown'?1:-1)+visible.length)%visible.length;
    visible[n].focus();
  }
  catalog.onkeydown=search.onkeydown=navigate;
}

// Keep the four socket backgrounds in the HUD. Position the equipped icons and level bars over them.
const hudLayers=scene.hud.filter(l=>!/^skill(?:Bar|Level)?\d+$/.test(l.name));
const coreIcons=scene.hud.filter(l=>/^skill\d+$/.test(l.name));
const levelBar=scene.hud.find(l=>l.name==='skillBar1');
const levelText=scene.hud.find(l=>l.name==='skillLevel1');
function syncSlots() {
  const visible=multi?equipped():coreSkills.slice(0,capacity);
  if(current.skill!==basicSkill&&!visible.includes(current.skill))visible[capacity-1]=current.skill;
  slots.length=0;
  $('slots').replaceChildren();
  for(const [num,s] of [...visible,basicSkill].entries()) {
    const weapon=s===basicSkill;
    const {rect}=weapon?scene.hud.find(l=>l.name==='weaponIcon'):coreSlots[num];
    const [x,y,w,h]=rect,btn=document.createElement('button');
    btn.className='slot';
    const action=multi?(weapon&&!basic?'开启':'查看'):'施放';
    btn.setAttribute('aria-label',action+s.name);
    btn.setAttribute('aria-pressed',s===current.skill);
    btn.style.cssText='left:'+x/7.5+'%;top:'+y/13.34+'%;width:'+w/7.5+'%;height:'+(h+(weapon?0:8))/13.34+'%';
    btn.onclick=()=>choose(scene.skills.indexOf(s));
    $('slots').append(btn);
    slots.push({s,weapon,rect});
  }
}
function drawHud(states) {
  hud.clearRect(0,0,scene.width,scene.height);
  for(const item of hudLayers) {
    hud.save();
    const [x,y,w,h]=item.rect;
    if(item.name==='pauseIcon'&&paused) {
      hud.fillStyle='#fff';
      hud.beginPath();hud.moveTo(x,y);hud.lineTo(x+w,y+h/2);hud.lineTo(x,y+h);hud.fill();
    } else if(item.name==='time') {
      const clock=(99+Math.floor(t))%6000;
      drawText({...item,text:String(Math.floor(clock/60)).padStart(2,'0')+' : '+String(clock%60).padStart(2,'0')});
    } else if(item.text!==undefined)drawText(item);
    else place(hud,item);
    hud.restore();
  }
  for(const {s,weapon,rect} of slots) {
    const [x,y]=rect;
    if(!weapon)place(hud,{rect,file:coreIcons[coreSkills.indexOf(s)]?.file??s.icon});
    const state=states.find(c=>c.p.skill===s);
    if(state)drawCooldown(rect,weapon,state);
    if(!weapon) {
      hud.save();
      hud.translate(x-coreSlots[0].rect[0],y-coreSlots[0].rect[1]);
      place(hud,levelBar);
      drawText(multi?{...levelText,text:countdown(state)}:levelText);
      hud.restore();
    }
  }
}
function countdown({p,elapsed}) {
  const left=Math.max(0,p.interval-elapsed);
  if(left>999)return '999+';
  return (Math.ceil((left-timeEpsilon)*10)/10).toFixed(1);
}
function drawCooldown([x,y,w,h],weapon,{p,elapsed}) {
  const duration=multi?p.interval:p.cd;
  const left=duration>0?Math.max(0,1-elapsed/duration):0;
  hud.save();
  hud.strokeStyle='#ffdf86';hud.lineWidth=4;
  hud.beginPath();
  if(weapon)hud.roundRect(x,y,w,h,10);
  else hud.arc(x+w/2,y+h/2,w/2+2,0,pi*2);
  hud.stroke();
  if(left>0) {
    hud.fillStyle='rgba(0,0,0,.4)';
    if(weapon)hud.fillRect(x,y,w*left,h);
    else {
      hud.beginPath();hud.moveTo(x+w/2,y+h/2);
      hud.arc(x+w/2,y+h/2,w/2-2,-pi/2,-pi/2-left*2*pi,true);hud.fill();
    }
  }
  hud.restore();
}
function describe() {
  const s=current.skill;
  const values=[];
  $('chargeForm').hidden=$('chargeLayers').hidden=!current.charge;
  if(current.charge) {
    values.push(['冲锋速度',s.speed+' 单位 / 秒'],['伤害半径',s.radius+' 单位']);
  } else if(s.projectile) {
    values.push([s===basicSkill?'逻辑弹速':'初始弹速',s.speed+' 单位 / 秒'],['碰撞半径',s.radius+' 单位']);
    if(s.mode==='burst')values.push(['爆炸半径',s.splashRadius+' 单位'],['直击 / 爆炸',s.damage.join('% / ')+'%']);
    if(s.mode==='pierce')values.push(['穿透次数',s.through+' 次'],['单次伤害',s.damage[0]+'%']);
    if(s.mode==='basic')values.push(['原版飞剑缩放',s.projectileScale+' 倍'],['基础倍率 × 武器系数',s.damage[0]+'% × '+s.weaponRatio+'%']);
  } else {
    values.push(['落雷延迟',s.strikeDelay+' 秒'],['麻痹时长',s.shockLife+' 秒'],
      ['溅射半径',s.splashRadius+' 单位'],['直击 / 溅射',s.damage.join('% / ')+'%']);
  }
  $('chosen').textContent=s.name;
  $('chosenIcon').replaceChildren(skillImage(s));
  $('entry').textContent=current.charge?'城墙起步 · 固定 +Z':(s===basicSkill?'普通攻击':'初始词条')+' · '+s.entry;
  $('coreOptions').hidden=!multi&&s===basicSkill;
  $('swordOptions').hidden=s!==basicSkill&&!basic;
  $('parameters').replaceChildren(...values.map(([key,value])=>{
    const div=document.createElement('div');
    const label=document.createElement('dt'),val=document.createElement('dd');
    label.textContent=key;val.textContent=value;div.append(label,val);
    return div;
  }));
  const d=period();
  $('period').textContent=d.toFixed(2);
  seek.setAttribute('aria-valuemax',d.toFixed(2));
  $('marks').replaceChildren(...Array.from(new Set(current.hits.map(hit=>hit.at%d)),time=>{
    const mark=document.createElement('i');
    mark.style.left=time/d*100+'%';
    return mark;
  }));
}
function render() {
  const local=cycleTime();
  const casting=$('castFx').checked && !sampleDuration() && castEffects;
  const lightTrails=casting===compactEffects||casting===rotatingCast;
  const states=plans.map(p=>castState(p,t,loop.checked||(!multi&&p===basic),lightTrails));
  const pose=drawActors(states,t,casting);
  if(!$('attachments').hidden)inspect(pose);
  drawHud(states);
  if(multi) {
    $('overview').textContent='已播放 '+t.toFixed(2)+' 秒';
    for(const state of states) {
      const {p,elapsed}=state;
      const {row,remaining}=choices[scene.skills.indexOf(p.skill)];
      const left=Math.max(0,p.interval-elapsed);
      const label=left>0?countdown(state)+'s':'就绪';
      if(remaining.textContent!==label)remaining.textContent=label;
      row.style.setProperty('--progress',1-left/p.interval);
    }
  }
  const released=current.skill===basicSkill && local>=current.start && local<current.flight.visibleAt
    && swordStyleAt(t-local+current.start)!=='original';
  const phase=released?'飞剑飞行':current.phases.findLast(p=>p.at<=local+1e-7).name;
  $('phase').textContent=phase;
  $('elapsed').textContent=local.toFixed(2);
  $('fill').style.width=(100*local/period())+'%';
  seek.setAttribute('aria-valuenow',local.toFixed(2));
  seek.setAttribute('aria-valuetext',phase+'，'+local.toFixed(2)+' 秒');
}
function tick(now) {
  if(paused)return;
  if(last)t+=Math.max(0,now-last)*speed/1000;
  last=now;
  if(!loop.checked&&t>=period()){t=period();setPaused(true);return;}
  render();raf=requestAnimationFrame(tick);
}
function setPaused(value) {
  cancelAnimationFrame(raf);
  paused=value;last=0;
  if(!paused&&!loop.checked&&t>=period())rewind();
  const action=paused?'继续':'暂停';
  $('pause').querySelector('span').textContent=action;
  $('playIcon').setAttribute('d',paused?'M6 4 L19 12 L6 20 Z':'M8 5V19 M16 5V19');
  $('gamePause').setAttribute('aria-label',action);
  render();
  if(!paused)raf=requestAnimationFrame(tick);
}
function preparePlans() {
  const focus=scene.skills[index];
  const skills=multi?equipped():[focus];
  const make=s=>plan(s,saved.get(s.id),chargeForm);
  plans=skills.map(make);
  basic=$('basic').checked&&(multi||focus!==basicSkill)?make(basicSkill):null;
  if(basic)plans.unshift(basic);
  current=plans.find(p=>p.skill===focus);
  scene.skills.forEach((s,i)=>{
    const active=multi&&plans.find(p=>p.skill===s);
    choices[i].note.textContent=active?'间隔 '+Number(active.interval.toFixed(2))+' 秒':'冷却 '+labelTime(cdOf(s))+' 秒';
  });
}
function syncSelection() {
  const cores=equipped();
  $('count').textContent=cores.length+'/'+capacity;
  $('libraryLabel').textContent=multi?'搭配 '+$('count').textContent:'切换技能';
  buttons.forEach((b,i)=>{
    const s=scene.skills[i],weapon=s===basicSkill;
    const {row,check,remaining}=choices[i];
    const on=weapon?$('basic').checked:cores.includes(s);
    b.disabled=multi&&!weapon&&!on&&cores.length===capacity;
    b.setAttribute('aria-pressed',index===i);
    check.checked=on;
    check.disabled=b.disabled||(!weapon&&on&&cores.length===1);
    row.classList.toggle('equipped',on);
    if(!on)remaining.textContent='';
  });
  syncSlots();showCooldown();describe();
}
function select(i,still=false) {
  index=i;
  preparePlans();
  rewind();
  syncSelection();
  setPaused(still);
}
function setMode(next) {
  if(multi===next)return;
  multi=next;
  $('single').setAttribute('aria-pressed',!multi);
  $('multi').setAttribute('aria-pressed',multi);
  $('count').hidden=!multi;
  catalog.classList.toggle('multi',multi);
  if(!multi)$('overview').textContent='750 × 1334';
  const focus=multi&&!loadout.has(current.skill)?equipped()[0]:current.skill;
  select(scene.skills.indexOf(focus));
}
function equip(s,on,focus=current.skill) {
  if(s===basicSkill) {
    $('basic').checked=on;
  } else if(on) {
    if(loadout.size>=capacity)return;
    loadout.add(s);
  } else {
    if(loadout.size===1)return;
    loadout.delete(s);
  }
  if(!on&&focus===s)focus=equipped()[0];
  const i=scene.skills.indexOf(focus);
  if(multi&&s===basicSkill) {
    // Switching the weapon on or off never rewinds the core skills.
    index=i;
    preparePlans();syncSelection();render();
  } else select(i);
}
function choose(i) {
  const s=scene.skills[i];
  if(buttons[i].disabled)return;
  if(buttons[i].parentElement.hidden){$('query').value='';filterList();}
  buttons[i].scrollIntoView({block:'nearest'});
  if(!multi)return select(i);
  const selected=plans.find(p=>p.skill===s);
  if(!selected)return equip(s,true,s);
  // Inspect another member without interrupting the shared battle clock.
  index=i;current=selected;
  syncSelection();render();
}
function replay() {
  rewind();
  setPaused(false);
}
function jump(to) {
  const start=loop.checked?t-cycleTime():0;
  t=start+Math.max(0,Math.min(to,period()-(loop.checked?1e-7:0)));
  setPaused(true);
}
function bind() {
  setupLibrary();setupCd();setupAttachments();setupSword();
  $('chargeLight').onchange=render;
  const forms=[...$('chargeForm').querySelectorAll('button')];
  forms.forEach((button,i)=>button.onclick=()=>{
    chargeForm=i;
    forms.forEach(b=>b.setAttribute('aria-pressed',b===button));
    preparePlans();
    describe();
    if(paused)render();else replay();
  });
  $('castArea').onclick=$('replay').onclick=replay;
  $('gamePause').onclick=$('pause').onclick=()=>setPaused(!paused);
  $('basic').onchange=()=>equip(basicSkill,$('basic').checked);
  const styles=$('castStyle').querySelectorAll('button');
  $('castFx').onchange=()=>{
    for(const btn of styles)btn.disabled=!$('castFx').checked;
    if(paused)render();else replay();
  };
  for(const button of styles) {
    button.onclick=()=>{
      castEffects=castStyles[button.id];
      for(const btn of styles)btn.setAttribute('aria-pressed',btn===button);
      if(paused||multi)render();else replay();
    };
  }
  loop.onchange=()=>{
    swordChanges=[];
    t=multi?0:cycleAge(t,current.interval);describe();
    if(loop.checked)setPaused(false);else render();
  };
  for(const b of rates)b.onclick=()=>{
    speed=Number(b.dataset.speed);
    rates.forEach(r=>r.setAttribute('aria-pressed',b===r));
  };
  seek.onclick=e=>{
    const box=seek.getBoundingClientRect();
    jump(period()*(e.clientX-box.left)/box.width);
  };
  seek.onkeydown=e=>{
    const position=cycleTime();
    const to={ArrowLeft:position-1/30,ArrowRight:position+1/30,Home:0,End:period()};
    if(Object.hasOwn(to,e.code)){e.preventDefault();jump(to[e.code]);}
  };
  addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey||e.repeat||e.isComposing)return;
    if(e.key==='Escape' && $('library').classList.contains('open')){libraryOpen(false);return;}
    if(e.key==='Escape' && e.target===$('query')){$('query').value='';filterList();$('query').blur();}
    if(e.target.matches('input:not([type=checkbox]),select'))return;
    if(e.key==='/'){e.preventDefault();libraryOpen(true);$('query').select();}
    if(e.code==='Space'&&!e.target.closest('button,input')){e.preventDefault();setPaused(!paused);}
    if(e.code==='KeyR')replay();
    if(/^[1-9]$/.test(e.key)&&buttons[Number(e.key)-1]){choose(Number(e.key)-1);libraryOpen(false);}
  });
  document.addEventListener('visibilitychange',()=>{last=0;});
}
async function start() {
  for(const b of document.querySelectorAll('button,input,select'))b.disabled=true;
  const loaded=Object.entries(imagesData).map(([name,src])=>{
    const img=new Image();img.src=src;art.set(name,img);
    return img.decode();
  });
  await Promise.all([...loaded,...Object.keys(scene.fonts).map(f=>document.fonts.load('24px '+f))]);
  const charge=coreSkills.find(s=>s.mode==='charge');
  goldenCharge.setup(charge);
  map.fillStyle='#08090a';map.fillRect(0,0,scene.width,scene.height);
  for(const l of [...scene.ground,...scene.wall])place(map,l);
  await Promise.all(Object.entries(clipsData).map(([key,data])=>unpack(key,data)));
  for(const b of document.querySelectorAll('button,input,select'))b.disabled=false;
  restore();bind();
  select(location.hash==='#charge'?scene.skills.indexOf(charge):0,matchMedia('(prefers-reduced-motion: reduce)').matches);
  $('loading').hidden=true;
  $('field').dataset.ready='true';
}
start().catch(error=>{
  console.error(error);
  $('loading').textContent='载入失败。请用新版 Chrome 或 Edge 打开完整的「核心技能预演.html」。';
});
