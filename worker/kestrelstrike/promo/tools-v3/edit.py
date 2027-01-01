#!/usr/bin/env python3
"""Portrait promo, cut to the beat. edit.py still <dir> <beat>... | edit.py part <k> <n> <out>"""
import sys,os,json,math,functools,subprocess,zlib
import numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from shots import S,T,END,NB
cv2.setNumThreads(1)
R='/home/user/rec/';CAP=R+'cap2/';WIDE=bool(os.environ.get('WIDE'));W,H=(1920,1080) if WIDE else (1080,1920);FPS=30;B=60/174.02;N=round(NB*B*FPS)
COL=dict(C=(0,229,255),M=(255,43,214),A=(255,176,32),S=(255,210,63),I=(230,252,255))
LOGO=(lambda q:q.crop(q.getbbox()))(Image.open('/home/user/ragnahhhhrock/30products30days/worker/kestrelstrike/public/brand/logo.png').convert('RGBA'))
FR=[round(s[0]*B*FPS) for s in S]+[round(END*B*FPS)]
@functools.lru_cache(None)
def font(sz,w=900):return ImageFont.truetype(f'{R}fonts/orb{w}.ttf',sz)
@functools.lru_cache(None)
def neon(text,sz,col,w=900,track=.03):
    f=font(sz,w);sp=int(sz*track);bb=[f.getbbox(c) if c!=' ' else(0,0,int(sz*.35),0) for c in text]
    tw=sum(b[2]-b[0] for b in bb)+sp*(len(text)-1);pad=int(sz*.6);w_,h_=tw+2*pad,int(sz*1.25)+2*pad
    m=Image.new('L',(w_,h_));d=ImageDraw.Draw(m);x=pad
    for c,b in zip(text,bb):
        if c!=' ':d.text((x-b[0],pad),c,font=f,fill=255)
        x+=b[2]-b[0]+sp
    core=np.asarray(m,np.float32)/255;q=m.resize((w_//4,h_//4),Image.BILINEAR)
    g=lambda r:np.asarray(q.filter(ImageFilter.GaussianBlur(r)).resize((w_,h_),Image.BILINEAR),np.float32)/255
    e=np.clip(np.asarray(m.filter(ImageFilter.MaxFilter(max(3,sz//22|1) if sz<200 else 9)),np.float32)/255-core,0,1);sh=np.asarray(m.filter(ImageFilter.MaxFilter(max(3,sz//9|1) if sz<190 else 21)),np.float32)/255
    gl=np.clip(g(sz/30)*1.2+g(sz/11)*.8,0,1)*.8;c=np.array(col,np.float32)/255
    a=np.clip(np.maximum(core+e+gl,sh*.75),0,1);rgb=core[...,None]*(.25*c+.75)+(e+gl*(1-core))[...,None]*c
    return np.dstack([np.clip(rgb/np.maximum(a[...,None],1e-3),0,1)*255,a*255]).astype(np.uint8)
def put(dst,im,cx,cy,sc=1.,al=1.,rot=0):
    M=cv2.getRotationMatrix2D((im.shape[1]/2,im.shape[0]/2),rot,sc);hw=int(im.shape[1]*sc/2+abs(rot)*20)+2;hh=int(im.shape[0]*sc/2+abs(rot)*20)+2
    M[0,2]+=hw-im.shape[1]/2;M[1,2]+=hh-im.shape[0]/2;p=cv2.warpAffine(im,M,(2*hw,2*hh),flags=cv2.INTER_AREA if sc<.6 else cv2.INTER_LINEAR)
    x,y=int(cx-hw),int(cy-hh);x0,y0,x1,y1=max(0,x),max(0,y),min(W,x+2*hw),min(H,y+2*hh)
    if x1<=x0 or y1<=y0:return
    p=p[y0-y:y1-y,x0-x:x1-x];a=p[...,3:].astype(np.float32)*(al/255);r=dst[y0:y1,x0:x1];r[:]=(r*(1-a)+p[...,:3]*a).astype(np.uint8)
@functools.lru_cache(8)
def raw(clip,n):return cv2.cvtColor(cv2.imread(f'{CAP}{clip}/{n:04d}.jpg'),cv2.COLOR_BGR2RGB)
@functools.lru_cache(None)
def cnt(clip):return len([f for f in os.listdir(CAP+clip) if f.endswith('.jpg')])
def src(clip,f):
    f=min(max(0,f),cnt(clip)-1.001);n=int(f);k=f-n
    return raw(clip,n) if k<.12 else raw(clip,n+1) if k>.88 else cv2.addWeighted(raw(clip,n),1-k,raw(clip,n+1),k,0)
def warp(im,z,cx,cy,rot=0,dx=0,dy=0):
    # keep the view inside the picture while zoom is 1 or more; mirror past the edge otherwise
    if z>=1:m=.5/z;cx=min(max(cx,m),1-m);cy=min(max(cy,m),1-m)
    M=cv2.getRotationMatrix2D((cx*W,cy*H),rot,z);M[0,2]+=W/2-cx*W+dx;M[1,2]+=H/2-cy*H+dy
    return cv2.warpAffine(im,M,(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT_101)
def radial(im,a,rot=0):
    for k in(1,2,4,8):
        M=cv2.getRotationMatrix2D((W/2,H/2),rot*k/15,1+a*k/15);im=cv2.addWeighted(im,.5,cv2.warpAffine(im,M,(W,H),borderMode=cv2.BORDER_REFLECT_101),.5,0)
    return im
def smear(im,dx,dy):
    return cv2.blur(im,(max(1,int(abs(dx))|1),max(1,int(abs(dy))|1)),borderType=cv2.BORDER_REFLECT_101)
def chroma(im,d,vert=0):
    if d<1:return im
    o=im.copy();d=int(d)
    if vert:o[d:,:,0]=im[:-d,:,0];o[:-d,:,2]=im[d:,:,2]
    else:o[:,d:,0]=im[:,:-d,0];o[:,:-d,2]=im[:,d:,2]
    return o
y,x=np.mgrid[0:H//4,0:W//4];_d=np.hypot((x-W/8)/(W/8),(y-H/8)/(H/8));VIG=cv2.resize(np.clip(1-(_d-.7)*.75,.45,1).astype(np.float32),(W,H))[...,None]
VIG8=(VIG*255).astype(np.uint8);VIG8=np.repeat(VIG8,3,2)
WH=dict(whipL=(1,0),whipR=(-1,0),whipU=(0,1),whipD=(0,-1))
def footage(i,si,over=None):
    b0,clip,f0,spd,z0,z1,cx,cy,inn,fx=S[si];a,b=FR[si],FR[si+1];k=i-a;L=b-a;u=k/max(1,L-1)
    bp=(i/FPS)%B;beat=i/FPS/B
    f=f0+k*spd
    if fx=='hit' and spd>=1 and L>14:f=f0+(k*1.5 if k<5 else 7.5+(k-5)*spd*.75)   # hit fast, then hang on the blast
    e=u**3 if fx=='tense' else 1-(1-u)**2.2;z=z0+(z1-z0)*e
    z*=1+.075*math.exp(-bp*11);rot=0;dx=dy=0;rb=0;rr=0;sm=(0,0);ch=9*math.exp(-bp*14);fl=0
    rng=np.random.default_rng(i*7+1)
    if fx=='hit':q=30*math.exp(-k/5);dx+=rng.uniform(-q,q);dy+=rng.uniform(-q,q);rot+=rng.uniform(-1,1)*q/16;ch+=22*math.exp(-k/(2.5 if L>6 else 1));z*=1.04
    if fx=='tense':q=14*u**2;dx+=rng.uniform(-q,q);dy+=rng.uniform(-q,q);ch+=14*u**2;rb+=.12*u**3
    q=2.4 if L<=6 else 5
    if inn=='zin' and k<q:p=(1-k/q)**2;z*=1+1.5*p;rb+=.55*p;ch+=20*p
    if inn=='zout' and k<q:p=(1-k/q)**2;z*=1-.45*p;rb+=.5*p;ch+=20*p
    if inn=='spin' and k<q+1:p=(1-k/(q+1))**2;rot+=38*p;z*=1+.9*p;rb+=.35*p;rr=16*p
    if inn in WH and k<min(q,4):p=(1-k/min(q,4))**2;d=WH[inn];dx+=d[0]*W*.75*p;dy+=d[1]*H*.6*p;sm=(d[0]*300*p,d[1]*420*p)
    if inn=='boom' and k<8:p=(1-k/8)**2*(.35 if si==0 else 1);z*=1+.9*p;rb+=.6*p;ch+=34*p;fl=max(fl,.6*p)
    # the last two frames throw the picture toward the next cut
    r=b-1-i
    if r<2 and L>5 and si+1<len(S):
        p=(2-r)/2;n=S[si+1][8]
        if n in('zin','spin','boom'):z*=1+.5*p*p;rb+=.3*p
        elif n=='zout':z*=1+.25*p;rb+=.3*p
        elif n in WH:d=WH[n];dx-=d[0]*W*.3*p*p;dy-=d[1]*H*.25*p*p;sm=(d[0]*160*p,d[1]*220*p)
    im=warp(src(clip,f),z,cx,cy,rot,dx,dy)
    if rb>.02:im=radial(im,rb,rr)
    if abs(sm[0])+abs(sm[1])>4:im=smear(im,*sm)
    return im,ch,fl
def lines(im,i,amt):   # speed lines from the edges
    rng=np.random.default_rng(i);o=np.zeros((H//2,W//2,3),np.uint8)
    for _ in range(int(26*amt)):
        a=rng.uniform(0,2*math.pi);r0=rng.uniform(.62,.95);r1=r0+rng.uniform(.25,.6);c=COL['CMI'[rng.integers(3)]]
        cv2.line(o,(int(W/4+math.cos(a)*r0*W/3),int(H/4+math.sin(a)*r0*H/3)),(int(W/4+math.cos(a)*r1*W/2.2),int(H/4+math.sin(a)*r1*H/2.2)),c,int(rng.integers(1,4)),cv2.LINE_AA)
    return cv2.add(im,cv2.resize(cv2.GaussianBlur(o,(0,0),1.2),(W,H)))
def caption(im,i):
    beat=(i+.01)/FPS/B
    for b0,b1,t,c,yy in T:
        if not b0<=beat<b1:continue
        k=i-math.ceil(b0*B*FPS-.01);L=int((b1-b0)*B*FPS);p=max(0,1-k/4)**2;bp=(i/FPS)%B;ls=t.split('\n')
        im[:]=cv2.addWeighted(im,.8,im,0,0)
        szs=[]
        for l in ls:
            f=font(200);w=sum(f.getbbox(q)[2]-f.getbbox(q)[0] if q!=' ' else 70 for q in l)+6*(len(l)-1);szs.append(int(min(430 if len(l)<2 else 330,200*930/w)))
        tot=sum(s*1.08 for s in szs);y0=H*yy-tot/2;tl=[(-3,3)[(int(b0*2)+j)%2] for j in range(len(ls))]
        for j,(l,sz) in enumerate(zip(ls,szs)):
            cyy=y0+sz*.54;y0+=sz*1.08;al=1;sc=(1+2.2*p)*(1+.05*math.exp(-bp*11));n=neon(l,sz,COL[c])
            if p>.05:put(im,n,W/2,cyy,sc*1.35,.35,tl[j]);
            put(im,n,W/2,cyy,sc,al*(1-.4*p),tl[j]*.8)
    return im
def endcard(i):
    k=i-FR[-1];t=k/FPS;bp=(i/FPS)%B;b=raw('city' ,0)
    z=1.15+t*.09;im=warp(src('city',k*.35),z*(1+.02*math.exp(-bp*9)),.5,.62);q=cv2.GaussianBlur(cv2.resize(im,(W//4,H//4)),(0,0),2.2);im=cv2.resize(q,(W,H));im=cv2.addWeighted(im,.42,im,0,0)
    kk=1+.035*math.exp(-bp*9);p=max(0,1-k/6)**2
    lw=int(W*.94);lg=np.asarray(LOGO.resize((lw,int(LOGO.height*lw/LOGO.width)),Image.LANCZOS))
    if p>.03:put(im,lg,W/2,H*.33,(1+1.6*p)*1.3,.3)
    put(im,lg,W/2,H*.33,(1+1.6*p)*kk,1)
    def pop(b0,n,y,s=1):
        kk2=i-round((END+b0)*B*FPS)
        if kk2>=0:p2=max(0,1-kk2/5)**2;put(im,n,W/2,H*y,(1+1.2*p2)*s,1-.5*p2)
    pop(1,neon('PLAY NOW',150,COL['M']),.505,kk)
    pop(2,neon('kestrelstrike.',88,COL['C'],700),.605);pop(2.5,neon('30products30days.com',66,COL['C'],700),.652)
    pop(4,neon('In your browser. Phone or desktop.',38,COL['I'],700,.02),.72)
    ch=26*math.exp(-k/3)+4*math.exp(-bp*14);im=chroma(im,ch);
    if k<8:im=radial(im,.3*(1-k/8)**2)
    return cv2.multiply(im,VIG8,scale=1/255),.75*max(0,1-k/7)**2
def frame(i):
    if i>=FR[-1]:im,fl=endcard(i)
    else:
        si=max(j for j in range(len(S)) if FR[j]<=i);im,ch,fl=footage(i,si);fx=S[si][9];k=i-FR[si]
        beat=(i+.01)/FPS/B
        if 13.5<=beat<14 or 45.5<=beat<46:im=cv2.addWeighted(im,.12,im,0,0);ch=0
        im=cv2.multiply(im,VIG8,scale=1/255)
        if fx=='tense':im=lines(im,i,k/(FR[si+1]-FR[si]))
        elif k<5 or fx=='hit' and k<10:im=lines(im,i,1.1-k/10)
        im=caption(im,i);im=chroma(im,ch,S[si][8] in('whipU','whipD'))
        if fx=='hit' and k<2 and S[si][8]!='boom':   # sliced glitch, no full white flash
            r=np.random.default_rng(i);
            for _ in range(7):y0=int(r.integers(0,H-160));h=int(r.integers(20,150));im[y0:y0+h]=np.roll(im[y0:y0+h],int(r.integers(-130,130)),1)
    # bloom lift
    q=cv2.GaussianBlur(cv2.resize(im,(W//4,H//4),interpolation=cv2.INTER_AREA),(0,0),7);im=cv2.addWeighted(im,1.04,cv2.resize(q,(W,H)),.22 if fl<.02 else .1,-4)
    if fl>.02:im=cv2.addWeighted(im,1-fl,np.full_like(im,(255,246,235)),fl,0)
    if i>N-10:im=cv2.addWeighted(im,(N-1-i)/9,im,0,0)
    return im
if __name__=='__main__':
    if sys.argv[1]=='still':
        os.makedirs(sys.argv[2],exist_ok=True)
        for f in sys.argv[3:]:cv2.imwrite(f'{sys.argv[2]}/{int(f):04d}.jpg',cv2.cvtColor(frame(int(f)),cv2.COLOR_RGB2BGR),[1,85])
    else:
        k,n,out=int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
        # each worker writes its slice to one lossless-ish file; join then encodes once
        p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','30','-i','-','-c:v','libx264','-preset','ultrafast','-qp','6','-pix_fmt','yuv444p',out],stdin=subprocess.PIPE)
        for i in range(N*k//n,N*(k+1)//n):p.stdin.write(frame(i).tobytes())
        p.stdin.close();sys.exit(p.wait())
