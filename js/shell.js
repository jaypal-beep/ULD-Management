/* App shell — top bar, side navigation, skin, clock, search, profile.
   A page declares: <div id="app" data-page="dashboard" data-root=""> and
   window.PAGE = { crumb:['Dashboard'] } before this script runs. */
(function(){
  var app = document.getElementById('app');
  var page = app.dataset.page, root = app.dataset.root || '';
  var P = window.PAGE || {};
  var $ = function(id){ return document.getElementById(id); };
  var SHELL = window.SHELL = { onSkin:[] };

  /* ── skin first, before anything paints ─────────────────────────── */
  var skin = store.get('uld.skin') || 'day';
  function applySkin(){
    if (skin === 'day') document.documentElement.setAttribute('data-view', 'day');
    else document.documentElement.removeAttribute('data-view');
  }
  applySkin();
  /* display preferences (profile menu): colour theme and font size, remembered in this browser */
  /* colour themes: Blue keeps the token set; any other colour (solid, gradient or picked) derives the accent family
     from one base colour — darkened just enough that white button text and accent text stay readable (4.5:1) */
  var THEMES = [
    { k:'green', n:'Green', c:'#2E7D26' }, { k:'blue', n:'Blue', c:'#3068FC' }, { k:'magenta', n:'Magenta', c:'#FF33E0' }, { k:'orange', n:'Orange', c:'#FF5A30' },
    { k:'purple', n:'Purple', c:'#8F33FC' }, { k:'pink', n:'Pink', c:'#FF3399' }, { k:'red', n:'Red', c:'#FF3333' },
    { k:'ocean', n:'Ocean', c:'#2F55B8', g:['#5E86E0', '#0F2A6E'] }, { k:'copper', n:'Copper', c:'#C0703A', g:['#E8A060', '#9A4A20'] },
    { k:'dusk', n:'Dusk', c:'#883C95', g:['#7B5FE6', '#951A44'] }, { k:'twilight', n:'Twilight', c:'#6752C0', g:['#B064EA', '#1E3F96'] },
    { k:'amber', n:'Amber', c:'#B57914', g:['#8E3A1E', '#DCB80A'] }
  ];
  var TVARS = ['--accent', '--accent-dim', '--accent-bg', '--hover', '--sel', '--btn-pri', '--btn-pri-h', '--btn-pri-a', '--btn-pri-ink', '--btn-pri-glow',
    '--btn-sec-bd', '--btn-sec-bg', '--btn-sec-h', '--btn-sec-ink', '--btn-ring', '--pri-grad', '--pri-g1', '--pri-g2'];
  var hx = function(h){ h = String(h).replace('#', ''); return [0, 2, 4].map(function(i){ return parseInt(h.substr(i, 2), 16) || 0; }); };
  var toHex = function(c){ return '#' + c.map(function(v){ return ('0' + Math.round(Math.max(0, Math.min(255, v))).toString(16)).slice(-2); }).join('').toUpperCase(); };
  var mix = function(a, b, t){ return a.map(function(v, i){ return v + (b[i] - v) * t; }); };
  var lum = function(c){ c = c.map(function(v){ v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  var contrast = function(a, b){ var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  var fit = function(c, bg, min, to){ for (var t = 0; t <= 1; t += .02){ var m = mix(c, to, t); if (contrast(m, bg) >= min) return m; } return to; };
  var rgba = function(c, a){ return 'rgba(' + c.map(Math.round).join(',') + ',' + a + ')'; };
  function themeOf(){
    if (theme === 'custom') return { k:'custom', n:'Custom', c:store.get('uld.themeC') || '#2E7D26' };
    return THEMES.filter(function(x){ return x.k === theme; })[0] || THEMES[0];
  }
  function applyTheme(){
    var h = document.documentElement, t = themeOf();
    h.removeAttribute('data-theme');
    TVARS.forEach(function(v){ h.style.removeProperty(v); });
    if (t.k === 'green') return;                                 /* the default: tokens.css as designed */
    var b = hx(t.c), W = [255, 255, 255], K = [0, 0, 0], day = skin === 'day', panel = day ? W : hx('#161925');
    var btn = fit(b, W, 4.5, K), V = {};
    V['--btn-pri'] = toHex(btn); V['--btn-pri-ink'] = '#FFFFFF'; V['--btn-pri-glow'] = rgba(b, .35);
    V['--btn-pri-h'] = toHex(day ? mix(btn, K, .12) : mix(btn, W, .1)); V['--btn-pri-a'] = toHex(mix(btn, K, .22));
    if (day){
      V['--accent'] = toHex(btn); V['--accent-dim'] = toHex(mix(b, W, .9)); V['--accent-bg'] = rgba(b, .12); V['--hover'] = rgba(b, .07); V['--sel'] = rgba(b, .14);
      V['--btn-sec-bd'] = toHex(btn); V['--btn-sec-bg'] = toHex(mix(b, W, .94)); V['--btn-sec-h'] = toHex(mix(b, W, .88)); V['--btn-sec-ink'] = toHex(btn); V['--btn-ring'] = rgba(b, .38);
    } else {
      var ac = fit(b, panel, 4.5, W);
      V['--accent'] = toHex(ac); V['--accent-dim'] = toHex(mix(b, panel, .8)); V['--accent-bg'] = rgba(b, .16); V['--hover'] = rgba(b, .08); V['--sel'] = rgba(b, .18);
      V['--btn-sec-bd'] = toHex(mix(b, panel, .3)); V['--btn-sec-bg'] = rgba(b, .2); V['--btn-sec-h'] = rgba(b, .32); V['--btn-sec-ink'] = toHex(fit(mix(b, W, .5), panel, 4.5, W)); V['--btn-ring'] = rgba(ac, .45);
    }
    V['--pri-grad'] = t.g ? 'linear-gradient(160deg,' + t.g[0] + ',' + t.g[1] + ')' : toHex(btn);
    /* the two stops for surfaces that carry white text (primary buttons, table headers): each end darkened only as far
       as 4.5:1 needs, so a gradient theme stays a gradient there too; a solid theme gives two equal stops */
    V['--pri-g1'] = toHex(t.g ? fit(hx(t.g[0]), W, 3, K) : btn); V['--pri-g2'] = toHex(t.g ? fit(hx(t.g[1]), W, 3, K) : btn);   /* 3:1 (bold UI text) keeps the gradient visible */
    Object.keys(V).forEach(function(k){ h.style.setProperty(k, V[k]); });
  }
  var SIZES = [['xs', 'Extra small', .9], ['s', 'Small', .95], ['m', 'Default', 1], ['l', 'Large', 1.08], ['xl', 'Extra large', 1.16]];
  var theme = store.get('uld.theme') || 'green', fsz = store.get('uld.fs') || 'm';
  function applyPrefs(){
    var h = document.documentElement, z = (SIZES.filter(function(x){ return x[0] === fsz; })[0] || SIZES[2])[2];
    applyTheme();
    if (z === 1){ h.style.removeProperty('zoom'); h.style.removeProperty('--fz'); } else { h.style.zoom = z; h.style.setProperty('--fz', z); }
  }
  applyPrefs();

  /* ── badges in the nav ──────────────────────────────────────────── */
  var M = window.MOCK || {};
  var BADGE = {
    alerts: M.alerts ? M.alerts.filter(function(a){ return a.sev !== 'p3'; }).length : 0,
    reviews: M.reviews ? M.reviews.length : 0,
    approvals: M.approvals ? M.approvals.length : 0,
    insp:'·', wsh:'·'                     /* set once js/workshop.js has loaded (badges below) */
  };

  /* ── top bar ─────────────────────────────────────────────────────── */
  var HOME = '<button class="home hm" type="button" data-href="dashboard.html" title="Go to the Dashboard">Dashboard</button><span class="ar ar0">›</span> ';
  var crumb = (P.crumb || []).map(function(c, i, a){
    return i === a.length - 1 ? '<b>' + c + '</b>' : c + ' <span class="ar">›</span>';
  }).join(' ');
  var tb = document.createElement('header'); tb.className = 'topbar';
  tb.innerHTML =
    '<button class="burger" id="b-nav" type="button" aria-expanded="false" aria-controls="nav" title="Menu" aria-label="Open the menu">' +
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3 6h18M3 12h18M3 18h18"/></svg></button>' +
    /* mark: three stacked containers — a ULD stack, drawn, not a letter in a box */
    '<div class="brand"><span class="mark" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">' +
      '<path d="M4 15h16v5H4z"/><path d="M6 9h12v6"/><path d="M8 4h8v5"/></svg></span><div><div class="nm">ULD Control Console</div>' +
      '<div class="sub">Tracking · Inventory · Maintenance</div></div></div>' +
    /* the first crumb is the Dashboard, by name (it was "Home"); on the Dashboard itself the crumb is just its name (29 Oct 2026) */
    '<span class="crumb">' + (page === 'dashboard' ? '' : HOME) + crumb + '</span>' +
    '<span id="zones" class="seg" hidden></span>' +
    '<div class="sp"></div>' +
    '<div class="tcount" id="tcount"></div>' +
    '<label class="search" title="Search ULD, flight, alert · /">' + icon(ICONS.search, 13) +
      '<input id="q" type="search" placeholder="Search ULD, flight, alert…" autocomplete="off" aria-label="Search"><kbd>/</kbd></label>' +
    /* right side, one height (32px): page controls · alerts + day/night · time · you */
    (P.ctl ? '<div class="ctl">' + P.ctl + '</div>' : '') +
    '<div class="hico">' +
      '<button class="hib" id="b-bell" type="button" title="Alerts" aria-label="Alerts">' + icon(ICONS.bell, 16) +
        (BADGE.alerts ? '<span class="bdg">' + (BADGE.alerts > 99 ? '99+' : BADGE.alerts) + '</span>' : '') + '</button>' +
    '</div>' +
    '<div class="htime" title="Airport time">' +
      '<span class="clk"><b id="hdr-clock">--:--</b><small id="hdr-tz">--</small></span>' +
      '<span id="tz" role="group" aria-label="Time zone">' +
        '<button type="button" data-tz="IST" title="Indian Standard Time (UTC+5:30)">IST</button>' +
        '<button type="button" data-tz="UTC" title="Coordinated Universal Time">UTC</button></span></div>' +
    '<button class="hprof" id="b-prof" type="button" aria-expanded="false" title="' + SESSION.user + ' · ' + SESSION.scope + '">' +
      '<span class="av">' + SESSION.initials + '</span><span class="pw"><span class="pn">' + SESSION.user + '</span><span class="ps">' + (SESSION.viewAs ? 'Preview · ' + SESSION.viewAs : SESSION.scope.split(' · ')[0]) + '</span></span>' +
      '<svg class="dd" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>';

  var banner = document.createElement('div');
  var nav = document.createElement('nav'); nav.className = 'nav'; nav.id = 'nav'; nav.setAttribute('aria-label', 'Main menu');
  /* "View as role" shows only that role's menu (Menu Assignment) */
  var SEE = SESSION.viewAs && window.menuFor ? menuFor(SESSION.viewAs) : null;
  nav.innerHTML = NAV.map(function(s){
    if (s.off) return '';   /* inactive section (nav-config.js) */
    var its = s.items.filter(function(it){ return !it.off && (!SEE || SEE.indexOf(it.k) >= 0); });   /* off: hidden item */
    if (!its.length) return '';
    return '<div class="nv-sec">' + s.sec + '</div>' + its.map(function(it){
      var b = it.badge && BADGE[it.badge] ? '<span class="nb ' + (it.bcls || '') + '">' + BADGE[it.badge] + '</span>' : '';
      return '<button class="nv-i' + (it.k === page ? ' on' : '') + '" type="button" data-href="' + it.href + '" data-built="' + (it.built ? 1 : 0) +
        '" data-label="' + it.label + '" aria-label="' + it.label + '"' + (it.k === page ? ' aria-current="page"' : '') + '>' +
        icon(ICONS[it.ic]) + '<span>' + it.label + '</span>' + b + '</button>';
    }).join('');
  }).join('');

  app.insertBefore(banner, app.firstChild);
  app.insertBefore(tb, banner);
  document.body.appendChild(nav);
  SHELL.zones = $('zones');
  /* live breadcrumb: items are strings or {t, k}; k makes it a link back up */
  SHELL.crumb = function(items, onClick){
    var c = tb.querySelector('.crumb');
    c.innerHTML = (page === 'dashboard' ? '' : HOME) +
      items.map(function(it, i){
        var t = typeof it === 'string' ? it : it.t;
        if (i === items.length - 1) return '<b>' + t + '</b>';
        return (it.k ? '<button class="home" type="button" data-ck="' + it.k + '">' + t + '</button>' : t) + ' <span class="ar">›</span>';
      }).join(' ');
    c.onclick = function(e){
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.ck){ if (onClick) onClick(b.dataset.ck); }
      else location.href = root + 'dashboard.html';
    };
  };
  /* where "Back" goes on pages opened from many modules (ULD 360°, Register ULD):
     the module page you came from — with the item you had open — else the fallback.
     A hop between ULD 360° and Edit keeps the first origin. */
  SHELL.from = function(fbHref, fbLabel){
    var o = null, KEY = 'uld.from';
    try {
      var r = document.referrer && new URL(document.referrer);
      if (r && r.origin === location.origin && r.pathname.indexOf('/pages/') >= 0){
        var file = r.pathname.split('/pages/')[1];
        if (!/^(uld-detail|uld-register)\.html$/.test(file)){
          var lab = null; NAV.forEach(function(s){ s.items.forEach(function(i){ if (i.href === file) lab = i.label; }); });
          if (lab){ o = { href:root + file + r.search, label:lab }; sessionStorage.setItem(KEY, JSON.stringify(o)); }
        } else o = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      }
    } catch (e){}
    return o || { href:fbHref, label:fbLabel };
  };
  SHELL.counts = function(list){
    $('tcount').innerHTML = list.map(function(c){
      return '<div class="c"><span class="lbl">' + c.k + '</span><span class="v' + (c.cls ? ' ' + c.cls + 't' : '') + '">' + c.v + '</span></div>';
    }).join('');
  };

  /* ── "view as role" banner ──────────────────────────────────────── */
  function renderBanner(){
    if (SESSION.viewAs){
      banner.className = 'viewas';
      banner.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>' +
        'Viewing as ' + SESSION.viewAs + ' — preview only, signed in as Master Admin' +
        '<button class="rbtn" type="button" id="b-exitview">Exit preview</button>';
      $('b-exitview').onclick = function(){ SESSION.setViewAs(null); location.reload(); };   /* reload so the full menu comes back */
    } else { banner.className = ''; banner.innerHTML = ''; }
  }
  renderBanner();

  /* ── navigation ─────────────────────────────────────────────────── */
  var btn = $('b-nav');
  function setNav(on){
    nav.classList.toggle('open', on);
    btn.setAttribute('aria-expanded', String(on));
    btn.setAttribute('aria-label', on ? 'Close the menu' : 'Open the menu');
  }
  btn.addEventListener('click', function(){ setNav(!nav.classList.contains('open')); });
  document.addEventListener('mousedown', function(e){
    if (nav.classList.contains('open') && !nav.contains(e.target) && !btn.contains(e.target)) setNav(false);
  });
  var note = document.createElement('div'); note.className = 'navnote'; document.body.appendChild(note);
  var noteT = 0;
  function go(el){
    if (el.dataset.built === '1' || el.dataset.href === 'dashboard.html'){ location.href = root + el.dataset.href; return; }
    var r = el.getBoundingClientRect(), z = UI.zoom();   /* screen pixels → page pixels when a font size is set */
    note.textContent = el.dataset.label + ' — screen not built yet';
    note.style.left = (r.right / z + 10) + 'px'; note.style.top = ((r.top + r.height / 2) / z - 15) + 'px';
    note.classList.add('on'); clearTimeout(noteT);
    noteT = setTimeout(function(){ note.classList.remove('on'); }, 2200);
  }
  nav.addEventListener('click', function(e){ var b = e.target.closest('.nv-i'); if (b) go(b); });
  var homeB = tb.querySelector('.home'); if (homeB) homeB.addEventListener('click', function(){ location.href = root + 'dashboard.html'; });   /* none on the Dashboard itself */
  $('b-bell').addEventListener('click', function(){ go(nav.querySelector('[data-href="alerts.html"]')); });
  /* once the page has loaded the severity engine, the bell shows open Critical + High alerts */
  function badges(){
    if (!window.PRI || !M.alerts) return;
    var n = M.alerts.filter(function(a){ var p = PRI.evaluate(a.type, a.ctx, a.min, a.acked).p; return p === 'p1' || p === 'p2'; }).length;
    var bd = document.querySelector('#b-bell .bdg'); if (bd){ bd.textContent = n; bd.hidden = !n; }
    $('b-bell').title = n + ' open Critical and High alerts';
    if (window.VIS){
      var nb = nav.querySelector('.nv-i[data-href="vision-review.html"] .nb'), q = VIS.count();
      if (nb){ nb.textContent = q; nb.hidden = !q; }
    }
    if (window.WSH){
      var set = function(href, n, t){ var b = nav.querySelector('.nv-i[data-href="' + href + '"] .nb'); if (b){ b.textContent = n; b.hidden = !n; b.title = t; } };
      var ni = WSH.inspCount(), no = WSH.open().filter(function(w){ return WSH.sla(w).over; }).length;
      set('inspection.html', ni, ni + ' units to inspect');
      set('workshop.html', no, no + ' work orders over the repair SLA');
    }
  }
  window.addEventListener('load', badges);
  if (window.SHELL) window.SHELL.badges = badges; else window.SHELL_BADGES = badges;

  /* ── skin toggle ────────────────────────────────────────────────── */
  var MOON = '<path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/>', SUN = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>';
  /* charts and canvases repaint with the new colours */
  function repaint(){ if (window.Charts) Charts.rebuildAll(); SHELL.onSkin.forEach(function(f){ f(skin); }); }
  function setSkin(v){ skin = v; store.set('uld.skin', skin); applySkin(); applyTheme(); repaint(); }   /* the theme derives per skin */
  function toggleSkin(){ setSkin(skin === 'day' ? 'night' : 'day'); }

  /* ── clock + IST / UTC ──────────────────────────────────────────── */
  var tz = store.get('uld.tz') || 'IST';
  SHELL.tz = function(){ return tz; };
  function tick(){
    var d = new Date(Date.now() + (tz === 'IST' ? 330 * 60000 : 0));
    $('hdr-clock').textContent = [d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()].map(function(n){ return String(n).padStart(2, '0'); }).join(':');
    var day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()];
    $('hdr-tz').textContent = day;
    var ht = $('hdr-clock').closest('.htime'); if (ht) ht.title = 'Airport time · ' + day + ' · ' + tz;   /* the date lives in the tooltip; the bar shows hh:mm:ss */
  }
  function paintTz(){
    Array.prototype.forEach.call($('tz').children, function(b){ b.setAttribute('aria-pressed', String(b.dataset.tz === tz)); });
    tick();
  }
  $('tz').addEventListener('click', function(e){
    var b = e.target.closest('[data-tz]'); if (!b) return;
    tz = b.dataset.tz; store.set('uld.tz', tz); paintTz();
  });
  paintTz(); setInterval(tick, 1000);

  /* ── search ─────────────────────────────────────────────────────── */
  /* results are .sres rows (not .sr — that is the screen-reader-only class in worklist.css, which hid them on half the pages) */
  var q = $('q');
  var cmp = function(x){ return (x || '').replace(/[^A-Z0-9]/gi, '').toUpperCase(); };
  /* OCR look-alikes: O/Q/D↔0 · I/L↔1 · S↔5 · B↔8 · Z↔2 · G↔6 */
  var LOOK = { O:'0', Q:'0', D:'0', I:'1', L:'1', S:'5', B:'8', Z:'2', G:'6' };
  var ocr = function(s){ return s.replace(/[OQDILSBZG]/g, function(c){ return LOOK[c]; }); };
  /* fewest edits to turn p into some part of t */
  function near(p, t){
    var n = p.length, prev = [], cur, j, best = n;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (var i = 0; i < t.length; i++){
      cur = [0];
      for (j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (p[j - 1] === t[i] ? 0 : 1));
      if (cur[n] < best) best = cur[n]; prev = cur;
    }
    return best;
  }
  var SI = { uld:ICONS.box, flight:ICONS.plane, wo:ICONS.wrench, al:ICONS.alert, ap:ICONS.stamp, tr:ICONS.transfer, au:ICONS.audit, owner:ICONS.owner, zone:ICONS.map };
  function row(k, attr, id, meta, right){
    return '<button type="button" class="sres" ' + attr + '><i class="si">' + icon(SI[k], 14) + '</i><b>' + R.esc(id) + '</b><span>' + meta + '</span>' + (right || '') + '</button>';
  }
  var stag = function(t){ return '<em class="stag">' + R.esc(t) + '</em>'; };
  function uldRow(u){
    return row('uld', 'data-id="' + u.id + '"', R.uldId(u.id), R.esc(R.zoneName(u.zone) + (u.zone === 'FLT' ? (u.flight ? ' · ' + u.flight : '') : ' · ' + R.opsName(u.ops))), R.serv(u.serv));   /* in the air the zone already says it */
  }
  function flightRow(f){
    return row('flight', 'data-flight="' + f.no + '"', f.no, (f.dir === 'D' ? 'BOM → ' + f.port + ' · STD in ' : f.port + ' → BOM · STA in ') + R.mins(f.t) + ' · Bay ' + f.bay, stag(f.ulds.length + ' ULDs'));
  }
  /* records by their IDs: work orders, alerts, approvals, transfers, audits */
  function records(){
    var out = [];
    (M.workOrders || []).forEach(function(w){ out.push(['wo', w.id, 'workshop.html?wo=' + w.id, w.defect + ' · ' + w.stage, 'Work order']); });
    (M.alerts || []).forEach(function(a){ out.push(['al', a.id, 'alerts.html?id=' + a.id, a.type + (a.uld ? ' · ' + R.uldId(a.uld) : ''), 'Alert']); });
    (M.approvals || []).forEach(function(a){ out.push(['ap', a.id, 'admin/approvals.html?id=' + a.id, a.kind + (a.uld ? ' · ' + R.uldId(a.uld) : ''), 'Approval']); });
    (M.transfers || []).forEach(function(t){ out.push(['tr', t.id, 'transfers.html?id=' + t.id, t.from + ' → ' + t.to + ' · ' + t.status, 'Transfer', t.luc]); });
    (M.auditSessions || []).forEach(function(a){ out.push(['au', a.id, 'audit-session.html?id=' + a.id, R.zoneName(a.zone) + ' · ' + a.status, 'Audit']); });
    return window.navOff ? out.filter(function(r){ return !navOff(r[2]); }) : out;   /* not records that open a page hidden from the menu */
  }
  var recRow = function(r){ return row(r[0], 'data-go="' + R.esc(r[2]) + '"', r[1], R.esc(r[3]), stag(r[4])); };
  var sec = function(t, n, body){ return '<div class="ph"><span>' + t + '</span>' + (n != null ? '<span>' + n + '</span>' : '') + '</div>' + body; };

  function doSearch(){
    var raw = q.value.trim(), v = cmp(raw);
    if (v.length < 2){ UI.closePop(); return; }
    var all = (M.ulds || []).filter(function(u){ return u.id.indexOf(v) >= 0; });
    var hits = all.slice(0, 8);
    var fl = (M.flights || []).filter(function(f){ return cmp(f.no).indexOf(v) >= 0; }).slice(0, 4);
    var REC = [];
    if (/^(WO|AL|AP|TR|AU|LUC)/.test(v) || /^\d{3,}$/.test(v))
      REC = records().filter(function(r){ return cmp(r[1]).indexOf(v) >= 0 || cmp(r[5]).indexOf(v) >= 0; }).slice(0, 6);
    /* owners and zones by name or code: open the Registry filtered to them */
    var lw = raw.toLowerCase(), NM = [];
    if (raw.length >= 2){
      (M.owners || []).forEach(function(o){ if (o.name.toLowerCase().indexOf(lw) >= 0 || o.code === v)
        NM.push(row('owner', 'data-go="uld-list.html?owner=' + o.code + '"', o.code, R.esc(o.name) + ' · owner', stag((M.ulds || []).filter(function(u){ return u.owner === o.code; }).length + ' ULDs'))); });
      (M.zones || []).forEach(function(z){ if (z.name.toLowerCase().indexOf(lw) >= 0 || z.short.toLowerCase().indexOf(lw) >= 0 || cmp(z.id) === v)
        NM.push(row('zone', 'data-go="uld-list.html?zone=' + z.id + '"', z.short, R.esc(z.name), stag((M.ulds || []).filter(function(u){ return u.zone === z.id; }).length + ' ULDs'))); });
      NM = NM.slice(0, 4);
    }
    var parts = [];
    if (REC.length) parts.push(sec('Records', REC.length, REC.map(recRow).join('')));
    if (fl.length) parts.push(sec('Flights', fl.length, fl.map(flightRow).join('')));
    if (hits.length) parts.push(sec('ULDs', all.length, hits.map(uldRow).join('') +
      (all.length > hits.length ? '<button type="button" class="sall" data-go="uld-list.html?q=' + encodeURIComponent(raw) + '">See all ' + all.length + ' in the ULD Registry →</button>' : '')));
    if (NM.length) parts.push(sec('Owners & zones', null, NM.join('')));
    if (!parts.length) parts.push(suggest(raw, v));
    UI.pop(q.closest('.search'), parts.join('<div class="psep"></div>'), function(b){
      if (b.dataset.fill){ q.value = b.dataset.fill; q.focus(); doSearch(); return; }
      UI.closePop();
      if (b.dataset.go){ location.href = root + b.dataset.go; return; }
      if (b.dataset.flight){
        if (page === 'flights' && SHELL.openFlight) return SHELL.openFlight(b.dataset.flight);
        location.href = root + 'flights.html?no=' + encodeURIComponent(b.dataset.flight); return;
      }
      location.href = root + 'uld-detail.html?id=' + encodeURIComponent(b.dataset.id);
    }).classList.add('srch');
    pop_w();
  }
  /* nothing matched: the closest IDs (OCR look-alikes first, then one or two typing slips), else real examples to try */
  function suggest(raw, v){
    var POOL = [], ov = ocr(v), tol = v.length <= 4 ? 1 : 2;
    if (v.length >= 3){
      (M.ulds || []).forEach(function(u){ POOL.push({ key:u.id, html:function(){ return uldRow(u); } }); });
      (M.flights || []).forEach(function(f){ POOL.push({ key:cmp(f.no), html:function(){ return flightRow(f); } }); });
      records().forEach(function(r){ POOL.push({ key:cmp(r[1]), html:function(){ return recRow(r); } }); });
      POOL.forEach(function(p){ p.d = ocr(p.key).indexOf(ov) >= 0 ? 0 : near(v, p.key); });
      var best = Math.min.apply(null, POOL.map(function(p){ return p.d; }).concat(tol + 1));   /* only the closest tier — one slip beats two */
      POOL = POOL.filter(function(p){ return p.d === best; }).sort(function(a, b){ return a.key < b.key ? -1 : 1; }).slice(0, 6);
    }
    var head = '<div class="sempty">No match for <b>“' + R.esc(raw) + '”</b></div>';
    if (POOL.length) return head + sec('Did you mean', null, POOL.map(function(p){ return p.html(); }).join(''));
    var ex = [(M.ulds || [])[0] && R.uldId(M.ulds[0].id), (M.flights || [])[0] && M.flights[0].no, (M.workOrders || [])[0] && M.workOrders[0].id,
              (M.alerts || [])[0] && M.alerts[0].id, (M.owners || [])[0] && M.owners[0].name, (M.zones || [])[0] && M.zones[0].short].filter(Boolean);
    return head + sec('Try', null, '<div class="stry">' + ex.map(function(x){ return '<button type="button" data-fill="' + R.esc(x) + '">' + R.esc(x) + '</button>'; }).join('') + '</div>');
  }
  /* search results: 480 px wide, starting under the search box (re-placed after widening) */
  function pop_w(){ var p = document.querySelector('.pop.srch'); if (!p) return;
    var z = UI.zoom(), r = q.closest('.search').getBoundingClientRect();
    p.style.left = Math.max(8, Math.min(window.innerWidth / z - p.offsetWidth - 8, r.left / z)) + 'px'; }
  q.addEventListener('input', doSearch);
  q.addEventListener('focus', doSearch);
  /* ↑ ↓ move through the results · Enter opens the highlighted one (or the first) */
  q.addEventListener('keydown', function(e){
    var p = document.querySelector('.pop.srch'); if (!p) return;
    var bs = [].slice.call(p.querySelectorAll('button')), i = bs.indexOf(p.querySelector('button.act'));
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){
      e.preventDefault(); if (!bs.length) return;
      i = e.key === 'ArrowDown' ? (i + 1) % bs.length : (i <= 0 ? bs.length - 1 : i - 1);
      bs.forEach(function(b, k){ b.classList.toggle('act', k === i); }); bs[i].scrollIntoView({ block:'nearest' });
    } else if (e.key === 'Enter'){
      var b = bs[i] || p.querySelector('.sres'); if (b){ e.preventDefault(); b.click(); }
    }
  });

  /* ── profile menu: who you are · language · display preferences · approvals · view as role · session ── */
  var VIEWAS_OPEN = false;
  function profileMenu(){
    var ic = function(d){ return '<span class="pi">' + icon(d, 15) + '</span>'; };
    var curSize = (SIZES.filter(function(x){ return x[0] === fsz; })[0] || SIZES[2]);
    var sw = function(x){ var on = theme === x.k;
      return '<button type="button" class="ptb' + (on ? ' on' : '') + '" data-theme="' + x.k + '" role="radio" aria-checked="' + on + '" title="' + x.n + (x.k === 'green' ? ' (default)' : '') + '">' +
        '<i style="background:' + (x.g ? 'linear-gradient(180deg,' + x.g[0] + ',' + x.g[1] + ')' : x.c) + '">' + (on ? icon('<path d="M20 6L9 17l-5-5"/>', 14) : '') + '</i></button>'; };
    return '<div class="pmh"><span class="av">' + SESSION.initials + '</span><div><b>' + SESSION.user + '</b><span>' + SESSION.scope + '</span></div></div>' +
      '<div class="pms prow2"><span class="plbl">Language</span><label class="ufs psel"><select id="pf-lang" aria-label="Language"><option value="en" selected>English</option><option value="hi" disabled>हिन्दी — not in the prototype</option></select></label></div>' +
      '<div class="pms pdisp"><div class="pdh">Display preferences</div>' +
        '<div class="pfh"><span>Font size</span><b>' + curSize[1] + '</b></div>' +
        '<div class="pfs" role="radiogroup" aria-label="Font size">' + SIZES.map(function(x, i){
          return '<button type="button" class="pfo' + (fsz === x[0] ? ' on' : '') + '" data-fs="' + x[0] + '" role="radio" aria-checked="' + (fsz === x[0]) + '" title="' + x[1] + '"><span style="font-size:' + (12 + i * 2.5) + 'px">Aa</span></button>'; }).join('') + '</div>' +
        '<div class="pfl">' + SIZES.map(function(x){ return '<span class="' + (fsz === x[0] ? 'on' : '') + '">' + x[1] + '</span>'; }).join('') + '</div>' +
        '<div class="pfh"><span>Theme colour</span><b>' + themeOf().n + '</b></div>' +
        '<div class="pthg"><span class="pthl">Solid</span><div class="pth" role="radiogroup" aria-label="Solid colours">' + THEMES.filter(function(x){ return !x.g; }).map(sw).join('') + '</div></div>' +
        '<div class="pthg"><span class="pthl">Gradient</span><div class="pth" role="radiogroup" aria-label="Gradient colours">' + THEMES.filter(function(x){ return x.g; }).map(sw).join('') +
          '<label class="ptb pcus' + (theme === 'custom' ? ' on' : '') + '" title="Custom colour"><i style="' + (theme === 'custom' ? 'background:' + themeOf().c : '') + '">' +
            (theme === 'custom' ? icon('<path d="M20 6L9 17l-5-5"/>', 14) : icon('<path d="M12 5v14M5 12h14"/>', 14)) + '</i>' +
            '<input type="color" id="pf-color" value="' + (store.get('uld.themeC') || '#2E7D26') + '" aria-label="Pick a custom colour"></label></div></div>' +
        (theme === 'custom' ? '<div class="pcusv"><span>Custom colour</span><b>' + themeOf().c.toUpperCase() + '</b></div>' : '') +
        '<div class="pfh"><span>Appearance</span><i class="pkey">Press <kbd>D</kbd></i></div>' +
        '<div class="pap" role="radiogroup" aria-label="Appearance">' +
          '<button type="button" data-skin="day" role="radio" aria-checked="' + (skin === 'day') + '" class="' + (skin === 'day' ? 'on' : '') + '">' + icon(SUN, 15) + 'Light</button>' +
          '<button type="button" data-skin="night" role="radio" aria-checked="' + (skin !== 'day') + '" class="' + (skin !== 'day' ? 'on' : '') + '">' + icon(MOON, 15) + 'Dark</button></div>' +
      '</div>' +
      '<div class="pms">' +
        '<button type="button" class="pmi" data-a="approvals">' + ic(ICONS.stamp) + '<span class="pl">Approvals</span>' + (BADGE.approvals ? '<span class="pc">' + BADGE.approvals + '</span>' : '') + '</button>' +
        '<button type="button" class="pmi" data-a="viewas" aria-expanded="' + VIEWAS_OPEN + '">' + ic(ICONS.eye) + '<span class="pl">View as role' + (SESSION.viewAs ? ' · <b>' + SESSION.viewAs + '</b>' : '') + '</span><span class="pchev">' + icon('<path d="M9 18l6-6-6-6"/>', 14) + '</span></button>' +
        (VIEWAS_OPEN ? (SESSION.viewAs ? '<button type="button" class="pmi pexit" data-a="exit"><span class="pl">Exit preview · ' + SESSION.viewAs + '</span></button>' : '') +
          '<div class="prg">' + ROLES.map(function(r){ return '<button type="button" class="prb' + (SESSION.viewAs === r ? ' on' : '') + '" data-role="' + r + '"' + (SESSION.viewAs === r ? ' aria-current="true"' : '') + ' title="Preview as ' + r + '">' + r + '</button>'; }).join('') + '</div>' : '') +
        '<button type="button" class="pmi" data-a="reset">' + ic(ICONS.history) + '<span class="pl">Reset prototype data</span></button>' +
      '</div>' +
      '<div class="pms pfoot"><button type="button" class="pout2" data-a="out">' + icon('<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>', 16) + 'Sign out</button></div>';
  }
  $('b-prof').addEventListener('click', function(){
    if (UI.isPopFor(this)){ UI.closePop(); return; }
    var me = this, pp;
    var place = function(){ var r0 = me.getBoundingClientRect(), z = UI.zoom();
      pp.style.top = (r0.bottom / z + 6) + 'px';
      pp.style.left = Math.max(8, Math.min(window.innerWidth / z - pp.offsetWidth - 8, r0.right / z - pp.offsetWidth)) + 'px'; };
    var redraw = function(){ var st = pp.scrollTop; pp.innerHTML = profileMenu(); pp.scrollTop = st; place(); };
    pp = UI.pop(this, profileMenu(), function(b){
      /* preferences change in place and the menu stays open */
      if (b.dataset.fs){ fsz = b.dataset.fs; store.set('uld.fs', fsz); applyPrefs(); repaint(); return redraw(); }
      if (b.dataset.theme){ theme = b.dataset.theme; store.set('uld.theme', theme); applyPrefs(); repaint(); return redraw(); }
      if (b.dataset.skin){ setSkin(b.dataset.skin); return redraw(); }
      if (b.dataset.a === 'viewas'){ VIEWAS_OPEN = !VIEWAS_OPEN; return redraw(); }
      UI.closePop();
      if (b.dataset.role){ SESSION.setViewAs(b.dataset.role); location.reload(); }   /* reload so the menu shows only what this role sees */
      else if (b.dataset.a === 'exit'){ SESSION.setViewAs(null); location.reload(); }
      else if (b.dataset.a === 'reset'){ if (M.resetSession) M.resetSession(); location.reload(); }
      else if (b.dataset.a === 'approvals') location.href = root + 'admin/approvals.html';   /* works while Administration is hidden from the menu */
      else if (b.dataset.a === 'out') UI.toast('Prototype', 'Sign-out is not part of the static prototype.');
    });
    pp.classList.add('pmenu');
    /* custom colour: live preview while dragging, kept on change */
    pp.addEventListener('input', function(e){ if (e.target.id !== 'pf-color') return; theme = 'custom'; store.set('uld.themeC', e.target.value); applyTheme(); });
    pp.addEventListener('change', function(e){ if (e.target.id === 'pf-color'){ theme = 'custom'; store.set('uld.theme', 'custom'); store.set('uld.themeC', e.target.value); applyTheme(); repaint(); redraw(); } });
    pp.addEventListener('change', function(e){ if (e.target.id === 'pf-lang' && e.target.value !== 'en'){ e.target.value = 'en'; UI.toast('Language', 'Only English is in the prototype.'); } });
    place();
  });

  /* ── keyboard ───────────────────────────────────────────────────── */
  document.addEventListener('keydown', function(e){
    var typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (e.key === 'Escape'){ setNav(false); if (typing) q.blur(); }
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '/'){ e.preventDefault(); q.focus(); }
    if (e.key === 'd' || e.key === 'D') toggleSkin();
  });
})();
