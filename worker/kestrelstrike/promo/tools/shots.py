import sys
ORI=sys.argv[1]
CYAN=(0,229,255);MAG=(255,43,214);AMB=(255,176,32);INK=(230,252,255)
R={'track':False,'z':(1.55,1.4)}; RP={'track':False,'z':(2.3,2.1)}
# (beats, clip, frame_w, frame_p, opts_w, opts_p)
L=[
 (2,'s5run',20,40,{},{}),
 (2,'s1run',230,230,{},{}),
 (2,'s5run',110,135,{},{}),
 (2,'s2sea',50,30,{},{}),
 (2,'s5run',275,230,{},{}),
 (2,'s2sea',100,225,{},{}),
 (2,'s1boss',470,480,R,RP),
 (2,'s5run',290,365,{},{}),          # DROP
 (2,'s5boss',0,0,{},{}),
 (1,'s2boss',0,0,{},{}),
 (1,'s1boss',0,0,{},{}),
 (2,'s5boss',318,314,{},{}),
 (2,'s5run',190,195,{},{}),
 (1,'s2sea',125,300,{},{}),
 (1,'s5run',370,385,{},{}),
 (1,'s1combat',150,90,{},{}),
 (1,'s2sea',258,100,{},{}),
 (2,'s2boss',370,330,{},{}),
 (2,'s1boss',390,380,{},{}),
 (2,'s1boss',500,500,R,RP),
 (2,'s1boss' if ORI=='w' else 's2boss',560,410,R,RP),
 (2,'s1boss',615,615,{},{}),
 (2,'s1land',20,20,{},{}),
 (2,'s1land',120,120,{},{}),
 (2,'shop',40,40,{'track':False,'c':(.5,.56),'z':(1.55,1.4)},{'track':False,'c':(.5,.36),'z':(1.6,1.45)}),
 (2,'s1land',370,370,{},{}),
 (2,'pu',16,16,{'z':(2.2,1.8)},{'z':(1.9,1.6)}),
 (2,'pu',164,164,{'z':(2.2,1.8)},{'z':(1.9,1.6)}),
 (2,'s5boss',480,470,{},{}),
 (1,'s1combat',85,70,{},{}),
 (1,'s5run',330,280,{},{}),
 (1,'s2sea',260,240,{},{}),
 (1,'s5run',395,300,{},{}),
 (2,'s2boss',420,395,{},RP),
 (2,'s5run',140,100,{},{}),
 (2,'s5run',60,160,{},{}),
]
SHOTS=[];b=0
for n,c,fw,fp,ow,op in L:
  SHOTS.append(dict(b0=b,b1=b+n,clip=c,f=fw if ORI=='w' else fp,**(ow if ORI=='w' else op)));b+=n
SHOTS.append(dict(b0=b,b1=999,end=True))
TEXTS=[
 dict(b0=0,b1=2,t='FLY LOW'),
 dict(b0=4,b1=6,t='FLY FAST',col=MAG),
 dict(b0=8,b1=10,t='HIT HARD',col=AMB),
 dict(b0=12,b1=14,logo=True),
 dict(b0=14,b1=16,t='BOMBS AWAY',col=AMB),
 dict(b0=16,b1=18,t='6 BOSSES',col=MAG),
 dict(b0=28,b1=30,t='SEA STRIKES'),
 dict(b0=36,b1=38,t='BOSS DOWN',col=AMB),
 (dict(b0=42,b1=44,t='UPGRADE YOUR JET',col=CYAN,y=.1,sz=100) if ORI=='w' else dict(b0=42,b1=44,t='UPGRADE\nYOUR JET',col=CYAN,col2=CYAN,y=.76)),
 dict(b0=44,b1=46,t='GO AGAIN',col=MAG),
 dict(b0=46,b1=48,t='WINGMEN',col=CYAN,y=.25),
 dict(b0=48,b1=50,t='SHIELDS',col=(0,255,163),y=.25),
 dict(b0=58,b1=62,t='READY,\nPILOT?',col=CYAN,col2=CYAN),
]
print('beats',b)
