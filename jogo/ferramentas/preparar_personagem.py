#!/usr/bin/env python3
"""CAOS BR FPS · prepara o personagem novo (GLB estático, sem esqueleto) para o animador.

Uso:  python3 preparar_personagem.py origem.glb pasta_saida
Gera: yago.bin (malha + pesos de pele), yago.json (rig), yago_base.jpg, yago_normal.jpg

O GLB do dono (yagoyago_leve_20k.glb) é uma malha única em A-pose, frente = +z, esquerda do personagem = +x, pés em y=-0.95.
O animador (js/personagens/animador.js) só manda ROTAÇÕES para 11 peças (quadril, tronco, cabeça, 2x coxa/canela, 2x braço/antebraço),
então aqui:
  1. a malha é girada para o referencial do boneco (frente +x, esquerda -z) e escalada (1,9 m -> 73,5 unidades, igual ao boneco antigo);
  2. cada vértice recebe pesos de pele (até 4 ossos) pela distância às "cápsulas" de cada osso;
  3. o osso de cada peça tem uma pose de encaixe (bind) = a A-pose do modelo; na pose de repouso do animador (braços retos para baixo) os
     braços da malha descem sozinhos, porque a matriz de encaixe do braço já inclui a inclinação;
  4. saem as medidas do rig (OFF = posição de cada peça no pai, em repouso), pontos de contato com o chão (CT) tirados da própria malha e o
     comprimento da mão (hl).
Para trocar de modelo: ajuste as juntas JT abaixo (em coordenadas do GLB) e rode de novo."""
import json, struct, sys, io
import numpy as np
from PIL import Image

S = 73.5 / 1.9037          # unidades do boneco por metro do GLB
Y0 = 0.95                  # pés do GLB (y = -0.95)
# juntas no referencial do GLB (x = esquerda do personagem, y = cima, z = frente). Lado "esquerdo" = +x.
HIP, KNEE, SOLE = -0.12, -0.55, -0.95
LEGX = 0.125
SH, EL, WR = (0.24, 0.31), (0.335, 0.0), (0.40, -0.27)     # (x, y) do ombro, cotovelo e mão (ponta do antebraço)
NECK = 0.40
ITER = 4                   # passes de suavização dos pesos

def seg(a, b, r):
    return (np.array(a, float), np.array(b, float), r)

# cápsulas (referencial do GLB) na ordem das peças: hp ts hd L1t L1k L2t L2k A1s A1el A2s A2el   (L1/A1 = lado +x)
def capsulas():
    c = [seg((0, -0.22, 0), (0, -0.10, 0), .17),
         seg((0, -0.08, 0), (0, 0.36, 0), .17),
         seg((0, 0.42, 0), (0, 0.78, 0), .24)]
    for sx in (1, -1):
        c.append(seg((sx * LEGX, HIP, 0), (sx * LEGX, KNEE, 0), .12))
        c.append(seg((sx * LEGX, KNEE, 0), (sx * LEGX, SOLE + .03, 0), .10))
    for sx in (1, -1):
        c.append(seg((sx * SH[0], SH[1], 0), (sx * EL[0], EL[1], 0), .06))
        c.append(seg((sx * EL[0], EL[1], 0), (sx * (WR[0] + .01), WR[1] + .02, .075), .06))    # a mão fecha para a frente (z>0): a cápsula acompanha
    # ordem pedida: L1t L1k L2t L2k A1s A1el A2s A2el  (já está: +x primeiro)
    return c

def h(v):   # GLB -> referencial do boneco (unidades): frente +x, cima +y, esquerda -z; pés em y=0
    v = np.asarray(v, float)
    return np.stack([S * v[..., 2], S * (v[..., 1] + Y0), -S * v[..., 0]], -1)

def hp3(x, y, z):
    return h(np.array([x, y, z]))

def arco(v_from, v_to):   # quaternião [x,y,z,w] que leva v_from em v_to (menor giro)
    a = v_from / np.linalg.norm(v_from); b = v_to / np.linalg.norm(v_to)
    d = float(a @ b)
    if d > .999999: return np.array([0, 0, 0, 1.])
    ax = np.cross(a, b); n = np.linalg.norm(ax)
    if n < 1e-9: ax = np.array([1., 0, 0]); n = 1
    ax /= n; ang = np.arccos(max(-1, min(1, d)))
    return np.array([*(ax * np.sin(ang / 2)), np.cos(ang / 2)])

def qmat(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])

def ler_glb(f):
    d = open(f, 'rb').read()
    L = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + L]); b = d[20 + L + 8:]
    bv = j['bufferViews']
    def acc(i, dt, n):
        a = j['accessors'][i]; v = bv[a['bufferView']]
        return np.frombuffer(b, dt, a['count'] * n, v.get('byteOffset', 0)).reshape(-1, n)
    pr = j['meshes'][0]['primitives'][0]['attributes']
    P = acc(pr['POSITION'], '<f4', 3).astype(float); N = acc(pr['NORMAL'], '<f4', 3).astype(float); UV = acc(pr['TEXCOORD_0'], '<f4', 2)
    I = acc(j['meshes'][0]['primitives'][0]['indices'], '<u2', 1).reshape(-1)
    def img(k):
        v = bv[j['images'][k]['bufferView']]; o = v.get('byteOffset', 0); return Image.open(io.BytesIO(b[o:o + v['byteLength']]))
    mat = j['materials'][0]
    base = img(j['textures'][mat['pbrMetallicRoughness']['baseColorTexture']['index']]['source'])
    nor = img(j['textures'][mat['normalTexture']['index']]['source'])
    return P, N, UV, I, base, nor

def pesos_pele(P, I):
    """Pesos de pele (até 4 ossos por vértice) pelas cápsulas do esqueleto. P no referencial do GLB (y para cima, pés em -0,95), I = índices. Serve para o corpo E para as roupas (mesma conta = a roupa dobra junto com o corpo)."""
    caps = capsulas()
    # ---- pesos de pele: distância normalizada ao raio de cada cápsula ----
    D = np.zeros((len(P), 11))
    for i, (a, b, r) in enumerate(caps):
        ab = b - a; t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
        D[:, i] = np.linalg.norm(P - (a + t[:, None] * ab), axis=1) / r
    # lados: um vértice do lado +x só recebe ossos do lado +x (e vice-versa); perto do centro (virilha) os dois lados entram (suave)
    lado = np.array([0, 0, 0, 1, 1, -1, -1, 1, 1, -1, -1])
    for i in range(11):
        if lado[i] == 0: continue
        fora = np.clip((-lado[i] * P[:, 0] - 0.02) / 0.05, 0, 1)      # 0 = do lado certo, 1 = do lado errado
        D[:, i] += fora * 50
    D[:, 2] += np.clip((NECK - P[:, 1] + .02) / .07, 0, 1) * 50      # a cabeça só pega vértices do pescoço para cima
    W = 1.0 / np.maximum(D, 1e-3) ** 8
    W /= W.sum(1, keepdims=True)
    # suaviza pela malha (vértices na mesma posição compartilham a linha, sem rachaduras nas costuras de UV)
    chave = np.round(P * 1e4).astype(np.int64)
    _, wid = np.unique(chave, axis=0, return_inverse=True); wid = wid.reshape(-1)
    nw = wid.max() + 1
    Ww = np.zeros((nw, 11)); np.add.at(Ww, wid, W); Ww /= np.bincount(wid, minlength=nw)[:, None]
    tri = I.reshape(-1, 3); ar = np.concatenate([np.stack([wid[tri[:, 0]], wid[tri[:, 1]]], 1), np.stack([wid[tri[:, 1]], wid[tri[:, 2]]], 1), np.stack([wid[tri[:, 2]], wid[tri[:, 0]]], 1)])
    ar = np.unique(np.concatenate([ar, ar[:, ::-1]]), axis=0)
    for _ in range(ITER):
        som = np.zeros_like(Ww); np.add.at(som, ar[:, 0], Ww[ar[:, 1]]); cnt = np.bincount(ar[:, 0], minlength=nw)[:, None]
        Ww = .5 * Ww + .5 * som / np.maximum(cnt, 1)
    W = Ww[wid]
    top = np.argsort(-W, 1)[:, :4]
    Wt = np.take_along_axis(W, top, 1); Wt[Wt < .04] = 0; Wt /= Wt.sum(1, keepdims=True)
    return top, Wt


def main(origem, saida):
    P, N, UV, I, base, nor = ler_glb(origem)
    top, Wt = pesos_pele(P, I)
    # ---- juntas no referencial do boneco ----
    def J(x, y): return hp3(x, y, 0)
    Jh = [J(0, HIP), J(0, HIP), J(0, NECK),
          J(LEGX, HIP), J(LEGX, KNEE), J(-LEGX, HIP), J(-LEGX, KNEE),
          J(SH[0], SH[1]), J(EL[0], EL[1]), J(-SH[0], SH[1]), J(-EL[0], EL[1])]
    # rotações de encaixe: braços inclinados (A-pose); o resto reto
    R = [np.array([0, 0, 0, 1.]) for _ in range(11)]
    down = np.array([0, -1., 0])
    for ib, (a, b) in {7: (Jh[7], Jh[8]), 9: (Jh[9], Jh[10]), 8: (Jh[8], h(np.array([WR[0], WR[1], 0]))), 10: (Jh[10], h(np.array([-WR[0], WR[1], 0])))}.items():
        R[ib] = arco(down, b - a)
    PAR = [-1, 0, 1, 0, 3, 0, 5, 1, 7, 1, 9]
    # repouso (todos os giros = identidade): braços/pernas verticais
    L1 = np.linalg.norm(Jh[8] - Jh[7]);
    OFF = [[0, 0, 0], [0, 0, 0], list(Jh[2] - Jh[1]),
           [0, 0, float(Jh[3][2] - Jh[0][2])], [0, -float(Jh[3][1] - Jh[4][1]), 0],
           [0, 0, float(Jh[5][2] - Jh[0][2])], [0, -float(Jh[5][1] - Jh[6][1]), 0],
           [0, float(Jh[7][1] - Jh[1][1]), float(Jh[7][2] - Jh[1][2])], [0, -float(L1), 0],
           [0, float(Jh[9][1] - Jh[1][1]), float(Jh[9][2] - Jh[1][2])], [0, -float(np.linalg.norm(Jh[10] - Jh[9])), 0]]
    OFF = [[round(float(x), 3) for x in o] for o in OFF]
    # ---- malha no referencial do boneco ----
    Vh = h(P)
    Nh = np.stack([N[:, 2], N[:, 1], -N[:, 0]], 1)
    # ---- pontos de contato com o chão (extremos da malha de cada osso, em coordenadas locais do osso) ----
    dom = top[np.arange(len(P)), np.argmax(Wt, 1)]
    dirs = [np.array(d, float) for d in [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1),
                                         (1, 1, 1), (1, 1, -1), (1, -1, 1), (1, -1, -1), (-1, 1, 1), (-1, 1, -1), (-1, -1, 1), (-1, -1, -1)]]
    CT = []; hl = 0.
    for i in range(11):
        sel = Vh[dom == i]
        if not len(sel): continue
        loc = (sel - Jh[i]) @ qmat(R[i])      # R^T (v - J)
        seen = set()
        for d in dirs:
            k = int(np.argmax(loc @ (d / np.linalg.norm(d))))
            if k in seen: continue
            seen.add(k); CT.append([i, *[round(float(x), 2) for x in loc[k]], 0])
        if i in (8, 10): hl = max(hl, float(-loc[:, 1].min()))
    # ---- binário ----
    n = len(P); nt = len(I) // 3
    skin_i = top.astype(np.uint8)
    blob = b''.join([Vh.astype('<f4').tobytes(), Nh.astype('<f4').tobytes(), UV.astype('<f4').tobytes(), skin_i.tobytes(), Wt.astype('<f4').tobytes(), I.astype('<u2').tobytes()])
    open(saida + '/yago.bin', 'wb').write(blob)
    bind = []
    for i in range(11):
        M = np.eye(4); M[:3, :3] = qmat(R[i]); M[:3, 3] = Jh[i]
        bind.append([round(float(x), 5) for x in M.T.reshape(-1)])    # coluna por coluna (THREE.Matrix4.fromArray)
    meta = {'n': n, 'nt': nt, 'escala': S, 'altura': round(float(Vh[:, 1].max()), 2), 'off': OFF, 'bind': bind, 'ct': CT, 'hl': round(hl, 2),
            'perna': round(float(Jh[0][1]), 2), 'sobre': 'yago.bin: pos f32[n*3], nor f32[n*3], uv f32[n*2], pele u8[n*4], peso f32[n*4], indices u16[nt*3]'}
    json.dump(meta, open(saida + '/yago.json', 'w'), separators=(',', ':'))
    base.convert('RGB').resize((1024, 1024), Image.LANCZOS).save(saida + '/yago_base.jpg', quality=88)
    nor.convert('RGB').resize((1024, 1024), Image.LANCZOS).save(saida + '/yago_normal.jpg', quality=90)
    np.savez('/tmp/yago_dbg.npz', V=Vh, N=Nh, UV=UV, I=I, top=top, W=Wt, Jh=np.array(Jh), R=np.array(R), OFF=np.array(OFF), CT=np.array(CT))
    print('ok', meta['altura'], 'u; vértices', n, 'tris', nt, 'hl', meta['hl'], 'CT', len(CT), 'perna', meta['perna'])

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
