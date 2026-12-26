#!/usr/bin/env python3
"""Promo version 3 and later; WIDE=1 makes the 16:9 cut from its own clips. edit3.py still <dir> <frame>... | edit3.py part <k> <n> <out>"""
import sys,os,json,math,functools,subprocess
import numpy as np,cv2
from PIL import Image
import edit as E
from edit import neon,put,warp,radial,chroma,VIG8,LOGO,COL,W,H,B,FPS
from shots3 import S,END,NB,CH
if E.WIDE:S=[(b,c,f,z0,z1,.5,.5,*r) if c!='jugX' else (b,c,f,1.0,1.05,.5,.5,*r) for b,c,f,z0,z1,_,_,*r in S]   # the wide clips are already framed
WIDE=E.WIDE;E.CAP='/home/user/rec/'+('capw/' if WIDE else 'cap3/');N=round(NB*B*FPS);fr=lambda b:round(b*B*FPS)
FR=[fr(s[0]) for s in S]+[fr(END)]
ICON=functools.lru_cache(None)(lambda n:np.asarray(Image.open(f'/home/user/rec/icons/{n}.png').convert('RGBA').resize((230,230),Image.LANCZOS)))
@functools.lru_cache(None)
def pos(c):
    p=E.CAP+c+'/pos.json';return json.load(open(p)) if os.path.exists(p) else {}
def fit(t,w,mx):
    f=E.font(200);x=sum(f.getbbox(c)[2]-f.getbbox(c)[0] if c!=' ' else 70 for c in t)+6*(len(t)-1);return int(min(mx,200*w/x))
def ease(k,n):return 1-max(0,1-k/n)**3
def bracket(im,x,y,r,c,a):
    o=im.copy();L=int(r*.45);col=COL[c]
    for sx in(-1,1):
        for sy in(-1,1):
            p=(int(x+sx*r),int(y+sy*r));cv2.line(o,p,(p[0]-sx*L,p[1]),col,5,cv2.LINE_AA);cv2.line(o,p,(p[0],p[1]-sy*L),col,5,cv2.LINE_AA)
    return cv2.addWeighted(o,a,im,1-a,0)
def scrim():
    y=np.linspace(0,1,H);a=np.clip(1-y/.24,0,1)**1.2*.72+np.clip((y-.70)/.12,0,1)*np.clip((1-y)/.10,0,1)**.5*.45
    return (np.repeat(np.repeat((1-a)[:,None,None],W,1),3,2)*255).astype(np.uint8)
SC=scrim()
def frame(i):
    if i>=FR[-1]:return end(i)
    j=max(q for q in range(len(S)) if FR[q]<=i);b0,clip,f0,z0,z1,cx,cy,lab,col,ic,calls,zin=S[j];k=i-FR[j];L=FR[j+1]-FR[j];u=k/(L-1)
    f=f0+k;n=E.cnt(clip)
    assert f<n,(clip,f,n)
    z=z0+(z1-z0)*u;rb=ch=0;dx=dy=0
    if zin and k<5 and i>0:p=(1-k/5)**2;z*=1+.55*p;rb=.22*p;ch=8*p       # the only fast zoom: once at the start of a chapter
    if clip in('nuke','jugX'):
        hit=35 if clip=='nuke' else 0;q=k-hit
        if 0<=q<14:r=np.random.default_rng(i);a=14*math.exp(-q/5);dx,dy=r.uniform(-a,a,2);z*=1.02
    im=warp(E.src(clip,f),z,cx,cy,0,dx,dy)
    if rb>.02:im=radial(im,rb)
    im=chroma(im,ch);im=cv2.multiply(im,VIG8,scale=1/255)
    q=cv2.GaussianBlur(cv2.resize(im,(W//4,H//4),interpolation=cv2.INTER_AREA),(0,0),7);im=cv2.addWeighted(im,1.03,cv2.resize(q,(W,H)),.35 if clip=='hero' else .08,-2)
    im=cv2.multiply(im,SC,scale=1/255)
    m=.5/z;X=min(max(cx,m),1-m);Y=min(max(cy,m),1-m)
    for kind,t0,t1,txt in calls:
        t=k/FPS
        if t0<=t<=t1:
            P=pos(clip);pt=P.get(str(f));pt=pt and pt['j' if kind=='j' else 'b']
            if pt:
                x,y=(pt[0]-X)*W*z+W/2,(pt[1]-Y)*H*z+H/2;a=min(1,(t-t0)/.12,(t1-t)/.12+.01);r=95+60*(1-min(1,(t-t0)/.2));im=bracket(im,x,y,r,'S',a);put(im,neon(txt,60,COL['S']),x,y-r-52,1,a)
    beat=(i+.01)/FPS/B
    for c0,c1,t,c in CH:
        if c0<=beat<c1:
            kk=i-fr(c0);e=ease(kk,6) if c0 else 1;big=150 if WIDE else fit(t,940,230);n_=neon(t,big,COL[c]);d=fr(c0+3)-fr(c0)
            s=1-(.55 if WIDE else .5)*ease(max(0,kk-d),8);a=1 if i>0 or kk else 1       # large on the chapter's first bar, then small and still
            put(im,n_,W/2,H*(.15-.09*(1-s) if WIDE else .155-.02*(1-s)*2),s*(1.25-.25*e),max(.3,e))
    e=ease(max(0,k-3),6) if j else 1
    if e>0 and lab:
        sz=96 if WIDE else fit(lab,900,130);yy=.865 if WIDE else .79
        if ic:
            for q,nm in enumerate(ic):put(im,ICON(nm),W/2+(q-(len(ic)-1)/2)*(170 if WIDE else 250),H*(.735 if WIDE else .705),(.6+.4*e)*(.62 if WIDE else 1),e)
        put(im,neon(lab,sz,COL[col]),W/2-(1-e)*160,H*yy,1,e)
    if i<4:im=cv2.addWeighted(im,1,im,0,0)
    return im
def end(i):
    k=i-FR[-1];t=k/FPS;im=warp(E.src('cityrun',4+k*.4),1.12+t*.02,.5,.6);q=cv2.GaussianBlur(cv2.resize(im,(W//4,H//4)),(0,0),2);im=cv2.addWeighted(cv2.resize(q,(W,H)),.42,im,0,0)
    lw=int(W*(.5 if WIDE else .94));lg=np.asarray(LOGO.resize((lw,int(LOGO.height*lw/LOGO.width)),Image.LANCZOS));p=max(0,1-k/7)**3
    put(im,lg,W/2,H*(.27 if WIDE else .33),1+.5*p,1-.6*p)
    def pop(b,n,y):
        q=i-fr(END+b)
        if q>=0:e=ease(q,6);put(im,n,W/2,H*y,1.2-.2*e,e)
    pop(2,neon('PLAY NOW',150,COL['M']),.54 if WIDE else .505)
    if WIDE:pop(3,neon('kestrelstrike.30products30days.com',66,COL['C'],700),.70)
    else:pop(3,neon('kestrelstrike.',88,COL['C'],700),.605);pop(3,neon('30products30days.com',66,COL['C'],700),.652)
    pop(4,neon('In your browser. Phone or desktop.',38,COL['I'],700,.02),.80 if WIDE else .72)
    im=cv2.multiply(im,VIG8,scale=1/255)
    if i>N-12:im=cv2.addWeighted(im,(N-1-i)/11,im,0,0)
    return im
if __name__=='__main__':
    if sys.argv[1]=='still':
        os.makedirs(sys.argv[2],exist_ok=True)
        for f in sys.argv[3:]:cv2.imwrite(f'{sys.argv[2]}/{int(f):04d}.jpg',cv2.cvtColor(frame(int(f)),cv2.COLOR_RGB2BGR),[1,85])
    else:
        k,n,out=int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
        p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','30','-i','-','-c:v','libx264','-preset','ultrafast','-qp','6','-pix_fmt','yuv444p',out],stdin=subprocess.PIPE)
        for i in range(N*k//n,N*(k+1)//n):p.stdin.write(frame(i).tobytes())
        p.stdin.close();sys.exit(p.wait())
