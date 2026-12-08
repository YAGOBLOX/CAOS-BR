#!/usr/bin/env python3
"""Gera os dados do ARSENAL (v85) a partir dos GLB assados (preparar_armas.py) e das configs do pacote.
Uso (de dentro de jogo/): python3 ferramentas/gerar_arsenal.py PASTA_ARSENAL PASTA_ASSADOS
Escreve: modelos/armas/<id>.glb · js/dados/arsenal-dados.js (WP.push) · js/armas/arsenal-glb.js (GUNGLB). Números de jogo por CLASSE (abaixo) e cadência/pente/recarga da config."""
import sys, os, json, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from arsenal_tabela import NOVAS, UPGRADE, SUBST
ori, ass = sys.argv[1], sys.argv[2]
K = 32.3           # unidades do jogo por metro (mesma proporção das armas GLB que já existiam)
GX = {'pistola':.12,'revolver':.12,'smg':.25,'fuzil':.22,'battle':.22,'lmg':.22,'shotgun':.26,'sniper':.22,'dmr':.22}   # onde fica a mão (fração do comprimento)
# classe: dps alvo, limites de dano, bv, rg, bn, bt, sp
C = {'pistola':(115,18,34,900,600,10,1.2,.02),'revolver':(125,50,70,950,700,12,1.4,.015),'smg':(160,11,20,950,600,10,1.1,.09),
     'fuzil':(200,18,30,1150,880,15,1.25,.06),'battle':(230,24,40,1250,950,16,1.3,.05),'lmg':(190,16,26,1150,900,16,1.4,.08)}
med = json.load(open('ferramentas/armas_medidas.json'))
dados, glb = [], {}
os.makedirs('modelos/armas', exist_ok=True)

def cfg(f): return json.load(open(f'{ori}/configs/{f}.config.json'))
def rec(c):
    for a in c.get('animacoes', []):
        if a['clip'] == 'Reload': return a['duracao_s']
    return 3
def linha(f, i, nome, cl, pm, pg, upg=False):
    c = cfg(f); rpm = c['fire']['rounds_per_minute']; mag = min(c['magazine']['capacity'], 100); rl = rec(c)
    pel = 1; sp = .02; cd = round(max(.06, 60 / rpm), 3)
    if cl in C:
        dps, lo, hi, bv, rg, bn, bt, sp = C[cl]; dm = int(max(lo, min(hi, round(dps * cd))))
    elif cl == 'shotgun':
        spec = {'mossberg500':(1.0,6,17),'spas12':(.6,7,15),'ksg':(.9,8,16),'benellim4':(.33,6,11),'aa12':(.2,6,9)}[i]
        cd, pel, dm = spec; bv, rg, bn, bt, sp = 700, 420, 6, 1.0, .3; rl = 2.2
    elif cl == 'sniper':
        spec = {'mosin':(1.2,100),'kar98k':(1.2,105),'m24':(1.3,110),'barrett':(.9,95)}[i]; cd, dm = spec
        bv, rg, bn, bt, sp = 2200, 1700, 32, 1.5, .005; rl = 2.4
    else:   # dmr
        cd, dm = {'garand':(.45,55),'m14':(.3,40)}[i]; bv, rg, bn, bt, sp = 1700, 1300, 24, 1.4, .01
    if cl == 'lmg': rl = 4.0
    d = f'Arsenal · {c["class"]} · {c["cartridge"]["caliber"]}'
    dados.append("{id:'%s',n:'%s',cd:%s,bv:%d,rg:%d,bn:%d,bt:%s,dm:%d,mag:%d,pel:%d,sp:%s,rl:%s,pr:%d,pg:%d,ic:'img/armas/%s.png',m:'%s',d:'%s'}" % (i, nome, cd, bv, rg, bn, bt, dm, mag, pel, sp, round(rl, 1), pm, pg, i, i, d))
    return c
def caixa(f, i, cl):
    m = med[f]; L = (m['max'][0] - m['min'][0]) * K; H = (m['max'][1] - m['min'][1]) * K; g = GX[cl]
    x0 = -g * L; y1 = .38 * H
    glb[i] = '[%.2f,%.2f,%.2f,%.2f]' % (x0, x0 + L, y1 - H, y1)
    shutil.copy(f'{ass}/_{f}.glb', f'modelos/armas/{i}.glb')
for f, i, nome, cl, pm, pg in NOVAS:
    linha(f, i, nome, cl, pm, pg); caixa(f, i, cl)
for f, (i, pm, pg) in UPGRADE.items():
    cl = {'awm':'sniper','dragunov':'dmr','m249':'lmg'}[i]; caixa(f, i, cl)
for f, (i, cl) in SUBST.items(): caixa(f, i, cl)
open('js/dados/arsenal-dados.js', 'w').write("/* CAOS BR FPS · ARSENAL (v85): %d armas do pacote do dono. GERADO por ferramentas/gerar_arsenal.py (tabela e preços em ferramentas/arsenal_tabela.py).\n   Campos extras: pg = preço em DIAMANTES (0 = só moedas). Só ACRESCENTA ao fim de WP (as posições antigas não mudam). */\nWP.push(\n %s\n);\n" % (len(dados), ',\n '.join(dados)))
open('js/armas/arsenal-glb.js', 'w').write("/* CAOS BR FPS · caixas dos GLB do ARSENAL (v85). GERADO por ferramentas/gerar_arsenal.py. Modelos já assados: frente +x, mão na origem (ry=0). */\nObject.assign(GUNGLB,{\n %s\n});\n" % (',\n '.join("%s:{b:%s,ry:0}" % (k, v) for k, v in glb.items())))
print(len(dados), 'armas;', len(glb), 'modelos')
