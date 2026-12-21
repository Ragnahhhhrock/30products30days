#!/usr/bin/env python3
"""Beat-synced Kestrel Strike promo. usage: edit.py w|p out.mp4 [stillsdir frames...]"""
import sys, json, math, os, subprocess, functools
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops

ORI = sys.argv[1]
OUT = sys.argv[2]
STILLS = sys.argv[3:]  # optional: dir then frame numbers to dump instead of encoding
WIDE = ORI == 'w'
OW, OH = (1920, 1080) if WIDE else (1080, 1920)
FPS = 30
CAP = '/home/user/promo/cap/' + ORI
FNT = '/home/user/promo/fnt/'
LOGO = Image.open('/home/user/promo/site/brand/logo.png').convert('RGBA')

BPM = 174.02; B = 60 / BPM
A0 = 140.144 + 27 * B          # audio time of video t=0 (start of the build)
NB = 72                         # length in beats
DUR = NB * B
CYAN = (0, 229, 255); MAG = (255, 43, 214); AMB = (255, 176, 32); INK = (230, 252, 255); SUN = (255, 210, 63)
URL = 'kestrelstrike.30products30days.com'

from shots import SHOTS, TEXTS

# ---------- neon text ----------
@functools.lru_cache(None)
def font(sz, w=900):
    return ImageFont.truetype(f'{FNT}orb{w}.ttf', sz)

@functools.lru_cache(None)
def neon(text, sz, col, w=900, track=0.06):
    """RGBA image of glowing text: white-hot core, coloured stroke, wide coloured glow."""
    f = font(sz, w)
    sp = int(sz * track)
    widths = [f.getbbox(c)[2] - f.getbbox(c)[0] if c != ' ' else sz * .35 for c in text]
    tw = int(sum(widths) + sp * (len(text) - 1)); th = int(sz * 1.25)
    pad = int(sz * .7)
    W, H = tw + 2 * pad, th + 2 * pad
    m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m)
    x = pad
    for c, cw in zip(text, widths):
        if c != ' ':
            bb = f.getbbox(c); d.text((x - bb[0], pad), c, font=f, fill=255)
        x += cw + sp
    core = np.asarray(m, np.float32) / 255
    sm = m.resize((W // 4, H // 4), Image.BILINEAR)
    g1 = np.asarray(sm.filter(ImageFilter.GaussianBlur(sz / 22)).resize((W, H), Image.BILINEAR), np.float32) / 255
    g2 = np.asarray(sm.filter(ImageFilter.GaussianBlur(sz / 9)).resize((W, H), Image.BILINEAR), np.float32) / 255
    edge = np.clip(np.asarray(m.filter(ImageFilter.MaxFilter(5)), np.float32) / 255 - core, 0, 1)
    c = np.array(col, np.float32) / 255
    rgb = (core[..., None] * (0.55 * c + 0.45)) + edge[..., None] * c
    glow = np.clip(g1 * 1.3 + g2 * 0.9, 0, 1)
    a = np.clip(core + edge + glow * .85, 0, 1)
    rgb = rgb + glow[..., None] * c * (1 - core[..., None])
    rgb = np.clip(rgb / np.maximum(a[..., None], 1e-3), 0, 1)
    arr = np.dstack([rgb * 255, a * 255]).astype(np.uint8)
    return Image.fromarray(arr, 'RGBA')

def paste_c(dst, im, cx, cy, scale=1.0, alpha=1.0):
    if scale != 1:
        im = im.resize((max(1, int(im.width * scale)), max(1, int(im.height * scale))), Image.BILINEAR)
    if alpha < 1:
        a = im.getchannel('A').point(lambda v: int(v * alpha)); im = im.copy(); im.putalpha(a)
    dst.alpha_composite(im, (int(cx - im.width / 2), int(cy - im.height / 2)))

# ---------- footage ----------
POS = {}
def pos(clip, fr):
    if clip not in POS:
        p = f'{CAP}/{clip}/pos.json'
        POS[clip] = json.load(open(p)) if os.path.exists(p) else {}
    v = POS[clip].get(str(fr))
    return (v[0], v[1]) if v else None

def nframes(clip):
    return len([f for f in os.listdir(f'{CAP}/{clip}') if f.endswith('.jpg')])

def src_frame(shot, t_in_shot, beat_phase):
    clip, f0 = shot['clip'], shot['f']
    spd = shot.get('spd', 1.0)
    fr = min(nframes(clip) - 1, int(f0 + t_in_shot * FPS * spd))
    im = Image.open(f'{CAP}/{clip}/{fr:05d}.jpg')
    SW, SH = im.size
    # zoom: shot push + beat kick
    z0, z1 = shot.get('z', (1.25, 1.12))
    u = min(1, t_in_shot / max(1e-3, shot['len_s']))
    e = 1 - (1 - u) ** 2
    z = z0 + (z1 - z0) * e
    z *= 1 + 0.045 * math.exp(-beat_phase * 9)
    # crop window (aspect of output) centred on jet if known
    cw = SW / z; ch = cw * OH / OW
    if ch > SH / z: ch = SH / z; cw = ch * OW / OH
    fx, fy = shot.get('c', (None, None))
    p = pos(clip, fr) if shot.get('track', True) else None
    if fx is None:
        if p and abs(p[0]) < 1.2:
            fx = (p[0] + 1) / 2 * SW; fy = (1 - p[1]) / 2 * SH
            fx = SW / 2 + (fx - SW / 2) * .7; fy = SH / 2 + (fy - SH / 2) * .7   # soften
        else:
            fx, fy = SW / 2, SH / 2
    else:
        fx, fy = fx * SW, fy * SH
    x0 = min(max(0, fx - cw / 2), SW - cw); y0 = min(max(0, fy - ch / 2), SH - ch)
    return im.resize((OW, OH), Image.BICUBIC, box=(x0, y0, x0 + cw, y0 + ch))

# ---------- frame composer ----------
def shot_at(t):
    for s in SHOTS:
        if s['b0'] * B <= t < s['b1'] * B: return s
    return SHOTS[-1]

URL_IM = None
def url_im():
    global URL_IM
    if URL_IM is None:
        URL_IM = neon(URL, 40 if WIDE else 38, CYAN, 600, track=0.04)
    return URL_IM

def end_card(t, base):
    """t = seconds since end card started"""
    im = Image.new('RGBA', (OW, OH), (5, 3, 15, 255))
    # dim footage behind
    bg = base.convert('RGBA'); bg = Image.blend(bg, im, .78); im = bg
    s = min(1, t / .25); sc = 1.25 - .25 * (1 - (1 - s) ** 3)
    lw = int(OW * (.78 if WIDE else .92)); lg = LOGO.resize((lw, int(LOGO.height * lw / LOGO.width)), Image.LANCZOS)
    kick = 1 + .03 * math.exp(-((t + A0 + NB * 0) % B) * 9)
    paste_c(im, lg, OW / 2, OH * (.36 if WIDE else .33), sc * kick, min(1, t / .12))
    if t > .35:
        a = min(1, (t - .35) / .15)
        paste_c(im, neon('PLAY NOW', 78 if WIDE else 110, MAG), OW / 2, OH * (.63 if WIDE else .49), 1, a)
    if t > .7:
        a = min(1, (t - .7) / .15)
        if WIDE: paste_c(im, neon(URL, 52, CYAN, 600, .04), OW / 2, OH * .78, 1, a)
        else:
            paste_c(im, neon('kestrelstrike.', 84, CYAN, 600, .04), OW / 2, OH * .60, 1, a)
            paste_c(im, neon('30products30days.com', 64, CYAN, 600, .04), OW / 2, OH * .65, 1, a)
    if t > 1.05:
        a = min(1, (t - 1.05) / .2)
        paste_c(im, neon('In your browser. Phone or desktop.', 30 if WIDE else 38, INK, 600, .02), OW / 2, OH * (.87 if WIDE else .74), 1, a * .9)
    return im

def compose(i):
    t = i / FPS
    bph = (t % B)                    # seconds since last beat
    beat = t / B
    s = shot_at(t)
    if s.get('end'):
        base = src_frame(SHOTS[-2] | {'len_s': 4}, t - SHOTS[-2]['b0'] * B, bph) if False else None
        prev = [x for x in SHOTS if not x.get('end')][-1]
        base = src_frame(prev | {'len_s': 3}, (t - prev['b0'] * B) * .25, bph)
        im = end_card(t - s['b0'] * B, base)
    else:
        s = dict(s); s['len_s'] = (s['b1'] - s['b0']) * B
        tin = t - s['b0'] * B
        im = src_frame(s, tin, bph).convert('RGBA')
        # cut flash + chroma split on the first frames of a shot
        fi = int(round(tin * FPS))
        if fi < 3 and s['b0'] > 0:
            k = [.55, .28, .1][fi]
            arr = np.asarray(im).copy()
            sh = [14, 8, 3][fi] * (OW // 1080)
            arr[..., 0] = np.roll(arr[..., 0], sh, 1); arr[..., 2] = np.roll(arr[..., 2], -sh, 1)
            arr[..., :3] = np.clip(arr[..., :3].astype(np.int16) + int(255 * k * .6), 0, 255)
            im = Image.fromarray(arr, 'RGBA')
        # vignette
        im.alpha_composite(VIG)
    # captions
    for tx in TEXTS:
        if tx['b0'] <= beat < tx['b1']:
            tt = t - tx['b0'] * B; dur = (tx['b1'] - tx['b0']) * B
            if tx.get('logo'):
                im.alpha_composite(Image.new('RGBA', (OW, OH), (5, 3, 15, 130)))
                lw = int(OW * (.7 if WIDE else .9)); lg = LOGO.resize((lw, int(LOGO.height * lw / LOGO.width)), Image.LANCZOS)
                sc = 1.6 - .6 * min(1, tt / .12) ** .5
                paste_c(im, lg, OW / 2, OH / 2, sc * (1 + .04 * math.exp(-bph * 9)), 1 if (tt > .06 or int(tt * 60) % 2 == 0) else .4)
                continue
            sz = tx.get('sz', 150 if WIDE else 120)
            lines = tx['t'].split('\n')
            sc = 1.45 - .45 * min(1, tt / .1) ** .6          # slam in
            sc *= 1 + .035 * math.exp(-bph * 9)              # beat pulse
            flick = 1 if tt > .1 else (1 if int(tt * 90) % 2 == 0 else .35)
            out_a = 1 if tt < dur - .07 else max(0, (dur - tt) / .07)
            cy0 = OH * tx.get('y', .5)
            for li, line in enumerate(lines):
                ln = neon(line, sz if li == 0 else int(sz * .62), tx.get('col', CYAN) if li == 0 else tx.get('col2', MAG))
                cy = cy0 + (li - (len(lines) - 1) / 2) * sz * 1.05
                paste_c(im, ln, OW / 2, cy, sc, flick * out_a)
    # persistent URL
    if not s.get('end'):
        u = url_im(); cy = OH - (62 if WIDE else 230)
        pw, ph = int(u.width * .86), int(u.height * .52)
        pill = Image.new('RGBA', (OW, OH), (0, 0, 0, 0)); ImageDraw.Draw(pill).rounded_rectangle([OW / 2 - pw / 2, cy - ph / 2, OW / 2 + pw / 2, cy + ph / 2], ph // 2, fill=(5, 3, 15, 170), outline=(0, 229, 255, 150), width=2)
        im.alpha_composite(pill)
        paste_c(im, u, OW / 2, cy, 1 + .03 * math.exp(-bph * 9))
    return im.convert('RGB')

def vignette():
    y, x = np.mgrid[0:OH // 4, 0:OW // 4]
    d = np.sqrt(((x - OW / 8) / (OW / 8)) ** 2 + ((y - OH / 8) / (OH / 8)) ** 2)
    a = np.clip((d - .75) * .9, 0, .6) * 255
    v = Image.fromarray(np.dstack([np.full_like(a, 5), np.full_like(a, 3), np.full_like(a, 15), a]).astype(np.uint8), 'RGBA')
    return v.resize((OW, OH), Image.BILINEAR)
VIG = vignette()

if STILLS:
    d = STILLS[0]; os.makedirs(d, exist_ok=True)
    for f in STILLS[1:]:
        compose(int(f)).save(f'{d}/{ORI}_{int(f):04d}.jpg', quality=88)
    sys.exit()

N = int(round((DUR) * FPS))
aud = ['-ss', f'{A0:.4f}', '-t', f'{DUR:.4f}', '-i', '/home/user/30products30days/worker/kestrelstrike/public/audio/soundtrack.mp3']
ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{OW}x{OH}', '-r', str(FPS), '-i', '-', *aud,
                       '-filter_complex', f'[1:a]afade=t=in:d=0.05,afade=t=out:st={DUR - 1.2:.3f}:d=1.2,loudnorm=I=-14:TP=-1[a]', '-map', '0:v', '-map', '[a]',
                       '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '192k', '-shortest', OUT],
                      stdin=subprocess.PIPE)
for i in range(N):
    ff.stdin.write(compose(i).tobytes())
ff.stdin.close(); ff.wait()
print('done', OUT, N, 'frames')
