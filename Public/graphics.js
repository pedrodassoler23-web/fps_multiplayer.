/* graphics.js - ETAPA 1: gerenciador de modelos GLB + sombras melhores.
   Não altera o index.html. Se algo falhar, o jogo continua com o visual atual.
   Coloque em public/graphics.js */
(function () {
  'use strict';
  try { init(); } catch (e) { console.error('graphics.js falhou (o jogo continua normal):', e); }

  function init() {
    if (typeof THREE === 'undefined' || typeof renderer === 'undefined' || typeof scene === 'undefined' || typeof sun === 'undefined' || typeof CFG === 'undefined') {
      console.warn('graphics.js: jogo base não encontrado'); return;
    }

    // ---------- 1. Qualidade: sombras suaves só no nível ALTO ----------
    function enhance() {
      const soft = CFG.gfx === 'high', want = soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
      sun.shadow.normalBias = .02;                       // menos "listras" nas sombras
      if (renderer.shadowMap.type !== want) {
        renderer.shadowMap.type = want;
        if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
        scene.traverse(o => { if (o.material && !Array.isArray(o.material)) o.material.needsUpdate = true; });
      }
    }
    const _aq = window.applyQuality;                     // o jogo chama applyQuality ao trocar mapa ou gráficos
    window.applyQuality = function () { _aq.apply(this, arguments); enhance(); };
    enhance();

    // ---------- 2. Gerenciador de modelos GLB (com fallback) ----------
    // Uso futuro: GFX.model('soldier').then(obj => { if (obj) { ...usa... } else { ...modelo atual... } })
    const GLTF_URL = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js';
    const cache = {}; let loaderP = null;
    function loadScript(src) {
      return new Promise(res => { const s = document.createElement('script'); s.src = src; s.onload = () => res(true); s.onerror = () => res(false); document.head.appendChild(s); });
    }
    function getLoader() {
      if (!loaderP) loaderP = (THREE.GLTFLoader ? Promise.resolve(true) : loadScript(GLTF_URL)).then(ok => ok && THREE.GLTFLoader ? new THREE.GLTFLoader() : null);
      return loaderP;
    }
    window.GFX = {
      // devolve { scene, animations } ou null se o arquivo não existir (nunca dá erro)
      model(name) {
        if (cache[name]) return cache[name];
        return cache[name] = getLoader().then(L => L ? new Promise(res => L.load('/models/' + name + '.glb', g => res(g), undefined, () => res(null))) : null);
      },
      // cria uma cópia independente (para vários soldados usando o mesmo arquivo)
      clone(g) { return g ? THREE.SkeletonUtils ? THREE.SkeletonUtils.clone(g.scene) : g.scene.clone(true) : null; }
    };
    console.log('graphics.js pronto (etapa 1)');
  }
})();
