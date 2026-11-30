"""GLB de colisão do mapa RANQUEADO -> modelos/mapas/ranqueado.bin (grade de altura + grade de bloqueio). Uso: python3 bake_colisao.py mapa_colisao_jogo.glb saida.bin
Formato (little-endian): 'CBM1' | f32 x0 | f32 z0 | u16 NH (células de altura, 1 m) | u16 NB (células de bloqueio, 0,5 m) | i16[NH*NH] altura*50 (linha = z, coluna = x) | bits[NB*NB] (1 = bloqueado)
Altura = chão do terreno (e convés de píeres sobre a água). Bloqueio = paredes/troncos/pedras: triângulos do modelo de colisão entre 0,35 m e 1,8 m acima do chão."""
import sys, json, struct, numpy as np
d = open(sys.argv[1], 'rb').read(); l = struct.unpack('<I', d[12:16])[0]; J = json.loads(d[20:20+l]); B = d[20+l+8:]
def acc(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    ct = {5126: '<f4', 5125: '<u4', 5123: '<u2', 5121: 'u1'}[a['componentType']]; n = {'SCALAR': 1, 'VEC3': 3}[a['type']]
    return np.frombuffer(B, dtype=ct, count=a['count']*n, offset=o).reshape(-1, n) if n > 1 else np.frombuffer(B, dtype=ct, count=a['count'], offset=o)
X0 = Z0 = -330.0; NH = 660; NB = 1320
ter = []; obj = []
for n in J['nodes']:
    if 'mesh' not in n: continue
    assert 'translation' not in n and 'scale' not in n
    for p in J['meshes'][n['mesh']]['primitives']:
        P = acc(p['attributes']['POSITION']).astype(float); I = acc(p['indices']).reshape(-1, 3)
        (ter if 'terreno' in n['name'] else obj if 'objetos' in n['name'] else []).append(P[I])
ter = np.concatenate(ter); obj = np.concatenate(obj); print('triângulos terreno', len(ter), 'objetos', len(obj))
H = np.full((NH, NH), -30.0)
def lattice(T, step):
    e = max(np.linalg.norm(T[1]-T[0]), np.linalg.norm(T[2]-T[1]), np.linalg.norm(T[0]-T[2])); n = max(1, int(np.ceil(e/step)))
    pts = [(i/n, j/n) for i in range(n+1) for j in range(n+1-i)]; w = np.array(pts); return T[0]*(1-w[:, :1]-w[:, 1:]) + T[1]*w[:, :1] + T[2]*w[:, 1:]
for T in ter:   # altura do terreno: amostragem densa, máximo por célula de 1 m
    P = lattice(T, .4); ix = np.floor(P[:, 0]-X0).astype(int); iz = np.floor(P[:, 2]-Z0).astype(int); ok = (ix >= 0) & (ix < NH) & (iz >= 0) & (iz < NH)
    np.maximum.at(H, (iz[ok], ix[ok]), P[ok, 1])
H[H < -29] = np.nan
# preenche buracos com a vizinhança (bordas do mundo)
for _ in range(4):
    m = np.isnan(H)
    if not m.any(): break
    Hp = np.pad(H, 1, constant_values=np.nan); s = np.nanmean(np.stack([Hp[:-2, 1:-1], Hp[2:, 1:-1], Hp[1:-1, :-2], Hp[1:-1, 2:]]), 0); H[m] = s[m]
H = np.nan_to_num(H, nan=-5.0)
gh = lambda x, z: H[np.clip(np.floor(z-Z0).astype(int), 0, NH-1), np.clip(np.floor(x-X0).astype(int), 0, NH-1)]
BL = np.zeros((NB, NB), bool); deck = 0
for T in obj:
    nrm = np.cross(T[1]-T[0], T[2]-T[0]); nl = np.linalg.norm(nrm)
    if nl < 1e-9: continue
    nrm /= nl; P = lattice(T, .2); g = gh(P[:, 0], P[:, 2])
    ix = np.floor((P[:, 0]-X0)*2).astype(int); iz = np.floor((P[:, 2]-Z0)*2).astype(int); ok = (ix >= 0) & (ix < NB) & (iz >= 0) & (iz < NB)
    if abs(nrm[1]) > .9 and (g < -.3).all():   # convés de píer sobre a água: vira chão andável
        hx = np.floor(P[:, 0]-X0).astype(int); hz = np.floor(P[:, 2]-Z0).astype(int); k = (hx >= 0) & (hx < NH) & (hz >= 0) & (hz < NH)
        np.maximum.at(H, (hz[k], hx[k]), P[k, 1]); deck += 1; continue
    blk = ok & (P[:, 1] > g+.35) & (P[:, 1] < g+1.8)
    BL[iz[blk], ix[blk]] = True
print('convés de píer:', deck, '· células bloqueadas:', int(BL.sum()), 'de', NB*NB, '· altura', float(H.min()), float(H.max()))
out = b'CBM1' + struct.pack('<ffHH', X0, Z0, NH, NB) + np.round(H*50).astype('<i2').tobytes() + np.packbits(BL.ravel()).tobytes()
open(sys.argv[2], 'wb').write(out); print('salvo', sys.argv[2], len(out)//1024, 'KB')
