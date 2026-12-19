import sys,json,glob
from PIL import Image,ImageDraw
d=sys.argv[1]; step=float(sys.argv[2]); cols=int(sys.argv[3]) if len(sys.argv)>3 else 6
t=json.load(open(d+'/times.json')); t0=t[0]
files=sorted(glob.glob(d+'/*.jpg'))
picks=[];nxt=0
for i,ti in enumerate(t):
    if ti-t0>=nxt: picks.append(i); nxt+=step
ims=[Image.open(files[i]) for i in picks]
w=300; h=int(ims[0].height*w/ims[0].width)
rows=(len(ims)+cols-1)//cols
S=Image.new('RGB',(w*cols,(h+16)*rows),'white');dr=ImageDraw.Draw(S)
for k,(i,im) in enumerate(zip(picks,ims)):
    x=(k%cols)*w;y=(k//cols)*(h+16)
    S.paste(im.resize((w,h)),(x,y+16));dr.text((x+4,y+2),f'{t[i]-t0:.1f}s #{i+1}',fill='black')
S.save(sys.argv[4] if len(sys.argv)>4 else d+'_sheet.png')
print(ims[0].size)
