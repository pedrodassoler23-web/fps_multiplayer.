/* menu.js — novo menu principal do FPS Mobile (militar: preto, cinza e laranja)
   Reaproveita os elementos reais do menu atual (mesmos IDs e handlers). Não toca em jogo, controles, armas, mapas ou multiplayer. */
(function () {
  'use strict';
  const menu = document.getElementById('menu'), $ = id => document.getElementById(id);
  const panel = menu && menu.querySelector('.panel');
  if (!menu || !panel || $('mtop')) return;
  if (['name', 'mode', 'max', 'wsel', 'maps', 'bCreate', 'code', 'bJoin', 'bCfg', 'msg'].some(i => !$(i))) return;
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const lab = t => el('div', 'lab', t);
  const btn = (t, c) => { const b = el('button', c, t); b.type = 'button'; return b; };

  // ---------- CSS ----------
  const css = `
:root{--or:#ff7a1a;--or2:#c85a00}
#menu{padding:0;flex-direction:column;justify-content:flex-start;background:#0b0a09;overflow:auto;-webkit-overflow-scrolling:touch}
#menu *{touch-action:pan-y}
#menu input,#menu select,#menu button{touch-action:manipulation}
#mbg{position:fixed;inset:0;z-index:0}
#mtop,#mmain{position:relative;z-index:1}
#mtop{display:flex;align-items:center;gap:10px;padding:8px 12px;padding-left:max(12px,env(safe-area-inset-left));padding-right:max(12px,env(safe-area-inset-right));background:linear-gradient(rgba(0,0,0,.8),rgba(0,0,0,0))}
#mav{width:42px;height:42px;flex:none;border:2px solid var(--or);border-radius:6px;background:#161616;display:grid;place-items:center;color:#8a8a8a}
#mlv{min-width:0;flex:0 1 220px}
#mnm{font-size:15px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#mlr{display:flex;align-items:center;gap:8px;font-size:11px;color:#bbb}
.mxp{flex:1;height:6px;background:#2a2a2a;border-radius:3px;overflow:hidden}
#mxpf{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--or2),var(--or))}
#mcoin{display:none;align-items:center;gap:6px;margin-left:auto;background:#0009;border:1px solid #ffffff2a;border-radius:6px;padding:6px 10px;font-weight:700}
#mcoin i{width:16px;height:16px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffe08a,#e0a010 60%,#8a5a00);display:block}
#mgear{margin-left:auto;width:42px;height:42px;padding:0!important;display:grid;place-items:center}
#mcoin+#mgear{margin-left:0}
#mmain{display:flex;gap:14px;flex:1;align-items:flex-start;padding:4px 14px 14px;padding-left:max(14px,env(safe-area-inset-left));padding-right:max(14px,env(safe-area-inset-right))}
#menu .panel{width:min(560px,100%);margin:0;display:grid;grid-template-columns:1fr 1fr;gap:8px 10px;align-content:start;background:rgba(10,10,10,.74);border:1px solid #ffffff1f;border-radius:10px;padding:12px}
#menu .panel>*{grid-column:1/-1;min-width:0}
#menu .panel>.h{grid-column:auto}
#menu h1{font-size:clamp(28px,6vw,42px);font-style:italic;font-weight:900;letter-spacing:1px;border:0;padding:0;text-shadow:0 3px 0 #000}
#menu h1 span{color:#ececec}#menu h1 b{color:var(--or)}
#menu .sub{margin:-6px 0 0;color:#9a9a9a;font-size:11px;letter-spacing:3px}
#menu .lbl{display:none}
.lab{font-size:12px;color:#cfcfcf;margin:0 0 3px}
.blk{min-width:0}
#menu input,#menu select{background:#0e0e0e;border:1px solid #ffffff22;color:#fff;border-radius:5px;padding:9px 10px;font-size:16px}
.nrow{display:flex;gap:4px}.nrow input{flex:1;min-width:0}
.pen{width:42px;flex:none;padding:0!important;font-size:18px!important;color:var(--or)!important}
.sw{display:flex;gap:4px;background:rgba(0,0,0,.45);border:1px solid #ffffff22;border-radius:6px;padding:3px}
#menu .sw button{width:36px;flex:none;padding:0;font-size:24px;line-height:1;color:var(--or);background:#1a1a1a;border:1px solid #ffffff1a;border-radius:4px}
#menu .sw select,.val{flex:1;min-width:0;text-align:center;text-align-last:center;-webkit-appearance:none;appearance:none;background:#0e0e0e;border:1px solid #ffffff14;color:#fff;font-size:15px;padding:8px 4px;border-radius:4px;display:block;width:auto}
.val{display:flex;align-items:center;justify-content:center}.val.on{color:var(--or);font-weight:700}
#menu button{background:linear-gradient(#2c2c2c,#181818);color:#eee;border:1px solid #ffffff24;border-radius:6px}
#maps{flex-direction:row!important;gap:5px!important}
#menu .mapc{flex:1;min-width:0;text-align:center;align-items:center;padding:8px 4px;font-size:12px;letter-spacing:0!important}
#menu .mapc span{display:none}
@media (min-height:640px){#menu .mapc span{display:block;font-size:10px;line-height:1.2}}
#menu .mapc.on{background:linear-gradient(#5a2d0a,#2a1405)!important;border-color:var(--or)!important;box-shadow:0 0 10px #ff7a1a55 inset}
#bopts{display:none;grid-template-columns:1fr 1fr;gap:8px 10px}
.botson #bopts{display:grid}
#bnote{grid-column:1/-1;font-size:11px;color:#a8a8a8}
.botson #bmode,.botson #bmax{opacity:.4;pointer-events:none}
#menu #bCreate{position:relative;font-size:26px;font-style:italic;font-weight:900;letter-spacing:3px;padding:12px;color:#fff;border:1px solid #ffb066;background:linear-gradient(#ff8a2a,#c24e00);clip-path:polygon(10px 0,100% 0,calc(100% - 10px) 100%,0 100%);box-shadow:0 0 18px #ff7a1a88;text-shadow:0 2px 0 #0006;animation:mglow 2.4s ease-in-out infinite}
#menu #bCreate::before{content:"";display:inline-block;margin-right:12px;border-left:20px solid #fff;border-top:12px solid transparent;border-bottom:12px solid transparent;vertical-align:-3px}
@keyframes mglow{50%{filter:brightness(1.18) drop-shadow(0 0 8px #ff7a1a)}}
#menu #bCfg{display:none}
#msg{min-height:16px}
#mside{margin-left:auto;width:min(30vw,250px);display:flex;flex-direction:column;gap:8px;align-self:flex-end}
#mside button{display:flex;align-items:center;gap:12px;padding:12px;font-size:15px;letter-spacing:0;text-align:left;background:rgba(14,14,14,.82)}
#mside svg{width:24px;height:24px;flex:none;color:#ddd}
#mside button:active,#menu .sw button:active,#menu .pen:active{background:#5a2d0a;border-color:var(--or)}
@media (orientation:portrait),(max-width:560px){
 #menu .panel{grid-template-columns:1fr}#menu .panel>.h{grid-column:1/-1}
 #mmain{flex-direction:column}#menu .panel{width:100%}
 #mside{width:100%;flex-direction:row;margin:0;align-self:stretch}#mside button{flex:1;flex-direction:column;gap:4px;font-size:12px;text-align:center;padding:10px 4px}
}
@media (orientation:landscape) and (max-height:480px){
 #menu h1{font-size:26px}#menu .sub{display:none}#menu .panel{padding:8px;gap:5px 8px}.lab{font-size:11px;margin-bottom:2px}
 #menu input,#menu .sw select,.val{padding:6px 4px;font-size:14px}#menu .sw button{width:30px}#menu #bCreate{font-size:20px;padding:8px}#mtop{padding-top:4px;padding-bottom:2px}
 #mav{width:34px;height:34px}#mgear{width:34px;height:34px}#mside button{padding:9px}
}
#cfg .panel{background:#111;border:1px solid #ffffff24;border-left:5px solid var(--or)}
#cfg h2,#pause h2{color:#eee}
#cfg button,#pause button{background:linear-gradient(#2c2c2c,#181818)!important;color:#eee!important;border-color:#ffffff30!important}
#pause{background:#070707ee}#pause button.out{background:#6a1f1f!important}
`;
  const st = el('style'); st.textContent = css; document.head.appendChild(st);

  // ---------- fundo (usa /menu-bg.jpg se existir; senão, cena em SVG) ----------
  const svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 900' preserveAspectRatio='xMidYMid slice'><defs><linearGradient id='s' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#14110f'/><stop offset='.45' stop-color='#4a3020'/><stop offset='.72' stop-color='#c9772a'/><stop offset='1' stop-color='#2a1a10'/></linearGradient><radialGradient id='g'><stop offset='0' stop-color='#ffd08a' stop-opacity='.9'/><stop offset='1' stop-color='#ff8a2a' stop-opacity='0'/></radialGradient><filter id='b'><feGaussianBlur stdDeviation='28'/></filter></defs><rect width='1600' height='900' fill='url(#s)'/><circle cx='930' cy='560' r='260' fill='url(#g)'/><g filter='url(#b)' fill='#0d0c0b' opacity='.75'><ellipse cx='500' cy='200' rx='360' ry='120'/><ellipse cx='1250' cy='150' rx='380' ry='110'/><ellipse cx='820' cy='400' rx='200' ry='90'/></g><g fill='#0b0a09'><rect x='860' y='450' width='12' height='280'/><rect x='940' y='450' width='12' height='280'/><rect x='835' y='380' width='140' height='70'/><polygon points='825,380 985,380 905,345'/><rect x='1280' y='480' width='320' height='260'/><rect x='1380' y='430' width='220' height='60'/><polygon points='0,520 140,470 260,540 360,500 420,720 0,720'/><ellipse cx='1060' cy='230' rx='72' ry='24'/><rect x='1120' y='222' width='120' height='8'/><polygon points='1230,222 1250,190 1262,194 1244,230'/><rect x='950' y='194' width='220' height='4'/><polygon points='0,720 1600,690 1600,900 0,900'/></g><ellipse cx='700' cy='700' rx='40' ry='70' fill='#ff7a1a' opacity='.55'/><g fill='#070707' stroke='#ff8a2a' stroke-opacity='.35' stroke-width='3'><circle cx='1230' cy='300' r='62'/><path d='M1040 900 Q1050 470 1230 390 Q1400 470 1440 900 Z'/></g><line x1='1120' y1='700' x2='1430' y2='500' stroke='#070707' stroke-width='28' stroke-linecap='round'/></svg>";
  const bg = el('div'); bg.id = 'mbg';
  bg.style.background = "linear-gradient(90deg,rgba(0,0,0,.85) 0,rgba(0,0,0,.5) 50%,rgba(0,0,0,.05) 85%),url(/menu-bg.jpg) center right/cover no-repeat,url(\"data:image/svg+xml," + encodeURIComponent(svg) + "\") center/cover no-repeat,#0b0a09";

  // ---------- barra superior: perfil, nível, moedas, config ----------
  const ico = {
    user: "<svg width='26' height='26' viewBox='0 0 24 24' fill='currentColor'><circle cx='12' cy='8' r='4.5'/><path d='M3 22c0-5 4-8 9-8s9 3 9 8z'/></svg>",
    gear: "<svg viewBox='0 0 24 24'><circle cx='12' cy='12' r='8' fill='none' stroke='currentColor' stroke-width='4' stroke-dasharray='3.1 3.1'/><circle cx='12' cy='12' r='5.5' fill='currentColor'/><circle cx='12' cy='12' r='2.2' fill='#111'/></svg>",
    cart: "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'><path d='M2 4h3l2.5 11h10.5l2-8H6.5'/><circle cx='9' cy='19.5' r='1.6' fill='currentColor'/><circle cx='17' cy='19.5' r='1.6' fill='currentColor'/></svg>",
    bars: "<svg viewBox='0 0 24 24' fill='currentColor'><rect x='3' y='11' width='5' height='10'/><rect x='10' y='3' width='5' height='18'/><rect x='17' y='8' width='5' height='13'/></svg>"
  };
  const top = el('div'); top.id = 'mtop';
  top.innerHTML = "<div id='mav'>" + ico.user + "</div><div id='mlv'><div id='mnm'></div><div id='mlr'><span id='mlvl'>Nível 1</span><span class='mxp'><i id='mxpf'></i></span><span id='mxpt'>0 / 100</span></div></div><div id='mcoin'><i></i><span id='mcn'>0</span></div>";
  const gear = btn(ico.gear, ''); gear.id = 'mgear'; gear.setAttribute('aria-label', 'Configurações'); gear.firstChild.style.cssText = 'width:24px;height:24px'; top.appendChild(gear);

  // ---------- reorganiza os elementos REAIS do painel ----------
  const h1 = panel.querySelector('h1'); if (h1) h1.innerHTML = '<span>FPS</span> <b>MOBILE</b>';
  const oldMode = $('mode').parentElement, joinRow = $('code').parentElement, create = $('bCreate');
  const put = n => panel.insertBefore(n, create);

  const nameBlk = el('div', 'blk'); nameBlk.append(lab('Seu Nome:'));
  const nrow = el('div', 'nrow'), pen = btn('✎', 'pen'); pen.setAttribute('aria-label', 'Editar nome');
  pen.onclick = () => { $('name').focus(); try { $('name').select(); } catch (e) { } };
  nrow.append($('name'), pen); nameBlk.append(nrow); put(nameBlk);

  const selBlk = (sel, label, id) => {
    const b = el('div', 'blk h'); if (id) b.id = id; b.append(lab(label));
    const sw = el('div', 'sw'), p = btn('‹'), n = btn('›');
    const step = d => { const k = sel.options.length; if (!k) return; sel.selectedIndex = (sel.selectedIndex + d + k) % k; sel.dispatchEvent(new Event('change', { bubbles: true })); };
    p.onclick = () => step(-1); n.onclick = () => step(1); sw.append(p, sel, n); b.append(sw); return b;
  };
  put(selBlk($('mode'), 'Modo de Jogo:', 'bmode'));
  put(selBlk($('max'), 'Jogadores na sala:', 'bmax'));
  put(selBlk($('wsel'), 'Arma inicial:'));
  if (oldMode && oldMode !== panel && !oldMode.children.length) oldMode.remove();
  const mapBlk = el('div', 'blk'); mapBlk.append(lab('Mapa:'), $('maps')); put(mapBlk);

  // ---------- bots (usa o sistema real do servidor: x:botmatch) ----------
  const S = { bots: 0, n: 4, diff: 'med' };
  try { Object.assign(S, JSON.parse(localStorage.fpsMenu || '{}')); } catch (e) { }
  const save = () => { try { localStorage.fpsMenu = JSON.stringify(S); } catch (e) { } };
  const cyc = (label, opts, key, cls, after) => {
    const b = el('div', 'blk ' + (cls || '')); b.append(lab(label));
    const sw = el('div', 'sw'), p = btn('‹'), n = btn('›'), v = el('div', 'val');
    const idx = () => Math.max(0, opts.findIndex(o => o[0] === S[key]));
    const upd = () => { v.textContent = opts[idx()][1]; if (key === 'bots') { v.classList.toggle('on', !!S.bots); panel.classList.toggle('botson', !!S.bots); } };
    const step = d => { S[key] = opts[(idx() + d + opts.length) % opts.length][0]; save(); upd(); };
    p.onclick = () => step(-1); n.onclick = () => step(1); sw.append(p, v, n); b.append(sw); upd(); return b;
  };
  put(cyc('Jogar com Bots:', [[0, 'Desativado'], [1, 'Ativado']], 'bots', 'h'));
  const bopts = el('div'); bopts.id = 'bopts';
  bopts.append(cyc('Quantidade de bots:', [[2, '2'], [4, '4'], [6, '6'], [8, '8']], 'n'), cyc('Dificuldade:', [['easy', 'Fácil'], ['med', 'Médio'], ['hard', 'Difícil']], 'diff'), el('div', '', 'Contra bots a partida é solo, cada um por si.'));
  bopts.lastChild.id = 'bnote'; put(bopts);

  const jl = lab('Entrar numa sala:'); panel.insertBefore(jl, joinRow);

  // JOGAR com bots ativados: usa o evento real do servidor. Sem bots, o handler original continua igual.
  menu.addEventListener('click', e => {
    if (!S.bots || !e.target.closest('#bCreate')) return;
    e.stopPropagation(); e.preventDefault();
    try { AC(); } catch (x) { }
    $('msg').textContent = '';
    sock.emit('x:botmatch', { name: $('name').value, n: S.n, diff: S.diff, map: selMap }, start);
  }, true);

  // ---------- botões laterais ----------
  const extra = (re, nome) => {
    const skip = ['bCreate', 'bJoin', 'bCfg', 'bCfg2', 'bCfgOk', 'bResume', 'bLeave'];
    const all = [...document.querySelectorAll('button,a,[role=button],.btn,div,span')].filter(n => {
      if (n.closest('#mtop,#mside') || skip.includes(n.id) || n.classList.contains('mapc') || n.classList.contains('lab')) return false;
      const t = (n.textContent || '').trim(); return t.length > 0 && t.length <= 40 && re.test(t) && (n.children.length === 0 || n.tagName === 'BUTTON');
    });
    const f = all.find(n => /^(BUTTON|A)$/.test(n.tagName) || n.getAttribute('role') === 'button' || n.classList.contains('btn')) || all[0];
    if (f) { f.click(); return; }
    $('msg').textContent = nome + ' ainda não está disponível nesta versão.';
  };
  const side = el('div'); side.id = 'mside';
  [['Configurações', ico.gear, () => $('bCfg').click()], ['Loja', ico.cart, () => extra(/loja|shop/i, 'Loja')], ['Perfil', ico.bars, () => extra(/perfil|profile|miss/i, 'Perfil')]].forEach(([t, i, f]) => { const b = btn(i + '<span>' + t + '</span>'); b.onclick = f; side.appendChild(b); });
  gear.onclick = () => $('bCfg').click();

  const main = el('div'); main.id = 'mmain'; menu.insertBefore(main, panel); main.append(panel, side);
  menu.insertBefore(top, main); menu.insertBefore(bg, top);

  // ---------- nome, nível, moedas ----------
  const nm = () => { $('mnm').textContent = $('name').value.trim() || 'Nome do Jogador'; };
  $('name').addEventListener('input', nm);
  $('name').addEventListener('change', () => { try { localStorage.nome = $('name').value; } catch (e) { } });
  nm();
  // Nível apenas visual, calculado das estatísticas reais do servidor (o servidor não tem sistema de nível).
  const lv = s => {
    const xp = (s.k || 0) * 10 + (s.a || 0) * 5 + (s.m || 0) * 20 + (s.w || 0) * 50; let l = 1, need = 100, left = xp;
    while (left >= need) { left -= need; l++; need = 100 + (l - 1) * 50; } return { l, left, need };
  };
  try {
    sock.on('x:profile', v => {
      if (!v) return;
      if (typeof v.coins === 'number') { $('mcoin').style.display = 'flex'; $('mcn').textContent = v.coins; }
      if (v.st) { const r = lv(v.st); $('mlvl').textContent = 'Nível ' + r.l; $('mxpf').style.width = Math.round(r.left / r.need * 100) + '%'; $('mxpt').textContent = r.left + ' / ' + r.need; }
    });
  } catch (e) { }

  // pausar com bots congela os bots (evento já existente no servidor; só vale na sala solo)
  if (typeof window.setPause === 'function') {
    const o = window.setPause;
    window.setPause = function (on) { o.apply(this, arguments); try { sock.emit('x:pause', !!on); } catch (e) { } };
  }
})();
