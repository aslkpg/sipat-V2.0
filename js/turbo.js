// SiPAT — kecepatan (skill gas-scale-turbo): cache stale-while-revalidate di klien, prefetch, sinkron per tabel.
let CACHE = {}, CSTR = {}; const LEER = /^(list|dash|opsi|docs|sync|boot|adm\.list|adm\.cari|log\.get|doc\.get|mig\.baca|mig\.scan)$/;
// Tampilkan data tersimpan SEKETIKA, lalu perbarui di latar belakang; gambar ulang hanya bila datanya berubah.
async function swr(a, d, draw) {
  const k = a + JSON.stringify(d), my = S.rq = (S.rq || 0) + 1; if (CACHE[k]) draw(CACHE[k]);
  const r = await call(a, d); if (!r) return; const s = JSON.stringify(r.data); CACHE[k] = r.data;
  if (CSTR[k] === s) return; CSTR[k] = s; if (my === S.rq) draw(r.data);
}
function prefetch(a, d) { return api(a, d).then(r => { if (r.success) { const k = a + JSON.stringify(d); CACHE[k] = r.data; CSTR[k] = JSON.stringify(r.data); } }).catch(() => 0); }
function prefetchAll() {                                    // muat halaman daftar lain saat idle → pindah menu terasa instan
  const ls = ['KP', 'PMK', 'Gelar'].filter(n => S.me.role === 'Admin' || S.opsi.akses.menu.indexOf(n) >= 0); let i = 0;
  const next = () => { if (i >= ls.length || !S.me) return; prefetch('list', { layanan: ls[i++], q: '', status: '', jenis: '', page: 1 }).then(() => setTimeout(next, 400)); }; setTimeout(next, 1200);
}
// Sinkron realtime: versi per tabel dibandingkan; hanya tampilan terkait yang dimuat ulang. Tertunda bila pengguna sedang mengisi/modal terbuka.
const TABEL_OPSI = ['Master_PD', 'Master_Golongan', 'Periode_KP', 'Pengaturan', 'Menu_Dinamis', 'Hak_Akses', 'Syarat_Dokumen'];
let _sb = false, _tk = 0;
async function sinkron() {
  if (!S.me || _sb || document.visibilityState !== 'visible') return; _sb = true;
  try {
    const r = await api('sync'); setSync(true); if (!r.success) return; const t = r.data.t || {}, p = S.vt;
    if (!p) { S.vt = t; return; } const ch = k => t[k] !== p[k], ada = Object.keys(t).some(ch); if (!ada) return;
    if (!$('#modal').hidden || document.activeElement.matches('input,textarea,select')) return;        // tunda; dicoba lagi di putaran berikut
    S.vt = t; CACHE = {}; CSTR = {};
    if (TABEL_OPSI.some(ch)) api('opsi').then(o => { if (o.success) { S.opsi = o.data; S.opsi.akses = S.opsi.akses || { menu: ['dash', 'KP', 'PMK', 'Gelar'], tombol: {} }; } });
    const rt = S.rt, L = ['KP', 'PMK', 'Gelar'];
    if (rt === 'dash') { if (L.some(ch)) vDash(); } else if (L.indexOf(rt) >= 0) { if (ch(rt)) vList(); } else if (rt.indexOf('adm_') === 0 && AC[rt.slice(4)] && AC[rt.slice(4)].t && ch(AC[rt.slice(4)].t)) vAdm(rt.slice(4));
  } catch (e) { setSync(false); } finally { _sb = false; }
}
setInterval(() => { _tk++; if (_tk * 5 >= (Date.now() - (S.act || 0) < 60000 ? 10 : 45)) { _tk = 0; sinkron(); } }, 5000);   // 10 dtk saat aktif, 45 dtk saat diam
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sinkron(); }); addEventListener('focus', sinkron);
// ===== Konfirmasi berupa modal (pengganti confirm() bawaan browser) =====
function konfirmasi(pesan, o) {
  o = o || {};
  return new Promise(ok => {
    const w = document.createElement('div'); w.className = 'scrim cfm';
    w.innerHTML = `<div class="modal sm" role="alertdialog" aria-modal="true"><div class="cfmi ${o.bahaya ? 'bahaya' : ''}">${o.bahaya ? '!' : '?'}</div><h3>${esc(o.judul || 'Konfirmasi')}</h3><p class="muted" style="margin:0 0 6px">${esc(pesan)}</p><div class="mf" style="justify-content:center"><button class="btn" data-v="0">${esc(o.batal || 'Batal')}</button><button class="btn pri ${o.bahaya ? 'danger' : ''}" data-v="1">${esc(o.ya || 'Ya, lanjutkan')}</button></div></div>`;
    const kd = e => { if (e.key === 'Escape') x(false); }, x = v => { document.removeEventListener('keydown', kd); w.remove(); ok(v); };
    document.addEventListener('keydown', kd); w.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) x(b.dataset.v === '1'); else if (e.target === w) x(false); });
    document.body.appendChild(w); w.querySelector('[data-v="1"]').focus();
  });
}
