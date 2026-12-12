/*
  theme.js - atur mode terang / gelap / otomatis.
  Tersimpan di localStorage. Bisa lewat "Atur tampilan" atau chat: "mode gelap", "mode terang", "mode otomatis".
*/
(function () {
  const KEY = 'plannerTheme';
  const NAMA = { dark: 'gelap', light: 'terang', auto: 'otomatis (ikut pengaturan HP)' };
  const get = () => { try { return localStorage.getItem(KEY) || 'auto'; } catch (e) { return 'auto'; } };
  const put = v => { try { localStorage.setItem(KEY, v); } catch (e) {} };

  function apply(v) {
    const r = document.documentElement;
    if (v === 'dark' || v === 'light') r.setAttribute('data-theme', v);
    else r.removeAttribute('data-theme');
  }
  apply(get()); // langsung, supaya tidak berkedip

  document.addEventListener('DOMContentLoaded', () => {
    let btns = [];
    const sync = () => btns.forEach(b => b.classList.toggle('on', b.dataset.t === get()));
    const set = v => { put(v); apply(v); sync(); };

    const opts = document.querySelector('#settings .opts');
    if (opts) {
      const row = document.createElement('div');
      row.className = 'opt';
      row.innerHTML = '<span>Mode</span><div class="seg">' +
        '<button type="button" data-t="auto">Otomatis</button>' +
        '<button type="button" data-t="light">Terang</button>' +
        '<button type="button" data-t="dark">Gelap</button></div>';
      opts.insertBefore(row, opts.firstChild);
      btns = [...row.querySelectorAll('button')];
      btns.forEach(b => b.addEventListener('click', () => set(b.dataset.t)));
      sync();
    }

    // perintah chat: "mode gelap" dst.
    const input = document.getElementById('input');
    const log = document.getElementById('log');
    document.addEventListener('submit', e => {
      if (e.target.id !== 'form' || !input) return;
      const m = input.value.trim().match(/^(?:mode|tema)\s+(gelap|dark|terang|light|otomatis|auto)$/i);
      if (!m) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const w = m[1].toLowerCase();
      const v = (w === 'gelap' || w === 'dark') ? 'dark' : (w === 'terang' || w === 'light') ? 'light' : 'auto';
      const add = (role, text) => {
        const d = document.createElement('div');
        d.className = 'msg ' + role; d.textContent = text; log.append(d); log.scrollTop = log.scrollHeight;
      };
      add('me', input.value.trim());
      set(v);
      add('bot', 'Mode diganti ke ' + NAMA[v] + '.');
      input.value = '';
      input.dispatchEvent(new Event('input'));
    }, true);
  });
})();
