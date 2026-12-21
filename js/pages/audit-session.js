/* Inventory Audit — count a zone, or the whole airport, and compare it with
   the record (FR-048). Same two steps as the other worklists:
     1. Overview — "Start next audit", + New audit · + Airport-wide audit,
        tiles (open · in progress · due today · zones with differences ·
        completed 7 days), session cards with their progress, and suggested
        zones from Reconciliation.
     2. One session — scan / type an ID or tick the list; cameras count the
        units they read in the zone while the session runs (marked as camera,
        with the still as evidence). Units found here that the record puts
        elsewhere, and IDs not in the registry, are caught as you go (left);
        progress and Finish audit (right). An airport-wide session adds a
        zone table — progress per zone, pick the zone you are counting.
   Every count keeps its evidence: how (camera still · scan · tick · ramp
   app), who, when, where and the direction the camera saw.
   Finishing reconciles the record: counted units clear Not seen / Missing,
   extras are moved here in the record, anything not found goes to Approvals
   as an inventory adjustment, and the zone's mismatch alert closes when the
   count matches. Nothing in the record changes before Finish. FR-041–048 ·
   BR-006 · BR-011 · AC-007
   Session shape (shared with js/mobile.js): { id, zone, status, why, by,
   planned, started, finished, counted:{ uldId:{ at, how, by, zone, cam,
   still, conf, dir } }, extra:[{ id, was, at, zone }], log, result, handed,
   scope:'airport' + zones:[…] for airport-wide (zone:'ALL'), camAssist }. */
(function(){
  var M = window.MOCK, $ = function(id){ return document.getElementById(id); };
  var P = new URLSearchParams(location.search);
  var ME = (window.SESSION && SESSION.user) || 'Master Admin';
  var ST = { mode:'list', f:'open', q:'', id:null, show:'todo', scan:'', az:null, how:'all' };
  var HR = 3600e3, NOW = Date.now(), AIR = 'ALL';

  function byId(id){ return M.ulds.filter(function(u){ return u.id === id; })[0]; }
  function norm(s){ return (s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function hsh(s, n){ var x = 7; for (var i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) % 100003; return x % n; }
  /* what the record says is in the zone (units that arrived without a message are not expected) */
  function expected(z){ return M.ulds.filter(function(u){ return u.zone === z && u.recon !== 'Unexpected' && u.ops !== 'Retired'; }); }
  function S(id){ return M.auditSessions.filter(function(s){ return s.id === id; })[0]; }
  /* airport-wide = every zone on the ground, one session */
  function isAir(s){ return s.scope === 'airport'; }
  function zonesOf(s){ return isAir(s) ? (s.zones || M.zones.map(function(z){ return z.id; })) : [s.zone]; }
  function scopeName(s){ return isAir(s) ? 'Airport-wide' : R.zoneName(s.zone); }
  function expAll(s){ return zonesOf(s).reduce(function(a, z){ return a.concat(expected(z)); }, []); }
  function extraIds(s){ var o = {}; s.extra.forEach(function(e){ o[e.id] = 1; }); return o; }
  /* the zone being counted now: the session's zone, or the one picked in the zone table */
  function curZone(s){ return isAir(s) ? (zonesOf(s).indexOf(ST.az) >= 0 ? ST.az : zonesOf(s)[0]) : s.zone; }

  /* ── cameras ───────────────────────────────────────────────────────
     A camera counts a unit when it reads its ID in the zone during the
     session. Not every unit is readable (stacked, label turned away), units
     nobody has seen since the check are exactly what a person must look for,
     and a zone with a camera out is on manual capture. */
  function manualZ(){ var z = {}; M.alerts.forEach(function(a){ if (a.type === 'Camera / sensor outage') z[a.zone] = 1; }); return z; }
  function camSees(u){ return u.src === 'CAM' && u.recon !== 'Not seen' && u.flags.indexOf('Missing') < 0 && hsh(u.id + 'vis', 10) < 7; }
  function camOf(z, id){ var c = (M.zoneById[z] || {}).cams || 4; return 'CAM-' + z + '-' + String(1 + hsh(z + id, Math.min(12, c))).padStart(2, '0'); }
  function camCount(u, z, at){
    var dir = hsh(u.id + 'dir', 3) ? 'static' : 'in';
    return { at:at, how:'camera', by:'Camera', zone:z, cam:camOf(z, u.id), still:'STL-' + z.replace(/[^A-Z0-9]/g, '').slice(0, 4) + '-' + (100000 + hsh(u.id + at, 899999)), conf:Math.round((u.conf || 93) * 10) / 10, dir:dir };
  }
  /* one pass: up to `max` more units the cameras have read (per zone) — the session's counts only, never the record */
  function camSweep(s, max){
    if (!s || s.status !== 'In progress' || s.camAssist === false) return [];
    var ext = extraIds(s), man = manualZ(), got = [];
    zonesOf(s).forEach(function(z){
      if (man[z]) return;
      expected(z).filter(function(u){ return !s.counted[u.id] && !ext[u.id] && !(s.camNo || {})[u.id] && camSees(u); })
        .sort(function(a, b){ return hsh(a.id + s.id, 997) - hsh(b.id + s.id, 997); }).slice(0, max)
        .forEach(function(u){ s.counted[u.id] = camCount(u, z, Date.now()); got.push(u); });
    });
    if (got.length){
      var last = s.log[s.log.length - 1];
      if (last && last.cam && Date.now() - last.at < 2 * 60000){ last.n += got.length; last.at = Date.now(); last.what = 'Cameras counted ' + last.n + ' units'; }
      else s.log.push({ at:Date.now(), what:'Cameras counted ' + got.length + ' unit' + (got.length > 1 ? 's' : ''), who:'Cameras', cam:1, n:got.length });
      M.save();
    }
    return got;
  }

  /* seed once per session: one count under way, two due today, two done,
     and an airport-wide count (one planned, one done last week) */
  if (!M.auditSessions){
    var mm = M.alerts.filter(function(a){ return a.type === 'Inventory mismatch'; })[0];
    var gapZ = (mm && mm.zone) || (M.recon && M.recon.zone && M.recon.zone.z.id) || 'CT-STG';
    var E = expected(gapZ), cnt = {};
    E.filter(function(u){ return u.recon !== 'Not seen'; }).slice(0, Math.round(E.length * .62)).forEach(function(u, i){
      var at = NOW - (25 - i * .2) * 60000;
      cnt[u.id] = camSees(u) && i % 3 ? camCount(u, gapZ, at) : { at:at, how:i % 4 ? 'scan' : 'tap', by:'R. Menon', zone:gapZ, dir:'static' }; });
    M.auditSessions = [
      { id:'AU-2207', zone:gapZ, status:'In progress', why:'Inventory mismatch after the ' + (M.recon ? M.recon.at : '') + ' check', by:'R. Menon', planned:NOW - 40 * 60000, started:NOW - 26 * 60000, counted:cnt, extra:[], log:[], camAssist:true },
      { id:'AU-2209', zone:'T1-BBA', status:'Planned', why:'Weekly count', by:'S. Iyer', planned:NOW + 2.5 * HR, counted:{}, extra:[], log:[] },
      { id:'AU-2210', zone:'APR-W', status:'Planned', why:'Weekly count', by:'A. Khan', planned:NOW + 5 * HR, counted:{}, extra:[], log:[] },
      { id:'AU-2198', zone:'T2-STG', status:'Completed', why:'Weekly count', by:'S. Iyer', planned:NOW - 27 * HR, started:NOW - 26 * HR, finished:NOW - 25.4 * HR, counted:{}, extra:[], log:[],
        result:{ expected:39, counted:38, cam:29, found:0, extra:1, notFound:1, adj:'AP-3360' } },
      { id:'AU-2191', zone:'CG-IN', status:'Completed', why:'Inventory mismatch', by:'R. Menon', planned:NOW - 52 * HR, started:NOW - 51 * HR, finished:NOW - 50.6 * HR, counted:{}, extra:[], log:[],
        result:{ expected:6, counted:6, cam:5, found:1, extra:0, notFound:0 } }
    ];
  }
  /* airport-wide examples, also added to sessions saved before they existed */
  if (!S('AU-2185')){
    var byZ = M.zones.map(function(z, i){ var n = expected(z.id).length, nf = i === 9 ? 2 : i === 3 || i === 11 ? 1 : 0;
      return { z:z.id, expected:n, counted:n - nf, cam:Math.round((n - nf) * (.78 + hsh(z.id, 15) / 100)), extra:i === 4 || i === 10 ? 1 : 0, notFound:nf }; });
    var sum = function(k){ return byZ.reduce(function(a, r){ return a + r[k]; }, 0); };
    M.auditSessions.push(
      { id:'AU-2212', zone:AIR, scope:'airport', zones:M.zones.map(function(z){ return z.id; }), status:'Planned', why:'Monthly airport-wide count', by:'F. Shaikh', planned:NOW + 3.5 * HR, counted:{}, extra:[], log:[], camAssist:true },
      { id:'AU-2185', zone:AIR, scope:'airport', zones:M.zones.map(function(z){ return z.id; }), status:'Completed', why:'Monthly airport-wide count', by:'F. Shaikh', planned:NOW - 6.2 * 24 * HR, started:NOW - 6.2 * 24 * HR, finished:NOW - 6 * 24 * HR, counted:{}, extra:[], log:[],
        result:{ expected:sum('expected'), counted:sum('counted'), cam:sum('cam'), found:3, extra:sum('extra'), notFound:sum('notFound'), adj:'AP-3342', byZone:byZ } });
  }

  /* ── session maths ──────────────────────────────────────────────── */
  function camN(s, E){ return E.filter(function(u){ var c = s.counted[u.id]; return c && c.how === 'camera'; }).length; }
  function stats(s){
    if (s.status === 'Completed' && s.result) return { E:[], n:s.result.expected, c:s.result.counted, cam:s.result.cam || 0, left:0, extra:s.result.extra, nf:s.result.notFound };
    var E = expAll(s), ext = extraIds(s), c = E.filter(function(u){ return s.counted[u.id]; }).length;
    var left = E.filter(function(u){ return !s.counted[u.id] && !ext[u.id]; }).length;   /* airport-wide: a unit found in another zone is not missing */
    return { E:E, n:E.length, c:c, cam:camN(s, E), left:left, extra:s.extra.length, nf:0 };
  }
  /* progress of one zone inside an airport-wide session */
  function zstats(s, z){
    var E = expected(z), ext = extraIds(s), c = E.filter(function(u){ return s.counted[u.id]; }).length;
    return { z:z, E:E, n:E.length, c:c, cam:camN(s, E), left:E.filter(function(u){ return !s.counted[u.id] && !ext[u.id]; }).length, extra:s.extra.filter(function(e){ return (e.zone || s.zone) === z; }).length };
  }
  function due(s){ return s.planned - Date.now(); }
  function whenLabel(s){
    if (s.status === 'Completed') return 'Done ' + R.ago((Date.now() - s.finished) / 60000);
    if (s.status === 'In progress') return 'Counting · ' + R.ago((Date.now() - s.started) / 60000).replace(' ago', '');
    var d = Math.round(due(s) / 60000); return d < 0 ? 'Overdue ' + R.mins(-d) : 'Due in ' + R.mins(d);
  }
  /* zones Reconciliation says are off, with no zone audit planned or running
     (an airport-wide count is a periodic sweep; a zone with differences still gets its own) */
  function suggested(){
    var busy = {}; M.auditSessions.forEach(function(s){ if (s.status !== 'Completed' && !isAir(s)) busy[s.zone] = 1; });
    var n = {}; M.ulds.forEach(function(u){ if ((u.recon || u.flags.indexOf('Misplaced') >= 0) && u.zone !== 'FLT') n[u.zone] = (n[u.zone] || 0) + 1; });
    return Object.keys(n).filter(function(z){ return !busy[z]; }).map(function(z){ return { zone:z, n:n[z] }; }).sort(function(a, b){ return b.n - a.n; });
  }

  /* ── step 1 · overview ──────────────────────────────────────────── */
  var FILT = {
    open:{ label:'Open audits', fn:function(s){ return s.status !== 'Completed'; } },
    prog:{ label:'Audits in progress', fn:function(s){ return s.status === 'In progress'; } },
    today:{ label:'Audits due today', fn:function(s){ return s.status === 'Planned' && due(s) < 24 * HR; } },
    done:{ label:'Audits completed in 7 days', fn:function(s){ return s.status === 'Completed' && Date.now() - s.finished < 7 * 24 * HR; } }
  };
  /* sessions (and suggested zones) left by the search — the tiles count inside these */
  function scoped(){ var q = norm(ST.q); return M.auditSessions.filter(function(s){ return !q || norm(s.id + (isAir(s) ? 'Airport-wide all zones' : s.zone + R.zoneName(s.zone)) + s.by + s.why).indexOf(q) >= 0; }); }
  function gapList(){ var q = norm(ST.q); return suggested().filter(function(g){ return !q || norm(g.zone + R.zoneName(g.zone) + ((M.zoneById[g.zone] || {}).name || '')).indexOf(q) >= 0; }); }
  /* the list view lives in the URL (?f= ?q=), so Back and reload return to it */
  function listURL(){
    var p = new URLSearchParams(); if (ST.f !== 'open') p.set('f', ST.f); if (ST.q) p.set('q', ST.q);
    var qs = p.toString(); return location.pathname + (qs ? '?' + qs : '');
  }
  function readQ(Q){ ST.f = FILT[Q.get('f')] || Q.get('f') === 'gaps' ? Q.get('f') : 'open'; ST.q = Q.get('q') || ''; }
  function list(){
    return ST.f === 'gaps' ? [] : scoped().filter(FILT[ST.f].fn)
      .sort(function(a, b){ var r = { 'In progress':0, Planned:1, Completed:2 }; return r[a.status] - r[b.status] || (a.status === 'Completed' ? b.finished - a.finished : a.planned - b.planned); });
  }
  function renderOverview(){
    var A = M.auditSessions, first = A.filter(FILT.prog.fn)[0] || A.filter(FILT.today.fn).sort(function(a, b){ return a.planned - b.planned; })[0];
    $('ov').innerHTML = '<header class="iov-h"><div><h2 id="h-ov">Inventory Audit</h2><p class="vq-sub">Count a zone or the whole airport and compare it with the record — cameras count what they can read, finishing fixes the record, and anything not found goes to Approvals</p></div>' +
        '<button type="button" class="abtn anew" data-new="1">+ New audit</button>' +
        '<button type="button" class="abtn anew" data-new="' + AIR + '">+ Airport-wide audit</button>' +
        (first ? '<button type="button" class="abtn prim istart" data-open="' + first.id + '" title="' + R.esc(String(R.esc(scopeName(first)) + ' · ' + whenLabel(first)).replace(/<[^>]+>/g, '')) + '"><span>' + (first.status === 'In progress' ? 'Continue counting →' : 'Start next audit →') + '</span></button>' : '') + '</header>' +
      '<div class="iov-k" id="au-k">' + tiles() + '</div>' +
      '<div class="iov-bar"><span class="au-hint" id="au-hint">' + hint() + '</span><span class="sp"></span>' +
        '<label class="wsrch"><input id="au-q" type="search" placeholder="Audit, zone or person" aria-label="Find an audit" autocomplete="off" value="' + R.esc(ST.q) + '"></label></div>' +
      '<div class="iov-t" id="au-body">' + (ST.f === 'gaps' ? gaps(gapList()) : cards(list())) + '</div>';
  }
  function hint(){
    return '<span class="ihint">' + (ST.f === 'gaps' ? '<b>' + gapList().length + '</b> zones Reconciliation flags with no audit planned' : '<b>' + list().length + '</b> ' + FILT[ST.f].label.toLowerCase()) + '</span>' +
      (ST.f !== 'open' ? '<button type="button" class="lnk" data-f="open">Show open audits</button>' : '');
  }
  function tiles(){
    var A = scoped(), prog = A.filter(FILT.prog.fn), today = A.filter(FILT.today.fn), done = A.filter(FILT.done.fn), sug = gapList();
    var nf = done.reduce(function(n, s){ return n + (s.result ? s.result.notFound : 0); }, 0), fd = done.reduce(function(n, s){ return n + (s.result ? s.result.found : 0); }, 0);
    today.sort(function(a, b){ return a.planned - b.planned; });
    var tile = function(k, label, n, s, ck, red){
      return '<button type="button" class="itile' + (ck ? ' c-' + ck : ' all') + (ST.f === k ? ' on' : '') + '" data-f="' + k + '" aria-pressed="' + (ST.f === k) + '">' +
        '<span class="tl">' + label + '</span><b>' + n + '</b><span class="ts' + (red ? ' p1' : '') + '">' + s + '</span></button>';
    };
    return tile('open', 'Open audits', A.filter(FILT.open.fn).length, prog.length + ' counting · ' + A.filter(function(s){ return s.status === 'Planned'; }).length + ' planned') +
        tile('prog', 'In progress', prog.length, prog.length ? prog.map(function(s){ var x = stats(s); return x.c + ' of ' + x.n; }).join(' · ') + ' counted' : 'none', 'review') +
        tile('today', 'Due today', today.length, today.length ? 'next ' + whenLabel(today[0]).toLowerCase() : 'none', 'missing') +
        tile('gaps', 'Zones with differences', sug.length, sug.length ? 'no audit planned yet' : 'all covered', 'damage', sug.length) +
        tile('done', 'Completed 7 days', done.length, fd + ' found · ' + nf + ' not found', 'insp');
  }
  function cards(L){
    if (!L.length) return ST.q ? '<div class="iq-empty big"><b>No audits match “' + R.esc(ST.q) + '”</b><span>Search by audit number, zone, person or reason.</span><span><button type="button" class="lnk" data-clear="1">Clear search</button></span></div>' :
      '<div class="iq-empty big"><b>Nothing here</b><span>No ' + FILT[ST.f].label.toLowerCase() + '. Start one with + New audit' + (ST.f !== 'open' ? ', or <button type="button" class="lnk" data-f="open">show open audits</button>' : '') + '.</span></div>';
    return '<div class="icards aucards" role="list">' + L.map(card).join('') + '</div>';
  }
  /* audit card (redesigned 27 Oct 2026, the flight card's family): scope tile · where + audit ID · status  →  how far
     the count is (n of N, %, one bar: by camera then by hand)  →  by camera · by hand · to count (or not found)  →  the
     reason in a soft panel  →  footer: who · when · Start / Continue / Result → */
  var AIC = {
    zone:'<path d="M12 21s7-6.1 7-11.5a7 7 0 00-14 0C5 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    air:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    gap:'<path d="M12 3l9.5 16.5h-19z"/><path d="M12 10v4M12 17.2v.3"/>',
    why:'<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>'
  };
  function aic(k, cls){ return '<span class="' + (cls || 'auc-ic') + '" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' + AIC[k] + '</svg></span>'; }
  function schip(s){
    var late = s.status === 'Planned' && due(s) < 0;
    return '<span class="sb ' + (s.status === 'Completed' ? 'ok' : s.status === 'In progress' ? 'prog' : late ? 'p1' : '') + '">' + (late ? 'Overdue' : s.status) + '</span>';
  }
  function card(s){
    var x = stats(s), done = s.status === 'Completed', pct = x.n ? Math.round(x.c / x.n * 100) : 0, air = isAir(s);
    var cp = x.n ? x.cam / x.n * 100 : 0, hp = x.n ? (x.c - x.cam) / x.n * 100 : 0;
    var col = function(v, k, cls){ return '<span' + (cls ? ' class="' + cls + '"' : '') + '><b>' + v + '</b><em>' + k + '</em></span>'; };
    var tone = s.status === 'Planned' && due(s) < 0 ? 'p1' : s.status === 'Planned' && due(s) < 3 * HR ? 'p2' : '';
    return '<button type="button" class="iqc auc" role="listitem" data-open="' + s.id + '">' +
      '<span class="auc-top">' + aic(air ? 'air' : 'zone') + '<span class="auc-id"><b>' + R.esc(scopeName(s)) + '</b><span>' + s.id + (air ? ' · ' + zonesOf(s).length + ' zones' : '') + '</span></span>' + schip(s) + '</span>' +
      '<span class="auc-p"><span class="auc-n"><b>' + x.c + '</b> of ' + x.n + ' counted</span><span class="auc-pct">' + pct + '%</span>' +
        '<span class="auc-bar" aria-hidden="true"><i class="b-cam" style="width:' + cp.toFixed(1) + '%"></i><i class="b-hand" style="width:' + hp.toFixed(1) + '%"></i></span></span>' +
      '<span class="auc-st">' + col(x.cam, 'By camera', x.cam ? '' : 'z') + col(x.c - x.cam, 'By hand', x.c - x.cam ? '' : 'z') +
        (done ? col(x.nf, 'Not found', x.nf ? 'p1' : 'ok') : col(x.left, 'To count', x.left ? '' : 'ok')) +
        '</span>' +
      '<span class="auc-why">' + AICS(AIC.why) + '<span title="' + R.esc(s.why) + '">' + R.esc(s.why) + (x.extra ? ' · ' + x.extra + ' not expected' : '') + '</span></span>' +
      '<span class="auc-foot"><span>' + R.esc(s.by) + ' · <b class="' + tone + '">' + whenLabel(s) + '</b></span><span class="go">' + (done ? 'Result' : s.status === 'In progress' ? 'Continue' : 'Start') + ' <i>→</i></span></span></button>';
  }
  function AICS(path){ return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>'; }
  function gaps(sug){
    if (!sug.length) return ST.q ? '<div class="iq-empty big"><b>No zone matches “' + R.esc(ST.q) + '”</b><span>Search by zone name.</span><span><button type="button" class="lnk" data-clear="1">Clear search</button></span></div>' :
      '<div class="iq-empty big"><b>All covered</b><span>Every zone with a difference has an audit planned or running.</span></div>';
    return '<div class="icards aucards" role="list">' + sug.map(function(g){
      return '<button type="button" class="iqc auc gap" role="listitem" data-new="' + g.zone + '">' +
        '<span class="auc-top">' + aic('gap') + '<span class="auc-id"><b>' + R.esc(R.zoneName(g.zone)) + '</b><span>' + expected(g.zone).length + ' expected · no audit planned</span></span><span class="sb p2">' + g.n + ' difference' + (g.n > 1 ? 's' : '') + '</span></span>' +
        '<span class="auc-why">' + AICS(AIC.why) + '<span>Reconciliation found units here that are not where the record says. A count settles it.</span></span>' +
        '<span class="auc-foot"><span>from Reconciliation</span><span class="go">Start audit <i>→</i></span></span></button>'; }).join('') + '</div>';
  }

  /* ── step 2 · one session ───────────────────────────────────────── */
  function open(id){
    if (!S(id)) return back();
    ST.id = id; ST.mode = 'one'; ST.show = 'todo'; ST.scan = ''; ST.how = 'all';
    var s = S(id); if (isAir(s)) ST.az = zonesOf(s).map(function(z){ return zstats(s, z); }).sort(function(a, b){ return b.left - a.left; })[0].z;
    UI.hist('?id=' + id, 1);
    render(); window.scrollTo(0, 0);
    var f = $('au-scan'); if (f) f.focus();
  }
  function back(){
    if (UI.histBack()) return;   /* opened from the list: Back returns to it through history */
    ST.mode = 'list'; ST.id = null;
    UI.hist(listURL());
    render();
  }
  function newAudit(zone, why){
    var air = zone === AIR, n = 2211 + M.auditSessions.length; while (S('AU-' + n)) n++;
    var s = { id:'AU-' + n, zone:zone, status:'In progress', why:why || 'Started by ' + ME, by:ME, planned:Date.now(), started:Date.now(), counted:{}, extra:[], log:[], camAssist:true };
    if (air){ s.scope = 'airport'; s.zones = M.zones.map(function(z){ return z.id; }); }
    M.auditSessions.unshift(s); M.save(); open(s.id);
    UI.toast('Audit started', s.id + ' · ' + scopeName(s) + ' · ' + expAll(s).length + ' units expected' + (air ? ' in ' + s.zones.length + ' zones' : '') + ' · cameras count what they read');
  }
  var HOW = { camera:['Camera', 'cm'], scan:['Scanned', 'ok'], tap:['Ticked', 'ok'], mobile:['Ramp app', 'ok'] };
  function howOf(c){ return HOW[c.how] || HOW.tap; }
  var HIC = {
    camera:'<path d="M3 8.5A1.5 1.5 0 014.5 7H7l1.6-2.2h6.8L17 7h2.5A1.5 1.5 0 0121 8.5v9a1.5 1.5 0 01-1.5 1.5h-15A1.5 1.5 0 013 17.5z"/><circle cx="12" cy="12.8" r="3.4"/>',
    scan:'<path d="M4 8V5.5A1.5 1.5 0 015.5 4H8M16 4h2.5A1.5 1.5 0 0120 5.5V8M20 16v2.5a1.5 1.5 0 01-1.5 1.5H16M8 20H5.5A1.5 1.5 0 014 18.5V16"/><path d="M8 9v6M11 9v6M14 9v6M16.5 9v6"/>',
    tap:'<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M8.5 12.2l2.4 2.4 4.8-5"/>',
    mobile:'<rect x="7" y="2.8" width="10" height="18.4" rx="2.4"/><path d="M11 17.6h2"/>'
  };
  function hic(k, cls){ return '<span class="' + (cls || 'arc-ic') + ' h-' + (HIC[k] ? k : 'tap') + '" aria-hidden="true"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (HIC[k] || HIC.tap) + '</svg></span>'; }
  function dirTag(c){
    var k = c.how === 'camera' ? (c.dir === 'in' || c.dir === 'out' ? c.dir : 'static') : 'static';
    return '<span class="arc-dir d-' + k + '">' + (k === 'in' ? '→' : k === 'out' ? '←' : '•') + ' ' + DIR[k] + '</span>';
  }
  function whoOf(s, c){ return c.how === 'camera' ? c.cam : c.by || s.by; }
  function chip(s, u){
    var c = s.counted[u.id], h = howOf(c);
    return '<button type="button" class="ah evb ' + h[1] + '" data-ev="' + u.id + '" title="See how it was counted">' + (c.how === 'camera' ? '◉ camera' : '✓ ' + h[0].toLowerCase()) + ' ' + R.ago((Date.now() - c.at) / 60000) + '</button>';
  }
  function renderOne(){
    var s = S(ST.id), x = stats(s), done = s.status === 'Completed', planned = s.status === 'Planned', air = isAir(s), z = curZone(s);
    var pct = x.n ? Math.round(x.c / x.n * 100) : 0, ext = extraIds(s);
    var ZE = air ? expected(z) : x.E, zc = ZE.filter(function(u){ return s.counted[u.id]; }).length, zl = ZE.filter(function(u){ return !s.counted[u.id] && !ext[u.id]; }).length;
    var rows = done ? [] : ZE.filter(function(u){ return ST.show === 'all' || (ST.show === 'todo' ? !s.counted[u.id] && !ext[u.id] : s.counted[u.id]); })
      .sort(function(a, b){ return a.id < b.id ? -1 : 1; });
    var man = manualZ(), camOn = s.camAssist !== false;
    /* one line (27 Oct 2026): back · scope tile · where · status · audit ID — the rest in the strip */
    var cell = function(v, k){ return '<span class="au-z"><b title="' + R.esc(String(v).replace(/<[^>]+>/g, '')) + '">' + v + '</b><em>' + k + '</em></span>'; };
    $('cmain').innerHTML = '<header class="ihd auh">' +
        '<button type="button" class="iback" data-nav="back" aria-label="All audits" title="All audits · Esc"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>' + aic(air ? 'air' : 'zone') +
        '<div class="ihd-m"><div class="ihd-1"><h2 id="h-c" class="auh-t">' + R.esc(scopeName(s)) + '</h2>' + schip(s) + '<span class="auh-k">' + s.id + '</span>' + (air ? '<span class="auh-k">' + zonesOf(s).length + ' zones</span>' : '') + '</div></div></header>' +
      '<div class="cm-b">' +
        '<section class="au-strip" aria-label="Audit">' + cell(R.esc(s.why), 'Reason') + cell(R.esc(s.by), 'Counted by') + cell(whenLabel(s), done ? 'Finished' : planned ? 'Planned' : 'Started') + cell(x.n + (air ? ' in ' + zonesOf(s).length + ' zones' : ''), 'Expected units') + '</section>' +
        (done ? result(s) : planned ? '<div class="au-card"><span class="ci" aria-hidden="true">' + AICS(AIC.why) + '</span><div><b>' + x.n + ' units are expected in ' + (air ? zonesOf(s).length + ' zones across the airport' : R.esc(R.zoneName(s.zone))) + '</b><span>Start counting when you are in the ' + (air ? 'first zone' : 'zone') + ' — cameras count the units they can read, you scan or tick the rest.</span></div></div>' : '') +
        (done || planned ? (air ? zoneTable(s) : '') :
          '<div class="ascan"><label class="fld"><span class="lbl">Scan or type a ULD ID' + (air ? ' · counting in <b>' + R.esc(R.zoneName(z)) + '</b>' : '') + '</span><input id="au-scan" type="text" placeholder="e.g. AKE 12345 EK — press Enter" autocomplete="off" value="' + R.esc(ST.scan) + '"></label><span class="anote">Barcode and RFID readers type here. Units that belong elsewhere, and IDs not in the registry, are caught as you go.</span></div>' +
          '<div class="acam' + (camOn && !man[z] ? '' : ' off') + '"><i aria-hidden="true">◉</i><span>' + (!camOn ? '<b>Camera counting is paused</b> — only scans and ticks count.' : man[z] ? '<b>A camera is out in ' + R.esc(R.zoneName(z)) + '</b> — this zone is on manual capture, scan or tick every unit.' :
            '<b>Cameras are counting</b> — units read in ' + (air ? 'any zone' : 'this zone') + ' are counted and marked as camera, with the still as evidence. <b class="mono">' + x.cam + '</b> so far.') + '</span>' +
            '<button type="button" class="abtn" data-x="cam">' + (camOn ? 'Pause camera counting…' : 'Resume camera counting…') + '</button></div>' + (air ? zoneTable(s) : '')) +
        (s.extra.length ? '<section class="asec"><h4>' + (air ? 'Found where the record does not expect them' : 'Found here, not expected') + ' · ' + s.extra.length + '</h4><div class="aext">' + s.extra.map(function(e){
          var u = byId(e.id);
          return '<div><span class="mono">' + (u ? R.uldLink(u.id) : R.uldId(e.id)) + '</span><span>' + (air ? 'found in ' + R.esc(R.zoneName(e.zone || s.zone)) + ' · ' : '') + (u ? 'record says ' + R.esc(R.zoneName(e.was)) + ' · ' + u.type + ' · ' + u.owner : 'not in the registry') + '</span>' +
            (u ? '<b class="p2">moves ' + (air ? 'there' : 'here') + ' on finish</b>' : '<a href="uld-register.html?id=' + encodeURIComponent(e.id) + '">Register →</a>') + (done ? '' : '<button type="button" class="xbtn" data-unextra="' + e.id + '" aria-label="Remove" title="Remove">×</button>') + '</div>'; }).join('') + '</div></section>' : '') +
        (done ? '' : '<section class="asec"><div class="alh"><h4>Expected in ' + R.esc(R.zoneName(z)) + ' · ' + ZE.length + '</h4><span class="seg sm" role="group" aria-label="Show">' + [['todo', 'To count', zl], ['done', 'Counted', zc], ['all', 'All', ZE.length]].map(function(v){
            return '<button type="button" class="fbtn" data-show="' + v[0] + '" aria-pressed="' + (ST.show === v[0]) + '">' + v[1] + ' <span class="n">' + v[2] + '</span></button>'; }).join('') + '</span></div>' +
          (rows.length ? '<div class="alist">' + rows.map(function(u){
            var c = s.counted[u.id];
            return '<label class="au' + (c ? ' on' + (c.how === 'camera' ? ' cam' : '') : '') + (planned ? ' off' : '') + '"><input type="checkbox" data-u="' + u.id + '"' + (c ? ' checked' : '') + (planned ? ' disabled' : '') + '>' +
              '<span class="mono">' + R.uldId(u.id) + '</span><span class="nt">' + u.type + ' · ' + u.owner + '</span>' +
              (c ? chip(s, u) : u.recon === 'Not seen' ? '<span class="ah p1">not seen since the check</span>' : '<span class="ah">last seen ' + R.ago(u.lastSeenMin) + '</span>') + '</label>'; }).join('') + '</div>' :
            '<p class="anote">' + (!ZE.length ? 'The record expects no units here — scan anything you find.' : ST.show === 'todo' ? 'Every expected unit is counted.' : 'Nothing counted yet.') + '</p>') + '</section>') +
        record(s) +
        '<section class="asec"><h4>Timeline</h4><ol class="whist">' + timeline(s) + '</ol></section>' +
      '</div>';
    $('cside').innerHTML = side(s, x, pct);
  }
  /* airport-wide: one row per zone — progress, camera share, what is left; pick the zone you count */
  function zoneTable(s){
    var done = s.status === 'Completed', R0 = done && s.result && s.result.byZone, z0 = curZone(s), man = manualZ();
    var L = R0 ? R0.map(function(r){ return { z:r.z, n:r.expected, c:r.counted, cam:r.cam, extra:r.extra, left:0, nf:r.notFound }; }) : zonesOf(s).map(function(z){ return zstats(s, z); });
    if (!L.length) return '';
    var t = L.reduce(function(a, r){ a.n += r.n; a.c += r.c; a.cam += r.cam; a.extra += r.extra; a.left += r.left; a.nf += r.nf || 0; return a; }, { n:0, c:0, cam:0, extra:0, left:0, nf:0 });
    var fin = L.filter(function(r){ return done || !r.left; }).length;
    return '<section class="asec"><div class="alh"><h4>Zones · ' + fin + ' of ' + L.length + ' ' + (done ? 'counted' : 'done') + '</h4>' + (done ? '' : '<span class="anote">' + (L.some(function(r){ return man[r.z]; }) ? '◐ camera out — scan or tick there · ' : '') + 'Pick the zone you are counting in</span>') + '</div>' +
      '<div class="azt"><table class="tbl"><thead><tr><th>Zone</th><th>Progress</th><th class="r">Expected</th><th class="r">Counted</th><th class="r">By camera</th><th class="r">Not expected</th><th class="r">' + (done ? 'Not found' : 'To count') + '</th></tr></thead><tbody>' +
      L.map(function(r){
        var p = r.n ? Math.round(r.c / r.n * 100) : 100, on = !done && r.z === z0;
        return '<tr class="' + (on ? 'on' : '') + (done ? '' : ' pick') + '"' + (done ? '' : ' data-az="' + r.z + '" tabindex="0"') + '><td><b>' + (man[r.z] && !done ? '◐ ' : '') + R.esc(R.zoneName(r.z)) + '</b>' + (on ? ' <span class="vtag cchip c-review">counting</span>' : '') + '</td>' +
          '<td><span class="aubar zb"><i style="width:' + p + '%"></i></span></td><td class="r mono">' + r.n + '</td><td class="r mono">' + r.c + '</td><td class="r mono cm">' + r.cam + '</td>' +
          '<td class="r mono' + (r.extra ? ' p2' : '') + '">' + r.extra + '</td><td class="r mono ' + (done ? (r.nf ? 'p1' : 'ok') : r.left ? '' : 'ok') + '">' + (done ? r.nf : r.left || '✓') + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td><b>All zones</b></td><td><span class="aubar zb"><i style="width:' + (t.n ? Math.round(t.c / t.n * 100) : 0) + '%"></i></span></td><td class="r mono">' + t.n + '</td><td class="r mono">' + t.c + '</td><td class="r mono cm">' + t.cam + '</td><td class="r mono">' + t.extra + '</td><td class="r mono">' + (done ? t.nf : t.left) + '</td></tr></tfoot></table></div></section>';
  }
  /* every count with its evidence: identity · zone · how · direction · when · who · still */
  var DIR = { 'in':'entering', out:'leaving', 'static':'in place' };
  function record(s){
    var ids = Object.keys(s.counted);
    if (!ids.length) return s.status === 'Completed' ? '<section class="asec"><h4>Count record</h4><p class="anote">This audit kept its totals only — per-unit evidence is in the audit trail.</p></section>' : '';
    var all = ids.map(function(id){ return { id:id, c:s.counted[id] }; }), n = {};
    all.forEach(function(r){ n[r.c.how] = (n[r.c.how] || 0) + 1; });
    if (ST.how !== 'all' && !n[ST.how]) ST.how = 'all';
    var L = all.filter(function(r){ return ST.how === 'all' || r.c.how === ST.how; }).sort(function(a, b){ return b.c.at - a.c.at; }), MAX = 120;
    return '<section class="asec"><div class="alh"><h4>Count record · ' + all.length + '</h4><span class="seg sm" role="group" aria-label="How it was counted">' +
        [['all', 'All', all.length]].concat(['camera', 'scan', 'tap', 'mobile'].filter(function(k){ return n[k]; }).map(function(k){ return [k, HOW[k][0], n[k]]; })).map(function(v){
          return '<button type="button" class="fbtn" data-how="' + v[0] + '" aria-pressed="' + (ST.how === v[0]) + '">' + v[1] + ' <span class="n">' + v[2] + '</span></button>'; }).join('') + '</span></div>' +
      '<div class="arec-t"><table class="tbl"><thead><tr><th>ULD</th><th>Zone</th><th>How</th><th>Direction</th><th>When</th><th>By</th><th>Evidence</th></tr></thead><tbody>' +
      L.slice(0, MAX).map(function(r){ var c = r.c, u = byId(r.id), h = howOf(c);
        return '<tr><td><div class="arc-u">' + hic(c.how) + '<div><b>' + (u ? R.uldLink(r.id) : R.uldId(r.id)) + '</b><span>' + (u ? R.esc(u.type + ' · ' + u.owner) : 'not in the registry') + '</span></div></div></td>' +
          '<td>' + R.esc(R.zoneName(c.zone || (u && u.zone) || s.zone)) + '</td><td><span class="arc-how h-' + (HIC[c.how] ? c.how : 'tap') + '">' + h[0] + '</span></td>' +
          '<td>' + dirTag(c) + '</td><td><b class="arc-t">' + clock(c.at) + '</b><span class="sub">' + R.ago((Date.now() - c.at) / 60000) + '</span></td><td class="arc-by">' + R.esc(whoOf(s, c)) + '</td>' +
          '<td><button type="button" class="arc-ev" data-ev="' + r.id + '">' + (c.how === 'camera' ? '<span class="mono">' + R.esc(c.still) + '</span>' + (c.conf ? '<i class="arc-cf" aria-hidden="true"><i style="width:' + c.conf + '%"></i></i><b>' + c.conf + '%</b>' : '') : '<span>' + (c.how === 'scan' ? 'label scan' : c.how === 'mobile' ? 'ramp app scan' : 'ticked in the list') + '</span>') +
          '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></td></tr>'; }).join('') +
      '</tbody></table></div>' + (L.length > MAX ? '<p class="anote">Latest ' + MAX + ' of ' + L.length + ' shown — filter by how it was counted to narrow.</p>' : '') + '</section>';
  }
  function clock(t){ var d = new Date(t + (SHELL.tz() === 'IST' ? 330 * 60000 : 0)); return [d.getUTCHours(), d.getUTCMinutes()].map(function(n){ return String(n).padStart(2, '0'); }).join(':'); }
  /* one count, its evidence — the camera still, or who scanned / ticked it */
  function evidence(id){
    var s = S(ST.id), c = s.counted[id]; if (!c) return;
    var u = byId(id), h = howOf(c), cam = c.how === 'camera', z = c.zone || (u && u.zone) || s.zone, live = s.status === 'In progress';
    UI.drill({
      title:'How ' + R.uldId(id) + ' was counted',
      body:'<div class="aevd">' +
        '<div class="aev-top">' + hic(c.how, 'aev-ic') + '<div class="aev-tt"><b>' + (cam ? 'Counted by camera' : h[0] + ' by ' + R.esc(whoOf(s, c))) + '</b><span>' +
          (cam ? '<span class="mono">' + R.esc(c.still) + '</span> · ' + R.esc(c.cam) + ' · the camera read the painted ID, so it counted the unit' : c.how === 'scan' ? 'label scanned on a reader' : c.how === 'mobile' ? 'scanned on the ramp app' : 'ticked in the list') + '</span></div>' +
          (cam && c.conf ? '<div class="aev-cf"><span>Read</span><b>' + c.conf + '%</b><i aria-hidden="true"><i style="width:' + c.conf + '%"></i></i></div>' : '') +
          '<span class="sb ok">Counted</span></div>' +
        (cam ? '<figure class="aevf">' + R.still({ id:id, pallet:u && u.cat === 'Pallet', conf:c.conf, cam:c.cam, caption:clock(c.at) + ' · ' + R.zoneName(z), dir:c.dir === 'static' ? null : c.dir }) + '</figure>' : '') +
        '<div class="aev-dl">' +
          '<div><span>Identity</span><b>' + R.uldId(id) + '</b><em>' + (u ? R.esc(u.type + ' · ' + u.owner) : 'not in the registry') + '</em></div>' +
          '<div><span>Location</span><b>' + R.esc(R.zoneName(z)) + '</b><em>' + R.esc((M.zoneById[z] || {}).name || '') + '</em></div>' +
          '<div><span>Direction</span><b>' + dirTag(c) + '</b><em>' + (cam ? 'as the camera saw it' : 'counted at the unit') + '</em></div>' +
          '<div><span>When</span><b>' + clock(c.at) + ' ' + SHELL.tz() + '</b><em>' + R.ago((Date.now() - c.at) / 60000) + '</em></div>' +
          '<div><span>How</span><b class="arc-how h-' + (HIC[c.how] ? c.how : 'tap') + '">' + h[0] + '</b><em>' + (cam ? 'camera still ' + R.esc(c.still) : c.how === 'scan' ? 'label scanned on a reader' : c.how === 'mobile' ? 'scanned on the ramp app' : 'ticked in the list') + '</em></div>' +
          '<div><span>Counted by</span><b>' + R.esc(whoOf(s, c)) + '</b><em>' + (cam ? 'automatic · in session ' + s.id : 'in session ' + s.id) + '</em></div>' +
        '</div>' +
        '<p class="aev-note"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.2"/></svg>' + (cam ? 'Camera counts only mark the unit as counted in this audit. The record changes when the audit is finished, with a reason.' : 'Manual counts only mark the unit as counted in this audit. The record changes when the audit is finished, with a reason.') + '</p>' +
        '<div class="aev-acts">' + (live ? '<button class="abtn danger" type="button" data-rm="' + id + '">Remove this count…</button>' : '') + (u ? '<a class="abtn" href="uld-detail.html?id=' + encodeURIComponent(id) + '" style="text-decoration:none">Open ULD 360° →</a>' : '') + '</div></div>',
      onRender:function(body){ body.onclick = function(e){ var b = e.target.closest('[data-rm]'); if (b) uncount(b.dataset.rm); }; }
    });
  }
  /* taking a count back (a camera misread, a unit outside the zone) — with a reason, in the timeline */
  function uncount(id){
    var s = S(ST.id), c = s.counted[id]; if (!c) return;
    UI.reason({ title:'Remove the count of ' + R.uldId(id), sub:s.id + ' · counted ' + howOf(c)[0].toLowerCase() + ' ' + R.ago((Date.now() - c.at) / 60000), from:'Counted', to:'To count',
      reasons:c.how === 'camera' ? ['Camera misread the ID', 'Unit is outside the zone', 'Seen leaving during the count'] : ['Wrong unit ticked', 'Scanned the wrong label', 'Unit is outside the zone'], confirm:'Remove count', danger:true,
      onConfirm:function(reason, note){
        delete s.counted[id]; if (c.how === 'camera') (s.camNo = s.camNo || {})[id] = 1;     /* the cameras do not count it again in this session */
        s.log.push({ at:Date.now(), what:'Count removed · ' + R.uldId(id) + ' (' + howOf(c)[0].toLowerCase() + ') · ' + reason + (note ? ' — ' + note : ''), who:ME });
        M.save(); UI.closeDrill(); renderOne(); UI.toast('Count removed', R.uldId(id) + ' · ' + reason + ' · recorded in the timeline');
      } });
  }
  function result(s){
    var r = s.result || {};
    return '<div class="au-card ' + (r.notFound ? 'bad' : 'good') + '"><span class="ci" aria-hidden="true">' + (r.notFound ? '!' : '✓') + '</span><div><b>' + r.counted + ' of ' + r.expected + ' counted' + (r.notFound ? ' · ' + r.notFound + ' not found' : ' · all found') + '</b><span>' +
      (r.cam ? r.cam + ' counted by camera, ' + (r.counted - r.cam) + ' by hand' : 'Counted by hand') +
      (r.found ? ' · ' + r.found + (r.found > 1 ? ' units that were not seen are' : ' unit that was not seen is') + ' found again' : '') + (r.extra ? ' · ' + r.extra + ' found ' + (isAir(s) ? 'in a zone' : 'here') + ' that the record put elsewhere — moved' : '') +
      (r.adj ? ' · adjustment ' + r.adj + ' sent to Approvals' : '') + '.</span></div></div>' +
      (r.notFoundIds && r.notFoundIds.length ? '<section class="asec"><h4>Not found · ' + r.notFoundIds.length + '</h4><div class="aext">' + r.notFoundIds.map(function(id){ var u = byId(id); return '<div><span class="mono">' + R.uldLink(id) + '</span><span>' + (u ? u.type + ' · ' + u.owner + ' · marked Not seen until someone finds it' : '') + '</span><b class="p1">not found</b></div>'; }).join('') + '</div></section>' : '');
  }
  function timeline(s){
    var H = [{ at:s.planned, what:'Planned · ' + s.why, who:s.by }];
    if (s.started) H.push({ at:s.started, what:'Counting started', who:s.by });
    var c = Object.keys(s.counted).length; if (c && !s.finished) H.push({ at:Date.now() - 60000, what:c + ' units counted so far', who:s.by });
    if (s.finished) H.push({ at:s.finished, what:'Finished · ' + (s.result ? s.result.counted + ' of ' + s.result.expected + ' counted' : ''), who:s.by });
    return H.concat(s.log).sort(function(a, b){ return b.at - a.at; }).map(function(h){
      return '<li><span class="t">' + (h.at > Date.now() ? 'in ' + R.mins((h.at - Date.now()) / 60000) : R.ago((Date.now() - h.at) / 60000)) + '</span><span class="x">' + R.esc(h.what) + '</span><span class="who">' + R.esc(h.who) + '</span></li>'; }).join('');
  }
  function side(s, x, pct){
    var air = isAir(s), where = air ? 'the airport' : R.esc(R.zoneName(s.zone));
    var split = function(c, cam){ return [['By camera', cam, 'cm'], ['Scanned / ticked', c - cam, '']]; };
    var apl = function(L){ return '<div class="apl">' + L.map(function(r){ return '<div><span>' + r[0] + '</span><b class="' + r[2] + '">' + r[1] + '</b></div>'; }).join('') + '</div>'; };
    if (s.status === 'Completed') return '<header><h2>Result</h2></header><div class="pbody cd-b"><div class="vq-q">Audit finished</div>' +
      R.pclock({ lbl:'Counted', val:x.c + ' / ' + x.n, st:'ok', pct:x.n ? x.c / x.n * 100 : 100, l:(x.n ? Math.round(x.c / x.n * 100) : 100) + '% of the expected units', r:x.nf ? x.nf + ' not found' : 'all found' }) + apl(split(x.c, x.cam)) +
      '<p class="wd-d">The record was updated when the audit finished. ' + (x.nf ? 'The units not found are marked Not seen in Reconciliation until someone finds them.' : 'Everything expected was found.') + '</p>' +
      '<a class="abtn wgo2" href="reconciliation.html' + (air ? '' : '?zone=' + s.zone) + '" style="text-decoration:none">Open Reconciliation' + (air ? '' : ' for this zone') + ' →</a></div>';
    if (s.status === 'Planned') return '<header><h2>Next step</h2></header><div class="pbody cd-b"><div class="vq-q">Ready to count ' + where + '?</div>' +
      '<p class="wd-d">' + x.n + ' units expected' + (air ? ' in ' + zonesOf(s).length + ' zones' : '') + ' · ' + whenLabel(s).toLowerCase() + ' · assigned to ' + R.esc(s.by) + '. Cameras start counting the units they can read as soon as you start.</p>' +
      '<button type="button" class="abtn prim wgo" data-x="start">Start counting</button><button type="button" class="abtn wgo2" data-x="cancel">Cancel audit…</button></div>';
    var nfL = notFound(s), zd = air ? zonesOf(s).filter(function(z){ return !zstats(s, z).left; }).length : 0;
    return '<header><h2>Next step</h2></header><div class="pbody cd-b">' +
      R.pclock({ lbl:'Counted', val:x.c + ' / ' + x.n, st:x.left ? 'soon' : 'ok', pct:pct, l:pct + '% counted · ' + x.left + ' to go', r:'started ' + R.ago((Date.now() - s.started) / 60000) }) +
      '<div class="vq-q">Have you counted every unit in ' + where + '?</div>' +
      '<div class="aprog">' +
        apl(split(x.c, x.cam).concat([['To count', x.left, x.left ? 'p2' : 'ok'], ['Not expected', x.extra, x.extra ? 'p2' : '']], air ? [['Zones done', zd + ' of ' + zonesOf(s).length, zd === zonesOf(s).length ? 'ok' : '']] : [])) + '</div>' +
      '<div class="arec"><span class="lbl">On finish</span><p>' + [x.c ? x.c + ' counted unit' + (x.c > 1 ? 's' : '') + ' confirmed' + (air ? ' where they were counted' : ' here') : '', x.extra ? x.extra + ' extra unit' + (x.extra > 1 ? 's' : '') + ' moved ' + (air ? 'to the zone they were found in' : 'here') + ' in the record' : '', nfL.length ? nfL.length + ' not found → marked Not seen, and an inventory adjustment goes to Approvals' : 'nothing missing — the ' + (air ? 'zones’ mismatch alerts close' : 'zone’s mismatch alert closes')].filter(Boolean).join(' · ') + '.</p></div>' +
      '<button type="button" class="abtn ' + (nfL.length ? 'danger solid' : 'prim') + ' wgo" data-x="finish">Finish audit' + (nfL.length ? ' · ' + nfL.length + ' not found…' : '…') + '</button>' +
      '<div class="aoth two"><button type="button" class="abtn" data-x="pause">Pause</button><button type="button" class="abtn danger" data-x="cancel">Cancel audit…</button></div>' +
      '<p class="anote">Ask for help with a second counter if more than a few units are left. Every change is recorded in the audit trail.</p></div>';
  }
  function notFound(s){ var ext = extraIds(s); return expAll(s).filter(function(u){ return !s.counted[u.id] && !ext[u.id]; }); }

  /* ── counting ───────────────────────────────────────────────────── */
  function scan(raw){
    var s = S(ST.id), id = norm(raw); if (!id) return;
    var u = M.ulds.filter(function(x){ return norm(x.id) === id; })[0];
    var z = curZone(s), E = expected(z);
    if (u && E.indexOf(u) >= 0){
      if (s.counted[u.id]) UI.toast('Already counted', R.uldId(u.id) + ' · ' + howOf(s.counted[u.id])[0].toLowerCase() + ' ' + R.ago((Date.now() - s.counted[u.id].at) / 60000));
      else { s.counted[u.id] = { at:Date.now(), how:'scan', by:ME, zone:z, dir:'static' }; UI.toast('Counted', R.uldId(u.id) + (u.recon === 'Not seen' ? ' · found — it was not seen since the check' : '')); }
    } else if (!s.extra.some(function(e){ return norm(e.id) === id; })){
      if (u && s.counted[u.id]) delete s.counted[u.id];      /* airport-wide: counted in its record zone, now found here — the latest sighting wins */
      s.extra.push({ id:u ? u.id : raw.toUpperCase().trim(), was:u ? u.zone : null, at:Date.now(), zone:z, by:ME });
      UI.toast(u ? 'Found here, not expected' : 'Not in the registry', u ? R.uldId(u.id) + ' · the record says ' + R.zoneName(u.zone) : raw.toUpperCase() + ' · register it, or check the label');
    }
    ST.scan = ''; M.save(); renderOne(); var f = $('au-scan'); if (f) f.focus();
  }
  function finish(){
    var s = S(ST.id), air = isAir(s), E = expAll(s), counted = E.filter(function(u){ return s.counted[u.id]; }), nf = notFound(s);
    var cam = counted.filter(function(u){ return s.counted[u.id].how === 'camera'; }).length;
    UI.reason({ title:'Finish ' + s.id + ' · ' + scopeName(s), sub:counted.length + ' of ' + E.length + ' counted (' + cam + ' by camera) · ' + s.extra.length + ' not expected · ' + nf.length + ' not found',
      from:'Counting', to:nf.length ? 'Finished · ' + nf.length + ' sent to Approvals' : 'Finished · record matches', danger:!!nf.length,
      reasons:nf.length ? ['Searched the whole ' + (air ? 'airport' : 'zone') + ' — not here', 'Area blocked — could not reach every row', 'Count stopped at shift end'] : ['Full count completed'], confirm:'Finish audit',
      onConfirm:function(reason, note){
        var found = 0, moved = 0, adj = null;
        counted.forEach(function(u){
          if (u.recon === 'Not seen' || u.flags.indexOf('Missing') >= 0){
            found++; delete u.recon; u.flags = u.flags.filter(function(f){ return f !== 'Missing'; }); if (u.ops === 'Unknown') u.ops = 'Available';
            u.lastSeenMin = 0; u.src = s.counted[u.id].how === 'camera' ? 'CAM' : 'MOB';
            M.alerts = M.alerts.filter(function(a){ return !(a.uld === u.id && a.type === 'Missing ULD'); });
            ULDACT.audit(u, 'Recon', 'Not seen', 'Found in the audit ' + s.id + ' (' + howOf(s.counted[u.id])[0].toLowerCase() + ')', reason, note);
          }
        });
        var byZ = air ? zonesOf(s).map(function(z){ var y = zstats(s, z); return { z:z, expected:y.n, counted:y.c, cam:y.cam, extra:y.extra, notFound:y.left }; }) : null;
        s.extra.forEach(function(e){
          var u = byId(e.id); if (!u) return;
          var to = e.zone || s.zone, was = R.zoneName(u.zone); u.zone = to; u.lastSeenMin = 0; u.src = 'MOB'; delete u.recon; u.flags = u.flags.filter(function(f){ return f !== 'Misplaced'; });
          M.alerts = M.alerts.filter(function(a){ return !(a.uld === u.id && a.type === 'Wrong location'); });
          moved++; ULDACT.audit(u, 'Location (audit)', was, R.zoneName(to), 'Found in the audit ' + s.id, note);
        });
        if (nf.length){
          nf.forEach(function(u){ if (u.recon !== 'Not seen') u.recon = 'Not seen'; });
          adj = 'AP-' + (3400 + M.approvals.length + 70);
          M.approvals.unshift({ id:adj, kind:'Inventory adjustment', uld:null, by:ME, min:0, at:Date.now(), log:[], note:scopeName(s) + ' −' + nf.length + ' after the ' + (air ? 'airport-wide' : 'zone') + ' audit ' + s.id + ' (' + nf.slice(0, 12).map(function(u){ return R.uldId(u.id); }).join(', ') + (nf.length > 12 ? ' …' : '') + ' not found)' });
        }
        /* a zone whose count matches closes its mismatch alert */
        var short = {}; nf.forEach(function(u){ short[u.zone] = 1; });
        zonesOf(s).filter(function(z){ return !short[z]; }).forEach(function(z){
          var m = M.alerts.filter(function(a){ return a.type === 'Inventory mismatch' && a.zone === z; })[0];
          if (m){ M.alerts = M.alerts.filter(function(a){ return a !== m; }); (M.alertsClosed = M.alertsClosed || []).push({ a:m, how:'Resolved', disp:'Corrected · audit ' + s.id, note:'', by:ME, at:Date.now() }); }
        });
        s.status = 'Completed'; s.finished = Date.now();
        s.result = { expected:E.length, counted:counted.length, cam:cam, found:found, extra:moved, notFound:nf.length, notFoundIds:nf.map(function(u){ return u.id; }), adj:adj };
        if (byZ) s.result.byZone = byZ;
        s.log.push({ at:Date.now(), what:'Finished · ' + reason + (note ? ' — ' + note : ''), who:ME });
        M.save(); renderOne();
        UI.toast('Audit finished', s.id + ' · ' + counted.length + ' of ' + E.length + ' counted (' + cam + ' by camera)' + (found ? ' · ' + found + ' found again' : '') + (moved ? ' · ' + moved + ' moved' : '') + (adj ? ' · ' + adj + ' sent to Approvals' : ' · record matches'));
      } });
  }
  function act(x){
    var s = S(ST.id); if (!s) return;
    if (x === 'start'){ s.status = 'In progress'; s.started = Date.now(); if (s.camAssist == null) s.camAssist = true; if (s.by !== ME) s.log.push({ at:Date.now(), what:'Started by ' + ME, who:ME }); M.save(); renderOne(); var f = $('au-scan'); if (f) f.focus(); return; }
    if (x === 'finish') return finish();
    if (x === 'cam'){ var on = s.camAssist !== false;
      return UI.reason({ title:(on ? 'Pause' : 'Resume') + ' camera counting · ' + s.id, sub:'Counts already made stay; ' + (on ? 'from now on only scans and ticks count' : 'cameras count the units they read again'), from:on ? 'Cameras counting' : 'Scans and ticks only', to:on ? 'Scans and ticks only' : 'Cameras counting',
        reasons:on ? ['Cameras misreading in this zone', 'Zone being re-stacked — count by hand', 'Supervisor asked for a manual count'] : ['Cameras reading well again', 'Re-stacking finished', 'Supervisor asked'], confirm:on ? 'Pause camera counting' : 'Resume camera counting',
        onConfirm:function(reason, note){ s.camAssist = !on; s.log.push({ at:Date.now(), what:'Camera counting ' + (on ? 'paused' : 'resumed') + ' · ' + reason + (note ? ' — ' + note : ''), who:ME }); M.save(); renderOne(); UI.toast('Camera counting ' + (on ? 'paused' : 'resumed'), s.id + ' · ' + reason); } }); }
    if (x === 'pause'){ s.log.push({ at:Date.now(), what:'Paused · ' + Object.keys(s.counted).length + ' counted', who:ME }); M.save(); UI.toast('Paused', s.id + ' · the count is kept; continue any time'); return back(); }
    if (x === 'cancel') return UI.reason({ title:'Cancel ' + s.id, sub:scopeName(s) + ' · nothing in the record changes', from:s.status, to:'Cancelled', danger:true,
      reasons:['Zone not accessible', 'Planned by mistake', 'Replaced by another audit'], confirm:'Cancel audit',
      onConfirm:function(reason){ M.auditSessions = M.auditSessions.filter(function(y){ return y !== s; }); M.save(); UI.toast('Audit cancelled', s.id + ' · ' + reason); back(); } });
  }

  /* ── wiring ─────────────────────────────────────────────────────── */
  function render(){
    var one = ST.mode === 'one' && S(ST.id);
    if (ST.mode === 'one' && !one) ST.mode = 'list';
    $('ov').hidden = !!one; $('av2').hidden = !one;
    if (one) renderOne(); else renderOverview();
  }
  /* redraw the session without losing the scroll position or the scan field */
  function keepRender(){
    var b = $('cmain').querySelector('.cm-b'), y = b ? b.scrollTop : 0, f = document.activeElement && document.activeElement.id === 'au-scan', p = f ? document.activeElement.selectionStart : 0;
    renderOne(); b = $('cmain').querySelector('.cm-b'); if (b) b.scrollTop = y;
    if (f){ var g = $('au-scan'); g.focus(); g.setSelectionRange(p, p); }
  }
  function askZone(pre){
    UI.reason({ title:pre === AIR ? 'New airport-wide audit' : 'New audit', sub:'Count a zone, or every zone — you can pause and continue. Cameras count the units they read.', from:'—', to:'Counting',
      field:{ label:'Where', options:[[AIR, 'Airport-wide — all ' + M.zones.length + ' zones (' + M.zones.reduce(function(a, z){ return a + expected(z.id).length; }, 0) + ' expected)']].concat(M.zones.map(function(z){ return [z.id, z.name + ' (' + expected(z.id).length + ' expected)']; })), value:pre || '' },
      reasons:pre === AIR ? ['Monthly airport-wide count', 'Year-end stock take', 'Inventory mismatch'] : ['Inventory mismatch', 'Weekly count', 'Spot check'], confirm:'Start audit',
      onConfirm:function(reason, note, zone){ newAudit(zone, reason + (note ? ' — ' + note : '')); } });
  }
  $('ov').addEventListener('click', function(e){
    var n = e.target.closest('[data-new]'); if (n) return n.dataset.new === '1' ? askZone() : n.dataset.new === AIR ? askZone(AIR) : newAudit(n.dataset.new, 'Differences from Reconciliation');
    var f = e.target.closest('button[data-f]'); if (f){ ST.f = ST.f === f.dataset.f && f.dataset.f !== 'open' ? 'open' : f.dataset.f; return relist(); }
    if (e.target.closest('[data-clear]')){ ST.q = ''; return relist(); }
    var o = e.target.closest('[data-open]'); if (o) open(o.dataset.open);
  });
  /* typing redraws tiles, count and list — not the search box, so it keeps focus */
  $('ov').addEventListener('input', function(e){ if (e.target.id === 'au-q'){ ST.q = e.target.value; UI.hist(listURL()); $('au-k').innerHTML = tiles(); $('au-hint').innerHTML = hint(); $('au-body').innerHTML = ST.f === 'gaps' ? gaps(gapList()) : cards(list()); } });
  function relist(){ UI.hist(listURL()); renderOverview(); }
  $('av2').addEventListener('click', function(e){
    if (e.target.closest('[data-nav="back"]')) return back();
    var ev = e.target.closest('[data-ev]'); if (ev){ e.preventDefault(); return evidence(ev.dataset.ev); }
    var az = e.target.closest('tr[data-az]'); if (az){ ST.az = az.dataset.az; ST.show = 'todo'; renderOne(); var f = $('au-scan'); if (f) f.focus(); return; }
    var sh = e.target.closest('button[data-show]'); if (sh){ ST.show = sh.dataset.show; return keepRender(); }
    var hw = e.target.closest('button[data-how]'); if (hw){ ST.how = hw.dataset.how; return keepRender(); }
    var ux = e.target.closest('[data-unextra]'); if (ux){ var s = S(ST.id); s.extra = s.extra.filter(function(x){ return x.id !== ux.dataset.unextra; }); M.save(); return renderOne(); }
    var b = e.target.closest('[data-x]'); if (b && !b.disabled) act(b.dataset.x);
  });
  $('av2').addEventListener('change', function(e){
    var id = e.target.dataset && e.target.dataset.u; if (!id) return;
    var s = S(ST.id); if (e.target.checked) s.counted[id] = { at:Date.now(), how:'tap', by:ME, zone:curZone(s), dir:'static' }; else delete s.counted[id];
    M.save(); keepRender();
  });
  $('av2').addEventListener('keydown', function(e){
    if (e.target.id === 'au-scan' && e.key === 'Enter'){ e.preventDefault(); scan(e.target.value); }
    var tr = e.target.closest && e.target.closest('tr[data-az]'); if (tr && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); tr.click(); }
  });
  $('av2').addEventListener('input', function(e){ if (e.target.id === 'au-scan') ST.scan = e.target.value; });
  document.addEventListener('keydown', function(e){
    if (ST.mode !== 'one' || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey || $('modal')) return;
    if (e.key === 'Escape' && !($('drill') && $('drill').classList.contains('on'))) back();   /* an open evidence panel closes first */
  }, true);
  /* cameras keep counting while a session is open on screen: a pass every few seconds
     (paused while a dialog is open, so Finish never races a new count) */
  setInterval(function(){
    if (ST.mode !== 'one' || document.hidden || $('modal')) return;
    var s = S(ST.id); if (!s) return;
    var got = camSweep(s, isAir(s) ? 1 : 2);
    if (got.length) keepRender();     /* quiet: the camera strip and the ◉ marks show it, no toast every few seconds */
  }, 6000);

  /* deep links: ?id=AU-… · ?zone=CT-STG&new=1 · ?zone=ALL&new=1 (from Alerts, Reconciliation, the Registry) */
  readQ(P);
  var z = P.get('zone');
  if (z && P.get('new')){
    var run = M.auditSessions.filter(function(s){ return s.zone === z && s.status !== 'Completed'; })[0];
    if (run) open(run.id); else newAudit(z, P.get('why') || 'Started from ' + (document.referrer.indexOf('reconciliation') >= 0 ? 'Reconciliation' : document.referrer.indexOf('alerts') >= 0 ? 'Alerts' : 'the Registry'));
  } else if (P.get('id') && S(P.get('id'))) open(P.get('id')); else { if (P.toString()) UI.hist(listURL()); render(); }
  /* browser Back / Forward inside the module */
  UI.onPop(function(Q){ if (Q.get('id') && S(Q.get('id'))) return open(Q.get('id')); readQ(Q); back(); });
})();
