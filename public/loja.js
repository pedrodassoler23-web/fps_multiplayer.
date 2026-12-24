/* loja.js - Loja, Coleção, Moedas e skins visíveis no multiplayer. Não altera hitbox, armas nem movimento. */
(function () {
  'use strict';
  if (typeof THREE === 'undefined' || typeof sock === 'undefined' || typeof makeSoldier === 'undefined') return;
  const RAR = { comum: ['Comum', '#a9b0a0'], rara: ['Rara', '#3a90f0'], epica: ['Épica', '#a94bf0'], lendaria: ['Lendária', '#f2b020'] };
  const get = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
  let PF = null, SK = [], ITEM = {}, tab = 'loja', sel = 's_default', view = null, model = null;

  // ---------- aparência ----------
  const mats = {}, flat = {};
  function skinMat(id) {
    if (mats[id]) return mats[id];
    const c = ITEM[id].c, cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
    x.fillStyle = c.base; x.fillRect(0, 0, 128, 128);
    c.blobs.forEach(col => { x.fillStyle = col; for (let i = 0; i < 22; i++) { x.beginPath(); x.ellipse(Math.random() * 115, Math.random() * 128, 5 + Math.random() * 9, 4 + Math.random() * 6, 0, 0, 7); x.fill(); } });
    x.fillStyle = '#fff'; x.fillRect(121, 0, 7, 128);   // peças lisas mantêm a própria cor
    const t = new THREE.CanvasTexture(cv); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
    return mats[id] = new THREE.MeshLambertMaterial({ map: t, vertexColors: true });
  }
  // peça: [largura, altura, profundidade, x, y, z]; frente = z negativo
  const ACC = {
    boina: [[.32, .07, .32, .03, .85, 0]], lenco: [[.3, .1, .3, 0, .57, 0]], mochila: [[.4, .42, .18, 0, .3, .34]],
    mascara: [[.2, .11, .06, 0, .64, -.11]], capuz: [[.36, .1, .34, 0, .86, .02], [.36, .34, .07, 0, .68, .17]],
    nvg: [[.06, .06, .14, -.05, .74, -.19], [.06, .06, .14, .05, .74, -.19]], antena: [[.015, .5, .015, -.14, .75, .3]],
    cruz: [[.18, .05, .02, 0, .32, .44], [.05, .18, .02, 0, .32, .44]], ombros: [[.2, .13, .24, -.32, .52, 0], [.2, .13, .24, .32, .52, 0]],
    placa: [[.4, .26, .08, 0, .3, -.2]], chifres: [[.05, .22, .05, -.14, .9, 0], [.05, .22, .05, .14, .9, 0]],
    viseira: [[.26, .07, .04, 0, .71, -.16]], crista: [[.05, .14, .3, 0, .9, 0]], capa: [[.5, .9, .03, 0, -.02, .45]]
  };
  function dress(g, id) {
    const u = g.userData, it = ITEM[id];
    if (u.acc) u.upper.remove(u.acc); u.acc = null;
    const m = it && it.c ? skinMat(id) : matSold;
    g.traverse(o => { if (o.isMesh && o !== u.gm && !o.userData.glb) o.material = m; });
    if (window.tintSoldier) window.tintSoldier(g, id);
    if (!it || !it.c || u.glb) return;   // no soldado 3D a skin é a camuflagem, sem blocos
    u.acc = new THREE.Group();
    const cm = flat[it.c.col] || (flat[it.c.col] = new THREE.MeshLambertMaterial({ color: it.c.col }));
    it.c.acc.forEach(a => ACC[a].forEach(p => { const me = new THREE.Mesh(new THREE.BoxGeometry(p[0], p[1], p[2]), cm); me.position.set(p[3], p[4], p[5]); u.acc.add(me); }));
    u.upper.add(u.acc);
  }
  sock.on('snap', list => {
    if (!SK.length) return;
    for (const p of list) { const g = others[p.id]; if (g && g.userData.sk !== p.sk) { g.userData.sk = p.sk; dress(g, p.sk); } }
  });

  // ---------- interface ----------
  const css = `#lj{position:fixed;inset:0;z-index:999;display:none;flex-direction:column;background:linear-gradient(160deg,#1a2112,#07090a);color:#e8e6d0;font-family:system-ui,sans-serif;padding:8px;animation:lja .25s}
#lj *{touch-action:pan-y}@keyframes lja{from{opacity:0;transform:translateY(12px)}}#lj button{width:auto;margin:0;padding:9px 12px;border:1px solid #ffffff30;border-radius:6px;background:#26301a;color:#fff;font-weight:700}
#lj .top{display:flex;gap:6px;align-items:center;flex-wrap:wrap}#lj .top b{margin-left:auto;color:#ffd24a}#lj button.on{background:#6f8438}
#lj .body{flex:1;min-height:0;display:flex;gap:8px;margin-top:8px}#lj .stage{width:42%;display:flex;flex-direction:column;gap:6px;text-align:center}
#lj canvas{width:100%;flex:1 1 0;height:0;min-height:0}#lj .grid{flex:1;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(105px,1fr));gap:6px;align-content:start}
#lj .card{border:2px solid;border-radius:8px;padding:8px 4px;text-align:center;background:#0006;font-size:12px}#lj .card.on{background:#ffffff22}
#lj .sw{height:28px;border-radius:4px;margin-bottom:4px}#ljm{display:flex;gap:6px}#ljm button{flex:1}
@media(orientation:portrait){#lj .body{flex-direction:column}#lj .stage{width:100%;height:46%}}`;
  document.head.insertAdjacentHTML('beforeend', '<style>' + css + '</style>');
  document.body.insertAdjacentHTML('beforeend', '<div id="lj"><div class="top"><button data-t="loja">LOJA</button><button data-t="col">COLEÇÃO</button><button data-t="coin">MOEDAS</button><b id="ljc">🪙 --</b><button data-t="x">✕</button></div><div class="body"><div class="stage"><canvas></canvas><div id="ljn"></div><button id="lja"></button></div><div class="grid"></div></div></div>');
  const root = document.getElementById('lj'), $ = s => root.querySelector(s), cfg = document.getElementById('bCfg');
  if (cfg) {
    cfg.insertAdjacentHTML('beforebegin', '<div id="ljm"><button data-t="loja">🛒 LOJA</button><button data-t="col">🎖 COLEÇÃO</button><button data-t="coin">🪙 MOEDAS</button></div>');
    document.querySelectorAll('#ljm button').forEach(b => b.onclick = () => open(b.dataset.t));
  }
  if (document.getElementById('mside')) { const d = document.getElementById('ljm'); if (d) d.style.display = 'none'; }   // o menu já tem o botão Loja; Coleção e Moedas ficam dentro dela
  root.querySelectorAll('.top button').forEach(b => b.onclick = () => b.dataset.t === 'x' ? root.style.display = 'none' : open(b.dataset.t));

  function preview() {
    if (!view) {
      const r = new THREE.WebGLRenderer({ canvas: $('canvas'), alpha: true }), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, .1, 20);
      cam.position.set(0, 1.15, -4.2); cam.lookAt(0, .95, 0);
      const l = new THREE.DirectionalLight(0xffffff, .8); l.position.set(2, 3, -3); sc.add(l, new THREE.AmbientLight(0xffffff, .65));
      view = { r, sc, cam };
    }
    if (model) view.sc.remove(model);
    model = makeSoldier(0x6f8438, ''); model.userData.aR.sh.rotation.x = .85; model.userData.aL.sh.rotation.x = 1.2; dress(model, sel); view.sc.add(model);
  }
  function loop(t) {
    if (root.style.display === 'none') return;
    requestAnimationFrame(loop);
    const c = $('canvas'), w = c.clientWidth, h = c.clientHeight;
    if (!model || !w || !h) return;
    view.r.setSize(w, h, false); view.cam.aspect = w / h; view.cam.updateProjectionMatrix(); model.rotation.y = t / 1500; view.r.render(view.sc, view.cam);
  }
  function open(t) {
    const was = root.style.display === 'flex'; tab = t; root.style.display = 'flex';
    if (PF && t !== 'coin') sel = t === 'col' ? PF.eq.s : (SK.find(i => i.price) || {}).id || sel;
    draw(); if (!was) requestAnimationFrame(loop);
  }
  function draw() {
    root.querySelectorAll('.top button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    $('#ljc').textContent = '🪙 ' + (PF ? PF.coins : '--');
    const grid = $('.grid'), act = $('#lja'); $('.stage').style.display = tab === 'coin' ? 'none' : '';
    if (tab === 'coin') {
      grid.innerHTML = [500, 1200, 3000, 7500].map(n => `<div class="card" style="border-color:#f2b020"><h3>🪙 ${n}</h3>Em breve</div>`).join(''); return;
    }
    if (!PF) { grid.textContent = 'Conectando ao servidor...'; act.style.display = 'none'; return; }
    const list = SK.filter(i => tab === 'col' ? PF.owned.includes(i.id) : i.price);
    grid.innerHTML = list.map(i => { const r = RAR[i.rar] || ['Padrão', '#777']; return `<div class="card ${i.id === sel ? 'on' : ''}" data-id="${i.id}" style="border-color:${r[1]}"><div class="sw" style="background:${i.c ? i.c.base : '#4a5232'}"></div><b>${i.name}</b><br><span style="color:${r[1]}">${r[0]}</span><br>${PF.eq.s === i.id ? '✔ EQUIPADA' : PF.owned.includes(i.id) ? 'Adquirida' : '🪙 ' + i.price}</div>`; }).join('');
    grid.querySelectorAll('.card').forEach(c => c.onclick = () => { sel = c.dataset.id; draw(); });
    const it = ITEM[sel], own = PF.owned.includes(sel), eq = PF.eq.s === sel;
    $('#ljn').textContent = it.name + (it.rar ? ' · ' + RAR[it.rar][0] : '');
    act.style.display = '';
    act.textContent = eq ? (sel === 's_default' ? 'EQUIPADA' : 'DESEQUIPAR') : own ? 'EQUIPAR' : PF.coins >= it.price ? 'COMPRAR 🪙 ' + it.price : 'FALTAM 🪙 ' + (it.price - PF.coins);
    act.disabled = (eq && sel === 's_default') || (!own && PF.coins < it.price);
    act.onclick = () => {
      act.disabled = true;
      const done = r => { if (r && !r.ok) alert(r.msg); draw(); };
      if (!own) sock.emit('x:buy', { id: sel }, done); else sock.emit('x:equip', eq ? { kind: 's' } : { kind: 's', id: sel }, done);
    };
    preview();
  }

  // ---------- perfil ----------
  function hello() { let bak = null; try { bak = JSON.parse(get('fpsBak') || 'null'); } catch (e) { } sock.emit('x:hello', { tok: get('fpsTok'), bak, key: new URLSearchParams(location.search).get('dono') }); }
  sock.on('connect', hello); if (sock.connected) hello();
  sock.on('x:profile', v => {
    if (v.cat) { SK = v.cat.filter(i => i.kind === 's'); SK.forEach(i => ITEM[i.id] = i); }
    if (v.tok) put('fpsTok', v.tok); if (v.bak) put('fpsBak', JSON.stringify(v.bak));
    PF = v; if (root.style.display === 'flex') draw();
  });
  sock.on('x:reward', r => {
    if (!r.coins && !r.msg) return;
    const d = document.createElement('div'); d.textContent = r.coins ? '🪙 +' + r.coins + ' · ' + r.lines.join(' · ') : r.msg;
    d.style.cssText = 'position:fixed;top:12%;left:50%;transform:translateX(-50%);z-index:998;background:#000c;color:#ffd24a;padding:10px 16px;border-radius:8px;text-align:center';
    document.body.appendChild(d); setTimeout(() => d.remove(), 6000);
  });
})();
