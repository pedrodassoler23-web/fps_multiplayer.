// public/botmode.js — modo "Jogar contra bots".
// Usa o que já existe no index.html ($, sock, start, selMap, AC, paused)
// e os eventos 'x:botmatch' e 'x:pause' do server.js. Não altera os outros modos.
(function () {
  'use strict';
  if (document.getElementById('bmOpen')) return;          // já foi carregado

  const cfgBtn = $('bCfg');
  if (!cfgBtn) return;

  // ---------- Botão e opções no menu (usam o mesmo estilo do menu) ----------
  const wrap = document.createElement('div');
  wrap.style.cssText = 'display:flex;flex-direction:column;gap:9px';
  wrap.innerHTML =
    '<button id="bmOpen">JOGAR CONTRA BOTS</button>' +
    '<div id="bmBox" style="display:none;flex-direction:column;gap:9px">' +
      '<div class="row">' +
        '<select id="bmDiff" aria-label="Dificuldade">' +
          '<option value="easy">Fácil</option>' +
          '<option value="med" selected>Médio</option>' +
          '<option value="hard">Difícil</option>' +
        '</select>' +
        '<select id="bmN" aria-label="Quantidade de bots">' +
          '<option value="2">2 bots</option>' +
          '<option value="4" selected>4 bots</option>' +
          '<option value="6">6 bots</option>' +
          '<option value="8">8 bots</option>' +
        '</select>' +
      '</div>' +
      '<button id="bmGo" class="go">COMEÇAR</button>' +
    '</div>';
  cfgBtn.parentNode.insertBefore(wrap, cfgBtn);

  $('bmOpen').onclick = () => {
    const box = $('bmBox');
    box.style.display = box.style.display === 'none' ? 'flex' : 'none';
  };

  // ---------- Começar a partida ----------
  let busy = false, solo = false, sentPause = false;

  function lock(on) {                                     // evita toque duplo enquanto o servidor responde
    busy = on;
    ['bmGo', 'bCreate', 'bJoin'].forEach(id => { $(id).disabled = on; });
  }

  $('bmGo').onclick = () => {
    if (busy || inRoom) return;
    lock(true);
    AC();                                                 // libera o som no Android
    $('msg').textContent = 'Criando partida...';
    const data = { name: $('name').value, map: selMap, n: +$('bmN').value, diff: $('bmDiff').value };

    sock.timeout(15000).emit('x:botmatch', data, (err, r) => {
      lock(false);
      if (err || !r) { $('msg').textContent = 'O servidor não respondeu. Tente de novo.'; return; }
      $('msg').textContent = '';
      start(r);                                           // mesma entrada usada pelo botão JOGAR
      if (!r.ok) return;

      solo = true;
      $('info').textContent = r.mapName.toUpperCase() + ' • CONTRA BOTS';
      $('info').style.pointerEvents = 'none';             // sala solo não aceita convidados
      const note = document.querySelector('#pause small');
      if (note) note.textContent = 'Os bots ficam parados enquanto o jogo está pausado.';
    });
  };

  // ---------- Pausa: congela os bots ----------
  setInterval(() => {
    if (!solo || paused === sentPause) return;
    sentPause = paused;
    sock.emit('x:pause', sentPause);
  }, 200);
})();
