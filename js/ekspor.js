// SiPAT — Ekspor Excel (.xlsx) & PDF. Mengikuti filter aktif dan mengambil SEMUA baris (bukan hanya halaman ini).
const XLSX_URL = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
function kolomEks(n) {
  const a = [['Tanggal Usul', r => r.tanggal_usul], ['Perangkat Daerah', r => r.pd], ['NIP', r => r.nip], ['Nama', r => r.nama]];
  if (n === 'KP') a.push(['Jenis KP', r => r.jenis], ['Periode', r => r.periode], ['Golongan Lama', r => r.gol_lama], ['Golongan Baru', r => r.gol_baru]);
  else a.push(['Golongan', r => r.gol_baru]);
  if (n === 'Gelar') a.push(['Jabatan', r => r.jabatan], ['Universitas', r => r.universitas]);
  a.push(['Tanggal Verifikasi', r => r.tgl_verif], ['Status', r => S.me.role === 'User' ? (LBL_USER[r.status] || r.status) : r.status], ['Alasan', r => r.alasan]);
  return a;
}
function muat(src) { return new Promise((ok, no) => { if (window.XLSX) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
async function ekspor(n, fmt) {
  toast('Menyiapkan data…'); const r = await call('list', { layanan: n, q: S.q, status: S.status, jenis: S.jenis, all: true }); if (!r) return;
  const rows = r.data.rows; if (!rows.length) return toast('Tidak ada data untuk diekspor.', true);
  const kol = kolomEks(n), head = ['No'].concat(kol.map(k => k[0])), body = rows.map((x, i) => [i + 1].concat(kol.map(k => String(k[1](x) || '')))), tgl = new Date().toISOString().slice(0, 10);
  const filter = [S.q && 'Pencarian: ' + S.q, S.jenis && 'Jenis: ' + S.jenis, S.status && 'Status: ' + S.status].filter(Boolean).join(' · ') || 'Tanpa filter';
  if (fmt === 'xlsx') {
    try { await muat(XLSX_URL); const ws = XLSX.utils.aoa_to_sheet([head].concat(body)), wb = XLSX.utils.book_new(); ws['!cols'] = head.map((h, i) => ({ wch: Math.min(40, Math.max(h.length + 2, ...body.slice(0, 200).map(b => String(b[i]).length)) + 1) }));
      XLSX.utils.book_append_sheet(wb, ws, n); XLSX.writeFile(wb, `SiPAT_${n}_${tgl}.xlsx`); toast(rows.length + ' baris diekspor.'); }
    catch (e) { const csv = '\ufeff' + [head].concat(body).map(l => l.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\r\n'), a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = `SiPAT_${n}_${tgl}.csv`; a.click(); toast('Library Excel tidak dapat dimuat (offline?). File CSV diunduh sebagai gantinya.', true); }
    return;
  }
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0'; document.body.appendChild(f);
  f.contentDocument.write(`<!doctype html><html><head><meta charset="utf-8"><title>SiPAT ${NAMA[n]}</title><style>@page{size:A4 landscape;margin:12mm}body{font:10px Arial,sans-serif;color:#111}h1{font-size:15px;margin:0}p{margin:2px 0 8px;color:#555}table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:3px 5px;text-align:left;vertical-align:top}th{background:#e8edf3}tr{page-break-inside:avoid}</style></head><body>
    <h1>SiPAT — ${esc(NAMA[n])}</h1><p>${esc(filter)} · ${rows.length} data · dicetak ${esc(new Date().toLocaleString('id-ID'))}</p><table><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${body.map(b => `<tr>${b.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`);
  f.contentDocument.close(); setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 60000); }, 300); toast('Pilih “Simpan sebagai PDF” pada dialog cetak.');
}
