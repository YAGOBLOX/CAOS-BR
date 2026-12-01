"""CAOS BR FPS · leitura e gravação de GLB (só numpy, sem rede).
Usado por corrigir_mapa.py. Carrega o GLB, decodifica cada malha em arrays numpy, deixa editar (apagar/mover/recortar triângulos,
criar malhas e nós novos) e regrava o arquivo inteiro (acessores novos, texturas copiadas do original).

  g=GLB('entrada.glb')          g.J = json do glTF · g.meshes[i] = lista de primitivas {'mat','pos','nor','col','uv','idx'}
  g.salvar('saida.glb')
Todas as primitivas do mapa são float32 (POSITION/NORMAL vec3, COLOR_0 vec4, TEXCOORD_0 vec2) com índices uint16, modo triângulos.
"""
import json, struct
import numpy as np

CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
ATTR = (('POSITION', 'pos'), ('NORMAL', 'nor'), ('COLOR_0', 'col'), ('TEXCOORD_0', 'uv'))


class GLB:
    def __init__(self, caminho):
        b = open(caminho, 'rb').read()
        o = 12
        self.J = None
        self.BIN = b''
        while o < len(b):
            cl, ct = struct.unpack('<II', b[o:o + 8])
            d = b[o + 8:o + 8 + cl]
            if ct == 0x4E4F534A:
                self.J = json.loads(d)
            elif ct == 0x004E4942:
                self.BIN = d
            o += 8 + cl
        J = self.J
        self.matnome = [m.get('name') for m in J['materials']]
        self.meshes = []
        for m in J['meshes']:
            prims = []
            for p in m['primitives']:
                d = {'mat': p.get('material')}
                for nome, k in ATTR:
                    d[k] = self._acc(p['attributes'][nome]) if nome in p['attributes'] else None
                d['idx'] = self._acc(p['indices']).reshape(-1).astype(np.int64)
                prims.append(d)
            self.meshes.append(prims)
        # imagens (texturas): guardadas como bytes para regravar
        self.imagens = []
        for im in J.get('images', []):
            bv = J['bufferViews'][im['bufferView']]
            o0 = bv.get('byteOffset', 0)
            self.imagens.append(bytes(self.BIN[o0:o0 + bv['byteLength']]))

    def _acc(self, i):
        a = self.J['accessors'][i]
        bv = self.J['bufferViews'][a['bufferView']]
        dt = CT[a['componentType']]
        n = NC[a['type']]
        off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        return np.frombuffer(self.BIN, dtype=dt, count=a['count'] * n, offset=off).reshape(a['count'], n).copy()

    # ---------- hierarquia ----------
    def nos(self):
        return self.J['nodes']

    def novo_no(self, pai, nome, malha=None, extras=None, translation=None):
        N = self.J['nodes']
        n = {'name': nome}
        if malha is not None:
            n['mesh'] = malha
        if extras:
            n['extras'] = extras
        if translation:
            n['translation'] = [float(x) for x in translation]
        N.append(n)
        i = len(N) - 1
        if pai is not None:
            N[pai].setdefault('children', []).append(i)
        return i

    def nova_malha(self, prims, nome=None):
        self.meshes.append(prims)
        m = {'primitives': [{} for _ in prims]}
        if nome:
            m['name'] = nome
        self.J['meshes'].append(m)
        return len(self.meshes) - 1

    def material(self, nome):
        return self.matnome.index(nome)

    # ---------- gravação ----------
    def salvar(self, caminho):
        J = self.J
        out = bytearray()
        bvs, accs = [], []

        def alinha():
            while len(out) % 4:
                out.append(0)

        def add_bv(data, alvo=None):
            alinha()
            o = len(out)
            out.extend(data)
            bv = {'buffer': 0, 'byteOffset': o, 'byteLength': len(data)}
            if alvo:
                bv['target'] = alvo
            bvs.append(bv)
            return len(bvs) - 1

        def add_acc(arr, tipo, comp, alvo, minmax=False):
            bv = add_bv(arr.tobytes(), alvo)
            a = {'bufferView': bv, 'componentType': comp, 'count': int(arr.shape[0]), 'type': tipo}
            if minmax:
                a['min'] = [float(x) for x in arr.min(0)]
                a['max'] = [float(x) for x in arr.max(0)]
            accs.append(a)
            return len(accs) - 1

        for mi, prims in enumerate(self.meshes):
            ps = []
            for p in prims:
                if p['idx'] is None or len(p['idx']) == 0:
                    continue
                at = {}
                v = np.ascontiguousarray(p['pos'], dtype=np.float32)
                at['POSITION'] = add_acc(v, 'VEC3', 5126, 34962, True)
                if p['nor'] is not None:
                    at['NORMAL'] = add_acc(np.ascontiguousarray(p['nor'], dtype=np.float32), 'VEC3', 5126, 34962)
                if p['col'] is not None:
                    at['COLOR_0'] = add_acc(np.ascontiguousarray(p['col'], dtype=np.float32), 'VEC4', 5126, 34962)
                if p['uv'] is not None:
                    at['TEXCOORD_0'] = add_acc(np.ascontiguousarray(p['uv'], dtype=np.float32), 'VEC2', 5126, 34962)
                assert v.shape[0] < 65536, 'primitiva com mais de 65535 vértices'
                ix = add_acc(np.ascontiguousarray(p['idx'], dtype=np.uint16).reshape(-1, 1), 'SCALAR', 5123, 34963)
                q = {'attributes': at, 'indices': ix, 'mode': 4}
                if p['mat'] is not None:
                    q['material'] = int(p['mat'])
                ps.append(q)
            J['meshes'][mi]['primitives'] = ps
        # imagens
        for k, im in enumerate(J.get('images', [])):
            im['bufferView'] = add_bv(self.imagens[k])
        J['accessors'] = accs
        J['bufferViews'] = bvs
        alinha()
        J['buffers'] = [{'byteLength': len(out)}]
        js = json.dumps(J, separators=(',', ':')).encode()
        while len(js) % 4:
            js += b' '
        total = 12 + 8 + len(js) + 8 + len(out)
        with open(caminho, 'wb') as f:
            f.write(struct.pack('<III', 0x46546C67, 2, total))
            f.write(struct.pack('<II', len(js), 0x4E4F534A))
            f.write(js)
            f.write(struct.pack('<II', len(out), 0x004E4942))
            f.write(bytes(out))
        return total


# ---------- utilidades de malha ----------
def soldar(prim):
    """Remove vértices que nenhum triângulo usa e renumera os índices."""
    idx = prim['idx']
    usados, inv = np.unique(idx, return_inverse=True)
    for k in ('pos', 'nor', 'col', 'uv'):
        if prim[k] is not None:
            prim[k] = prim[k][usados]
    prim['idx'] = inv.astype(np.int64)
    return prim


def tris(prim):
    return prim['idx'].reshape(-1, 3)


def manter_tris(prim, mascara):
    """Mantém só os triângulos em que mascara é True (e limpa vértices soltos)."""
    t = tris(prim)[mascara]
    prim['idx'] = t.reshape(-1).astype(np.int64)
    return soldar(prim) if len(t) else prim


def anexar(prim, pos, nor, col, uv, idx):
    """Acrescenta geometria nova (idx relativo aos vértices novos) a uma primitiva existente."""
    n0 = prim['pos'].shape[0]
    prim['pos'] = np.vstack([prim['pos'], pos])
    prim['nor'] = np.vstack([prim['nor'], nor]) if prim['nor'] is not None else None
    prim['col'] = np.vstack([prim['col'], col]) if prim['col'] is not None else None
    if prim['uv'] is not None:
        prim['uv'] = np.vstack([prim['uv'], uv if uv is not None else np.zeros((len(pos), 2), np.float32)])
    prim['idx'] = np.concatenate([prim['idx'], np.asarray(idx, dtype=np.int64).reshape(-1) + n0])


def prim_vazia(mat, com_uv=False):
    return {'mat': mat, 'pos': np.zeros((0, 3), np.float32), 'nor': np.zeros((0, 3), np.float32),
            'col': np.zeros((0, 4), np.float32), 'uv': np.zeros((0, 2), np.float32) if com_uv else None,
            'idx': np.zeros(0, np.int64)}


def recortar_fora_retangulo(prim, x0, x1, z0, z1):
    """Recorta os triângulos pelo retângulo [x0,x1]x[z0,z1] (plano XZ) e DESCARTA a parte de dentro.
    Atributos (posição, normal, cor, uv) são interpolados nos cortes. Devolve (prim_nova, quantos_triangulos_tocados)."""
    A = [prim['pos'], prim['nor'], prim['col'], prim['uv']]
    cols = [(k, a.shape[1]) for k, a in zip('pnct', A) if a is not None]
    V = np.hstack([a for a in A if a is not None]).astype(np.float64)
    T = tris(prim)
    saida = []
    tocados = 0

    def corta(poli, eixo, valor, lado):  # lado +1 mantém eixo>=valor ; -1 mantém eixo<=valor
        r = []
        n = len(poli)
        for i in range(n):
            a, b = poli[i], poli[(i + 1) % n]
            da, db = (a[eixo] - valor) * lado, (b[eixo] - valor) * lado
            if da >= 0:
                r.append(a)
            if (da >= 0) != (db >= 0):
                t = da / (da - db)
                r.append(a + (b - a) * t)
        return r

    cx_i, cz_i = 0, 2
    for t in T:
        p = [V[t[0]], V[t[1]], V[t[2]]]
        xs = [q[cx_i] for q in p]
        zs = [q[cz_i] for q in p]
        if max(xs) <= x0 or min(xs) >= x1 or max(zs) <= z0 or min(zs) >= z1:
            saida.append(p)  # inteiro fora
            continue
        tocados += 1
        resto = p
        for eixo, valor, lado in ((cx_i, x0, -1), (cx_i, x1, +1), (cz_i, z0, -1), (cz_i, z1, +1)):
            # parte "do lado de fora" desse semiplano (oposto ao dentro)
            fora = corta(resto, eixo, valor, -lado) if lado == +1 else corta(resto, eixo, valor, -lado)
            # corta() com lado=-lado mantém o lado de fora; o que sobra dentro continua
            if len(fora) >= 3 and _area(fora) > 1e-6:
                saida.append(fora)
            resto = corta(resto, eixo, valor, lado)
            if len(resto) < 3:
                break
    # monta nova primitiva (fan)
    pos = []
    for poli in saida:
        if len(poli) == 3:
            pos.append(poli)
        else:
            for i in range(1, len(poli) - 1):
                pos.append([poli[0], poli[i], poli[i + 1]])
    if not pos:
        nova = dict(prim)
        for k in ('pos', 'nor', 'col', 'uv'):
            if nova[k] is not None:
                nova[k] = nova[k][:0]
        nova['idx'] = np.zeros(0, np.int64)
        return nova, tocados
    M = np.array(pos).reshape(-1, V.shape[1])
    nova = {'mat': prim['mat'], 'idx': np.arange(len(M), dtype=np.int64)}
    o = 0
    por = {'p': 'pos', 'n': 'nor', 'c': 'col', 't': 'uv'}
    for k in 'pnct':
        d = dict(cols).get(k)
        if d is None:
            nova[por[k]] = None
            continue
        nova[por[k]] = M[:, o:o + d].astype(np.float32)
        o += d
    if nova['nor'] is not None:
        l = np.linalg.norm(nova['nor'], axis=1, keepdims=True)
        nova['nor'] = (nova['nor'] / np.maximum(l, 1e-9)).astype(np.float32)
    return nova, tocados


def _area(poli):
    a = 0.0
    n = len(poli)
    for i in range(n):
        p, q = poli[i], poli[(i + 1) % n]
        a += p[0] * q[2] - q[0] * p[2]
    return abs(a) * .5
