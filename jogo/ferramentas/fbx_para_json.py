"""FBX (Mixamo, só esqueleto) -> modelos/animacoes/rifle.json   Uso: python3 fbx_para_json.py ../modelos/animacoes/rifle.json /caminho/*.fbx   (precisa de numpy)
Para cada quadro (30 fps) grava, no espaço do boneco do jogo (frente=+x, cima=+y, esquerda=-z, sem escala):
  - 11 quaterniões de rotação em MUNDO (relativos à raiz g) das peças do humanoid: hp ts hd L1t L1k L2t L2k A1s A1el A2s A2el
  - deslocamento horizontal do quadril (x,z) em unidades do boneco, altura no ar (air) e o vetor "cima" da arma (3)
Retarget: q_ours = C · (W_anim · W_repouso^-1) · C^-1 · Q_repouso_da_peça   (delta de mundo em relação ao T-pose do Mixamo)."""
import sys, os, glob, json, base64
sys.path.insert(0, os.path.dirname(__file__))
from fbxlib import *

OUT = sys.argv[1]
SRC = sys.argv[2:]
CM = np.array([[0, 0, 1], [0, 1, 0], [-1, 0, 0]], float)    # Mixamo (frente +Z, esquerda +X) -> boneco (frente +x, esquerda -z)
def Rx(d): c, s = np.cos(np.radians(d)), np.sin(np.radians(d)); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
M = 'mixamorig:'
# peça do boneco -> (osso Mixamo, rotação de repouso da peça)
SEG = [('hp', 'Hips', np.eye(3)), ('ts', 'Spine1', np.eye(3)), ('hd', 'Head', np.eye(3)),
       ('L1t', 'LeftUpLeg', np.eye(3)), ('L1k', 'LeftLeg', np.eye(3)), ('L2t', 'RightUpLeg', np.eye(3)), ('L2k', 'RightLeg', np.eye(3)),
       ('A1s', 'LeftArm', Rx(90)), ('A1el', 'LeftForeArm', Rx(90)), ('A2s', 'RightArm', Rx(-90)), ('A2el', 'RightForeArm', Rx(-90))]
FPS = 30
ESC = 200   # deslocamento/altura são gravados divididos por ESC em int16 (limite de ±ESC unidades do boneco)
# razão de tamanho: perna do boneco (34) / perna do Mixamo (quadril->tornozelo)
CLIPS = {  # nome do arquivo -> (id, nome, laço, lobby, grupo)
 'Rifle_Idle': ('parado', 'Parado com rifle', 1, 1, 'base'), 'Slow_Run': ('andar', 'Andar (Slow Run)', 1, 0, 'base'), 'Rifle_Run': ('correr', 'Correr com rifle', 1, 0, 'base'),
 'Jumping': ('pular', 'Pular', 0, 0, 'base'), 'Rifle_Stand_To_Kneel': ('agachar', 'Ficar de joelhos', 0, 0, 'postura'),
 'Rifle_Aim_To_Down': ('baixar_arma', 'Baixar a arma', 0, 1, 'arma'), 'Rifle_Pull_Out': ('sacar', 'Sacar a arma', 0, 1, 'arma'),
 'Firing_Rifle': ('atirar', 'Atirar', 0, 1, 'arma'), 'Reloading': ('recarregar', 'Recarregar', 0, 1, 'arma'),
 'Prone_Firing_Rifle': ('deitado_atirar', 'Deitado: atirar', 1, 0, 'deitado'), 'Prone_Reloading': ('deitado_recarregar', 'Deitado: recarregar', 0, 0, 'deitado'),
 'Rifle_Kneel_Hit_To_Back': ('cair_ajoelhado', 'Levar tiro ajoelhado', 0, 0, 'dano'), 'Rifle_Run_To_Dying': ('morrer_correndo', 'Morrer correndo', 0, 0, 'dano')}

def q_continuo(Q):  # evita saltos de sinal entre quadros
    for i in range(1, len(Q)):
        if np.dot(Q[i], Q[i - 1]) < 0: Q[i] = -Q[i]
    return Q

def bake(path, meta):
    r = Rig(path); n = int(round(r.dur * FPS)) + 1
    W0 = fk(r, None)
    ratio = 34.0 / np.linalg.norm(W0[M + 'LeftUpLeg'][1] - W0[M + 'LeftFoot'][1])
    # eixo da mão direita (no sistema da mão) que aponta para cima com a arma em posição: tirado do quadro 0 do Rifle_Idle (ver main)
    frames = []
    Q = {s[0]: [] for s in SEG}
    H = []; AIR = []; GU = []; FOOT = []; HANDS = []
    for i in range(n):
        t = i / FPS; W = fk(r, t)
        for sid, bone, Qr in SEG:
            D = W[M + bone][0] @ W0[M + bone][0].T
            Q[sid].append(mat_to_quat(CM @ D @ CM.T @ Qr))
        hp = W[M + 'Hips'][1]; H.append(hp)
        FOOT.append(min(W[M + 'LeftToeBase'][1][1], W[M + 'RightToeBase'][1][1], W[M + 'LeftFoot'][1][1], W[M + 'RightFoot'][1][1]))
        HANDS.append((W[M + 'RightHand'][0], W[M + 'RightHand'][1], W[M + 'LeftHand'][1]))
    for k in Q: Q[k] = q_continuo(np.array(Q[k]))
    H = np.array(H); FOOT = np.array(FOOT)
    # laço? (último quadro ≈ primeiro)
    dq = max(np.abs(np.abs((Q[k][0] * Q[k][-1]).sum()) - 1) for k in Q)
    hp_to = lambda v: np.array([v[2], 0, -v[0]]) * ratio     # deslocamento Mixamo (x,y,z) -> boneco (x=frente, z=-x), em unidades do boneco
    loop = bool(meta[2])
    period = (n - 1) / FPS
    off = np.array([hp_to(h - H[0]) for h in H])               # relativo ao quadro 0
    drift = off[-1].copy()
    vel = 0.0
    if loop:
        # laço: o último quadro repete o primeiro; remove a deriva linear (o jogo move o corpo) e guarda a velocidade do clipe (u/s, escala .8 do boneco)
        n -= 1
        lin = np.array([drift * (i / (n - 0)) for i in range(n)]) if False else np.array([drift * (i / (n)) for i in range(n)])
        off = off[:n] - lin
        vel = float(np.linalg.norm(drift[[0, 2]]) / period * 0.8)
        for k in Q: Q[k] = Q[k][:n]
        FOOT = FOOT[:n]; HANDS = HANDS[:n]
    air = (FOOT - FOOT.min()) * ratio
    return dict(r=r, n=n, Q=Q, off=off, air=air, hands=HANDS, ratio=ratio, vel=vel, drift=drift, dur=n / FPS if loop else period, loopErr=float(dq))

def main():
    by = {}
    for f in SRC:
        k = os.path.basename(f).split('-', 1)[-1].rsplit('.', 1)[0]
        by.setdefault(k, f)
    res = {k: bake(f, CLIPS[k]) for k, f in by.items() if k in CLIPS}
    # eixo "cima" da arma na mão direita, do Rifle_Idle quadro 0 (arma em pé: cima da arma = cima do mundo)
    RH0 = res['Rifle_Idle']['hands'][0][0]
    up_local = RH0.T @ np.array([0, 1, 0.0]); ax = np.argmax(np.abs(up_local)); ua = np.zeros(3); ua[ax] = np.sign(up_local[ax])
    print('eixo cima da arma na mão direita (sistema da mão):', ua, 'alinhamento', abs(up_local[ax]))
    pack = {'v': 1, 'fps': FPS, 'ordem': [s[0] for s in SEG], 'clipes': {}}
    for k, b in res.items():
        idc, nome, loop, lobby, grupo = CLIPS[k]; n = b['n']
        stride = 11 * 4 + 2 + 1 + 3
        arr = np.zeros((n, stride))
        for i in range(n):
            row = []
            for sid, _, _ in SEG: row += list(b['Q'][sid][i])
            gu = CM @ (b['hands'][i][0] @ ua)
            row += [b['off'][i][0] / ESC, b['off'][i][2] / ESC, b['air'][i] / ESC] + list(gu)   # ÷ESC só para caber em int16/32767
            arr[i] = row
        i16 = np.clip(np.round(arr * 32767), -32767, 32767).astype('<i2')
        pack['clipes'][idc] = dict(nome=nome, n=n, loop=loop, lobby=lobby, grupo=grupo, dur=round(b['dur'], 4), vel=round(b['vel'], 2),
            desloc=[round(float(b['drift'][0]), 2), round(float(b['drift'][2]), 2)], d=base64.b64encode(i16.tobytes()).decode())
        print(f"{idc.ljust(20)} n={n:3d} dur={b['dur']:.2f} laço={loop} (erro fim/início {b['loopErr']:.4f}) vel={b['vel']:.1f}u/s desloc=({b['drift'][0]:.0f},{b['drift'][2]:.0f}) ratio={b['ratio']:.3f}")
    pack['stride'] = stride; pack['escala'] = ESC
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(pack, open(OUT, 'w'), separators=(',', ':'))
    print('salvo', OUT, os.path.getsize(OUT) // 1024, 'KB')
main()
