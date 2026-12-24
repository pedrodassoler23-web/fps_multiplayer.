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
