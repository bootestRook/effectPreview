'use strict';
const catalog=$('catalog'), seek=$('seek'), input=$('cooldown'), loop=$('loop');
const rates=[...document.querySelectorAll('[data-speed]')];
const basicSkill=scene.skills.find(s=>s.mode==='basic');
const coreSkills=scene.skills.filter(s=>s.mode!=='basic');
const compact=matchMedia('(max-width:905px)');
const saved=new Map();
const storageKey='t8.preview.cooldown.';
let current,basic,index=0,t=0,speed=1,last=0,raf=0,paused=false;
const buttons=[], slots=[];
const labelTime=n=>Number(n.toFixed(4)).toString();
const cdOf=s=>saved.get(s.id)??s.cd;
function period() {
  return loop.checked?current.interval:Math.max(current.interval,current.end,sampleDuration());
}
function cycleTime() {
  return loop.checked?t%current.interval:Math.min(t,period());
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
  $('defaultCd').textContent='游戏默认 '+current.skill.cd+' 秒';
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
  buttons[index].querySelector('small').textContent='冷却 '+labelTime(value)+' 秒';
  current=plan(s,saved.get(s.id));
  t=0;last=0;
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
    for(const b of group.querySelectorAll('button')) {
      b.hidden=!b.dataset.terms.includes(q);
      if(!b.hidden)n++;
    }
    group.hidden=!n;
    group.querySelector('h3 span').textContent=n;
    count+=n;
  }
  $('noResult').hidden=!!count;
}
function setupLibrary() {
  const groups=new Map();
  scene.skills.forEach((s,i)=>{
    let section=groups.get(s.group);
    if(!section) {
      section=document.createElement('section');
      const heading=document.createElement('h3');
      heading.className='group';heading.append(s.group,document.createElement('span'));
      section.append(heading);catalog.append(section);groups.set(s.group,section);
    }
    const btn=document.createElement('button');
    btn.className='skill';
    btn.dataset.terms=[s.name,s.group,s.entry,s.id,...s.parts].join(' ').toLowerCase();
    const label=document.createElement('div'),nameEl=document.createElement('b'),note=document.createElement('small');
    nameEl.textContent=s.name;note.textContent='冷却 '+labelTime(cdOf(s))+' 秒';
    label.append(nameEl,note);
    btn.append(skillImage(s),label);
    if(i<9) {
      const shortcut=document.createElement('kbd');
      shortcut.textContent=i+1;
      btn.append(shortcut);
    }
    btn.onclick=()=>{select(i);libraryOpen(false);};
    section.append(btn);buttons.push(btn);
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
    const visible=[...catalog.querySelectorAll('button:not([hidden])')];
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

// The client HUD exposes three core slots and a weapon. The library can be longer.
function syncSlots() {
  const visible=coreSkills.slice(0,3);
  if(current.skill!==basicSkill&&!visible.includes(current.skill))visible[2]=current.skill;
  slots.length=0;
  $('slots').replaceChildren();
  for(const [num,s] of [...visible,basicSkill].entries()) {
    const weapon=s===basicSkill;
    const key=weapon?'weaponIcon':'skill'+(num+1);
    const layer=scene.hud.find(l=>l.name===key);
    if(!layer)continue;
    const [x,y,w,h]=layer.rect,btn=document.createElement('button');
    btn.className='slot';
    btn.setAttribute('aria-label','施放'+s.name);
    btn.setAttribute('aria-pressed',s===current.skill);
    btn.style.cssText='left:'+x/7.5+'%;top:'+y/13.34+'%;width:'+w/7.5+'%;height:'+(h+(weapon?0:8))/13.34+'%';
    btn.onclick=()=>select(scene.skills.indexOf(s));
    $('slots').append(btn);
    slots.push({key,s,weapon});
  }
}
function drawHud() {
  hud.clearRect(0,0,scene.width,scene.height);
  for(const item of scene.hud) {
    hud.save();
    const [x,y,w,h]=item.rect;
    const slot=slots.find(slot=>slot.key===item.name);
    if(item.name==='pauseIcon'&&paused) {
      hud.fillStyle='#fff';
      hud.beginPath();hud.moveTo(x,y);hud.lineTo(x+w,y+h/2);hud.lineTo(x,y+h);hud.fill();
    } else if(item.name==='time') {
      const clock=(99+Math.floor(t))%6000;
      drawText({...item,text:String(Math.floor(clock/60)).padStart(2,'0')+' : '+String(clock%60).padStart(2,'0')});
    } else if(item.text!==undefined)drawText(item);
    else if(slot&&!slot.weapon&&coreSkills.indexOf(slot.s)>=3)place(hud,{...item,file:slot.s.icon});
    else place(hud,item);
    if(slot && (slot.s===current.skill||slot.weapon&&basic)) {
      hud.strokeStyle='#ffdf86';hud.lineWidth=4;
      hud.beginPath();
      if(slot.weapon)hud.roundRect(x,y,w,h,10);
      else hud.arc(x+w/2,y+h/2,w/2+2,0,pi*2);
      hud.stroke();
      const show=slot.s===current.skill?current:basic;
      const elapsed=show===current?cycleTime():t%show.interval;
      const left=show.cd>0?Math.max(0,1-elapsed/show.cd):0;
      if(left>0) {
        hud.fillStyle='rgba(0,0,0,.4)';
        if(slot.weapon)hud.fillRect(x,y,w*left,h);
        else {
          hud.beginPath();hud.moveTo(x+w/2,y+h/2);
          hud.arc(x+w/2,y+h/2,w/2-2,-pi/2,-pi/2-left*2*pi,true);hud.fill();
        }
      }
    }
    hud.restore();
  }
}
function describe() {
  const s=current.skill;
  const values=[];
  if(s.projectile) {
    values.push(['初始弹速',s.speed+' 单位 / 秒'],['碰撞半径',s.radius+' 单位']);
    if(s.mode==='burst')values.push(['爆炸半径',s.splashRadius+' 单位'],['直击 / 爆炸',s.damage.join('% / ')+'%']);
    if(s.mode==='pierce')values.push(['穿透次数',s.through+' 次'],['单次伤害',s.damage[0]+'%']);
    if(s.mode==='basic')values.push(['飞剑缩放',s.projectileScale+' 倍'],['基础倍率 × 武器系数',s.damage[0]+'% × '+s.weaponRatio+'%']);
  } else {
    values.push(['落雷延迟',s.strikeDelay+' 秒'],['麻痹时长',s.shockLife+' 秒'],
      ['溅射半径',s.splashRadius+' 单位'],['直击 / 溅射',s.damage.join('% / ')+'%']);
  }
  $('chosen').textContent=s.name;
  $('chosenIcon').replaceChildren(skillImage(s));
  $('entry').textContent=(s===basicSkill?'普通攻击':'初始词条')+' · '+s.entry;
  $('withBasic').hidden=s===basicSkill;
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
  const pose=drawActors(current,t,loop.checked,basic);
  if(!$('attachments').hidden)inspect(pose);
  drawHud();
  const phase=current.phases.findLast(p=>p.at<=local+1e-7).name;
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
  if(!paused&&!loop.checked&&t>=period())t=0;
  const action=paused?'继续':'暂停';
  $('pause').querySelector('span').textContent=action;
  $('playIcon').setAttribute('d',paused?'M6 4 L19 12 L6 20 Z':'M8 5V19 M16 5V19');
  $('gamePause').setAttribute('aria-label',action);
  render();
  if(!paused)raf=requestAnimationFrame(tick);
}
function secondary() {
  basic=$('basic').checked&&current.skill!==basicSkill?plan(basicSkill,saved.get(basicSkill.id)):null;
}
function select(i,still=false) {
  index=i;
  const skill=scene.skills[i];
  current=plan(skill,saved.get(skill.id));
  t=0;secondary();
  showCooldown();
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
  if(buttons[i].hidden){$('query').value='';filterList();}
  buttons[i].scrollIntoView({block:'nearest'});
  syncSlots();describe();setPaused(still);
}
function jump(to) {
  const start=loop.checked?t-cycleTime():0;
  t=start+Math.max(0,Math.min(to,period()-(loop.checked?1e-7:0)));
  setPaused(true);
}
function bind() {
  setupLibrary();setupCd();setupAttachments();
  $('castArea').onclick=$('replay').onclick=()=>select(index);
  $('gamePause').onclick=$('pause').onclick=()=>setPaused(!paused);
  $('basic').onchange=()=>{secondary();t=0;setPaused(false);};
  loop.onchange=()=>{
    t%=current.interval;describe();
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
    if(e.target.matches('input,select'))return;
    if(e.key==='/'){e.preventDefault();libraryOpen(true);$('query').select();}
    if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();setPaused(!paused);}
    if(e.code==='KeyR')select(index);
    if(/^[1-9]$/.test(e.key)&&buttons[Number(e.key)-1]){select(Number(e.key)-1);libraryOpen(false);}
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
  map.fillStyle='#08090a';map.fillRect(0,0,scene.width,scene.height);
  for(const l of [...scene.ground,...scene.wall])place(map,l);
  await Promise.all(Object.entries(clipsData).map(([key,data])=>unpack(key,data)));
  for(const b of document.querySelectorAll('button,input,select'))b.disabled=false;
  restore();bind();
  select(0,matchMedia('(prefers-reduced-motion: reduce)').matches);
  $('loading').hidden=true;
  $('field').dataset.ready='true';
}
start().catch(error=>{
  console.error(error);
  $('loading').textContent='载入失败。请用新版 Chrome 或 Edge 打开完整的「核心技能预演.html」。';
});
