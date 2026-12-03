// SiPAT — halaman Admin: satu mesin CRUD generik untuk semua tabel master/pengaturan.
const AC = {
  pd: { pg: 1, t: 'Master_PD', j: 'Master Perangkat Daerah', f: [{ k: 'kode', l: 'Kode PD', ro: 1, ph: 'Otomatis' }, { k: 'nama', l: 'Nama Perangkat Daerah' }] },
  gol: { pg: 1, t: 'Master_Golongan', j: 'Master Golongan', f: [{ k: 'golongan', l: 'Golongan (mis. III/c)', kro: 1 }, { k: 'nama', l: 'Nama Pangkat (mis. Penata)' }, { k: 'urutan', l: 'Urutan Hierarki (angka, makin besar makin tinggi)' }] },
  periode: { t: 'Periode_KP', j: 'Batas Waktu & Kuota Perbaikan', f: [{ k: 'nama', l: 'Nama Periode (mis. Januari 2027)', kro: 1 }, { k: 'mulai', l: 'Tanggal & Jam Mulai Usul', dt: 1 }, { k: 'batas', l: 'Tanggal & Jam Batas Usul', dt: 1 }, { k: 'aktif', l: 'Aktif', o: ['YA', 'TIDAK'] }] },
  syarat: { pg: 1, t: 'Syarat_Dokumen', j: 'Persyaratan Dokumen', f: [{ k: 'layanan', l: 'Layanan', o: ['KP', 'PMK', 'Gelar'] }, { k: 'param', l: 'Berlaku untuk', sp: 1 }, { k: 'dokumen', l: 'Nama Dokumen' }, { k: 'sifat', l: 'Sifat', o: ['Wajib', 'Opsional'] }] },
  user: { pg: 1, t: 'Users', j: 'Manajemen User', f: [{ k: 'username', l: 'Username', kro: 1 }, { k: 'nama', l: 'Nama Lengkap' }, { k: 'role', l: 'Role', o: ['Admin', 'Verifikator', 'User'] }, { k: 'pd', l: 'Perangkat Daerah (untuk User)', op: 1 }, { k: 'wilayah', l: 'Wilayah (* = semua PD · AUTO = ikut pembagian otomatis · atau nama PD dipisah ;)' }, { k: 'aktif', l: 'Status', o: ['YA', 'TIDAK'] }, { k: 'email', l: 'Email (opsional, untuk notifikasi status usulan)' }, { k: 'password', l: 'Password (kosongkan jika tidak diubah)', pw: 1 }] },
  menu: { t: 'Menu_Dinamis', j: 'Menu Dinamis', f: [{ k: 'nama', l: 'Nama Menu' }, { k: 'url', l: 'URL Tujuan (https://…)' }, { k: 'mode', l: 'Mode Tampil', o: ['Modal', 'Tab Baru'] }, { k: 'role', l: 'Role Pengakses (* atau Admin;Verifikator;User)' }] }
};
const KEYF = { Master_PD: 'kode', Master_Golongan: 'golongan', Periode_KP: 'nama', Syarat_Dokumen: 'id', Menu_Dinamis: 'id', Users: 'username' };
let _adm = null;
AC.hak = { t: '', j: 'Matriks Hak Akses', f: [] };
AC.migrasi = { t: '', j: 'Migrasi Data', f: [] };
async function refreshOpsi() { const o = await call('opsi'); if (o) S.opsi = o.data; }
async function vAdm(c) {
  if (c === 'migrasi') return vMigrasi(); if (c === 'hak') return vHak();
  const cfg = AC[c]; if (!cfg) { $('#view').innerHTML = '<div class="card">Halaman tidak ditemukan.</div>'; return; }
  const q = S.seq; await swr('adm.list', { t: cfg.t }, d => { if (q === S.seq && S.rt === 'adm_' + c) drawAdm(c, d.rows); });
}
const AF = {};   // status filter/halaman per tabel (bertahan saat data diperbarui otomatis)
function paramTxt(l, p) { if (!p) return 'Semua'; const x = p.split('|'), a = x[0] ? x[0].split(';').join(', ') : 'semua', b = x[1] ? x[1].split(';').join(', ') : 'semua'; return l === 'KP' ? 'Jenis: ' + a + ' · Golongan Baru: ' + b : l === 'Gelar' ? 'Jabatan: ' + a + ' · Universitas: ' + b : 'Semua'; }
function drawAdm(c, all) {
  const cfg = AC[c], pg = !!cfg.pg, st = AF[c] = AF[c] || { q: '', a: '', b: '', p: 1, per: 10 }, cols = cfg.f.filter(f => !f.pw), k = KEYF[cfg.t];
  const val = (x, f) => c === 'syarat' && f.k === 'param' ? paramTxt(x.layanan, x.param) : f.k === 'aktif' ? (x.aktif === 'TIDAK' ? 'Nonaktif' : 'Aktif') : (x[f.k] || '');
  const rows = all.slice(); if (c === 'syarat') rows.sort((a, b) => (a.layanan + a.dokumen).localeCompare(b.layanan + b.dokumen)); if (c === 'gol') rows.sort((a, b) => b.urutan - a.urutan);
  const sel = (id, v, o) => `<select id="${id}" class="sm" style="width:auto">${o.map(x => `<option value="${esc(x[0])}" ${v === x[0] ? 'selected' : ''}>${esc(x[1])}</option>`).join('')}</select>`;
  const filt = !pg ? '' : `<input id="aq" placeholder="Cari…" value="${esc(st.q)}" style="max-width:240px">` + (c === 'user' ? sel('fa', st.a, [['', 'Semua Role'], ['Admin', 'Admin'], ['Verifikator', 'Verifikator'], ['User', 'User']]) + sel('fb', st.b, [['', 'Semua Status'], ['YA', 'Aktif'], ['TIDAK', 'Nonaktif']]) + '<button class="btn" id="abagi" title="Bagikan usulan aktif tanpa penanggung jawab secara merata ke user berwilayah AUTO">Bagikan Otomatis</button>' : c === 'syarat' ? sel('fa', st.a, [['', 'Semua Layanan'], ['KP', 'KP'], ['PMK', 'PMK'], ['Gelar', 'Pencantuman Gelar']]) : '');
  $('#view').innerHTML = `<div class="tools"><b style="font-size:16px">${cfg.j}</b><span style="flex:1"></span>${filt}<button class="btn pri" id="atambah">+ Tambah</button></div><div id="atab"></div>`;
  let cur = [];
  const tabel = () => {
    let a = rows; if (pg) { const q = st.q.toLowerCase(); if (q) a = a.filter(x => cols.map(f => val(x, f)).join(' ').toLowerCase().indexOf(q) >= 0); if (c === 'user') { if (st.a) a = a.filter(x => x.role === st.a); if (st.b) a = a.filter(x => (x.aktif === 'TIDAK' ? 'TIDAK' : 'YA') === st.b); } if (c === 'syarat' && st.a) a = a.filter(x => x.layanan === st.a); }
    cur = a; const per = pg ? st.per : 1e6, hal = Math.max(1, Math.ceil(a.length / per)); if (st.p > hal) st.p = hal; const s0 = (st.p - 1) * per, pageRows = a.slice(s0, s0 + per);
    $('#atab').innerHTML = `<div class="card tw"><table><thead><tr>${cols.map(f => `<th>${esc(f.l.replace(/ \(.*/, ''))}</th>`).join('')}<th>Aksi</th></tr></thead><tbody>${pageRows.map((x, i) => `<tr>${cols.map(f => `<td>${f.k === 'sifat' ? `<span class="b ${x.sifat === 'Wajib' ? 's1' : 's0'}">${esc(x.sifat)}</span>` : f.k === 'aktif' ? `<span class="b ${x.aktif === 'TIDAK' ? 's3' : 's4'}">${val(x, f)}</span>` : esc(val(x, f) || '-')}</td>`).join('')}<td style="white-space:nowrap"><button class="btn sm" data-e="${s0 + i}">Ubah</button> <button class="btn sm" data-x="${s0 + i}">Hapus</button></td></tr>`).join('') || `<tr><td colspan="${cols.length + 1}" style="text-align:center;padding:26px" class="muted">${all.length ? 'Tidak ada data yang cocok dengan filter.' : 'Belum ada data.'}</td></tr>`}</tbody></table></div>
      ${pg ? `<div class="pg"><small>Menampilkan ${a.length ? s0 + 1 : 0}–${Math.min(s0 + per, a.length)} dari ${a.length} data</small><span>Per halaman <select id="aper" class="sm">${[10, 25, 50].map(n => `<option ${st.per === n ? 'selected' : ''}>${n}</option>`).join('')}</select> <button class="btn sm" id="ap" ${st.p <= 1 ? 'disabled' : ''}>‹</button> <b>${st.p}/${hal}</b> <button class="btn sm" id="an" ${st.p >= hal ? 'disabled' : ''}>›</button></span></div>` : ''}`;
    if (pg) { $('#aper').onchange = e => { st.per = +e.target.value; st.p = 1; tabel(); }; $('#ap').onclick = () => { st.p--; tabel(); }; $('#an').onclick = () => { st.p++; tabel(); }; }
  };
  tabel(); $('#atambah').onclick = () => fAdm(c, null);
  if (pg) { let tm; $('#aq').oninput = e => { clearTimeout(tm); tm = setTimeout(() => { st.q = e.target.value; st.p = 1; tabel(); }, 220); }; if ($('#fa')) $('#fa').onchange = e => { st.a = e.target.value; st.p = 1; tabel(); }; if ($('#fb')) $('#fb').onchange = e => { st.b = e.target.value; st.p = 1; tabel(); }; }
  if ($('#abagi')) $('#abagi').onclick = async () => { if (await konfirmasi('Semua usulan aktif yang belum punya penanggung jawab dibagikan merata (beban terkecil dulu) ke user berwilayah AUTO.', { judul: 'Bagikan usulan sekarang?', ya: 'Ya, bagikan' })) { const r = await call('adm.bagi', {}); if (r) { const x = Object.keys(r.data.per).map(k => k + ': ' + r.data.per[k]).join(' · '); if (x) toast(x); } } };
  $('#view').onclick = async e => { const b = e.target.closest('button[data-e],button[data-x]'); if (!b) return;
    if (b.dataset.e !== undefined) return fAdm(c, cur[+b.dataset.e]);
    const x = cur[+b.dataset.x]; if (await konfirmasi('Data yang dihapus tidak dapat dikembalikan.', { judul: 'Hapus data ini?', bahaya: 1, ya: 'Ya, hapus' }) && await call('adm.del', { t: cfg.t, key: x[k] })) { await refreshOpsi(); vAdm(c); } };
  if (c === 'periode') kuota();
}
function paramUI(lay, val) {                                // satu dokumen boleh berlaku untuk BANYAK Jenis KP / Golongan Baru sekaligus (kosong = semua)
  const v = String(val || '').split('|'), s1 = (v[0] || '').split(';').filter(Boolean), s2 = (v[1] || '').split(';').filter(Boolean);
  const grp = (id, judul, arr, sel) => `<div class="chk"><b>${judul}</b> <small class="muted">— boleh pilih lebih dari satu; kosong = semua</small><div class="chips">${arr.map(x => `<label class="chip"><input type="checkbox" data-pp="${id}" value="${esc(x)}" ${sel.indexOf(x) >= 0 ? 'checked' : ''}><span>${esc(x)}</span></label>`).join('')}</div></div>`;
  if (lay === 'KP') return grp('1', 'Jenis Kenaikan Pangkat', S.opsi.jenis, s1) + grp('2', 'Golongan Baru', S.opsi.gol, s2);
  if (lay === 'Gelar') return grp('1', 'Jabatan', S.opsi.jabatan, s1) + grp('2', 'Universitas', S.opsi.univ, s2);
  return '<small>PMK tidak memakai parameter: dokumen berlaku untuk semua usulan.</small>';
}
const toDt = (s, fin) => { const m = /^(\d{2})-(\d{2})-(\d{4})(?: (\d{2}):(\d{2}))?$/.exec(s || ''); return m ? `${m[3]}-${m[2]}-${m[1]}T${m[4] || (fin ? '23' : '00')}:${m[5] || (fin ? '59' : '00')}` : ''; };
const fromDt = s => { const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(s || ''); return m ? `${m[3]}-${m[2]}-${m[1]} ${m[4]}:${m[5]}` : ''; };
function fAdm(c, row) {
  const cfg = AC[c], baru = !row, v = row || {};
  const field = f => { const id = 'a_' + f.k, dv = v[f.k] || (f.k === 'aktif' ? 'YA' : f.k === 'mode' ? 'Modal' : f.k === 'role' && c === 'menu' ? '*' : ''), val = esc(dv);
    if (f.sp) return `<div style="margin-bottom:12px"><div style="font-weight:500;margin-bottom:4px">${f.l}</div><div id="ppw">${paramUI(v.layanan || 'KP', v.param)}</div></div>`;
    if (f.dt) return `<label>${f.l}<input type="datetime-local" id="${id}" value="${toDt(v[f.k], f.k === 'batas')}"></label>`;
    if (f.o) return `<label>${f.l}<select id="${id}">${f.o.map(o => `<option ${dv === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`;
    if (f.op) return `<label>${f.l}<select id="${id}"><option value="">—</option>${S.opsi.pd.map(o => `<option ${v.pd === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
    return `<label>${f.l}<input id="${id}" ${f.pw ? 'type="password" autocomplete="new-password"' : ''} value="${f.pw ? '' : val}" ${(f.ro || (f.kro && !baru)) ? 'disabled' : ''} placeholder="${f.ph || ''}"></label>`; };
  modal(`<div class="mh"><h3>${baru ? 'Tambah' : 'Ubah'} · ${cfg.j}</h3><button class="ico" onclick="tutup()">✕</button></div>${cfg.f.map(field).join('')}<div class="mf"><button class="btn" onclick="tutup()">Batal</button><button class="btn pri" id="asimpan">Simpan</button></div>`);
  document.querySelectorAll('#mbox input[type=datetime-local]').forEach(i => i.addEventListener('click', () => { try { i.showPicker(); } catch (e) { } }));   // kalender + jam muncul saat diklik
  if (c === 'syarat') $('#a_layanan').onchange = e => { $('#ppw').innerHTML = paramUI(e.target.value, ''); };
  $('#asimpan').onclick = async () => {
    const o = {}; cfg.f.forEach(f => { const el = $('#a_' + f.k); if (el) o[f.k] = f.dt ? fromDt(el.value) : el.value; }); if (!baru) cfg.f.filter(f => f.ro || f.kro).forEach(f => o[f.k] = v[f.k]);
    if (c === 'syarat') { const g = n => [...document.querySelectorAll('[data-pp="' + n + '"]:checked')].map(x => x.value); o.param = g('1').length || g('2').length ? g('1').join(';') + '|' + g('2').join(';') : ''; o.id = v.id || ''; }
    if (c === 'menu') o.id = v.id || '';
    if (await call('adm.save', { t: cfg.t, baru, row: o })) { tutup(); await refreshOpsi(); vAdm(c); }
  };
}
function kuota() {
  $('#view').insertAdjacentHTML('beforeend', `<div class="card" style="margin-top:16px"><b>Batas Perbaikan Dokumen (Global, KP)</b><p class="muted">Perbaikan Dokumen ke-N pada usulan yang sama dalam satu periode otomatis menjadi <b>Batal Usul</b>.</p>
    <div style="display:flex;gap:8px;max-width:320px"><input id="kb" type="number" min="1" max="10" value="${S.opsi.batas || 3}"><button class="btn pri" id="kbs">Simpan</button></div></div>
    <div class="card" style="margin-top:16px"><b>Reset Kuota Perbaikan Pegawai</b><div class="tools" style="margin-top:10px"><input id="rn" placeholder="NIP 18 digit" inputmode="numeric" maxlength="18"><button class="btn" id="rc">Cari Pegawai</button></div><div id="rh"></div></div>`);
  $('#view').insertAdjacentHTML('beforeend', `<div class="card" style="margin-top:16px"><b>Notifikasi Email ke Operator PD</b><p class="muted">Email dikirim ke akun <b>User</b> di PD terkait (yang punya email) saat status usulan menjadi <b>Perbaikan Dokumen, Batal Usul, atau ACC</b>. Dimatikan secara default.</p>
    <label style="font-weight:400"><input type="checkbox" id="nk" style="width:auto;margin-right:6px" ${S.opsi.notif && S.opsi.notif.aktif ? 'checked' : ''}> Aktifkan notifikasi email</label>
    <label>Alamat aplikasi (untuk tautan di email)<input id="nu" placeholder="https://username.github.io/sipat/" value="${esc((S.opsi.notif || {}).url || '')}" style="max-width:420px"></label>
    <div class="mf" style="justify-content:flex-start"><button class="btn pri" id="nks">Simpan</button><button class="btn" id="nkt">Kirim Email Uji ke Saya</button></div></div>`);
  $('#nks').onclick = async () => { if (await call('adm.notif', { aktif: $('#nk').checked, url: $('#nu').value })) await refreshOpsi(); }; $('#nkt').onclick = () => call('adm.notif', { uji: true });
  $('#kbs').onclick = async () => { if (await call('adm.set', { batas: $('#kb').value })) await refreshOpsi(); };
  $('#rc').onclick = async () => { const r = await call('adm.cari', { nip: $('#rn').value }); if (!r) return $('#rh').innerHTML = '';
    $('#rh').innerHTML = r.data.rows.map(x => `<div class="doc"><div><b>${esc(x.nama)}</b> · ${esc(x.periode)}<br><small>${esc(x.pd)} · ${badge(x.status)} · Perbaikan ${esc(x.jml_perbaikan || 0)}/${r.data.maks}</small></div><button class="btn sm" data-r="${x.id}">Reset Kuota</button></div>`).join('');
    $('#rh').onclick = async e => { const b = e.target.closest('[data-r]'); if (b && await konfirmasi('Hitungan perbaikan dokumen usulan ini kembali ke 0.', { judul: 'Reset kuota perbaikan?', ya: 'Ya, reset' }) && await call('adm.reset', { id: b.dataset.r })) $('#rc').click(); }; };
}
function bukaMenu(i) {
  const m = S.opsi.menu[i]; if (!m) return;
  if (m.mode === 'Tab Baru') return void window.open(m.url, '_blank', 'noopener');
  modal(`<div class="mh"><h3>${esc(m.nama)}</h3><span><a class="link" href="${esc(m.url)}" target="_blank" rel="noopener">Buka di tab baru ↗</a> <button class="ico" onclick="tutup()">✕</button></span></div><iframe src="${esc(m.url)}" style="width:100%;height:70vh;border:1px solid var(--bd);border-radius:10px" referrerpolicy="no-referrer"></iframe><small>Jika halaman kosong, situs tujuan menolak ditampilkan di dalam aplikasi — gunakan “Buka di tab baru”.</small>`);
  $('#mbox').classList.add('lg');
}

// ---------- Matriks Hak Akses ----------
async function vHak() {
  const r = await call('adm.list', { t: 'Users' }); if (!r) return; const us = r.data.rows.filter(u => u.role !== 'Admin');
  $('#view').innerHTML = `<div class="note">Admin selalu memiliki akses penuh. Matriks berlaku untuk Verifikator dan User; jika belum diatur, hak mengikuti default peran. Perubahan berlaku pada login/muat ulang berikutnya.</div>
    <div class="tools"><select id="hu" style="min-width:320px"><option value="">Pilih user…</option>${us.map(u => `<option value="${esc(u.username)}">${esc(u.nama)} — ${esc(u.role)}${u.pd ? ' · ' + esc(u.pd) : ''}</option>`).join('')}</select></div><div id="hb"></div>`;
  $('#hu').onchange = async e => { if (!e.target.value) return void ($('#hb').innerHTML = ''); const g = await call('hak.get', { username: e.target.value }); if (g) hakForm(e.target.value, g.data); };
}
function hakForm(un, d) {
  const A = d.akses, M = [['dash', 'Dashboard'], ['KP', 'Kenaikan Pangkat'], ['PMK', 'PMK'], ['Gelar', 'Pencantuman Gelar']], T = [['tambah', 'Tambah'], ['edit', 'Edit'], ['hapus', 'Hapus'], ['ver', 'Verifikasi'], ['paksa', 'Buka Paksa'], ['log', 'Log Aktivitas']];
  const off = k => d.role === 'Verifikator' ? ['tambah', 'edit'].indexOf(k) >= 0 : ['ver', 'paksa'].indexOf(k) >= 0;
  $('#hb').innerHTML = `<div class="card"><b>Menu</b> <span class="b ${d.kustom ? 's1' : 's0'}">${d.kustom ? 'Pengaturan khusus' : 'Default peran'}</span><div style="margin-top:8px">${M.map(m => `<label style="display:inline-block;margin-right:16px;font-weight:400"><input type="checkbox" data-m="${m[0]}" ${A.menu.indexOf(m[0]) >= 0 ? 'checked' : ''} style="width:auto;margin-right:6px">${m[1]}</label>`).join('')}</div></div>
    <div class="card tw" style="margin-top:16px"><b>Tombol aksi per layanan</b><table><thead><tr><th>Layanan</th>${T.map(t => `<th>${t[1]}</th>`).join('')}</tr></thead><tbody>${['KP', 'PMK', 'Gelar'].map(n => `<tr><td><b>${n}</b></td>${T.map(t => `<td><input type="checkbox" data-t="${n}|${t[0]}" ${(A.tombol[n] || []).indexOf(t[0]) >= 0 && !off(t[0]) ? 'checked' : ''} ${off(t[0]) ? 'disabled' : ''} style="width:auto"></td>`).join('')}</tr>`).join('')}</tbody></table>
    <small class="muted">${d.role === 'Verifikator' ? 'Verifikator tidak dapat Tambah/Edit usulan.' : 'User tidak dapat Verifikasi/Buka Paksa.'}</small></div>
    <div class="mf" style="justify-content:flex-start"><button class="btn pri" id="hs">Simpan Hak Akses</button><button class="btn" id="hr">Reset Default per Role</button></div>`;
  $('#hs').onclick = async () => { const menu = [...document.querySelectorAll('[data-m]:checked')].map(x => x.dataset.m), tombol = { KP: [], PMK: [], Gelar: [] };
    document.querySelectorAll('[data-t]:checked').forEach(x => { const [n, k] = x.dataset.t.split('|'); tombol[n].push(k); });
    if (await call('hak.save', { username: un, menu, tombol })) { const g = await call('hak.get', { username: un }); if (g) hakForm(un, g.data); } };
  $('#hr').onclick = async () => { if (await konfirmasi('Pengaturan khusus user ini dihapus dan hak akses mengikuti default peran.', { judul: 'Kembalikan ke default?', ya: 'Ya, kembalikan' }) && await call('hak.reset', { username: un })) { const g = await call('hak.get', { username: un }); if (g) hakForm(un, g.data); } };
}
