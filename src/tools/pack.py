"""Pack the T8 showcase as a self-contained, offline HTML file."""
import argparse
import base64
import json
import math
import struct
from pathlib import Path
from io import BytesIO
from xml.etree import ElementTree as XML

import yaml
from fontTools import subset
from fontTools.ttLib import TTFont
from build import load_data, save_data

root = Path(__file__).resolve().parents[1]
prev = root / 'scene'
client = Path('D:/project/T8game_client')
resources = client / 'Assets/Resources'
Q = 2**32
STEP = 286331153  # FTimer fixed-point 1/15 s
# SkillIndex transitions in ActorModel/AnimCommon/controller/animator_player.controller.
ANIMATIONS = {1:'skill1', 2:'skill2', 3:'skill3', 4:'Attack1', 5:'Attack2', 6:'Attack3'}

def text(p):
    return p.read_text(encoding='utf-8-sig')

def table(name, size):
    data = (resources/'Config/ResBin_fp'/f'{name}.bytes').read_bytes()
    count, = struct.unpack_from('>I', data, 12)
    assert len(data) == 20 + size*count, name
    return {struct.unpack_from('>I',data,i)[0]:data[i:i+size] for i in range(20,len(data),size)}

def number(v):
    return round(v/Q, 6)

def fp(node):
    return number(node['_serializedValue'])

def disp(n, tag):
    src = text(resources/'SkillDisp'/f'{n}.asset')
    doc = yaml.safe_load(src[src.index('MonoBehaviour:'):])['MonoBehaviour']
    assert str(doc['m_Name']) == str(n)
    return doc['m_skillDispData']['m_dmltXjskpAll'+tag][0]

def xml(n):
    return XML.parse(client/'EditorData/SkillEditor/SkillXml'/f'{n}.xml')

def bullet(n):
    elem=disp(n,'ElemBullet')
    behavior=elem['m_bulletBehaviorParam']
    move=behavior['m_flyBulletMoveMode']
    effect=elem['m_bulletEffectParam']['m_bulletEffects'][0]
    assert int(xml(n).findtext('.//m_flyBulletMoveMode/m_initMoveSpeed/_serializedValue'))==move['m_initMoveSpeed']['_serializedValue']
    params=dict(speed=fp(move['m_initMoveSpeed']),radius=fp(elem['m_bulletHitParam']['m_bulletTestParam']['m_radius']),
                distance=fp(move['m_shootRange']),through=behavior['m_hitThroughCount'],reveal=fp(move['m_disShowBullet']),
                offset=fp(elem['m_launchShootParam']['m_position']['m_posOffset']['z']))
    return params,behavior,move,effect

def read_strings(data,i,count):
    names=[]
    for _ in range(count):
        n,=struct.unpack_from('>I',data,i)
        i+=4
        names.append(data[i:i+n].rstrip(b'\0').decode('utf8'))
        i+=n
    return names,i

def effect_groups():
    data=(resources/'Config/ResBin/SkillEffectGroupConfig.bytes').read_bytes()
    i=20
    paths={}
    for _ in range(struct.unpack_from('>I',data,12)[0]):
        group,kind,skin,count=struct.unpack_from('>4I',data,i)
        names,i=read_strings(data,i+16,3)
        i+=1
        if count:
            paths[kind,skin,group]=names[0]
    assert i==len(data)
    return paths

def buff_visual():
    data=(resources/'Config/ResBin/BuffVisualConfig.bytes').read_bytes()
    start=data.index(b'Effect/common/buff/mabi/eff_tongyong_mabi_hit')-8
    assert struct.unpack_from('>I',data,start)[0]==2
    names,i=read_strings(data,start+4,3)
    assert names[2]=='DM_ACTOR_S_BREAST'
    _,_,z,_,size,_=struct.unpack_from('>6f',data,i+6)
    return dict(shock=names[0],shockOffset=round(z,5),shockScale=round(size,5))

def import_hero(scene):
    points=json.loads(text(root/'hero/right/points.json'))
    sheets=points.pop('sheets')
    hero=scene['hero']
    assert points['model']==hero['model']
    assert set(sheets)=={'idle',*ANIMATIONS.values()}
    hero['sheets']=sheets
    for key,sheet in sheets.items():
        sheet['file']=f'hero/right/{key}.png'
        assert sheet['count']==len(points['clips'][key])
        assert sheet['fps']==points['fps']
        w,h=sheet['frame']
        assert struct.unpack_from('>II',(root/sheet['file']).read_bytes(),16)==(w*sheet['columns'],h*(sheet['count']//sheet['columns']))
    hero['spine']=points
    # BattleCore uses the world root. ActorDisplayCmpt moves its display root by the walk radius.
    male_id=number(struct.unpack_from('>q',table('FuncParamConfig',12)[14],4)[0])
    model=struct.unpack('>i4qB10q',models[male_id])
    hero['modelId']=int(male_id)
    ppu=scene['pixelsPerUnit']
    hero['dy']=round(number(model[10])*number(model[1])*ppu,5)
    height=round(number(model[7])*number(model[1])*ppu,5)
    births=(resources/'Config/ResBin_fp/PlayerBornPosConfig.bytes').read_bytes()
    born=next(births[i:i+312] for i in range(20,len(births),312) if struct.unpack_from('>II',births,i)==(1,1))
    coreX,coreZ=[number(v)*ppu for v in struct.unpack_from('>qq',born,216)]
    coreScale=number(struct.unpack_from('>q',born,280)[0])
    anchors=[]
    for label,name,idx in [('右手武器','R_WEAPON',12),('胸口','BREAST',5),('头顶','HEAD',6),('武器目标','WEAPON_TARGET',13),('武器目标基点','WEAPON_TARGET_BASE',14)]:
        key='DM_ACTOR_'+name
        anchors.append(dict(label=label,key=key,id=idx,bone=points['bones'].index(key),group='角色骨骼'))
    for label,name,idx,x,y in [('脚底','ACTOR_S_ROOT',1,0,0),('胸口','ACTOR_S_BREAST',2,0,-height/2),
        ('头顶','ACTOR_S_HEAD',3,0,-height),('核心','CORE_S_ROOT',100,coreX,-coreZ),
        ('超武一','ULTRAWEAPON1_S_ROOT',500,0,0),('超武二','ULTRAWEAPON2_S_ROOT',501,0,0)]:
        anchors.append(dict(label=label,key='DM_'+name,id=idx,group='固定挂点',dx=x,dy=y,scale=coreScale if idx==100 else 1))
    for a in anchors[5:9]:
        anchors.append(dict(**{**a,'group':'战斗逻辑','dy':a['dy']-hero['dy'],'scale':1}))
    anchors.append(dict(label='武器目标基点',key='DM_ACTOR_S_WEAPON_TARGET_BASE',id=18,group='战斗逻辑',dx=0,dy=-hero['dy']))
    hero['anchors']=anchors
    for ext in ['.png','.atlas.txt','.skel.bytes']:
        f=hero['model']+ext
        read=text if ext=='.atlas.txt' else Path.read_bytes
        assert read(root/'hero/spine'/f)==read(client/'Assets/ActorModel/Player'/hero['model']/f), 'Spine files changed'

    for skill in scene['skills']:
        if skill['mode']=='basic':
            primary=skill['parts'][0]
            assert disp(primary,'ElemAnimation')['m_exRandomAnimId']
            # The XML preserves the integer array that Unity writes as raw hex in YAML.
            ids=xml(primary).findall('.//m_dmltXjskpAllElemAnimation/*/m_animatorIds/int')
            skill['clips']=[ANIMATIONS[int(node.text)] for node in ids]
            # The random attack event lasts 0.01 s. Use the actual swing length.
            durations={sheets[key]['count']/sheets[key]['fps'] for key in skill['clips']}
            assert len(durations)==1, 'Expected equal swing lengths'
            skill['cast']=durations.pop()
        else:
            anim=disp(skill['id'],'ElemAnimation')
            skill['clips']=[ANIMATIONS[anim['m_animatorId']]]
            skill['cast']=fp(anim['m_animatorTime']['m_durTime'])
    (root/'hero/anchors.json').write_text(json.dumps(anchors,ensure_ascii=False,indent=2),encoding='utf-8')

parser=argparse.ArgumentParser()
parser.add_argument('--hero',action='store_true',help='Refresh the hero and cast animations only')
args=parser.parse_args()
models = table('ModelConfig',117)
if args.hero:
    scene,images,clips=load_data()
    for sheet in scene['hero']['sheets'].values():
        del images[sheet['file']]
    import_hero(scene)
    for sheet in scene['hero']['sheets'].values():
        png=(root/sheet['file']).read_bytes()
        images[sheet['file']]='data:image/png;base64,'+base64.b64encode(png).decode('ascii')
    save_data(scene,images,clips)
    print('Updated hero animations:',', '.join(scene['hero']['sheets']))
    raise SystemExit

paths=effect_groups()
groups={group:v for (kind,skin,group),v in paths.items() if kind==2 and skin==0}

builds = table('BuildConfig',71)
base = table('SkillBaseConfg',510)
buffs = table('BuffAttrConfig',190)
skills = []
for entry,name,mode,fly,suffix in [
    (101,'离火诀','burst','fire','hqs'),
    (201,'玄冰刺','pierce','ice','hbs'),
    (301,'天雷引','lightning',None,'lds')
]:
    main,first,second,selector = struct.unpack_from('>i3i',builds[entry],9)
    cd, = struct.unpack_from('>q',base[main],21)
    damage = [round(100*number(struct.unpack_from('>3i3q',base[main],53+36*i)[3]))
              for i in range(1 if entry==201 else 2)]
    rule = disp(selector,'RuleEvent')
    select = rule['m_selectRandomEnemy']
    delay = rule['m_triggleStart']['m_eventTime']['_serializedValue']
    assert int(xml(selector).findtext('.//m_dmltXjskpAllRuleEvent/*/m_triggleStart/m_eventTime/_serializedValue')) == delay
    # Timer checks before this tick's CD refresh, once every two BattleCore ticks.
    cycle = (math.ceil(cd/STEP)//2+1)*2
    row = dict(name=name,entry=entry,id=main,parts=[first,second,selector],
               mode=mode,flight=fly,group='核心技能',key=len(skills)+1,
               icon='assets/hud/zd_cardskill_'+suffix+'_icon'+('2' if suffix=='lds' else '')+'.png',
               cd=number(cd),cycle=cycle,damage=damage,
               delay=number(delay),spawn=math.ceil(delay/STEP),count=select['m_shootCnt'],
               search=fp(select['m_searchTargetParam']['m_distance']))
    assert row['count']==1
    if entry in (101,201):
        params,b,_,effect=bullet(first)
        row.update(params,projectile=effect['m_prefabPath'])
        assert groups[effect['m_effectGroupID']]==row['projectile']
        if entry==201:
            eff=disp(first,'ElemEffect')['m_effectInfo']
            row.update(slowDivisor=fp(b['m_resistanceBulletFlyResistance']),slowMax=fp(b['m_maxHitSlowSpeedRatio']),
                       slowTime=fp(b['m_perHitSlowSpeedRatioDuration']),hit=eff['m_prefabPath'],hitLife=fp(eff['m_lifeTime']))
    if entry in (101,301):
        aoe=disp(second,'ElemShootPoint')
        test=aoe['m_shootTestParam']
        row.update(splashRadius=fp(test['m_range']['m_radiusOut']),splashDelay=fp(aoe['m_shootFireCount']['m_delayStart']),
                   splashScale=fp(aoe['m_effectInfo']['m_scale']))
        if entry==101:
            row.update(hit=groups[aoe['m_effectInfo']['m_effectGroupID']])
        else:
            strike=disp(first,'ElemShootPoint')
            buff=disp(second,'ElemBuff')['m_buffId']
            row.update(buff_visual(),splashEffect=aoe['m_effectInfo']['m_prefabPath'])
            row.update(radius=fp(strike['m_shootTestParam']['m_range']['m_radiusOut']),
                       strikeDelay=fp(strike['m_shootFireCount']['m_delayStart']),
                       hit=groups[strike['m_effectInfo']['m_effectGroupID']],buff=buff,
                       shockLife=number(struct.unpack_from('>q',buffs[buff],8)[0]))
    skills.append(row)

# Default weapon 12000 resolves skill and build through the runtime gun table.
gun=table('GunBaseConfig',56)[12000]
sid,=struct.unpack_from('>I',gun,4)
entry,=struct.unpack_from('>I',gun,52)
primary,=struct.unpack_from('>I',base[sid],13)
projectile,=struct.unpack_from('>I',builds[entry],13)
weapon_cd,=struct.unpack_from('>q',base[sid],21)
rule=disp(primary,'RuleEvent')['m_selectRandomEnemy']
params,_,move,effect=bullet(projectile)
fx=disp(primary,'ElemEffect')
assert fp(effect['m_scale'])==1.2
assert fp(fx['m_effectInfo']['m_scale'])==.5
weapon_attrs={attr:number(value) for attr,kind,value in struct.iter_unpack('>HBq',gun[8:52])}
skills.append(dict(weaponRatio=round(100*weapon_attrs[148]),id=sid,name='飞剑',entry=entry,parts=[primary,projectile],group='普通攻击',key=4,
    mode='basic',flight='blade',icon='assets/hud/zd_jq_skill_icon.png',
    cd=number(weapon_cd),cycle=(math.ceil(weapon_cd/STEP)//2+1)*2,
    spawn=math.ceil(move['m_delayMove']['_serializedValue']/STEP),delay=fp(move['m_delayMove']),
    search=fp(rule['m_searchTargetParam']['m_distance']),count=rule['m_shootCnt'],
    damage=[round(100*number(struct.unpack_from('>3i3q',base[sid],53)[3]))],
    **params,projectile=paths[1,sid,effect['m_effectGroupID']],
    projectileScale=fp(effect['m_scale']),flash=paths[1,sid,fx['m_effectInfo']['m_effectGroupID']],
    flashScale=fp(fx['m_effectInfo']['m_scale']),flashLife=fp(fx['m_effectInfo']['m_lifeTime']),
    flashPoint=fx['m_position']['m_dummyParam']['m_pos'],flashDelay=fp(fx['m_triggleStart']['m_eventTime'])))
# Reuse the original BattleMainUI rectangles and sprite pivots, refreshing resources from the client.
scene = json.loads(text(prev/'layout.js').split('=',1)[1].strip().rstrip(';'))
origins = json.loads(text(prev/'sources.json'))['files']
scene['skills']=skills
import_hero(scene)
for kind,model in zip(('bird','guard','pot'),(40,50,120)):
    m=scene['models'][kind]
    info=struct.unpack('>i4qB10q',models[model])
    assert info[5]==1
    m['scale']=number(info[1])
    m['halfWidth']=round(100*m['scale']*number(info[6]),4)
    m['halfHeight']=round(50*m['scale']*number(info[7]),4)
    m['idle']=[]
    for p in sorted((client/'Assets/ActorModel/Monster'/m['model']/'idle').glob('*.png')):
        path='assets/monsters/'+m['model']+'/idle/'+p.name
        m['idle'].append(path)
        origins[path]=p.relative_to(client).as_posix()
        assert struct.unpack_from('>II',p.read_bytes(),16)==(m['width'],m['height'])
    assert m['idle']
# Fixed rehearsal formation. Four targets line up within the ice projectile's swept circle.
scene['monsters']=[dict(type=kind,x=x,y=y,frame=i*7) for i,(kind,x,y) in enumerate([
    ('pot',180,243),('pot',467,281),('pot',350,314),('bird',139,369),
    ('guard',497,458),('bird',285,456),('pot',180,524),('pot',332,583),
    ('bird',555,618),('pot',130,679),('pot',442,748),('guard',356,773)])]
for item in scene['hud']:
    if item['name'].startswith('skillLevel'):item['text']='1级'
    item.pop('cooldownDegreesCCWFromTop',None)
    item.pop('cooldownAlpha',None)
for row in skills:
    origins[row['icon']]='Assets/UIRaw/T8_Battle/'+Path(row['icon']).name

def b64(data):
    return base64.b64encode(data).decode('ascii')

def embed(node):
    if isinstance(node,dict):
        for val in node.values():embed(val)
    elif isinstance(node,list):
        for val in node:embed(val)
    elif isinstance(node,str) and node.endswith('.png') and node not in images:
        if node.startswith(('hero/','scene/')):path=root/node
        else:path=client/origins[node]
        images[node]='data:image/png;base64,'+b64(path.read_bytes())

def fonts():
    result=''
    for family,path in scene['fonts'].items():
        font=TTFont(client/origins[path])
        chars='0123456789 :：./×核心技能特效预演离火诀玄冰刺天雷引重新施放飞剑技能库'+''.join(
            h.get('text','') for h in scene['hud'] if h.get('font')==family)
        sub=subset.Subsetter()
        sub.populate(text=chars)
        sub.subset(font)
        buf=BytesIO()
        font.save(buf)
        result+='@font-face{font-family:'+family+';src:url(data:font/'+path[-3:]+';base64,'+b64(buf.getvalue())+')}\n'
    return result

def effects():
    manifest={s['flight']:s['projectile'] for s in skills if s.get('flight')}
    for skill in skills:
        if 'hit' in skill:
            manifest[dict(burst='burst',pierce='shard',lightning='thunder')[skill['mode']]]=skill['hit']
        if 'shock' in skill:manifest['shock']=skill['shock']
        if 'flash' in skill:
            skill['flashBound']=any(a['id']==skill['flashPoint'] for a in scene['hero']['anchors'])
            manifest['castFlash']=skill['flash']
    clips={}
    for name,path in manifest.items():
        assert (resources/(path+'.prefab')).exists()
        clips[name]=b64((root/'fx'/(name+'.gz')).read_bytes())
    return clips

clips=effects()
images={}
embed(scene)
save_data(scene,images,clips)
(root/'fonts.css').write_text(fonts(),encoding='utf-8')
print('Imported', len(images),'images,',len(clips),'clips,',len(skills),'skills')
