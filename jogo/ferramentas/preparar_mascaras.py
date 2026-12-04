#!/usr/bin/env python3
"""CAOS BR FPS · prepara as MÁSCARAS do dono (GLB estático com COR POR VÉRTICE, sem textura, já no referencial do Yago) para o jogo.

Uso:  python3 preparar_mascaras.py origem_yago.glb pasta_saida pasta_com_glbs [mais pastas...]
      (origem_yago.glb = o mesmo yagoyago_leve_20k.glb usado em preparar_personagem.py / preparar_roupas.py)
Acrescenta em pasta_saida/roupas.json (índice das roupas; as peças que já existem ficam) e grava <id>.bin de cada máscara (id = 'mascara_' + nome do arquivo).
Mesmo esquema das roupas (veja preparar_roupas.py): pesos de pele do corpo (a máscara acompanha a cabeça/pescoço) e lista dos triângulos do CORPO que ela cobre
(o jogo os esconde ao vestir, para a pele do rosto não vazar por baixo). Diferenças: não há .jpg; as cores vêm de COLOR_0 e os primitivos (várias
tintas/metais) são juntados numa malha só; 'm' (metálico médio) e 'r' (rugosidade média) do índice viram o brilho do material no jogo.
Formato do .bin (n vértices, nt triângulos, nh triângulos do corpo ocultos), little-endian:
  pos f32[n*3] · nor i8[n*4] · uv f32[n*2] (zeros) · pele u8[n*4] · peso u8[n*4] · indices u16[nt*3] · oculta u16[nh] · cor u8[n*3]"""
import glob, json, os, struct, sys
import numpy as np
import preparar_personagem as pp
import preparar_roupas as pr


def ler(f):
    d = open(f, 'rb').read(); L = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + L]); b = d[20 + L + 8:]
    bv = j['bufferViews']
    def acc(i, n, dt):
        a = j['accessors'][i]; v = bv[a['bufferView']]
        return np.frombuffer(b, dt, a['count'] * n, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n)
    Ps, Ns, Cs, Is, ms, rs, w, base = [], [], [], [], 0.0, 0.0, 0, 0
    for pm in j['meshes'][0]['primitives']:
        at = pm['attributes']; P = acc(at['POSITION'], 3, '<f4').astype(float); N = acc(at['NORMAL'], 3, '<f4').astype(float)
        ca = j['accessors'][at['COLOR_0']]; nc = 3 if ca['type'] == 'VEC3' else 4
        C = acc(at['COLOR_0'], nc, '<u1' if ca['componentType'] == 5121 else '<f4')
        C = C[:, :3] if ca['componentType'] == 5121 else np.round(C[:, :3] * 255)
        ic = j['accessors'][pm['indices']]['componentType']
        I = acc(pm['indices'], 1, '<u4' if ic == 5125 else '<u2').reshape(-1).astype(np.int64)
        mt = j['materials'][pm['material']]['pbrMetallicRoughness']; nt = len(I) // 3
        ms += mt.get('metallicFactor', 0) * nt; rs += mt.get('roughnessFactor', .5) * nt; w += nt
        Ps.append(P); Ns.append(N); Cs.append(C.astype(np.uint8)); Is.append(I + base); base += len(P)
    nome = j['nodes'][0].get('name', '')
    return np.vstack(Ps), np.vstack(Ns), np.vstack(Cs), np.concatenate(Is), ms / max(w, 1), rs / max(w, 1), nome


def main(origem, saida, pastas):
    os.makedirs(saida, exist_ok=True)
    BP, _, _, BI, _, _ = pp.ler_glb(origem); BT = BI.reshape(-1, 3)
    ixf = os.path.join(saida, 'roupas.json'); ix = json.load(open(ixf)) if os.path.exists(ixf) else {'corpo_nt': int(len(BT)), 'pecas': {}}
    for pasta in pastas:
        for f in sorted(glob.glob(os.path.join(pasta, '*.glb'))):
            stem = os.path.splitext(os.path.basename(f))[0]; id = 'mascara_' + stem
            P, N, C, I, met, rug, nome = ler(f)
            top, Wt = pp.pesos_pele(P, I)
            q = np.round(Wt * 255).astype(int); q[np.arange(len(q)), np.argmax(q, 1)] += 255 - q.sum(1)
            lo, hi = P.min(0) - .06, P.max(0) + .06                              # só os vértices do corpo perto da máscara (acelera)
            perto = np.nonzero(((BP > lo) & (BP < hi)).all(1))[0]; cob = np.zeros(len(BP), bool)
            if len(perto): cob[perto] = pr.cobertos(BP[perto], pr.amostras(P, I))
            oculta = np.nonzero(cob[BT].all(1))[0]
            Vh = pp.h(P); Nh = np.stack([N[:, 2], N[:, 1], -N[:, 0]], 1); Nh /= np.maximum(np.linalg.norm(Nh, axis=1, keepdims=True), 1e-9)
            n8 = np.zeros((len(P), 4), np.int8); n8[:, :3] = np.round(Nh * 127)
            blob = b''.join([Vh.astype('<f4').tobytes(), n8.tobytes(), np.zeros((len(P), 2), '<f4').tobytes(), top.astype(np.uint8).tobytes(), q.astype(np.uint8).tobytes(),
                             I.astype('<u2').tobytes(), oculta.astype('<u2').tobytes(), C.astype(np.uint8).tobytes()])
            open(os.path.join(saida, id + '.bin'), 'wb').write(blob)
            ix['pecas'][id] = {'slot': 'mascaras', 'nome': nome.upper(), 'n': len(P), 'nt': len(I) // 3, 'nh': int(len(oculta)), 'cor': 1, 'm': round(met, 2), 'r': round(rug, 2)}
            print(id.ljust(42), 'vért', len(P), 'tris', len(I) // 3, 'corpo oculto', len(oculta), 'bin', len(blob) // 1024, 'KB', flush=True)
    json.dump(ix, open(ixf, 'w'), ensure_ascii=False, separators=(',', ':'))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3:])
