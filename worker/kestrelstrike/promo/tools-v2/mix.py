import numpy as np,subprocess,sys
from scipy.signal import butter,sosfilt
from shots import S,T,END,NB
SR=44100;B=60/174.02;D=NB*B;n=int(D*SR);A0=140.144+27*B;rng=np.random.default_rng(3)
m=subprocess.run(['ffmpeg','-v','error','-ss',f'{A0:.4f}','-t',f'{D:.4f}','-i','/home/user/ragnahhhhrock/30products30days/worker/kestrelstrike/public/audio/soundtrack.mp3','-ac','2','-ar','44100','-f','f32le','-'],capture_output=True).stdout
mu=np.frombuffer(m,np.float32).reshape(-1,2)[:n].copy();mu=np.pad(mu,((0,n-len(mu)),(0,0)));fx=np.zeros((n+SR*4,2),np.float32);duck=np.ones(n)
def bp(x,lo,hi):return sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),x)
def add(x,t,g=1,pan=0):
    i=int(t*SR);j=max(0,-i);i=max(0,i);x=x[j:]
    if x.ndim==1:x=np.stack([x*(1-max(0,pan)),x*(1+min(0,pan))],1)
    fx[i:i+len(x)]+=(x*g)[:len(fx)-i]
def whoosh(d,lo,hi):
    k=int(d*SR);z=rng.standard_normal(k);u=np.linspace(0,1,k);return (bp(z,lo,hi)*u**2+bp(z,hi,min(hi*3,15000))*u**4)*np.minimum(1,(1-u)*18)*1.2
def boom(d,f0=95,f1=32,noise=.5):
    k=int(d*SR);t=np.arange(k)/SR;f=f1+(f0-f1)*np.exp(-t*14);x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*4/d);z=bp(rng.standard_normal(k),40,900)*np.exp(-t*7/d)*noise+bp(rng.standard_normal(k),1500,9000)*np.exp(-t*30)*noise
    return np.tanh((x+z)*1.6)*np.minimum(1,(k-np.arange(k))/800)
PAN=dict(whipL=-.5,whipR=.5)
for i,s in enumerate(S):
    b0,clip,f0,spd,*_,inn,h=s;b1=S[i+1][0] if i+1<len(S) else END;t0,L=b0*B,(b1-b0)*B
    # the game's own sounds for this clip, played at the speed of the picture
    x=np.fromfile(f'../sfx/{clip}.f32',np.float32).reshape(-1,2);sp=max(.5,spd);k=int((L+.12)*SR);p=f0/30*SR+np.arange(k)*sp;q=np.minimum(p,len(x)-2)
    y=np.stack([np.interp(q,np.arange(len(x)),x[:,c]) for c in(0,1)],1)*(p<len(x)-2)[:,None];pk=np.abs(y).max()+1e-6;y*=min(5,.6/pk);e=np.ones(k);e[:200]=np.linspace(0,1,200);w=int(.12*SR);e[-w:]=np.linspace(1,0,w);add(y*e[:,None],t0,.8)
    if inn!='boom':d=.2 if L<.25 else .3;add(whoosh(d,500,2600) if inn!='zout' else whoosh(d,250,1500),t0-d+.03,.3 if L<.25 else .42,PAN.get(inn,0))
    if inn=='boom':add(boom(1.9,120,28,.9),t0,1.0)
    elif h=='hit':add(boom(.3 if L<.25 else .55,110,42,.35),t0,.35 if L<.25 else .55)
for b in(12,42):   # risers into the drop and the nuke, then a gap
    b2=dict([(12,13.5),(42,45.5)])[b];k=int((b2-b)*B*SR);u=np.linspace(0,1,k);f=180*2**(u*3);add((np.sin(2*np.pi*np.cumsum(f)/SR)*.25+bp(rng.standard_normal(k),900,7000)*.5)*u**1.6,b*B,.8)
    a,c=int(b2*B*SR),int((b2+.5)*B*SR);duck[a:c]=.08
for t in T:add(boom(.18,220,90,.5),t[0]*B,.3)
add(boom(1.8,110,30,.7),END*B,.9)
for b in(1,2,2.5,4):add(boom(.16,240,110,.4),(END+b)*B,.3)
for b in(0,14,46,58,END):i=int(b*B*SR);k=int(.5*SR);duck[i:i+k]=np.minimum(duck[i:i+k],np.linspace(.45,1,len(duck[i:i+k])))
print('music rms',np.sqrt((mu**2).mean()),'fx rms',np.sqrt((fx**2).mean()),'fx peak',abs(fx).max())
o=mu*duck[:,None]*2.4+fx[:n]*.7;o=np.tanh(o*.9);k=int(1.0*SR);o[-k:]*=np.linspace(1,0,k)[:,None]**1.5
o.astype(np.float32).tofile('mix.f32')
