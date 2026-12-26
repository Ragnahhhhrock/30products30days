#!/usr/bin/env python3
"""Video thumbnails from a close-up of the Ironclaw fight. WIDE=1 thumb.py out.jpg makes 1920x1080, without WIDE 1080x1920."""
import sys,numpy as np,cv2
from PIL import Image
from edit import neon,put,LOGO,COL,W,H,WIDE
im=cv2.cvtColor(cv2.imread(f"/home/user/rec/{'th2w' if WIDE else 'th2p'}/ironclaw/0000.jpg"),cv2.COLOR_BGR2RGB);h,w=im.shape[:2]
if WIDE:im=im[0:int(h*.87),int(w*.13):]
im=cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA)
im=cv2.addWeighted(im,1.12,im,0,0)
y,x=np.mgrid[0:H,0:W].astype(np.float32);x/=W;y/=H
if WIDE:a=np.clip(1-x/.56,0,1)**.8*.92
else:a=np.clip(np.clip(1-(y-.17)/.13,0,1)*.88+np.clip((y-.66)/.10,0,1)*.8,0,.9)
im=(im*(1-a[...,None])+np.array([5,3,15],np.float32)*a[...,None]).astype(np.uint8)
lw=int(W*(.43 if WIDE else .88));lg=np.asarray(LOGO.resize((lw,int(LOGO.height*lw/LOGO.width)),Image.LANCZOS))
if WIDE:
    put(im,lg,W*.255,H*.2);put(im,neon('8',330,COL['S']),W*.1,H*.515);put(im,neon('BOSSES',128,COL['S']),W*.342,H*.45);put(im,neon('ONE JET',112,COL['C']),W*.33,H*.585)
else:
    put(im,lg,W/2,H*.19);put(im,neon('8 BOSSES',158,COL['S']),W/2,H*.725);put(im,neon('ONE JET',158,COL['C']),W/2,H*.805)
Image.fromarray(im).save(sys.argv[1],quality=92,subsampling=0)
