/* قوانين الغازات — منطق الصفحة (سكربت عادي يعمل حتى لو لم يعمل الـ 3D) */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var fmt = function (x, d) { return Number(x).toFixed(d == null ? 0 : d); };

  /* ---------------- reveal / outcomes / fade ---------------- */
  $$('[data-reveal]').forEach(function (b) {
    b.addEventListener('click', function () { $('#' + b.dataset.reveal).classList.toggle('show'); });
  });
  $$('.outcome').forEach(function (o) { o.addEventListener('click', function () { o.classList.add('on'); }); });

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    $$('.fade-up').forEach(function (el) { io.observe(el); });
    var links = $$('#nav a');
    var so = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) {
          links.forEach(function (a) {
            var on = a.getAttribute('href') === '#' + e.target.id;
            a.classList.toggle('active', on);
            if (on && a.scrollIntoView) { try { a.parentNode.scrollTo({ left: a.offsetLeft - 100, behavior: 'smooth' }); } catch (x) {} }
          });
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('section[id]').forEach(function (s) { so.observe(s); });
  } else { $$('.fade-up').forEach(function (el) { el.classList.add('in'); }); }

  $('#fsBtn').addEventListener('click', function () {
    document.body.classList.toggle('present');
    var d = document.documentElement;
    try {
      if (!document.fullscreenElement && d.requestFullscreen) d.requestFullscreen();
      else if (document.exitFullscreen) document.exitFullscreen();
    } catch (e) {}
  });

  /* ---------------- formative quizzes ---------------- */
  $$('[data-quiz]').forEach(function (box) {
    var fb = $('.feedback', box), done = false;
    $$('.opt', box).forEach(function (o) {
      o.addEventListener('click', function () {
        if (done) return;
        if (o.hasAttribute('data-correct')) {
          done = true; o.classList.add('right');
          fb.innerHTML = '✅ أحسنت! ' + fb.dataset.explain;
          fb.style.color = 'var(--good)'; burst(40);
        } else {
          o.classList.add('wrong');
          fb.textContent = '❌ حاول مرة أخرى… فكّر: هل العلاقة طردية أم عكسية؟';
          fb.style.color = 'var(--bad)';
        }
      });
    });
  });

  /* ================= LAB ================= */
  var R = 8.314, N_MOL = 0.0802;
  var LAB = window.LAB = {
    mode: 'boyle', V: 2, T: 300, P: 0, n: N_MOL, track: false,
    particles: [], h: 1.6, N: 70, rad: 0.07
  };
  function calcP() { LAB.P = LAB.n * R * LAB.T / LAB.V; }
  function hOf(V) { return V * 0.8; }

  // particles in a cylinder of radius 1, height h
  (function initParticles() {
    LAB.h = hOf(LAB.V);
    for (var i = 0; i < LAB.N; i++) {
      var a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 0.85;
      var th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
      LAB.particles.push({
        x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.1 + Math.random() * (LAB.h - 0.2),
        vx: Math.sin(ph) * Math.cos(th), vy: Math.cos(ph), vz: Math.sin(ph) * Math.sin(th),
        s: 0.6 + Math.random() * 0.8
      });
    }
  })();

  LAB.step = function (dt) {
    dt = Math.min(dt, 0.04);
    var target = hOf(LAB.V);
    LAB.h += (target - LAB.h) * Math.min(1, dt * 6);
    var sp = 1.25 * Math.sqrt(LAB.T / 300), rr = 1 - LAB.rad, top = LAB.h - LAB.rad, ps = LAB.particles;
    for (var i = 0; i < ps.length; i++) {
      var p = ps[i], k = sp * p.s * dt;
      p.x += p.vx * k; p.y += p.vy * k; p.z += p.vz * k;
      var d = Math.sqrt(p.x * p.x + p.z * p.z);
      if (d > rr) {
        var nx = p.x / d, nz = p.z / d, dot = p.vx * nx + p.vz * nz;
        if (dot > 0) { p.vx -= 2 * dot * nx; p.vz -= 2 * dot * nz; }
        p.x = nx * rr; p.z = nz * rr;
      }
      if (p.y < LAB.rad) { p.y = LAB.rad; p.vy = Math.abs(p.vy); }
      if (p.y > top) { p.y = top; p.vy = -Math.abs(p.vy); }
    }
  };

  var MODES = {
    boyle: { name: 'قانون بويل • T ثابتة', lockV: false, lockT: true, k: 'P×V', kf: function (r) { return r.P * r.V; }, kd: 1,
      task: '🔎 <b>المهمة:</b> حرّك شريط الحجم وسجّل 5 قراءات مختلفة. ماذا يحدث للضغط عندما يقل الحجم؟ ولاحظ قيمة P×V في الجدول.',
      check: function () { return '<span class="ltr">P × V = <b>' + fmt(LAB.P * LAB.V, 1) + '</b> kPa·L</span> ← ثابت مهما غيّرت الحجم'; } },
    charles: { name: 'قانون شارل • P ثابت', lockV: true, lockT: false, k: 'V/T', kf: function (r) { return r.V / r.T; }, kd: 4,
      task: '🔎 <b>المهمة:</b> سخّن الغاز وبرّده وسجّل 5 قراءات. لاحظ أن المكبس يتحرك وحده ليبقى الضغط ثابتًا. أين يقطع الخط المحور الأفقي إذا مددناه؟',
      check: function () { return '<span class="ltr">V ÷ T = <b>' + fmt(LAB.V / LAB.T, 4) + '</b> L/K</span> ← ثابت'; } },
    gay: { name: 'قانون جاي-لوساك • V ثابت', lockV: true, lockT: false, k: 'P/T', kf: function (r) { return r.P / r.T; }, kd: 3,
      task: '🔎 <b>المهمة:</b> المكبس مثبت. ارفع درجة الحرارة وراقب مؤشر الضغط وسرعة الجزيئات، وسجّل 5 قراءات.',
      check: function () { return '<span class="ltr">P ÷ T = <b>' + fmt(LAB.P / LAB.T, 3) + '</b> kPa/K</span> ← ثابت'; } },
    free: { name: 'تجربة حرة • قانون الغاز المجمع', lockV: false, lockT: false, k: 'PV/T', kf: function (r) { return r.P * r.V / r.T; }, kd: 3,
      task: '🔎 <b>المهمة:</b> غيّر الحجم ودرجة الحرارة كما تشاء وسجّل قراءات. ما الكمية التي تبقى ثابتة دائمًا؟',
      check: function () { return '<span class="ltr">PV ÷ T = <b>' + fmt(LAB.P * LAB.V / LAB.T, 3) + '</b></span> ← ثابت دائمًا لنفس كمية الغاز'; } }
  };
  var P_CONST = 0, data = [];
  var vS = $('#vSlider'), tS = $('#tSlider');

  function setMode(m) {
    LAB.mode = m; data = [];
    LAB.V = 2; LAB.T = 300; calcP(); P_CONST = LAB.P;
    vS.value = 2; tS.value = 300;
    var M = MODES[m];
    $$('.mode').forEach(function (b) { b.classList.toggle('active', b.dataset.mode === m); });
    $('#ctrlV').classList.toggle('locked', M.lockV); vS.disabled = M.lockV;
    $('#ctrlT').classList.toggle('locked', M.lockT); tS.disabled = M.lockT;
    $('#hudMode').textContent = M.name;
    $('#taskBox').innerHTML = M.task;
    $('#kHead').textContent = M.k;
    renderTable(); update();
  }
  function update() {
    var M = MODES[LAB.mode];
    if (LAB.mode === 'charles') {
      LAB.T = +tS.value; LAB.V = LAB.n * R * LAB.T / P_CONST;
      if (LAB.V > 4) { LAB.V = 4; LAB.T = P_CONST * 4 / (LAB.n * R); tS.value = LAB.T; }
      vS.value = LAB.V; LAB.P = P_CONST;
    } else { LAB.V = +vS.value; LAB.T = +tS.value; calcP(); }
    $('#vLabel').textContent = fmt(LAB.V, 2) + ' L';
    $('#tLabel').textContent = fmt(LAB.T) + ' K = ' + fmt(LAB.T - 273) + ' °C';
    $('#roP').textContent = fmt(LAB.P, 1); $('#roV').textContent = fmt(LAB.V, 2); $('#roT').textContent = fmt(LAB.T);
    $('#gaugeVal').textContent = fmt(LAB.P) + ' kPa';
    $('#thermoVal').textContent = fmt(LAB.T) + ' K'; $('#thermoC').textContent = fmt(LAB.T - 273) + ' °C';
    var ang = -90 + Math.min(LAB.P, 800) / 800 * 180;
    $('#needle').setAttribute('transform', 'rotate(' + ang + ' 100 110)');
    $('#constCheck').innerHTML = M.check();
    drawChart();
  }
  vS.addEventListener('input', update); tS.addEventListener('input', update);
  $$('.mode').forEach(function (b) { b.addEventListener('click', function () { setMode(b.dataset.mode); }); });
  $$('[data-go-mode]').forEach(function (b) {
    b.addEventListener('click', function () { setMode(b.dataset.goMode); $('#lab').scrollIntoView({ behavior: 'smooth' }); });
  });
  $('#trackBtn').addEventListener('click', function () {
    LAB.track = !LAB.track; this.textContent = LAB.track ? '✨ إيقاف التتبّع' : '✨ تتبّع جزيئًا';
  });
  $('#recBtn').addEventListener('click', function () {
    var last = data[data.length - 1];
    if (last && Math.abs(last.V - LAB.V) < 1e-6 && Math.abs(last.T - LAB.T) < 1e-6) {
      $('#taskBox').innerHTML = MODES[LAB.mode].task + '<br>⚠️ غيّر القيم قبل تسجيل قراءة جديدة.'; return;
    }
    data.push({ P: LAB.P, V: LAB.V, T: LAB.T }); renderTable(); drawChart();
    if (data.length === 4) burst(30);
  });
  $('#clrBtn').addEventListener('click', function () { data = []; renderTable(); drawChart(); });

  function renderTable() {
    var M = MODES[LAB.mode];
    $('#tbody').innerHTML = data.map(function (r, i) {
      return '<tr><td>' + (i + 1) + '</td><td>' + fmt(r.P, 1) + '</td><td>' + fmt(r.V, 2) + '</td><td>' + fmt(r.T) + '</td><td style="color:var(--accent2);font-weight:800">' + fmt(M.kf(r), M.kd) + '</td></tr>';
    }).join('') || '<tr><td colspan="5" style="color:var(--muted)">لا توجد قراءات بعد</td></tr>';
  }

  // gauge ticks
  (function () {
    var g = $('#gaugeTicks'), s = '';
    for (var i = 0; i <= 8; i++) {
      var a = (-180 + i / 8 * 180) * Math.PI / 180, c = Math.cos(a), si = Math.sin(a);
      s += '<line x1="' + (100 + c * 62) + '" y1="' + (110 + si * 62) + '" x2="' + (100 + c * 70) + '" y2="' + (110 + si * 70) + '" stroke="#9db3d1" stroke-width="2"/>';
      if (i % 2 === 0) s += '<text x="' + (100 + c * 48) + '" y="' + (114 + si * 48) + '" fill="#9db3d1" font-size="11" text-anchor="middle">' + (i * 100) + '</text>';
    }
    g.innerHTML = s;
  })();

  /* ---------------- chart ---------------- */
  var cv = $('#chart'), cx = cv.getContext('2d');
  function drawChart() {
    var dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
    if (!W) return;
    cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, W, H); try { cx.direction = 'ltr'; } catch (e) {}
    var m = LAB.mode, cfg;
    if (m === 'boyle') cfg = { xl: 'V (L)', yl: 'P (kPa)', x0: 0, x1: 4.2, y0: 0, y1: 450, gx: function (r) { return r.V; }, gy: function (r) { return r.P; }, title: 'الضغط مقابل الحجم: منحنى علاقة عكسية' };
    else if (m === 'charles') cfg = { xl: 'T (K)', yl: 'V (L)', x0: 0, x1: 650, y0: 0, y1: 4.5, gx: function (r) { return r.T; }, gy: function (r) { return r.V; }, title: 'الحجم مقابل درجة الحرارة المطلقة: خط مستقيم يمر بالصفر المطلق' };
    else if (m === 'gay') cfg = { xl: 'T (K)', yl: 'P (kPa)', x0: 0, x1: 650, y0: 0, y1: 220, gx: function (r) { return r.T; }, gy: function (r) { return r.P; }, title: 'الضغط مقابل درجة الحرارة المطلقة: علاقة طردية' };
    else cfg = { xl: 'T (K)', yl: 'P (kPa)', x0: 0, x1: 650, y0: 0, y1: 850, gx: function (r) { return r.T; }, gy: function (r) { return r.P; }, title: 'التجربة الحرة: الضغط مقابل درجة الحرارة' };
    $('#chartTitle').textContent = cfg.title;
    var L = 64, Rr = 20, T = 20, B = 46, pw = W - L - Rr, ph = H - T - B;
    var X = function (v) { return L + (v - cfg.x0) / (cfg.x1 - cfg.x0) * pw; };
    var Y = function (v) { return T + ph - (v - cfg.y0) / (cfg.y1 - cfg.y0) * ph; };
    cx.font = '13px Cairo, sans-serif'; cx.textAlign = 'center'; cx.fillStyle = '#9db3d1'; cx.strokeStyle = 'rgba(157,179,209,.15)'; cx.lineWidth = 1;
    for (var i = 0; i <= 5; i++) {
      var xv = cfg.x0 + (cfg.x1 - cfg.x0) * i / 5, yv = cfg.y0 + (cfg.y1 - cfg.y0) * i / 5;
      cx.beginPath(); cx.moveTo(X(xv), T); cx.lineTo(X(xv), T + ph); cx.stroke();
      cx.beginPath(); cx.moveTo(L, Y(yv)); cx.lineTo(L + pw, Y(yv)); cx.stroke();
      cx.fillText(cfg.x1 < 10 ? xv.toFixed(1) : Math.round(xv), X(xv), T + ph + 18);
      cx.textAlign = 'right'; cx.fillText(cfg.y1 < 10 ? yv.toFixed(1) : Math.round(yv), L - 8, Y(yv) + 4); cx.textAlign = 'center';
    }
    cx.strokeStyle = '#9db3d1'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(L, T); cx.lineTo(L, T + ph); cx.lineTo(L + pw, T + ph); cx.stroke();
    cx.fillStyle = '#eaf2ff'; cx.font = 'bold 14px Cairo, sans-serif';
    cx.fillText(cfg.xl, L + pw / 2, H - 6);
    cx.save(); cx.translate(16, T + ph / 2); cx.rotate(-Math.PI / 2); cx.fillText(cfg.yl, 0, 0); cx.restore();

    // theoretical curve
    cx.strokeStyle = 'rgba(46,230,201,.35)'; cx.lineWidth = 2; cx.setLineDash([6, 6]); cx.beginPath();
    var first = true;
    for (var s = 0; s <= 200; s++) {
      var xx = cfg.x0 + (cfg.x1 - cfg.x0) * s / 200, yy;
      if (m === 'boyle') { if (xx < 0.3) continue; yy = LAB.n * R * LAB.T / xx; }
      else if (m === 'charles') yy = LAB.n * R * xx / P_CONST;
      else if (m === 'gay') yy = LAB.n * R * xx / LAB.V;
      else yy = LAB.n * R * xx / LAB.V;
      if (yy > cfg.y1) { first = true; continue; }
      if (first) { cx.moveTo(X(xx), Y(yy)); first = false; } else cx.lineTo(X(xx), Y(yy));
    }
    cx.stroke(); cx.setLineDash([]);
    if (m === 'charles') { cx.fillStyle = '#ffb547'; cx.font = 'bold 13px Cairo'; cx.textAlign = 'left'; cx.fillText('0 K = −273 °C', L + 6, T + ph - 8); cx.textAlign = 'center'; }

    // recorded points
    if (data.length > 1) {
      var sd = data.slice().sort(function (a, b) { return cfg.gx(a) - cfg.gx(b); });
      cx.strokeStyle = '#ffb547'; cx.lineWidth = 3; cx.beginPath();
      sd.forEach(function (r, i) { var px = X(cfg.gx(r)), py = Y(cfg.gy(r)); if (i) cx.lineTo(px, py); else cx.moveTo(px, py); });
      cx.stroke();
    }
    data.forEach(function (r) {
      cx.fillStyle = '#ffb547'; cx.beginPath(); cx.arc(X(cfg.gx(r)), Y(cfg.gy(r)), 7, 0, 7); cx.fill();
    });
    // live point
    var lx = X(cfg.gx(LAB)), ly = Y(Math.min(cfg.gy(LAB), cfg.y1));
    cx.fillStyle = 'rgba(46,230,201,.25)'; cx.beginPath(); cx.arc(lx, ly, 14, 0, 7); cx.fill();
    cx.fillStyle = '#2ee6c9'; cx.beginPath(); cx.arc(lx, ly, 6, 0, 7); cx.fill();
  }
  window.addEventListener('resize', drawChart);

  /* ---------------- 2D fallback renderer ---------------- */
  var c2 = $('#labCanvas2d'), g2 = c2.getContext('2d'), use2d = false, lastT = 0;
  function tempColor(t, a) {
    var k = Math.max(0, Math.min(1, (t - 150) / 450));
    var r = Math.round(74 + (255 - 74) * k), g = Math.round(168 + (93 - 168) * k), b = Math.round(255 + (108 - 255) * k);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + (a == null ? 1 : a) + ')';
  }
  LAB.tempColor = tempColor;
  function draw2d() {
    var dpr = window.devicePixelRatio || 1, W = c2.clientWidth, H = c2.clientHeight;
    c2.width = W * dpr; c2.height = H * dpr; g2.setTransform(dpr, 0, 0, dpr, 0, 0);
    g2.clearRect(0, 0, W, H);
    var sc = Math.min(W / 3.2, (H - 120) / 3.8), cxm = W / 2, base = H - 70;
    var cw = sc * 1, hh = LAB.h * sc;
    g2.fillStyle = tempColor(LAB.T, .5); g2.fillRect(cxm - cw - 20, base, (cw + 20) * 2, 16);
    g2.strokeStyle = '#8cc8ff'; g2.lineWidth = 3; g2.strokeRect(cxm - cw, base - 3.4 * sc, cw * 2, 3.4 * sc);
    g2.fillStyle = '#94a3b8'; g2.fillRect(cxm - cw, base - hh - 12, cw * 2, 12); g2.fillRect(cxm - 6, base - 3.6 * sc, 12, 3.6 * sc - hh - 12);
    LAB.particles.forEach(function (p) {
      g2.fillStyle = tempColor(LAB.T); g2.beginPath(); g2.arc(cxm + p.x * cw, base - p.y * sc, LAB.rad * sc, 0, 7); g2.fill();
    });
  }
  function loop(t) {
    var dt = lastT ? (t - lastT) / 1000 : 0.016; lastT = t;
    if (use2d) { LAB.step(dt); draw2d(); }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  setTimeout(function () {
    if (!window.THREE_OK) { use2d = true; c2.style.display = 'block'; $('#labCanvas').style.display = 'none'; $('#rotHint').style.display = 'none'; }
  }, 3500);

  setMode('boyle');

  /* ================= MIND MAP ================= */
  (function () {
    var svg = $('#mindmap');
    var br = [
      { t: 'قانون بويل', c: '#4aa8ff', x: 370, y: 140, kids: ['T ثابتة', 'علاقة عكسية', 'P₁V₁ = P₂V₂', 'المحقن الطبي'] },
      { t: 'قانون شارل', c: '#ffb547', x: 1030, y: 140, kids: ['P ثابت', 'علاقة طردية', 'V₁/T₁ = V₂/T₂', 'منطاد الهواء الساخن'] },
      { t: 'قانون جاي-لوساك', c: '#2ee6c9', x: 370, y: 500, kids: ['V ثابت', 'علاقة طردية', 'P₁/T₁ = P₂/T₂', 'قدر الضغط'] },
      { t: 'القانون المجمع', c: '#ff5d6c', x: 1030, y: 500, kids: ['يجمع القوانين الثلاثة', 'P₁V₁/T₁ = P₂V₂/T₂', 'كمية الغاز ثابتة'] }
    ];
    var s = '';
    br.forEach(function (b, i) {
      s += '<g class="mm-node" data-b="' + i + '">';
      s += '<path d="M700 320 C ' + (700 + (b.x - 700) * .4) + ' 320, ' + (b.x - (b.x - 700) * .3) + ' ' + b.y + ', ' + b.x + ' ' + b.y + '" stroke="' + b.c + '" stroke-width="6" fill="none" opacity=".8"/>';
      b.kids.forEach(function (k, j) {
        var dir = b.x < 700 ? -1 : 1, ky = b.y - 96 + j * 50 + (b.kids.length === 3 ? 25 : 0);
        var w = Math.max(120, k.length * 9.5 + 34);
        var rx = dir < 0 ? b.x - 125 - w : b.x + 125;
        s += '<path d="M' + b.x + ' ' + b.y + ' L ' + (dir < 0 ? rx + w : rx) + ' ' + (ky + 18) + '" stroke="' + b.c + '" stroke-width="2" opacity=".5"/>';
        s += '<rect x="' + rx + '" y="' + ky + '" width="' + w + '" height="36" rx="18" fill="#0c1a2e" stroke="' + b.c + '" stroke-width="2"/>';
        s += '<text x="' + (rx + w / 2) + '" y="' + (ky + 24) + '" text-anchor="middle" fill="#eaf2ff" font-size="17" font-family="Cairo">' + k + '</text>';
      });
      s += '<rect x="' + (b.x - 105) + '" y="' + (b.y - 30) + '" width="210" height="60" rx="30" fill="' + b.c + '"/>';
      s += '<text x="' + b.x + '" y="' + (b.y + 9) + '" text-anchor="middle" fill="#04121f" font-size="22" font-weight="900" font-family="Cairo">' + b.t + '</text></g>';
    });
    s += '<circle cx="700" cy="320" r="92" fill="url(#mmg)"/><defs><radialGradient id="mmg"><stop offset="0" stop-color="#2ee6c9"/><stop offset="1" stop-color="#2a7bff"/></radialGradient></defs>';
    s += '<text x="700" y="312" text-anchor="middle" font-size="27" font-weight="900" fill="#04121f" font-family="Cairo">قوانين</text><text x="700" y="346" text-anchor="middle" font-size="27" font-weight="900" fill="#04121f" font-family="Cairo">الغازات</text>';
    s += '<rect x="520" y="618" width="360" height="44" rx="22" fill="#10233d" stroke="#ffb547"/><text x="700" y="647" text-anchor="middle" fill="#ffd58a" font-size="18" font-family="Cairo">شرط أساسي: T بالكلفن  K = °C + 273</text>';
    svg.innerHTML = s;
    $$('.mm-node', svg).forEach(function (n) {
      n.addEventListener('click', function () {
        var on = n.dataset.b;
        $$('.mm-node', svg).forEach(function (o) { o.style.opacity = (o.dataset.b === on || o.style.opacity === '0.2' && false) ? 1 : 0.2; });
        n.style.opacity = 1;
        clearTimeout(n._t); n._t = setTimeout(function () { $$('.mm-node', svg).forEach(function (o) { o.style.opacity = 1; }); }, 4000);
      });
    });
  })();

  /* ================= SOLVER ================= */
  (function () {
    var lawSel = $('#lawSel'), steps = $('#steps');
    var USE = { combined: ['P', 'V', 'T'], boyle: ['P', 'V'], charles: ['V', 'T'], gay: ['P', 'T'] };
    var NAMES = { P: 'الضغط', V: 'الحجم', T: 'درجة الحرارة' };
    var EXPR = {
      combined: { P1: [['P2', 'V2', 'T1'], ['V1', 'T2']], V1: [['P2', 'V2', 'T1'], ['P1', 'T2']], T1: [['P1', 'V1', 'T2'], ['P2', 'V2']],
                  P2: [['P1', 'V1', 'T2'], ['V2', 'T1']], V2: [['P1', 'V1', 'T2'], ['P2', 'T1']], T2: [['P2', 'V2', 'T1'], ['P1', 'V1']] },
      boyle: { P1: [['P2', 'V2'], ['V1']], V1: [['P2', 'V2'], ['P1']], P2: [['P1', 'V1'], ['V2']], V2: [['P1', 'V1'], ['P2']] },
      charles: { V1: [['V2', 'T1'], ['T2']], T1: [['V1', 'T2'], ['V2']], V2: [['V1', 'T2'], ['T1']], T2: [['V2', 'T1'], ['V1']] },
      gay: { P1: [['P2', 'T1'], ['T2']], T1: [['P1', 'T2'], ['P2']], P2: [['P1', 'T2'], ['T1']], T2: [['P2', 'T1'], ['P1']] }
    };
    var EQ = { combined: 'P₁V₁ / T₁ = P₂V₂ / T₂', boyle: 'P₁V₁ = P₂V₂', charles: 'V₁ / T₁ = V₂ / T₂', gay: 'P₁ / T₁ = P₂ / T₂' };
    function sub(id) { return id.replace('1', '₁').replace('2', '₂'); }
    function refresh() {
      var u = USE[lawSel.value];
      $$('.field[data-f]').forEach(function (f) { f.style.display = u.indexOf(f.dataset.f[0]) >= 0 ? '' : 'none'; });
      mark();
    }
    function mark() { $$('.field[data-f] input').forEach(function (i) { i.classList.toggle('unknown', i.value.trim() === ''); }); }
    $$('.field[data-f] input').forEach(function (i) { i.addEventListener('input', mark); });
    lawSel.addEventListener('change', refresh);
    function unitOf(id) { var f = $('.field[data-f="' + id + '"] select'); return f ? f.value : ''; }
    function toBase(id, v) {
      var u = unitOf(id);
      if (id[0] === 'T') return u === 'C' ? v + 273 : v;
      if (id[0] === 'P') return u === 'atm' ? v * 101.3 : u === 'mmHg' ? v * 101.3 / 760 : v;
      return v;
    }
    function fromBase(id, v) {
      var u = unitOf(id);
      if (id[0] === 'T') return u === 'C' ? v - 273 : v;
      if (id[0] === 'P') return u === 'atm' ? v / 101.3 : u === 'mmHg' ? v * 760 / 101.3 : v;
      return v;
    }
    function uLabel(id) { var u = unitOf(id); return id[0] === 'V' ? 'L' : u === 'C' ? '°C' : u; }
    function nice(v) { return Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : (+v.toPrecision(4)).toString(); }

    $('#solveBtn').addEventListener('click', function () {
      var law = lawSel.value, u = USE[law], ids = [], vals = {}, unknown = null, html = '';
      u.forEach(function (k) { ids.push(k + '1', k + '2'); });
      for (var i = 0; i < ids.length; i++) {
        var raw = $('#' + ids[i]).value.trim().replace(',', '.').replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); });
        if (raw === '') { if (unknown) { steps.innerHTML = '⚠️ اترك خانة واحدة فقط فارغة.'; return; } unknown = ids[i]; continue; }
        var v = parseFloat(raw); if (isNaN(v)) { steps.innerHTML = '⚠️ القيمة في ' + sub(ids[i]) + ' ليست رقمًا.'; return; }
        vals[ids[i]] = v;
      }
      if (!unknown) { steps.innerHTML = '⚠️ اترك خانة المجهول فارغة.'; return; }
      var b = {}, conv = [];
      ids.forEach(function (id) {
        if (id === unknown) return;
        b[id] = toBase(id, vals[id]);
        if (b[id] !== vals[id]) conv.push(sub(id) + ' = ' + nice(vals[id]) + ' ' + uLabel(id) + ' → ' + nice(b[id]) + (id[0] === 'T' ? ' K' : ' kPa'));
        if (b[id] <= 0) { steps.innerHTML = '⚠️ ' + (id[0] === 'T' ? 'درجة الحرارة بالكلفن' : 'القيمة') + ' يجب أن تكون أكبر من صفر.'; b = null; }
      });
      if (!b) return;
      ['P', 'V', 'T'].forEach(function (k) { if (u.indexOf(k) < 0) { b[k + '1'] = 1; b[k + '2'] = 1; } });
      var side = unknown[1], other = side === '1' ? '2' : '1', K = b['P' + other] * b['V' + other] / b['T' + other], res;
      if (unknown[0] === 'T') res = b['P' + side] * b['V' + side] / K;
      else { var o = unknown[0] === 'P' ? 'V' : 'P'; res = K * b['T' + side] / b[o + side]; }
      var out = fromBase(unknown, res);
      html += '<div class="s">1️⃣ <b>المعطيات والمطلوب:</b> المجهول هو ' + NAMES[unknown[0]] + ' ' + sub(unknown) + '</div>';
      if (conv.length) html += '<div class="s">2️⃣ <b>تحويل الوحدات:</b></div>' + conv.map(function (c) { return '<span class="eq">' + c + '</span>'; }).join('');
      html += '<div class="s">' + (conv.length ? '3️⃣' : '2️⃣') + ' <b>القانون:</b></div><span class="eq">' + EQ[law] + '</span>';
      var nd = EXPR[law][unknown];
      var show = function (arr, numeric) {
        return arr.map(function (id) { return numeric ? nice(b[id]) : sub(id); }).join(' × ');
      };
      var wrap = function (arr, numeric) { var s = show(arr, numeric); return arr.length > 1 ? '( ' + s + ' )' : s; };
      html += '<div class="s">' + (conv.length ? '4️⃣' : '3️⃣') + ' <b>إعادة الترتيب والتعويض:</b></div>';
      html += '<span class="eq">' + sub(unknown) + ' = ' + show(nd[0]) + ' ÷ ' + wrap(nd[1]) + '</span>';
      html += '<span class="eq">' + sub(unknown) + ' = ' + show(nd[0], 1) + ' ÷ ' + wrap(nd[1], 1) + '</span>';
      if (unknown[0] === 'T' && unitOf(unknown) === 'C') html += '<span class="eq">' + sub(unknown) + ' = ' + nice(res) + ' K − 273</span>';
      html += '<div class="s final">✅ ' + sub(unknown) + ' = <span class="ltr">' + nice(out) + ' ' + uLabel(unknown) + '</span></div>';
      steps.innerHTML = html; burst(25);
    });

    $('#randBtn').addEventListener('click', function () {
      var law = lawSel.value, u = USE[law], pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
      $$('select.pu, select.tu').forEach(function (s) { s.selectedIndex = 0; });
      var P1 = pick([50, 100, 150, 200, 300]), V1 = pick([1, 2, 3, 4, 6]), T1 = pick([200, 250, 300, 400]);
      var P2 = pick([50, 100, 150, 200, 300, 400]), T2 = pick([200, 300, 400, 500, 600]), V2;
      if (law === 'boyle') { T2 = T1; } if (law === 'gay') { V1 = 2; } if (law === 'charles') { P2 = P1; }
      V2 = law === 'gay' ? V1 : P1 * V1 * T2 / (T1 * P2);
      if (law === 'gay') P2 = P1 * T2 / T1;
      var all = { P1: P1, V1: V1, T1: T1, P2: P2, V2: +V2.toPrecision(4), T2: T2 }, ids = [];
      u.forEach(function (k) { ids.push(k + '1', k + '2'); });
      var blank = pick(ids);
      ['P1', 'V1', 'T1', 'P2', 'V2', 'T2'].forEach(function (id) { $('#' + id).value = id === blank ? '' : all[id]; });
      mark(); steps.innerHTML = '🎲 مسألة جديدة: احسب ' + sub(blank) + ' في دفترك أولًا، ثم اضغط احسبْ للتحقق.';
    });
    refresh();
  })();

  /* ================= GAME ================= */
  (function () {
    var BANK = [
      { q: 'قانون بويل يصف العلاقة بين:', o: ['الضغط والحجم عند ثبوت درجة الحرارة', 'الحجم ودرجة الحرارة عند ثبوت الضغط', 'الضغط ودرجة الحرارة عند ثبوت الحجم', 'الكتلة والحجم'], a: 0 },
      { q: 'العلاقة بين حجم الغاز ودرجة حرارته المطلقة عند ثبوت الضغط علاقة:', o: ['طردية', 'عكسية', 'لا توجد علاقة', 'أُسية'], a: 0 },
      { q: 'درجة الحرارة 27 °C تساوي بالكلفن:', o: ['300 K', '246 K', '27 K', '327 K'], a: 0 },
      { q: 'يرتفع ضغط إطار السيارة بعد رحلة طويلة. أي قانون يفسر ذلك؟', o: ['قانون جاي-لوساك', 'قانون بويل', 'قانون شارل', 'لا يوجد قانون'], a: 0 },
      { q: 'لماذا نستخدم مقياس كلفن في قوانين الغازات؟', o: ['لأن الصفر فيه هو الصفر المطلق فلا تظهر قيم سالبة', 'لأنه أسهل في الحفظ', 'لأن سلسيوس غير دقيق', 'لأنه مقياس الضغط'], a: 0 },
      { q: 'غاز ضغطه 300 kPa عند 300 K وحجمه ثابت. عند تسخينه إلى 400 K يصبح ضغطه:', o: ['400 kPa', '225 kPa', '300 kPa', '700 kPa'], a: 0 },
      { q: 'عند مضاعفة الضغط على غاز مع ثبوت درجة الحرارة فإن حجمه:', o: ['يقل إلى النصف', 'يتضاعف', 'لا يتغير', 'يزداد أربع مرات'], a: 0 },
      { q: 'الصيغة الصحيحة لقانون الغاز المجمع هي:', o: ['P₁V₁/T₁ = P₂V₂/T₂', 'P₁T₁/V₁ = P₂T₂/V₂', 'P₁V₁T₁ = P₂V₂T₂', 'V₁/P₁ = V₂/P₂'], a: 0 },
      { q: 'التمثيل البياني للحجم مقابل درجة الحرارة بالكلفن عند ثبوت الضغط يكون:', o: ['خطًا مستقيمًا يمر بنقطة الأصل', 'منحنى متناقصًا', 'خطًا أفقيًا', 'خطًا رأسيًا'], a: 0 },
      { q: 'بالون حجمه 3 L عند 27 °C بُرّد إلى −73 °C مع ثبوت الضغط. حجمه الجديد:', o: ['2 L', '4.5 L', '8.1 L', '1 L'], a: 0 }
    ];
    var qs, idx, score, streak, correct, timer, left, locked;
    var tN = 20;
    function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function start() {
      qs = shuffle(BANK.slice()); idx = 0; score = 0; streak = 0; correct = 0;
      $('#gameStart').hidden = true; $('#gameEnd').hidden = true; $('#gamePlay').hidden = false; show();
    }
    function show() {
      locked = false; var Q = qs[idx];
      $('#gNum').textContent = idx + 1; $('#gScore').textContent = score; $('#gFb').textContent = ''; $('#gNext').hidden = true;
      $('#gStreak').textContent = streak >= 2 ? '🔥 ×' + streak : '';
      $('#gQ').textContent = Q.q;
      var order = shuffle([0, 1, 2, 3]);
      $('#gOpts').innerHTML = order.map(function (i) { return '<button class="opt" type="button" data-i="' + i + '">' + Q.o[i] + '</button>'; }).join('');
      $$('#gOpts .opt').forEach(function (b) { b.addEventListener('click', function () { answer(+b.dataset.i, b); }); });
      left = tN; tick(); clearInterval(timer); timer = setInterval(function () { left -= 0.2; tick(); if (left <= 0) answer(-1); }, 200);
    }
    function tick() { $('#gTimer').style.width = Math.max(0, left / tN * 100) + '%'; }
    function answer(i, btn) {
      if (locked) return; locked = true; clearInterval(timer);
      var Q = qs[idx];
      $$('#gOpts .opt').forEach(function (b) { if (+b.dataset.i === Q.a) b.classList.add('right'); });
      if (i === Q.a) {
        streak++; correct++; var pts = 100 + Math.round(left * 2.5) + (streak >= 3 ? 50 : 0); score += pts;
        $('#gFb').innerHTML = '✅ صحيح! +' + pts + (streak >= 3 ? ' 🔥 مكافأة تتابع' : ''); $('#gFb').style.color = 'var(--good)'; burst(30);
      } else {
        streak = 0; if (btn) btn.classList.add('wrong');
        $('#gFb').textContent = i === -1 ? '⏰ انتهى الوقت!' : '❌ إجابة خاطئة'; $('#gFb').style.color = 'var(--bad)';
      }
      $('#gScore').textContent = score; $('#gNext').hidden = false;
    }
    $('#gNext').addEventListener('click', function () { idx++; if (idx < qs.length) show(); else end(); });
    function end() {
      $('#gamePlay').hidden = true; $('#gameEnd').hidden = false;
      var st = correct >= 9 ? 3 : correct >= 6 ? 2 : correct >= 3 ? 1 : 0;
      $('#gStars').textContent = '⭐'.repeat(st) + '☆'.repeat(3 - st);
      var team = $('#teamName').value.trim(), best = 0;
      try { best = +localStorage.getItem('gasBest') || 0; if (score > best) localStorage.setItem('gasBest', score); } catch (e) {}
      $('#gResult').innerHTML = (team ? 'مجموعة ' + team + ': ' : '') + correct + ' من 10 إجابات صحيحة<br>النقاط: <span style="color:var(--accent2)">' + score + '</span>' + (score > best && best ? '<br>🏆 رقم قياسي جديد!' : '');
      if (st >= 2) burst(160);
    }
    $('#startGame').addEventListener('click', start); $('#againGame').addEventListener('click', start);
  })();

  /* ================= confetti ================= */
  var cf = $('#confetti'), cc = cf.getContext('2d'), bits = [], running = false;
  function burst(n) {
    cf.width = innerWidth; cf.height = innerHeight;
    var cols = ['#2ee6c9', '#ffb547', '#ff5d6c', '#4aa8ff', '#ffffff'];
    for (var i = 0; i < n; i++) bits.push({ x: innerWidth / 2 + (Math.random() - .5) * 300, y: innerHeight * .45, vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4, r: Math.random() * 6 + 3, c: cols[i % 5], a: Math.random() * 6, life: 1 });
    if (!running) { running = true; requestAnimationFrame(cfLoop); }
  }
  window.burst = burst;
  function cfLoop() {
    cc.clearRect(0, 0, cf.width, cf.height);
    bits.forEach(function (b) { b.vy += 0.35; b.x += b.vx; b.y += b.vy; b.a += 0.2; b.life -= 0.008; cc.save(); cc.globalAlpha = Math.max(0, b.life); cc.translate(b.x, b.y); cc.rotate(b.a); cc.fillStyle = b.c; cc.fillRect(-b.r, -b.r / 2, b.r * 2, b.r); cc.restore(); });
    bits = bits.filter(function (b) { return b.life > 0 && b.y < cf.height + 40; });
    if (bits.length) requestAnimationFrame(cfLoop); else { running = false; cc.clearRect(0, 0, cf.width, cf.height); }
  }
})();
