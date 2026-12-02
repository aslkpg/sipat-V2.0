// Klien REST: POST text/plain (tanpa preflight CORS), token di body, request baca kembar digabung (in-flight dedupe).
const Sesi = { get t() { return localStorage.getItem('sipat_t') || ''; }, set t(v) { v ? localStorage.setItem('sipat_t', v) : localStorage.removeItem('sipat_t'); } };
const _inflight = {}; let _epoch = 0;
async function api(action, data) {
  if (/GANTI|XXXX/.test(APP_CONFIG.GAS_URL)) throw new Error('Konfigurasi belum lengkap: isi GAS_URL di js/config.js');
  const baca = /^(list|dash|opsi|docs|sync)$/.test(action), key = _epoch + '|' + action + JSON.stringify(data || {});
  if (!baca) _epoch++; else if (_inflight[key]) return _inflight[key];
  const p = (async function () {
    const res = await fetch(APP_CONFIG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: action, token: Sesi.t, data: data || {} }) });
    const j = await res.json();
    if (j.code === 'AUTH' && action !== 'auth.login') { Sesi.t = ''; location.reload(); }
    return j;
  })();
  if (baca) { _inflight[key] = p; p.then(function () { delete _inflight[key]; }, function () { delete _inflight[key]; }); }
  return p;
}
