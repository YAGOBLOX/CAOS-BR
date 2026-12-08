"""CAOS BR FPS · v80: tira do GLB do mapa a vegetação/pedra solta que ficou DENTRO das casas (grama, arbusto, folhas, tronco, pinheiro, rochas).
Uso: python3 ferramentas/limpar_casas.py modelos/mapas/ranqueado.glb  (edita o arquivo no lugar; pode rodar de novo sem efeito colateral).
Usa os retângulos do nó `pegadas_casas` do próprio GLB (interior encolhido PAD m). NÃO mexe na colisão (.bin) nem na geometria da casa."""
import sys, numpy as np
sys.path.insert(0, __file__.rsplit('/', 1)[0] or '.')
from glbio import GLB, manter_tris, tris
MAT = {'m_grama', 'm_arbusto', 'm_folha1', 'm_folha2', 'm_folha3', 'm_tronco', 'm_pinheiro', 'm_pinheiro2', 'm_rocha', 'm_rocha2'}
PAD = -0.15   # negativo = engorda o retângulo (pega o que encosta na parede por dentro)
def main(arq):
    g = GLB(arq); J = g.J
    casas = [c for n in J['nodes'] if n.get('name') == 'pegadas_casas' for c in n['extras']['casas']]
    tot = {}
    for m in g.meshes:
        for p in m:
            nome = J['materials'][p['mat']]['name'] if p['mat'] is not None else ''
            if nome not in MAT or len(p['idx']) == 0: continue
            c = p['pos'][tris(p)].mean(1); dentro = np.zeros(len(c), bool)
            for x0, z0, x1, z1 in casas:
                dentro |= (c[:, 0] > x0 + PAD) & (c[:, 0] < x1 - PAD) & (c[:, 2] > z0 + PAD) & (c[:, 2] < z1 - PAD)
            if dentro.any():
                tot[nome] = tot.get(nome, 0) + int(dentro.sum()); manter_tris(p, ~dentro)
    print('triângulos removidos por material:', tot)
    g.salvar(arq)
if __name__ == '__main__': main(sys.argv[1])
