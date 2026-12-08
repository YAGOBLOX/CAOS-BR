#!/usr/bin/env python3
"""Ícones das armas (256x96, fundo transparente, arma de lado, cano para a direita, CORES REAIS do modelo) renderizados POR SOFTWARE dos GLB já assados.
Uso (de dentro de jogo/): python3 ferramentas/icones_armas.py PASTA_GLB_ASSADOS img/armas"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glbio import GLB
from arsenal_tabela import NOVAS, UPGRADE, SUBST

def render(path, W=256, H=96, S=4):
    g = GLB(path); cores = [m['pbrMetallicRoughness']['baseColorFactor'][:3] for m in g.J['materials']]
    tri = []
    for p in g.meshes[0]:
        pos = p['pos']; ix = p['idx'].reshape(-1, 3); c = np.array(cores[p['mat']])
        lum = c
        for t in ix:
            a, b, d = pos[t[0]], pos[t[1]], pos[t[2]]
            n = np.cross(b - a, d - a); l = np.linalg.norm(n)
            if l < 1e-12: continue
            n = n / l
            if n[2] < 0: n = -n
            tri.append(((a + b + d) / 3, (a, b, d), n, lum))
    allp = np.concatenate([p['pos'] for p in g.meshes[0]]); mn, mx = allp.min(0), allp.max(0)
    sc = min((W * S - 16 * S) / (mx[0] - mn[0]), (H * S - 10 * S) / (mx[1] - mn[1]))
    ox = (W * S - (mx[0] - mn[0]) * sc) / 2; oy = (H * S - (mx[1] - mn[1]) * sc) / 2
    im = Image.new('RGBA', (W * S, H * S), (0, 0, 0, 0)); dr = ImageDraw.Draw(im)
    L = np.array([-.35, .55, .75]); L /= np.linalg.norm(L)
    for cen, (a, b, d), n, lum in sorted(tri, key=lambda q: q[0][2]):
        sh = .5 + .5 * max(0., float(n @ L)); k = (.55 + .6 * sh); v = tuple(int(255 * min(1, max(0., ch) * k)) for ch in lum)
        pts = [((q[0] - mn[0]) * sc + ox, H * S - ((q[1] - mn[1]) * sc + oy)) for q in (a, b, d)]
        dr.polygon(pts, fill=v + (255,))
    return im.resize((W, H), Image.LANCZOS)

if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]; os.makedirs(dst, exist_ok=True)
    if len(sys.argv) > 3 and sys.argv[3] == 'ids':   # v88: renderiza direto de modelos/armas/<id>.glb
        for f in sorted(os.listdir(src)):
            if f.endswith('.glb'): render(os.path.join(src, f)).save(os.path.join(dst, f[:-4] + '.png')); print(f)
        sys.exit()
    alvos = [(f, i) for f, i, *_ in NOVAS] + [(f, v[0]) for f, v in UPGRADE.items()] + [(f, v[0]) for f, v in SUBST.items()]
    for f, i in alvos:
        render(os.path.join(src, '_' + f + '.glb')).save(os.path.join(dst, i + '.png')); print(i)
