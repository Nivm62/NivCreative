#!/usr/bin/env python3
"""Cut the hero artwork out of bracha-n-hero4.webp (the portrait of Bracha on a skyline, with books + a heart on a pastel wave) so the home page can lay it out
differently from the original (portrait on one side, text on the other, own wave). Needs numpy + opencv-python-headless + Pillow. Run once; outputs go to ./assets/
and are uploaded by `build_home.py --upload-assets`.

  bracha-home-woman-v2.webp   RGBA, head and shoulders (the torso is extended 150px with plain jacket; the page fades the bottom out under its wave)
  bracha-home-books.webp   RGBA, the stack of books (heart and rays are redrawn in SVG on the page)

Source: ../migrate-unitor/data (media library copies; download from the site if missing): python3 make_assets.py [path-to-hero4.webp]"""
import os, sys, urllib.request
import cv2, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'assets'); os.makedirs(OUT, exist_ok=True)
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(OUT, 'src-bracha-n-hero4.webp')
if not os.path.exists(SRC):
    urllib.request.urlretrieve('https://bracha.unitor.co.il/wp-content/uploads/2026/12/bracha-n-hero4.webp', SRC)
rgb = np.array(Image.open(SRC).convert('RGB')); H, W = rgb.shape[:2]; bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)

def grabcut(init, iters=8):
    bgd = np.zeros((1, 65)); fgd = np.zeros((1, 65)); m = init.copy()
    cv2.grabCut(bgr, m, None, bgd, fgd, iters, cv2.GC_INIT_WITH_MASK)
    return np.where((m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)

def largest(fg):
    n, lab, stats, _ = cv2.connectedComponentsWithStats((fg > 0).astype(np.uint8), connectivity=8)
    if n < 2: return fg
    k = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA])); return np.where(lab == k, 255, 0).astype(np.uint8)

def soft_alpha(fg, blur=1.1, erode=1):
    f = cv2.erode(fg, np.ones((3, 3), np.uint8), iterations=erode) if erode else fg
    return np.clip(cv2.GaussianBlur(f.astype(np.float32) / 255, (0, 0), blur), 0, 1)

def decontaminate(img, alpha, band=3):
    """edge pixels still carry the old background: repaint the band around the cut from the pixels just inside it"""
    inner = (alpha > 0.98).astype(np.uint8)
    edge = ((alpha > 0.02) & (alpha <= 0.98)).astype(np.uint8)
    edge = cv2.dilate(edge, np.ones((2 * band + 1, 2 * band + 1), np.uint8)) & (cv2.erode(inner, np.ones((3, 3), np.uint8)) == 0).astype(np.uint8)
    return cv2.inpaint(cv2.cvtColor(img, cv2.COLOR_RGB2BGR), (edge * 255).astype(np.uint8), 3, cv2.INPAINT_TELEA)

# ---- the woman ----
CUT_Y = 752   # the heart + open book of the original start at y~765 on the left; the wave hides her lower body in the original
m = np.full((H, W), cv2.GC_BGD, np.uint8)
def poly(pts, val): cv2.fillPoly(m, [np.array(pts, np.int32)], val)
poly([(70,330),(90,120),(200,70),(330,75),(430,170),(430,400),(520,520),(600,600),(645,760),(640,900),(5,900),(0,700),(60,560),(110,440)], cv2.GC_PR_FGD)
big = np.zeros((H, W), np.uint8)
cv2.fillPoly(big, [np.array([(30,330),(50,100),(200,40),(350,45),(470,160),(470,380),(560,500),(640,590),(690,760),(690,940),(0,940),(0,700),(30,560),(80,440)], np.int32)], 255)
m[(big > 0) & (m == cv2.GC_BGD)] = cv2.GC_PR_BGD
poly([(170,300),(180,200),(250,130),(350,150),(390,260),(380,420),(330,520),(250,540),(190,440)], cv2.GC_FGD)
poly([(120,640),(260,560),(420,560),(560,640),(610,780),(560,880),(100,880),(30,800)], cv2.GC_FGD)
m[:, 700:] = cv2.GC_BGD; m[935:, :] = cv2.GC_BGD
fg = largest(grabcut(m)); fg[CUT_Y:, :] = 0
alpha = soft_alpha(fg)
clean = decontaminate(rgb, alpha)
rgba = np.dstack([cv2.cvtColor(clean, cv2.COLOR_BGR2RGB), (alpha * 255).astype(np.uint8)])
ys, xs = np.where(alpha > 0.01); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
body = rgba[y0:y1 - 8, x0:x1]   # the last rows are blurred by the cut line (alpha fades): drop them
# the jacket is plain black below the cut: repeat the last rows downwards so the page can place the wave lower on her chest (the CSS fades the bottom out)
EXT = 150
last = body[-3:-1].mean(axis=0, keepdims=True).astype(np.float32)               # last good row, repeated downwards
jacket = np.median(body[-80:-20, 60:160, :3].reshape(-1, 3), axis=0)            # the jacket's own colour: the open collar (white blouse) closes into it within ~50px
t = np.clip(np.arange(EXT, dtype=np.float32) / 50.0, 0, 1)[:, None, None]
ext = np.repeat(last, EXT, axis=0); ext[..., :3] = ext[..., :3] * (1 - t) + jacket * t
body = np.concatenate([body, ext.astype(np.uint8)], axis=0)
woman = Image.fromarray(body, 'RGBA'); woman.save(os.path.join(OUT, 'bracha-home-woman-v2.webp'), quality=90, alpha_quality=100, method=6)
print('woman', woman.size, 'crop box', (x0, y0, x1, y1), 'extended by', EXT)
