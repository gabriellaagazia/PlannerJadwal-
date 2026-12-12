/*
  bunny.js - kelinci kecil yang lompat-lompat di bawah layar.
  - Klik kelinci: lompat tinggi + ngomong sesuatu.
  - Centang tugas selesai: kelinci ikut seneng.
  - Bisa dimatikan lewat "Atur tampilan" -> Kelinci (tersimpan di localStorage).
  Berdiri sendiri, tidak mengubah app.js.
*/
(function () {
  const KEY = 'plannerBunnyOn';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SAYS = [
    'semangat ya! 🥕', 'udah minum air belum? 💧', 'satu tugas dulu, pelan-pelan',
    'istirahat bentar boleh kok', 'kamu pasti bisa!', 'hop hop hop~',
    'jangan lupa makan 🍙', 'deadline? aku temenin 🐰', 'nyam nyam wortel'
  ];
  const YAY = ['yay! 🎉', 'hebat banget!', 'satu beres! ✨', 'mantap~ 💖'];

  function on() { try { return localStorage.getItem(KEY) !== '0'; } catch (e) { return true; } }
  function save(v) { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {} }

  const el = document.createElement('div');
  el.id = 'bunny';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `
    <div class="bubble"></div>
    <div class="flip">
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="12" cy="50" rx="6" ry="6" fill="#fff" stroke="#e9c9d6" stroke-width="2"/>
        <ellipse cx="30" cy="48" rx="19" ry="12" fill="#fff" stroke="#e9c9d6" stroke-width="2"/>
        <ellipse cx="26" cy="59" rx="8" ry="3.5" fill="#fff" stroke="#e9c9d6" stroke-width="2"/>
        <ellipse cx="42" cy="59" rx="6" ry="3.2" fill="#fff" stroke="#e9c9d6" stroke-width="2"/>
        <g class="ear-l">
          <ellipse cx="39" cy="12" rx="4.6" ry="13" fill="#fff" stroke="#e9c9d6" stroke-width="2" transform="rotate(-8 39 12)"/>
          <ellipse cx="39" cy="13" rx="2" ry="8" fill="#f9bfd0" transform="rotate(-8 39 13)"/>
        </g>
        <g class="ear-r">
          <ellipse cx="49" cy="14" rx="4.6" ry="12" fill="#fff" stroke="#e9c9d6" stroke-width="2" transform="rotate(14 49 14)"/>
          <ellipse cx="49" cy="15" rx="2" ry="7.5" fill="#f9bfd0" transform="rotate(14 49 15)"/>
        </g>
        <circle cx="46" cy="36" r="13" fill="#fff" stroke="#e9c9d6" stroke-width="2"/>
        <ellipse class="eye" cx="51" cy="34" rx="2" ry="2.6" fill="#4a2f3b"/>
        <circle cx="51.7" cy="33" r=".7" fill="#fff"/>
        <ellipse cx="40" cy="40" rx="3.6" ry="2.4" fill="#fbc9d8" opacity=".85"/>
        <path d="M57 38.5 q1.6 1.2 0 2.4 q-1.6-1.2 0-2.4z" fill="#f48fb1"/>
        <path d="M56.6 41 q-1.6 2 -3.4 1" stroke="#c98ba2" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      </svg>
    </div>`;
  document.body.appendChild(el);
  const bubble = el.querySelector('.bubble');
  const svg = el.querySelector('svg');

  let x = 20, dir = 1, timer = null, bubbleT = null, busy = false;
  const W = 64;
  const maxX = () => Math.max(20, window.innerWidth - W - 16);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];

  function place() { el.style.left = x + 'px'; el.classList.toggle('left', dir < 0); }

  function say(txt, ms) {
    bubble.textContent = txt;
    bubble.classList.add('show');
    clearTimeout(bubbleT);
    bubbleT = setTimeout(() => bubble.classList.remove('show'), ms || 2200);
  }

  function heart(ch) {
    const r = el.getBoundingClientRect();
    const h = document.createElement('div');
    h.className = 'bunny-heart';
    h.textContent = ch || pick(['💖', '💗', '✨']);
    h.style.left = (r.left + r.width / 2 + rnd(-14, 14)) + 'px';
    h.style.top = (r.top - 4) + 'px';
    document.body.appendChild(h);
    setTimeout(() => h.remove(), 1200);
  }

  function anim(cls, ms) {
    el.classList.remove('hop', 'big', 'spin', 'tilt', 'wave');
    void el.offsetWidth; // restart animasi
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), ms);
  }

  function hop() {
    if (!on() || reduce) return;
    const step = rnd(45, 95);
    if (x + dir * step > maxX()) dir = -1;
    else if (x + dir * step < 10) dir = 1;
    else if (Math.random() < 0.15) dir = -dir;
    x = Math.min(maxX(), Math.max(10, x + dir * step));
    place();
    anim('hop', 560);
  }

  function loop() {
    clearTimeout(timer);
    if (!on() || reduce) return;
    if (!busy && !sleeping && Math.random() < 0.22) {
      trick();
      timer = setTimeout(loop, rnd(3500, 6500));
      return;
    }
    if (!busy && !sleeping) {
      // 1-3 lompatan beruntun, lalu duduk sebentar
      const n = 1 + Math.floor(Math.random() * 3);
      let i = 0;
      (function chain() {
        if (i++ < n && on()) { hop(); setTimeout(chain, 680); }
      })();
      timer = setTimeout(loop, n * 680 + rnd(1200, 3800));
    } else timer = setTimeout(loop, sleeping ? 4000 : 1500);
  }

  function celebrate(txt) {
    if (!on()) return;
    busy = true;
    anim('big', 800);
    say(txt || pick(YAY), 1800);
    heart(); setTimeout(heart, 220); setTimeout(heart, 440);
    setTimeout(() => { busy = false; }, 1200);
  }

  svg.addEventListener('click', () => celebrate(pick(SAYS)));

  // centang tugas -> kelinci seneng
  document.addEventListener('change', e => {
    const t = e.target;
    if (t && t.matches && t.matches('input[type=checkbox]') && t.checked && t.closest('.task')) celebrate();
  });
  // kirim chat -> lompat kecil
  const form = document.getElementById('form');
  if (form) form.addEventListener('submit', () => { if (on() && !reduce) { anim('hop', 560); } });

  window.addEventListener('resize', () => { x = Math.min(x, maxX()); place(); });


  /* ---------- reaksi di momen tertentu ---------- */
  let sleeping = false, idleT = null, zzzT = null;

  function react(cls, ms, txt, chars, sayMs) {
    if (!on()) return;
    wake(true);
    busy = true;
    anim(cls, ms);
    if (txt) say(txt, sayMs || 2000);
    (chars || []).forEach((c, i) => setTimeout(() => heart(c), i * 180));
    setTimeout(() => { busy = false; }, ms + 300);
  }

  // trik acak saat lagi santai (kadang-kadang saja)
  function trick() {
    if (!on() || reduce) return;
    const t = pick([
      () => react('spin', 900, 'wheee~', ['✨']),
      () => react('tilt', 900, 'hmm? 👀'),
      () => react('wave', 900, null, ['🥕']),
      () => { react('hop', 560); setTimeout(() => anim('hop', 560), 650); say('nyam 🥕', 1600); }
    ]);
    t();
  }

  // bereaksi pada balasan bot di chat
  function reactToBot(text) {
    const m = text.match(/\(([a-z]+)\)/i); // "(kuis)", "(ujian)", ...
    const kat = m ? m[1].toLowerCase() : '';
    if (/^Oke, ditambah/i.test(text)) {
      if (kat === 'ujian') return react('big', 800, 'ujian? kita belajar bareng! 📖', ['📖', '💪'], 2600);
      if (kat === 'kuis')  return react('tilt', 900, 'kuis ya... fighting! ✏️', ['✏️']);
      if (kat === 'event') return react('spin', 900, 'ada acara! 🎉', ['🎉', '✨']);
      return react(pick(['wave', 'spin', 'big']), 900, pick(['siap, dicatat! ✍️', 'oke oke, noted~', 'tugas baru? bisa kok!']), ['📝']);
    }
    if (/^Mantap/i.test(text)) return celebrate();
    if (/tugas selesai dibersihkan/i.test(text)) return react('big', 800, 'bersih-bersih! ✨', ['🧹', '✨', '🎉', '💖'], 2200);
    if (/dihapus\.$/i.test(text)) return react('wave', 900, 'daah~ 👋');
    if (/dipindah ke/i.test(text)) return react('hop', 560, 'pindah, pindah~ 📦', ['📦']);
    if (/^Nggak nemu/i.test(text)) return react('tilt', 900, 'hah? kok nggak ada 🤔');
    if (/^Catatan/i.test(text)) return react('hop', 560, 'dicatat! 📒', ['📒']);
  }

  const logEl = document.getElementById('log');
  if (logEl) {
    let first = true;
    new MutationObserver(muts => {
      if (first) { first = false; return; } // sapaan awal
      muts.forEach(mu => mu.addedNodes.forEach(n => {
        if (n.nodeType === 1 && n.classList.contains('bot')) {
          setTimeout(() => reactToBot(n.textContent || ''), 250);
        }
      }));
    }).observe(logEl, { childList: true });
    // sapaan awal sudah ada sebelum observer pasang? tandai biar balasan pertama tidak terlewat
    if (logEl.children.length) first = false;
  }

  // ngantuk kalau lama tidak ada aktivitas
  function sleepNow() {
    if (!on() || busy) return resetIdle();
    sleeping = true;
    el.classList.add('sleep');
    say('zzz... 💤', 2500);
    clearInterval(zzzT);
    zzzT = setInterval(() => { if (sleeping) heart('💤'); }, 3000);
  }
  function wake(silent) {
    if (!sleeping) return resetIdle();
    sleeping = false;
    el.classList.remove('sleep');
    clearInterval(zzzT);
    if (!silent) { anim('hop', 560); say('hoaam~ aku bangun 🐰', 1800); }
    resetIdle();
  }
  function resetIdle() {
    clearTimeout(idleT);
    idleT = setTimeout(sleepNow, 50000);
  }
  ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(ev =>
    window.addEventListener(ev, () => wake(false), { passive: true }));
  resetIdle();

  // saklar di "Atur tampilan"
  const opts = document.querySelector('#settings .opts');
  if (opts) {
    const row = document.createElement('div');
    row.className = 'opt';
    row.innerHTML = '<span>Kelinci</span><div class="seg"><button type="button" data-b="1">Ada</button><button type="button" data-b="0">Sembunyi</button></div>';
    opts.appendChild(row);
    const btns = row.querySelectorAll('button');
    const sync = () => btns.forEach(b => b.classList.toggle('on', (b.dataset.b === '1') === on()));
    btns.forEach(b => b.addEventListener('click', () => {
      save(b.dataset.b === '1');
      apply(); sync();
    }));
    sync();
  }

  function apply() {
    el.hidden = !on();
    if (on()) { place(); setTimeout(loop, 800); } else clearTimeout(timer);
  }

  place();
  apply();
  if (on()) setTimeout(() => say('halo! 🐰', 2000), 600);
})();
