# widen.py SRC.mp4 OUT_BASE  -> OUT_BASE.mp4 + OUT_BASE.jpg
# Puts a portrait (9:16) phone clip into the 16:9 home page frame: launch-yellow field,
# the clip as a phone screen in the centre with a 3px ink outline, rounded corners and a hard shadow.
# Output is 640x360, 30fps, H.264, poster from the middle frame.
import sys, os, subprocess, tempfile, cairocffi as cairo

W, H = 640, 360
YELLOW = (1, 0xD2/255, 0x1F/255)
INK = (0x0F/255, 0x1B/255, 0x3D/255)
SH, SW = 312, 176            # screen height and width (9:16 rounded to even)
X, Y = (W - SW) // 2 - 2, (H - SH) // 2 - 2   # nudge up-left so the shadow sits centred
R, BW, SHADOW = 14, 3, 4

def rrect(c, x, y, w, h, r):
    c.new_sub_path()
    c.arc(x + w - r, y + r, r, -1.5708, 0); c.arc(x + w - r, y + h - r, r, 0, 1.5708)
    c.arc(x + r, y + h - r, r, 1.5708, 3.1416); c.arc(x + r, y + r, r, 3.1416, 4.7124)
    c.close_path()

def frames(tmp):
    bg = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); c = cairo.Context(bg)
    c.set_source_rgb(*YELLOW); c.paint()
    c.set_source_rgb(*INK); rrect(c, X + SHADOW - BW, Y + SHADOW - BW, SW + 2*BW, SH + 2*BW, R + BW); c.fill()
    rrect(c, X - BW, Y - BW, SW + 2*BW, SH + 2*BW, R + BW); c.fill()
    bg.write_to_png(f'{tmp}/bg.png')
    m = cairo.ImageSurface(cairo.FORMAT_ARGB32, SW, SH); c = cairo.Context(m)
    c.set_source_rgba(0, 0, 0, 0); c.paint(); c.set_source_rgba(1, 1, 1, 1); rrect(c, 0, 0, SW, SH, R); c.fill()
    m.write_to_png(f'{tmp}/mask.png')

def main(src, out):
    os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
    sd = subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src]).decode().strip()
    with tempfile.TemporaryDirectory() as tmp:
        frames(tmp)
        fc = (f'[0:v]fps=30,scale={SW}:{SH}:force_original_aspect_ratio=increase:flags=lanczos,crop={SW}:{SH},format=rgba[v];'
              f'[2:v]format=gray,scale={SW}:{SH}[m];[v][m]alphamerge[vm];'
              f'[1:v][vm]overlay={X}:{Y}:shortest=1,format=yuv420p[o]')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-loop', '1', '-framerate', '30', '-t', sd, '-i', f'{tmp}/bg.png',
                        '-loop', '1', '-framerate', '30', '-t', sd, '-i', f'{tmp}/mask.png', '-filter_complex', fc, '-map', '[o]', '-an',
                        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-movflags', '+faststart', out + '.mp4'], check=True)
    dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out + '.mp4']))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', str(dur / 2), '-i', out + '.mp4', '-frames:v', '1', '-q:v', '4', out + '.jpg'], check=True)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
