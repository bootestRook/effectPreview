"""Rebuild the standalone page from the local source tree. Requires only Python 3."""
import base64
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]

def read(name):
    return (root/name).read_text(encoding='utf-8-sig').strip()

def save_data(scene,images,clips):
    # The charge sprites and sword variants live outside the client.
    charge=json.loads(read('fx/charge/skill.json'))
    skills=scene['skills']
    skills.append(charge)
    assert len({s['id'] for s in skills})==len(skills)
    for skill in skills:
        assert skill['clips'] and all(key in scene['hero']['sheets'] for key in skill['clips'])
    for name in charge['textures']:
        png=(root.parent/name).read_bytes()
        images[name]='data:image/png;base64,'+base64.b64encode(png).decode('ascii')
    for path in sorted((root/'fx/sword').glob('*.png')):
        name=path.relative_to(root).as_posix()
        images[name]='data:image/png;base64,'+base64.b64encode(path.read_bytes()).decode('ascii')
    parts={'scene':scene,'imagesData':images,'clipsData':clips}
    data='\n'.join('const '+name+'='+json.dumps(value,separators=(',',':'),ensure_ascii=False)+';'
                   for name,value in parts.items())
    for name,value in [('parameters.json',json.dumps(skills,ensure_ascii=False,indent=2)),('data.js',data)]:
        if not (root/name).exists() or read(name)!=value:
            (root/name).write_text(value,encoding='utf-8')

def load_data():
    # Reuse the packed scene, client images and Unity clips for offline builds.
    scene,images,clips=(json.loads(line.split('=',1)[1][:-1]) for line in read('data.js').splitlines())
    old=next(s for s in scene['skills'] if s['id']=='charge')
    scene['skills'].remove(old)
    images={k:v for k,v in images.items() if k not in old['textures'] and not k.startswith('fx/sword/')}
    return scene,images,clips

def build():
    save_data(*load_data())
    page = read('index.html')
    for name in ['fonts.css','preview.css']:
        ref=f'<link rel="stylesheet" href="{name}">'
        assert page.count(ref)==1, name
        page=page.replace(ref,'<style>\n'+read(name)+'\n</style>')
    for name in ['data.js','battle.js','sword.js','anchors.js','cast-fx.js','charge-chariot.js','charge-rig.js','charge-trails.js','charge.js',
                 'fire-cast.js','ice-cast.js','thunder-cast.js','compact-cast.js','rotation-cast.js','preview.js']:
        ref=f'<script src="{name}"></script>'
        assert page.count(ref)==1, name
        page=page.replace(ref,'<script>\n'+read(name)+'\n</script>')
    target=root.parent/'核心技能预演.html'
    target.write_text(page,encoding='utf-8')
    print(target,target.stat().st_size)

if __name__=='__main__':
    build()
