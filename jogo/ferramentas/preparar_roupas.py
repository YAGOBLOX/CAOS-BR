#!/usr/bin/env python3
"""CAOS BR FPS · prepara as ROUPAS do dono (GLB estático, já no tamanho/pose do Yago) para o jogo.

Uso:  python3 preparar_roupas.py origem_yago.glb pasta_saida pasta_com_glbs [mais pastas...]
      (origem_yago.glb = o mesmo yagoyago_leve_20k.glb usado em preparar_personagem.py)
Gera em pasta_saida: <id>.bin + <id>.jpg de cada peça e roupas.json (índice).

O que faz com cada peça:
  1. solda os vértices repetidos (os GLB vêm "picotados": 3 vértices por triângulo);
  2. dá a ela os MESMOS pesos de pele do corpo (preparar_personagem.pesos_pele): a roupa dobra junto com quadril/joelho/ombro/tronco, sem ficar dura;
  3. afasta de leve a borda que encosta em outra peça (barra da calça sobre o tênis, barra da camisa sobre a calça): sem isso as duas superfícies
     ficam coladas e piscam (z-fighting) ou se atravessam quando o boneco anda;
  4. descobre QUAIS TRIÂNGULOS DO CORPO a peça cobre (short, pele da barriga/braço/perna, tênis do corpo): o jogo esconde esses triângulos quando a peça é vestida,
     então a pele/short não "vaza" por baixo e a calça substitui o short.
Formato do .bin (n = vértices, nt = triângulos, nh = triângulos do corpo ocultos), tudo little-endian:
  pos f32[n*3] · nor i8[n*4] (xyz normalizado*127, 4º = 0) · uv f32[n*2] · pele u8[n*4] · peso u8[n*4] (soma 255) · indices u16[nt*3] · oculta u16[nh]
Slot pelo prefixo do arquivo: calca_* -> calcas, tenis_* -> calcados, camisa_* -> camisas (acrescente em SLOTS para chapéu, luva etc.)."""
import glob, io, json, os, struct, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from scipy.spatial import cKDTree
import preparar_personagem as pp

SLOTS = {'calca': 'calcas', 'tenis': 'calcados', 'camisa': 'camisas'}
TEX = {'calcas': 512, 'calcados': 1024, 'camisas': 1024}      # lado da textura (quadrada; o UV é normalizado, então esticar não muda o desenho)
FOLGA_BARRA = {'calcas': 0.012, 'camisas': 0.010}             # afastamento (m do GLB) da borda de baixo


def ler(f):
    d = open(f, 'rb').read(); L = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + L]); b = d[20 + L + 8:]
    bv = j['bufferViews']
    def acc(i, n, dt):
        a = j['accessors'][i]; v = bv[a['bufferView']]
        return np.frombuffer(b, dt, a['count'] * n, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n)
    pr = j['meshes'][0]['primitives'][0]; at = pr['attributes']
    P = acc(at['POSITION'], 3, '<f4').astype(float); N = acc(at['NORMAL'], 3, '<f4').astype(float); UV = acc(at['TEXCOORD_0'], 2, '<f4').astype(float)
    ic = j['accessors'][pr['indices']]['componentType']
    I = acc(pr['indices'], 1, '<u4' if ic == 5125 else '<u2').reshape(-1).astype(np.int64)
    m = j['materials'][0]['pbrMetallicRoughness']
    v = bv[j['images'][j['textures'][m['baseColorTexture']['index']]['source']]['bufferView']]; o = v.get('byteOffset', 0)
    return P, N, UV, I, Image.open(io.BytesIO(b[o:o + v['byteLength']]))


def soldar(P, N, UV, I):
    k = np.round(np.hstack([P, UV, N]) * 1e4).astype(np.int64)
    _, first, inv = np.unique(k, axis=0, return_index=True, return_inverse=True)
    inv = inv.reshape(-1)
    return P[first], N[first], UV[first], inv[I]


def rampa(t):
    t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)


def afastar_barra(P, slot):
    """empurra para fora a borda de baixo (ver docstring, item 3)"""
    P = P.copy(); g = FOLGA_BARRA.get(slot)
    if not g: return P
    if slot == 'calcas':
        t = rampa((-0.64 - P[:, 1]) / 0.08)                     # a partir do joelho de baixo até a barra
        sx = np.where(P[:, 0] >= 0, 1.0, -1.0); dx = P[:, 0] - sx * pp.LEGX; dz = P[:, 2]
        r = np.maximum(np.hypot(dx, dz), 1e-6); t = np.where(np.abs(P[:, 0]) < 0.03, 0, t)
        P[:, 0] += dx / r * g * t; P[:, 2] += dz / r * g * t
    elif slot == 'camisas':
        t = rampa(-P[:, 1] / 0.09) * (np.abs(P[:, 0]) < 0.3)    # só a barra do tronco (não as mangas)
        r = np.maximum(np.hypot(P[:, 0], P[:, 2]), 1e-6)
        P[:, 0] += P[:, 0] / r * g * t; P[:, 2] += P[:, 2] / r * g * t
    return P


def amostras(P, I, s=0.006):
    out = []
    for t in I.reshape(-1, 3):
        a, b, c = P[t]; e = max(np.linalg.norm(b - a), np.linalg.norm(c - a), np.linalg.norm(c - b)); n = max(1, int(e / s))
        for i in range(n + 1):
            for j in range(n + 1 - i):
                out.append(a + (b - a) * i / n + (c - a) * j / n)
    return np.array(out)


def eixos(P):
    best = np.full(len(P), 1e9); A = np.zeros_like(P)
    for a, b, r in pp.capsulas()[:11]:
        ab = b - a; t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1); q = a + t[:, None] * ab; d = np.linalg.norm(P - q, axis=1) / r
        m = d < best; best[m] = d[m]; A[m] = q[m]
    return A


def cobertos(Pv, Ps, r=0.03, pad=0.002):
    """vértice do corpo coberto = existe superfície da roupa mais PARA FORA, na mesma direção a partir do eixo do osso"""
    A = eixos(Pv); d = Pv - A; L = np.linalg.norm(d, axis=1); ok = L > 1e-4
    dr = np.zeros_like(d); dr[ok] = d[ok] / L[ok, None]
    tree = cKDTree(Ps); res = np.zeros(len(Pv), bool)
    for k in np.nonzero(ok)[0]:
        for i in tree.query_ball_point(Pv[k] + dr[k] * 0.025, r):
            s = Ps[i] - A[k]; proj = s @ dr[k]
            if proj > L[k] + pad and np.linalg.norm(s - proj * dr[k]) < 0.02: res[k] = True; break
    return res


def sangrar(img, UV, I, grosso=3):
    """estende a cor das ilhas de UV para fora delas (padding): sem isso o fundo branco do atlas vaza nas bordas (barras, mangas) ao reduzir a textura e na filtragem da GPU"""
    img = img.convert('RGB'); w, h = img.size
    m = Image.new('L', (w, h), 0); d = ImageDraw.Draw(m)
    for t in I.reshape(-1, 3):
        d.polygon([(UV[k, 0] * w, UV[k, 1] * h) for k in t], fill=255)
    cob = np.asarray(m) > 0
    cob = ndimage.binary_erosion(cob, iterations=1) | (cob & False)       # tira o pixel de borda (mistura com o fundo)
    a = np.asarray(img).copy()
    idx = ndimage.distance_transform_edt(~cob, return_distances=False, return_indices=True)
    return Image.fromarray(a[idx[0], idx[1]])


def nome(stem):
    p = stem.split('_')[2:]
    return ' '.join(p).upper()


def main(origem, saida, pastas):
    os.makedirs(saida, exist_ok=True)
    BP, _, _, BI, _, _ = pp.ler_glb(origem); BT = BI.reshape(-1, 3)
    indice = {}
    for pasta in pastas:
        for f in sorted(glob.glob(os.path.join(pasta, '*.glb'))):
            stem = os.path.splitext(os.path.basename(f))[0]
            slot = SLOTS.get(stem.split('_')[0])
            if not slot: print('ignorado (prefixo desconhecido):', stem); continue
            P, N, UV, I, img = ler(f)
            P, N, UV, I = soldar(P, N, UV, I)
            P = afastar_barra(P, slot)
            top, Wt = pp.pesos_pele(P, I)
            q = np.round(Wt * 255).astype(int); q[np.arange(len(q)), np.argmax(q, 1)] += 255 - q.sum(1)     # soma exata 255
            oculta = np.nonzero(cobertos(BP, amostras(P, I))[BT].all(1))[0]
            Vh = pp.h(P); Nh = np.stack([N[:, 2], N[:, 1], -N[:, 0]], 1); Nh /= np.maximum(np.linalg.norm(Nh, axis=1, keepdims=True), 1e-9)
            n8 = np.zeros((len(P), 4), np.int8); n8[:, :3] = np.round(Nh * 127)
            blob = b''.join([Vh.astype('<f4').tobytes(), n8.tobytes(), UV.astype('<f4').tobytes(), top.astype(np.uint8).tobytes(), q.astype(np.uint8).tobytes(),
                             I.astype('<u2').tobytes(), oculta.astype('<u2').tobytes()])
            open(os.path.join(saida, stem + '.bin'), 'wb').write(blob)
            L = TEX[slot]; sangrar(img, UV, I).resize((L, L), Image.LANCZOS).save(os.path.join(saida, stem + '.jpg'), quality=85)
            indice[stem] = {'slot': slot, 'nome': nome(stem), 'n': len(P), 'nt': len(I) // 3, 'nh': int(len(oculta))}
            print(stem.ljust(34), slot.ljust(9), 'vért', len(P), 'tris', len(I) // 3, 'corpo oculto', len(oculta), 'bin', len(blob) // 1024, 'KB')
    json.dump({'corpo_nt': int(len(BT)), 'pecas': indice}, open(os.path.join(saida, 'roupas.json'), 'w'), ensure_ascii=False, separators=(',', ':'))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3:])
