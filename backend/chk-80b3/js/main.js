(function () {
  var btn = document.querySelector('.menu-btn');
  var nav = document.getElementById('site-nav');
  if (btn && nav) {
    var setMenu = function (open) {
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      nav.classList.toggle('is-open', open);
    };
    btn.addEventListener('click', function () { setMenu(btn.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { setMenu(false); btn.focus(); }
    });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  }
  var here = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav a').forEach(function (a) {
    if (a.getAttribute('href') === here) a.setAttribute('aria-current', 'page');
  });
  document.querySelectorAll('.nav a, a.btn').forEach(function (el) {
    if (el.children.length > 0) return;
    var t = el.textContent.trim();
    if (!t) return;
    var r = document.createElement('span');
    r.className = 'roll';
    var s = document.createElement('span');
    s.textContent = t;
    s.setAttribute('data-t', t);
    r.appendChild(s);
    el.textContent = '';
    el.appendChild(r);
  });
  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 24); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }
  document.querySelectorAll('form[data-mailto]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var lines = [];
      new FormData(form).forEach(function (v, k) { lines.push(k + ': ' + v); });
      var note = form.querySelector('.form-note');
      window.location.href = 'mailto:' + form.dataset.mailto + '?subject=' + encodeURIComponent(form.dataset.subject || 'Cadence Cloud') + '&body=' + encodeURIComponent(lines.join('\n'));
      if (note) note.textContent = 'Your mail app should open with the message ready. Press send there to reach us.';
    });
  });
})();
