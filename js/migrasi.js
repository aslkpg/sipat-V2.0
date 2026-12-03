// SiPAT — Menu Migrasi Data (Admin): Sumber → Pilihan → Pemetaan Dokumen/Nilai → Pindai → Jalankan Import.
const M = { src: '', sel: { master: true, users: true, KP: true, Gelar: true, PMK: true, verif: true, admin: true, gantiPw: true, timpa: false }, d: null };
const JN = { pd: 'Perangkat Daerah', jenis: 'Jenis KP', gol: 'Golongan', jab: 'Jabatan', uni: 'Universitas', status: 'Status (awalan Alasan)', ver: 'Verifikator' };
function vMigrasi() {
  const cb = (k, l) => `<label style="display:inline-block;margin:0 16px 8px 0;font-weight:400"><input type="checkbox" data-k="${k}" ${M.sel[k] ? 'checked' : ''} style="width:auto;margin-right:6px">${l}</label>`;
  $('#view').innerHTML = `<div class="note">Spreadsheet lama <b>hanya dibaca</b>, tidak diubah. Gunakan <b>akun Google yang sama</b> dengan aplikasi lama agar tautan dokumen tetap terbuka. Isi dulu <b>Persyaratan Dokumen</b> yang baru sebelum memetakan dokumen.</div>
    <div class="card"><b>1. Sumber</b><div class="tools" style="margin-top:10px"><input id="msrc" style="max-width:520px" placeholder="Tautan atau ID Google Sheets lama (bukan file .xlsx)" value="${esc(M.src)}"><button class="btn pri" id="mbaca">Baca</button></div><div id="minfo" class="muted"></div></div>
    <div class="card" style="margin-top:16px"><b>2. Pilihan data</b><div style="margin-top:10px">${cb('master', 'Master PD & Golongan')}${cb('users', 'Users')}${cb('KP', 'KP')}${cb('Gelar', 'Pencantuman Gelar')}${cb('PMK', 'PMK')}${cb('verif', 'Penanggung jawab verifikator')}<hr style="border:0;border-top:1px solid var(--bd)">${cb('admin', 'Impor akun Admin lama')}${cb('gantiPw', 'Wajib ganti password saat login pertama')}${cb('timpa', 'Timpa data yang sudah ada (tidak disarankan)')}</div></div>
    <div id="mpem"></div><div class="card" style="margin-top:16px"><b>5. Pindai & Jalankan</b><div class="tools" style="margin-top:10px"><button class="btn" id="mscan">Pindai (Dry-run)</button><button class="btn pri" id="mrun">Jalankan Import</button></div><div id="mhasil"></div></div>`;
  $('#view').onchange = e => { if (e.target.dataset.k) M.sel[e.target.dataset.k] = e.target.checked; };
  $('#mbaca').onclick = mBaca; $('#mscan').onclick = () => mJalan('mig.scan'); $('#mrun').onclick = async () => { if (await konfirmasi('Data lama tidak diubah dan import dapat diulang dengan aman.', { judul: 'Jalankan import sekarang?', ya: 'Ya, jalankan' })) mJalan('mig.run'); };
  if (M.d) mTampil();
}
function mSrc() { M.src = $('#msrc').value.trim(); if (!M.src) { toast('Isi tautan atau ID spreadsheet lama.', true); return false; } return true; }
async function mBaca() {
  if (!mSrc()) return; $('#mbaca').disabled = true; $('#minfo').textContent = 'Membaca sumber…';
  const r = await call('mig.baca', { source: M.src, sel: M.sel }); $('#mbaca').disabled = false; if (!r) { $('#minfo').textContent = ''; return; } M.d = r.data; mTampil();
}
function mTampil() {
  const d = M.d, j = d.jumlah, p = d.perlu;
  $('#minfo').innerHTML = `✓ <b>${esc(d.nama)}</b> · Users ${j.Users} · KP ${j.KP} · Gelar ${j.Gelar} · PMK ${j.PMK} · Master PD ${j.PD} · Penanggung jawab ${j.VerifikasiKP + j.VerifikasiGelar + j.VerifikasiPMK}`;
  const bk = p.dok.filter(x => x.status === 'belum' && x.terisi).length;
  const dok = p.dok.map((x, i) => { const nm = p.namaDok[x.layanan] || [], pre = x.nilai || x.saran;
    return `<tr><td>${esc(x.layanan)}</td><td>${esc(x.kolom)}</td><td>${x.terisi}</td><td><select data-dok="${i}"><option value="">Pilih…</option><option value="__SKIP__" ${x.nilai === '__SKIP__' ? 'selected' : ''}>— Jangan impor kolom ini —</option>${nm.map(n => `<option ${pre === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>${!x.nilai && x.saran ? ' <span class="b s5">Saran</span>' : ''}</td>
    <td><span class="b ${x.status === 'belum' ? 's2' : 's4'}">${x.status === 'cocok' ? 'Cocok persis' : x.status === 'tersimpan' ? 'Tersimpan' : 'Perlu konfirmasi'}</span></td></tr>`; }).join('');
  const nil = p.nilai.map((x, i) => `<tr><td>${JN[x.jenis] || x.jenis}</td><td>${esc(x.nilai)}</td><td>${x.jumlah}</td><td><select data-nil="${i}"><option value="">Pilih…</option><option value="__SKIP__">— Lewati baris ini —</option>${x.opsi.map(o => `<option>${esc(o)}</option>`).join('')}</select></td></tr>`).join('');
  $('#mpem').innerHTML = `<div class="card" style="margin-top:16px"><b>3. Pemetaan Dokumen</b> <small>(kolom dokumen lama → Nama Dokumen baru)</small>${bk ? `<div class="note warn" style="margin-top:8px">${bk} kolom belum dipetakan — import layanan terkait akan ditahan sampai dikonfirmasi.</div>` : ''}
    <div class="tw"><table><thead><tr><th>Layanan</th><th>Kolom Lama</th><th>Terisi</th><th>Nama Dokumen Baru</th><th>Status</th></tr></thead><tbody>${dok || '<tr><td colspan="5" class="muted">Tidak ada kolom dokumen.</td></tr>'}</tbody></table></div><div class="mf"><button class="btn pri" id="msimpan">Konfirmasi Pemetaan</button></div></div>
    <div class="card" style="margin-top:16px"><b>4. Pemetaan Nilai</b> <small>(nilai lama yang tidak cocok otomatis)</small><div class="tw"><table><thead><tr><th>Jenis</th><th>Nilai Lama</th><th>Baris</th><th>Pilihan SiPAT</th></tr></thead><tbody>${nil || '<tr><td colspan="4" class="muted">Semua nilai cocok otomatis ✓</td></tr>'}</tbody></table></div></div>`;
  $('#msimpan').onclick = async () => {
    const map = {}; document.querySelectorAll('[data-dok]').forEach(s => { const x = p.dok[+s.dataset.dok]; if (s.value && x.status !== 'cocok') map['dok|' + x.layanan + '|' + x.kolom] = s.value; });
    document.querySelectorAll('[data-nil]').forEach(s => { const x = p.nilai[+s.dataset.nil]; if (s.value) map['val|' + x.jenis + '|' + x.nilai] = s.value; });
    if (await call('mig.pem', { map })) mBaca();
  };
}
async function mJalan(a) {
  if (!mSrc()) return; $('#mscan').disabled = $('#mrun').disabled = true; $('#mhasil').innerHTML = '<p class="muted">Memproses… jangan tutup halaman ini.</p>';
  const r = await call(a, { source: M.src, sel: M.sel }); $('#mscan').disabled = $('#mrun').disabled = false; if (!r) return $('#mhasil').innerHTML = '';
  const d = r.data, rp = d.report, nm = { Master_PD: 'Master PD', Master_Golongan: 'Master Golongan', Users: 'Users', KP: 'KP', Gelar: 'Pencantuman Gelar', PMK: 'PMK', Log_Aktivitas: 'Log Aktivitas' };
  $('#mhasil').innerHTML = `<p><b>${a === 'mig.scan' ? 'Hasil pindai (tidak ada data ditulis)' : '✓ Import selesai'}</b></p><div class="tw"><table><thead><tr><th>Data</th><th>Di aplikasi lama</th><th>Ditambah</th><th>Diperbarui</th><th>Dilewati</th><th>Karantina</th></tr></thead><tbody>${Object.keys(rp).map(k => `<tr><td>${nm[k] || k}</td><td>${rp[k].source}</td><td>${rp[k].inserted}</td><td>${rp[k].updated}</td><td>${rp[k].skipped}</td><td>${rp[k].karantina ? `<span class="b s2">${rp[k].karantina}</span>` : '-'}</td></tr>`).join('')}</tbody></table></div>
    ${d.warnings.length ? `<div class="note warn" style="margin-top:10px"><b>Peringatan</b><br>${d.warnings.map(w => '• ' + esc(w)).join('<br>')}</div>` : ''}
    ${d.nKarantina ? `<p style="margin-top:10px"><b>Karantina (${d.nKarantina})</b> — tidak diimpor; perbaiki di sumber lalu ulangi.</p><div class="tw"><table><thead><tr><th>Layanan</th><th>NIP / Kunci</th><th>Alasan</th><th>Nama</th></tr></thead><tbody>${d.karantina.map(k => `<tr><td>${esc(k.layanan)}</td><td>${esc(k.nip)}</td><td>${esc(k.alasan)}</td><td>${esc(k.info)}</td></tr>`).join('')}</tbody></table></div>` : ''}`;
  if (a === 'mig.run') { await refreshOpsi(); mBaca(); }
}
