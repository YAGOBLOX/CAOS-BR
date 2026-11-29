"""Leitor mínimo de FBX binário (Mixamo, sem malha) + cinemática direta. Só o que é preciso para animações de esqueleto."""
import struct, zlib
import numpy as np

KT = 46186158000.0  # ticks FBX por segundo

def parse(path):
    d = open(path, 'rb').read()
    ver = struct.unpack('<I', d[23:27])[0]
    big = ver >= 7500
    def node(p):
        if big: end, nprop, plen, nl = struct.unpack('<QQQB', d[p:p+25]); p += 25
        else: end, nprop, plen, nl = struct.unpack('<IIIB', d[p:p+13]); p += 13
        if end == 0: return None, p
        name = d[p:p+nl].decode('latin1'); p += nl
        props = []; q = p
        for _ in range(nprop):
            t = chr(d[q]); q += 1
            if t in 'YFDLIC':
                f, sz = {'Y': ('<h', 2), 'F': ('<f', 4), 'D': ('<d', 8), 'L': ('<q', 8), 'I': ('<i', 4), 'C': ('<B', 1)}[t]
                props.append(struct.unpack(f, d[q:q+sz])[0]); q += sz
            elif t in 'fdlib':
                n, enc, cl = struct.unpack('<III', d[q:q+12]); q += 12
                raw = d[q:q+cl]; q += cl
                if enc == 1: raw = zlib.decompress(raw)
                dt = {'f': '<f4', 'd': '<f8', 'l': '<i8', 'i': '<i4', 'b': 'u1'}[t]
                props.append(np.frombuffer(raw, dtype=dt, count=n))
            elif t in 'SR':
                n = struct.unpack('<I', d[q:q+4])[0]; q += 4
                props.append(d[q:q+n].decode('latin1') if t == 'S' else d[q:q+n]); q += n
        p += plen
        kids = []
        while p < end:
            k, p = node(p)
            if k is None: break
            kids.append(k)
        return (name, props, kids), end
    p = 27; top = []
    while p < len(d) - 200:
        n, p = node(p)
        if n is None: break
        top.append(n)
    return top

def nm(s):  # "mixamorig:Hips\x00\x01Model" -> mixamorig:Hips
    return s.split('\x00')[0]

def props70(n):
    out = {}
    for k in n[2]:
        if k[0] == 'Properties70':
            for p in k[2]:
                v = p[1]
                out[v[0]] = v[4:] if len(v) > 5 else v[4]
    return out

class Rig:
    def __init__(self, path):
        top = parse(path)
        obj = [t for t in top if t[0] == 'Objects'][0][2]
        con = [t for t in top if t[0] == 'Connections'][0][2]
        self.models = {}; self.curvenodes = {}; self.curves = {}
        for o in obj:
            if o[0] == 'Model':
                self.models[o[1][0]] = dict(name=nm(o[1][1]), props=props70(o), parent=None)
            elif o[0] == 'AnimationCurveNode':
                self.curvenodes[o[1][0]] = dict(name=nm(o[1][1]), target=None, prop=None, curves={})
            elif o[0] == 'AnimationCurve':
                t = v = None
                for k in o[2]:
                    if k[0] == 'KeyTime': t = k[1][0]
                    if k[0] == 'KeyValueFloat': v = k[1][0]
                self.curves[o[1][0]] = (np.array(t, dtype=np.float64) / KT, np.array(v, dtype=np.float64))
        for c in con:
            _, p, _ = c
            typ, a, b = p[0], p[1], p[2]
            if a in self.models and b in self.models: self.models[a]['parent'] = b
            elif a in self.curvenodes and b in self.models and typ == 'OP':
                self.curvenodes[a]['target'] = b; self.curvenodes[a]['prop'] = p[3]
            elif a in self.curves and b in self.curvenodes and typ == 'OP':
                self.curvenodes[b]['curves'][p[3]] = a   # 'd|X','d|Y','d|Z'
        self.id = {m['name']: i for i, m in self.models.items()}
        # animação por osso: {nome: {'T': (t, [x,y,z]), 'R': ...}}
        self.anim = {}
        for cn in self.curvenodes.values():
            if cn['target'] is None: continue
            bone = self.models[cn['target']]['name']
            kind = {'Lcl Translation': 'T', 'Lcl Rotation': 'R', 'Lcl Scaling': 'S'}.get(cn['prop'])
            if not kind: continue
            chans = []
            for ax in ('d|X', 'd|Y', 'd|Z'):
                chans.append(self.curves[cn['curves'][ax]] if ax in cn['curves'] else None)
            self.anim.setdefault(bone, {})[kind] = chans
        self.order = []  # ossos em ordem pai→filho
        def depth(i):
            n = 0
            while self.models[i]['parent'] in self.models: i = self.models[i]['parent']; n += 1
            return n
        self.order = sorted(self.models, key=depth)
        self.parent = {self.models[i]['name']: (self.models[self.models[i]['parent']]['name'] if self.models[i]['parent'] in self.models else None) for i in self.models}
        self.names = [self.models[i]['name'] for i in self.order]
        t0 = [v[0][-1] for b in self.anim.values() for ch in b.values() for v in ch if v is not None]
        self.dur = max(t0) if t0 else 0.0

    def rest(self, bone):
        p = self.models[self.id[bone]]['props']
        g = lambda k, d: np.array(p.get(k, d), dtype=float)
        return dict(T=g('Lcl Translation', (0, 0, 0)), R=g('Lcl Rotation', (0, 0, 0)), Pre=g('PreRotation', (0, 0, 0)),
                    Post=g('PostRotation', (0, 0, 0)), S=g('Lcl Scaling', (1, 1, 1)))

def sample(ch, t, default):
    out = np.array(default, dtype=float)
    for i, c in enumerate(ch):
        if c is not None: out[i] = np.interp(t, c[0], c[1])
    return out

# --- rotações (graus, ordem XYZ do FBX: R = Rz·Ry·Rx) como matrizes 3x3 ---
def rot_xyz(deg):
    x, y, z = np.radians(deg)
    cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]); Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]); Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Rz @ Ry @ Rx

def mat_to_quat(M):
    t = np.trace(M)
    if t > 0:
        s = np.sqrt(t + 1) * 2; w = .25 * s; x = (M[2, 1] - M[1, 2]) / s; y = (M[0, 2] - M[2, 0]) / s; z = (M[1, 0] - M[0, 1]) / s
    elif M[0, 0] > M[1, 1] and M[0, 0] > M[2, 2]:
        s = np.sqrt(1 + M[0, 0] - M[1, 1] - M[2, 2]) * 2; w = (M[2, 1] - M[1, 2]) / s; x = .25 * s; y = (M[0, 1] + M[1, 0]) / s; z = (M[0, 2] + M[2, 0]) / s
    elif M[1, 1] > M[2, 2]:
        s = np.sqrt(1 + M[1, 1] - M[0, 0] - M[2, 2]) * 2; w = (M[0, 2] - M[2, 0]) / s; x = (M[0, 1] + M[1, 0]) / s; y = .25 * s; z = (M[1, 2] + M[2, 1]) / s
    else:
        s = np.sqrt(1 + M[2, 2] - M[0, 0] - M[1, 1]) * 2; w = (M[1, 0] - M[0, 1]) / s; x = (M[0, 2] + M[2, 0]) / s; y = (M[1, 2] + M[2, 1]) / s; z = .25 * s
    q = np.array([x, y, z, w]); return q / np.linalg.norm(q)

def fk(rig, t=None):
    """Pose no tempo t (None = repouso). Devolve {osso: (R_mundo 3x3, posição_mundo)}."""
    W = {}
    for i in rig.order:
        b = rig.models[i]['name']; r = rig.rest(b); an = rig.anim.get(b, {}) if t is not None else {}
        T = sample(an['T'], t, r['T']) if 'T' in an else r['T']
        R = sample(an['R'], t, r['R']) if 'R' in an else r['R']
        Rl = rot_xyz(r['Pre']) @ rot_xyz(R) @ (np.linalg.inv(rot_xyz(r['Post'])) if np.any(r['Post']) else np.eye(3))
        par = rig.parent[b]
        if par is None: W[b] = (Rl, T)
        else:
            Rp, Pp = W[par]; W[b] = (Rp @ Rl, Pp + Rp @ T)
    return W
