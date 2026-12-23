import json,base64,io
from PIL import Image
import os
H=os.path.dirname(os.path.abspath(__file__))
A=os.path.join(H,'out')
def enc(n,mime,size=None,crop=False,**kw):
    im=Image.open(f'{A}/{n}.png')
    if crop:
        bb=im.getbbox(); im=im.crop(bb)
    if size: im=im.resize(size,Image.LANCZOS)
    b=io.BytesIO(); im.save(b,'WEBP',method=6,**kw)
    return f'data:image/webp;base64,{base64.b64encode(b.getvalue()).decode()}',im.size
IMG={}; SIZE={}
for n,kw in [('table',dict(quality=84)),('cave',dict(quality=80)),('mcMetal',dict(quality=92)),('mcGem',dict(quality=92)),('titleP',dict(quality=90)),('titleL',dict(quality=90))]:
    IMG[n],SIZE[n]=enc(n,'webp',**kw)
mesh=json.load(open(f'{A}/mesh.json'))
open(os.path.join(H,'..','art.js'),'w').write('export const IMG='+json.dumps(IMG,separators=(',',':'))+';\nexport const MESH='+json.dumps(mesh,separators=(',',':'))+';\n')
print(SIZE,{k:len(v)//1024 for k,v in IMG.items()})
