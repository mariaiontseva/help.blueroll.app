(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  var SMALL_WORDS = {}; 'a an the at to in on of is are am do does i my me we our you your it and or for if how what when can with from by up was were the too there'.split(' ').forEach(function (w) { SMALL_WORDS[w] = 1; });

  /* Search: the list of articles is one small file, loaded when the field is first touched. */
  $$('.find').forEach(function (box) {
    var input = $('input', box), hits = $('.hits', box), list = null, asked = false, at = -1;
    function load() { if (!asked) { asked = true; fetch('/search.json').then(function (r) { return r.json(); }).then(function (d) { list = d; show(); }, function () { asked = false; }); } }
    function norm(s) { return s.toLowerCase().replace(/[°º]\s*c?/g, ' ').replace(/[^a-z0-9. ]+/g, ' '); }
    function has(words, w) { return words.some(function (x) { return x.indexOf(w) === 0 || (w.length > 4 && x.length > 3 && w.indexOf(x) === 0); }); }
    function show() {
      var q = norm(input.value).split(' ').filter(function (w) { return w && (w.length > 1 || /\d/.test(w)) && !SMALL_WORDS[w]; }); at = -1;
      if (!q.length || !list) { hits.classList.remove('on'); return; }
      var found = list.map(function (a) { var t = norm(a.title).split(' '), all = norm(a.words + ' ' + a.part).split(' '); return { a: a, n: q.reduce(function (n, w) { return n + (has(t, w) ? 3 : has(all, w) ? 1 : /\d/.test(w) ? 0 : -0.4); }, 0) }; })
        .filter(function (x) { return x.n > 0; }).sort(function (x, y) { return y.n - x.n; }).slice(0, 6);
      hits.textContent = '';
      found.forEach(function (x) { var l = document.createElement('a'), s = document.createElement('span'); l.href = x.a.url; l.textContent = x.a.title; s.textContent = x.a.part; l.appendChild(s); hits.appendChild(l); });
      if (!found.length) { var p = document.createElement('p'); p.textContent = 'Nothing here yet. Write to hello@blueroll.app and we will answer.'; hits.appendChild(p); }
      hits.classList.add('on');
    }
    input.addEventListener('focus', load); input.addEventListener('input', function () { load(); show(); });
    input.addEventListener('keydown', function (e) {
      var l = $$('a', hits); if (e.key === 'Escape') hits.classList.remove('on'); if (!l.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        at = e.key === 'ArrowDown' ? (at + 1) % l.length : at < 0 ? l.length - 1 : (at - 1 + l.length) % l.length;
        l.forEach(function (x, i) { x.classList.toggle('at', i === at); });
      }
      if (e.key === 'Enter') { e.preventDefault(); location.href = l[Math.max(at, 0)].href; }
    });
    document.addEventListener('click', function (e) { if (!box.contains(e.target)) hits.classList.remove('on'); });
  });

  var root = document.documentElement;
  var sheet = $('.sheet'), homeInput = $('#help-search'), searchKey = $('.find-key');
  function openSheet(view) {
    sheet.dataset.view = view;
    sheet.setAttribute('aria-label', view === 'find' ? 'Search help' : 'Help topics');
    sheet.showModal();
    root.style.overflow = 'hidden';
    if (view === 'find') $('input', sheet).focus();
  }
  if (sheet.showModal) {
    $$('[data-sheet]').forEach(function (b) { b.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      openSheet(b.dataset.sheet);
    }); });
    sheet.addEventListener('close', function () { root.style.overflow = ''; });
    sheet.addEventListener('click', function (e) {
      if (e.target === sheet || e.target.closest('[data-close], a')) sheet.close();
    });
  }
  var desktopKeys = matchMedia('(min-width: 601px) and (hover: hover) and (pointer: fine)');
  var shortcutTarget = homeInput || $('[data-sheet="find"]');
  function showSearchKey() {
    if (searchKey) searchKey.hidden = !desktopKeys.matches;
    if (desktopKeys.matches) shortcutTarget.setAttribute('aria-keyshortcuts', '/');
    else shortcutTarget.removeAttribute('aria-keyshortcuts');
  }
  showSearchKey();
  desktopKeys.addEventListener('change', showSearchKey);
  document.addEventListener('keydown', function (e) {
    if (e.key !== '/' || !desktopKeys.matches || sheet.open || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey ||
        e.target.closest('input, textarea, select, [contenteditable], dialog')) return;
    if (homeInput) homeInput.focus();
    else if (sheet.showModal) openSheet('find');
    else return;
    e.preventDefault();
  });

  var visual = $('.hero-visual');
  if (visual) {
    var motion = matchMedia('(prefers-reduced-motion: reduce)');
    var replay = $('.hero-replay', visual);
    function playIllustration() {
      if (motion.matches) return;
      visual.classList.remove('is-animating');
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { if (!motion.matches) visual.classList.add('is-animating'); });
      });
    }
    function updateMotion() {
      replay.hidden = motion.matches;
      if (motion.matches) visual.classList.remove('is-animating');
      else playIllustration();
    }
    replay.addEventListener('click', playIllustration);
    motion.addEventListener('change', updateMotion);
    updateMotion();
  }

  $$('.law-note').forEach(function (box) {
    if (!navigator.clipboard) return;
    var note = $('[data-law-note]', box);
    var copy = $('.law-note-copy', box);
    var status = $('.law-note-status', box);
    copy.hidden = false;
    copy.addEventListener('click', function () {
      navigator.clipboard.writeText(note.textContent).then(function () {
        status.textContent = 'Copied.';
      }, function () {
        status.textContent = 'Select the example to copy it.';
      });
    });
  });

  /* What does your fridge say: the reading lights up its row in the table and gives the words for the diary. */
  var read = $('.read:not([data-for])');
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

  /* When must it be in the fridge: the time it came off the heat gives the times to beat and the line for the diary. */
  var cool = $('.read[data-for=cooling]');
  if (cool) {
    var off = $('input[type=time]', cool), cdiary = $('.diary', cool), cwords = $('.diary span', cool), ccopy = $('.diary button', cool);
    var at = function (m) { m = (m + 1440) % 1440; var h = Math.floor(m / 60), n = m % 60; return (h < 10 ? '0' : '') + h + ':' + (n < 10 ? '0' : '') + n; };
    var time = function () {
      var p = /^(\d{1,2}):(\d{2})/.exec(off.value || ''), m = p ? +p[1] * 60 + +p[2] : null, ok = m !== null;
      $$('tbody tr', cool).forEach(function (r) { r.classList.toggle('on', ok && (r.dataset.k === 'ours' || r.dataset.k === 'ni')); });
      $('[data-k=ours] .by', cool).textContent = ok ? ', by ' + at(m + 90) : ''; $('[data-k=ni] .by', cool).textContent = ok ? ', by ' + at(m + 120) : '';
      cool.classList.toggle('asked', ok); cdiary.classList.toggle('on', ok); ccopy.textContent = 'Copy';
      cwords.textContent = ok ? 'Off the heat at ' + at(m) + '. In the fridge at 8 °C or below by ' + at(m + 90) + '.' : '';
    };
    off.addEventListener('input', time); time();
    ccopy.addEventListener('click', function () { navigator.clipboard.writeText(cwords.textContent).then(function () { ccopy.textContent = 'Copied'; }); });
  }

  /* What is at your door: the temperature and the ticks light up their rows and give two texts, for the diary and for the supplier. */
  var inv = $('.read[data-for=invite]');
  if (inv) {
    var iw = $('input[name=who]', inv), ic = $('input[name=code]', inv), im = $('input[name=mail]', inv), is = $('.diary span', inv), ib = $('.diary button', inv);
    var say = function () {
      var w = iw.value.trim() || 'Jo', c = ic.value.replace(/\s+/g, '') || '418273', m = im.value.trim() || 'jo.green@example.com';
      is.textContent = 'Hi ' + w + ', you are invited to our food safety records on Blueroll. Sign up at app.blueroll.app or in the Blueroll app, choose Joining a team and type the code ' + c + '. Use ' + m + ', the email this invite went to. The code works for 7 days.';
      ib.textContent = 'Copy';
    };
    [iw, ic, im].forEach(function (x) { x.addEventListener('input', say); });
    ib.addEventListener('click', function () { navigator.clipboard.writeText(is.textContent).then(function () { ib.textContent = 'Copied'; }); });
  }

  /* Web estate status: progress, incidents and readings waiting for action. */
  var est = $('.read[data-for=estate]');
  if (est) {
    var en = function (k) { var v = parseInt($('input[name=' + k + ']', est).value, 10); return isNaN(v) || v < 0 ? null : v; }, es = $('.diary span', est), ed = $('.diary', est);
    var judgeSite = function () {
      var any = ['done', 'due', 'open', 'flag'].some(function (k) { return en(k) !== null; });
      est.classList.toggle('asked', any); ed.classList.toggle('on', any);
      if (!any) { $$('tbody tr', est).forEach(function (r) { r.classList.toggle('on', false); }); return; }
      var due = en('due') || 0, done = Math.min(en('done') || 0, due), open = en('open') || 0, flag = en('flag') || 0, pct = due ? Math.round(done / due * 100) : 0;
      var key = open >= 3 || (due && pct < 25) ? 'hot' : !open && !flag && (!due || pct >= 45) ? 'ok' : 'warm';
      $$('tbody tr', est).forEach(function (r) { r.classList.toggle('on', r.dataset.k === key); });
      es.textContent = (key === 'hot' ? 'Critical' : key === 'ok' ? 'On track' : 'Attention') + (due ? ': ' + pct + '% of today’s checks done' : ': no checks due today') + (open ? ', ' + open + ' open incident' + (open > 1 ? 's' : '') : '') + (flag ? ', ' + flag + ' reading' + (flag > 1 ? 's' : '') + ' with no action' : '') + '.';
    };
    $$('input', est).forEach(function (x) { x.addEventListener('input', judgeSite); });
  }
  var door = $('.read[data-for=delivery]');
  if (door) {
    var probe = $('input[type=number]', door), ticks = $$('input[type=checkbox]', door), notes = $$('.diary', door);
    var WRONG = { soft: 'frozen food had started to thaw', date: 'food was past its use by date', packs: 'packs were open or damaged', pests: 'there were signs of pests' };
    var judge = function () {
      var v = parseFloat(String(probe.value).replace(',', '.')), key = isNaN(v) || v < 0 ? '' : v <= 5 ? 'ok' : v <= 8 ? 'warm' : 'over', bad = ticks.filter(function (x) { return x.checked; }).map(function (x) { return x.value; });
      var why = (key === 'over' ? ['chilled food read ' + v + ' °C'] : []).concat(bad.map(function (b) { return WRONG[b]; })), d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }, at = p(d.getHours()) + ':' + p(d.getMinutes());
      why = why.length > 1 ? why.slice(0, -1).join(', ') + ' and ' + why[why.length - 1] : why[0];
      $$('tbody tr', door).forEach(function (r) { r.classList.toggle('on', (r.dataset.k === key && !(key === 'ok' && bad.length)) || bad.indexOf(r.dataset.k) >= 0); }); door.classList.toggle('asked', !!(key || why));
      var texts = why ? ['Refused at ' + at + ': ' + why + '. Sent back with the driver, supplier told.' + (key === 'ok' || key === 'warm' ? ' Chilled food read ' + v + ' °C.' : ''), 'We refused food from your delivery today at ' + at + ': ' + why + '. ' + (key === 'over' ? 'We take chilled food at 8 °C or below. ' : '') + 'It went back with your driver. Please confirm the credit and tell us when you can replace it.']
        : key === 'ok' ? ['Accepted at ' + at + ': chilled food read ' + v + ' °C. Put in the fridge.'] : key === 'warm' ? ['Accepted at ' + at + ': chilled food read ' + v + ' °C. More packs and the labels checked. Put in the fridge.'] : [];
      notes.forEach(function (n, i) { n.classList.toggle('on', !!texts[i]); $('span', n).textContent = texts[i] || ''; $('button', n).textContent = 'Copy'; });
    };
    probe.addEventListener('input', judge); ticks.forEach(function (x) { x.addEventListener('change', judge); });
    notes.forEach(function (n) { var b = $('button', n); b.addEventListener('click', function () { navigator.clipboard.writeText($('span', n).textContent).then(function () { b.textContent = 'Copied'; }); }); });
  }

  /* How you pay: the choice lights up its row and gives the steps, to send to whoever pays. */
  var pay = $('.read[data-for=pay]');
  if (pay) {
    var pnote = $('.diary', pay), STEPS = {
      card: 'Blueroll is paid by card. To change the card or cancel: sign in at app.blueroll.app as the owner, open Settings, Billing & subscription, and click Manage subscription.',
      apple: 'Blueroll is paid through the App Store. To change the card or cancel: on the iPhone that pays, open Settings, tap your name, then Subscriptions, then Blueroll.',
      google: 'Blueroll is paid through Google Play. To change the card or cancel: on the phone that pays, open the Play Store, tap your picture, then Payments & subscriptions, Subscriptions, Blueroll.' };
    var choose = function () {
      var c = $('input:checked', pay), k = c ? c.value : '';
      $$('tbody tr', pay).forEach(function (r) { r.classList.toggle('on', r.dataset.k === k); }); pay.classList.toggle('asked', !!k);
      pnote.classList.toggle('on', !!k); $('span', pnote).textContent = STEPS[k] || ''; $('button', pnote).textContent = 'Copy';
    };
    $$('input', pay).forEach(function (x) { x.addEventListener('change', choose); });
    $('button', pnote).addEventListener('click', function () { navigator.clipboard.writeText($('span', pnote).textContent).then(function () { $('button', pnote).textContent = 'Copied'; }); });
  }

  /* Leaving a check: the choice lights up its row. */
  var leaveCheck = $('.read[data-for=leave-check]');
  if (leaveCheck) {
    $$('input[type=radio]', leaveCheck).forEach(function (x) { x.addEventListener('change', function () {
      $$('tbody tr', leaveCheck).forEach(function (r) { r.classList.toggle('on', r.dataset.k === x.value); }); leaveCheck.classList.add('asked'); }); });
  }

  /* Cooking, reheating, hot holding: nation, stage and reading give a verdict and the line for the record. */
  var hot = $('.read[data-for=hot]');
  if (hot) {
    var ht = $('input[type=number]', hot), hnote = $('.diary', hot), hwords = $('.diary span', hot), hcopy = $('.diary button', hot);
    var HNAME = { cook: 'Cooked food', reheat: 'Reheated food', hold: 'Hot held food' };
    var HLOW = { cook: 'Cooked for longer, probed again.', reheat: 'Reheated for longer, probed again.', hold: 'Reheated and put back, once only.' };
    var hgo = function () {
      var nat = ($('input[name=nation]:checked', hot) || {}).value, k = ($('input[name=what]:checked', hot) || {}).value, v = parseFloat(String(ht.value).replace(',', '.'));
      $$('tbody tr', hot).forEach(function (r) { r.classList.toggle('on', r.dataset.k === k); }); hot.classList.toggle('asked', !!k);
      var ok = null; if (k && !isNaN(v)) ok = k === 'hold' ? (nat === 'scot' ? v > 63 : v >= 63) : v >= (k === 'reheat' && nat === 'scot' ? 82 : 75);
      hnote.classList.toggle('on', ok !== null); hcopy.textContent = 'Copy';
      if (ok !== null) { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; hwords.textContent = HNAME[k] + ' read ' + v + ' °C at ' + p(d.getHours()) + ':' + p(d.getMinutes()) + '. ' + (ok ? 'Within the limit.' : HLOW[k]); }
    };
    ht.addEventListener('input', hgo); hot.addEventListener('change', hgo);
    hcopy.addEventListener('click', function () { navigator.clipboard.writeText(hwords.textContent).then(function () { hcopy.textContent = 'Copied'; }); });
  }

  /* What failed: the choice lights up its row and gives a record to change and copy. */
  var fail = $('.read[data-for=fail]');
  if (fail) {
    var fnote = $('.diary', fail), fwords = $('.diary span', fail), fcopy = $('.diary button', fail);
    var FAIL = { fridge: 'Fridge 1 read 9 °C at {t}. Food moved to the walk-in, engineer called.', cook: 'Chicken read 68 °C in the centre at {t}. Cooked for longer, then 78 °C.',
      reheat: 'Reheated curry read 64 °C at {t}. Reheated for longer, then 79 °C.', hot: 'Soup in the bain-marie read 58 °C at {t}. Reheated to 78 °C and put back. Once only.',
      cool: 'Rice not chilled in time at {t}. Thrown away.', pests: 'Mouse droppings under the dry store shelf at {t}. Pest contractor called, shelf and floor cleaned and disinfected, open bags thrown away.' };
    fail.addEventListener('change', function () {
      var k = ($('input[name=fail]:checked', fail) || {}).value, d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
      $$('tbody tr', fail).forEach(function (r) { r.classList.toggle('on', r.dataset.k === k); }); fail.classList.toggle('asked', !!k);
      fnote.classList.toggle('on', !!k); fcopy.textContent = 'Copy'; if (k) fwords.textContent = FAIL[k].replace('{t}', p(d.getHours()) + ':' + p(d.getMinutes()));
    });
    fcopy.addEventListener('click', function () { navigator.clipboard.writeText(fwords.textContent).then(function () { fcopy.textContent = 'Copied'; }); });
  }

  /* Leaving Blueroll: the choice lights up its row and gives a list of what to download, to copy. */
  var leave = $('.read[data-for=leave]');
  if (leave) {
    var note = $('.diary', leave), KEEP = {
      stop: 'Before the plan ends: Reports as PDF for each month we keep, Reports as CSV for the same dates, HACCP Plan as PDF. Everything also stays in Blueroll to open and download later.',
      person: 'Nothing to download. Their checks stay with the business, shown as Former member. If they are the only Owner, make someone else Owner first.',
      close: 'Before closing: Reports as PDF and CSV for every month we keep, HACCP Plan as PDF, the Allergen Matrix, and every document we uploaded. After 30 days nothing can be brought back.' };
    var pick = function () {
      var c = $('input:checked', leave), k = c ? c.value : '';
      $$('tbody tr', leave).forEach(function (r) { r.classList.toggle('on', r.dataset.k === k); }); leave.classList.toggle('asked', !!k);
      note.classList.toggle('on', !!k); $('span', note).textContent = KEEP[k] || ''; $('button', note).textContent = 'Copy';
    };
    $$('input', leave).forEach(function (x) { x.addEventListener('change', pick); });
    $('button', note).addEventListener('click', function () { navigator.clipboard.writeText($('span', note).textContent).then(function () { $('button', note).textContent = 'Copied'; }); });
  }

  /* Which supplier fields to add: the ticked details become the list of fields, with the tick each one needs. */
  var want = $('.read[data-for=fields]');
  if (want) {
    var rows = $$('tbody tr', want), list = $('.diary', want), out = $('.diary span', want);
    var pick = function () {
      var on = rows.filter(function (r) { return $('input', r).checked; });
      rows.forEach(function (r) { r.classList.toggle('on', $('input', r).checked); });
      out.textContent = on.map(function (r) { var k = r.dataset.k.split('|'); return k[0] + (k[1] === 'each' ? ', with Value for each site' : ', one value'); }).join('. ') + (on.length ? '.' : '');
      list.classList.toggle('on', on.length > 0); want.classList.toggle('asked', on.length > 0);
    };
    rows.forEach(function (r) { $('input', r).addEventListener('change', pick); });
  }

  /* The line next to the allergen QR code: the site's name goes in, the words to copy come out. */
  var qr = $('.read[data-for=qr-line]');
  if (qr) {
    var site = $('input', qr), line = $('.diary span', qr), give = $('.diary button', qr);
    var write = function () {
      var n = site.value.trim();
      line.textContent = 'Allergens in every dish' + (n ? ' at ' + n : '') + ': scan the QR code with your phone camera. Please tell a member of staff about any allergy before you order.';
      give.textContent = 'Copy';
    };
    site.addEventListener('input', write);
    give.addEventListener('click', function () { navigator.clipboard.writeText(line.textContent).then(function () { give.textContent = 'Copied'; }); });
  }

  /* Which safe methods your kitchen needs: the ticks light up their rows and list the methods to fill in. */
  var pack = $('.read[data-for=pack]');
  if (pack) {
    var pNote = $('.diary', pack), pWords = $('.diary span', pack), pCopy = $('.diary button', pack), pTicks = $$('input[type=checkbox]', pack);
    var tally = function () {
      var on = pTicks.filter(function (x) { return x.checked; }).map(function (x) { return x.value; }), list = [];
      $$('tbody tr', pack).forEach(function (r) { var k = on.indexOf(r.dataset.k) >= 0; r.classList.toggle('on', k); if (k) list.push($('td', r).textContent); });
      pack.classList.toggle('asked', on.length > 0); pNote.classList.toggle('on', on.length > 0); pCopy.textContent = 'Copy';
      pWords.textContent = list.join(', ').replace(/^./, function (c) { return c.toUpperCase(); }) + '.';
    };
    pTicks.forEach(function (x) { x.addEventListener('change', tally); });
    pCopy.addEventListener('click', function () { navigator.clipboard.writeText(pWords.textContent).then(function () { pCopy.textContent = 'Copied'; }); });
  }

  /* Fridge or freezer: the reading lights up its row and gives the line for the record. */
  var unit = $('.read[data-for=unit]');
  if (unit) {
    var ut = $('input[type=number]', unit), unote = $('.diary', unit), uwords = $('.diary span', unit), ucopy = $('.diary button', unit);
    var USAY = { 'fridge-ok': 'No action needed.', 'fridge-warm': 'Fridge turned colder, read again.', 'fridge-hot': 'Above 8 °C: food moved or thrown away by the four hour rule.',
      'freezer-ok': 'No action needed.', 'freezer-warm': 'Freezer turned colder, read again.' };
    var ugo = function () {
      var kind = ($('input[name=unit]:checked', unit) || {}).value, v = parseFloat(String(ut.value).replace(',', '.')), key = '';
      if (kind && !isNaN(v)) key = kind === 'fridge' ? (v <= 5 ? 'fridge-ok' : v <= 8 ? 'fridge-warm' : 'fridge-hot') : (v <= -18 ? 'freezer-ok' : 'freezer-warm');
      $$('tbody tr', unit).forEach(function (r) { r.classList.toggle('on', r.dataset.k === key); }); unit.classList.toggle('asked', !!key);
      unote.classList.toggle('on', !!key); ucopy.textContent = 'Copy';
      if (key) { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; uwords.textContent = (kind === 'fridge' ? 'Fridge' : 'Freezer') + ' read ' + v + ' °C at ' + p(d.getHours()) + ':' + p(d.getMinutes()) + '. ' + USAY[key]; }
    };
    ut.addEventListener('input', ugo); unit.addEventListener('change', ugo);
    ucopy.addEventListener('click', function () { navigator.clipboard.writeText(uwords.textContent).then(function () { ucopy.textContent = 'Copied'; }); });
  }

  /* What happened: the choice lights up its row and gives a first line for the incident, to finish with the details. */
  var inc = $('.read[data-for=incident]');
  if (inc) {
    var iNote = $('.diary', inc), iWords = $('.diary span', inc), iCopy = $('.diary button', inc);
    var LINE = { ill: 'Complaint: a customer felt ill after eating here on [day]. Dish: [dish]. Same batch taken off sale. Diary, temperature records, other complaints and staff illness checked.',
      allergy: 'Complaint: a customer had an allergic reaction to [dish] on [day]. Allergen: [allergen]. Same batch taken off sale. Staff who made it spoken to, other complaints checked.',
      object: 'Complaint: a customer found [what] in [dish] on [day]. Same batch taken off sale. Supplier told: [yes or no].',
      staff: 'Illness: [name] reported diarrhoea or vomiting on [day] and went home. Unwrapped food they handled thrown away. Back after 48 hours with no symptoms.' };
    var pick = function () {
      var k = ($('input[type=radio]:checked', inc) || {}).value;
      $$('tbody tr', inc).forEach(function (r) { r.classList.toggle('on', r.dataset.k === k); });
      inc.classList.toggle('asked', !!k); iNote.classList.toggle('on', !!k); iWords.textContent = k ? LINE[k] : ''; iCopy.textContent = 'Copy';
    };
    inc.addEventListener('change', pick);
    iCopy.addEventListener('click', function () { navigator.clipboard.writeText(iWords.textContent).then(function () { iCopy.textContent = 'Copied'; }); });
  }

  /* What the menu import reads in one allergen cell: the row lights up. The same words as the import itself. */
  var cell = $('.read[data-for=cell]');
  if (cell) {
    var box = $('input', cell), CELL = { contains: ['y', 'yes', 'x', '✓', '✔', 'true', '1', 'contains', 'c'], may: ['may', 'm', 'may contain', 'traces', 'trace', 'may contain traces'], none: ['n', 'no', '-', 'none', '0', 'false'] };
    var said = function () {
      var x = box.value.trim().toLowerCase().replace(/\s+/g, ' '), k = x === '' ? '' : 'bad';
      Object.keys(CELL).forEach(function (n) { if (x && CELL[n].indexOf(x) >= 0) k = n; });
      $$('tbody tr', cell).forEach(function (r) { r.classList.toggle('on', r.dataset.k === k); }); cell.classList.toggle('asked', !!k);
    };
    box.addEventListener('input', said);
  }

  /* Your paper sheet: the words you type light up the rows that hold it in Blueroll. */
  var where = $('.read[data-for=where]');
  if (where) {
    var ask = $('input', where), rows = $$('tbody tr', where);
    ask.addEventListener('input', function () {
      var q = ask.value.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter(function (w) { return w.length > 2; });
      rows.forEach(function (r) { var t = (r.textContent + ' ' + (r.dataset.w || '')).toLowerCase(); r.classList.toggle('on', q.length > 0 && q.some(function (w) { return t.indexOf(w) >= 0; })); });
      where.classList.toggle('asked', q.length > 0);
    });
  }

  /* One dish's row: the ticks light up the allergens and give the line for the menu. */
  var row = $('.read[data-for=matrix]');
  if (row) {
    var has = $$('input[name=has]', row), may = $$('input[name=may]', row), line = $('.diary', row), cp = $('.diary button', row);
    var list = function (xs) { return xs.length > 1 ? xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1] : xs[0]; };
    var build = function () {
      var c = has.filter(function (x) { return x.checked; }).map(function (x) { return x.value; }), m = may.filter(function (x) { return x.checked && c.indexOf(x.value) < 0; }).map(function (x) { return x.value; });
      $$('tbody tr', row).forEach(function (r) { var k = r.dataset.k; r.classList.toggle('on', c.indexOf(k) >= 0 || m.indexOf(k) >= 0); r.classList.toggle('warm', m.indexOf(k) >= 0); r.classList.toggle('hot', c.indexOf(k) >= 0); });
      row.classList.toggle('asked', !!(c.length || m.length));
      var t = [c.length ? 'Contains ' + list(c) + '.' : '', m.length ? 'May contain ' + list(m) + '.' : ''].filter(Boolean).join(' ');
      line.classList.toggle('on', !!(c.length || m.length)); $('span', line).textContent = t; cp.textContent = 'Copy';
    };
    has.concat(may).forEach(function (x) { x.addEventListener('change', build); });
    cp.addEventListener('click', function () { navigator.clipboard.writeText($('span', line).textContent).then(function () { cp.textContent = 'Copied'; }); });
  }

  /* Who asked for the records: the choice lights up its row and says which dates and buttons to use in Reports. */
  var asked = $('.read[data-for=records]');
  if (asked) {
    var aNote = $('.diary', asked), aWords = $('.diary span', asked), aCopy = $('.diary button', asked);
    var day = function (d) { return d.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]; };
    var chooseAsked = function () {
      var k = ($('input[type=radio]:checked', asked) || {}).value, to = new Date(), from = new Date(to.getTime() - 29 * 864e5), span = day(from) + ' to ' + day(to);
      var SAY = { door: 'No dates: open HACCP Pack, View document, then Present on a tablet or Share with inspector.',
        email: 'Last 30 days is ' + span + '. For other dates choose Custom. Then Export PDF and save it as a PDF to attach.',
        review: 'Last 30 days is ' + span + '. Read Flagged items and Checks without evidence, then write the review in your diary.',
        sheet: 'Choose the dates, Last 30 days is ' + span + '. Then CSV.' };
      $$('tbody tr', asked).forEach(function (r) { r.classList.toggle('on', r.dataset.k === k); });
      asked.classList.toggle('asked', !!k); aNote.classList.toggle('on', !!k); aWords.textContent = k ? SAY[k] : ''; aCopy.textContent = 'Copy';
    };
    asked.addEventListener('change', chooseAsked);
    aCopy.addEventListener('click', function () { navigator.clipboard.writeText(aWords.textContent).then(function () { aCopy.textContent = 'Copied'; }); });
  }

  /* Ready for the visit: the ticks light up their rows and the rest is gathered to copy. */
  var visit = $('.read[data-for=visit]');
  if (visit) {
    var marks = $$('input[type=checkbox]', visit), left = $('.diary', visit), list = $('.diary span', visit), cv = $('.diary button', visit);
    var tally = function () {
      var todo = marks.filter(function (x) { return !x.checked; }).map(function (x) { return x.value; });
      marks.forEach(function (x) { var r = x.closest('tr'); r.classList.toggle('on', x.checked); r.classList.toggle('ok', x.checked); });
      visit.classList.add('asked'); left.classList.add('on'); cv.textContent = 'Copy';
      list.textContent = todo.length ? todo.join(', ').replace(/^./, function (c) { return c.toUpperCase(); }) + '.' : 'Nothing. You can show it all.';
    };
    marks.forEach(function (x) { x.addEventListener('change', tally); });
    cv.addEventListener('click', function () { navigator.clipboard.writeText('Before the inspection: ' + list.textContent).then(function () { cv.textContent = 'Copied'; }); });
  }

  /* Does it need the label: two questions light up the row that applies. */
  var pack = $('.read[data-for=ppds]');
  if (pack) {
    var pick = function (n) { return ($('input[name=' + n + ']:checked', pack) || {}).value; };
    var sort = function () {
      var when = pick('when'), where = pick('where'), key = where === 'other' ? 'other' : when === 'after' ? 'loose' : when && where === 'online' ? 'online' : when && where === 'here' ? 'ppds' : '';
      $$('tbody tr', pack).forEach(function (r) { r.classList.toggle('on', r.dataset.k === key); });
      pack.classList.toggle('asked', !!key);
    };
    $$('input[type=radio]', pack).forEach(function (x) { x.addEventListener('change', sort); });
  }

  /* On a computer or on a phone: one choice for the whole site, kept on this device. */
  function way(w) {
    root.dataset.way = w; $$('.switch button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.way === w); });
    $$('.way').forEach(function (s) { var v = $('video', s); if (s.classList.contains(w)) v.preload = 'metadata'; else v.pause(); });
  }
  $$('.switch button').forEach(function (b) { b.addEventListener('click', function () { way(b.dataset.way); try { localStorage.way = b.dataset.way; } catch (e) {} }); });
  /* Only one film so far: show it whatever the reader holds, and do not remember that as a choice. */
  var films = $$('.switch button');
  way(films.length === 1 ? films[0].dataset.way : root.dataset.way); $$('.watch video').forEach(function (v) { v.preload = 'metadata'; });

  /* A new supplier: the ticks light up their rows and give one line for the supplier's notes. */
  var sup = $('.read[data-for=supplier]');
  if (sup) {
    var asks = $$('input[type=checkbox]', sup), line = $('.diary', sup), said = $('.diary span', sup), cs = $('.diary button', sup);
    var and = function (l) { return l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0]; };
    var sum = function () {
      var yes = asks.filter(function (x) { return x.checked; }).map(function (x) { return x.value; }), no = asks.filter(function (x) { return !x.checked; }).map(function (x) { return x.value; });
      asks.forEach(function (x) { var r = x.closest('tr'); r.classList.toggle('on', x.checked); r.classList.toggle('ok', x.checked); });
      var d = new Date(), day = d.getDate() + ' ' + 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[d.getMonth()] + ' ' + d.getFullYear();
      sup.classList.toggle('asked', yes.length > 0); line.classList.toggle('on', yes.length > 0); cs.textContent = 'Copy';
      said.textContent = yes.length ? 'Checked ' + day + ': ' + and(yes) + '.' + (no.length ? ' Still to ask: ' + and(no) + '.' : '') : '';
    };
    asks.forEach(function (x) { x.addEventListener('change', sum); });
    cs.addEventListener('click', function () { navigator.clipboard.writeText(said.textContent).then(function () { cs.textContent = 'Copied'; }); });
  }

  /* When does it run out: the date on the paper and how long it lasts light up what Blueroll will show, and give the expiry date to type. */
  var exp = $('.read[data-for=expiry]');
  if (exp) {
    var when = $('.when', exp), long = $('.long', exp), out = $('.diary', exp), date = $('.diary span', exp), ce = $('.diary button', exp);
    var count = function () {
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(when.value); exp.classList.toggle('asked', !!m); out.classList.toggle('on', !!m); ce.textContent = 'Copy';
      if (!m) { $$('tbody tr', exp).forEach(function (r) { r.classList.toggle('on', false); }); return; }
      var e = new Date(+m[1], +m[2] - 1 + +long.value, +m[3]), t = new Date(), today = new Date(t.getFullYear(), t.getMonth(), t.getDate());
      var days = Math.round((e - today) / 864e5), key = days < 0 ? 'over' : days <= 30 ? 'soon' : 'ok', p = function (n) { return (n < 10 ? '0' : '') + n; };
      $$('tbody tr', exp).forEach(function (r) { r.classList.toggle('on', r.dataset.k === key); });
      date.textContent = p(e.getDate()) + '/' + p(e.getMonth() + 1) + '/' + e.getFullYear() + (days < 0 ? ', ' + -days + (days === -1 ? ' day' : ' days') + ' ago' : days === 0 ? ', today' : ', in ' + days + (days === 1 ? ' day' : ' days'));
    };
    when.addEventListener('input', count); when.addEventListener('change', count); long.addEventListener('change', count);
    ce.addEventListener('click', function () { navigator.clipboard.writeText(date.textContent.split(',')[0]).then(function () { ce.textContent = 'Copied'; }); });
  }

  /* The article outline follows the section the reader is on. */
  var heads = $$('.toc-rail a').map(function (link) {
    return { link: link, heading: document.getElementById(link.hash.slice(1)) };
  });
  if (heads.length) {
    var mark = function () {
      var current = null;
      heads.forEach(function (section) {
        if (section.heading.getBoundingClientRect().top < 140) current = section;
      });
      heads.forEach(function (section) {
        if (section === current) section.link.setAttribute('aria-current', 'location');
        else section.link.removeAttribute('aria-current');
      });
    };
    addEventListener('scroll', mark, { passive: true }); mark();
  }

  /* Steps and the video run together: a step jumps to its moment, the video marks the step it is on. */
  $$('[data-film]').forEach(function (f) {
    var v = $('video', f), b = $$('button[data-t]', f);
    b.forEach(function (x) { x.addEventListener('click', function () { v.currentTime = +x.dataset.t + .02; v.play(); if (innerWidth < 760) v.scrollIntoView({ block: 'center' }); }); });
    var from = /[?&]t=(\d+)/.exec(location.search); if (from) v.currentTime = +from[1];
    v.addEventListener('timeupdate', function () { var now = null; b.forEach(function (x) { if (v.currentTime >= +x.dataset.t) now = x; }); b.forEach(function (x) { x.parentNode.classList.toggle('now', x === now && v.currentTime > 0); }); });
  });

  /* What the button at the bottom says: items and answers give its words and light up the rows. */
  var pc = $('.read[data-for=phonecheck]');
  if (pc) {
    var pn = function (k) { var v = parseInt($('input[name=' + k + ']', pc).value, 10); return isNaN(v) || v < 0 ? null : v; };
    var say = function () {
      var need = pn('need'), done = pn('done'), flag = $('input[name=flag]', pc).checked, any = need !== null || done !== null || flag;
      pc.classList.toggle('asked', any); $('.diary', pc).classList.toggle('on', any);
      var left = Math.max((need || 0) - (done || 0), 0);
      $$('tbody tr', pc).forEach(function (r) { r.classList.toggle('on', any && ((r.dataset.k === 'left' && left > 0) || (r.dataset.k === 'flag' && flag) || (r.dataset.k === 'go' && !left))); });
      if (any) $('.diary span', pc).textContent = (left ? left + ' item' + (left > 1 ? 's' : '') + ' left. Tap it to go to the first empty one.' : 'Complete check. Tap it to send the check.') + (flag ? ' Write what you did under the reading that is out of range.' : '');
    };
    $$('input', pc).forEach(function (x) { x.addEventListener('input', say); x.addEventListener('change', say); });
  }

  /* What the logger says: the status lights up its row and says what to do now. */
  var lg = $('.read[data-for=logger]');
  if (lg) {
    var pick = $('select', lg);
    pick.addEventListener('change', function () {
      var k = pick.value, row = null;
      $$('tbody tr', lg).forEach(function (r) { var on = r.dataset.k === k; r.classList.toggle('on', on); if (on) row = r; });
      lg.classList.toggle('asked', !!row); $('.diary', lg).classList.toggle('on', !!row);
      if (row) $('.diary span', lg).textContent = row.cells[1].textContent.trim() + ' ' + row.cells[2].textContent.trim();
    });
  }

  /* How many sites: open and closed sites light up their rows and give the monthly bill. */
  var sites = $('.read[data-for=sites]');
  if (sites) {
    var sn = function (k) { var v = parseInt($('input[name=' + k + ']', sites).value, 10); return isNaN(v) || v < 0 ? null : v; };
    var bill = function () {
      var o = sn('open'), c = sn('shut'), any = o !== null || c !== null; o = o || 0; c = c || 0;
      sites.classList.toggle('asked', any); $('.diary', sites).classList.toggle('on', any);
      $$('tbody tr', sites).forEach(function (r) { r.classList.toggle('on', any && ((r.dataset.k === 'self' && o > 0 && o <= 3) || (r.dataset.k === 'ask' && o > 3) || (r.dataset.k === 'off' && c > 0))); });
      if (any) $('.diary span', sites).textContent = o + ' open site' + (o === 1 ? '' : 's') + ': £' + (o === 2 ? 49.99 : o === 3 ? 74.99 : o * 24.99).toFixed(2) + ' a month.' + (c ? ' ' + c + ' archived: £0, records kept.' : '');
    };
    $$('input', sites).forEach(function (x) { x.addEventListener('input', bill); });
  }
})();
