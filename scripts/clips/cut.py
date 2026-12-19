# cut.py DIR START END NAME [crop w:h:x:y]  -> out/NAME.mp4, .webm, .jpg (poster) at 30fps, constant rate
import sys,json,glob,os,subprocess,shutil
d,a,b,name=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]),sys.argv[4]
speed=float(sys.argv[5]) if len(sys.argv)>5 else 1.0
crop=sys.argv[6] if len(sys.argv)>6 else None
t=json.load(open(d+'/times.json'));t0=t[0];files=sorted(glob.glob(d+'/*.jpg'))
tmp='tmp_'+name;shutil.rmtree(tmp,ignore_errors=True);os.makedirs(tmp)
fps=30;n=int((b-a)/speed*fps);j=0
for k in range(n):
    tt=t0+a+k*speed/fps
    while j+1<len(t) and t[j+1]<=tt: j+=1
    os.symlink(os.path.abspath(files[j]),f'{tmp}/{k:05d}.jpg')
OUTD=os.environ.get('CLIP_DEST','out');os.makedirs(OUTD,exist_ok=True)
vf=(f'crop={crop},' if crop else '')+('scale=%s:-2' % os.environ.get('CLIP_W', '640') if os.environ.get('WIDE') else 'scale=360:-2')+':flags=lanczos,format=yuv420p'
inp=['-y','-loglevel','error','-framerate',str(fps),'-i',f'{tmp}/%05d.jpg','-vf',vf,'-an']
subprocess.run(['ffmpeg',*inp,'-c:v','libx264','-preset','veryfast','-crf','30','-movflags','+faststart','-pix_fmt','yuv420p',f'{OUTD}/{name}.mp4'],check=True)
0 and subprocess.run(['ffmpeg',*inp,'-c:v','libvpx-vp9','-b:v','0','-crf','38','-row-mt','1','-deadline','good','-cpu-used','4',f'{OUTD}/{name}.webm'],check=True)
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'{tmp}/{n//2:05d}.jpg','-vf',vf.replace(',format=yuv420p',''),'-q:v','4',f'{OUTD}/{name}.jpg'],check=True)
for e in ('mp4','jpg'): print(name,e,os.path.getsize(f'{OUTD}/{name}.{e}')//1024,'KB')
