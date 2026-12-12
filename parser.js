/*
  parser.js
  Mengubah kalimat bebas (bahasa Indonesia) jadi "perintah" terstruktur.
  Ini murni aturan (regex), tanpa API, jadi gratis dan jalan offline.
  Mau nambah kata kunci? Edit daftar di bagian atas.
*/

const HARI = ['minggu', 'senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];
const BULAN = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli',
  'agustus', 'september', 'oktober', 'november', 'desember'];

// Urutan penting: yang paling atas dicek duluan.
const KATEGORI = [
  ['ujian', /\b(ujian|uts|uas)\b/i],
  ['kuis', /\b(kuis|quiz)\b/i],
  ['kuliah', /\b(kuliah|kelas|praktikum|lab)\b/i],
  ['event', /\b(event|acara|rapat|meeting|seminar|workshop|lomba)\b/i],
  ['tugas', /\b(tugas|pr|laporan|makalah|proposal)\b/i],
];

// Pemetaan kata perintah tampilan/bio ke nilai pengaturan.
const VIEW_MAP = { daftar: 'list', list: 'list', kalender: 'calendar', calendar: 'calendar', keduanya: 'both', semua: 'both', both: 'both' };
const POS_MAP = { kiri: 'left', kanan: 'right', atas: 'top', bawah: 'bottom' };
const FIELD_MAP = { kampus: 'campus', universitas: 'campus', jurusan: 'major', prodi: 'major', semester: 'semester' };

// Kata yang diabaikan saat mencari tugas (untuk selesai/hapus/pindah).
const FILLER = new Set(['tugas', 'yang', 'itu', 'tadi', 'si', 'nya', 'ya', 'dong', 'deh', 'tolong', 'tuh']);

/* ---------- util tanggal ---------- */
function startOfDay(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
function toISO(d) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/* ---------- ekstrak tanggal / jam / prioritas ---------- */
function extractDate(text, now = new Date()) {
  const today = startOfDay(now);
  let out = text;
  const take = re => {
    const m = out.match(re);
    if (m) out = out.replace(m[0], ' '); // semua kata tanggal dibuang dari judul
    return m;
  };
  const cands = []; // kandidat tanggal: {kind, word, date, idx?}
  let m;

  // 1) Tanggal eksplisit (paling spesifik)
  if ((m = take(new RegExp(`\\b(?:(?:tanggal|tgl)\\s+)?(\\d{1,2})\\s+(${BULAN.join('|')})(?:\\s+(\\d{4}))?\\b`, 'i')))) {
    const y = m[3] ? +m[3] : today.getFullYear();
    const d = new Date(y, BULAN.indexOf(m[2].toLowerCase()), +m[1]);
    if (!m[3] && d < today) d.setFullYear(y + 1);
    cands.push({ kind: 'explicit', word: m[0].trim(), date: d });
  } else if ((m = take(/\b(?:(?:tanggal|tgl)\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/i))) {
    let y = m[3] ? +m[3] : today.getFullYear();
    if (y < 100) y += 2000;
    const d = new Date(y, +m[2] - 1, +m[1]);
    if (!m[3] && d < today) d.setFullYear(y + 1);
    cands.push({ kind: 'explicit', word: m[0].trim(), date: d });
  } else if ((m = take(/\b(?:tanggal|tgl)\s+(\d{1,2})\b/i))) {
    const d = new Date(today.getFullYear(), today.getMonth(), +m[1]);
    if (d < today) d.setMonth(d.getMonth() + 1);
    cands.push({ kind: 'explicit', word: m[0].trim(), date: d });
  }

  // 2) Kata relatif
  if ((m = take(/\blusa\b/i))) cands.push({ kind: 'relative', word: 'lusa', date: addDays(today, 2) });
  if ((m = take(/\bbesok\b/i))) cands.push({ kind: 'relative', word: 'besok', date: addDays(today, 1) });
  if ((m = take(/\b(?:hari ini|hr ini)\b/i))) cands.push({ kind: 'relative', word: 'hari ini', date: today });
  if ((m = take(/\bminggu depan\b/i))) cands.push({ kind: 'relative', word: 'minggu depan', date: addDays(today, 7) });

  // 3) Nama hari
  if ((m = take(new RegExp(`\\b(?:hari\\s+)?(${HARI.join('|')})(?:\\s+depan)?\\b`, 'i')))) {
    const idx = HARI.indexOf(m[1].toLowerCase());
    // kalau "besok minggu" dsb. cocok dengan kata relatif, pakai tanggal itu
    const sama = cands.find(c => c.kind === 'relative' && c.date.getDay() === idx);
    let diff = (idx - today.getDay() + 7) % 7;
    if (diff === 0) diff = 7; // hari yang sama = minggu depan
    cands.push({ kind: 'weekday', word: m[1].toLowerCase(), idx, date: sama ? sama.date : addDays(today, diff) });
  }

  if (!cands.length) return { date: null, text: out, conflicts: [] };

  // Prioritas: tanggal eksplisit > nama hari > kata relatif
  const urut = { explicit: 0, weekday: 1, relative: 2 };
  cands.sort((a, b) => urut[a.kind] - urut[b.kind]);
  const pilih = cands[0];

  // Kandidat lain yang tidak cocok dengan pilihan dilaporkan sebagai konflik
  const conflicts = [];
  for (const c of cands.slice(1)) {
    const bentrok = c.kind === 'weekday'
      ? pilih.date.getDay() !== c.idx
      : toISO(pilih.date) !== toISO(c.date);
    if (bentrok) conflicts.push({ word: c.word, date: toISO(c.date) });
  }

  return { date: toISO(pilih.date), text: out, conflicts };
}

function extractTime(text) {
  const m = text.match(/\b(?:jam|pukul|pkl)\s*(\d{1,2})(?:[.:](\d{2}))?(?:\s*(pagi|siang|sore|malam))?\b/i);
  if (!m) return { time: null, text };
  let h = +m[1];
  const min = m[2] || '00';
  const part = (m[3] || '').toLowerCase();
  if ((part === 'sore' || part === 'malam') && h < 12) h += 12;
  if (part === 'siang' && h <= 6) h += 12;
  if (h > 23) return { time: null, text };
  return { time: `${String(h).padStart(2, '0')}:${min}`, text: text.replace(m[0], ' ') };
}

function extractPriority(text) {
  let m = text.match(/\bprioritas\s+(tinggi|sedang|rendah)\b/i);
  if (m) return { priority: m[1].toLowerCase(), text: text.replace(m[0], ' ') };
  m = text.match(/\b(penting|urgent|darurat)\b/i);
  if (m) return { priority: 'tinggi', text: text.replace(m[0], ' ') };
  return { priority: 'sedang', text };
}

function cleanTitle(s) {
  s = s
    .replace(/\b(tolong|dong|deh|ya|yaa|catat(?:in)?|tambah(?:in|kan)?|masukin|ada|deadline|tenggat|dikumpul(?:in|kan)?|batas)\b/gi, ' ')
    .replace(/[,;]+/g, ' ');
  const tanpaTugas = s.replace(/\btugas\b/i, ' ');
  if (tanpaTugas.trim()) s = tanpaTugas; // kategori sudah tampil sebagai label

  let prev;
  do {
    prev = s;
    s = s.trim()
      .replace(/^(di|pada|hari|ke|untuk|yang|nya|-)\s+/i, '')
      .replace(/\s+(di|pada|hari|ke|untuk|yang|nya|-)$/i, '');
  } while (s !== prev);

  return s.replace(/\s+/g, ' ').trim()
    .split(' ')
    .map(w => (w && w === w.toLowerCase() ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}

/* ---------- cari tugas dari potongan nama ---------- */
function findTask(tasks, query) {
  const words = query.toLowerCase().split(/\s+/).filter(w => w && !FILLER.has(w));
  if (!words.length) return null;
  const hits = tasks.filter(t => words.every(w => t.title.toLowerCase().includes(w)));
  hits.sort((a, b) => (a.done - b.done) || String(a.date).localeCompare(String(b.date)));
  return hits[0] || null;
}

/* ---------- parser utama ---------- */
function parseCommand(raw, now = new Date()) {
  const text = raw.trim();
  let m;
  if (!text) return { type: 'empty' };

  if (/^(bantuan|help|\?)$/i.test(text)) return { type: 'help' };

  /* ---- pengaturan tampilan ---- */
  if ((m = text.match(/^(?:tampilan|tampilkan|mode|lihat|view)\s+(daftar|list|kalender|calendar|keduanya|semua|both)$/i))) {
    return { type: 'layout', key: 'view', value: VIEW_MAP[m[1].toLowerCase()] };
  }
  if ((m = text.match(/^chat\s+(?:di\s+)?(kiri|kanan|atas|bawah)$/i))) {
    return { type: 'layout', key: 'chat', value: POS_MAP[m[1].toLowerCase()] };
  }
  if ((m = text.match(/^(?:tampilan|mode)\s+(padat|nyaman)$/i))) {
    return { type: 'layout', key: 'density', value: m[1].toLowerCase() };
  }
  if ((m = text.match(/^(sembunyikan|sembunyiin|tutup|hide|tampilkan|munculkan|munculin|buka|show)\s+(chat|bio)$/i))) {
    return { type: 'show', what: m[2].toLowerCase(), on: /^(tampilkan|munculkan|munculin|buka|show)$/i.test(m[1]) };
  }
  if ((m = text.match(/^(?:warna|tema|aksen)\s+(#[0-9a-f]{6}|biru|hijau|ungu|merah|oranye|pink|teal)$/i))) {
    return { type: 'accent', value: m[1].toLowerCase() };
  }

  /* ---- navigasi kalender ---- */
  if ((m = text.match(/^(?:bulan\s+|kalender\s+(?:bulan\s+)?)(depan|berikutnya|lalu|kemarin|sebelumnya|ini)$/i))) {
    const w = m[1].toLowerCase();
    return { type: 'cal', dir: (w === 'depan' || w === 'berikutnya') ? 1 : (w === 'ini' ? 0 : -1) };
  }
  if ((m = text.match(new RegExp(`^(?:buka|lihat|ke)\\s+(?:bulan\\s+)?(${BULAN.join('|')})(?:\\s+(\\d{4}))?$`, 'i')))) {
    return { type: 'cal_goto', month: BULAN.indexOf(m[1].toLowerCase()), year: m[2] ? +m[2] : null };
  }

  /* ---- bio ---- */
  if ((m = text.match(/^(?:namaku|nama saya)\s*(?:adalah|[:=])?\s*(.+)$/i)) || (m = text.match(/^nama\s*[:=]\s*(.+)$/i))) {
    return { type: 'bio', field: 'name', value: m[1].trim() };
  }
  if ((m = text.match(/^bio(?:ku)?(?:\s*[:=]\s*|\s+)([\s\S]+)$/i))) {
    return { type: 'bio', field: 'bio', value: m[1].trim() };
  }
  if ((m = text.match(/^(kampus|universitas|jurusan|prodi|semester)\s*[:=]\s*(.+)$/i))) {
    return { type: 'bio', field: FIELD_MAP[m[1].toLowerCase()], value: m[2].trim() };
  }
  if ((m = text.match(/^semester\s+(\d{1,2})$/i))) {
    return { type: 'bio', field: 'semester', value: m[1] };
  }

  if (/^(?:hapus|bersihin|bersihkan|buang)\s+(?:semua\s+)?(?:yang\s+)?(?:sudah\s+|udah\s+)?(?:selesai|beres|done)$/i.test(text)) {
    return { type: 'clear_done' };
  }

  /* ---- catatan per tugas ---- */
  if ((m = text.match(/^(?:hapus|bersihin|kosongin|buang)\s+(?:catatan|note)\s+(.+)$/i))) {
    return { type: 'note_clear', query: m[1].trim() };
  }
  if ((m = text.match(/^(tambah(?:in|kan)?\s+)?(?:catatan|note|notes)\s+([^:=\n]+?)\s*[:=]\s*([\s\S]+)$/i))) {
    return { type: 'note', query: m[2].trim(), value: m[3].trim(), append: !!m[1] };
  }

  if ((m = text.match(/^(?:hapus|delete|buang|batalin|batalkan|cancel)\s+(.+)$/i))) {
    return { type: 'delete', query: m[1] };
  }

  if ((m = text.match(/^(?:pindah(?:in|kan)?|geser(?:in)?|ubah|ganti|reschedule|undur(?:in)?|majuin)\s+(.+?)\s+(?:ke|jadi|menjadi)\s+(.+)$/i))) {
    const d = extractDate(m[2], now);
    const t = extractTime(d.text);
    return { type: 'move', query: m[1], date: d.date, time: t.time };
  }

  if ((m = text.match(/^(?:sudah|udah|dah)\s+(?:selesai|beres|kelar)\s+(.+)$/i))
    || (m = text.match(/^(?:tandai\s+)?(?:selesai|beres|done|centang|kelar)\s+(.+)$/i))
    || (m = text.match(/^(.+?)\s+(?:(?:sudah|udah|dah|telah)\s+)?(?:selesai|beres|done|kelar)$/i))) {
    return { type: 'done', query: m[1] };
  }

  // Selain itu: anggap tambah tugas/event baru
  // Semua tulisan setelah "catatan:" disimpan apa adanya sebagai catatan tugas
  // (boleh panjang dan banyak baris), tidak ikut dibaca sebagai tanggal/judul.
  let body = text;
  let notes = '';
  const nm = text.match(/\b(?:catatan|note|notes|keterangan)\s*[:=]\s*([\s\S]*)$/i);
  if (nm) { notes = nm[1].trim(); body = text.slice(0, nm.index); }
  if (!body.trim()) return { type: 'unknown' };

  const d = extractDate(body, now);
  const t = extractTime(d.text);
  const p = extractPriority(t.text);
  // Kata "tugas" yang ditulis eksplisit selalu menang atas kata kunci lain.
  const kategori = /\btugas\b/i.test(body)
    ? 'tugas'
    : (KATEGORI.find(([, re]) => re.test(body)) || ['tugas'])[0];
  let title = cleanTitle(p.text);
  if (!title) title = kategori[0].toUpperCase() + kategori.slice(1);

  return {
    type: 'add',
    task: { title, category: kategori, date: d.date, time: t.time, priority: p.priority, notes },
    conflicts: d.conflicts,
  };
}

if (typeof module !== 'undefined') {
  module.exports = { parseCommand, findTask, extractDate, extractTime };
}
