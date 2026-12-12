/* PIPA · potes de linha em 3D (WebGL puro, um só contexto compartilhado).
   Modelos feitos por revolução (carretel de madeira com manivela, carretel plástico, tubo com cinta de papel,
   cone de enrolamento cruzado, bobina metálica). A linha enrolada é desenhada no shader (fios helicoidais, sombra
   entre as voltas, brilho de fio Kajiya-Kay, cintilância de pó de vidro no cerol, metal no aço...).
   API: Pote3D.disponivel(), Pote3D.criar(canvas) → {definir, quadro, arrastar, destruir}, Pote3D.miniatura(pote, tam). */
(function () {
  var G = window, P = G.PIPA = G.PIPA || {};
  var X = P.Pote3D = {};
  var gl = null, glc = null, prog = null, loc = {}, tentou = false, malhas = {}, texCache = {};

  /* ───────── shaders ───────── */
  var VS = 'attribute vec3 aP;attribute vec3 aN;attribute vec2 aUV;attribute float aM;uniform mat4 uMVP;varying vec3 vP;varying vec3 vN;varying vec2 vUV;varying float vM;' +
    'void main(){vP=aP;vN=aN;vUV=aUV;vM=aM;gl_Position=uMVP*vec4(aP,1.0);}';
  var FS = [
    'precision highp float;varying vec3 vP;varying vec3 vN;varying vec2 vUV;varying float vM;',
    'uniform vec3 uFio;uniform vec3 uFio2;uniform vec3 uMad;uniform vec3 uPla;uniform vec3 uL;uniform vec3 uL2;uniform vec3 uC;',
    'uniform float uEst;uniform float uT;uniform float uCruz;uniform float uDens;uniform float uInc;uniform sampler2D uRot;',
    'float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
    'vec3 amb(vec3 n){float y=n.y*0.5+0.5;vec3 c=mix(vec3(0.26,0.22,0.19),vec3(0.60,0.72,0.92),smoothstep(0.0,1.0,y));c+=vec3(1.0,0.9,0.7)*pow(max(dot(n,normalize(vec3(-0.5,0.7,0.5))),0.0),8.0)*0.5;return c;}',
    'void main(){',
    ' vec3 N=normalize(vN);vec3 V=normalize(uC-vP);vec3 Np=N;vec3 col=vec3(0.5);float ao=1.0;float spec=0.0;float shin=40.0;float rimA=0.15;vec3 specC=vec3(1.0);float refl=0.0;',
    ' if(vM<0.5){',
    '  vec3 A=normalize(vec3(-vP.z,0.0,vP.x)+vec3(1e-4));vec3 T=normalize(cross(N,A));',
    '  float ph=vUV.y*uDens+vUV.x*uInc;float s=fract(ph);float pr=sin(3.14159*s);float sl=cos(3.14159*s);',
    '  float tilt=sl*0.75;',
    '  if(uCruz>0.5){float s2=fract(vUV.y*uDens-vUV.x*uInc);float pr2=sin(3.14159*s2);float sl2=cos(3.14159*s2);float m=step(pr,pr2);pr=mix(pr,pr2,m);tilt=mix(sl*0.75,sl2*0.75,m);Np=normalize(N+T*tilt+A*mix(0.18,-0.18,m));}',
    '  else Np=normalize(N+T*tilt+A*0.0);',
    '  float id=floor(ph);float rv=h21(vec2(id,7.0));',
    '  col=mix(uFio,uFio2,step(0.62,rv)*0.8);col=mix(vec3(dot(col,vec3(0.33))),col,1.25)*(0.82+0.2*h21(vec2(id,3.0)));',
    '  ao=0.30+0.70*pow(pr,0.55);shin=60.0;spec=0.5;rimA=0.2;',
    '  if(uEst<0.5){float fz=h21(floor(vUV*vec2(700.0,420.0)));col+=(fz-0.5)*0.12;ao=0.45+0.55*pow(pr,0.5);spec=0.12;shin=14.0;rimA=0.55;col=mix(col,vec3(1.0),0.05);}',
    '  else if(uEst<1.5){spec=0.55;shin=70.0;}',
    '  else if(uEst<2.5){float g=h21(floor(vUV*vec2(520.0,300.0)));float tw=step(0.955,g)*(0.45+0.55*sin(uT*3.0+g*80.0+dot(V,N)*22.0));col=mix(col,vec3(0.58,0.58,0.56),0.22)+(h21(floor(vUV*vec2(900.0,500.0)))-0.5)*0.10;spec=0.18;shin=22.0;col+=vec3(1.0,0.98,0.9)*max(tw,0.0)*1.5;}',
    '  else if(uEst<3.5){col=mix(col,vec3(0.80,0.82,0.86),0.7);spec=1.0;shin=90.0;refl=0.55;ao=0.55+0.45*pow(pr,0.5);}',
    '  else if(uEst<4.5){col=mix(col,vec3(1.0),0.25);spec=0.9;shin=110.0;rimA=0.6;ao=0.6+0.4*pow(pr,0.5);}',
    '  else{spec=0.12;shin=16.0;rimA=0.25;col*=0.95+0.1*sin(vUV.x*400.0);}',
    '  vec3 H=normalize(uL+V);float td=dot(T,H);float kk=sqrt(max(1.0-td*td,0.0));spec*=pow(kk,shin)*0.55+pow(max(dot(Np,H),0.0),shin)*0.35;',
    ' } else if(vM<1.5){',
    '  float gr=0.5+0.5*sin(vUV.x*36.0+sin(vP.y*26.0+h21(vec2(floor(vUV.x*40.0),1.0))*6.0)*2.2);col=uMad*(0.72+0.28*gr);spec=0.22;shin=26.0;rimA=0.12;',
    ' } else if(vM<2.5){',
    '  col=uPla;spec=0.9;shin=90.0;rimA=0.55;refl=0.30;',
    ' } else if(vM<3.5){',
    '  vec4 t=texture2D(uRot,vec2(1.0-vUV.x,1.0-vUV.y));col=t.rgb;spec=0.35;shin=40.0;rimA=0.1;',
    ' } else if(vM<4.5){',
    '  col=vec3(0.74,0.76,0.80);spec=1.0;shin=80.0;refl=0.75;rimA=0.2;',
    ' } else { col=vec3(0.03);spec=0.0; }',
    ' vec3 Hh=normalize(uL+V);',
    ' float d1=max(dot(Np,uL),0.0);float d2=max(dot(Np,uL2),0.0);',
    ' vec3 c=col*(amb(Np)*0.50*ao+d1*0.70*ao*vec3(1.0,0.96,0.88)+d2*0.18*ao*vec3(0.7,0.8,1.0));',
    ' if(vM>=0.5&&vM<4.5)spec*=pow(max(dot(Np,Hh),0.0),shin);',
    ' else if(vM>=4.5)spec=0.0;',
    ' c+=specC*spec*ao*(vM<0.5?1.0:1.0);',
    ' float f=pow(1.0-max(dot(N,V),0.0),3.0);vec3 R=reflect(-V,N);',
    ' c+=amb(R)*(f*rimA+refl*(0.35+0.65*f))*(vM<0.5&&uEst>2.5&&uEst<3.5?1.0:1.0);',
    ' c=c/(1.0+0.18*c);c=pow(c,vec3(0.92));',
    ' gl_FragColor=vec4(c,1.0);}'
  ].join('\n');

  /* ───────── matemática mínima ───────── */
  function mul(a, b) { var o = new Array(16), i, j, k; for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) { var s = 0; for (k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
  function persp(fov, asp, n, f) { var t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; }
  function tr(x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; }
  function rx(a) { var c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }
  function ry(a) { var c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; }
  function vry(v, a) { var c = Math.cos(a), s = Math.sin(a); return [c * v[0] + s * v[2], v[1], -s * v[0] + c * v[2]]; }
  function vrx(v, a) { var c = Math.cos(a), s = Math.sin(a); return [v[0], c * v[1] + s * v[2], -s * v[1] + c * v[2]]; }
  function nrm(v) { var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function hex(c) { c = c.replace('#', ''); return [parseInt(c.substr(0, 2), 16) / 255, parseInt(c.substr(2, 2), 16) / 255, parseInt(c.substr(4, 2), 16) / 255]; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function hashId(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }

  /* ───────── modelos (perfis de revolução) ───────── */
  // strip: {pts:[[r,y],...], m: material, v: 'y'|'r'|'s' (coordenada v da textura)}; material 0 fio,1 madeira,2 plástico,3 rótulo,4 metal,5 escuro
  function cantos(R, y0, y1, hole, c) {                         // flange arredondada: de baixo, para fora, para cima, para dentro
    var p = [[hole, y0], [R - c, y0]], k, a;
    for (k = 1; k <= 3; k++) { a = k / 3 * Math.PI / 2; p.push([R - c + Math.sin(a) * c, y0 + c - Math.cos(a) * c]); }
    p.push([R, y1 - c]);
    for (k = 1; k <= 3; k++) { a = k / 3 * Math.PI / 2; p.push([R - c + Math.cos(a) * c, y1 - c + Math.sin(a) * c]); }
    p.push([hole, y1]); return p;
  }
  function lado(r, y0, y1, bojo, n) { var p = [], k; for (k = 0; k <= n; k++) { var t = k / n; p.push([r + bojo * Math.sin(Math.PI * t), y0 + (y1 - y0) * t]); } return p; }

  function modelo(tipo, enche) {
    var S = [], rt;
    if (tipo === 'madeira') {                                   // carretel de madeira torneada, com eixo e manoplas (estilo "firki")
      var H = 0.40, core = 0.17; rt = core + (0.40 - core) * enche;
      S.push({ pts: cantos(0.52, -H - 0.07, -H, 0.05, 0.03), m: 1, v: 'r' });
      S.push({ pts: cantos(0.52, H, H + 0.07, 0.05, 0.03), m: 1, v: 'r' });
      S.push({ pts: [[core, -H], [core, H]], m: 1, v: 'y' });
      S.push({ pts: lado(rt, -H, H, 0.012, 14), m: 0, v: 'y' });
      S.push({ pts: [[0.036, -0.78], [0.036, 0.78]], m: 4, v: 'y' });
      [1, -1].forEach(function (sg) {
        var q = [[0.05, 0.50], [0.07, 0.58], [0.085, 0.66], [0.09, 0.72], [0.075, 0.80], [0.04, 0.86], [0.0, 0.875]];
        S.push({ pts: q.map(function (a) { return [a[0], a[1] * sg]; }), m: 1, v: 'y', inv: sg < 0 });
      });
    } else if (tipo === 'plastico') {                           // carretel plástico clássico
      var H2 = 0.38, core2 = 0.2; rt = core2 + (0.42 - core2) * enche;
      S.push({ pts: cantos(0.50, -H2 - 0.06, -H2, 0.06, 0.03), m: 2, v: 'r' });
      S.push({ pts: cantos(0.50, H2, H2 + 0.06, 0.06, 0.03), m: 2, v: 'r' });
      S.push({ pts: [[core2, -H2], [core2, H2]], m: 2, v: 'y' });
      S.push({ pts: lado(rt, -H2, H2, 0.014, 14), m: 0, v: 'y' });
      S.push({ pts: [[0.06, -H2 - 0.06], [0.06, H2 + 0.06]], m: 5, v: 'y' });
    } else if (tipo === 'tubo') {                               // tubo de linha com cinta de papel
      var H3 = 0.46, core3 = 0.2; rt = core3 + (0.38 - core3) * enche;
      S.push({ pts: cantos(0.43, -H3 - 0.045, -H3, 0.07, 0.02), m: 2, v: 'r' });
      S.push({ pts: cantos(0.43, H3, H3 + 0.045, 0.07, 0.02), m: 2, v: 'r' });
      S.push({ pts: [[core3, -H3], [core3, H3]], m: 2, v: 'y' });
      S.push({ pts: lado(rt, -H3, H3, 0.008, 16), m: 0, v: 'y' });
      S.push({ pts: [[rt + 0.012, -0.22], [rt + 0.012, 0.22]], m: 3, v: 's' });
      S.push({ pts: [[0.07, -H3 - 0.045], [0.07, H3 + 0.045]], m: 5, v: 'y' });
    } else if (tipo === 'cone') {                               // cone de enrolamento cruzado
      var rb = 0.20 + 0.26 * enche, rtop = 0.17 + 0.03 * enche;
      var base = [[0.0, -0.52], [0.46, -0.52], [0.5, -0.5], [0.5, -0.47], [0.47, -0.45]];
      S.push({ pts: base, m: 2, v: 'r' });
      S.push({ pts: [[rb, -0.44], [rb - 0.008, -0.40], [rtop + 0.01, 0.40], [rtop, 0.43]], m: 0, v: 'y', cruz: true });
      S.push({ pts: [[0.14, 0.43], [0.14, 0.66]], m: 2, v: 'y' });
      S.push({ pts: [[0.14, 0.66], [0.11, 0.66], [0.11, 0.42]], m: 5, v: 'y' });
    } else {                                                    // bobina metálica (aço)
      var H4 = 0.30, core4 = 0.14; rt = core4 + (0.40 - core4) * enche;
      S.push({ pts: cantos(0.56, -H4 - 0.04, -H4, 0.07, 0.02), m: 4, v: 'r' });
      S.push({ pts: cantos(0.56, H4, H4 + 0.04, 0.07, 0.02), m: 4, v: 'r' });
      S.push({ pts: [[core4, -H4], [core4, H4]], m: 4, v: 'y' });
      S.push({ pts: lado(rt, -H4, H4, 0.01, 12), m: 0, v: 'y' });
      S.push({ pts: [[0.07, -H4 - 0.04], [0.07, H4 + 0.04]], m: 5, v: 'y' });
      S.push({ pts: [[0.07, H4 + 0.04], [0.07, H4 + 0.18], [0.05, H4 + 0.2], [0.0, H4 + 0.2]], m: 4, v: 'y' });
    }
    return S;
  }

  function malha(tipo, enche) {
    var key = tipo + ':' + Math.round(enche * 10); if (malhas[key]) return malhas[key];
    var S = modelo(tipo, enche), N = 72, V = [], I = [], base = 0;
    S.forEach(function (st) {
      var pts = st.pts, n = pts.length, i, j, ns = [];
      for (i = 0; i < n; i++) {
        var a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dr * dr + dy * dy) || 1;
        var nr = dy / l, ny = -dr / l; if (st.inv) { nr = -nr; ny = -ny; }
        ns.push([nr, ny]);
      }
      var acc = [0], tot = 0; for (i = 1; i < n; i++) { tot += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); acc.push(tot); }
      for (i = 0; i < n; i++) for (j = 0; j <= N; j++) {
        var ang = j / N * Math.PI * 2, ca = Math.cos(ang), sa = Math.sin(ang), r = pts[i][0], y = pts[i][1];
        var vv = st.v === 'r' ? r : st.v === 's' ? acc[i] / (tot || 1) : y;
        V.push(r * ca, y, r * sa, ns[i][0] * ca, ns[i][1], ns[i][0] * sa, j / N, vv, st.m);
      }
      for (i = 0; i < n - 1; i++) for (j = 0; j < N; j++) {
        var a0 = base + i * (N + 1) + j, a1 = a0 + 1, b0 = a0 + N + 1, b1 = b0 + 1;
        if (st.inv) I.push(a0, a1, b0, a1, b1, b0); else I.push(a0, b0, a1, a1, b0, b1);
      }
      base += n * (N + 1);
    });
    var m = { vb: new Float32Array(V), ib: new Uint16Array(I), n: I.length, buf: null, ibo: null };
    malhas[key] = m; return m;
  }

  /* ───────── contexto ───────── */
  function iniciarGL() {
    if (tentou) return !!gl; tentou = true;
    try {
      glc = document.createElement('canvas'); glc.width = 256; glc.height = 256;
      gl = glc.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true }) || glc.getContext('experimental-webgl', { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true });
      if (!gl) return false;
      function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
      prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      ['uMVP', 'uFio', 'uFio2', 'uMad', 'uPla', 'uL', 'uL2', 'uC', 'uEst', 'uT', 'uCruz', 'uDens', 'uInc', 'uRot'].forEach(function (n) { loc[n] = gl.getUniformLocation(prog, n); });
      ['aP', 'aN', 'aUV', 'aM'].forEach(function (n) { loc[n] = gl.getAttribLocation(prog, n); });
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
      return true;
    } catch (e) { if (window.console) console.warn('Pote3D indisponível:', e && e.message); gl = null; return false; }
  }
  X.disponivel = function () { return iniciarGL(); };

  /* ───────── tipo, estilo e rótulo de cada pote ───────── */
  function tipoDe(p) {
    if (p.id === 'aco-piano') return 'metal';
    var g = p.grupo, h = hashId(p.id);
    if (g === 'Algodão' || g === 'Natural') return h & 1 ? 'madeira' : 'madeira';
    if (g === 'Metálica') return 'metal';
    if (p.id === 'manja-simples' || p.id === 'manja-dupla' || p.id === 'cerol-caseiro' || p.id === 'chilena') return h & 1 ? 'madeira' : 'tubo';
    if (p.id === 'gelasan-023' || p.id === 'gelasan-ninja-025' || p.id === 'tar-afegao' || p.id === 'manja-chinesa' || p.id === 'fio-coreano-gardenia') return ['cone', 'tubo', 'plastico'][h % 3];
    if (g === 'Sintética técnica') return p.id === 'dyneema' ? 'cone' : 'plastico';
    return ['plastico', 'tubo', 'cone'][h % 3];
  }
  function estiloDe(p) {
    if (p.grupo === 'Metálica') return 3;
    if (p.proibida || p.abrCob > 0) return 2;
    if (p.grupo === 'Algodão' || p.grupo === 'Natural') return 0;
    if (p.id === 'mono-pesca' || p.id === 'nylon-lazer') return 4;
    if (p.id === 'kevlar-aramida') return 5;
    return 1;
  }
  function escura(c, f) { return [c[0] * f, c[1] * f, c[2] * f]; }
  function corFio(p) {
    var c = hex(p.cor);
    if (p.id === 'kevlar-aramida') c = hex('#e0b030');
    return c;
  }
  function rotulo(p) {
    var cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; var c = cv.getContext('2d');
    var cor = hex(p.cor), base = mix(cor, [0.95, 0.93, 0.88], 0.62), esc = escura(cor, 0.35);
    function css(a, al) { return 'rgba(' + Math.round(a[0] * 255) + ',' + Math.round(a[1] * 255) + ',' + Math.round(a[2] * 255) + ',' + (al == null ? 1 : al) + ')'; }
    c.fillStyle = css(base); c.fillRect(0, 0, 1024, 256);
    for (var k = 0; k < 2; k++) {                                // o texto aparece duas vezes (dá a volta no tubo)
      var ox = k * 512;
      c.fillStyle = css(escura(cor, 0.55)); c.fillRect(ox + 20, 18, 472, 14); c.fillRect(ox + 20, 224, 472, 14);
      c.fillStyle = css(cor); c.fillRect(ox + 20, 38, 472, 6); c.fillRect(ox + 20, 212, 472, 6);
      c.fillStyle = css(esc); c.textAlign = 'center'; c.textBaseline = 'middle';
      var nome = p.nome.replace(/\s*\(.*\)/, ''), fs = 56; c.font = '900 ' + fs + 'px Georgia,serif';
      while (c.measureText(nome).width > 450 && fs > 24) { fs -= 3; c.font = '900 ' + fs + 'px Georgia,serif'; }
      c.fillText(nome.toUpperCase(), ox + 256, 100);
      c.font = '700 30px system-ui,sans-serif'; c.fillStyle = css(escura(cor, 0.5));
      c.fillText(p.origem.toUpperCase() + '  ·  ' + p.d.toFixed(2).replace('.', ',') + ' mm', ox + 256, 160);
      c.font = '600 26px system-ui,sans-serif'; c.fillText(p.fb + ' KGF  ·  ' + (p.jardas || 0) + ' JARDAS', ox + 256, 196);
    }
    return cv;
  }
  function textura(p) {
    if (texCache[p.id]) return texCache[p.id];
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, rotulo(p));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    texCache[p.id] = t; return t;
  }

  /* desenha o pote no canvas GL compartilhado (w×h pixels) */
  function renderizar(p, w, h, yaw, tilt, t, dens) {
    if (glc.width !== w || glc.height !== h) { glc.width = w; glc.height = h; }
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    var tipo = tipoDe(p), enche = 0.62 + 0.38 * Math.min(1, (p.jardas || 300) / 1000), m = malha(tipo === 'metal' ? 'metal' : tipo, enche);
    if (!m.buf) { m.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, m.buf); gl.bufferData(gl.ARRAY_BUFFER, m.vb, gl.STATIC_DRAW); m.ibo = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.ib, gl.STATIC_DRAW); }
    gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, m.buf); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ibo);
    var st = 9 * 4;
    gl.enableVertexAttribArray(loc.aP); gl.vertexAttribPointer(loc.aP, 3, gl.FLOAT, false, st, 0);
    gl.enableVertexAttribArray(loc.aN); gl.vertexAttribPointer(loc.aN, 3, gl.FLOAT, false, st, 12);
    gl.enableVertexAttribArray(loc.aUV); gl.vertexAttribPointer(loc.aUV, 2, gl.FLOAT, false, st, 24);
    gl.enableVertexAttribArray(loc.aM); gl.vertexAttribPointer(loc.aM, 1, gl.FLOAT, false, st, 32);
    var dist = dens > 40 ? 3.3 : 3.9, mvp = mul(persp(0.62, w / h, 0.5, 20), mul(tr(0, 0, -dist), mul(rx(tilt), ry(yaw))));
    gl.uniformMatrix4fv(loc.uMVP, false, new Float32Array(mvp));
    function paraModelo(v) { return vry(vrx(v, -tilt), -yaw); }
    var L = nrm(paraModelo(nrm([-0.55, 0.75, 0.7]))), L2 = nrm(paraModelo(nrm([0.8, 0.1, 0.5]))), C = paraModelo([0, 0, dist]);
    gl.uniform3fv(loc.uL, L); gl.uniform3fv(loc.uL2, L2); gl.uniform3fv(loc.uC, C);
    var f = corFio(p), est = estiloDe(p), f2 = mix(f, [1, 1, 1], 0.0);
    if (p.id === 'manja-dupla' || p.id === 'trancada-poliester') f2 = mix(f, [1, 1, 1], 0.5);
    if (p.id === 'seda-chinesa') f2 = mix(f, [1, 1, 1], 0.35);
    gl.uniform3fv(loc.uFio, f); gl.uniform3fv(loc.uFio2, f2);
    gl.uniform3fv(loc.uMad, tipo === 'madeira' ? [0.72, 0.46, 0.22] : [0.72, 0.46, 0.22]);
    var pl = mix(hex(p.cor), [0.12, 0.12, 0.14], 0.62); if (tipo === 'tubo') pl = mix(hex(p.cor), [0.95, 0.95, 0.95], 0.55); if (tipo === 'cone') pl = [0.84, 0.76, 0.58];
    gl.uniform3fv(loc.uPla, pl);
    gl.uniform1f(loc.uEst, est); gl.uniform1f(loc.uT, t); gl.uniform1f(loc.uCruz, tipo === 'cone' ? 1 : 0);
    gl.uniform1f(loc.uDens, (tipo === 'cone' ? 0.8 : 1) * dens); gl.uniform1f(loc.uInc, tipo === 'cone' ? 7 : 1);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, textura(p)); gl.uniform1i(loc.uRot, 0);
    gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
  }

  function sombra(ctx, w, h) {
    var g = ctx.createRadialGradient(w / 2, h * 0.86, 0, w / 2, h * 0.86, w * 0.36);
    g.addColorStop(0, 'rgba(0,0,0,0.42)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save(); ctx.translate(0, h * 0.86); ctx.scale(1, 0.22); ctx.translate(0, -h * 0.86); ctx.fillStyle = g; ctx.fillRect(0, h * 0.86 - w * 0.4, w, w * 0.8); ctx.restore();
  }

  /* ───────── visualizador interativo ───────── */
  X.criar = function (canvas) {
    var v = { pote: null, yaw: 0.6, vyaw: 0.35, tilt: 0.38, t: 0, arrastando: false, mostrar: 0 };
    function arrastar(dx, dy) { v.yaw += dx * 0.012; v.tilt = Math.max(-0.1, Math.min(0.95, v.tilt + dy * 0.008)); v.vyaw = dx * 0.012 * 40; }
    var ult = null;
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', function (e) { v.arrastando = true; ult = [e.clientX, e.clientY]; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} });
    canvas.addEventListener('pointermove', function (e) { if (!v.arrastando) return; arrastar(e.clientX - ult[0], e.clientY - ult[1]); ult = [e.clientX, e.clientY]; });
    function solta() { v.arrastando = false; }
    canvas.addEventListener('pointerup', solta); canvas.addEventListener('pointercancel', solta);
    v.definir = function (p) { v.pote = p; v.yaw = 0.6; v.vyaw = 0.9; };
    v.arrastar = arrastar;
    v.quadro = function (dt) {
      v.t += dt;
      if (!v.arrastando) { v.yaw += v.vyaw * dt; v.vyaw += (0.35 - v.vyaw) * Math.min(1, dt * 1.2); }
      if (!v.pote || !iniciarGL()) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.max(32, Math.round(canvas.clientWidth * dpr)), h = Math.max(32, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      renderizar(v.pote, w, h, v.yaw, v.tilt, v.t, 64);
      var c = canvas.getContext('2d'); c.clearRect(0, 0, w, h); sombra(c, w, h); c.drawImage(glc, 0, 0);
    };
    v.destruir = function () { v.pote = null; };
    return v;
  };

  var cacheMini = {};
  X.miniatura = function (p, tam, semSombra) {
    var k = p.id + ':' + tam + (semSombra ? 's' : ''); if (cacheMini[k]) return cacheMini[k];
    if (!iniciarGL()) return null;
    var cv = document.createElement('canvas'); cv.width = cv.height = tam; var c = cv.getContext('2d');
    renderizar(p, tam, tam, 0.7, 0.42, 0, 24);
    if (!semSombra) sombra(c, tam, tam); c.drawImage(glc, 0, 0);
    return (cacheMini[k] = cv.toDataURL('image/png'));
  };
})();
