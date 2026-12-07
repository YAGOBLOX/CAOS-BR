#!/usr/bin/env python3
"""CAOS BR FPS · prepara as armas do ARSENAL (pacote do dono, 50 GLB) para o jogo (v85).
Uso (de dentro de jogo/):  python3 ferramentas/preparar_armas.py PASTA_ARSENAL modelos/armas ferramentas/armas_medidas.json
Cada GLB original tem ~180 peças soltas (+ animações, que o jogo não usa). Aqui a arma é ASSADA na pose de repouso:
 - aplica a hierarquia de nós (posição/rotação/escala), descarta o cartucho de molde (Cartridge_Template) e nós sem malha;
 - junta tudo em 1 malha por material (≈8 malhas por arma em vez de ≈180: muito menos chamadas de desenho);
 - cores dos materiais em sRGB (o jogo desenha em espaço linear: sem isso o preto virava breu);
 - grava um GLB leve (posição + normal + índice) e as MEDIDAS (caixa, mão, boca do cano) em JSON para gerar GUNGLB/WP.
Frente da arma = +X, cima = +Y, origem na traseira (convenção do pacote)."""
import sys, os, json, struct, glob
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__))))
from glbio import GLB

SKIP = ('Cartridge_Template',)


def quat_mat(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 0],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 0],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y), 0],
                     [0, 0, 0, 1]])


def local(n):
    if 'matrix' in n:
        return np.array(n['matrix'], dtype=float).reshape(4, 4).T
    T = np.eye(4); T[:3, 3] = n.get('translation', [0, 0, 0])
    R = quat_mat(n.get('rotation', [0, 0, 0, 1]))
    S = np.diag(list(n.get('scale', [1, 1, 1])) + [1])
    return T @ R @ S


def srgb(c):
    return [float(min(1, max(0, v)) ** (1 / 2.2)) for v in c[:3]] + [1.0]


def assar(caminho):
    g = GLB(caminho)
    N = g.J['nodes']
    por_mat = {}
    pontos = {}

    def anda(i, M):
        n = N[i]
        if n.get('name') in SKIP:
            return
        W = M @ local(n)
        nm = n.get('name', '')
        if nm in ('Muzzle', 'HandAttach_R', 'HandAttach_L', 'Sight_Node', 'MagSocket', 'EjectionPort_Node'):
            pontos[nm] = (W @ np.array([0, 0, 0, 1.0]))[:3].tolist()
        if 'mesh' in n:
            for p in g.meshes[n['mesh']]:
                pos = np.c_[p['pos'].astype(float), np.ones(len(p['pos']))] @ W.T
                A = np.linalg.inv(W[:3, :3]).T
                nor = (p['nor'].astype(float) @ A.T) if p['nor'] is not None else np.zeros((len(pos), 3))
                l = np.linalg.norm(nor, axis=1, keepdims=True); l[l == 0] = 1
                d = por_mat.setdefault(p['mat'] if p['mat'] is not None else 0, [[], [], []])
                base = sum(len(x) for x in d[0])
                d[0].append(pos[:, :3]); d[1].append(nor / l); d[2].append(p['idx'].reshape(-1) + base)
        for c in n.get('children', []):
            anda(c, W)

    for r in g.J['scenes'][0]['nodes']:
        anda(r, np.eye(4))
    prims = []
    for mi, (P, Nn, I) in sorted(por_mat.items()):
        prims.append((mi, np.concatenate(P).astype(np.float32), np.concatenate(Nn).astype(np.float32), np.concatenate(I).astype(np.uint32)))
    mats = [g.J['materials'][mi]['pbrMetallicRoughness']['baseColorFactor'] for mi, *_ in prims]
    return prims, mats, pontos


def gravar(caminho, prims, mats):
    out = bytearray(); bvs = []; accs = []; ps = []; materiais = []

    def al():
        while len(out) % 4: out.append(0)

    def acc(arr, tipo, comp, alvo, mm=False):
        al(); o = len(out); out.extend(arr.tobytes())
        bvs.append({'buffer': 0, 'byteOffset': o, 'byteLength': arr.nbytes, 'target': alvo})
        a = {'bufferView': len(bvs) - 1, 'componentType': comp, 'count': int(arr.shape[0]), 'type': tipo}
        if mm:
            a['min'] = [float(x) for x in arr.min(0)]; a['max'] = [float(x) for x in arr.max(0)]
        accs.append(a); return len(accs) - 1

    for k, (mi, pos, nor, idx) in enumerate(prims):
        assert len(pos) < 65536
        at = {'POSITION': acc(pos, 'VEC3', 5126, 34962, True), 'NORMAL': acc(nor, 'VEC3', 5126, 34962)}
        ix = acc(idx.astype(np.uint16).reshape(-1, 1), 'SCALAR', 5123, 34963)
        ps.append({'attributes': at, 'indices': ix, 'mode': 4, 'material': k})
        materiais.append({'pbrMetallicRoughness': {'baseColorFactor': srgb(mats[k]), 'metallicFactor': 0, 'roughnessFactor': 1}, 'doubleSided': True})
    al()
    J = {'asset': {'version': '2.0', 'generator': 'preparar_armas.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'name': 'arma', 'mesh': 0}],
         'meshes': [{'primitives': ps}], 'materials': materiais, 'accessors': accs, 'bufferViews': bvs, 'buffers': [{'byteLength': len(out)}]}
    js = json.dumps(J, separators=(',', ':')).encode()
    while len(js) % 4: js += b' '
    with open(caminho, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(out)))
        f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack('<II', len(out), 0x004E4942)); f.write(bytes(out))


def main():
    ori, dst, med = sys.argv[1], sys.argv[2], sys.argv[3]
    os.makedirs(dst, exist_ok=True)
    res = {}
    for f in sorted(glob.glob(os.path.join(ori, 'modelos', '*.glb'))):
        nome = os.path.basename(f)[:-4]
        prims, mats, pontos = assar(f)
        allp = np.concatenate([p[1] for p in prims])
        mn, mx = allp.min(0), allp.max(0)
        gravar(os.path.join(dst, '_' + nome + '.glb'), prims, mats)
        res[nome] = {'min': mn.tolist(), 'max': mx.tolist(), 'pontos': pontos, 'tris': int(sum(len(p[3]) for p in prims) // 3), 'malhas': len(prims)}
        print(nome, 'malhas', len(prims), 'tri', res[nome]['tris'], 'tam', round(float(mx[0] - mn[0]), 3))
    json.dump(res, open(med, 'w'), indent=1)


if __name__ == '__main__':
    main()
