(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  var SMALL_WORDS = {}; 'a an the at to in on of is are am do does i my me we our you your it and or for if how what when can with from by'.split(' ').forEach(function (w) { SMALL_WORDS[w] = 1; });

  /* Search: the list of articles is one small file, loaded when the field is first touched. */
  $$('.find').forEach(function (box) {
    var input = $('input', box), hits = $('.hits', box), list = null, asked = false, at = -1;
    function load() { if (!asked) { asked = true; fetch('/search.json').then(function (r) { return r.json(); }).then(function (d) { list = d; show(); }, function () { asked = false; }); } }
    function norm(s) { return s.toLowerCase().replace(/[°º]\s*c?/g, ' ').replace(/[^a-z0-9. ]+/g, ' '); }
    function has(words, w) { return words.some(function (x) { return x.indexOf(w) === 0 || (w.length > 4 && x.length > 3 && w.indexOf(x) === 0); }); }
    function show() {
      var q = norm(input.value).split(' ').filter(function (w) { return w && (w.length > 1 || /\d/.test(w)) && !SMALL_WORDS[w]; }); at = -1;
      if (!q.length || !list) { hits.classList.remove('on'); return; }
      var found = list.map(function (a) { var t = norm(a.title).split(' '), all = norm(a.words + ' ' + a.part).split(' '); return { a: a, n: q.reduce(function (n, w) { return n + (has(t, w) ? 3 : has(all, w) ? 1 : /\d/.test(w) ? 0 : -2); }, 0) }; })
        .filter(function (x) { return x.n > 0; }).sort(function (x, y) { return y.n - x.n; }).slice(0, 6);
      hits.textContent = '';
      found.forEach(function (x) { var l = document.createElement('a'), s = document.createElement('span'); l.href = x.a.url; l.textContent = x.a.title; s.textContent = x.a.part; l.appendChild(s); hits.appendChild(l); });
      if (!found.length) { var p = document.createElement('p'); p.textContent = 'Nothing here yet. Write to hello@blueroll.app and we will answer.'; hits.appendChild(p); }
      hits.classList.add('on');
    }
    input.addEventListener('focus', load); input.addEventListener('input', function () { load(); show(); });
    input.addEventListener('keydown', function (e) {
      var l = $$('a', hits); if (e.key === 'Escape') hits.classList.remove('on'); if (!l.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length; l.forEach(function (x, i) { x.classList.toggle('at', i === at); }); }
      if (e.key === 'Enter') { e.preventDefault(); location.href = l[Math.max(at, 0)].href; }
    });
    document.addEventListener('click', function (e) { if (!box.contains(e.target)) hits.classList.remove('on'); });
  });

  /* What does your fridge say: the reading lights up its row in the table and gives the words for the diary. */
  var read = $('.read');
  if (read) {
    var t = $('input[type=number]', read), how = $('.howlong', read), diary = $('.diary', read), words = $('.diary span', read), copy = $('.diary button', read);
    var SAY = { ok: 'No action needed.', warm: 'Probed between packs and turned the fridge colder.', under: 'Out of range for less than 4 hours. Moved the food to another fridge. Fault reported.',
      over: 'Out of range for more than 4 hours. Food thrown away. Fault reported.', unknown: 'Nobody knows for how long. Food kept aside, Environmental Health at the council called.' };
    var go = function () {
      var v = parseFloat(String(t.value).replace(',', '.')), ok = !isNaN(v), hot = ok && v > 8, len = ($('input[type=radio]:checked', how) || {}).value;
      how.hidden = !hot; var key = !ok ? '' : v <= 5 ? 'ok' : v <= 8 ? 'warm' : len || '';
      $$('tbody tr', read).forEach(function (r) { r.classList.toggle('on', r.dataset.k === key || (hot && !len && r.classList.contains('hot'))); });
      read.classList.toggle('asked', ok); diary.classList.toggle('on', !!key); copy.textContent = 'Copy';
      if (key) { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; words.textContent = 'Fridge read ' + v + ' °C at ' + p(d.getHours()) + ':' + p(d.getMinutes()) + '. ' + SAY[key]; }
    };
    t.addEventListener('input', go); how.addEventListener('change', go);
    copy.addEventListener('click', function () { navigator.clipboard.writeText(words.textContent).then(function () { copy.textContent = 'Copied'; }); });
  }

  /* On a computer or on a phone: one choice for the whole site, kept on this device. */
  var root = document.documentElement;
  function way(w) {
    root.dataset.way = w; $$('.switch button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.way === w); });
    $$('.way').forEach(function (s) { var v = $('video', s); if (s.classList.contains(w)) v.preload = 'metadata'; else v.pause(); });
  }
  $$('.switch button').forEach(function (b) { b.addEventListener('click', function () { way(b.dataset.way); try { localStorage.way = b.dataset.way; } catch (e) {} }); });
  way(root.dataset.way); $$('.watch video').forEach(function (v) { v.preload = 'metadata'; });

  /* The phone: search and sections open as one sheet. */
  var sheet = $('.sheet');
  $$('[data-sheet]').forEach(function (b) { b.addEventListener('click', function (e) {
    if (!sheet.showModal) return; e.preventDefault(); sheet.showModal(); root.style.overflow = 'hidden';
    if (b.dataset.sheet === 'find') $('input', sheet).focus(); else { sheet.focus(); var c = $('[aria-current]', sheet); if (c) c.scrollIntoView({ block: 'center' }); }
  }); });
  if (sheet) {
    sheet.addEventListener('close', function () { root.style.overflow = ''; });
    sheet.addEventListener('click', function (e) { if (e.target.closest('[data-close], a')) sheet.close(); });
  }

  /* The menu marks the part of the guide that is on the screen. */
  var heads = $$('.side .heads a').map(function (l) { return { l: l, h: document.getElementById(l.hash.slice(1)) }; });
  if (heads.length) {
    var mark = function () { var now = null; heads.forEach(function (x) { if (x.h.getBoundingClientRect().top < innerHeight * .4) now = x; }); if (innerHeight + scrollY > document.body.scrollHeight - 4) now = heads[heads.length - 1]; heads.forEach(function (x) { x.l.classList.toggle('at', x === now); }); };
    addEventListener('scroll', mark, { passive: true }); mark();
  }

  /* Steps and the video run together: a step jumps to its moment, the video marks the step it is on. */
  $$('[data-film]').forEach(function (f) {
    var v = $('video', f), b = $$('button[data-t]', f);
    b.forEach(function (x) { x.addEventListener('click', function () { v.currentTime = +x.dataset.t + .02; v.play(); if (innerWidth < 760) v.scrollIntoView({ block: 'center' }); }); });
    var from = /[?&]t=(\d+)/.exec(location.search); if (from) v.currentTime = +from[1];
    v.addEventListener('timeupdate', function () { var now = null; b.forEach(function (x) { if (v.currentTime >= +x.dataset.t) now = x; }); b.forEach(function (x) { x.parentNode.classList.toggle('now', x === now && v.currentTime > 0); }); });
  });
})();
