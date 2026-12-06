// SVR Group Inc. — contact page: tabs, validation, file picker, submission
(function () {
  var MAX_FILE_MB = 4; // matches the server limit (Vercel rejects request bodies over 4.5 MB)

  /* ---------- Tabs (#message / #pitch) ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.form-tabs [role="tab"]'));
  var tablist = document.querySelector('.form-tabs');
  // Remember how the last switch was made: pointer switches animate, keyboard switches don't
  if (tablist) {
    // Capture phase, so the input type is recorded before the tab's own handlers switch panels
    tablist.addEventListener('pointerdown', function () { tablist.dataset.input = 'pointer'; }, true);
    tablist.addEventListener('keydown', function () { tablist.dataset.input = 'keyboard'; }, true);
  }
  function selectTab(tab, focus) {
    var animate = tablist && tablist.dataset.input === 'pointer' && tab.getAttribute('aria-selected') !== 'true';
    tabs.forEach(function (t) {
      var on = t === tab;
      var panel = document.getElementById(t.getAttribute('aria-controls'));
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      panel.hidden = !on;
      panel.classList.remove('panel-enter');
      if (on && animate) {
        panel.classList.add('panel-enter');
        panel.addEventListener('animationend', function () { panel.classList.remove('panel-enter'); }, { once: true });
      }
    });
    if (focus) tab.focus();
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () {
      selectTab(tab);
      history.replaceState(null, '', tab.id === 'tab-pitch' ? '#pitch' : '#message');
    });
    tab.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); selectTab(tabs[(i + d + tabs.length) % tabs.length], true); }
    });
  });

  var params = new URLSearchParams(location.search);
  var wantsPitch = location.hash === '#pitch' || params.has('sector');
  selectTab(document.getElementById(wantsPitch ? 'tab-pitch' : 'tab-message'));
  if (location.hash === '#pitch' || location.hash === '#message') {
    requestAnimationFrame(function () { document.getElementById('forms').scrollIntoView(); });
  }

  // Prefill sector from sector pages: contact.html?sector=agritech#pitch
  var sectorSel = document.getElementById('p-sector');
  if (sectorSel && params.get('sector')) {
    var opt = sectorSel.querySelector('option[value="' + CSS.escape(params.get('sector')) + '"]');
    if (opt) sectorSel.value = opt.value;
  }

  /* ---------- Character counter ---------- */
  var summary = document.getElementById('p-summary');
  var counter = document.getElementById('p-summary-count');
  if (summary && counter) {
    var updateCount = function () { counter.textContent = summary.value.length + ' / ' + summary.maxLength; };
    summary.addEventListener('input', updateCount);
    updateCount();
  }

  /* ---------- File picker ---------- */
  var deck = document.getElementById('p-deck');
  if (deck) {
    var drop = deck.closest('.file-drop');
    var nameEl = drop.querySelector('.file-name');
    deck.addEventListener('change', function () {
      var f = deck.files[0];
      drop.classList.toggle('has-file', !!f);
      nameEl.textContent = f ? f.name + ' (' + (f.size / 1048576).toFixed(1) + ' MB)' : 'Choose a file or drag it here';
      validateField(deck);
    });
    ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function () { drop.classList.add('dragover'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function () { drop.classList.remove('dragover'); }); });
  }

  /* ---------- Validation ---------- */
  function errorEl(input) {
    var wrap = input.closest('.field') || input.closest('.form-foot');
    return wrap ? wrap.querySelector('.error') : null;
  }

  function messageFor(input) {
    var v = input.validity;
    var label = input.type === 'checkbox' ? '' : (input.labels && input.labels[0] ? input.labels[0].textContent.replace('*', '').trim() : 'This field');
    if (input.type === 'checkbox' && v.valueMissing) return 'Please tick this box to continue.';
    if (v.valueMissing) return input.tagName === 'SELECT' ? 'Please choose an option.' : label + ' is required.';
    if (v.typeMismatch && input.type === 'email') return 'Enter a valid email address, like name@company.com.';
    if (v.tooShort) return 'Please write at least ' + input.minLength + ' characters.';
    if (input.type === 'file' && input.files[0]) {
      var f = input.files[0];
      if (f.size > MAX_FILE_MB * 1048576) return 'This file is larger than ' + MAX_FILE_MB + ' MB.';
      if (!/\.(pdf|pptx?)$/i.test(f.name)) return 'Please upload a PDF or PowerPoint file.';
    }
    return '';
  }

  function validateField(input) {
    var msg = messageFor(input);
    var err = errorEl(input);
    var field = input.closest('.field');
    if (err) err.textContent = msg;
    if (field) field.classList.toggle('invalid', !!msg);
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (err) {
      if (!err.id) err.id = (input.id || input.name) + '-err';
      var described = (input.getAttribute('aria-describedby') || '').split(' ').filter(function (x) { return x && x !== err.id; });
      if (msg) described.push(err.id);
      if (described.length) input.setAttribute('aria-describedby', described.join(' '));
      else input.removeAttribute('aria-describedby');
    }
    return !msg;
  }

  /* ---------- Submit ---------- */
  document.querySelectorAll('.svr-form').forEach(function (form) {
    var inputs = form.querySelectorAll('input:not([type="hidden"]):not([name="company_website"]), select, textarea');
    var status = form.querySelector('.form-status');
    var button = form.querySelector('button[type="submit"]');
    var buttonText = button.textContent;

    inputs.forEach(function (input) {
      // Validate on blur; once a field has shown an error, re-check it as the user types
      input.addEventListener('blur', function () { if (input.value || input.type === 'checkbox') validateField(input); });
      input.addEventListener('input', function () { if (input.getAttribute('aria-invalid') === 'true') validateField(input); });
      input.addEventListener('change', function () { if (input.type === 'checkbox' || input.tagName === 'SELECT') validateField(input); });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      status.textContent = '';
      status.classList.remove('is-error');

      var firstBad = null;
      inputs.forEach(function (input) { if (!validateField(input) && !firstBad) firstBad = input; });
      if (firstBad) { firstBad.focus(); return; }

      var data = new FormData(form);
      if (data.get('company_website')) { showDone(form, status, true); return; } // honeypot: silently drop bots

      var endpoint = form.dataset.endpoint;
      if (!endpoint) {
        // Preview mode: no backend configured yet, so nothing is sent anywhere.
        console.warn('[SVR forms] No data-endpoint set on #' + form.id + '. Submission was NOT sent.');
        showDone(form, status, false, true);
        return;
      }

      button.disabled = true;
      button.textContent = 'Sending…';
      fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (body) {
            if (res.ok && body.ok !== false) { showDone(form, status, false); return; }
            var err = new Error(body.error || 'HTTP ' + res.status);
            err.fromServer = !!body.error;
            err.fields = body.errors;
            throw err;
          });
        })
        .catch(function (err) {
          // Show field errors returned by the server next to the right inputs
          var firstField = null;
          if (err.fields) {
            Object.keys(err.fields).forEach(function (name) {
              var input = form.elements[name];
              if (!input || !input.closest) return;
              var errEl = errorEl(input);
              if (errEl) errEl.textContent = err.fields[name];
              var field = input.closest('.field');
              if (field) field.classList.add('invalid');
              input.setAttribute('aria-invalid', 'true');
              if (!firstField) firstField = input;
            });
          }
          status.classList.add('is-error');
          status.innerHTML = '<strong>' + (err.fromServer ? escapeHtml(err.message) : 'Something went wrong.') + '</strong>' +
            (err.fields ? '' : 'Your submission wasn’t sent. Please try again, or email <a href="mailto:info@svrgroupinc.com">info@svrgroupinc.com</a>.');
          if (firstField) firstField.focus();
        })
        .finally(function () { button.disabled = false; button.textContent = buttonText; });
    });
  });

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  function showDone(form, status, silent, preview) {
    var isPitch = form.id === 'pitch';
    status.innerHTML = '<strong>' + (isPitch ? 'Thank you, your business plan has been received.' : 'Thank you, your message has been received.') + '</strong>' +
      (isPitch ? 'Our team reviews every submission against our investment criteria and will be in touch if there is a fit.' : 'We’ll get back to you at the email address you provided.') +
      (preview ? '<br><em>Preview mode: this form isn’t connected to a backend yet, so nothing was sent.</em>' : '');
    form.reset();
    form.querySelectorAll('.field.invalid').forEach(function (f) { f.classList.remove('invalid'); });
    var drop = form.querySelector('.file-drop');
    if (drop) { drop.classList.remove('has-file'); drop.querySelector('.file-name').textContent = 'Choose a file or drag it here'; }
    if (counter && isPitch) counter.textContent = '0 / 1500';
    status.setAttribute('tabindex', '-1');
    status.focus();
  }
})();
