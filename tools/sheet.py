"""Contact sheet of rendered stills with frame labels.
Usage: python -I tools/sheet.py <prefix> <frames comma> <out.jpg> [cols] [scale]
"""
import sys
from PIL import Image, ImageDraw

prefix, frames, out = sys.argv[1], [int(x) for x in sys.argv[2].split(",")], sys.argv[3]
cols = int(sys.argv[4]) if len(sys.argv) > 4 else 4
scale = float(sys.argv[5]) if len(sys.argv) > 5 else 0.45
ims = [Image.open(f"{prefix}{f}.jpg") for f in frames]
w, h = int(ims[0].width * scale), int(ims[0].height * scale)
rows = (len(ims) + cols - 1) // cols
sheet = Image.new("RGB", (w * cols, h * rows), "white")
d = ImageDraw.Draw(sheet)
for i, (f, im) in enumerate(zip(frames, ims)):
    x, y = (i % cols) * w, (i // cols) * h
    sheet.paste(im.resize((w, h)), (x, y))
    d.rectangle([x, y, x + 64, y + 22], fill="black")
    d.text((x + 6, y + 5), f"f{f}", fill="white")
sheet.save(out, quality=85)
print(out, sheet.size)
