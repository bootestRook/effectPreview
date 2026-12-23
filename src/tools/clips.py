"""Pack the dual-pass Unity buffers for the fixed rehearsal formation."""
from pathlib import Path
import gzip
import struct

root = Path(__file__).resolve().parents[1]
dest = root/'fx'
dest.mkdir(exist_ok=True)
# At 30 fps the visible fire/ice trajectories last 14/18 frames. Keep one extra sample.
# Hit2 is capped by SkillDisp 2011 (0.5 s). Longer effects play through their particle tails.
for name,count in [('blade',18),('castFlash',30),('fire',15),('ice',19),('burst',30),('shard',15),('thunder',56),('shock',30)]:
    frames = root/'.work/frames'/name
    stream=bytearray()
    for index in range(count):
        raw=(frames/f'{index}.bin').read_bytes()
        x,y,w,h=struct.unpack_from('<4i',raw)
        assert len(raw)==16+w*h*4 and w>0 and h>0
        stream.extend(raw)
    blob=gzip.compress(stream,compresslevel=6,mtime=0)
    (dest/(name+'.gz')).write_bytes(blob)
    print(name,count,len(stream),len(blob))

