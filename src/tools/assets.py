from pathlib import Path
import re, json, shutil, subprocess
A=Path("D:/project/T8game_client/Assets")
here=Path(__file__).resolve().parents[1]
tmp=here/'.work'
tmp.mkdir(exist_ok=True)
U=tmp/'Bake'
paths=tmp/'refs.txt'
names={'blade':'feijian/eff_pg_feijian_zd','castFlash':'feijian/eff_feijian_kaihuo','fire':'lihuojue/eff_lihuojue_skill01_fly','burst':'lihuojue/eff_lihuojue_skill01_hit','ice':'xuanbingci/eff_xuanbingci_skill01_fly2','shard':'xuanbingci/eff_xuanbingci_skill01_hit2','thunder':'tianleiyin/eff_tianleiyin_skill01_prepare01'}
if not paths.exists():
    paths.write_bytes(subprocess.check_output(['rg','--no-heading','--replace','$1','--with-filename','--only-matching','-g','*.meta','^guid: (.+)$',str(A/'Effect'),str(A/'Resources'/'Effect')],encoding=None))
assets={}
def readrefs(txt):
    for line in txt.splitlines():
        if '.meta:' not in line: continue
        p,k=line.rsplit('.meta:',1)
        assets[k.strip()]=Path(p)
readrefs(paths.read_text(encoding="utf-8"))
readrefs(subprocess.check_output(['rg','--with-filename','--only-matching','-g','*.shader.meta','-g','*.cginc.meta','^guid: (.+)$','--replace','$1',str(A)]).decode('utf8'))
print('refs',len(assets))
files=set()
def add(p):
    if p in files: return
    files.add(p)
    if p.suffix.lower() in ('.prefab','.mat','.controller','.anim','.asset'):
        data=p.read_text(encoding='utf-8')
        for g in set(re.findall(r'guid: (\w{32})',data)):
            if g.startswith('00000000') or g=='9ebcf05296dd282498940cf99e88ef15': continue
            if g in assets: add(assets[g])
            else: print('missing',p.name,g)
    if p.suffix in ('.shader','.cginc'):
        for inc in re.findall(r'#include\s+"(.*?)"',p.read_text(encoding='utf-8',errors='ignore')):
            q=(A.parent/inc if inc.startswith('Assets/') else p.parent/inc).resolve()
            if q.exists():add(q)
for n in names.values():add(A/'Resources/Effect/skill'/(n+'.prefab'))
add(A/'Resources/Effect/common/buff/mabi/eff_tongyong_mabi_hit.prefab')
for p in sorted(files):
    if p.suffix in ['.shader','.cginc']:print(p.relative_to(A))
    assert p.suffix.lower() not in ('.cs','.dll','.js')
    dest=U/'Assets'/p.relative_to(A)
    dest.parent.mkdir(parents=True,exist_ok=True)
    for ext in ['', '.meta']:shutil.copyfile(str(p)+ext,str(dest)+ext)
print('total',len(files))
(U/'ProjectSettings').mkdir(exist_ok=True)
for f in ['ProjectVersion.txt','TagManager.asset','TimeManager.asset']:
    shutil.copyfile(A.parent/'ProjectSettings'/f,U/'ProjectSettings'/f)
(U/'Packages').mkdir(exist_ok=True)
(U/'Packages/manifest.json').write_text(json.dumps(dict(dependencies={'com.unity.modules.'+n:'1.0.0' for n in ('animation','imageconversion','particlesystem','physics','physics2d','audio','imgui','jsonserialize')})))
(U/'Assets/Editor').mkdir(exist_ok=True)
shutil.copyfile(here/'tools/Capture.cs',U/'Assets/Editor/Capture.cs')
shutil.copytree(A/'Resources/RenderAssets',U/'Assets/Resources/RenderAssets',dirs_exist_ok=True)
shutil.copyfile(A.parent/'ProjectSettings/QualitySettings.asset',U/'ProjectSettings/QualitySettings.asset')
for package in (A.parent/'Packages').glob('com.unity.render-pipelines.*'):
    if not (U/'Packages'/package.name).exists():
        shutil.copytree(package,U/'Packages'/package.name)
deps=json.loads((U/'Packages/manifest.json').read_text())['dependencies']
for lib in ['burst','mathematics','shadergraph','collections','searcher']:
    path=next((A.parent/'Library/PackageCache').glob('com.unity.'+lib+'@*'))
    deps['com.unity.'+lib]='file:'+path.as_posix()
deps['com.unity.ugui']='1.0.0'
(U/'Packages/manifest.json').write_text(json.dumps(dict(dependencies=deps)))
