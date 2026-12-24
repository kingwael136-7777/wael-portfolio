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
      var year = shortDate(cert.date_label);
      var org = cert.organization && cert.organization !== cert.title ? cert.organization : '';
      var meta = [org, cert.date_label].filter(Boolean).join(' · ');
      return '' +
        '<li class="reveal">' +
          '<span class="cert-year">' + esc(year || '—') + '</span>' +
          '<div>' +
            '<h3>' + esc(cert.title) + '</h3>' +
            (meta ? '<p>' + esc(meta) + '</p>' : '') +
          '</div>' +
          (verify ? '<a class="cert-verify" href="' + esc(verify) + '" target="_blank" rel="noopener">Verify</a>' : '<span></span>') +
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

  /* ---------- render: service images from project covers ---------- */
  function hydrateServiceImages(projects) {
    $$('.service-media').forEach(function (media, index) {
      var key = (media.dataset.match || '').toLowerCase();
      var match = null;
      if (key) {
        match = projects.filter(function (p) {
          return String(p.title || '').toLowerCase().indexOf(key) !== -1;
        })[0] || null;
      }
      if (!match) match = projects[index] || null;
      var cover = match ? safeUrl(match.cover_url) : '';
      var img = $('img', media);
      if (!cover || !img) { media.classList.add('is-empty'); if (img) img.remove(); return; }
      img.src = cover;
      img.alt = match.title + ' dashboard preview';
      img.addEventListener('error', function () { media.classList.add('is-empty'); img.remove(); });
    });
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

  /* ---------- contact form ---------- */
  var form = $('#contact-form');
  if (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var name = form.elements.name.value.trim();
      var email = form.elements.email.value.trim();
      var message = form.elements.message.value.trim();
      var note = $('#form-note');
      if (!name || !email || !message) {
        if (note) { note.textContent = 'Please fill in all three fields.'; note.style.color = 'var(--red)'; }
        return;
      }
      var subject = 'Portfolio enquiry from ' + name;
      var body = message + '\n\n' + name + '\n' + email;
      window.location.href = 'mailto:' + EMAIL +
        '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(body);
      if (note) { note.textContent = 'Opening your email app…'; note.style.color = ''; }
    });
  }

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
    hydrateServiceImages(projects);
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
   Small robot companion for the hero (desktop only).
   Follows the pointer with eased lag, eyes track it, blinks,
   and hops when anything on the page is clicked. Pure SVG,
   pointer-events:none, transform-only, respects reduced motion.
   ========================================================= */
(function () {
  'use strict';

  var art = document.querySelector('.hero-art');
  if (!art) return;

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
  art.appendChild(robot);

  var pupils = Array.prototype.slice.call(robot.querySelectorAll('.pupil'));
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var narrow = window.matchMedia('(max-width: 767px)');

  var cur = { x: 0, y: 0 };
  var goal = { x: 0, y: 0 };
  var pointer = null;
  var running = false;

  function setPos() {
    robot.style.transform = 'translate3d(' + cur.x.toFixed(2) + 'px,' + cur.y.toFixed(2) + 'px,0)';
  }

  /* the robot parks at right:1.5% bottom:0 in CSS; these are how far it may travel from there */
  function range() {
    var aw = art.clientWidth, ah = art.clientHeight;
    var rw = robot.offsetWidth, rh = robot.offsetHeight;
    var homeLeft = aw - rw * 1.015;
    var homeTop = ah - rh;
    return {
      minX: -homeLeft, maxX: aw * 0.015,
      minY: -homeTop, maxY: 0,
      cx: homeLeft + rw / 2, cy: homeTop + rh / 2
    };
  }

  function aim(clientX, clientY) {
    var box = art.getBoundingClientRect();
    var r = range();
    var inside = clientX > box.left - 80 && clientX < box.right + 80 &&
                 clientY > box.top - 80 && clientY < box.bottom + 80;
    if (!inside) { goal.x = 0; goal.y = 0; }
    else {
      goal.x = Math.max(r.minX, Math.min(r.maxX, clientX - (box.left + r.cx)));
      goal.y = Math.max(r.minY, Math.min(r.maxY, clientY - (box.top + r.cy)));
    }
    start();
  }

  function look() {
    if (!pointer) return;
    var box = robot.getBoundingClientRect();
    var ex = box.left + box.width / 2;
    var ey = box.top + box.height * 0.44;
    var dx = pointer.x - ex, dy = pointer.y - ey;
    var d = Math.sqrt(dx * dx + dy * dy) || 1;
    var k = Math.min(1, d / 80);
    var px = (dx / d) * 2.4 * k;
    var py = (dy / d) * 2.4 * k;
    pupils.forEach(function (p) {
      p.style.transform = 'translate(' + px.toFixed(2) + 'px,' + py.toFixed(2) + 'px)';
    });
  }

  function frame() {
    var dx = goal.x - cur.x, dy = goal.y - cur.y;
    if (Math.abs(dx) < 0.2 && Math.abs(dy) < 0.2) {
      cur.x = goal.x; cur.y = goal.y; setPos(); look(); running = false; return;
    }
    cur.x += dx * 0.085;
    cur.y += dy * 0.085;
    setPos(); look();
    requestAnimationFrame(frame);
  }

  function start() {
    if (running || reduce.matches || narrow.matches) return;
    running = true;
    requestAnimationFrame(frame);
  }

  function goHome() { pointer = null; goal.x = 0; goal.y = 0; start(); }

  if (!reduce.matches && !narrow.matches) {
    window.addEventListener('pointermove', function (e) {
      pointer = { x: e.clientX, y: e.clientY };
      aim(e.clientX, e.clientY);
    }, { passive: true });
    window.addEventListener('blur', goHome);
    document.addEventListener('mouseleave', goHome);
  }

  window.addEventListener('resize', function () {
    cur.x = 0; cur.y = 0; goal.x = 0; goal.y = 0; setPos();
  }, { passive: true });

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

  setPos();
})();
