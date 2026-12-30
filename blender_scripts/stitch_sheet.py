"""stitch_sheet.py — Combines rendered Blender preview PNGs into clean labeled contact sheets."""
import sys
import os
from PIL import Image, ImageDraw

out_path = sys.argv[1]
cols = int(sys.argv[2])
paths = sys.argv[3:]

imgs = []
for p in paths:
    if os.path.exists(p):
        imgs.append((os.path.basename(p).replace(".png", ""), Image.open(p).convert("RGB")))

if not imgs:
    raise SystemExit("No preview images found!")

tw, th = imgs[0][1].size
rows = (len(imgs) + cols - 1) // cols
pad = 12
lbl_h = 26
sheet = Image.new("RGB", (cols * (tw + pad) + pad, rows * (th + lbl_h + pad) + pad), (18, 22, 30))
draw = ImageDraw.Draw(sheet)

for idx, (label, im) in enumerate(imgs):
    r = idx // cols
    c = idx % cols
    x = pad + c * (tw + pad)
    y = pad + r * (th + lbl_h + pad)
    sheet.paste(im, (x, y + lbl_h))
    draw.rectangle([x, y, x + tw, y + lbl_h], fill=(28, 36, 48))
    draw.text((x + 10, y + 7), label, fill=(240, 226, 185))

sheet.save(out_path, quality=90)
print(f"Saved contact sheet: {out_path} ({sheet.size[0]}x{sheet.size[1]})")
