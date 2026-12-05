// SiPAT — logika frontend (vanilla JS). Data selalu dari GAS lewat api().
const $ = (s, e) => (e || document).querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NAMA = { KP: 'Kenaikan Pangkat', PMK: 'Penyesuaian Masa Kerja', Gelar: 'Pencantuman Gelar' };
const S = { me: null, rt: 'dash', q: '', status: '', jenis: '', page: 1, ver: '', opsi: null, idle: 0, ids: {}, act: Date.now() };
// kelas badge: 0 netral · 1 proses · 2 perbaikan · 3 batal · 4 ACC · 5 profil
const KLS = { 'Usulan Baru': 0, 'Peremajaan': 1, 'Profil PNS Telah Diperbaharui': 5, 'Usul': 1, 'Perbaikan Dokumen': 2, 'Perbaikan': 2, 'Batal Usul': 3, 'ACC': 4, 'Draft': 0, 'Dibatalkan': 3 };
const LBL_USER = { 'Usulan Baru': 'Menunggu Verifikasi', 'Peremajaan': 'Verifikasi BKD', 'Profil PNS Telah Diperbaharui': 'Verifikasi BKD', 'Perbaikan': 'Verifikasi BKD', 'Usul': 'Verifikasi BKN' };
const can = (n, t) => S.me.role === 'Admin' || (((S.opsi && S.opsi.akses) || { tombol: {} }).tombol[n] || []).indexOf(t) >= 0;
const awal = () => ['dash', 'KP', 'PMK', 'Gelar'].filter(k => S.me.role === 'Admin' || S.opsi.akses.menu.indexOf(k) >= 0)[0] || 'profil';
const badge = st => `<span class="b s${KLS[st] ?? 0}">${esc(S.me.role === 'User' ? (LBL_USER[st] || st) : st)}</span>`;

function toast(m, e) { const t = document.createElement('div'); t.className = 'sw ' + (e ? 'e' : 'ok'); t.setAttribute('role', 'status'); t.innerHTML = `<span class="swi">${e ? '✕' : '✓'}</span><span>${esc(m)}</span>`; $('#toast').appendChild(t); setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 260); }, 3200); }
function modal(h) { $('#mbox').innerHTML = h; $('#modal').hidden = false; }
function tutup() { $('#modal').hidden = true; $('#mbox').innerHTML = ''; }
async function call(a, d, okMsg) { if (!LEER.test(a)) { CACHE = {}; CSTR = {}; } try { const r = await api(a, d); if (!r.success) { toast(r.message || 'Terjadi kesalahan.', true); return null; } if (okMsg || r.message) toast(r.message || okMsg); return r; } catch (e) { toast(e.message || 'Gagal terhubung ke server.', true); setSync(false); return null; } }
function setSync(on) { const p = $('#sync'); p.classList.toggle('off', !on); p.lastChild.textContent = on ? 'Terhubung · sinkron otomatis' : 'Menyambung ulang…'; }

// ---------- Login & boot ----------
$('#fLogin').addEventListener('submit', async e => {
  e.preventDefault(); const b = $('#lbtn'); b.disabled = true; b.textContent = 'Memeriksa…'; $('#lerr').hidden = true;
  try { const r = await api('auth.login', { username: $('#lu').value, password: $('#lp').value }); if (r.success) { Sesi.t = r.data.token; await boot(); } else { $('#lerr').textContent = r.message; $('#lerr').hidden = false; } }
  catch (x) { $('#lerr').textContent = x.message; $('#lerr').hidden = false; }
  b.disabled = false; b.textContent = 'Masuk';
});
async function boot() {
  document.documentElement.dataset.theme = localStorage.getItem('sipat_theme') || 'light';
  if (!Sesi.t) { $('#login').hidden = false; return; }
  const r = await call('boot'); if (r) { S.me = r.data.me; S.opsi = r.data.opsi; if (r.data.dash) { CACHE['dash{}'] = r.data.dash; CSTR['dash{}'] = JSON.stringify(r.data.dash); } mulai(); } else { Sesi.t = ''; $('#login').hidden = false; }
}
async function mulai() {
  $('#login').hidden = true; $('#app').hidden = false; $('#wn').textContent = S.me.nama; $('#wr').textContent = S.me.role + (S.me.pd ? ' · ' + S.me.pd : '');
  if (!S.opsi) { const o = await call('opsi'); S.opsi = o ? o.data : { pd: [], gol: [], jenis: [], jabatan: [], univ: [], periode: {} }; } S.opsi.akses = S.opsi.akses || { menu: ['dash', 'KP', 'PMK', 'Gelar'], tombol: {} };
  $('#side').innerHTML = `<div class="brand"><span class="logo">S</span><div><b>SiPAT</b><small style="color:#fff9">Layanan Kepegawaian</small></div></div><nav>
    ${[['dash', 'Dashboard'], ['KP', 'Kenaikan Pangkat'], ['PMK', 'PMK'], ['Gelar', 'Pencantuman Gelar']].filter(x => S.me.role === 'Admin' || S.opsi.akses.menu.indexOf(x[0]) >= 0).map(x => `<a data-r="${x[0]}">${x[1]}</a>`).join('')}${S.me.role === 'Admin' ? '<div class="navlbl">Pengaturan</div>' + [['pd', 'Master PD'], ['gol', 'Master Golongan'], ['periode', 'Batas Waktu & Kuota'], ['syarat', 'Persyaratan Dokumen'], ['user', 'Manajemen User'], ['hak', 'Matriks Hak Akses'], ['menu', 'Menu Dinamis'], ['migrasi', 'Migrasi Data']].map(x => `<a data-r="adm_${x[0]}">${x[1]}</a>`).join('') : ''}${S.opsi.menu && S.opsi.menu.length ? '<div class="navlbl">Lainnya</div>' + S.opsi.menu.map((m, i) => `<a data-m="${i}">${esc(m.nama)} ↗</a>`).join('') : ''}<a data-r="profil">Profil</a></nav>
    <div class="out"><a id="logout">Keluar</a></div>`;
  $('#side').onclick = e => { const a = e.target.closest('a'); if (!a) return; if (a.dataset.m !== undefined) return bukaMenu(+a.dataset.m); if (a.id === 'logout') { Sesi.t = ''; location.reload(); return; } location.hash = a.dataset.r; document.body.classList.remove('nav'); };
  if (S.me.wajibGanti) toast('Demi keamanan, segera ganti password awal di menu Profil.', true);
<<<<<<< HEAD
  rute(); if (!S.me.wajibGanti) prefetchAll(); sinkron();   // pembanding versi data terbentuk segera setelah masuk
}
window.addEventListener('hashchange', () => { if (S.me) { S.q = S.status = S.jenis = ''; S.page = 1; rute(); } });
function rute() {
  S.seq = (S.seq || 0) + 1; S.rt = location.hash.slice(1) || awal(); if (S.me.wajibGanti && S.rt !== 'profil') { location.hash = 'profil'; return; } document.querySelectorAll('#side nav a').forEach(a => a.classList.toggle('on', a.dataset.r === S.rt));
=======
  rute(); prefetchAll(); sinkron();   // pembanding versi data terbentuk segera setelah masuk
}
window.addEventListener('hashchange', () => { if (S.me) { S.q = S.status = S.jenis = ''; S.page = 1; rute(); } });
function rute() {
  S.seq = (S.seq || 0) + 1; S.rt = location.hash.slice(1) || awal(); document.querySelectorAll('#side nav a').forEach(a => a.classList.toggle('on', a.dataset.r === S.rt));
>>>>>>> 751e795dd8a8e45bf4cdc3b6cd55fa5391fa5832
  $('#title').textContent = S.rt === 'dash' ? 'Dashboard' : S.rt === 'profil' ? 'Profil' : S.rt.indexOf('adm_') === 0 ? (AC[S.rt.slice(4)] || {}).j : NAMA[S.rt];
  $('#view').innerHTML = '<div class="skel"></div>'; (S.rt.indexOf('adm_') === 0 ? () => vAdm(S.rt.slice(4)) : ({ dash: vDash, profil: vProfil }[S.rt] || vList))();
}

// ---------- Dashboard ----------
async function vDash() { const q = S.seq; await swr('dash', {}, d => { if (q === S.seq) drawDash(d); }); }
<<<<<<< HEAD
function bannerPeriode(p) {
  const hr = ms => { const h = Math.ceil(ms / 36e5); return h >= 24 ? Math.ceil(h / 24) + ' hari' : h < 1 ? 'kurang dari 1 jam' : h + ' jam'; };
  let ket, pct = 0, jdl = 'Usulan Kenaikan Pangkat';
  if (p.terbuka) { jdl += ' · ' + p.nama; ket = 'Usulan sedang dibuka dan akan berakhir dalam <b>' + hr(p.sisaMs) + '</b> (batas ' + esc(p.batas) + ')'; pct = Math.max(0, Math.min(100, Math.round((1 - p.sisaMs / p.totalMs) * 100))); }
  else if (p.berikut) { jdl += ' · ' + p.berikut.nama; ket = 'Usulan dapat dimulai dalam <b>' + hr(p.berikut.ms) + '</b> lagi (mulai ' + esc(p.berikut.mulai) + ')'; }
  else ket = 'Belum ada periode usulan yang dijadwalkan.';
  return `<div class="banner"><b>${esc(jdl)}</b><br><small>${ket}</small><div class="bar" style="background:rgba(255,255,255,.25);margin:10px 0 0"><i style="width:${pct}%;background:#fff"></i></div></div>`;
}
function drawDash(d) {
  const p = d.periode || {};
  const ban = S.me.role === 'User' ? bannerPeriode(p)
=======
function drawDash(d) {
  const p = d.periode || {};
  const ban = S.me.role === 'User' ? `<div class="banner"><b>Usulan Kenaikan Pangkat${p.terbuka ? ' · ' + esc(p.nama) : ''}</b><br><small>${p.terbuka ? 'Usulan sedang dibuka hingga ' + esc(p.batas) : 'Periode usulan belum dibuka.'}</small></div>`
>>>>>>> 751e795dd8a8e45bf4cdc3b6cd55fa5391fa5832
    : `<div class="banner"><b>Selamat Datang, ${esc(S.me.nama)}</b><br><small>Ringkasan status usulan layanan kepegawaian (KP, PMK, dan PG).</small></div>`;
  const kartu = Object.keys(NAMA).map(n => { const c = d.layanan[n]; return `<div class="card"><b>${NAMA[n]}</b><div class="kpi">${c.total}</div><small>Total Usulan</small>
    <div class="stats"><span class="b s4">ACC ${c.acc}</span><span class="b s2">Perbaikan ${c.perbaikan}</span><span class="b s3">Batal Usul ${c.batal}</span></div><div>Belum Diverifikasi: <span class="b ${c.belum ? 's1' : 's0'}">${c.belum}</span></div></div>`; }).join('');
  const max = Math.max(1, ...d.top.map(x => x.n)), topHtml = () => d.top.length ? d.top.map(x => `<div style="display:flex;justify-content:space-between"><span>${esc(x.pd)}</span><b>${x.n}</b></div><div class="bar"><i style="width:${x.n / max * 100}%"></i></div>`).join('') : '<p class="muted">Belum ada data.</p>';
  const WR = [['KP', '#1E3A5F'], ['PMK', '#3B6EA8'], ['Gelar', '#D97706']], mx = Math.max(1, ...WR.flatMap(w => d.tren[w[0]]));
  const trenHtml = () => `<div style="display:flex;gap:6px;align-items:flex-end;overflow-x:auto;padding-bottom:4px">${d.tren.labels.map((l, i) => `<div style="flex:1;min-width:38px;text-align:center"><div style="display:flex;gap:2px;align-items:flex-end;justify-content:center;height:140px">${WR.map(w => `<i title="${w[0]}: ${d.tren[w[0]][i]}" style="width:9px;background:${w[1]};height:${d.tren[w[0]][i] / mx * 100}%;min-height:${d.tren[w[0]][i] ? 2 : 0}px;border-radius:2px 2px 0 0"></i>`).join('')}</div><small>${l}</small></div>`).join('')}</div><small>${WR.map(w => `<span style="color:${w[1]}">■</span> ${w[0]}`).join(' &nbsp; ')} · jumlah usulan per bulan</small>`;
  const top = `<div class="card"><b>Usulan per Perangkat Daerah</b><div class="stats"><button class="btn sm pri" id="t1">Top 10 PD</button><button class="btn sm" id="t2">Tren per Bulan</button></div><div id="tbody">${topHtml()}</div></div>`;
  const stat = Object.keys(NAMA).map(n => { const c = d.layanan[n], t = Math.max(1, c.total); return `<div style="margin-bottom:12px"><b>${n}</b> <small>${c.total} usulan</small><div class="bar" style="display:flex;height:12px"><i style="width:${c.belum / t * 100}%;background:#1E3A5F"></i><i style="width:${c.proses / t * 100}%;background:#3B6EA8"></i><i style="width:${c.perbaikan / t * 100}%;background:#D97706"></i><i style="width:${c.acc / t * 100}%;background:#16A34A"></i><i style="width:${c.batal / t * 100}%;background:#DC2626"></i></div></div>`; }).join('');
  $('#view').innerHTML = ban + `<div class="grid3">${kartu}</div>` + (S.me.role === 'User' ? '' : `<div class="grid2"><div class="card"><b>Perbandingan Status per Layanan</b><div style="margin-top:12px">${stat}</div><small>Belum diverifikasi · Proses BKD/BKN · Perbaikan · ACC · Batal Usul</small></div>${top}</div>`);
  if ($('#t1')) { const tab = k => { $('#tbody').innerHTML = k ? trenHtml() : topHtml(); $('#t1').classList.toggle('pri', !k); $('#t2').classList.toggle('pri', !!k); }; $('#t1').onclick = () => tab(0); $('#t2').onclick = () => tab(1); }
}

// ---------- Daftar usulan ----------
async function vList() { const q = S.seq, n = S.rt; await swr('list', { layanan: n, q: S.q, status: S.status, jenis: S.jenis, page: S.page }, d => { if (q === S.seq && n === S.rt) drawList(n, d); }); }
function drawList(n, d) {
  const p = d.periode;
  const bisaTambah = can(n, 'tambah') && (n !== 'KP' || (p && p.terbuka));
  const jenis = n === 'KP' ? `<select id="fj"><option value="">Jenis KP: Semua</option>${S.opsi.jenis.map(j => `<option ${S.jenis === j ? 'selected' : ''}>${esc(j)}</option>`).join('')}</select>` : '';
  const stat = S.me.role !== 'User' ? `<select id="fs"><option value="">Status: Semua</option>${['Usulan Baru', 'Peremajaan', 'Profil PNS Telah Diperbaharui', 'Usul', 'Perbaikan Dokumen', 'Perbaikan', 'Batal Usul', 'ACC'].map(s => `<option ${S.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>` : '';
  const kol = n === 'KP' ? ['Jenis KP', 'Periode', 'Golongan'] : n === 'Gelar' ? ['Golongan', 'Jabatan', 'Universitas'] : ['Golongan'];
  const sel = (r, k) => ({ 'Jenis KP': r.jenis, 'Periode': r.periode, 'Golongan': n === 'KP' ? esc(r.gol_lama) + ' → ' + esc(r.gol_baru) : r.gol_baru, 'Jabatan': r.jabatan, 'Universitas': r.universitas }[k]);
  const aksi = r => { const a = []; const u = S.me.role === 'User';
    if (!u && r.status !== 'Draft' && can(n, 'ver')) a.push(`<button class="btn pri sm" data-a="ver" data-id="${r.id}">Verifikasi</button>`);
    if (u && r.status === 'Perbaikan Dokumen' && can(n, 'edit')) a.push(`<button class="btn sm" data-a="edit" data-id="${r.id}">Edit</button>`);
    if (u && r.status === 'Draft' && can(n, 'tambah')) a.push(`<button class="btn sm" data-a="edit" data-id="${r.id}">Lanjutkan</button>`);
    if (can(n, 'paksa') && r.kunci_oleh) a.push(`<button class="btn sm" data-a="force" data-id="${r.id}">Buka Paksa</button>`);
    if (can(n, 'log') && r.status !== 'Draft') a.push(`<button class="btn sm" data-a="log" data-id="${r.id}">Log</button>`);
    if (can(n, 'hapus')) a.push(`<button class="btn sm" data-a="del" data-id="${r.id}">Hapus</button>`);
    return a.join(' '); };
  const baris = d.rows.map(r => `<tr class="${S.ids[r.id] === undefined && Object.keys(S.ids).length ? 'baru' : ''}"><td>${esc(r.tanggal_usul)}</td><td>${esc(r.pd)}</td><td><b>${esc(r.nama)}</b><br><span class="nip">${esc(r.nip)}</span></td>${kol.map(k => `<td>${sel(r, k) || '-'}</td>`).join('')}<td>${esc(r.tgl_verif || '-')}</td>
    <td>${badge(r.status)}${r.alasan ? `<span class="alasan">${esc(r.alasan)}</span>` : ''}${r.kunci_oleh ? `<span class="alasan">🔒 ${esc(r.kunci_oleh)}</span>` : ''}${r.pj && r.status !== 'Draft' ? `<span class="alasan">PJ: ${esc(r.pj)}</span>` : ''}</td><td style="white-space:nowrap">${aksi(r)}</td></tr>`).join('');
  d.rows.forEach(r => S.ids[r.id] = 1);
  const hal = Math.max(1, Math.ceil(d.total / d.per));
  $('#view').innerHTML = `<div class="tools"><input id="fq" placeholder="Cari Nama atau NIP…" value="${esc(S.q)}">${jenis}${stat}<button class="btn" id="xlsx">Export Excel</button><button class="btn" id="pdf">Export PDF</button><span style="flex:1"></span>
    ${n === 'KP' ? `<span class="pill">${p && p.terbuka ? 'Periode: ' + esc(p.nama) + ' · batas ' + esc(p.batas) : 'Periode usulan ditutup'}</span>` : ''}
    ${can(n, 'tambah') ? `<button class="btn pri" id="tambah" ${bisaTambah ? '' : 'disabled title="Di luar masa usulan"'}>+ Tambah Usulan</button>` : ''}</div>
    <div class="card tw"><table><thead><tr><th>Tanggal Usul</th><th>Perangkat Daerah</th><th>NIP / Nama</th>${kol.map(k => `<th>${k}</th>`).join('')}<th>Tgl Verifikasi</th><th>Status / Alasan</th><th>Aksi</th></tr></thead>
    <tbody>${baris || `<tr><td colspan="${kol.length + 6}" style="text-align:center;padding:30px" class="muted">Belum ada usulan.</td></tr>`}</tbody></table></div>
    <div class="pg"><small>Menampilkan ${d.rows.length} dari ${d.total} data</small><span><button class="btn sm" id="pv" ${S.page <= 1 ? 'disabled' : ''}>‹</button> <b>${S.page}/${hal}</b> <button class="btn sm" id="nx" ${S.page >= hal ? 'disabled' : ''}>›</button></span></div>`;
  let tm; $('#fq').oninput = e => { clearTimeout(tm); tm = setTimeout(() => { S.q = e.target.value; S.page = 1; vList().then(() => { const f = $('#fq'); f.focus(); f.setSelectionRange(f.value.length, f.value.length); }); }, 350); };
  if ($('#fj')) $('#fj').onchange = e => { S.jenis = e.target.value; S.page = 1; vList(); }; if ($('#fs')) $('#fs').onchange = e => { S.status = e.target.value; S.page = 1; vList(); };
  $('#xlsx').onclick = () => ekspor(n, 'xlsx'); $('#pdf').onclick = () => ekspor(n, 'pdf'); $('#pv').onclick = () => { S.page--; vList(); }; $('#nx').onclick = () => { S.page++; vList(); }; if ($('#tambah')) $('#tambah').onclick = () => fTambah(n);
  $('#view').onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; const id = b.dataset.id; ({ ver: () => mVerif(n, id), edit: () => mDocs(n, id), force: () => paksa(n, id), log: () => mLog(n, id), del: () => hapusU(n, id) })[b.dataset.a](); };
}

// ---------- Tambah usulan (2 langkah) ----------
function opt(a, ph) { return `<option value="">${ph}</option>` + a.map(x => `<option>${esc(x)}</option>`).join(''); }
function fTambah(n) {
  const kp = n === 'KP', pdsel = S.me.role === 'Admin' ? `<label>Perangkat Daerah<select id="f_pd">${opt(S.opsi.pd, 'Pilih PD')}</select></label>` : `<label>Perangkat Daerah<input value="${esc(S.me.pd)}" disabled></label>`;
  modal(`<div class="mh"><h3>Tambah Usulan ${NAMA[n]}</h3><button class="ico" onclick="tutup()">✕</button></div><small>Langkah 1 dari 2 · Data Pegawai</small><div style="height:10px"></div>
    ${kp ? `<label>Periode<input value="${esc(S.opsi.periode.nama || '')}" disabled></label>` : ''}${pdsel}
    <div class="row2"><label>NIP (18 digit)<input id="f_nip" inputmode="numeric" maxlength="18"></label><label>Nama<input id="f_nama"></label></div>
    ${kp ? `<label>Jenis KP<select id="f_jenis">${opt(S.opsi.jenis, 'Pilih Jenis KP')}</select></label><div class="row2"><label>Golongan Lama<select id="f_gl">${opt(S.opsi.gol, 'Pilih')}</select></label><label>Golongan Baru<select id="f_gb">${opt(S.opsi.gol, 'Pilih')}</select></label></div>`
      : `<label>Golongan<select id="f_gb">${opt(S.opsi.gol, 'Pilih')}</select></label>`}
    ${n === 'Gelar' ? `<div class="row2"><label>Jabatan<select id="f_jab">${opt(S.opsi.jabatan, 'Pilih')}</select></label><label>Universitas<select id="f_uni">${opt(S.opsi.univ, 'Pilih')}</select></label></div>` : ''}
    <div id="ferr" class="err" hidden></div><div class="mf"><button class="btn" onclick="tutup()">Batal</button><button class="btn pri" id="lanjut">Lanjut</button></div>`);
  $('#lanjut').onclick = async () => {
    const b = $('#lanjut'); b.disabled = true; $('#ferr').hidden = true;
    const v = id => ($('#' + id) || {}).value || '', r = await api('reserve', { layanan: n, pd: v('f_pd'), nip: v('f_nip'), nama: v('f_nama'), jenis: v('f_jenis'), gol_lama: v('f_gl'), gol_baru: v('f_gb'), jabatan: v('f_jab'), universitas: v('f_uni') }).catch(x => ({ success: false, message: x.message }));
    if (!r.success) { $('#ferr').textContent = r.message; $('#ferr').hidden = false; b.disabled = false; return; }
    mDocs(n, r.data.id);
  };
}

// ---------- Unggah dokumen / perbaikan ----------
async function mDocs(n, id) {
  const r = await call('docs', { layanan: n, id }); if (!r) return; const row = r.data.row, docs = r.data.docs, rev = row.status === 'Perbaikan Dokumen';
  const wajib = docs.filter(d => d.sifat === 'Wajib'), ada = wajib.filter(d => d.ada).length;
  modal(`<div class="mh"><h3>${rev ? 'Perbaikan Dokumen' : 'Unggah Dokumen'} · ${esc(row.nama)}</h3><button class="ico" onclick="tutup()">✕</button></div>
    ${rev && row.alasan ? `<div class="note warn"><b>Alasan verifikator:</b> ${esc(row.alasan)}</div>` : ''}${rev && n === 'KP' ? `<div class="stats"><span class="b s2">Perbaikan ke ${esc(row.jml_perbaikan || 0)} dari maks ${S.opsi.batas || 3}</span></div>` : ''}<small>Format PDF, maksimal 1 MB per file · NIP ${esc(row.nip)}</small><div style="height:8px"></div>
    ${docs.length ? docs.map((d, i) => `<div class="doc"><div><b>${esc(d.dokumen)}</b> <span class="b ${d.sifat === 'Wajib' ? 's1' : 's0'}">${d.sifat}</span><br><small id="st${i}">${d.ada ? '✓ ' + esc(d.file) : 'Belum diunggah'}</small></div><label class="btn sm" style="margin:0">Pilih PDF<input type="file" accept="application/pdf" hidden data-i="${i}"></label></div>`).join('') : '<div class="note">Belum ada persyaratan dokumen untuk usulan ini (Admin mengisinya di sheet Syarat_Dokumen).</div>'}
    <small id="cnt">${ada} dari ${wajib.length} dokumen wajib terunggah</small>
    <div class="mf">${row.status === 'Draft' ? '<button class="btn" id="bt">Batal Draft</button>' : '<button class="btn" onclick="tutup()">Tutup</button>'}<button class="btn pri" id="kirim" ${ada < wajib.length ? 'disabled' : ''}>${rev ? 'Kirim Perbaikan' : 'Kirim Usulan'}</button></div>`);
  let jml = ada; const upd = () => { $('#cnt').textContent = jml + ' dari ' + wajib.length + ' dokumen wajib terunggah'; $('#kirim').disabled = jml < wajib.length; };
  $('#mbox').onchange = async e => {
    const f = e.target.files && e.target.files[0]; if (!f) return; const i = +e.target.dataset.i, d = docs[i], st = $('#st' + i);
    if (f.size > 1048576) { st.textContent = 'Ukuran melebihi 1 MB'; return; } if (f.type !== 'application/pdf') { st.textContent = 'File harus PDF'; return; }
    st.textContent = 'Mengunggah…'; const b64 = await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1]); fr.readAsDataURL(f); });
    const x = await api('upload', { layanan: n, id, dokumen: d.dokumen, b64 }).catch(z => ({ success: false, message: z.message }));
    st.textContent = x.success ? '✓ ' + x.data.nama + ' (' + x.data.kb + ' KB)' : x.message; if (x.success && !d.ada) { d.ada = true; if (d.sifat === 'Wajib') jml++; upd(); }
  };
  if ($('#bt')) $('#bt').onclick = async () => { await call('draft.batal', { layanan: n, id }); tutup(); vList(); };
  $('#kirim').onclick = async () => { $('#kirim').disabled = true; const x = await call('submit', { layanan: n, id }); if (x) { tutup(); vList(); } else $('#kirim').disabled = false; };
}

// ---------- Verifikasi ----------
async function mVerif(n, id) {
  const r = await call('v.open', { layanan: n, id }); if (!r) return; const d = r.data, row = d.row, ro = d.readonly;
  modal(`<div class="mh"><h3>Verifikasi Usulan</h3><button class="ico" id="x">✕</button></div>
    <div class="note ${ro ? 'warn' : ''}">${ro ? '🔒 ' + esc(d.info) + ' (hanya lihat)' : '🔒 Anda sedang memverifikasi usulan ini · penanggung jawab: ' + esc(row.pj)}</div>
    <div class="split"><div><b>Dokumen</b><div style="margin:8px 0">${d.docs.map((x, i) => `<button class="btn sm" data-d="${i}" ${x.ada ? '' : 'disabled'}>${esc(x.dokumen)}${x.sifat === 'Wajib' ? ' *' : ''}</button>`).join(' ') || '<small>Tidak ada persyaratan.</small>'}</div><div class="stats"><button class="btn sm" id="dlone" disabled>⬇ Unduh dokumen ini</button><button class="btn sm" id="dlzip">⬇ Unduh Semua (ZIP)</button></div><iframe id="pdf" title="Pratinjau"></iframe></div>
    <div><div class="card" style="margin-bottom:12px"><b>${esc(row.nama)}</b><br><span class="nip">${esc(row.nip)}</span><br><small>${esc(row.pd)}${n === 'KP' ? ' · ' + esc(row.jenis) + ' · ' + esc(row.gol_lama) + ' → ' + esc(row.gol_baru) : ''}</small>
      ${n === 'KP' ? `<div class="stats"><span class="b s2">Perbaikan ke ${esc(row.jml_perbaikan || 0)} dari maks ${S.opsi.batas || 3}</span></div>` : ''}</div>
      <label>Status Verifikasi<select id="vs" ${ro ? 'disabled' : ''}>${['Peremajaan', 'Profil PNS Telah Diperbaharui', 'Usul', 'Perbaikan Dokumen', 'Batal Usul', 'ACC'].map(s => `<option ${row.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
      <label>Alasan / Catatan<textarea id="va" rows="4" ${ro ? 'disabled' : ''}>${esc(row.alasan)}</textarea></label>
      <div class="mf" style="justify-content:flex-start;flex-wrap:wrap"><button class="btn pri" id="vsv" ${ro ? 'disabled' : ''}>Simpan Verifikasi</button>${S.me.role === 'Admin' && ro && row.kunci_oleh ? '<button class="btn" id="vf">Buka Paksa</button>' : ''}</div></div></div>`);
  $('#x').onclick = tutup; $('#dlone').onclick = () => S.curDoc && unduhBlob(S.curDoc.nama, new Blob([S.curDoc.by], { type: 'application/pdf' })); $('#dlzip').onclick = () => unduhZip(n, id, d.docs, row, $('#dlzip'));
  $('#mbox').onclick = async e => { const b = e.target.closest('[data-d]'); if (!b) return; const x = await call('doc.get', { layanan: n, id, dokumen: d.docs[+b.dataset.d].dokumen }); if (!x) return;
    const by = Uint8Array.from(atob(x.data.b64), c => c.charCodeAt(0)); $('#pdf').src = URL.createObjectURL(new Blob([by], { type: 'application/pdf' })); S.curDoc = { nama: x.data.nama, by }; $('#dlone').disabled = false; };
  if (!ro) $('#vsv').onclick = async () => { const x = await call('v.save', { layanan: n, id, status: $('#vs').value, alasan: $('#va').value }); if (x) { tutup(); vList(); } };
  if ($('#vf')) $('#vf').onclick = async () => { if (await call('v.force', { layanan: n, id })) { tutup(); vList(); } };
}
async function mLog(n, id) {
  const r = await call('log.get', { layanan: n, id }); if (!r) return;
  modal(`<div class="mh"><h3>Log Aktivitas · ${esc(r.data.nama)}</h3><button class="ico" onclick="tutup()">✕</button></div>${r.data.rows.map(x => `<div class="doc" style="align-items:flex-start"><div><small>${esc(x.waktu)}</small><br><b>${esc(x.keterangan || x.aksi)}</b><br><small>Oleh: ${esc(x.pelaku)}</small></div>${badge(x.aksi)}</div>`).join('') || '<div class="note">Belum ada catatan.</div>'}<div class="mf"><button class="btn" onclick="tutup()">Tutup</button></div>`);
}
async function hapusU(n, id) { if (await konfirmasi('Usulan dihapus permanen. Berkas di Drive tidak ikut terhapus.', { judul: 'Hapus usulan?', bahaya: 1, ya: 'Ya, hapus' }) && await call('hapus', { layanan: n, id })) vList(); }
async function paksa(n, id) { if (await konfirmasi('Kunci verifikasi dibuka sehingga verifikator lain dapat memeriksa usulan ini.', { judul: 'Buka paksa kunci?', ya: 'Ya, buka paksa' }) && await call('v.force', { layanan: n, id })) vList(); }

// ---------- Profil ----------
function vProfil() {
  $('#view').innerHTML = `${S.me.wajibGanti ? '<div class="note warn" style="max-width:520px"><b>Wajib:</b> ganti password awal Anda sebelum memakai aplikasi.</div>' : ''}<div class="card" style="max-width:520px"><b>Informasi Akun</b><p>${esc(S.me.nama)} · ${esc(S.me.role)}${S.me.pd ? '<br>' + esc(S.me.pd) : ''}<br><small>Username: ${esc(S.me.username)}</small></p><hr style="border:0;border-top:1px solid var(--bd)"><b>Ubah Password</b><div style="height:8px"></div>
    <label>Password Lama<input id="p0" type="password" autocomplete="current-password"></label><label>Password Baru (min. 8, huruf + angka)<input id="p1" type="password" autocomplete="new-password"></label><label>Konfirmasi<input id="p2" type="password" autocomplete="new-password"></label>
    <button class="btn pri" id="ps">Simpan Password</button></div>`;
  $('#ps').onclick = async () => { if ($('#p1').value !== $('#p2').value) return toast('Konfirmasi password tidak sama.', true); const r = await call('auth.pwd', { lama: $('#p0').value, baru: $('#p1').value }); if (r) { if (r.data.token) Sesi.t = r.data.token; const wajib = S.me.wajibGanti; S.me.wajibGanti = false; ['p0', 'p1', 'p2'].forEach(i => $('#' + i).value = ''); if (wajib) { location.hash = awal(); prefetchAll(); } } };
}

// ---------- Sinkronisasi pintar (15 dtk aktif · 60 dtk diam · berhenti saat tab tersembunyi) ----------
// (sinkron realtime kini di js/turbo.js)
['click', 'keydown', 'scroll'].forEach(ev => addEventListener(ev, () => S.act = Date.now(), { passive: true }));
$('#eye').onclick = () => { const i = $('#lp'), on = i.type === 'password'; i.type = on ? 'text' : 'password'; $('#eyeOn').hidden = on; $('#eyeOff').hidden = !on; $('#eye').setAttribute('aria-pressed', on); $('#eye').setAttribute('aria-label', on ? 'Sembunyikan password' : 'Tampilkan password'); };
$('#burger').onclick = () => document.body.classList.toggle('nav'); $('#scrim2').onclick = () => document.body.classList.remove('nav');
$('#theme').onclick = () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; localStorage.setItem('sipat_theme', t); };
$('#modal').addEventListener('mousedown', e => { if (e.target.id === 'modal') tutup(); });

// ---------- PWA ----------
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => 0));
let _ip; addEventListener('beforeinstallprompt', e => { e.preventDefault(); _ip = e; $('#btnInstall').hidden = false; });
$('#btnInstall').onclick = async () => { if (_ip) { _ip.prompt(); await _ip.userChoice; _ip = null; $('#btnInstall').hidden = true; } };
boot();
