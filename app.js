/*
  app.js
  State, tampilan (daftar, kalender, bio), pengaturan layout, dan logika chat.
  Semua data disimpan di localStorage browser (tanpa server / tanpa akun).
*/

const KEY = 'planner-chat-v1';
const SKEY = 'planner-chat-settings-v1';
const PRIORITAS_URUT = { tinggi: 0, sedang: 1, rendah: 2 };

const ACCENTS = {
  biru: '#3b6df0', hijau: '#2f9e5b', ungu: '#7c4dff', merah: '#d6453d',
  oranye: '#e8830c', pink: '#d6409f', teal: '#139a9a',
};

const DEFAULT_SETTINGS = {
  view: 'both',        // list | calendar | both
  chat: 'right',       // left | right | top | bottom
  density: 'nyaman',   // nyaman | padat
  accent: '#3b6df0',
  showBio: true,
  showChat: true,
  profile: { name: '', campus: '', major: '', semester: '', bio: '' },
};

const CONTOH = [
  'besok jam 10 kuis statistika',
  'tugas basdat deadline jumat prioritas tinggi',
  'pindah kuis statistika ke lusa',
  'tugas basdat udah selesai',
  'besok kuis analitik catatan: bab 3-5, bawa kalkulator',
  'tampilan kalender',
  'chat di bawah',
  'bulan depan',
  'namaku Budi',
  'bantuan',
];

const BANTUAN = `Tugas & jadwal:
• besok jam 10 kuis statistika
• tugas basdat deadline jumat prioritas tinggi
• ujian kalkulus 20 desember jam 1 siang
• pindah kuis statistika ke senin
• tugas basdat udah selesai
• hapus kuis statistika / hapus yang selesai

Kalender:
• bulan depan / bulan lalu / bulan ini
• buka januari 2027
• klik tanggal di kalender, lalu tugas tanpa tanggal masuk ke situ

Tampilan:
• tampilan daftar / kalender / keduanya
• chat di kiri / kanan / atas / bawah
• tampilan padat / nyaman
• warna biru / hijau / ungu / #ff8800
• sembunyikan bio, tampilkan bio

Catatan per tugas (boleh panjang, boleh banyak baris):
• besok kuis analitik catatan: bab 3-5, bawa kalkulator
• catatan kuis analitik: tambahan materi ...
• tambah catatan kuis analitik: satu poin lagi
• hapus catatan kuis analitik
• atau klik "+ Catatan" di tugasnya
• Shift+Enter = baris baru di kotak chat

Bio:
• namaku Budi
• kampus: UNESA, jurusan: Informatika, semester: 5
• bio: suka ngoding sambil ngopi`;

/* ---------- data ---------- */
const clone = o => JSON.parse(JSON.stringify(o));

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(tasks)); } catch { /* abaikan */ }
}
function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(SKEY)) || {};
    return { ...clone(DEFAULT_SETTINGS), ...s, profile: { ...DEFAULT_SETTINGS.profile, ...(s.profile || {}) } };
  } catch {
    return clone(DEFAULT_SETTINGS);
  }
}
function saveSettings() {
  try { localStorage.setItem(SKEY, JSON.stringify(settings)); } catch { /* abaikan */ }
}

let tasks = load();
let settings = loadSettings();
let cal = { y: new Date().getFullYear(), m: new Date().getMonth() };
let selectedDate = null; // tanggal yang diklik di kalender (ISO) atau null
const openNotes = new Set(); // id tugas yang kolom catatannya sedang dibuka

/* ---------- util tampilan ---------- */
const $ = s => document.querySelector(s);

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'checked') el.checked = v;
    else el.setAttribute(k, v);
  }
  el.append(...kids.filter(x => x != null && x !== false));
  return el;
}

function parseISO(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
function dayDiff(s) { return Math.round((parseISO(s) - startOfDay(new Date())) / 86400000); }

function dateLabel(s) {
  const diff = dayDiff(s);
  const base = parseISO(s).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' });
  if (diff === 0) return `Hari ini · ${base}`;
  if (diff === 1) return `Besok · ${base}`;
  if (diff === 2) return `Lusa · ${base}`;
  return base;
}

function cmp(a, b) {
  return String(a.date).localeCompare(String(b.date))
    || String(a.time || '99:99').localeCompare(String(b.time || '99:99'))
    || PRIORITAS_URUT[a.priority] - PRIORITAS_URUT[b.priority];
}

/* ---------- pengaturan layout ---------- */
function applySettings() {
  const app = $('#app');
  app.dataset.chat = settings.chat;
  app.classList.toggle('nochat', !settings.showChat);
  $('#views').dataset.view = settings.view;
  document.body.dataset.density = settings.density;
  $('#bio').hidden = !settings.showBio;
  $('#chat').hidden = !settings.showChat;

  if (settings.accent === DEFAULT_SETTINGS.accent) document.documentElement.style.removeProperty('--accent');
  else document.documentElement.style.setProperty('--accent', settings.accent);
  $('#accent-input').value = settings.accent;

  document.querySelectorAll('#settings .seg[data-key]').forEach(seg => {
    seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', settings[seg.dataset.key] === b.dataset.val));
  });
  document.querySelectorAll('#settings [data-toggle]').forEach(b => {
    b.classList.toggle('on', !!settings[b.dataset.toggle]);
  });
}

function commitSettings() {
  saveSettings();
  applySettings();
  render();
}

$('#settings').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.toggle) {
    settings[b.dataset.toggle] = !settings[b.dataset.toggle];
  } else if (b.dataset.val) {
    settings[b.closest('.seg').dataset.key] = b.dataset.val;
  } else if (b.id === 'reset-layout') {
    settings = { ...clone(DEFAULT_SETTINGS), profile: settings.profile };
  } else {
    return;
  }
  commitSettings();
});

$('#accent-input').addEventListener('input', e => {
  settings.accent = e.target.value;
  saveSettings();
  applySettings();
});

/* ---------- render: bio ---------- */
function renderBio() {
  const p = settings.profile;
  const v = $('#bio-view');
  v.replaceChildren();

  const inisial = (p.name || '?').trim().charAt(0).toUpperCase() || '?';
  const info = [p.major, p.campus, p.semester ? `Semester ${p.semester}` : ''].filter(Boolean).join(' · ');
  const aktif = tasks.filter(t => !t.done).length;
  const selesai = tasks.length - aktif;

  v.append(
    h('div', { class: 'avatar' }, inisial),
    h('div', { class: 'bio-info' },
      h('h2', {}, p.name || 'Kenalan dulu, siapa namamu?'),
      info ? h('p', { class: 'sub' }, info) : null,
      h('p', { class: 'bio-text' }, p.bio || 'Ketik di chat: "namaku Budi" atau "bio: ...", atau klik Edit.'),
      h('div', { class: 'stats' },
        h('span', { class: 'chip' }, `${aktif} aktif`),
        h('span', { class: 'chip' }, `${selesai} selesai`)),
    ),
    h('button', { type: 'button', class: 'plain', onclick: openBioForm }, 'Edit'),
  );
}

function openBioForm() {
  const p = settings.profile;
  $('#bf-name').value = p.name;
  $('#bf-semester').value = p.semester;
  $('#bf-campus').value = p.campus;
  $('#bf-major').value = p.major;
  $('#bf-bio').value = p.bio;
  $('#bio-view').hidden = true;
  $('#bio-form').hidden = false;
  $('#bf-name').focus();
}

function closeBioForm() {
  $('#bio-form').hidden = true;
  $('#bio-view').hidden = false;
}

$('#bio-form').addEventListener('submit', e => {
  e.preventDefault();
  settings.profile = {
    name: $('#bf-name').value.trim(),
    semester: $('#bf-semester').value.trim(),
    campus: $('#bf-campus').value.trim(),
    major: $('#bf-major').value.trim(),
    bio: $('#bf-bio').value.trim(),
  };
  saveSettings();
  closeBioForm();
  renderBio();
});
$('#bf-cancel').addEventListener('click', closeBioForm);

/* ---------- render: daftar tugas ---------- */
function noteEditor(t) {
  const ta = h('textarea', {
    class: 'note-input', rows: '4', 'data-id': String(t.id), 'aria-label': 'Catatan tugas',
    placeholder: 'Tulis catatan sepanjang apa pun: materi, link, daftar bawaan, dll.',
  });
  ta.value = t.notes || '';
  ta.addEventListener('input', () => { t.notes = ta.value; save(); }); // tersimpan otomatis
  return h('div', { class: 'notes' },
    ta,
    h('div', { class: 'row' },
      h('span', { class: 'hint' }, 'Tersimpan otomatis.'),
      h('button', { type: 'button', class: 'plain', onclick: () => { openNotes.delete(t.id); render(); } }, 'Tutup')),
  );
}

function openNote(t) {
  openNotes.add(t.id);
  render();
  setTimeout(() => {
    const el = document.querySelector(`.note-input[data-id="${t.id}"]`);
    if (el) el.focus();
  }, 0);
}

function taskEl(t) {
  const terbuka = openNotes.has(t.id);
  const catatan = t.notes || '';
  const barisPertama = catatan.split('\n').find(l => l.trim()) || '';

  return h('div', { class: 'task' + (t.done ? ' done' : '') },
    h('input', {
      type: 'checkbox', checked: t.done, 'aria-label': 'Selesai',
      onchange: () => { t.done = !t.done; save(); render(); },
    }),
    h('span', { class: 'title' }, t.title),
    h('span', { class: 'meta' },
      t.time && h('span', {}, t.time),
      h('span', { class: 'chip' }, t.category),
      t.priority !== 'sedang' && h('span', { class: 'chip ' + t.priority }, t.priority),
    ),
    h('button', {
      type: 'button', class: 'notebtn' + (catatan ? ' has' : ''), 'aria-expanded': String(terbuka),
      onclick: () => { if (terbuka) { openNotes.delete(t.id); render(); } else openNote(t); },
    }, catatan ? 'Catatan ✓' : '+ Catatan'),
    h('button', {
      class: 'del', 'aria-label': 'Hapus',
      onclick: () => { tasks = tasks.filter(x => x.id !== t.id); openNotes.delete(t.id); save(); render(); },
    }, '×'),
    !terbuka && barisPertama
      ? h('button', { type: 'button', class: 'note-preview', onclick: () => openNote(t) }, barisPertama)
      : null,
    terbuka ? noteEditor(t) : null,
  );
}

function section(title, items, cls = '') {
  return h('section', { class: 'group ' + cls }, h('h2', {}, title), ...items.map(taskEl));
}

function renderTasks() {
  const box = $('#tasks');
  box.replaceChildren();

  const aktif = tasks.filter(t => !t.done);
  const selesai = tasks.filter(t => t.done);
  const telat = aktif.filter(t => t.date && dayDiff(t.date) < 0).sort(cmp);
  const mendatang = aktif.filter(t => t.date && dayDiff(t.date) >= 0).sort(cmp);
  const tanpaTanggal = aktif.filter(t => !t.date);

  if (!tasks.length) {
    box.append(h('p', { class: 'empty' }, 'Belum ada tugas. Coba ketik di chat: "besok jam 10 kuis statistika".'));
  }

  if (telat.length) box.append(section('Terlambat', telat, 'late'));

  const perTanggal = new Map();
  mendatang.forEach(t => {
    if (!perTanggal.has(t.date)) perTanggal.set(t.date, []);
    perTanggal.get(t.date).push(t);
  });
  for (const [tgl, items] of perTanggal) box.append(section(dateLabel(tgl), items));

  if (tanpaTanggal.length) box.append(section('Tanpa tanggal', tanpaTanggal));

  if (selesai.length) {
    box.append(h('details', { class: 'group' },
      h('summary', {}, `Selesai (${selesai.length})`),
      ...selesai.map(taskEl)));
  }
}

/* ---------- render: kalender ---------- */
function renderCalendar() {
  $('#cal-title').textContent = new Date(cal.y, cal.m, 1)
    .toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });

  const grid = $('#cal-grid');
  grid.replaceChildren();
  ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].forEach(d => grid.append(h('div', { class: 'cal-dow' }, d)));

  const offset = (new Date(cal.y, cal.m, 1).getDay() + 6) % 7; // minggu mulai Senin
  const jumlahHari = new Date(cal.y, cal.m + 1, 0).getDate();
  const total = Math.ceil((offset + jumlahHari) / 7) * 7;

  const perTanggal = new Map();
  tasks.forEach(t => {
    if (!t.date) return;
    if (!perTanggal.has(t.date)) perTanggal.set(t.date, []);
    perTanggal.get(t.date).push(t);
  });

  const hariIni = toISO(new Date());
  for (let i = 0; i < total; i++) {
    const d = new Date(cal.y, cal.m, 1 - offset + i);
    const iso = toISO(d);
    const items = (perTanggal.get(iso) || []).sort(cmp);
    const cls = ['day'];
    if (d.getMonth() !== cal.m) cls.push('out');
    if (iso === hariIni) cls.push('today');
    if (iso === selectedDate) cls.push('sel');

    grid.append(h('button', {
      type: 'button',
      class: cls.join(' '),
      'aria-label': `${d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })}, ${items.length} item`,
      onclick: () => { selectedDate = selectedDate === iso ? null : iso; render(); },
    },
      h('span', { class: 'num' }, String(d.getDate())),
      ...items.slice(0, 3).map(t =>
        h('span', { class: `cl ${t.priority}${t.done ? ' done' : ''}` }, (t.time ? t.time + ' ' : '') + t.title)),
      items.length > 3 ? h('span', { class: 'more' }, `+${items.length - 3} lagi`) : null,
      items.length ? h('span', { class: 'dots' }, ...items.slice(0, 4).map(() => h('i'))) : null,
    ));
  }

  const det = $('#day-detail');
  det.replaceChildren();
  if (selectedDate) {
    const items = tasks.filter(t => t.date === selectedDate).sort(cmp);
    det.append(
      h('h3', {}, dateLabel(selectedDate)),
      ...(items.length ? items.map(taskEl) : [h('p', { class: 'empty small' }, 'Belum ada apa-apa di tanggal ini.')]),
      h('p', { class: 'hint' }, 'Tugas baru yang kamu ketik tanpa menyebut tanggal akan masuk ke tanggal ini. Klik tanggalnya lagi untuk melepas.'),
    );
  } else {
    det.append(h('p', { class: 'hint' }, 'Klik sebuah tanggal untuk melihat isinya atau menambah tugas ke tanggal itu.'));
  }
}

function shiftMonth(n) {
  const d = new Date(cal.y, cal.m + n, 1);
  cal = { y: d.getFullYear(), m: d.getMonth() };
  renderCalendar();
}
$('#cal-prev').addEventListener('click', () => shiftMonth(-1));
$('#cal-next').addEventListener('click', () => shiftMonth(1));
$('#cal-today').addEventListener('click', () => {
  const n = new Date();
  cal = { y: n.getFullYear(), m: n.getMonth() };
  renderCalendar();
});

function jumpCalendarTo(iso) {
  const d = parseISO(iso);
  cal = { y: d.getFullYear(), m: d.getMonth() };
}

function render() {
  $('#today').textContent = new Date().toLocaleDateString('id-ID',
    { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  renderBio();
  renderTasks();
  renderCalendar();
}

/* ---------- logika perintah chat ---------- */
const NAMA_VIEW = { list: 'daftar', calendar: 'kalender', both: 'daftar + kalender' };
const NAMA_POS = { left: 'kiri', right: 'kanan', top: 'atas', bottom: 'bawah' };
const NAMA_FIELD = { name: 'Nama', campus: 'Kampus', major: 'Jurusan', semester: 'Semester', bio: 'Bio' };

function handle(text) {
  const cmd = parseCommand(text, new Date());

  switch (cmd.type) {
    case 'empty':
      return '';

    case 'help':
      return BANTUAN;

    case 'add': {
      const task = { id: Date.now() + Math.random(), done: false, notes: '', ...cmd.task };
      let catatan = '';
      if (!task.date && selectedDate) {
        task.date = selectedDate;
        catatan = ' (masuk ke tanggal yang kamu pilih di kalender)';
      }
      tasks.push(task);
      save();
      if (task.date) jumpCalendarTo(task.date);
      const kapan = task.date ? dateLabel(task.date) : 'tanpa tanggal';
      let peringatan = '';
      if (cmd.conflicts && cmd.conflicts.length) {
        const daftar = cmd.conflicts.map(c => `"${c.word}" (${dateLabel(c.date)})`).join(' dan ');
        peringatan = `\n\nCatatan: tanggal dan harinya nggak cocok. Aku pakai ${dateLabel(task.date)}, tapi kamu juga nulis ${daftar}. Kalau salah, ketik misalnya: pindah ${task.title.toLowerCase()} ke ${cmd.conflicts[0].word}`;
      }
      return `Oke, ditambah: ${task.title} (${task.category}), ${kapan}${task.time ? ' jam ' + task.time : ''}${catatan}.${task.notes ? ' Catatan ikut disimpan.' : ''}${peringatan}`;
    }

    case 'note': {
      const t = findTask(tasks, cmd.query);
      if (!t) return `Nggak nemu tugas yang cocok dengan "${cmd.query}".`;
      t.notes = cmd.append && t.notes ? t.notes + '\n' + cmd.value : cmd.value;
      save();
      return `Catatan ${cmd.append ? 'ditambahkan ke' : 'disimpan di'} "${t.title}".`;
    }

    case 'note_clear': {
      const t = findTask(tasks, cmd.query);
      if (!t) return `Nggak nemu tugas yang cocok dengan "${cmd.query}".`;
      t.notes = '';
      save();
      return `Catatan di "${t.title}" dikosongkan.`;
    }

    case 'done': {
      const t = findTask(tasks, cmd.query);
      if (!t) return `Nggak nemu tugas yang cocok dengan "${cmd.query}".`;
      t.done = true;
      save();
      return `Mantap, "${t.title}" ditandai selesai.`;
    }

    case 'delete': {
      const t = findTask(tasks, cmd.query);
      if (!t) return `Nggak nemu tugas yang cocok dengan "${cmd.query}".`;
      tasks = tasks.filter(x => x.id !== t.id);
      save();
      return `"${t.title}" dihapus.`;
    }

    case 'clear_done': {
      const n = tasks.filter(t => t.done).length;
      tasks = tasks.filter(t => !t.done);
      save();
      return n ? `${n} tugas selesai dibersihkan.` : 'Belum ada tugas yang selesai.';
    }

    case 'move': {
      const t = findTask(tasks, cmd.query);
      if (!t) return `Nggak nemu tugas yang cocok dengan "${cmd.query}".`;
      if (!cmd.date && !cmd.time) return 'Mau dipindah ke kapan? Contoh: "pindah kuis statistika ke senin jam 9".';
      if (cmd.date) t.date = cmd.date;
      if (cmd.time) t.time = cmd.time;
      save();
      if (t.date) jumpCalendarTo(t.date);
      return `"${t.title}" dipindah ke ${t.date ? dateLabel(t.date) : 'tanpa tanggal'}${t.time ? ' jam ' + t.time : ''}.`;
    }

    case 'layout': {
      settings[cmd.key] = cmd.value;
      commitSettings();
      if (cmd.key === 'view') return `Tampilan diganti ke ${NAMA_VIEW[cmd.value]}.`;
      if (cmd.key === 'chat') return `Chat dipindah ke ${NAMA_POS[cmd.value]}.`;
      return `Kepadatan diganti ke ${cmd.value}.`;
    }

    case 'show': {
      settings[cmd.what === 'bio' ? 'showBio' : 'showChat'] = cmd.on;
      commitSettings();
      if (cmd.what === 'chat' && !cmd.on) return 'Chat disembunyikan. Munculkan lagi lewat "Atur tampilan" di kanan atas.';
      return `${cmd.what === 'bio' ? 'Bio' : 'Chat'} ${cmd.on ? 'ditampilkan' : 'disembunyikan'}.`;
    }

    case 'accent': {
      settings.accent = ACCENTS[cmd.value] || cmd.value;
      commitSettings();
      return `Warna aksen diganti ke ${cmd.value}.`;
    }

    case 'cal': {
      if (cmd.dir === 0) {
        const n = new Date();
        cal = { y: n.getFullYear(), m: n.getMonth() };
        renderCalendar();
      } else {
        shiftMonth(cmd.dir);
      }
      if (settings.view === 'list') { settings.view = 'both'; commitSettings(); }
      return `Kalender: ${new Date(cal.y, cal.m, 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}.`;
    }

    case 'cal_goto': {
      cal = { y: cmd.year || (cmd.month < cal.m ? cal.y + 1 : cal.y), m: cmd.month };
      if (settings.view === 'list') settings.view = 'both';
      commitSettings();
      return `Kalender: ${new Date(cal.y, cal.m, 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}.`;
    }

    case 'bio': {
      settings.profile[cmd.field] = cmd.value;
      if (!settings.showBio) settings.showBio = true;
      commitSettings();
      return `${NAMA_FIELD[cmd.field]} disimpan: ${cmd.value}`;
    }
  }
  return 'Aku belum ngerti. Ketik "bantuan" untuk contoh.';
}

/* ---------- chat UI ---------- */
function addMsg(role, text) {
  const log = $('#log');
  log.append(h('div', { class: 'msg ' + role }, text));
  log.scrollTop = log.scrollHeight;
}

function kirim(text) {
  text = text.trim();
  if (!text) return;
  addMsg('me', text);
  const balasan = handle(text);
  if (balasan) addMsg('bot', balasan);
  render();
}

const inputEl = $('#input');
function autosize() {
  inputEl.style.height = 'auto';
  inputEl.style.height = Math.min(inputEl.scrollHeight, 160) + 'px';
}
inputEl.addEventListener('input', autosize);
inputEl.addEventListener('keydown', e => {
  // Enter = kirim, Shift+Enter = baris baru
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    $('#form').requestSubmit();
  }
});

$('#form').addEventListener('submit', e => {
  e.preventDefault();
  kirim(inputEl.value);
  inputEl.value = '';
  autosize();
  inputEl.focus();
});

CONTOH.forEach(c => {
  $('#chips').append(h('button', { type: 'button', onclick: () => kirim(c) }, c));
});

addMsg('bot', 'Halo! Ketik tugas atau jadwalmu pakai bahasa biasa, nanti aku rapiin. Layout juga bisa diatur lewat chat (mis. "tampilan kalender", "chat di bawah"). Ketik "bantuan" untuk contoh.');
applySettings();
render();
