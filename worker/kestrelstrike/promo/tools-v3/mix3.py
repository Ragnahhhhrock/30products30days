import numpy as np,subprocess
from scipy.signal import butter,sosfilt
from shots3 import S,END,NB,CH,M0
SR=44100;B=60/174.02;D=NB*B;n=int(D*SR);A0=140.144+(27+M0)*B;rng=np.random.default_rng(3)
m=subprocess.run(['ffmpeg','-v','error','-ss',f'{A0:.4f}','-t',f'{D:.4f}','-i','/home/user/ragnahhhhrock/30products30days/worker/kestrelstrike/public/audio/soundtrack.mp3','-ac','2','-ar','44100','-f','f32le','-'],capture_output=True).stdout
mu=np.frombuffer(m,np.float32).reshape(-1,2)[:n].copy();mu=np.pad(mu,((0,n-len(mu)),(0,0)));fx=np.zeros((n+SR*4,2),np.float32)
bp=lambda x,lo,hi:sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),x)
def add(x,t,g):
    i=max(0,int(t*SR));x=x if x.ndim==2 else np.stack([x,x],1);fx[i:i+len(x)]+=(x*g)[:len(fx)-i]
def whoosh(d):k=int(d*SR);u=np.linspace(0,1,k);return bp(rng.standard_normal(k),400,2400)*u**2*np.minimum(1,(1-u)*18)
def boom(d):k=int(d*SR);t=np.arange(k)/SR;return np.tanh(1.5*np.sin(2*np.pi*np.cumsum(32+70*np.exp(-t*14))/SR)*np.exp(-t*4/d)+.5*bp(rng.standard_normal(k),40,900)*np.exp(-t*7/d))*np.minimum(1,(k-np.arange(k))/800)
for i,s in enumerate(S):
    b0,clip,f0=s[:3];b1=S[i+1][0] if i+1<len(S) else END;t0,L=b0*B,(b1-b0)*B
    if clip!='hero':
        x=np.fromfile(f'../sfx/{clip}.f32',np.float32).reshape(-1,2);k=int((L+.2)*SR);a=int(f0/30*SR);y=x[a:a+k].copy();k=len(y);pk=abs(y).max()+1e-6;y*=min(5,.75/pk);w=int(.2*SR);y[-w:]*=np.linspace(1,0,w)[:,None];y[:200]*=np.linspace(0,1,200)[:,None];add(y,t0,.9)
    if s[-1]:add(whoosh(.3),t0-.27,.8);add(boom(.8),t0,.7)
add(boom(2.0),(S[-1][0]*B*30+35)/30,1.0);add(boom(1.8),END*B,.9)
r=[float(np.sqrt((mu[int(b*B*SR):int((b+4)*B*SR)]**2).mean())) for b in range(0,NB-3,4)];print('music by bar',[round(v,3) for v in r])
o=np.tanh((mu*2.4+fx[:n]*.7)*.9);k=int(1.3*SR);o[-k:]*=np.linspace(1,0,k)[:,None]**1.5;o.astype(np.float32).tofile('mix3.f32')
