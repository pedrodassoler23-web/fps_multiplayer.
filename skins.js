// skins.js - catálogo de skins de soldado e banco permanente (Upstash Redis, opcional)
const PRICE = { comum: 300, rara: 700, epica: 1500, lendaria: 3000 };
const S = (id, name, rar, base, blobs, acc, col) => ({ id, kind: 's', name, rar, price: PRICE[rar], c: { base, blobs, acc, col } });
const SKINS = [
  { id: 's_default', kind: 's', name: 'Recruta', price: 0, c: null },
  S('s_ranger', 'Ranger', 'comum', '#4d5d2e', ['#2f3a1c', '#6b7a44'], ['boina'], 0x7a1f1f),
  S('s_dune', 'Duna', 'comum', '#b89c68', ['#d3bd8c', '#8a7248'], ['lenco', 'mochila'], 0x8a6d3b),
  S('s_city', 'Urbano', 'comum', '#70757a', ['#4a4f54', '#969ba0'], ['mascara'], 0x222428),
  S('s_frost', 'Geada', 'rara', '#dfe6ea', ['#aab8c2', '#ffffff'], ['capuz', 'mochila'], 0xcfd8de),
  S('s_night', 'Coruja', 'rara', '#1c2233', ['#2b3350', '#0c0f18'], ['nvg', 'antena'], 0x36ff7a),
  S('s_medic', 'Socorrista', 'rara', '#5a6b5a', ['#46564a'], ['mochila', 'cruz', 'boina'], 0xf2f2f2),
  S('s_juggernaut', 'Muralha', 'epica', '#3a3d40', ['#23262a'], ['ombros', 'placa', 'mascara'], 0x55595e),
  S('s_inferno', 'Inferno', 'epica', '#5a1010', ['#c23a10', '#220606'], ['chifres', 'mascara', 'ombros'], 0xff5a1f),
  S('s_cyber', 'Cyber', 'epica', '#101820', ['#0e3a4a'], ['viseira', 'antena', 'placa'], 0x17e0ff),
  S('s_gold', 'General Dourado', 'lendaria', '#3b3320', ['#d4a017', '#8a6a10'], ['crista', 'ombros', 'capa'], 0xf2c230),
  S('s_phantom', 'Fantasma', 'lendaria', '#0d0d12', ['#23232e'], ['capuz', 'viseira', 'capa'], 0xb04bff),
  S('s_titan', 'Titã', 'lendaria', '#20343f', ['#d8e4ea'], ['chifres', 'viseira', 'ombros', 'placa', 'capa'], 0x35b6ff)
];
const URL_ = process.env.UPSTASH_REDIS_REST_URL, TOK = process.env.UPSTASH_REDIS_REST_TOKEN;
async function cmd(args) {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: 'Bearer ' + TOK }, body: JSON.stringify(args), signal: AbortSignal.timeout(8000) });
  const j = await r.json(); if (!r.ok || j.error) throw new Error(j.error || r.status); return j.result;
}
module.exports = { SKINS, remote: URL_ && TOK ? { load: () => cmd(['GET', 'fps:db']), save: s => cmd(['SET', 'fps:db', s]) } : null };
