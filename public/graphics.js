/* graphics.js - céu com nuvens e sol, faíscas de impacto e texturas mais nítidas. Coloque em public/graphics.js */
(function () {
  'use strict';
  if (typeof THREE === 'undefined' || typeof scene === 'undefined' || typeof cam === 'undefined' || typeof sock === 'undefined') return;

  // céu: o horizonte acompanha a neblina de cada mapa
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { hor: { value: scene.fog.color }, t: { value: 0 }, clouds: { value: 1 } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `precision mediump float; uniform vec3 hor; uniform float t, clouds; varying vec3 d;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+1.),f.x), f.y); }
void main(){ vec3 v=normalize(d); float y=max(v.y,0.);
  vec3 c=mix(hor, hor*vec3(.45,.62,.95), pow(y,.6));
  if(clouds>.5 && y>.02){ vec2 p=v.xz/(y+.15)*1.6+t*.01; float k=n(p)*.6+n(p*2.3)*.3+n(p*5.)*.1; c=mix(c, hor*.4+.62, smoothstep(.52,.78,k)*smoothstep(.02,.2,y)); }
  float s=max(dot(v, normalize(vec3(.4,.5,-.6))),0.); c+=vec3(1.,.85,.55)*(pow(s,600.)+pow(s,12.)*.18);
  gl_FragColor=vec4(c,1.); }`
  }));
  sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky);

  // faíscas onde o tiro bate
  const cv = document.createElement('canvas'); cv.width = cv.height = 32;
  const x = cv.getContext('2d'), g = x.createRadialGradient(16, 16, 1, 16, 16, 16);
  g.addColorStop(0, '#fff'); g.addColorStop(.35, '#ffc850'); g.addColorStop(1, 'rgba(255,90,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  const map = new THREE.CanvasTexture(cv), pool = [];
  for (let i = 0; i < 12; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.visible = false; s.userData.life = 0; scene.add(s); pool.push(s);
  }
  let next = 0;
  sock.on('shot', d => {
    if (!d || !d.e) return;
    const s = pool[next++ % pool.length]; s.position.set(d.e[0], d.e[1], d.e[2]); s.material.color.setHex(d.h ? 0xff5040 : 0xffffff); s.userData.life = 1; s.visible = true;
  });

  // texturas mais nítidas à distância
  const aniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  setInterval(() => scene.traverse(o => {
    const t = o.isMesh && o.material && o.material.map;
    if (t && t.anisotropy !== aniso) { t.anisotropy = aniso; t.needsUpdate = true; }
  }), 2000);

  let last = performance.now();
  (function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(.1, (now - last) / 1000 || 0); last = now;
    cam.getWorldPosition(sky.position); sky.scale.setScalar(cam.far * .9);
    sky.material.uniforms.t.value += dt; sky.material.uniforms.clouds.value = CFG.gfx === 'low' ? 0 : 1;
    for (const s of pool) if (s.visible) { s.userData.life -= dt * 5; s.scale.setScalar(.15 + (1 - s.userData.life) * .5); s.material.opacity = Math.max(0, s.userData.life); if (s.userData.life <= 0) s.visible = false; }
  })(last);
})();

/* Soldados e armas com formas arredondadas (só visual: hitbox e movimento não mudam) */
(function () {
  'use strict';
  if (typeof part !== 'function' || typeof mergeGeos !== 'function' || typeof soldierGeo !== 'function') return;
  function rbox(w, h, d, seg) {   // caixa com cantos arredondados
    const n = seg || 4, g = new THREE.BoxGeometry(w, h, d, n, n, n), r = Math.min(w, h, d) * .45;
    const p = g.attributes.position, no = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3(), lim = new THREE.Vector3(w / 2 - r, h / 2 - r, d / 2 - r), neg = lim.clone().negate();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); c.copy(v).clamp(neg, lim); v.sub(c).normalize();
      no.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(r).add(c); p.setXYZ(i, v.x, v.y, v.z);
    }
    return g;
  }
  const R = (w, h, d, x, y, z, col, camo) => part(rbox(w, h, d), x, y, z, col, camo);
  const limb = (a, b, len, x, y, z, camo, col) => part(new THREE.CylinderGeometry(a, b, len, 12, 1), x, y, z, col || 0, camo);
  const ball = (r, x, y, z, col, camo, sx, sy, sz) => { const g = new THREE.SphereGeometry(r, 14, 10); g.scale(sx || 1, sy || 1, sz || 1); return part(g, x, y, z, col, camo); };
  const SG = {}, GG = [];
  window.soldierGeo = function (col) {
    if (SG[col]) return SG[col];
    const dk = 0x2c3126, blk = 0x161616, skin = 0xd9a77e, pch = 0x3a3f2e;
    const U = [R(.42, .54, .25, 0, .28, 0, 0, 1), R(.47, .38, .31, 0, .31, 0, dk), R(.3, .09, .02, 0, .42, -.16, col), R(.3, .09, .02, 0, .42, .16, col),
      R(.11, .14, .08, -.13, .17, -.17, pch), R(.11, .14, .08, 0, .17, -.17, pch), R(.11, .14, .08, .13, .17, -.17, pch), R(.44, .08, .28, 0, .04, 0, blk), R(.32, .38, .18, 0, .3, .22, pch),
      limb(.06, .07, .1, 0, .57, 0, 0, skin), ball(.11, 0, .69, 0, skin, 0, 1, 1.15, 1), ball(.022, 0, .675, -.11, skin, 0),
      ball(.015, -.04, .7, -.103, blk, 0), ball(.015, .04, .7, -.103, blk, 0),
      ball(.14, 0, .76, .01, 0, 1, 1.02, .72, 1.1), limb(.146, .146, .025, 0, .752, .01, 0, col),
      ball(.08, -.24, .48, 0, 0, 1), ball(.08, .24, .48, 0, 0, 1)];
    return SG[col] = {
      upper: mergeGeos(U),
      uArm: mergeGeos([limb(.068, .052, .3, 0, -.15, 0, 1), ball(.068, 0, 0, 0, 0, 1), ball(.054, 0, -.3, 0, 0, 1), limb(.07, .066, .05, 0, -.1, 0, 0, col)]),
      fArm: mergeGeos([limb(.054, .04, .26, 0, -.13, 0, 1), R(.08, .1, .09, 0, -.29, 0, blk)]),
      thigh: mergeGeos([limb(.1, .072, .45, 0, -.225, 0, 1), ball(.1, 0, 0, 0, 0, 1), ball(.074, 0, -.45, 0, 0, 1), R(.1, .16, .08, .03, -.22, -.08, dk)]),
      shin: mergeGeos([limb(.072, .056, .4, 0, -.2, 0, 1), R(.11, .12, .07, 0, -.01, -.07, dk), limb(.064, .07, .12, 0, -.38, 0, 0, blk), R(.15, .1, .27, 0, -.43, -.05, blk)])
    };
  };
  if (typeof MODELS !== 'undefined') window.gunGeo3 = i => GG[i] || (GG[i] = mergeGeos(MODELS[i].map(p => part(rbox(p[0], p[1], p[2], 2), p[3], p[4], p[5], p[6], 0))));
  if (typeof models !== 'undefined') models.forEach(g => g.children.forEach(m => {   // arma em 1ª pessoa
    const q = m.geometry && m.geometry.type === 'BoxGeometry' && m.geometry.parameters;
    if (q) m.geometry = rbox(q.width, q.height, q.depth, 3);
  }));
})();

/* Armas detalhadas, desenho próprio no estilo dos FPS modernos. Peça: [larg, alt, comp, x, y, z, cor, brilho, cilindro, inclinação] */
(function () {
  'use strict';
  if (typeof MODELS === 'undefined' || typeof models === 'undefined') return;
  const K = 0x17181a, M = 0x34383d, L = 0x5a6068, T = 0x6e5a3c, G = 0x2f3b2c, W = 0x5a3a22, RED = 0xff3020;
  const B = (w, h, d, x, y, z, c, s, rx) => [w, h, d, x, y, z, c, s || 0, 0, rx || 0];
  const C = (r, len, y, z, c) => [r * 2, r * 2, len, 0, y, z, c, 1, 1, 0];
  const rail = (y, from, n) => Array.from({ length: n }, (_, i) => B(.034, .012, .018, 0, y, from - i * .032, K, 1));
  const NEW = [
    // pistola
    [B(.062, .065, .36, 0, .012, -.02, M, 1), B(.056, .04, .30, 0, -.04, -.01, K, 1), B(.054, .16, .085, 0, -.13, .11, K, 0, .28), B(.06, .02, .09, 0, -.21, .135, L, 1, .28),
      C(.015, .07, .012, -.23, K), B(.012, .02, .02, 0, .055, -.18, 0xdddddd), B(.04, .022, .02, 0, .052, .13, K), B(.012, .012, .09, 0, -.095, .02, K), B(.012, .055, .012, 0, -.07, -.025, K), B(.066, .045, .01, 0, .012, .09, K), B(.066, .045, .01, 0, .012, .115, K)],
    // fuzil
    [B(.075, .1, .3, 0, 0, .03, M, 1), B(.082, .085, .24, 0, .002, -.24, T), C(.017, .26, .012, -.47, K), C(.028, .07, .012, -.61, M), B(.05, .045, .14, 0, -.005, .24, K, 1), B(.065, .13, .09, 0, -.03, .33, T),
      B(.048, .13, .065, 0, -.11, .09, K, 0, .35), B(.046, .11, .085, 0, -.095, -.06, K, 1, -.12), B(.046, .09, .082, 0, -.175, -.083, K, 1, -.35), B(.045, .05, .1, 0, .085, -.02, K, 1), B(.012, .012, .012, 0, .095, .032, RED), B(.012, .06, .018, 0, .065, -.34, K), ...rail(.057, .13, 11), B(.008, .03, .09, .04, .01, .02, L, 1)],
    // submetralhadora
    [B(.078, .1, .3, 0, 0, 0, M, 1), B(.07, .07, .1, 0, -.005, -.19, K), C(.02, .14, .01, -.31, K), C(.03, .05, .01, -.37, M), B(.042, .24, .055, 0, -.16, -.04, K, 1, -.08), B(.05, .12, .065, 0, -.1, .11, K, 0, .3),
      B(.018, .018, .16, .025, .015, .22, L, 1), B(.018, .018, .16, -.025, .015, .22, L, 1), B(.065, .11, .025, 0, -.01, .31, K), B(.04, .06, .07, 0, .08, -.02, K, 1), B(.012, .012, .012, 0, .09, .02, RED), ...rail(.056, .1, 8)],
    // escopeta
    [C(.026, .6, .025, -.34, M), C(.022, .46, -.028, -.27, K), B(.075, .075, .18, 0, -.035, -.29, W), B(.079, .012, .02, 0, -.035, -.33, K), B(.079, .012, .02, 0, -.035, -.25, K), B(.085, .11, .24, 0, -.005, .05, K, 1),
      B(.06, .09, .14, 0, -.05, .22, W, 0, .25), B(.065, .13, .11, 0, -.085, .32, W), B(.07, .14, .025, 0, -.085, .385, K), B(.012, .022, .012, 0, .06, -.62, 0xd4a017, 1), B(.012, .012, .08, 0, -.085, .08, K)],
    // sniper
    [B(.07, .095, .4, 0, 0, .02, G), B(.062, .065, .24, 0, -.005, -.28, G), C(.018, .48, .018, -.6, K), C(.03, .1, .018, -.87, M), C(.03, .26, .115, -.06, K), C(.044, .07, .115, -.21, K), C(.038, .06, .115, .09, K), B(.03, .05, .03, 0, .072, -.12, M, 1), B(.03, .05, .03, 0, .072, 0, M, 1),
      B(.06, .12, .15, 0, -.035, .29, G), B(.05, .035, .11, 0, .055, .26, K), B(.064, .13, .025, 0, -.035, .375, K), B(.048, .11, .065, 0, -.105, .11, K, 0, .3), B(.046, .09, .085, 0, -.085, -.05, K, 1), B(.07, .018, .018, .055, .02, .1, L, 1), B(.014, .014, .22, .025, -.05, -.34, L, 1), B(.014, .014, .22, -.025, -.05, -.34, L, 1)]
  ];
  const geo = p => {
    let g;
    if (p[8]) { g = new THREE.CylinderGeometry(p[0] / 2, p[0] / 2, p[2], 14); g.rotateX(Math.PI / 2); }
    else { g = new THREE.BoxGeometry(p[0], p[1], p[2]); if (p[9]) g.rotateX(p[9]); }
    return g;
  };
  // texturas desenhadas por código: metal riscado, madeira com veios e polímero granulado
  function tex(kind) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), R = Math.random;
    x.fillStyle = '#b4b4b4'; x.fillRect(0, 0, 128, 128);
    const line = (y, a, v, len, h) => { x.fillStyle = `rgba(${v},${v},${v},${a})`; x.fillRect(R() * 128 - len / 2, y, len, h); };
    if (kind === 'madeira') for (let i = 0; i < 90; i++) line(R() * 128, .2 + R() * .35, R() > .3 ? 60 : 240, 80 + R() * 150, 1 + R() * 3);
    else if (kind === 'metal') { for (let i = 0; i < 700; i++) line(R() * 128, .2, R() > .5 ? 255 : 90, 6 + R() * 30, 1); for (let i = 0; i < 25; i++) line(R() * 128, .8, 255, 3 + R() * 14, 1); }
    else for (let i = 0; i < 1400; i++) { x.fillStyle = R() > .5 ? '#e0e0e0' : '#808080'; x.fillRect(R() * 128, R() * 128, 2, 2); }
    return new THREE.CanvasTexture(c);
  }
  const TX = { madeira: tex('madeira'), metal: tex('metal'), polimero: tex('polimero') }, MT = {};
  function texMat(col, shiny) {
    if (col === 0xff3020) return new THREE.MeshBasicMaterial({ color: col });
    const kind = col === W ? 'madeira' : shiny ? 'metal' : 'polimero';
    return MT[col + kind] || (MT[col + kind] = new THREE.MeshLambertMaterial({ color: new THREE.Color(col).multiplyScalar(1.35), map: TX[kind] }));
  }
  models.forEach((grp, i) => {
    grp.children.slice(0, MODELS[i].length).forEach(m => grp.remove(m));   // mantém mão e braço
    NEW[i].forEach(p => { const m = new THREE.Mesh(geo(p), texMat(p[6], p[7])); m.position.set(p[3], p[4], p[5]); m.userData.proc = 1; grp.add(m); });
  });
  const cache = [];
  window.gunGeo3 = i => cache[i] || (cache[i] = mergeGeos(NEW[i].map(p => part(geo(p), p[3], p[4], p[5], p[6], 0))));
})();

/* Soldado 3D: "FREE [Military Soldier] RIGGED" por BAMEN (sketchfab.com/bamenwo05), licença CC BY 4.0. Pose e cores alteradas. */
(function () {
  'use strict';
  if (typeof makeSoldier !== 'function' || typeof poseOther !== 'function') return;
  let base = null; const SKC = {};
  sock.on('x:profile', v => { if (v && v.cat) v.cat.forEach(i => { if (i.kind === 's' && i.c) SKC[i.id] = i.c; }); });
  const credit = document.createElement('div');
  credit.style.cssText = 'font-size:10px;opacity:.6;text-align:center';
  credit.textContent = 'Soldado 3D: BAMEN (sketchfab.com/bamenwo05), CC BY 4.0, modificado';
  const msg = document.getElementById('msg'); if (msg) msg.after(credit);

  const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  const CDN = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/';
  Promise.all([load(CDN + 'loaders/GLTFLoader.js'), load(CDN + 'utils/SkeletonUtils.js')])
    .then(() => new THREE.GLTFLoader().load('/soldado.glb', g => { base = g.scene; }, undefined, e => console.warn('soldado.glb não carregou', e)))
    .catch(() => console.warn('Carregador 3D indisponível: mantendo o soldado simples'));

  const NAMES = ['Spine', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot', 'Neck'];
  const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
  const a = V(), b = V(), d = V(), q = Q(), qw = Q(), qp = Q(), qr = Q(), X = new THREE.Vector3(1, 0, 0);
  // aponta o osso na direção desejada (no referencial do soldado), sem depender dos eixos do modelo
  function aim(S, bone, child, x, y, z, tilt) {
    const B = S.b[bone], C = S.b[child]; if (!B || !C) return;
    B.quaternion.copy(S.rest[bone]); B.updateWorldMatrix(true, true);
    d.set(x, y, z).normalize(); if (tilt) d.applyAxisAngle(X, tilt); d.applyQuaternion(qr);
    B.getWorldPosition(a); C.getWorldPosition(b); b.sub(a).normalize();
    q.setFromUnitVectors(b, d); B.getWorldQuaternion(qw); B.parent.getWorldQuaternion(qp);
    B.quaternion.copy(qp.invert().multiply(q).multiply(qw)); B.updateWorldMatrix(false, true);
  }
  // braço de dois ossos: leva a mão até o alvo, com o cotovelo apontando para o "pole"
  function reach(S, side, target, pole, inv) {
    const A = S.b[side + 'Arm'], F = S.b[side + 'ForeArm'], H = S.b[side + 'Hand']; if (!A || !F || !H) return;
    const s0 = A.getWorldPosition(V()), e0 = F.getWorldPosition(V()), h0 = H.getWorldPosition(V());
    const l1 = s0.distanceTo(e0), l2 = e0.distanceTo(h0), n = target.clone().sub(s0);
    const D = Math.max(Math.abs(l1 - l2) + .001, Math.min(l1 + l2 - .001, n.length())); n.normalize();
    const c = Math.max(-1, Math.min(1, (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D)));
    const side_ = pole.clone().addScaledVector(n, -pole.dot(n)).normalize();
    const elbow = n.clone().multiplyScalar(c * l1).addScaledVector(side_, Math.sqrt(1 - c * c) * l1).add(s0);
    const hand = n.clone().multiplyScalar(D).add(s0);
    const u1 = elbow.clone().sub(s0).applyQuaternion(inv), u2 = hand.sub(elbow).applyQuaternion(inv);
    aim(S, side + 'Arm', side + 'ForeArm', u1.x, u1.y, u1.z); aim(S, side + 'ForeArm', side + 'Hand', u2.x, u2.y, u2.z);
  }
  function pose(g) {
    const u = g.userData, S = u.glb; g.updateWorldMatrix(true, false); g.getWorldQuaternion(qr);
    S.root.position.y = u.hip.position.y - .92;
    const lean = u.upper.rotation.x, p = u.aim.rotation.x + lean;
    aim(S, 'Spine', 'Neck', 0, 1, 0, lean);
    for (const [side, l] of [['Right', u.lR], ['Left', u.lL]]) {
      const t = l.th.rotation.x, k = t + l.kn.rotation.x;
      aim(S, side + 'UpLeg', side + 'Leg', 0, -Math.cos(t), -Math.sin(t));
      aim(S, side + 'Leg', side + 'Foot', 0, -Math.cos(k), -Math.sin(k));
    }
    const rs = V(), ls = V(), inv = qr.clone().invert();
    if (S.b.RightArm && S.b.LeftArm) {
      S.b.RightArm.updateWorldMatrix(true, false); S.b.LeftArm.updateWorldMatrix(true, false);
      S.b.RightArm.getWorldPosition(rs); S.b.LeftArm.getWorldPosition(ls);
      // pontos da arma, medidos a partir do ombro direito e inclinados junto com a mira
      const at = (x, y, z) => V().set(x, y, z).applyAxisAngle(X, p).applyQuaternion(qr).add(rs);
      reach(S, 'Right', at(-.1, -.24, -.16), at(.25, -.7, .15).sub(rs), inv);
      reach(S, 'Left', at(-.14, -.18, -.42), at(-.6, -.7, -.1).sub(rs), inv);
      if (u.gm && S.b.RightHand) {
        const k = 1.3; u.gm.scale.setScalar(k);
        S.b.RightHand.getWorldPosition(d); u.gm.parent.updateWorldMatrix(true, false); u.gm.parent.worldToLocal(d);
        u.gm.position.set(d.x - .02, d.y + .11 * k, d.z - .06 - .1 * k);
      }
    }
  }
  // camuflagem calculada no próprio material (o modelo não tem texturas)
  function camo(m) {
    const un = { k1: { value: new THREE.Color() }, k2: { value: new THREE.Color() }, camoOn: { value: 0 } };
    m.userData.un = un;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, un);
      sh.vertexShader = 'varying vec3 vP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP = position;');
      sh.fragmentShader = `varying vec3 vP; uniform vec3 k1, k2; uniform float camoOn;
float hs(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); }
float ns(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y), mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y), f.z); }
` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 if (camoOn > .5) { diffuseColor.rgb = mix(diffuseColor.rgb, k1, step(.55, ns(vP*13.))); diffuseColor.rgb = mix(diffuseColor.rgb, k2, step(.62, ns(vP*19.+7.))); diffuseColor.rgb *= .9 + .2*ns(vP*90.); }`);
    };
  }
  const RECRUTA = { base: '#565f3a', blobs: ['#333b22', '#8a805a'] };
  window.tintSoldier = function (g, id) {
    const S = g.userData.glb; if (!S) return;
    const c = SKC[id] || RECRUTA, team = g.userData.col, isTeam = team === 0xe03030 || team === 0x3060e0;
    S.mats.forEach(m => {
      const n = m.userData.name; m.color.copy(m.userData.orig); m.emissive.setHex(0);
      if (/fabric|clothes/i.test(n)) { m.color.set(c.base); m.userData.un.k1.value.set(c.blobs[0]); m.userData.un.k2.value.set(c.blobs[1] || c.base); m.userData.un.camoOn.value = 1; }
      else if (/armor|elements/i.test(n)) { m.color.set(c.blobs[0]).multiplyScalar(.85); if (isTeam && /armor/i.test(n)) m.color.lerp(new THREE.Color(team), .6); }
      else if (/glass/i.test(n) && c.col !== undefined) { m.color.set(c.col); m.emissive.set(c.col).multiplyScalar(.5); }
    });
  };
  function attach(g, col) {
    const u = g.userData; if (!base || u.glb) return;
    g.traverse(o => { if (o.isMesh && o !== u.gm) o.visible = false; });
    const model = THREE.SkeletonUtils.clone(base), root = new THREE.Group(), S = { root, b: {}, rest: {}, mats: [] };
    model.rotation.y = Math.PI; root.add(model); g.add(root);
    // mede o corpo como ele é desenhado (vértice a vértice) e ajusta para 1,85 m, pés no chão
    const measure = () => {
      g.updateMatrixWorld(true);
      let lo = Infinity, hi = -Infinity; const v = V();
      model.traverse(o => {
        if (!o.isSkinnedMesh) return;
        const n = o.geometry.attributes.position.count;
        for (let i = 0; i < n; i += 3) { o.boneTransform(i, v); v.applyMatrix4(o.matrixWorld); if (v.y < lo) lo = v.y; if (v.y > hi) hi = v.y; }
      });
      return { lo: lo - g.getWorldPosition(V()).y, h: hi - lo };
    };
    let m0 = measure();
    if (m0.h > .01 && isFinite(m0.h)) { model.scale.multiplyScalar(1.85 / m0.h); m0 = measure(); model.position.y -= m0.lo; }
    model.traverse(o => {
      const n = o.name.replace(/[^A-Za-z]/g, '');
      for (const k of NAMES) if (!S.b[k] && n.endsWith(k)) { S.b[k] = o; S.rest[k] = o.quaternion.clone(); }
      if (!o.isMesh) return;
      const src = o.material, name = src.name || '', m = new THREE.MeshLambertMaterial({ color: src.color.clone().convertLinearToSRGB(), skinning: true });
      m.userData.orig = m.color.clone(); m.userData.name = name; if (/fabric|clothes/i.test(name)) camo(m); S.mats.push(m);
      o.material = m; o.userData.glb = 1; o.frustumCulled = false; o.castShadow = true;
    });
    u.glb = S; u.col = col; window.tintSoldier(g, u.sk); pose(g);
  }
  const make = window.makeSoldier, po = window.poseOther;
  window.makeSoldier = function (col, name) { const g = make(col, name); g.userData.col = col; try { attach(g, col); } catch (e) { console.warn(e); } return g; };
  window.poseOther = function (g, dt, t) { po(g, dt, t); try { if (!g.userData.glb) attach(g, g.userData.col); if (g.userData.glb && g.visible) pose(g); } catch (e) { console.warn(e); } };
})();

/* Armas 3D (licença CC BY 4.0, modificadas):
   "AK-9" por Homie · sketchfab.com/3d-models/ak-9-bb04b9a95cde42d89c360e71742e1b3b
   "9mm Pistol (Low poly Gun)" por Prem Mane · sketchfab.com/3d-models/9mm-pistol-low-poly-gun-7a0b78d873bb4f77af7375b7ccd9dc1d
   "low-poly SIG Sauer MPX" por D_U · sketchfab.com/3d-models/low-poly-sig-sauer-mpx-f463e09df70f4aa39bb896ede6af3cda
   "Mossberg500 Shotgun low-poly" por AK · sketchfab.com/3d-models/mossberg500-shotgun-low-poly-5ae38a34bfed4c91a3dbe78aaea51790
   "Concept soviet sniper rifle low poly" por Brahian SG · sketchfab.com/3d-models/concept-soviet-sniper-rifle-low-poly-50f1113a443b4fc9b23106faccf382e4 */
(function () {
  'use strict';
  if (typeof models === 'undefined') return;
  const credit = document.createElement('div');
  credit.style.cssText = 'font-size:10px;opacity:.6;text-align:center';
  credit.textContent = 'Armas 3D: Homie (AK-9), Prem Mane (9mm), D_U (MPX), AK (Mossberg500), Brahian SG (sniper) · sketchfab.com · CC BY 4.0, modificadas';
  const msg = document.getElementById('msg'); if (msg) msg.after(credit);
  // i: arma do jogo | k: escala | ry: giro (cano para frente) | g: cabo no modelo | t: cabo no jogo
  const LIST = [
    { i: 0, file: '/pistola.glb', k: 1.9, ry: Math.PI / 2, g: [-.0645, .063, 0], t: [0, -.13, .11] },
    { i: 1, file: '/ak9.glb', k: .24, ry: 0, g: [0, -.01, .43], t: [0, -.11, .09] },
    { i: 2, file: '/smg.glb', k: .1, ry: Math.PI / 2, g: [-1.18, -.76, 0], t: [0, -.1, .11] },
    { i: 3, file: '/doze.glb', k: .0088, ry: -Math.PI / 2, g: [27.9, -.3, 0], t: [0, -.06, .2] },
    { i: 4, file: '/sniper.glb', k: .07, ry: 0, g: [0, -1.14, -1.53], t: [0, -.105, .11] }
  ];
  const sobra = n => n === 'Low_12' || n === '919_0' || (n.includes('30rnd') && !n.includes('empty'));   // bala e carregador soltos
  function put(c, scene) {
    scene.traverse(o => {
      if (sobra(o.name)) o.visible = false;
      if (!o.isMesh) return;
      const src = o.material, map = src.map; if (map) { map.encoding = THREE.LinearEncoding; map.needsUpdate = true; }
      const color = map ? new THREE.Color(1.3, 1.3, 1.3) : src.color.clone().convertLinearToSRGB();
      o.material = new THREE.MeshLambertMaterial({ map, color }); o.frustumCulled = false;
    });
    const gun = new THREE.Group(); gun.add(scene); gun.rotation.y = c.ry; gun.scale.setScalar(c.k);
    const grip = new THREE.Vector3(...c.g).multiplyScalar(c.k).applyAxisAngle(new THREE.Vector3(0, 1, 0), c.ry);
    gun.position.set(...c.t).sub(grip);
    models[c.i].children.forEach(m => { if (m.userData.proc) m.visible = false; });
    models[c.i].add(gun);
  }
  let tries = 0;
  const wait = setInterval(() => {   // o carregador é baixado pelo bloco do soldado
    if (++tries > 100) return clearInterval(wait);
    if (!THREE.GLTFLoader) return; clearInterval(wait);
    const L = new THREE.GLTFLoader();
    LIST.forEach(c => L.load(c.file, g => { try { put(c, g.scene); } catch (e) { console.warn(e); } }, undefined, e => console.warn(c.file + ' não carregou', e)));
  }, 200);
})();

/* Mapa: sujeira nas paredes, variação no chão, acabamento no topo e pedras/mato. Só visual, sem colisão. */
(function () {
  'use strict';
  if (typeof MATS === 'undefined' || typeof staticMeshes === 'undefined') return;
  const done = new WeakSet(), extras = []; let seen = null;
  function weather(m, isGround) {
    if (!m || done.has(m)) return; done.add(m);
    m.onBeforeCompile = sh => {
      sh.vertexShader = 'varying vec3 wP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n wP = (modelMatrix * vec4(position,1.)).xyz;');
      sh.fragmentShader = `varying vec3 wP;
float mh(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); }
float mn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mh(i),mh(i+vec2(1,0)),f.x), mix(mh(i+vec2(0,1)),mh(i+1.),f.x), f.y); }
` + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
 vec2 q = vec2(wP.x + wP.y*.7, wP.z + wP.y*.4);
 diffuseColor.rgb *= .78 + .3*mn(q*.23) + .14*mn(q*1.7);
 ${isGround ? 'diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(.72,.62,.48), smoothstep(.5,.75,mn(wP.xz*.09)));'
      : 'diffuseColor.rgb *= mix(.55, 1., smoothstep(0., 1.3, wP.y + mn(q*2.5)*.5 - .25));'}`);
    };
    m.customProgramCacheKey = () => isGround ? 'chao' : 'parede'; m.needsUpdate = true;
  }
  function inst(geo, color, list) {
    if (!list.length) return;
    const me = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color }), list.length), o = new THREE.Object3D();
    list.forEach((p, i) => { o.position.set(p[0], p[1], p[2]); o.scale.set(p[3], p[4], p[5]); o.rotation.y = p[6] || 0; o.updateMatrix(); me.setMatrixAt(i, o.matrix); });
    me.frustumCulled = false; me.receiveShadow = true; scene.add(me); extras.push(me);
  }
  function decorate() {
    extras.splice(0).forEach(m => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); });
    const caps = boxes.filter(b => b[6] >= 1 && b[6] <= 3 && b[4] >= 2.5).map(b => [b[0], b[1] + b[4] / 2 + .06, b[2], b[3] + .22, .16, b[5] + .22]);
    inst(new THREE.BoxGeometry(1, 1, 1), 0x6d675c, caps);
    if (CFG.gfx === 'low') return;
    let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, rocks = [], grass = [];
    const free = (x, z) => !boxes.some(b => b[1] - b[4] / 2 < .5 && Math.abs(x - b[0]) < b[3] / 2 + .3 && Math.abs(z - b[2]) < b[5] / 2 + .3);
    for (let i = 0; i < 900; i++) {
      const x = (r() - .5) * 2 * LIM, z = (r() - .5) * 2 * LIM, k = .04 + r() * .09; if (!free(x, z)) continue;
      if (i < 250) rocks.push([x, k * .3, z, k, k * .6, k, r() * 6]);
      else for (let j = 0; j < 3; j++) grass.push([x + r() * .25, .09, z + r() * .25, 1, .6 + r(), 1, r() * 6]);
    }
    inst(new THREE.DodecahedronGeometry(1), 0x77736a, rocks);
    if (!/sand/.test(THEME.ground)) inst(new THREE.ConeGeometry(.035, .22, 3), 0x5a7a34, grass);
  }
  let gfx = null;
  setInterval(() => {
    Object.values(MATS).forEach(m => weather(m, false));
    if (ground) weather(ground.material, true);
    if (staticMeshes.length && (seen !== boxes || gfx !== CFG.gfx)) { seen = boxes; gfx = CFG.gfx; try { decorate(); } catch (e) { console.warn(e); } }
  }, 1000);
})();

/* Objetos 3D (CC BY 4.0, modificados) e texturas de chão (ambientCG, CC0). Colisões continuam as do maps.js.
   "Barrel & Crate" DJMaesen · sketchfab.com/3d-models/barrel-crate-ed9f90ec662b4b3c972b4567899b8293
   "Concrete Barrier" 3dsofsan · sketchfab.com/3d-models/concrete-barrier-c25d5825dc544c77866ce4853554fc93
   "Car wreck low-poly" vinrax · sketchfab.com/3d-models/car-wreck-low-poly-87cbb2ec7a994c2a9e7bd7a62f1f7ff3 */
(function () {
  'use strict';
  if (typeof buildStatic !== 'function') return;
  let A = null; const chao = {};
  const credit = document.createElement('div');
  credit.style.cssText = 'font-size:10px;opacity:.6;text-align:center';
  credit.textContent = 'Objetos 3D: DJMaesen, 3dsofsan, vinrax · sketchfab.com · CC BY 4.0, modificados';
  const msg = document.getElementById('msg'); if (msg) msg.after(credit);
  const texture = (src, flip) => { const t = new THREE.Texture(), i = new Image(); t.flipY = flip; i.onload = () => { t.image = i; t.needsUpdate = true; }; i.src = src; return t; };

  fetch('/objetos.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(j => {
    A = {};
    for (const k of ['caixa', 'barril', 'barreira', 'carro']) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(j[k].p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(j[k].u, 2)); g.computeVertexNormals();
      A[k] = { g, m: new THREE.MeshLambertMaterial({ map: texture(j[k].t, false), color: new THREE.Color(1.25, 1.25, 1.25), side: THREE.DoubleSide }) };
    }
    for (const k in j.chao) { const t = chao[k] = texture(j.chao[k], true); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; }
  }).catch(e => console.warn('objetos.json não carregou, mapa simples', e));

  const original = window.buildStatic;
  window.buildStatic = function (list) {
    if (!A) return original(list);
    const put = { caixa: [], barril: [], barreira: [], carro: [] }, rest = [];
    const cars = list.filter(b => b[6] === 6 && Math.abs(b[3] - 4.4) < .1);
    const onCar = b => cars.some(c => Math.abs(b[0] - c[0]) < 2.3 && Math.abs(b[2] - c[2]) < 1.5);
    // preenche a caixa de colisão com cópias do modelo, sem esticar demais: [x, y base, z, larg, alt, prof, giro]
    function fill(kind, b, step) {
      const [x, y, z, w, h, d] = b, nx = Math.max(1, Math.round(w / step)), nz = Math.max(1, Math.round(d / step)), ny = Math.max(1, Math.round(h / step));
      for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) for (let n = 0; n < ny; n++)
        put[kind].push([x - w / 2 + (i + .5) * w / nx, y - h / 2 + n * h / ny, z - d / 2 + (k + .5) * d / nz, w / nx, h / ny, d / nz, 0]);
    }
    for (const b of list) {
      const [x, y, z, w, h, d, t] = b;
      if (t === 6 && cars.includes(b)) put.carro.push([x, 0, z, w, 1.8, d + .2, 0]);
      else if ((t === 6 && Math.abs(w - 2.2) < .1) || (t === 10 && onCar(b))) continue;   // teto e rodas antigas do carro
      else if (t === 0 && Math.max(w, d, h) <= 3.2) fill('caixa', b, Math.min(w, d, h));
      else if (t === 16 && Math.abs(w - d) < .1 && w <= 4) put.barril.push([x, y - h / 2, z, w, h, d, 0]);
      else if (t === 1 && h <= 1.3 && y - h / 2 < .1 && Math.min(w, d) <= 1) {   // muretas viram barreiras de concreto
        const alongX = w >= d, len = alongX ? w : d, n = Math.max(1, Math.round(len / 2.2));
        for (let i = 0; i < n; i++) { const o = -len / 2 + (i + .5) * len / n; put.barreira.push([alongX ? x + o : x, 0, alongX ? z : z + o, len / n, h, alongX ? d : w, alongX ? 0 : Math.PI / 2]); }
      } else rest.push(b);
    }
    original(rest);
    const o = new THREE.Object3D();
    for (const k in put) {
      if (!put[k].length) continue;
      const me = new THREE.InstancedMesh(A[k].g, A[k].m, put[k].length);
      put[k].forEach((p, i) => { o.position.set(p[0], p[1], p[2]); o.rotation.y = p[6]; o.scale.set(p[3], p[4], p[5]); o.updateMatrix(); me.setMatrixAt(i, o.matrix); });
      me.frustumCulled = false; me.castShadow = me.receiveShadow = true; scene.add(me); staticMeshes.push(me);
    }
  };

  setInterval(() => {   // troca a textura do chão conforme o mapa
    if (!ground || !chao[THEME.ground]) return;
    const t = chao[THEME.ground]; if (ground.material.map === t) return;
    const rep = (LIM * 2 + 320) / (THEME.ground === 'asph' ? 8 : 4); t.repeat.set(rep, rep);
    ground.material.map = t; ground.material.needsUpdate = true;
  }, 500);
})();
