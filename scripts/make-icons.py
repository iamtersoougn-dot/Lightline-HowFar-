# Draws the Lightline app icon (pulse line on deep navy) at the sizes the web app needs.
# Run: python3 scripts/make-icons.py
from PIL import Image, ImageDraw

def icon(size, padding_ratio, path):
    img = Image.new('RGB', (size, size), (2, 6, 23))  # slate-950
    d = ImageDraw.Draw(img)
    pad = size * padding_ratio
    w = size - 2 * pad
    # Pulse line: flat, up-spike, down-spike, flat (the "line" in Lightline)
    pts = [(0.00, 0.55), (0.30, 0.55), (0.40, 0.25), (0.55, 0.80), (0.66, 0.45), (0.72, 0.55), (1.00, 0.55)]
    xy = [(pad + x * w, pad + y * w) for x, y in pts]
    d.line(xy, fill=(52, 211, 153), width=max(3, int(size * 0.075)), joint='curve')  # emerald-400
    r = size * 0.045
    x, y = xy[-1]
    d.ellipse([x - r, y - r, x + r, y + r], fill=(52, 211, 153))
    img.save(path)

icon(192, 0.16, 'public/icon-192.png')
icon(512, 0.16, 'public/icon-512.png')
icon(512, 0.26, 'public/icon-maskable-512.png')  # extra margin for round/squircle masks
icon(180, 0.16, 'public/apple-touch-icon.png')
print('icons written')
