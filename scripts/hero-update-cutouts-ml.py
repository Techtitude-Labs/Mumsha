"""Cuts the 7 jerseys in public/Update-Hero-Images (front left, back right, on a checkerboard) into the
hero cut-outs public/Jersey/cutouts/<id>-hero2-{front,back}.webp, using the rembg isnet model for the matte.
Run from the project root: python scripts/hero-update-cutouts-ml.py   (needs: pip install rembg onnxruntime opencv-python pillow)"""
import numpy as np, cv2
from PIL import Image
from rembg import remove, new_session

CANVAS_W, CANVAS_H, SCALE = 800, 1240, 1.46
FILES = {'argentina':'J-01','colombia':'J-02','croatia':'J-03','japan':'J-04','portugal':'J-05','france':'J-06','spain':'J-07'}
sess = new_session("isnet-general-use")
sess2 = new_session("birefnet-general-lite")   # sees the thin metal hanger hook that isnet misses
import sys
ONLY = sys.argv[1:]

for id, f in FILES.items():
    if ONLY and id not in ONLY: continue
    im = Image.open(f'public/Update-Hero-Images/{f}.jpeg').convert('RGB'); W, H = im.size
    for side, (a, b) in {'front': (0, W//2), 'back': (W//2, W)}.items():
        half = im.crop((a, 0, b, H))
        al = np.array(remove(half, session=sess, post_process_mask=True))[:, :, 3]
        n, lab, st, _ = cv2.connectedComponentsWithStats((al > 127).astype(np.uint8), connectivity=8)
        m = lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])      # only the largest shape is the jersey
        m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 7)))
        m = cv2.erode(m, np.ones((3, 3)), iterations=2)          # lose the grey fringe
        # the eroding above deletes the thin metal hook of the hanger, so put it back: any soft-matte pixels
        # above the jersey that are connected to the jersey (through a small gap) are the hanger
        al2 = np.array(remove(half, session=sess2))[:, :, 3]
        raw = ((al > 60) | (al2 > 40)).astype(np.uint8)
        body_top = np.where(m.any(axis=1))[0].min()
        near = cv2.dilate(m, np.ones((9, 9)), iterations=3)
        nl, lb, _, _ = cv2.connectedComponentsWithStats(np.maximum(raw, near), connectivity=8)
        ids = set(np.unique(lb[m > 0])) - {0}
        linked = np.isin(lb, list(ids)) & (raw > 0)
        linked[body_top + 160:, :] = False                       # only the hanger zone, never the jersey edge
        m = np.maximum(m, linked.astype(np.uint8))
        # keep the model's soft edge inside the cleaned shape, then feather slightly
        soft = np.minimum(np.maximum(al, al2), m * 255).astype(np.uint8)
        soft = cv2.GaussianBlur(soft, (0, 0), 0.8)
        # decontaminate: edge pixels pick up the checkerboard, so repaint the rim from the solid colour just inside it
        core = cv2.erode((soft > 250).astype(np.uint8), np.ones((5, 5)))
        rim = ((soft > 0) & (core == 0)).astype(np.uint8)
        rim = cv2.dilate(rim, np.ones((3, 3)))
        rgb = cv2.inpaint(np.array(half), rim, 3, cv2.INPAINT_TELEA)
        rgba = np.dstack([rgb, soft])
        ys, xs = np.where(soft > 8)
        crop = Image.fromarray(rgba[ys.min():ys.max()+1, xs.min():xs.max()+1], 'RGBA')
        crop = crop.resize((round(crop.width * SCALE), round(crop.height * SCALE)), Image.LANCZOS)
        canvas = Image.new('RGBA', (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
        canvas.paste(crop, ((CANVAS_W - crop.width) // 2, 0), crop)   # hook at the very top, on the rod
        canvas.save(f'public/Jersey/cutouts/{id}-hero2-{side}.webp', quality=92, method=6)
        print(id, side, crop.size)
