// SiPAT — halaman Admin: satu mesin CRUD generik untuk semua tabel master/pengaturan.
const AC = {
  pd: { t: 'Master_PD', j: 'Master Perangkat Daerah', f: [{ k: 'kode', l: 'Kode PD', ro: 1, ph: 'Otomatis' }, { k: 'nama', l: 'Nama Perangkat Daerah' }] },
  gol: { t: 'Master_Golongan', j: 'Master Golongan', f: [{ k: 'golongan', l: 'Golongan (mis. III/c)', kro: 1 }, { k: 'nama', l: 'Nama Pangkat (mis. Penata)' }, { k: 'urutan', l: 'Urutan Hierarki (angka, makin besar makin tinggi)' }] },
  periode: { t: 'Periode_KP', j: 'Batas Waktu & Kuota Perbaikan', f: [{ k: 'nama', l: 'Nama Periode (mis. Januari 2027)', kro: 1 }, { k: 'mulai', l: 'Tanggal Mulai Usul (dd-MM-yyyy)' }, { k: 'batas', l: 'Batas Usul (dd-MM-yyyy)' }, { k: 'aktif', l: 'Aktif', o: ['YA', 'TIDAK'] }] },
  syarat: { t: 'Syarat_Dokumen', j: 'Persyaratan Dokumen', f: [{ k: 'layanan', l: 'Layanan', o: ['KP', 'PMK', 'Gelar'] }, { k: 'param', l: 'Parameter', sp: 1 }, { k: 'dokumen', l: 'Nama Dokumen' }, { k: 'sifat', l: 'Sifat', o: ['Wajib', 'Opsional'] }] },
  user: { t: 'Users', j: 'Manajemen User', f: [{ k: 'username', l: 'Username', kro: 1 }, { k: 'nama', l: 'Nama Lengkap' }, { k: 'role', l: 'Role', o: ['Admin', 'Verifikator', 'User'] }, { k: 'pd', l: 'Perangkat Daerah (untuk User)', op: 1 }, { k: 'wilayah', l: 'Wilayah Verifikator (* = semua, atau nama PD dipisah ;)' }, { k: 'aktif', l: 'Status', o: ['YA', 'TIDAK'] }, { k: 'password', l: 'Password (kosongkan jika tidak diubah)', pw: 1 }] },
  menu: { t: 'Menu_Dinamis', j: 'Menu Dinamis', f: [{ k: 'nama', l: 'Nama Menu' }, { k: 'url', l: 'URL Tujuan (https://…)' }, { k: 'mode', l: 'Mode Tampil', o: ['Modal', 'Tab Baru'] }, { k: 'role', l: 'Role Pengakses (* atau Admin;Verifikator;User)' }] }
};
const KEYF = { Master_PD: 'kode', Master_Golongan: 'golongan', Periode_KP: 'nama', Syarat_Dokumen: 'id', Menu_Dinamis: 'id', Users: 'username' };
let _adm = null;
AC.hak = { t: '', j: 'Matriks Hak Akses', f: [] };
AC.migrasi = { t: '', j: 'Migrasi Data', f: [] };
async function refreshOpsi() { const o = await call('opsi'); if (o) S.opsi = o.data; }
async function vAdm(c) {
  if (c === 'migrasi') return vMigrasi();
  if (c === 'hak') return vHak();
  const cfg = AC[c]; if (!cfg) { $('#view').innerHTML = '<div class="card">Halaman tidak ditemukan.</div>'; return; }
  const r = await call('adm.list', { t: cfg.t }); if (!r) return; _adm = { c, rows: r.data.rows };
  const cols = cfg.f.filter(f => !f.pw && !(f.k === 'kode' && c === 'pd' && false)), k = KEYF[cfg.t];
  const rows = r.data.rows.slice(); if (c === 'syarat') rows.sort((a, b) => (a.layanan + a.param).localeCompare(b.layanan + b.param));
  $('#view').innerHTML = `<div class="tools"><b style="font-size:16px">${cfg.j}</b><span style="flex:1"></span><button class="btn pri" id="atambah">+ Tambah</button></div>
    <div class="card tw"><table><thead><tr>${cols.map(f => `<th>${esc(f.l.replace(/ \(.*/, ''))}</th>`).join('')}<th>Aksi</th></tr></thead><tbody>${rows.map((x, i) => `<tr>${cols.map(f => `<td>${f.k === 'sifat' ? `<span class="b ${x.sifat === 'Wajib' ? 's1' : 's0'}">${esc(x.sifat)}</span>` : f.k === 'aktif' ? `<span class="b ${x.aktif === 'TIDAK' ? 's3' : 's4'}">${esc(x.aktif === 'TIDAK' ? 'Nonaktif' : 'Aktif')}</span>` : esc(x[f.k] || '-')}</td>`).join('')}
      <td style="white-space:nowrap"><button class="btn sm" data-e="${i}">Ubah</button> <button class="btn sm" data-x="${i}">Hapus</button></td></tr>`).join('') || `<tr><td colspan="${cols.length + 1}" style="text-align:center;padding:26px" class="muted">Belum ada data.</td></tr>`}</tbody></table></div>`;
  _adm.rows = rows; $('#atambah').onclick = () => fAdm(c, null);
  $('#view').onclick = async e => { const b = e.target.closest('button[data-e],button[data-x]'); if (!b) return;
    if (b.dataset.e !== undefined) return fAdm(c, rows[+b.dataset.e]);
    const x = rows[+b.dataset.x]; if (confirm('Hapus data ini?') && await call('adm.del', { t: cfg.t, key: x[k] })) { await refreshOpsi(); vAdm(c); } };
  if (c === 'periode') kuota();
}
function paramUI(lay, val) {
  const v = String(val || '').split('|'), sel = (id, a, x, ph) => `<select id="${id}"><option value="">${ph}</option>${a.map(y => `<option ${y === x ? 'selected' : ''}>${esc(y)}</option>`).join('')}</select>`;
  if (lay === 'KP') return `<div class="row2">${sel('pp1', S.opsi.jenis, v[0], '— semua Jenis KP —')}${sel('pp2', S.opsi.gol, v[1], '— semua Golongan Baru —')}</div>`;
  if (lay === 'Gelar') return `<div class="row2">${sel('pp1', S.opsi.jabatan, v[0], '— semua Jabatan —')}${sel('pp2', S.opsi.univ, v[1], '— semua Universitas —')}</div>`;
  return '<small>PMK tidak memakai parameter: dokumen berlaku untuk semua usulan.</small>';
}
function fAdm(c, row) {
  const cfg = AC[c], baru = !row, v = row || {};
  const field = f => { const id = 'a_' + f.k, val = esc(v[f.k] || (f.k === 'aktif' ? 'YA' : f.k === 'mode' ? 'Modal' : f.k === 'role' && c === 'menu' ? '*' : ''));
    if (f.sp) return `<label>${f.l}<div id="ppw">${paramUI(v.layanan || 'KP', v.param)}</div></label>`;
    if (f.o) return `<label>${f.l}<select id="${id}">${f.o.map(o => `<option ${(v[f.k] || (f.k === 'aktif' ? 'YA' : f.k === 'mode' ? 'Modal' : '')) === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`;
    if (f.op) return `<label>${f.l}<select id="${id}"><option value="">—</option>${S.opsi.pd.map(o => `<option ${v.pd === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
    return `<label>${f.l}<input id="${id}" ${f.pw ? 'type="password" autocomplete="new-password"' : ''} value="${f.pw ? '' : val}" ${(f.ro || (f.kro && !baru)) ? 'disabled' : ''} placeholder="${f.ph || ''}"></label>`; };
  modal(`<div class="mh"><h3>${baru ? 'Tambah' : 'Ubah'} · ${cfg.j}</h3><button class="ico" onclick="tutup()">✕</button></div>${cfg.f.map(field).join('')}<div class="mf"><button class="btn" onclick="tutup()">Batal</button><button class="btn pri" id="asimpan">Simpan</button></div>`);
  if (c === 'syarat') $('#a_layanan').onchange = e => { $('#ppw').innerHTML = paramUI(e.target.value, ''); };
  $('#asimpan').onclick = async () => {
    const o = {}; cfg.f.forEach(f => { const el = $('#a_' + f.k); if (el) o[f.k] = el.value; }); if (!baru) cfg.f.filter(f => f.ro || f.kro).forEach(f => o[f.k] = v[f.k]);
    if (c === 'syarat') { const a = ($('#pp1') || {}).value || '', b = ($('#pp2') || {}).value || ''; if ((a && !b) || (!a && b)) return toast('Isi kedua parameter atau kosongkan keduanya.', true); o.param = a && b ? a + '|' + b : ''; o.id = v.id || ''; }
    if (c === 'menu') o.id = v.id || '';
    if (await call('adm.save', { t: cfg.t, baru, row: o })) { tutup(); await refreshOpsi(); vAdm(c); }
  };
}
function kuota() {
  $('#view').insertAdjacentHTML('beforeend', `<div class="card" style="margin-top:16px"><b>Batas Perbaikan Dokumen (Global, KP)</b><p class="muted">Perbaikan Dokumen ke-N pada usulan yang sama dalam satu periode otomatis menjadi <b>Batal Usul</b>.</p>
    <div style="display:flex;gap:8px;max-width:320px"><input id="kb" type="number" min="1" max="10" value="${S.opsi.batas || 3}"><button class="btn pri" id="kbs">Simpan</button></div></div>
    <div class="card" style="margin-top:16px"><b>Reset Kuota Perbaikan Pegawai</b><div class="tools" style="margin-top:10px"><input id="rn" placeholder="NIP 18 digit" inputmode="numeric" maxlength="18"><button class="btn" id="rc">Cari Pegawai</button></div><div id="rh"></div></div>`);
  $('#kbs').onclick = async () => { if (await call('adm.set', { batas: $('#kb').value })) await refreshOpsi(); };
  $('#rc').onclick = async () => { const r = await call('adm.cari', { nip: $('#rn').value }); if (!r) return $('#rh').innerHTML = '';
    $('#rh').innerHTML = r.data.rows.map(x => `<div class="doc"><div><b>${esc(x.nama)}</b> · ${esc(x.periode)}<br><small>${esc(x.pd)} · ${badge(x.status)} · Perbaikan ${esc(x.jml_perbaikan || 0)}/${r.data.maks}</small></div><button class="btn sm" data-r="${x.id}">Reset Kuota</button></div>`).join('');
    $('#rh').onclick = async e => { const b = e.target.closest('[data-r]'); if (b && confirm('Reset kuota perbaikan usulan ini?') && await call('adm.reset', { id: b.dataset.r })) $('#rc').click(); }; };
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
  $('#hr').onclick = async () => { if (confirm('Kembalikan ke default peran?') && await call('hak.reset', { username: un })) { const g = await call('hak.get', { username: un }); if (g) hakForm(un, g.data); } };
}
