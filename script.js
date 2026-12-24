/* =========================================================
   Wael Mohamed Elhusseni · portfolio render layer
   Content comes from GET /api/content (or a preloaded
   window.__CONTENT__ used by the offline preview build).
   ========================================================= */
(function () {
  'use strict';

  var ENDPOINT = '/api/content';
  var EMAIL = 'kingwael136@gmail.com';

  /* ---------- helpers ---------- */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function safeUrl(value) {
    if (!value) return '';
    try {
      var url = new URL(value, window.location.href);
      return (url.protocol === 'https:' || url.protocol === 'http:') ? url.href : '';
    } catch (err) { return ''; }
  }

  function arr(value) { return Array.isArray(value) ? value : []; }

  function firstSentence(text, max) {
    var clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return '';
    var cut = clean.match(/^.*?[.!?](\s|$)/);
    var out = cut ? cut[0].trim() : clean;
    if (out.length > (max || 190)) out = out.slice(0, (max || 190)).replace(/[,;\s]+\S*$/, '') + '…';
    return out;
  }

  function yearOf(label) {
    var m = String(label || '').match(/(19|20)\d{2}/);
    return m ? m[0] : '';
  }

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONTHS_LONG = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

  function shortDate(label) {
    var raw = String(label || '');
    var year = yearOf(raw);
    var hit = raw.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i);
    if (hit) {
      var idx = MONTHS_LONG.map(function (m) { return m.slice(0, 3); }).indexOf(hit[1].toLowerCase());
      if (idx !== -1) return MONTHS[idx] + (year ? ' ' + year : '');
    }
    return year || '—';
  }

  function cleanItem(value) {
    return String(value == null ? '' : value).replace(/^[\s\u2022\u00b7\u2013\u2014\-*]+/, '').trim();
  }

  function ordered(items) {
    return items.slice().sort(function (a, b) {
      var x = Number(a && a.sort_order);
      var y = Number(b && b.sort_order);
      if (!isFinite(x)) x = 0;
      if (!isFinite(y)) y = 0;
      return x - y;
    });
  }

  function listFormat(items) {
    if (!items.length) return '';
    if (items.length === 1) return items[0];
    return items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1];
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------- reveal on scroll ---------- */
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var observer = null;

  if ('IntersectionObserver' in window && !reduceMotion) {
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  }

  function observeReveals(scope) {
    var nodes = $$('.reveal:not(.in)', scope || document);
    if (!observer) { nodes.forEach(function (n) { n.classList.add('in'); }); return; }
    nodes.forEach(function (node, i) {
      node.style.transitionDelay = Math.min(i * 40, 240) + 'ms';
      observer.observe(node);
    });
  }

  /* ---------- project dialog ---------- */
  var dialog = $('#lightbox');
  var dialogBody = $('#lb-body');

  function projectLinks(project) {
    var pairs = [
      ['live_url', 'Live dashboard'],
      ['file_url', 'Download file'],
      ['linkedin_url', 'LinkedIn post'],
      ['github_url', 'GitHub'],
      ['project_url', 'Open project']
    ];
    return pairs.reduce(function (out, pair) {
      var url = safeUrl(project[pair[0]]);
      if (url) out.push({ url: url, label: pair[1] });
      return out;
    }, []);
  }

  function openProject(project) {
    if (!dialog || !dialogBody) return;
    var cover = safeUrl(project.cover_url);
    var gallery = arr(project.gallery_urls).map(safeUrl).filter(function (u) { return u && u !== cover; });
    var tools = arr(project.tools);
    var features = arr(project.features).map(cleanItem).filter(Boolean);
    var questions = arr(project.questions).map(cleanItem).filter(Boolean);
    var links = projectLinks(project);

    var html = '';
    html += '<h2>' + esc(project.title) + '</h2>';
    html += '<p class="lb-meta">' + esc(tools.join(' · ')) + (project.status ? ' · ' + esc(project.status) : '') + '</p>';
    if (cover) html += '<img src="' + esc(cover) + '" alt="' + esc(project.title) + ' dashboard screenshot" loading="lazy">';
    if (project.description) {
      String(project.description).split(/\n{2,}/).forEach(function (para) {
        if (para.trim()) html += '<p>' + esc(para.trim()) + '</p>';
      });
    }
    if (features.length) {
      html += '<h3>Key features</h3><ul>' + features.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>';
    }
    if (questions.length) {
      html += '<h3>Questions it answers</h3><ul>' + questions.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ul>';
    }
    if (gallery.length) {
      html += '<h3>More screens</h3>' + gallery.map(function (u) {
        return '<img src="' + esc(u) + '" alt="' + esc(project.title) + ' screenshot" loading="lazy">';
      }).join('');
    }
    if (links.length) {
      html += '<div class="lb-actions">' + links.map(function (l, i) {
        return '<a class="btn ' + (i === 0 ? 'btn-red' : 'btn-line') + '" href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + '</a>';
      }).join('') + '</div>';
    }

    dialogBody.innerHTML = html;
    if (typeof dialog.showModal === 'function') dialog.showModal();
  }

  if (dialog) {
    dialog.addEventListener('click', function (event) {
      if (event.target === dialog || event.target.closest('[data-close]')) dialog.close();
    });
    dialog.addEventListener('close', function () { dialogBody.innerHTML = ''; });
  }

  /* ---------- render: work ---------- */
  function renderWork(projects) {
    var grid = $('#work-grid');
    if (!grid) return;

    if (!projects.length) {
      grid.innerHTML = '<p class="loading">No projects published yet.</p>';
      return;
    }

    grid.innerHTML = projects.map(function (project, index) {
      var cover = safeUrl(project.cover_url);
      var tools = arr(project.tools).slice(0, 4);
      return '' +
        '<article class="project reveal">' +
          '<button class="shot' + (cover ? '' : ' is-empty') + '" type="button" data-index="' + index + '" aria-label="Open details for ' + esc(project.title) + '">' +
            (cover ? '<img src="' + esc(cover) + '" alt="' + esc(project.title) + ' dashboard" loading="lazy" decoding="async">' : '') +
            '<span class="shot-hint">Details</span>' +
          '</button>' +
          '<div class="project-body">' +
            '<h3>' + esc(project.title) + '</h3>' +
            '<p>' + esc(firstSentence(project.description, 165)) + '</p>' +
            (tools.length ? '<ul class="tags">' + tools.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '') +
            '<button class="link" type="button" data-index="' + index + '">Read the full write-up<span aria-hidden="true">↗</span></button>' +
          '</div>' +
        '</article>';
    }).join('');

    $$('.shot, .project-body .link[data-index]', grid).forEach(function (node) {
      node.addEventListener('click', function () {
        var project = projects[Number(node.dataset.index)];
        if (project) openProject(project);
      });
    });

    $$('.shot img', grid).forEach(function (img) {
      var markWide = function () {
        if (!img.naturalWidth || !img.naturalHeight) return;
        var ratio = img.naturalWidth / img.naturalHeight;
        if (ratio > 2.05) {
          var holder = img.closest('.shot');
          img.classList.add('wide');
          if (holder) {
            holder.classList.add('shot-wide');
            holder.style.aspectRatio = Math.min(ratio, 3.2).toFixed(3) + ' / 1';
          }
        }
      };
      if (img.complete) markWide();
      else img.addEventListener('load', markWide);
      img.addEventListener('error', function () {
        var holder = img.closest('.shot');
        img.remove();
        if (holder) holder.classList.add('is-empty');
      });
    });
  }

  /* ---------- certificates: real certificate images, shipped with the build ---------- */
  var CERT_IMAGES = {
    'general knowledge of computer networks (arabic)': 'cert-networks.webp',
    'internet of things technology and applications': 'cert-iot.webp',
    'hcia-security v4.0 course (arabic)': 'cert-hcia-security.webp',
    'search and ai (arabic)': 'cert-search-ai.webp',
    'development and basic concepts of cloud computing (arabic)': 'cert-cloud.webp',
    'data fundamentals': 'cert-ibm-data-fundamentals.webp',
    'database principles and applications: based on opengauss': 'cert-database.webp',
    'microsoft office specialist: powerpoint 2010': 'cert-microsoft-powerpoint.webp',
    'from scratch to your first online sales (certificate of attendance, 3 hours)': 'cert-benghanem-sales.webp'
  };

  function certKey(title) {
    return String(title || '').toLowerCase().replace(/\s+/g, ' ').trim();
  }

  /* ---------- certificates: issuer marks, drawn flat so they read as one set ---------- */
  var CERT_SEAL = '<span class="cert-seal" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false">' +
    '<circle cx="12" cy="9.3" r="6.1" fill="#D8332A"/>' +
    '<path d="M8.7 14.1 7.3 21.4 12 19l4.7 2.4-1.4-7.3Z" fill="#D8332A" fill-opacity=".55"/>' +
    '<circle cx="12" cy="9.3" r="2.5" fill="#F7F1ED" fill-opacity=".92"/></svg></span>';

  var MARK_HUAWEI = '<svg class="cert-mark" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><g fill="#CF0A2C">' +
    [0, 45, 90, 135, 180, 225, 270, 315].map(function (angle) {
      return '<ellipse cx="24" cy="12.2" rx="5.2" ry="9" transform="rotate(' + angle + ' 24 24)"/>';
    }).join('') + '</g></svg>';

  var MARK_IBM = '<svg class="cert-mark" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' +
    '<rect x="7.5" y="7.5" width="33" height="33" rx="9" fill="#1F70C1"/>' +
    '<text x="24" y="30.4" text-anchor="middle" font-family="Bricolage Grotesque, Inter, Arial, sans-serif" font-size="14" font-weight="800" letter-spacing="-.3" fill="#FFFFFF">IBM</text></svg>';

  var MARK_MICROSOFT = '<svg class="cert-mark" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' +
    '<rect x="10.7" y="10.7" width="12.2" height="12.2" fill="#F25022"/>' +
    '<rect x="25.1" y="10.7" width="12.2" height="12.2" fill="#7FBA00"/>' +
    '<rect x="10.7" y="25.1" width="12.2" height="12.2" fill="#00A4EF"/>' +
    '<rect x="25.1" y="25.1" width="12.2" height="12.2" fill="#FFB900"/></svg>';

  var MARK_GLOBE = '<svg class="cert-mark" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' +
    '<g fill="none" stroke="#4A1418" stroke-width="2">' +
    '<circle cx="24" cy="24" r="13.4"/>' +
    '<ellipse cx="24" cy="24" rx="6.1" ry="13.4"/>' +
    '<path d="M10.6 24h26.8M12.7 16.6h22.6M12.7 31.4h22.6"/></g>' +
    '<circle cx="32.6" cy="16.6" r="3.4" fill="#D8332A"/></svg>';

  var MARK_GENERIC = '<svg class="cert-mark" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' +
    '<rect x="13" y="9.5" width="22" height="27" rx="3.4" fill="none" stroke="#4A1418" stroke-width="2"/>' +
    '<path d="M18.5 17h11M18.5 22h11M18.5 27h6.5" stroke="#4A1418" stroke-width="2" stroke-linecap="round"/>' +
    '<circle cx="31.5" cy="32.5" r="4.6" fill="#D8332A"/></svg>';

  function issuerMark(cert) {
    var org = String(cert.organization || '');
    var key = (org && org !== cert.title ? org : '').toLowerCase();
    if (key.indexOf('huawei') !== -1) return MARK_HUAWEI;
    if (key.indexOf('ibm') !== -1) return MARK_IBM;
    if (key.indexOf('microsoft') !== -1) return MARK_MICROSOFT;
    if (key.indexOf('benghanem') !== -1) return MARK_GLOBE;
    return MARK_GENERIC;
  }

  /* ---------- render: certificates ---------- */
  function renderCerts(certs) {
    var list = $('#cert-list');
    var sub = $('#certs-sub');
    if (!list) return;

    if (!certs.length) {
      list.innerHTML = '<li class="loading">No certificates published yet.</li>';
      return;
    }

    list.innerHTML = certs.map(function (cert) {
      var verify = safeUrl(cert.verification_url);
      var stamp = shortDate(cert.date_label);
      var photo = CERT_IMAGES[certKey(cert.title)] || '';
      var org = cert.organization && cert.organization !== cert.title ? cert.organization : '';
      var meta = [org, cert.date_label].filter(Boolean).join(' · ');
      return '' +
        '<li class="reveal">' +
          '<article class="cert-card">' +
            '<div class="cert-visual">' +
              (photo
                ? '<img class="cert-photo" src="' + photo + '" alt="' + esc(cert.title) + ' certificate" width="800" height="600" loading="lazy" decoding="async">'
                : issuerMark(cert) +
                  (stamp && stamp !== '\u2014' ? '<span class="cert-stamp">' + esc(stamp) + '</span>' : '') +
                  CERT_SEAL) +
            '</div>' +
            '<div class="cert-body">' +
              '<h3>' + esc(cert.title) + '</h3>' +
              (meta ? '<p class="cert-meta">' + esc(meta) + '</p>' : '') +
              (verify ? '<a class="cert-verify" href="' + esc(verify) + '" target="_blank" rel="noopener">Verify</a>' : '') +
            '</div>' +
          '</article>' +
        '</li>';
    }).join('');

    if (sub) {
      var orgs = [];
      certs.forEach(function (cert) {
        var org = cert.organization;
        if (!org || org === cert.title || org.length > 48) return;
        if (orgs.indexOf(org) === -1) orgs.push(org);
      });
      sub.textContent = orgs.length
        ? 'Issued by ' + listFormat(orgs) + '.'
        : 'Verified courses and exams.';
    }
  }

  /* ---------- render: counters ---------- */
  function renderCounters(projects, certs) {
    var graduated = projects.filter(function (p) {
      return /graduation project/i.test(String(p.description || '') + ' ' + String(p.title || ''));
    }).length;

    var pairs = [
      ['#stat-projects', projects.length],
      ['#stat-certs', certs.length],
      ['#stat-grad', graduated]
    ];
    pairs.forEach(function (pair) {
      var node = $(pair[0]);
      if (node) node.textContent = pair[1];
    });

    var gradCard = $('#stat-grad');
    if (gradCard && !graduated) {
      var card = gradCard.closest('.stat');
      if (card) card.remove();
    }

    var factProjects = $('#fact-projects');
    if (factProjects) factProjects.textContent = projects.length + ' dashboards';
    var factCerts = $('#fact-certs');
    if (factCerts) factCerts.textContent = certs.length + ' certificates';

    var badgeProjects = $('#badge-projects');
    if (badgeProjects) badgeProjects.textContent = pad2(projects.length);

    var badgeGrad = $('#badge-grad');
    if (badgeGrad) {
      badgeGrad.textContent = pad2(graduated);
      var gradBadgeCard = $('#badge-grad-card');
      if (!graduated && gradBadgeCard) gradBadgeCard.remove();
    }

    var workTitle = $('#work-title');
    if (workTitle) workTitle.textContent = projects.length + ' dashboards';
  }

  /* ---------- nav ---------- */
  var navToggle = $('.nav-toggle');
  var navLinks = $('#nav-links');
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', function () {
      var open = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(open));
    });
    navLinks.addEventListener('click', function (event) {
      if (event.target.tagName === 'A') {
        navLinks.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- contact form (Web3Forms) ---------- */
  var WEB3FORMS_KEY = '291badc2-d7be-474e-b848-f15543d9d1ea';
  var form = $('#contact-form');
  if (form) {
    var note = $('#form-note');
    var sendButton = form.querySelector('button[type="submit"]');
    var sendLabel = sendButton ? sendButton.textContent : 'Send message';
    var sending = false;

    var setNote = function (text, tone) {
      if (!note) return;
      note.textContent = text;
      note.style.color = tone === 'ok' ? '#1C7A4B' : (tone === 'err' ? 'var(--red)' : '');
    };

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (sending) return;

      var name = form.elements.name.value.trim();
      var email = form.elements.email.value.trim();
      var message = form.elements.message.value.trim();

      if (form.elements.botcheck && form.elements.botcheck.checked) {
        setNote('Thanks, I\u2019ll come back to you.', 'ok');
        form.reset();
        return;
      }
      if (!name || !email || !message) { setNote('Please fill in all three fields.', 'err'); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setNote('That email address does not look right.', 'err'); return; }

      sending = true;
      if (sendButton) { sendButton.disabled = true; sendButton.textContent = 'Sending\u2026'; }
      setNote('Sending\u2026', '');

      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: WEB3FORMS_KEY,
          subject: 'Portfolio enquiry from ' + name,
          from_name: 'wael-portfolio',
          name: name,
          email: email,
          replyto: email,
          message: message
        })
      }).then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (data) {
          if (!response.ok || !data.success) throw new Error((data && data.message) || 'send failed');
          form.reset();
          setNote('Thanks, I\u2019ll come back to you.', 'ok');
        });
      }).catch(function () {
        setNote('That did not send. Try again, or email me directly at ' + EMAIL + '.', 'err');
      }).then(function () {
        sending = false;
        if (sendButton) { sendButton.disabled = false; sendButton.textContent = sendLabel; }
      });
    });
  }

  /* ---------- spoken welcome ---------- */
  (function () {
    var audio = document.getElementById('intro-audio');
    var chip = document.getElementById('intro-chip');
    var label = document.getElementById('intro-label');
    if (!audio || !chip) return;

    var STORE_KEY = 'wael-intro-played';
    var supported = !!(audio.canPlayType && audio.canPlayType('audio/mpeg') !== '');
    if (!supported) { chip.hidden = true; return; }

    var remembered = false;
    try { remembered = window.sessionStorage.getItem(STORE_KEY) === '1'; } catch (err) {}

    var state = remembered ? 'done' : 'idle';
    var armed = !remembered && !window.location.hash;
    var playedOnce = remembered;
    var fadeFrame = 0;

    function paint() {
      chip.hidden = false;
      chip.classList.toggle('is-playing', state === 'playing');
      chip.classList.toggle('is-ready', state === 'idle' && !playedOnce);
      if (label) label.textContent = state === 'playing' ? 'Playing' : (state === 'done' ? 'Replay' : 'Play welcome');
      chip.setAttribute('aria-label',
        state === 'playing' ? 'Stop the spoken welcome' :
        state === 'done' ? 'Replay the spoken welcome' : 'Play the spoken welcome');
    }

    function remember() {
      try { window.sessionStorage.setItem(STORE_KEY, '1'); } catch (err) {}
    }

    function fadeIn() {
      var started = 0;
      if (fadeFrame) window.cancelAnimationFrame(fadeFrame);
      audio.volume = 0;
      fadeFrame = window.requestAnimationFrame(function step(now) {
        fadeFrame = 0;
        if (!started) started = now;
        var k = Math.min(1, (now - started) / 400);
        audio.volume = 0.7 * k;
        if (k < 1 && !audio.paused) fadeFrame = window.requestAnimationFrame(step);
      });
    }

    function play() {
      if (state === 'playing') return;
      if (document.querySelector('dialog[open]')) return;
      try { audio.currentTime = 0; } catch (err) {}
      state = 'playing';
      paint();
      var attempt = audio.play();
      if (attempt && typeof attempt.then === 'function') {
        attempt.then(function () {
          playedOnce = true;
          remember();
          disarm();
          paint();
        }, function () {
          /* the browser refused it without a real gesture: stay armed for the next one */
          state = 'idle';
          paint();
        });
      } else {
        playedOnce = true;
        remember();
        disarm();
      }
      fadeIn();
    }

    function stop() {
      audio.pause();
      state = 'idle';
      paint();
    }

    chip.addEventListener('click', function () {
      if (state === 'playing') stop(); else play();
    });

    audio.addEventListener('ended', function () { state = 'done'; paint(); });
    audio.addEventListener('error', function () { chip.hidden = true; });

    /* Autoplay: the first genuine gesture anywhere on the page starts the welcome.
       pointerdown / touchstart / mousedown / click / keydown are the ones browsers
       count as user activation; wheel / touchmove / scroll are a best effort (Chrome
       does not grant activation for a scroll, so play() may be refused there). */
    var GESTURES = ['pointerdown', 'touchstart', 'mousedown', 'click', 'keydown', 'wheel', 'touchmove', 'scroll'];
    var SKIP_KEYS = { Shift: 1, Control: 1, Alt: 1, Meta: 1, Tab: 1, Escape: 1 };

    function onGesture(ev) {
      if (!armed) return;
      if (chip.contains && ev.target && chip.contains(ev.target)) return;
      if (ev.type === 'keydown' && SKIP_KEYS[ev.key]) return;
      if (document.querySelector('dialog[open]')) return;
      play();
    }

    function arm() {
      for (var i = 0; i < GESTURES.length; i++) {
        window.addEventListener(GESTURES[i], onGesture, { capture: true, passive: true });
      }
    }

    function disarm() {
      armed = false;
      for (var i = 0; i < GESTURES.length; i++) {
        window.removeEventListener(GESTURES[i], onGesture, true);
      }
    }

    if (armed) arm();
    paint();
  })();

  /* ---------- year ---------- */
  var yearNode = $('#year');
  if (yearNode) yearNode.textContent = new Date().getFullYear();

  /* ---------- boot ---------- */
  var preloaded = window.__CONTENT__ || null;
  var request = preloaded
    ? Promise.resolve(preloaded)
    : fetch(ENDPOINT, { cache: 'no-store' }).then(function (response) {
        if (!response.ok) throw new Error('offline');
        return response.json();
      });

  request.then(function (data) {
    var projects = ordered(arr(data && data.projects));
    var certs = ordered(arr(data && data.certifications));
    renderWork(projects);
    renderCerts(certs);
    renderCounters(projects, certs);
    observeReveals(document);
  }).catch(function () {
    var grid = $('#work-grid');
    var list = $('#cert-list');
    if (grid) grid.innerHTML = '<p class="loading">Projects are temporarily unavailable. The rest of the page still works, and the links below are current.</p>';
    if (list) list.innerHTML = '<li class="loading">Certificates are temporarily unavailable.</li>';
    observeReveals(document);
  });

  observeReveals(document);
})();

/* =========================================================
   Small robot companion (desktop only).
   Fixed to the viewport, so it follows the pointer anywhere on
   the page - hero, Work, Certificates, Contact - and keeps
   following while the page scrolls. It trails a little behind
   and below the pointer, stays inside the viewport, and keeps
   clear of headings, links and buttons. Eyes track the pointer,
   it blinks, and it hops when anything on the page is clicked.
   Pure SVG, pointer-events:none, transform-only, clamped,
   respects reduced motion, hidden on touch and small screens.
   ========================================================= */
(function () {
  'use strict';

  var hero = document.querySelector('.hero-art');
  if (!hero) return;

  var SVG = [
    '<svg viewBox="0 0 96 100" role="presentation" focusable="false" xmlns="http://www.w3.org/2000/svg">',
    '<ellipse cx="48" cy="94" rx="21" ry="3.6" fill="#4A1418" opacity=".13"/>',
    '<line x1="48" y1="28" x2="48" y2="18" stroke="#4A1418" stroke-width="3" stroke-linecap="round"/>',
    '<circle class="antenna" cx="48" cy="13.5" r="4.8" fill="#D8332A"/>',
    '<circle cx="19" cy="47" r="4.4" fill="#D8332A" stroke="#4A1418" stroke-width="2.2"/>',
    '<circle cx="77" cy="47" r="4.4" fill="#D8332A" stroke="#4A1418" stroke-width="2.2"/>',
    '<rect x="21" y="26" width="54" height="42" rx="15" fill="#F7F1ED" stroke="#4A1418" stroke-width="3"/>',
    '<g class="eye"><circle cx="37" cy="44" r="6.6" fill="#4A1418"/><circle class="pupil" cx="38.6" cy="42.4" r="2.2" fill="#F7F1ED"/></g>',
    '<g class="eye"><circle cx="59" cy="44" r="6.6" fill="#4A1418"/><circle class="pupil" cx="60.6" cy="42.4" r="2.2" fill="#F7F1ED"/></g>',
    '<rect x="43" y="55.5" width="10" height="3.2" rx="1.6" fill="#4A1418" opacity=".5"/>',
    '<rect x="20" y="70" width="8" height="15" rx="4" fill="#F7F1ED" stroke="#4A1418" stroke-width="2.4"/>',
    '<rect x="68" y="70" width="8" height="15" rx="4" fill="#F7F1ED" stroke="#4A1418" stroke-width="2.4"/>',
    '<rect x="30" y="68" width="36" height="23" rx="9.5" fill="#F7F1ED" stroke="#4A1418" stroke-width="3"/>',
    '<rect x="38" y="75" width="20" height="4.6" rx="2.3" fill="#D8332A"/>',
    '</svg>'
  ].join('');

  var robot = document.createElement('div');
  robot.className = 'robot';
  robot.setAttribute('aria-hidden', 'true');
  robot.innerHTML = '<div class="robot-inner"><div class="robot-hop">' + SVG + '</div></div>';
  document.body.appendChild(robot);

  var pupils = Array.prototype.slice.call(robot.querySelectorAll('.pupil'));

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var narrow = window.matchMedia('(max-width: 767px)');
  var coarse = window.matchMedia('(pointer: coarse)');

  var EDGE = 12;     /* gap from the viewport edges */
  var GAP = 26;      /* gap between the pointer and the robot */
  var NAV_GAP = 8;   /* gap under the sticky nav */

  /* things the robot must not sit on top of: headings, links, buttons, the rails */
  var KEEP_CLEAR = 'h1,h2,h3,h4,p,li,.btn,.cert-verify,.contact-cards a,.social-rail,.badge-card,.stat-num,.footer a,input,textarea,select,.intro-chip';

  var cur = { x: 0, y: 0 };
  var goal = { x: 0, y: 0 };
  var pointer = null;
  var running = false;
  var placed = false;
  var pick = -1;

  var keepEls = [];
  var keepRects = [];
  var rectsAt = 0;
  var elsAt = 0;

  function now() {
    return (window.performance && window.performance.now) ? window.performance.now() : Date.now();
  }

  function live() { return !narrow.matches && !coarse.matches; }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  function navHeight() {
    var bar = document.querySelector('.topbar');
    return bar ? bar.getBoundingClientRect().height : 0;
  }

  /* where the robot may sit: inside the viewport, below the sticky nav */
  function box() {
    var w = robot.offsetWidth || 84, h = robot.offsetHeight || 88;
    var minX = EDGE;
    var minY = navHeight() + NAV_GAP;
    var maxX = Math.max(minX, window.innerWidth - EDGE - w);
    var maxY = Math.max(minY, window.innerHeight - EDGE - h);
    return { w: w, h: h, minX: minX, maxX: maxX, minY: minY, maxY: maxY };
  }

  function collectKeep() {
    var list = document.querySelectorAll(KEEP_CLEAR);
    keepEls = [];
    for (var i = 0; i < list.length; i++) keepEls.push(list[i]);
    elsAt = now();
  }

  function refreshKeep(force) {
    var t = now();
    if (!force && t - rectsAt < 130) return;
    rectsAt = t;
    if (t - elsAt > 900) collectKeep();
    var vw = window.innerWidth, vh = window.innerHeight;
    keepRects = [];
    for (var i = 0; i < keepEls.length; i++) {
      var r = keepEls[i].getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      if (r.bottom < -40 || r.top > vh + 40 || r.right < -40 || r.left > vw + 40) continue;
      keepRects.push(r);
    }
  }

  function overlap(x, y, b, r, pad) {
    var ox = Math.min(x + b.w + pad, r.right) - Math.max(x - pad, r.left);
    var oy = Math.min(y + b.h + pad, r.bottom) - Math.max(y - pad, r.top);
    return (ox > 0 && oy > 0) ? ox * oy : 0;
  }

  function cost(x, y, b, px, py) {
    if (px > x - 10 && px < x + b.w + 10 && py > y - 10 && py < y + b.h + 10) return Infinity;
    var total = 0;
    for (var i = 0; i < keepRects.length; i++) total += overlap(x, y, b, keepRects[i], 4);
    return total;
  }

  function aim(px, py) {
    var b = box();
    var spots = [
      [px + GAP, py + GAP],                    /* trailing below-right */
      [px - GAP - b.w, py + GAP],              /* below-left */
      [px + GAP, py - GAP - b.h],              /* above-right */
      [px - GAP - b.w, py - GAP - b.h],        /* above-left */
      [px + GAP, py + GAP + b.h * 0.7],
      [px - GAP - b.w, py + GAP + b.h * 0.7]
    ];
    var start = (pick >= 0 && pick < spots.length) ? pick : 0;
    var order = [start];
    for (var k = 0; k < spots.length; k++) if (k !== start) order.push(k);

    var best = start, bestCost = Infinity, found = -1;
    for (var oi = 0; oi < order.length; oi++) {
      var idx = order[oi];
      var x = clamp(spots[idx][0], b.minX, b.maxX);
      var y = clamp(spots[idx][1], b.minY, b.maxY);
      var c = cost(x, y, b, px, py);
      if (c === 0) { found = idx; break; }
      if (c < bestCost) { bestCost = c; best = idx; }
    }
    pick = (found >= 0) ? found : best;

    var fx = clamp(spots[pick][0], b.minX, b.maxX);
    var fy = clamp(spots[pick][1], b.minY, b.maxY);

    /* no quadrant clears the pointer (tight viewport): use the roomier side */
    if (cost(fx, fy, b, px, py) === Infinity) {
      var roomBelow = b.maxY - py, roomAbove = py - b.minY;
      var roomRight = b.maxX - px, roomLeft = px - b.minX;
      fx = (roomRight >= roomLeft) ? Math.min(b.maxX, px + GAP) : Math.max(b.minX, px - GAP - b.w);
      fy = (roomBelow >= roomAbove) ? Math.min(b.maxY, py + GAP) : Math.max(b.minY, py - GAP - b.h);
    }

    goal.x = fx;
    goal.y = fy;
    startLoop();
  }

  /* resting spot: bottom-right corner of the portrait, where the robot used to park */
  function home(snap) {
    var b = box();
    var hr = hero.getBoundingClientRect();
    goal.x = clamp(hr.right - b.w - 6, b.minX, b.maxX);
    goal.y = clamp(hr.bottom - b.h, b.minY, b.maxY);
    pick = -1;
    for (var i = 0; i < pupils.length; i++) pupils[i].style.transform = 'translate(0px,0px)';
    if (snap) { cur.x = goal.x; cur.y = goal.y; apply(); }
    startLoop();
  }

  function apply() {
    robot.style.transform = 'translate3d(' + Math.round(cur.x) + 'px,' + Math.round(cur.y) + 'px,0)';
  }

  function look() {
    if (!pointer) return;
    var r = robot.getBoundingClientRect();
    var ex = r.left + r.width / 2;
    var ey = r.top + r.height * 0.44;
    var dx = pointer.x - ex, dy = pointer.y - ey;
    var d = Math.sqrt(dx * dx + dy * dy) || 1;
    var k = Math.min(1, d / 90);
    var px = (dx / d) * 2.4 * k;
    var py = (dy / d) * 2.4 * k;
    for (var i = 0; i < pupils.length; i++) {
      pupils[i].style.transform = 'translate(' + px.toFixed(2) + 'px,' + py.toFixed(2) + 'px)';
    }
  }

  function frame() {
    var dx = goal.x - cur.x, dy = goal.y - cur.y;
    if (Math.abs(dx) < 0.3 && Math.abs(dy) < 0.3) {
      cur.x = goal.x; cur.y = goal.y; apply(); look(); running = false; return;
    }
    cur.x += dx * 0.11;
    cur.y += dy * 0.11;
    apply(); look();
    window.requestAnimationFrame(frame);
  }

  function startLoop() {
    if (running || !live() || reduce.matches) return;
    running = true;
    window.requestAnimationFrame(frame);
  }

  /* ---------- modes: following (fixed) or parked in the hero (reduced motion) ---------- */
  function applyMode() {
    var park = reduce.matches || !live();
    if (park) {
      running = false;
      pointer = null;
      if (robot.parentNode !== hero) hero.appendChild(robot);
      robot.classList.add('robot-parked');
      robot.style.transform = '';
    } else {
      if (robot.parentNode !== document.body) document.body.appendChild(robot);
      robot.classList.remove('robot-parked');
      collectKeep();
      refreshKeep(true);
      if (!placed) { placed = true; home(true); } else { home(false); }
    }
  }

  window.addEventListener('pointermove', function (e) {
    if (!live() || reduce.matches) return;
    pointer = { x: e.clientX, y: e.clientY };
    refreshKeep(false);
    aim(e.clientX, e.clientY);
  }, { passive: true });

  var scrollTick = 0;
  window.addEventListener('scroll', function () {
    if (!live() || reduce.matches || !pointer) return;
    if (scrollTick) return;
    scrollTick = window.requestAnimationFrame(function () {
      scrollTick = 0;
      refreshKeep(true);
      aim(pointer.x, pointer.y);
    });
  }, { passive: true });

  window.addEventListener('resize', function () {
    if (!live() || reduce.matches) return;
    refreshKeep(true);
    if (pointer) aim(pointer.x, pointer.y); else home(false);
  }, { passive: true });

  window.addEventListener('blur', function () {
    if (!live() || reduce.matches) return;
    pointer = null;
    home(false);
  });
  document.addEventListener('mouseleave', function () {
    if (!live() || reduce.matches) return;
    pointer = null;
    home(false);
  });

  function onModeChange() { applyMode(); }
  if (reduce.addEventListener) {
    reduce.addEventListener('change', onModeChange);
    narrow.addEventListener('change', onModeChange);
    coarse.addEventListener('change', onModeChange);
  } else if (reduce.addListener) {
    reduce.addListener(onModeChange);
    narrow.addListener(onModeChange);
    coarse.addListener(onModeChange);
  }

  /* blink */
  function blink() {
    if (!reduce.matches) {
      robot.classList.add('is-blinking');
      window.setTimeout(function () {
        robot.classList.remove('is-blinking');
        if (Math.random() < 0.22) {
          window.setTimeout(function () {
            robot.classList.add('is-blinking');
            window.setTimeout(function () { robot.classList.remove('is-blinking'); }, 110);
          }, 150);
        }
      }, 115);
    }
    window.setTimeout(blink, 2600 + Math.random() * 3400);
  }
  window.setTimeout(blink, 2000);

  /* click reaction - never on form fields, and never while a dialog is open */
  var clickTimer = 0;
  document.addEventListener('click', function (event) {
    if (reduce.matches) return;
    var target = event.target;
    if (target && target.closest &&
        target.closest('input,textarea,select,option,label,form,[contenteditable=""],[contenteditable="true"],dialog[open],.lightbox,.modal')) return;
    robot.classList.remove('is-click');
    void robot.offsetWidth;
    robot.classList.add('is-click');
    window.clearTimeout(clickTimer);
    clickTimer = window.setTimeout(function () { robot.classList.remove('is-click'); }, 830);
  }, true);

  collectKeep();
  applyMode();
  if (live() && !reduce.matches) {
    window.requestAnimationFrame(function () { refreshKeep(true); home(true); });
  }
  /* the project cards and certificates arrive after the first paint */
  window.setTimeout(function () { collectKeep(); refreshKeep(true); }, 1400);
  window.setTimeout(function () { collectKeep(); refreshKeep(true); }, 3600);
})();

/* =========================================================
   Robot speech bubbles.
   When the pointer rests on something worth opening, the robot
   says one short line in Egyptian Arabic. One bubble at a time,
   attached to the robot, never in the way of a click, and the
   same element is only greeted once. On touch there is no hover
   (and the robot is hidden), so the same bubble shows on its own,
   at most three times, as sections come into view.
   ========================================================= */
(function () {
  'use strict';

  var RULES = [
    { sel: '#contact-form button[type="submit"], #contact-form .btn', line: 'ابعتلي رسالة من هنا ✉️' },
    { sel: '#contact-form input, #contact-form textarea', line: 'اكتب هنا وأنا هوصله' },
    { sel: '.hero-actions .btn', line: 'دوس هنا وابدأ' },
    { sel: '.nav-cta', line: 'كلمني من هنا' },
    { sel: '.nav-links a', line: 'خد لفة هنا' },
    { sel: '.project', line: 'دوس شوف المشروع ده 👀' },
    { sel: '.cert-card', line: 'دي معتمدة، افتحها' },
    { sel: '.tool', line: 'دي حاجة بعرفها كويس' },
    { sel: '.service', line: 'الخدمة دي ممكن تفيدك' },
    { sel: '.social-rail a, .footer a', line: 'تابعني من هنا' }
  ];

  var SECTIONS = [
    { sel: '#top', line: 'أهلاً بيك، خد لفة 👋' },
    { sel: '#work', line: 'المشاريع هنا تحت 👀' },
    { sel: '#certs', line: 'الشهادات كلها معتمدة' },
    { sel: '#contact', line: 'عايز تكلمني؟ الفورم هنا' }
  ];

  var robot = document.querySelector('.robot');
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  var onRobot = !!(robot && fine.matches);

  var bubble = document.createElement('div');
  bubble.className = 'robot-bubble' + (onRobot ? '' : ' is-float');
  bubble.setAttribute('aria-hidden', 'true');
  (onRobot ? robot : document.body).appendChild(bubble);

  var showTimer = 0;
  var hideTimer = 0;
  var current = null;
  var seen = (typeof WeakSet === 'function') ? new WeakSet() : null;
  var greeted = [];

  function already(el) {
    if (seen) return seen.has(el);
    return greeted.indexOf(el) >= 0;
  }

  function mark(el) {
    if (seen) seen.add(el); else greeted.push(el);
  }

  var pointerX = 0;

  document.addEventListener('pointermove', function (event) {
    if (typeof event.clientX === 'number') pointerX = event.clientX;
  }, { capture: true, passive: true });

  function place() {
    if (!onRobot) return;
    var bw = bubble.offsetWidth || 0;
    var rect = robot.getBoundingClientRect();
    var vw = window.innerWidth;
    /* grow away from the pointer, so the bubble stays off what the visitor is looking at */
    var left = pointerX <= rect.left + rect.width / 2 ? 0 : Math.round(rect.width - bw);
    if (rect.left + left < 8) left = 8 - rect.left;
    if (rect.left + left + bw > vw - 8) left = (vw - 8 - bw) - rect.left;
    bubble.style.left = Math.round(left) + 'px';
    var tail = Math.round((rect.width / 2) - left - 5);
    bubble.style.setProperty('--tail', Math.max(11, Math.min(bw - 16, tail)) + 'px');
  }

  function hide() {
    bubble.classList.remove('is-on');
    window.clearTimeout(hideTimer);
    hideTimer = window.setTimeout(function () {
      if (!bubble.classList.contains('is-on')) bubble.textContent = '';
    }, 320);
  }

  function say(line) {
    if (!line) return;
    window.clearTimeout(showTimer);
    bubble.textContent = line;
    bubble.classList.add('is-on');
    place();
    window.clearTimeout(hideTimer);
    hideTimer = window.setTimeout(hide, 3600);
  }

  if (onRobot) {
    /* hover: rest on something for a moment and the robot says one line */
    document.addEventListener('pointerover', function (event) {
      var node = event.target;
      if (!node || !node.closest) return;
      var hit = null;
      var rule = null;
      for (var i = 0; i < RULES.length; i++) {
        hit = node.closest(RULES[i].sel);
        if (hit) { rule = RULES[i]; break; }
      }
      if (!hit) {
        current = null;
        window.clearTimeout(showTimer);
        return;
      }
      if (hit === current) return;
      current = hit;
      window.clearTimeout(showTimer);
      if (already(hit)) return;
      showTimer = window.setTimeout(function () {
        if (!hit.isConnected || hit !== current) return;
        mark(hit);
        say(rule.line);
      }, 460);
    }, true);

    document.addEventListener('pointerdown', function () { hide(); }, true);
    window.addEventListener('scroll', function () { if (bubble.classList.contains('is-on')) place(); }, { passive: true });
  } else if ('IntersectionObserver' in window) {
    /* touch: no hover and no robot on screen, so show it sparingly by section */
    var shown = 0;
    window.setTimeout(function () {
      var io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          var entry = entries[i];
          if (!entry.isIntersecting) continue;
          var line = entry.target.getAttribute('data-robot-line');
          io.unobserve(entry.target);
          if (!line || shown >= 3) continue;
          shown++;
          say(line);
        }
      }, { threshold: 0.4 });

      for (var k = 0; k < SECTIONS.length; k++) {
        var section = document.querySelector(SECTIONS[k].sel);
        if (!section) continue;
        section.setAttribute('data-robot-line', SECTIONS[k].line);
        io.observe(section);
      }
    }, 1600);
  }
})();
