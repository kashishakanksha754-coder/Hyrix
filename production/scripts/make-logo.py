"""Turn the supplied HYRIX logo (on white) into transparent, dark-background-ready web assets.

    <venv>/bin/python production/scripts/make-logo.py production/brand/logo-original.png site/assets/brand

1. Colour-to-alpha against the measured paper colour, which keeps the soft anti-aliased edges.
2. Splits the emblem (head + H + circuit) from the "HYRIX" wordmark using the empty band between them.
3. Re-tints with a brighter coral -> orchid -> violet gradient (same direction as the original) so it glows on black,
   keeping the original's internal shading (e.g. the twist of the H).
"""
import sys, os
import numpy as np
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)

im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
H, W, _ = im.shape
corners = np.concatenate([im[:20, :20].reshape(-1, 3), im[:20, -20:].reshape(-1, 3), im[-20:, :20].reshape(-1, 3), im[-20:, -20:].reshape(-1, 3)])
paper = np.median(corners, axis=0)                                   # off-white background colour

# colour-to-alpha: how far each pixel is from the paper, per channel, scaled to that channel's headroom
d = np.clip((paper - im) / np.maximum(paper, 1), 0, 1)
a = d.max(axis=2)
a = np.clip((a - 0.06) / 0.94, 0, 1)                                 # drop paper noise / compression speckle
a = a ** 0.9
fg = np.where(a[..., None] > 0, (im - paper * (1 - a[..., None])) / np.maximum(a[..., None], 1e-3), 0)
fg = np.clip(fg, 0, 255)

# split rows: the emblem block, a gap, then the wordmark
rows = (a > 0.25).sum(axis=1)
ink = rows > 2
ys = np.where(ink)[0]
gaps = []
for i in range(1, len(ys)):
    if ys[i] - ys[i - 1] > 25:
        gaps.append((ys[i - 1], ys[i]))
split = max(gaps, key=lambda g: g[1] - g[0]) if gaps else (int(H * 0.72), int(H * 0.72))
blocks = {'mark': (ys[0], split[0]), 'word': (split[1], ys[-1])}

# brighter gradient for dark UI, same left->right direction as the original (coral -> purple)
stops = [(0.0, (255, 128, 112)), (0.5, (236, 120, 236)), (1.0, (168, 140, 255))]
def grad(u):
    u = np.clip(u, 0, 1)
    outc = np.zeros(u.shape + (3,), np.float32)
    for (p0, c0), (p1, c1) in zip(stops[:-1], stops[1:]):
        m = (u >= p0) & (u <= p1)
        k = ((u - p0) / (p1 - p0))[..., None]
        outc = np.where(m[..., None], np.array(c0) * (1 - k) + np.array(c1) * k, outc)
    return outc

def build(name, y0, y1, pad=0.06):
    cols = np.where((a[y0:y1 + 1] > 0.25).sum(axis=0) > 0)[0]
    x0, x1 = cols[0], cols[-1]
    A = a[y0:y1 + 1, x0:x1 + 1]
    F = fg[y0:y1 + 1, x0:x1 + 1]
    h, w = A.shape
    u = np.tile(np.linspace(0, 1, w), (h, 1))
    v = F.max(axis=2)                                   # original brightness -> keep internal shading
    ref = np.percentile(v[A > 0.5], 85) if (A > 0.5).any() else 255
    shade = np.clip(v / max(ref, 1), 0.86, 1.0) * 1.06
    rgb = np.clip(grad(u) * shade[..., None], 0, 255)
    rgba = np.dstack([rgb, A * 255]).astype(np.uint8)
    img = Image.fromarray(rgba)
    p = int(max(h, w) * pad)
    canvas = Image.new('RGBA', (w + 2 * p, h + 2 * p), (0, 0, 0, 0))
    canvas.paste(img, (p, p))
    return canvas

mark = build('mark', *blocks['mark'])
word = build('word', *blocks['word'], pad=0.02)

def save_h(img, path, height):
    r = height / img.height
    img.resize((max(1, round(img.width * r)), height), Image.LANCZOS).save(path, optimize=True)

save_h(mark, os.path.join(out, 'mark.png'), 256)          # nav / intro / footer (rendered ~32-64px, 2-4x density)
save_h(mark, os.path.join(out, 'mark-512.png'), 512)
save_h(word, os.path.join(out, 'wordmark.png'), 96)

# square icons: favicon (transparent) and apple-touch (on black)
def square(img, size, bg=None, inset=0.12):
    c = Image.new('RGBA', (size, size), bg or (0, 0, 0, 0))
    s = int(size * (1 - 2 * inset))
    r = min(s / img.width, s / img.height)
    t = img.resize((max(1, round(img.width * r)), max(1, round(img.height * r))), Image.LANCZOS)
    c.alpha_composite(t, ((size - t.width) // 2, (size - t.height) // 2))
    return c
square(mark, 64, inset=0.04).save(os.path.join(out, 'favicon-64.png'))
square(mark, 32, inset=0.02).save(os.path.join(out, 'favicon-32.png'))
square(mark, 180, (0, 0, 0, 255)).convert('RGB').save(os.path.join(out, 'apple-touch-icon.png'))

# full lockup on black for social previews (1200x630)
og = Image.new('RGBA', (1200, 630), (0, 0, 0, 255))
m = mark.resize((round(mark.width * 330 / mark.height), 330), Image.LANCZOS)
wd = word.resize((round(word.width * 70 / word.height), 70), Image.LANCZOS)
og.alpha_composite(m, ((1200 - m.width) // 2, 70))
og.alpha_composite(wd, ((1200 - wd.width) // 2, 70 + 330 + 40))
og.convert('RGB').save(os.path.join(out, 'og-image.jpg'), quality=90)

print('paper', paper.round(), 'blocks', blocks, 'mark', mark.size, 'word', word.size)

# ---- light-theme variants: the logo's ORIGINAL colours (designed for white backgrounds), transparent ----
def build_orig(y0, y1, pad=0.06):
    cols = np.where((a[y0:y1 + 1] > 0.25).sum(axis=0) > 0)[0]
    x0, x1 = cols[0], cols[-1]
    A = a[y0:y1 + 1, x0:x1 + 1]; F = fg[y0:y1 + 1, x0:x1 + 1]
    img = Image.fromarray(np.dstack([F, A * 255]).astype(np.uint8))
    h, w = A.shape; p = int(max(h, w) * pad)
    c = Image.new('RGBA', (w + 2 * p, h + 2 * p), (0, 0, 0, 0)); c.paste(img, (p, p)); return c
save_h(build_orig(*blocks['mark']), os.path.join(out, 'mark-light.png'), 256)
save_h(build_orig(*blocks['word'], pad=0.02), os.path.join(out, 'wordmark-light.png'), 96)
print('light variants written')
