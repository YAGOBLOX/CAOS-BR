"""CAOS BR FPS · correções do mapa ranqueado (v63).
Uso (na pasta jogo/ferramentas):  python3 corrigir_mapa.py entrada.glb saida.glb saida.bin
Faz, offline, sobre o GLB do mapa:
  1. Árvore de Natal maior (x2.4); as bolas viram dados para luzes piscando e estrela (nó `natal`, feito em runtime).
  2. Pedras em formações naturais (principal + satélites), assentadas no terreno, com capas de neve nas altas.
  3. Estradas recortadas fora da pegada das casas.
  4. Presentes assentados no chão, em anel ao redor da árvore e fora de casas/estradas.
  5. Barcos "assados" removidos (o barco de verdade é montado em runtime) e spawns de barco levados à água funda.
  6. Gera o .bin CBM2 (altura 0,5 m da malha VISÍVEL + pisos/degraus/rampas + paredes sólidas).
Formato CBM2: 'CBM2' | f32 x0 | f32 z0 | u16 N | i16[N*N] altura*50 (linha = z) | bits[N*N] bloqueio (1 = bloqueado).
Célula (i,j) cobre x0+i*.5 .. +.5. Não toca em animações nem em outros arquivos.
"""
import os, sys, struct, collections
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

sys.path.insert(0, __file__.rsplit('/', 1)[0] if '/' in __file__ else '.')
from glbio import GLB, manter_tris

X0 = Z0 = -330.0
CEL = 0.5
NG = 1320
STEP = 0.5          # degrau máximo ao subir (m)
JANELA = (0.35, 1.8)  # altura (acima do chão) em que uma parede bloqueia
SEM_BLOQUEIO = {'m_agua', 'm_terreno', 'm_grama', 'm_arbusto', 'm_folha1', 'm_folha2', 'm_folha3', 'm_pinheiro', 'm_pinheiro2',
                'm_neve', 'm_presente_g', 'm_presente_v', 'm_ouro', 'm_bola_a', 'm_bola_v', 'm_luz', 'm_caminho'}
ARV = (0.0, 46.0)   # árvore de Natal
ARV_ESC = 2.4
rng = np.random.RandomState(63)


# ---------------------------------------------------------------- leitura
def carregar(caminho):
    g = GLB(caminho)
    N = g.J['nodes']
    pr = []  # primitivas "de objeto" e de terreno
    for ci in N[g.J['scenes'][0]['nodes'][2]]['children']:
        cn = N[ci]
        for k in cn.get('children', []):
            n = N[k]
            if 'mesh' not in n:
                continue
            for pi, p in enumerate(g.meshes[n['mesh']]):
                pr.append(dict(cat=n['name'], mi=n['mesh'], pi=pi, p=p, chunk=ci, mat=g.matnome[p['mat']]))
    return g, pr


def componentes(e):
    """Componentes conexos (por vértices soldados) de uma primitiva. Devolve lista de dicts."""
    p = e['p']
    P = p['pos']
    I = p['idx'].reshape(-1, 3)
    if len(I) == 0:
        return []
    key = np.round(P / 0.002).astype(np.int64)
    _, inv = np.unique(key, axis=0, return_inverse=True)
    inv = inv.reshape(-1)
    n = inv.max() + 1
    a, b, c = inv[I[:, 0]], inv[I[:, 1]], inv[I[:, 2]]
    M = coo_matrix((np.ones(len(I) * 2), (np.concatenate([a, a]), np.concatenate([b, c]))), shape=(n, n))
    _, lab = connected_components(M, directed=False)
    tl = lab[a]
    out = []
    for l in np.unique(tl):
        tm = np.nonzero(tl == l)[0]
        vs = np.unique(I[tm].reshape(-1))
        out.append(dict(e=e, tri=tm, vs=vs, mat=e['mat'], cat=e['cat'], mn=P[vs].min(0).copy(), mx=P[vs].max(0).copy()))
    return out


def agrupar(comps, tol=0.15, cel=8.0):
    par = list(range(len(comps)))

    def f(a):
        while par[a] != a:
            par[a] = par[par[a]]
            a = par[a]
        return a
    gr = collections.defaultdict(list)
    for i, c in enumerate(comps):
        for x in range(int((c['mn'][0] - tol) // cel), int((c['mx'][0] + tol) // cel) + 1):
            for z in range(int((c['mn'][2] - tol) // cel), int((c['mx'][2] + tol) // cel) + 1):
                gr[(x, z)].append(i)
    for l in gr.values():
        for a in range(len(l)):
            for b in range(a + 1, len(l)):
                A, B = comps[l[a]], comps[l[b]]
                if (A['mn'] <= B['mx'] + tol).all() and (B['mn'] <= A['mx'] + tol).all():
                    par[f(l[a])] = f(l[b])
    out = collections.defaultdict(list)
    for i in range(len(comps)):
        out[f(i)].append(comps[i])
    res = []
    for l in out.values():
        res.append(dict(cs=l, mn=np.min([c['mn'] for c in l], 0), mx=np.max([c['mx'] for c in l], 0),
                        mats=collections.Counter(c['mat'] for c in l)))
    return res


# ---------------------------------------------------------------- rasterização
def raster_tri(T, x0=X0, z0=Z0, cel=CEL, n=NG):
    """Células cujo centro cai no triângulo T (3x3). Devolve (flat_idx, y)."""
    xs, zs = T[:, 0], T[:, 2]
    i0 = max(int(np.floor((xs.min() - x0) / cel - .5)), 0)
    i1 = min(int(np.ceil((xs.max() - x0) / cel - .5)), n - 1)
    j0 = max(int(np.floor((zs.min() - z0) / cel - .5)), 0)
    j1 = min(int(np.ceil((zs.max() - z0) / cel - .5)), n - 1)
    if i1 < i0 or j1 < j0:
        return None
    ii, jj = np.meshgrid(np.arange(i0, i1 + 1), np.arange(j0, j1 + 1))
    px = x0 + (ii.ravel() + .5) * cel
    pz = z0 + (jj.ravel() + .5) * cel
    d = (zs[1] - zs[2]) * (xs[0] - xs[2]) + (xs[2] - xs[1]) * (zs[0] - zs[2])
    if abs(d) < 1e-9:
        return None
    a = ((zs[1] - zs[2]) * (px - xs[2]) + (xs[2] - xs[1]) * (pz - zs[2])) / d
    b = ((zs[2] - zs[0]) * (px - xs[2]) + (xs[0] - xs[2]) * (pz - zs[2])) / d
    c = 1 - a - b
    e = -1e-6
    m = (a >= e) & (b >= e) & (c >= e)
    if not m.any():
        return None
    y = a[m] * T[0, 1] + b[m] * T[1, 1] + c[m] * T[2, 1]
    return (jj.ravel()[m] * n + ii.ravel()[m]), y


def amostras(T, passo=0.15):
    """Pontos densos sobre o triângulo (para paredes finas). Devolve (x,z,y)."""
    e = max(np.linalg.norm(T[1] - T[0]), np.linalg.norm(T[2] - T[1]), np.linalg.norm(T[0] - T[2]))
    k = max(int(np.ceil(e / passo)), 1)
    u, v = np.meshgrid(np.arange(k + 1) / k, np.arange(k + 1) / k)
    m = (u + v) <= 1 + 1e-9
    u, v = u[m], v[m]
    w = 1 - u - v
    P = u[:, None] * T[1] + v[:, None] * T[2] + w[:, None] * T[0]
    return P


class Terreno:
    """Altura da malha visível (lod0, senão lod1) em grade de 0,5 m e consulta bilinear."""

    def __init__(self, pr):
        self.G = np.full(NG * NG, np.nan, np.float32)
        por_chunk = collections.defaultdict(dict)
        for e in pr:
            if e['cat'] in ('terreno_lod0', 'terreno_lod1'):
                por_chunk[e['chunk']][e['cat']] = e
        for ch, d in por_chunk.items():
            e = d.get('terreno_lod0') or d.get('terreno_lod1')
            P = e['p']['pos']
            for t in e['p']['idx'].reshape(-1, 3):
                r = raster_tri(P[t].astype(np.float64))
                if r is not None:
                    self.G[r[0]] = r[1]
        self.G = self.G.reshape(NG, NG)
        nan = np.isnan(self.G)
        if nan.any():
            from scipy.ndimage import distance_transform_edt
            ix = distance_transform_edt(nan, return_distances=False, return_indices=True)
            self.G = self.G[tuple(ix)]

    def h(self, x, z):
        i = np.clip((np.asarray(x) - X0) / CEL - .5, 0, NG - 1.001)
        j = np.clip((np.asarray(z) - Z0) / CEL - .5, 0, NG - 1.001)
        i0, j0 = np.floor(i).astype(int), np.floor(j).astype(int)
        fi, fj = i - i0, j - j0
        G = self.G
        return (G[j0, i0] * (1 - fi) * (1 - fj) + G[j0, i0 + 1] * fi * (1 - fj) + G[j0 + 1, i0] * (1 - fi) * fj + G[j0 + 1, i0 + 1] * fi * fj)


# ---------------------------------------------------------------- edições
def mover_comp(c, fn):
    p = c['e']['p']
    p['pos'][c['vs']] = fn(p['pos'][c['vs']].astype(np.float64)).astype(np.float32)


def rotY(a):
    ca, sa = np.cos(a), np.sin(a)
    return ca, sa


def transformar(c, cx, cz, esc=1.0, ang=0.0, dx=0.0, dz=0.0, dy=0.0, y_base=None):
    """Escala+gira em torno de (cx,cz) (e y_base) e depois translada."""
    p = c['e']['p']
    ca, sa = rotY(ang)
    yb = c['mn'][1] if y_base is None else y_base

    def fn(P):
        x, y, z = P[:, 0] - cx, P[:, 1] - yb, P[:, 2] - cz
        X = (x * ca + z * sa) * esc + cx + dx
        Z = (-x * sa + z * ca) * esc + cz + dz
        Y = y * esc + yb + dy
        return np.stack([X, Y, Z], 1)
    mover_comp(c, fn)
    if p['nor'] is not None and ang != 0:
        nn = p['nor'][c['vs']].astype(np.float64)
        p['nor'][c['vs']] = np.stack([nn[:, 0] * ca + nn[:, 2] * sa, nn[:, 1], -nn[:, 0] * sa + nn[:, 2] * ca], 1).astype(np.float32)


class Remocao:
    def __init__(self):
        self.m = {}

    def comp(self, c):
        p = c['e']['p']
        k = id(p)
        if k not in self.m:
            self.m[k] = (p, np.zeros(len(p['idx']) // 3, bool))
        self.m[k][1][c['tri']] = True

    def triangulos(self, e, mask):
        p = e['p']
        k = id(p)
        if k not in self.m:
            self.m[k] = (p, np.zeros(len(p['idx']) // 3, bool))
        self.m[k][1][mask] = True

    def aplicar(self):
        for p, m in self.m.values():
            manter_tris(p, ~m)


def tri_nor_y(P, I):
    a, b, c = P[I[:, 0]], P[I[:, 1]], P[I[:, 2]]
    n = np.cross(b - a, c - a)
    l = np.linalg.norm(n, axis=1)
    return n[:, 1] / np.maximum(l, 1e-12)


def capa_neve(c, mat_neve, terreno=None):
    """Capa de neve: duplica os triângulos virados para cima da metade de cima da pedra, +6 cm ao longo da normal."""
    p = c['e']['p']
    I = p['idx'].reshape(-1, 3)[c['tri']]
    P = p['pos'].astype(np.float64)
    ny = tri_nor_y(P, I)
    cy = P[I].mean(1)[:, 1]
    lim = c['mn'][1] + (c['mx'][1] - c['mn'][1]) * 0.55
    m = (ny > 0.45) & (cy > lim)
    if terreno is not None and m.any():
        # v68: capa que fica enterrada (ou colada) no terreno não aparece e pisca (z-fighting) com ele: descarta
        cc3 = P[I].mean(1)
        m &= np.array([cc3[k, 1] > float(terreno.h(cc3[k, 0], cc3[k, 2])) + 0.12 for k in range(len(I))])
    if not m.any():
        return None
    T = I[m]
    pos, nor = [], []
    for t in T:
        a, b, cc = P[t[0]], P[t[1]], P[t[2]]
        n = np.cross(b - a, cc - a)
        n /= max(np.linalg.norm(n), 1e-12)
        for q in (a, b, cc):
            pos.append(q + n * 0.06)
            nor.append(n)
    pos = np.array(pos, np.float32)
    nor = np.array(nor, np.float32)
    col = np.tile(np.array([[0.96, 0.98, 1.0, 1.0]], np.float32), (len(pos), 1))
    uv = np.zeros((len(pos), 2), np.float32) if p['uv'] is not None else None
    return dict(mat=mat_neve, pos=pos, nor=nor, col=col, uv=uv, idx=np.arange(len(pos), dtype=np.int64))


def ponto_em_rect(x, z, r, m=0.0):
    return r[0] - m <= x <= r[2] + m and r[1] - m <= z <= r[3] + m


# ---------------------------------------------------------------- (v66) acabamento das estradas
L_PONTA = 7.0   # comprimento (m) do afilamento na ponta da estrada
L_CASA = 8.0    # nas pontas que terminam numa casa não estreita: só esmaece a cor (degradê) neste comprimento


def pontas_estradas(estrada, casas):
    """Acha as pontas soltas das estradas (esqueleto da máscara) e devolve, para cada uma, a linha central
    (do bico para trás, em metros) com o comprimento de arco acumulado."""
    from skimage.morphology import skeletonize
    from scipy.ndimage import convolve
    sk = skeletonize(estrada)
    viz8 = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]

    def vizinhos(S, j, i):
        return [(j + a, i + b) for a, b in viz8 if 0 <= j + a < NG and 0 <= i + b < NG and S[j + a, i + b]]

    def pontas(S):
        nb = convolve(S.astype(int), np.ones((3, 3), int), mode='constant') - 1
        return [tuple(v) for v in np.argwhere(S & (nb == 1))]

    def trilha(S, p0, maxn):
        t, vis = [p0], {p0}
        while len(t) < maxn:
            nx = [q for q in vizinhos(S, *t[-1]) if q not in vis]
            if len(nx) != 1:
                return t, len(nx)      # 0 = fim, >=2 = encruzilhada
            t.append(nx[0])
            vis.add(nx[0])
        return t, -1
    for _ in range(3):                 # poda galhos curtos (< 5 m) que o esqueleto cria nas pontas largas
        for p0 in pontas(sk):
            t, fim = trilha(sk, p0, 10)
            if fim >= 2 and len(t) < 10:
                for q in t[:-1]:
                    sk[q] = False
    res = []
    for p0 in pontas(sk):
        t, fim = trilha(sk, p0, 24)
        if len(t) < 12:
            continue
        pts = np.array([[X0 + (i + .5) * CEL, Z0 + (j + .5) * CEL] for j, i in t])
        d = pts[0] - pts[min(8, len(pts) - 1)]
        d /= max(np.hypot(*d), 1e-6)
        ext = [pts[0]]
        for k in range(1, 17):          # estende até onde a máscara termina de verdade (bico)
            q = pts[0] + d * 0.25 * k
            i, j = int((q[0] - X0) / CEL), int((q[1] - Z0) / CEL)
            if not (0 <= i < NG and 0 <= j < NG and estrada[j, i]):
                break
            ext.insert(0, q)
        pts = np.array(ext + list(pts[1:]))
        res.append((pts, any(ponto_em_rect(pts[0][0], pts[0][1], r, 5.0) for r in casas)))   # (linha, termina numa casa?)
    # duas pontas do mesmo "Y" de esqueleto: fica a mais comprida
    fin = []
    for p, cs in sorted(res, key=lambda a: -len(a[0])):
        if all(np.hypot(*(p[0] - q[0][0])) > 6.0 for q in fin):
            fin.append((p, cs))
    out = []
    for p, cs in fin:
        s = np.r_[0.0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
        out.append((p, s, cs))
    return out


def niveis_estradas(prims):
    """(v68) Pedaços de estrada que se cruzam ficam NA MESMA altura (coplanares) e piscam (z-fighting) no cruzamento: dá a cada pedaço um nível (0, 1, 2...) por coloração do grafo de sobreposição. Devolve {id(prim): nível por vértice}."""
    cs = []
    for e in prims:
        cs += componentes(e)
    celulas = []
    for c in cs:
        P = c['e']['p']['pos'].astype(np.float64)
        I = c['e']['p']['idx'].reshape(-1, 3)[c['tri']]
        m = set()
        for t in I:
            r = raster_tri(P[t])
            if r is not None:
                m.update(r[0].tolist())
        celulas.append(m)
    viz = [set() for _ in cs]
    dono = {}
    for k, m in enumerate(celulas):
        for cel_ in m:
            dono.setdefault(cel_, []).append(k)
    for l in dono.values():
        for a in l:
            for b in l:
                if a != b:
                    viz[a].add(b)
    nivel = [-1] * len(cs)
    for k in sorted(range(len(cs)), key=lambda k: -len(viz[k])):
        usados = {nivel[v] for v in viz[k]}
        n = 0
        while n in usados:
            n += 1
        nivel[k] = n
    out = {id(e): np.zeros(len(e['p']['pos'])) for e in prims}
    for k, c in enumerate(cs):
        out[id(c['e'])][c['vs']] = nivel[k]
    print('estradas: pedaços', len(cs), 'níveis', max(nivel) + 1 if nivel else 0, 'pares que se cruzam', sum(len(v) for v in viz) // 2)
    return out


def afinar_pontas(prims, pontas, T, tcol, niv=None):
    """Estreita (bico arredondado), abaixa e esmaece a cor das estradas nas pontas; cola todas as estradas no relevo."""
    from scipy.spatial import cKDTree
    n_afinadas = 0
    for e in prims:
        p = e['p']
        P = p['pos'].astype(np.float64)
        col = p['col'].astype(np.float64) if p.get('col') is not None else None
        F = np.ones(len(P))           # 1 = estrada normal; 0 = ponta
        XZ = P[:, [0, 2]].copy()
        for pts, s, casa in pontas:
            kd = cKDTree(pts)
            d, k = kd.query(XZ)
            b = s[k]
            L = L_CASA if casa else L_PONTA
            m = (d < 3.4) & (b < L) & (F > 0)
            if not m.any():
                continue
            u = np.clip(b[m] / L, 0, 1)
            if not casa:                                              # bico elíptico: 0 na ponta, 1 em L_PONTA
                w = np.sqrt(np.clip(1 - (1 - u) ** 2, 0, 1))
                c0 = pts[k[m]]
                XZ[m] = c0 + (XZ[m] - c0) * w[:, None]
            F[m] = np.minimum(F[m], u * u * (3 - 2 * u))              # degradê de cor (nas casas, a largura fica e só a cor some)
            n_afinadas += int(m.sum())
        P[:, 0], P[:, 2] = XZ[:, 0], XZ[:, 1]
        P[:, 1] = np.array([float(T.h(x, z)) for x, z in XZ]) + 0.055 + 0.04 * F + (0.012 * niv[id(e)] if niv else 0.0)    # cola no chão (antes flutuava até 40 cm); v68: +1,2 cm por nível onde estradas se cruzam
        if col is not None:
            _, ix = tcol[0].query(XZ)
            g = tcol[1][ix]
            mix = np.clip(F, 0, 1)[:, None] ** 0.6
            col[:, :3] = g[:, :3] + (col[:, :3] - g[:, :3]) * mix
        p['pos'] = P.astype(np.float32)
        if col is not None:
            p['col'] = col.astype(p['col'].dtype)
    return n_afinadas


def main(src, dst_glb, dst_bin):
    g, pr = carregar(src)
    print('primitivas', len(pr))
    T = Terreno(pr)
    print('terreno ok; altura min/max', float(T.G.min()), float(T.G.max()))

    obj_cats = ('estruturas', 'detalhes', 'vegetacao', 'caminhos')
    comps = []
    for e in pr:
        if e['cat'] in obj_cats:
            comps += componentes(e)
    print('componentes', len(comps))
    rem = Remocao()
    novas = collections.defaultdict(list)  # mi -> [prims]

    # ---------- casas (pegadas)
    est = [c for c in comps if c['cat'] in ('estruturas', 'detalhes')]
    grupos = agrupar(est, 0.15)
    casas = []
    for G in grupos:
        if any(m.startswith('m_parede') for m in G['mats']):
            casas.append([G['mn'][0], G['mn'][2], G['mx'][0], G['mx'][2]])
    print('casas', len(casas))

    # ---------- estrada em grade (para fugir dela)
    estrada = np.zeros(NG * NG, bool)
    for e in pr:
        if e['cat'] == 'caminhos':
            P = e['p']['pos']
            for t in e['p']['idx'].reshape(-1, 3):
                r = raster_tri(P[t].astype(np.float64))
                if r is not None:
                    estrada[r[0]] = True
    estrada = estrada.reshape(NG, NG)

    def estrada_em(r, m=1.0):
        i0, i1 = int((r[0] - m - X0) / CEL), int((r[2] + m - X0) / CEL) + 1
        j0, j1 = int((r[1] - m - Z0) / CEL), int((r[3] + m - Z0) / CEL) + 1
        return int(estrada[max(j0, 0):j1, max(i0, 0):i1].sum())

    # ---------- casas que estão sobre/dentro de estradas: desloca a casa inteira para um lugar livre
    veg_c = [((c['mn'][0] + c['mx'][0]) / 2, (c['mn'][2] + c['mx'][2]) / 2) for c in comps if c['cat'] == 'vegetacao' and c['mat'] in ('m_tronco', 'm_rocha', 'm_rocha2')]
    gcasas = [G for G in grupos if any(m.startswith('m_parede') for m in G['mats'])]
    movidas = 0
    for gi, G in enumerate(gcasas):
        r0 = [G['mn'][0], G['mn'][2], G['mx'][0], G['mx'][2]]
        c0 = estrada_em(r0, 0.8)
        if c0 * 0.25 < 1.5:
            continue
        melhor = None
        h0 = [float(T.h(x, z)) for x in (r0[0], r0[2]) for z in (r0[1], r0[3])]
        for dx in np.arange(-14, 14.1, 1.0):
            for dz in np.arange(-14, 14.1, 1.0):
                r = [r0[0] + dx, r0[1] + dz, r0[2] + dx, r0[3] + dz]
                custo = estrada_em(r, 0.8)
                if custo >= c0:
                    continue
                h1 = [float(T.h(x, z)) for x in (r[0], r[2]) for z in (r[1], r[3])]
                if min(h1) < 1.2 or max(h1) - min(h1) > max(h0) - min(h0) + 0.5:
                    continue
                if any(ponto_em_rect(px, pz, r, 1.2) for px, pz in veg_c):
                    continue
                if any(o is not G and (o['mn'][0] - 2 < r[2] and r[0] < o['mx'][0] + 2 and o['mn'][2] - 2 < r[3] and r[1] < o['mx'][2] + 2) for o in gcasas):
                    continue
                dy = float(np.mean(h1) - np.mean(h0))
                pont = (custo, dx * dx + dz * dz + 4 * dy * dy)
                if melhor is None or pont < melhor[0]:
                    melhor = (pont, dx, dz, dy)
        if melhor is not None:
            _, dx, dz, dy = melhor
            for c in G['cs']:
                transformar(c, 0, 0, dx=dx, dz=dz, dy=dy, y_base=0.0)
            G['mn'] = G['mn'] + np.array([dx, dy, dz])
            G['mx'] = G['mx'] + np.array([dx, dy, dz])
            for c in G['cs']:
                c['mn'] = c['mn'] + np.array([dx, dy, dz])
                c['mx'] = c['mx'] + np.array([dx, dy, dz])
            movidas += 1
            print('casa deslocada', np.round(r0, 1), '->', (dx, dz, round(dy, 2)), 'estrada antes/depois', c0, estrada_em([r0[0] + dx, r0[1] + dz, r0[2] + dx, r0[3] + dz], 0.8))
        else:
            print('casa sem lugar melhor', np.round(r0, 1), 'estrada', c0)
    print('casas deslocadas', movidas)

    # ---------- (v66) casa metida no morro: sai da encosta e vai para o terreno plano mais perto
    def faixa_h(r, m=1.0):
        xs = np.linspace(r[0] - m, r[2] + m, 9)
        zs = np.linspace(r[1] - m, r[3] + m, 9)
        h = np.array([[float(T.h(x, z)) for x in xs] for z in zs])
        return float(h.max() - h.min()), float(h.min())
    encosta = 0
    for G in gcasas:
        r0 = [G['mn'][0], G['mn'][2], G['mx'][0], G['mx'][2]]
        rg0, mn0 = faixa_h(r0)
        if rg0 < 2.0:
            continue
        fund = float(G['mn'][1]) - mn0          # quanto a casa afunda no chão (fundação)
        melhor = None
        for dx in np.arange(-45, 45.1, 1.0):
            for dz in np.arange(-45, 45.1, 1.0):
                r = [r0[0] + dx, r0[1] + dz, r0[2] + dx, r0[3] + dz]
                rg, mn = faixa_h(r, 0.3)
                if rg > 1.4 or mn < 1.5 or abs(mn - mn0) > 6.0:
                    continue
                conf = [v for v in veg_c if ponto_em_rect(v[0], v[1], r, 1.2)]
                if len(conf) > 1:
                    continue
                if any(o is not G and (o['mn'][0] - 3 < r[2] and r[0] < o['mx'][0] + 3 and o['mn'][2] - 3 < r[3] and r[1] < o['mx'][2] + 3) for o in gcasas):
                    continue
                if estrada_em(r, 0.8) > 0:
                    continue
                pont = dx * dx + dz * dz + 40 * rg + 6 * (mn - mn0) ** 2 + 30 * len(conf)
                if melhor is None or pont < melhor[0]:
                    melhor = (pont, dx, dz, mn, rg, conf)
        if melhor is None:
            print('casa na encosta SEM lugar plano', np.round(r0, 1))
            continue
        _, dx, dz, mn1, rg1, conf = melhor
        for vx, vz in conf:   # árvore no lugar da casa: sai junto com a copa
            for c in comps:
                if c['cat'] == 'vegetacao' and abs((c['mn'][0] + c['mx'][0]) / 2 - vx) < 3.5 and abs((c['mn'][2] + c['mx'][2]) / 2 - vz) < 3.5 and c['mat'] in ('m_tronco', 'm_folha1', 'm_folha2', 'm_folha3', 'm_pinheiro', 'm_pinheiro2'):
                    rem.comp(c)
        dy = (mn1 + fund) - float(G['mn'][1])
        for c in G['cs']:
            transformar(c, 0, 0, dx=dx, dz=dz, dy=dy, y_base=0.0)
            c['mn'] = c['mn'] + np.array([dx, dy, dz])
            c['mx'] = c['mx'] + np.array([dx, dy, dz])
        G['mn'] = G['mn'] + np.array([dx, dy, dz])
        G['mx'] = G['mx'] + np.array([dx, dy, dz])
        encosta += 1
        print('casa da encosta', np.round(r0, 1), 'faixa de relevo', round(rg0, 2), '->', (dx, dz, round(dy, 2)), 'faixa nova', round(rg1, 2))
    print('casas tiradas da encosta', encosta)
    casas = [[G['mn'][0], G['mn'][2], G['mx'][0], G['mx'][2]] for G in gcasas]

    # ---------- (v66) contêineres: somem todos (a malha e, como o .bin sai da malha, também a colisão)
    cont = [G for G in grupos if any(m.startswith('m_cont_') for m in G['mats'])]
    ncont = 0
    for G in cont:
        for c in G['cs']:
            rem.comp(c)
        ncont += 1
    print('contêineres removidos', ncont)

    # ---------- barcos assados
    barcos = []
    for G in grupos:
        sz = G['mx'] - G['mn']
        if G['mats'].get('m_vermelho', 0) and G['mats'].get('m_branco', 0) and G['mats'].get('m_madeira_clara', 0) and 4.5 < max(sz[0], sz[2]) < 6.5 and sz[1] < 2.6:
            barcos.append(G)
            for c in G['cs']:
                rem.comp(c)
    print('barcos removidos', len(barcos))

    # ---------- árvore de Natal
    arv = [c for c in comps if c['cat'] == 'detalhes' and c['mat'] in ('m_pinheiro2', 'm_bola_a', 'm_bola_v', 'm_tronco', 'm_ouro')
           and abs((c['mn'][0] + c['mx'][0]) / 2 - ARV[0]) < 3.6 and abs((c['mn'][2] + c['mx'][2]) / 2 - ARV[1]) < 3.6 and c['mx'][1] - c['mn'][1] > 0.3 and c['mn'][1] > T.h(ARV[0], ARV[1]) - 0.5
           and c['mat'] != 'm_ouro']
    pin = [c for c in arv if c['mat'] in ('m_pinheiro2', 'm_tronco')]
    bolas = [c for c in arv if c['mat'] in ('m_bola_a', 'm_bola_v')]
    assert pin, 'árvore de Natal não encontrada'
    ymin = min(c['mn'][1] for c in pin)
    ymax = max(c['mx'][1] for c in pin)
    cx = np.mean([(c['mn'][0] + c['mx'][0]) / 2 for c in pin])
    cz = np.mean([(c['mn'][2] + c['mx'][2]) / 2 for c in pin])
    r0 = max(max(c['mx'][0] - c['mn'][0], c['mx'][2] - c['mn'][2]) for c in pin) / 2
    print('árvore: centro', round(cx, 2), round(cz, 2), 'y', round(ymin, 2), round(ymax, 2), 'raio', round(r0, 2), 'bolas', len(bolas))
    chao = float(T.h(cx, cz))
    for c in pin:
        transformar(c, cx, cz, esc=ARV_ESC, y_base=ymin, dy=(chao - 0.15 - ymin))
    for c in bolas:
        rem.comp(c)
    for c in comps:   # cubo de luz do topo da árvore antiga: a estrela nova é feita em runtime
        if c['mat'] == 'm_luz' and abs((c['mn'][0] + c['mx'][0]) / 2 - cx) < 1.5 and abs((c['mn'][2] + c['mx'][2]) / 2 - cz) < 1.5:
            rem.comp(c)
    natal = dict(cx=round(float(cx), 3), cz=round(float(cz), 3), y0=round(float(chao - 0.15), 3), h=round(float((ymax - ymin) * ARV_ESC), 3),
                 r=round(float(r0 * ARV_ESC), 3))
    # perfil real da folhagem: 3 andares em pirâmide; raio por altura (para os enfeites seguirem o formato)
    folha = [c for c in pin if c['mat'] == 'm_pinheiro2']
    andares = []
    for c in folha:
        V = c['e']['p']['pos'][c['vs']].astype(np.float64)
        andares.append((float(V[:, 1].min()), float(V[:, 1].max()), float(max(V[:, 0].max() - V[:, 0].min(), V[:, 2].max() - V[:, 2].min()) / 2)))
    yb, yt = min(a[0] for a in andares), max(a[1] for a in andares)
    natal['yb'] = round(yb, 3)
    natal['h'] = round(yt - natal['y0'], 3)
    nb = 24
    perfil = []
    for k in range(nb + 1):
        y = yb + (yt - yb) * k / nb
        perfil.append(round(max([r * max(0.0, 1 - (y - a0) / max(a1 - a0, 1e-6)) for a0, a1, r in andares if a0 - 1e-6 <= y <= a1 + 1e-6] + [0.0]), 2))
    natal['perfil'] = perfil
    print('natal', natal)

    # ---------- presentes
    pres = [c for c in comps if c['cat'] == 'detalhes' and c['mat'] in ('m_presente_g', 'm_presente_v')]
    ouro = [c for c in comps if c['cat'] == 'detalhes' and c['mat'] == 'm_ouro']
    gifts = []
    for p in pres:
        fita = [o for o in ouro if (o['mn'] <= p['mx'] + 0.1).all() and (p['mn'] <= o['mx'] + 0.1).all() and (o['mx'] - o['mn']).max() < 1.6]
        gifts.append([p] + fita)
    def em_estrada(x, z, rr=1.0):
        i, j = int((x - X0) / CEL), int((z - Z0) / CEL)
        k = int(rr / CEL)
        return estrada[max(j - k, 0):j + k + 1, max(i - k, 0):i + k + 1].any()

    def livre(x, z):
        if any(ponto_em_rect(x, z, r, 1.6) for r in casas):
            return False
        if em_estrada(x, z):
            return False
        if T.h(x, z) < 0.8:
            return False
        h = [float(T.h(x + a, z + b)) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))]
        return max(h) - min(h) < 0.7

    colocados = []
    pertos = []
    outros = []
    for gf in gifts:
        c = gf[0]
        gx, gz = (c['mn'][0] + c['mx'][0]) / 2, (c['mn'][2] + c['mx'][2]) / 2
        (pertos if np.hypot(gx - cx, gz - cz) < 9 else outros).append(gf)
    Rr = natal['r'] + 3.0
    for k, gf in enumerate(pertos):
        a = 2 * np.pi * (k + .5) / max(len(pertos), 1) + rng.uniform(-.15, .15)
        for dr in (0, 1.2, -1.0, 2.4, 3.6):
            x, z = cx + np.cos(a) * (Rr + dr), cz + np.sin(a) * (Rr + dr)
            if livre(x, z):
                break
        colocados.append((gf, x, z))
    for gf in outros:
        c = gf[0]
        gx, gz = (c['mn'][0] + c['mx'][0]) / 2, (c['mn'][2] + c['mx'][2]) / 2
        if livre(gx, gz):
            colocados.append((gf, gx, gz))
            continue
        ach = None
        for rd in np.arange(2.0, 30.0, 1.0):
            for a in np.linspace(0, 2 * np.pi, 16, endpoint=False):
                x, z = gx + np.cos(a) * rd, gz + np.sin(a) * rd
                if livre(x, z):
                    ach = (x, z)
                    break
            if ach:
                break
        colocados.append((gf, ach[0] if ach else gx, ach[1] if ach else gz))
    movidos = 0
    for gf, x, z in colocados:
        c = gf[0]
        gx, gz = (c['mn'][0] + c['mx'][0]) / 2, (c['mn'][2] + c['mx'][2]) / 2
        hh = [float(T.h(x + a, z + b)) for a in (-.5, .5) for b in (-.5, .5)]
        base = min(hh) - 0.02
        ymn = min(q['mn'][1] for q in gf)
        movidos += (abs(x - gx) + abs(z - gz)) > 0.01
        for q in gf:
            transformar(q, gx, gz, dx=x - gx, dz=z - gz, dy=base - ymn, y_base=q['mn'][1])
    print('presentes', len(gifts), 'movidos', movidos)

    # ---------- estradas dentro das casas
    cortados = 0
    for e in pr:
        if e['cat'] != 'caminhos':
            continue
        from glbio import recortar_fora_retangulo
        p = e['p']
        for r in casas:
            nova, t = recortar_fora_retangulo(p, r[0] - 0.6, r[2] + 0.6, r[1] - 0.6, r[3] + 0.6)
            if t:
                cortados += t
                for k in ('pos', 'nor', 'col', 'uv', 'idx'):
                    p[k] = nova[k]
    print('triângulos de estrada recortados nas casas', cortados)

    # ---------- (v66) pontas das estradas: bico + degradê para o chão; estradas coladas no relevo
    est2 = np.zeros(NG * NG, bool)          # máscara da estrada DEPOIS do recorte nas casas (a ponta fica no corte de verdade)
    for e in pr:
        if e['cat'] == 'caminhos':
            P2 = e['p']['pos'].astype(np.float64)
            for t in e['p']['idx'].reshape(-1, 3):
                r2 = raster_tri(P2[t])
                if r2 is not None:
                    est2[r2[0]] = True
    pontas_e = pontas_estradas(est2.reshape(NG, NG), casas)
    tp = [e for e in pr if e['cat'] == 'terreno_lod0'] or [e for e in pr if e['cat'] == 'terreno_lod1']
    tpos = np.concatenate([e['p']['pos'][:, [0, 2]] for e in tp]).astype(np.float64)
    tcor = np.concatenate([e['p']['col'] for e in tp if e['p'].get('col') is not None]).astype(np.float64)
    from scipy.spatial import cKDTree
    prim_estr = [e for e in pr if e['cat'] == 'caminhos']
    niv = niveis_estradas(prim_estr)
    nv = afinar_pontas(prim_estr, pontas_e, T, (cKDTree(tpos), tcor), niv)
    print('pontas de estrada afinadas', len(pontas_e), [(tuple(np.round(p[0], 1)), 'casa' if cs else '') for p, _, cs in pontas_e], 'vértices', nv)

    # ---------- pedras: formações e neve
    rochas = [c for c in comps if c['cat'] == 'vegetacao' and c['mat'] in ('m_rocha', 'm_rocha2')]
    mat_neve = g.material('m_neve')
    rochas.sort(key=lambda c: -(c['mx'] - c['mn'])[[0, 2]].max())
    usado = set()
    forms = 0
    novas_pos = []
    for i, c in enumerate(rochas):
        if i in usado:
            continue
        usado.add(i)
        cxr, czr = (c['mn'][0] + c['mx'][0]) / 2, (c['mn'][2] + c['mx'][2]) / 2
        rm = max(c['mx'][0] - c['mn'][0], c['mx'][2] - c['mn'][2]) / 2
        sat = []
        for j, d in enumerate(rochas):
            if j in usado or len(sat) >= 3:
                continue
            dx, dz = (d['mn'][0] + d['mx'][0]) / 2 - cxr, (d['mn'][2] + d['mx'][2]) / 2 - czr
            if np.hypot(dx, dz) < 16:
                usado.add(j)
                sat.append((d, dx, dz))
        novas_pos.append((c, cxr, czr, 1.0, None))
        for d, dx, dz in sat:
            esc = rng.uniform(0.55, 0.9)
            rs = max(d['mx'][0] - d['mn'][0], d['mx'][2] - d['mn'][2]) / 2 * esc
            ang = np.arctan2(dz, dx) + rng.uniform(-.4, .4)
            dist = 0.8 * (rm + rs)
            novas_pos.append((d, cxr + np.cos(ang) * dist, czr + np.sin(ang) * dist, esc, ang))
        forms += 1
    alts_neve = 0
    for c, nx, nz, esc, ang in novas_pos:
        ox, oz = (c['mn'][0] + c['mx'][0]) / 2, (c['mn'][2] + c['mx'][2]) / 2
        if any(ponto_em_rect(nx, nz, r, 3.0) or ponto_em_rect(ox, oz, r, 3.0) for r in casas):
            nx, nz, esc, ang = ox, oz, 1.0, None  # perto de casa: só assenta
        rr = max(c['mx'][0] - c['mn'][0], c['mx'][2] - c['mn'][2]) / 2 * esc * 0.8
        amostra = [float(T.h(nx + np.cos(a) * rr, nz + np.sin(a) * rr)) for a in np.linspace(0, 2 * np.pi, 8, endpoint=False)] + [float(T.h(nx, nz))]
        alt = (c['mx'][1] - c['mn'][1]) * esc
        base = min(amostra) - 0.15 * alt
        transformar(c, ox, oz, esc=esc, ang=(ang or rng.uniform(0, 6.28)) if esc != 1.0 else 0.0, dx=nx - ox, dz=nz - oz, dy=base - c['mn'][1], y_base=c['mn'][1])
        # capa de neve nas pedras altas
        c['mn'] = c['e']['p']['pos'][c['vs']].min(0)
        c['mx'] = c['e']['p']['pos'][c['vs']].max(0)
        if c['mx'][1] > 18.0:
            pn = capa_neve(c, mat_neve, T)
            if pn is not None:
                novas[c['e']['mi']].append(pn)
                alts_neve += 1
    print('formações de pedras', forms, 'pedras', len(rochas), 'com neve', alts_neve)

    rem.aplicar()
    for mi, ps in novas.items():
        for p in ps:
            if g.meshes[mi][0]['uv'] is None:
                p['uv'] = None
            g.meshes[mi].append(p)

    # ---------- nós: natal e spawns
    N = g.J['nodes']
    raiz = g.J['scenes'][0]['nodes'][3]
    for ci in list(N[raiz].get('children', [])):
        if N[ci].get('name') == 'natal':
            N[raiz]['children'].remove(ci)
    g.novo_no(raiz, 'natal', extras=dict(tipo='natal', **natal))
    # presentes em anel e pedras mexidas: bounding das casas para o jogo
    postes = []
    for c in comps:
        if c['mat'] == 'm_luz' and c['cat'] == 'detalhes' and c['tri'].size and not (abs((c['mn'][0] + c['mx'][0]) / 2 - cx) < 1.5 and abs((c['mn'][2] + c['mx'][2]) / 2 - cz) < 1.5):
            postes.append([round(float((c['mn'][0] + c['mx'][0]) / 2), 2), round(float((c['mn'][1] + c['mx'][1]) / 2), 2), round(float((c['mn'][2] + c['mx'][2]) / 2), 2)])
    g.novo_no(raiz, 'postes_luz', extras=dict(tipo='postes', pos=postes))
    for c in comps:
        if c['mat'] == 'm_luz' and c['cat'] == 'estruturas':
            g.novo_no(raiz, 'farol', extras=dict(tipo='farol', x=round(float((c['mn'][0] + c['mx'][0]) / 2), 2), y=round(float((c['mn'][1] + c['mx'][1]) / 2), 2), z=round(float((c['mn'][2] + c['mx'][2]) / 2), 2)))
    print('postes', len(postes))
    g.novo_no(raiz, 'pegadas_casas', extras=dict(tipo='pegadas', casas=[[round(float(v), 2) for v in r] for r in casas]))
    spw = []
    for ci in N[raiz].get('children', []):
        n = N[ci]
        if n.get('extras', {}).get('tipo') == 'spawn_veiculo_barco':
            spw.append(n)
    piers = [G for G in grupos if G['mats'].get('m_madeira_escura', 0) >= 150 and G['mn'][1] < -2 and (G['mx'] - G['mn'])[[0, 2]].max() > 10]
    for n in spw:
        x, _, z = n['translation']
        melhor = None
        for rd in np.arange(0, 30, 1.0):
            for a in np.linspace(0, 2 * np.pi, 24, endpoint=False):
                px, pz = x + np.cos(a) * rd, z + np.sin(a) * rd
                if any(P['mn'][0] - 3.5 < px < P['mx'][0] + 3.5 and P['mn'][2] - 3.5 < pz < P['mx'][2] + 3.5 for P in piers):
                    continue
                prof = [float(T.h(px + dx, pz + dz)) for dx in (-4, 0, 4) for dz in (-4, 0, 4)]
                if max(prof) < -1.6:
                    melhor = (px, pz)
                    break
            if melhor:
                break
        if melhor:
            n['translation'] = [float(melhor[0]), 0.0, float(melhor[1])]
        print('spawn barco', n['name'], 'de', (round(x, 1), round(z, 1)), '->', None if not melhor else tuple(round(v, 1) for v in melhor))

    tam = g.salvar(dst_glb)
    print('GLB gravado', dst_glb, tam)
    # recarrega o GLB já corrigido e gera o .bin a partir dele
    g2, pr2 = carregar(dst_glb)
    T2 = Terreno(pr2)
    bake(g2, pr2, T2, dst_bin)


# ---------------------------------------------------------------- .bin
def bake(g, pr, T, destino):
    N = NG
    # 1) camadas de superfície (acima do terreno)
    cel = []
    ys = []
    paredes_c, paredes_y = [], []
    rocha_c, rocha_y = [], []
    for e in pr:
        if e['cat'] in ('terreno_lod0', 'terreno_lod1', 'grama'):
            continue
        mat = e['mat']
        P = e['p']['pos'].astype(np.float64)
        I = e['p']['idx'].reshape(-1, 3)
        if len(I) == 0:
            continue
        ny = tri_nor_y(P, I)
        andavel = e['cat'] in ('estruturas', 'detalhes') and mat not in ('m_vidro', 'm_luz', 'm_vidro_apagado') and not mat.startswith('m_telhado')
        bloq = mat not in SEM_BLOQUEIO or (e['cat'] == 'vegetacao' and mat == 'm_tronco')
        if e['cat'] == 'vegetacao' and mat not in ('m_tronco', 'm_rocha', 'm_rocha2'):
            bloq = False
        rocha = e['cat'] == 'vegetacao' and mat in ('m_rocha', 'm_rocha2')
        for t, n_y in zip(I, ny):
            Tt = P[t]
            if rocha:   # pedra: qualquer parte acima do chão bloqueia (topo e lados), com 1 célula de folga
                s = amostras(Tt, 0.2)
                ci = np.floor((s[:, 0] - X0) / CEL).astype(int)
                cj = np.floor((s[:, 2] - Z0) / CEL).astype(int)
                ok = (ci >= 1) & (ci < N - 1) & (cj >= 1) & (cj < N - 1)
                rocha_c.append(cj[ok] * N + ci[ok])
                rocha_y.append(s[ok, 1])
                continue
            if andavel and n_y > 0.6 and not mat.startswith('m_presente'):
                r = raster_tri(Tt)
                if r is not None:
                    cel.append(r[0])
                    ys.append(r[1])
            if bloq and abs(n_y) < 0.75:
                s = amostras(Tt)
                ci = np.floor((s[:, 0] - X0) / CEL).astype(int)
                cj = np.floor((s[:, 2] - Z0) / CEL).astype(int)
                ok = (ci >= 0) & (ci < N) & (cj >= 0) & (cj < N)
                paredes_c.append(cj[ok] * N + ci[ok])
                paredes_y.append(s[ok, 1])
    cel = np.concatenate(cel) if cel else np.zeros(0, int)
    ys = np.concatenate(ys) if ys else np.zeros(0)
    ordem = np.lexsort((ys, cel))
    cel, ys = cel[ordem], ys[ordem]
    G = T.G.astype(np.float64).reshape(-1)
    # camadas por célula (até 4 acima do terreno), só as que ficam entre -0,3 e 10 m acima do terreno
    K = 4
    L = np.full((K, N * N), np.nan)
    util = (ys - G[cel] > -0.05) & (ys - G[cel] < 10.0)
    # dentro das casas só vale o piso térreo (sem forros/andares de cima: o motor tem uma altura por célula)
    casas = [n for n in g.J['nodes'] if n.get('name') == 'pegadas_casas'][0]['extras']['casas']
    dentro = np.zeros((N, N), bool)
    for r in casas:
        i0, i1 = int((r[0] - 0.3 - X0) / CEL), int((r[2] + 0.3 - X0) / CEL) + 1
        j0, j1 = int((r[1] - 0.3 - Z0) / CEL), int((r[3] + 0.3 - Z0) / CEL) + 1
        dentro[j0:j1, i0:i1] = True
    dentro = dentro.reshape(-1)
    util &= ~(dentro[cel] & (ys - G[cel] > 1.0))
    cel, ys = cel[util], ys[util]
    if len(cel):
        novo = np.r_[True, cel[1:] != cel[:-1]]
        idx_grupo = np.cumsum(novo) - 1
        inicio = np.nonzero(novo)[0]
        pos_no_grupo = np.arange(len(cel)) - inicio[idx_grupo]
        # dentro de uma célula, funde alturas a menos de 4 cm
        manter = np.ones(len(cel), bool)
        manter[1:] = ~((cel[1:] == cel[:-1]) & (np.abs(ys[1:] - ys[:-1]) < 0.04))
        cel, ys = cel[manter], ys[manter]
        novo = np.r_[True, cel[1:] != cel[:-1]]
        idx_grupo = np.cumsum(novo) - 1
        inicio = np.nonzero(novo)[0]
        pos_no_grupo = np.arange(len(cel)) - inicio[idx_grupo]
        ok = pos_no_grupo < K
        L[pos_no_grupo[ok], cel[ok]] = ys[ok]
    L = L.reshape(K, N, N)
    H = G.reshape(N, N).copy()  # alturas aceitas (começa no terreno)
    # 2) crescimento por vizinhança: camada aceita se algum vizinho aceito está a no máximo STEP de diferença
    for _ in range(400):
        mudou = False
        Hp = np.pad(H, 1, constant_values=np.nan)
        viz = [Hp[1:-1, :-2], Hp[1:-1, 2:], Hp[:-2, 1:-1], Hp[2:, 1:-1]]
        novoH = H.copy()
        for k in range(K):
            c = L[k]
            alc = np.zeros((N, N), bool)
            for v in viz:
                alc |= np.abs(v - c) <= STEP
            sel = alc & (c > novoH + 1e-4)
            if sel.any():
                novoH[sel] = c[sel]
                mudou = True
        # outros vizinhos podem ter ficado acima: o terreno também só vale se alcançável do vizinho (mantém)
        H = novoH
        if not mudou:
            break
    print('crescimento de alturas concluído')
    # 3) bloqueio
    B = np.zeros(N * N, bool)
    TOPO = np.zeros(N * N)
    if paredes_c:
        pc = np.concatenate(paredes_c)
        py = np.concatenate(paredes_y)
        Hf = H.reshape(-1)
        rel = py - Hf[pc]
        B[pc[(rel > JANELA[0]) & (rel < JANELA[1])]] = True
        sel_t = rel > JANELA[0]
        np.maximum.at(TOPO, pc[sel_t], rel[sel_t])      # altura do topo da parede em cada célula (tiros passam por cima de coisas baixas)
    if rocha_c:
        rc = np.concatenate(rocha_c)
        ry = np.concatenate(rocha_y)
        Hf = H.reshape(-1)
        # (v66) pedra: bloqueia só onde ela passa de um degrau (0,5 m) acima do chão e SEM folga extra (antes: 0,2 m + 1 célula em volta = parede invisível de ~0,5 m)
        relr = ry - Hf[rc]
        sel = np.unique(rc[relr > STEP])
        Br = np.zeros(N * N, bool)
        Br[sel] = True
        np.maximum.at(TOPO, rc[relr > STEP], relr[relr > STEP])
        D = Br.reshape(N, N)
        B = B.reshape(N, N) | D
        print('células de pedra bloqueadas', int(D.sum()))
    B = B.reshape(N, N)
    # árvore de Natal: a base da folhagem encosta no chão, então bloqueia um disco em volta do tronco
    nt = [n for n in g.J['nodes'] if n.get('name') == 'natal']
    if nt:
        ex = nt[0]['extras']
        ii, jj = np.meshgrid(np.arange(N), np.arange(N))
        d = np.hypot(X0 + (ii + .5) * CEL - ex['cx'], Z0 + (jj + .5) * CEL - ex['cz'])
        B |= d < 1.3
        TOPO.reshape(N, N)[d < 1.3] = 14.0
    # 4) grava
    h16 = np.clip(np.round(H * 50), -32000, 32000).astype('<i2')
    bits = np.packbits(B.reshape(-1).astype(np.uint8), bitorder='little')
    topo8 = np.where(B.reshape(-1), np.clip(np.round(TOPO / 0.05), 1, 255), 0).astype(np.uint8)   # altura do bloqueio em passos de 5 cm (1..255 = até 12,75 m)
    with open(destino, 'wb') as f:
        f.write(b'CBM2')
        f.write(struct.pack('<ffH', X0, Z0, N))
        f.write(h16.tobytes())
        f.write(bits.tobytes())
        f.write(topo8.tobytes())   # (v66) depois dos bits: leitores antigos ignoram
    print('bin gravado', destino, 'bloqueadas', int(B.sum()), 'de', N * N)
    if os.environ.get('CAOS_DEBUG'):
        np.save(destino + '.H.npy', H.astype(np.float32))
        np.save(destino + '.B.npy', B)


if __name__ == '__main__':
    if len(sys.argv) != 4:
        print(__doc__)
        sys.exit(1)
    main(*sys.argv[1:])
