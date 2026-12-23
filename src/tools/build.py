"""Rebuild the standalone page from the local source tree. Requires only Python 3."""
from pathlib import Path

root = Path(__file__).resolve().parents[1]

def read(name):
    return (root/name).read_text(encoding='utf-8-sig').strip()

def build():
    page = read('index.html')
    for name in ['fonts.css','preview.css']:
        ref=f'<link rel="stylesheet" href="{name}">'
        assert page.count(ref)==1, name
        page=page.replace(ref,'<style>\n'+read(name)+'\n</style>')
    for name in ['data.js','battle.js','anchors.js','preview.js']:
        ref=f'<script src="{name}"></script>'
        assert page.count(ref)==1, name
        page=page.replace(ref,'<script>\n'+read(name)+'\n</script>')
    target=root.parent/'核心技能预演.html'
    target.write_text(page,encoding='utf-8')
    print(target,target.stat().st_size)

if __name__=='__main__':
    build()
