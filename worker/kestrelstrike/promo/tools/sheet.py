import sys,os
from PIL import Image,ImageDraw
d=sys.argv[1];step=int(sys.argv[2]);out=sys.argv[3];a=int(sys.argv[4]) if len(sys.argv)>4 else 0;b=int(sys.argv[5]) if len(sys.argv)>5 else 99999
fs=sorted(f for f in os.listdir(d) if f.endswith('.jpg'))
fs=[f for f in fs if a<=int(f[:5])<=b][::step]
im0=Image.open(f'{d}/{fs[0]}');tw=384 if im0.width>im0.height else 180;th=int(tw*im0.height/im0.width)
cols=5 if tw==384 else 8;rows=(len(fs)+cols-1)//cols
c=Image.new('RGB',(cols*tw,rows*th));dr=ImageDraw.Draw(c)
for k,f in enumerate(fs):
  x,y=(k%cols)*tw,(k//cols)*th;c.paste(Image.open(f'{d}/{f}').resize((tw,th)),(x,y));dr.rectangle([x,y,x+46,y+16],fill=0);dr.text((x+3,y+2),f[:5],fill=(255,255,0))
c.save(out,quality=75)
