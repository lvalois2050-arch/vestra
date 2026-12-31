import glob,gzip,struct,numpy as np
from PIL import Image, ImageOps
def dump(items,out):
    with open(out,'wb') as f:
        for lab,im in items:
            im=im.convert('RGBA'); im.thumbnail((200,200)); b=lab.encode(); f.write(struct.pack('<HHH',len(b),*im.size)+b+im.tobytes())
for sp in ['train','test','validation']:
    it=[]
    for d in glob.glob(f'cds/{sp}/*'):
        for p in sorted(glob.glob(d+'/*'))[: (60 if sp=='train' else 999)]: it.append((d.split('/')[-1],ImageOps.exif_transpose(Image.open(p))))
    dump(it,f'cds-{sp}.bin')
L=['tee','trouser','pullover','dress','coat','sandal','shirt','sneaker','bag','boot']
for sp,o,n in [('train',60000,1500),('t10k',10000,1500)]:
    X=np.frombuffer(gzip.open(f'fm/data/fashion/{sp}-images-idx3-ubyte.gz').read()[16:],np.uint8).reshape(-1,28,28); y=np.frombuffer(gzip.open(f'fm/data/fashion/{sp}-labels-idx1-ubyte.gz').read()[8:],np.uint8); it=[]
    for k in range(n):
        g=Image.fromarray(X[k]).resize((140,140),Image.BICUBIC); a=np.array(g).astype(float); m=np.clip(a/40,0,1)[...,None]; rgb=np.stack([a*.8+30]*3,-1)*m+np.array([90,170,230])*(1-m)
        c=Image.new('RGB',(180,180),(90,170,230)); c.paste(Image.fromarray(rgb.astype('uint8')),(20,20)); it.append((L[y[k]],c))
    dump(it,f'fm-{sp}.bin')
