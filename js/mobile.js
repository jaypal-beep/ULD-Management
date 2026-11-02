/* Ramp app — the handheld for ramp, cargo, baggage and inspection staff.
   Works on the same MOCK record as the console: everything done here shows
   in the ULD Registry and the Audit Trail, signed "<name> (mobile)".
   Flows and FRD traceability: Flow.md · screen spec: IA §6.18.

   Design (redesign 22 Oct 2026)
   · Scan is the centre, raised button of the tab bar — always one tap away.
     The tabs either side follow the role (Menu Assignment).
   · Home opens on a coloured hero (greeting, shift, where you are) with the
     one "Do next" card overlapping it.
   · Inner screens (unit, move, hand over, handover, inspection) hide the tab
     bar and keep their main action in a bar at the bottom, in thumb reach.
   · Flat surfaces: sections are separated by space and headings, not boxes.
   Behaviour
   · Scan shows what the record says BEFORE any action.
   · One queue for every action: sent at once with signal, kept with its
     event time without; failed sends can be retried; repeats are skipped.
   · Actions follow the role's permissions (Role Management).
   · "You're at" is confirmed at sign-in and again after 30 min idle. */
(function(){
  var M = window.MOCK, $ = function(id){ return document.getElementById(id); }, MIN = 60000;
  var ss = { get:function(k){ try { return sessionStorage.getItem(k); } catch (e){ return null; } }, set:function(k, v){ try { sessionStorage.setItem(k, v); } catch (e){} }, del:function(k){ try { sessionStorage.removeItem(k); } catch (e){} } };
  var FIELD = ['Ramp / Airside', 'ULD Inspector', 'Cargo Operations', 'Baggage Operations', 'Workshop / Maintenance', 'ULD Controller', 'Supervisor / Manager'];
  var people = (M.users || []).filter(function(u){ return u.status === 'Active' && FIELD.indexOf(u.role) >= 0; });
  var ST = { tab:ss.get('uld.mob.tab') || 'home', who:ss.get('uld.mob.who'), online:ss.get('uld.mob.online') !== '0', fail:ss.get('uld.mob.fail') === '1', here:ss.get('uld.mob.here'),
    stacks:null, recent:[], typed:'', via:'QR', lastVia:'QR', give:{}, mv:{}, ans:{}, ansKey:null, sc:0, ac:0, n:0, last:+(ss.get('uld.mob.last') || Date.now()) };
  M.mobQueue = M.mobQueue || [];
  var me = function(){ return people.filter(function(u){ return u.id === ST.who; })[0] || null; };
  var sign = function(){ var u = me(); return u ? u.sign + ' (mobile)' : 'Mobile'; };
  var byId = function(id){ return M.ulds.filter(function(u){ return u.id === id; })[0]; };
  var zn = function(id){ return R.zoneName(id); };
  var hhmm = function(t){ var d = new Date(t + (330 * MIN)); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); };
  function save(){ ss.set('uld.mob.tab', ST.tab); ss.set('uld.mob.online', ST.online ? '1' : '0'); ss.set('uld.mob.fail', ST.fail ? '1' : '0'); if (ST.who) ss.set('uld.mob.who', ST.who); if (ST.here) ss.set('uld.mob.here', ST.here); ss.set('uld.mob.last', ST.last); M.saveSoon && M.saveSoon(); }
  function myZones(){ var u = me(); return M.zones.filter(function(z){ return !z.closed && (!u || u.terminals.indexOf(z.t) >= 0); }); }
  function inMine(it){ var u = byId(it.uld), Z = myZones().map(function(z){ return z.id; }); return u && Z.indexOf(u.zone) >= 0; }
  function myOrg(){ var u = me(); return u ? u.org : null; }
  /* what my role may do (Role Management); missing role data = allowed */
  function may(k){ var u = me(), r = u && (M.roleDefs || []).filter(function(x){ return x.name === u.role; })[0]; return !r || (r.grants[k] || 0) >= 2; }
  /* working cameras in a zone — where there are none, the phone is the only way to record moves (BR-009) */
  function coverage(z){ var CS = M.camState || { restored:{} }, C = (M.cams || []).filter(function(c){ return c.zone === z && !c.off; });
    return { all:C.length, on:C.filter(function(c){ return c.status === 'Online' || (CS.restored && CS.restored[c.id]); }).length }; }
  /* handovers waiting for my organisation to accept (or settle) */
  function forMe(){ return (M.transfers || []).filter(function(t){ return (t.status === 'Pending' || t.status === 'Disputed') && t.to === myOrg(); }); }

  /* ── icons ─────────────────────────────────────────────────────── */
  var IC = {
    home:'<path d="M3 10l9-7 9 7v10a2 2 0 01-2 2h-4v-7h-6v7H5a2 2 0 01-2-2z"/>',
    scan:'<path d="M3 7V5a2 2 0 012-2h2M17 3h2a2 2 0 012 2v2M21 17v2a2 2 0 01-2 2h-2M7 21H5a2 2 0 01-2-2v-2"/><path d="M7 12h10"/>',
    count:'<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2"/><path d="M9 14l2 2 4-4"/>',
    inspect:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
    back:'<path d="M15 18l-6-6 6-6"/>', move:'<path d="M5 12h14M13 6l6 6-6 6"/>', give:'<path d="M17 3l4 4-4 4"/><path d="M3 7h18"/><path d="M7 21l-4-4 4-4"/><path d="M21 17H3"/>',
    warn:'<path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    pin:'<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0116 0z"/><circle cx="12" cy="10" r="3"/>', clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    cam:'<path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/>', more:'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    check:'<path d="M20 6L9 17l-5-5"/>', search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', torch:'<path d="M8 2h8l-1 6H9z"/><path d="M9 8h6v6l-1 8h-4l-1-8z"/><path d="M12 13v2"/>',
    a_in:'<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 21h16"/>', a_stage:'<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M8 9V5h8v4"/>',
    a_load:'<path d="M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
    a_unload:'<path d="M12 21V9M7 14l5-5 5 5"/><path d="M4 3h16"/>', a_ret:'<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/>',
    a_build:'<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M12 13v8M3 8l9 5 9-5"/>', a_brk:'<path d="M21 8l-9-5-9 5"/><path d="M3 8v8l9 5 9-5V8"/><path d="M8 13h8"/>',
    d_door:'<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M15 12h.01"/>', d_torn:'<path d="M4 4l6 7-6 9M20 4l-6 7 6 9"/>', d_plate:'<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 12h2M11 12h6"/>', spark:'<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>', chev:'<path d="M9 18l6-6-6-6"/>', tag:'<path d="M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L2 12V2h10l8.6 8.6a2 2 0 010 2.8z"/><circle cx="7" cy="7" r="1.5"/>'
  };
  var svg = function(d, c){ return '<svg' + (c ? ' class="' + c + '"' : '') + ' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };

  /* ── tabs (role) and per-tab history ───────────────────────────── */
  function tabs(){
    var u = me(), menu = (u && window.menuFor && menuFor(u.role)) || [];
    var T = [['home', 'Home'], ['scan', 'Scan']];
    if (menu.indexOf('audit-session') >= 0 || menu.indexOf('reconciliation') >= 0) T.push(['count', 'Count']);
    if (menu.indexOf('inspection') >= 0 || menu.indexOf('workshop') >= 0) T.push(['inspect', 'Inspect']);
    return T;
  }
  var can = function(k){ return tabs().some(function(t){ return t[0] === k; }); };
  var ROOT = { home:{ s:'home' }, scan:{ s:'scan' }, count:{ s:'count' }, inspect:{ s:'ilist' } };
  function resetStacks(){ ST.stacks = {}; Object.keys(ROOT).forEach(function(k){ ST.stacks[k] = [ROOT[k]]; }); }
  resetStacks();
  if (!can(ST.tab)) ST.tab = 'home';
  var top = function(){ var s = ST.stacks[ST.tab]; return s[s.length - 1]; };
  function push(scr){ ST.stacks[ST.tab].push(scr); history.pushState({ mob:1 }, ''); render(); var b = document.querySelector('.mbody'); if (b) b.scrollTop = 0; }
  function go(tab, scr){ ST.tab = tab; if (scr){ ST.stacks[tab] = [ROOT[tab], scr]; history.pushState({ mob:1 }, ''); } save(); render(); }
  function back(){
    if ($('msh')){ if (document.querySelector('#msh [data-sh="x"]')) closeSheet(); return true; }
    var s = ST.stacks[ST.tab];
    if (s.length > 1){ s.pop(); render(); return true; }
    if (ST.tab !== 'home'){ ST.tab = 'home'; save(); render(); return true; }
    return false;
  }
  window.addEventListener('popstate', function(){ if (me() && back()) history.pushState({ mob:1 }, ''); });
  history.replaceState({ mob:0 }, ''); history.pushState({ mob:1 }, '');   /* one entry to catch the first back press */

  /* ── the queue: every action goes through here ─────────────────── */
  var VIA = { QR:'barcode / QR scan', RFID:'RFID / NFC tag', Typed:'typed ID' };
  function waiting(){ return M.mobQueue.filter(function(q){ return q.st === 'waiting'; }); }
  function failed(){ return M.mobQueue.filter(function(q){ return q.st === 'failed'; }); }
  function pending(){ return M.mobQueue.filter(function(q){ return q.st === 'waiting' || q.st === 'failed'; }); }
  /* one attempt: offline → stays waiting · server error (prototype switch) → failed, retry later · else sent or duplicate */
  function attempt(q){
    if (!ST.online) return null;
    if (ST.fail){ q.st = 'failed'; q.tries = (q.tries || 0) + 1; q.err = 'The server didn’t answer (timeout)'; return { t:'Couldn’t send', m:q.label + ' · kept on the phone — retry from the queue' }; }
    return send(q);
  }
  function act(kind, uld, data, label, after){
    var q = { id:'Q' + Date.now().toString(36) + (++ST.n), kind:kind, uld:uld, data:data, label:label, at:(data && data.at) || Date.now(), who:sign(), st:'waiting' };
    q.queuedAt = Date.now(); M.mobQueue.push(q);
    var r = attempt(q);
    /* a count shows each scan's result on its own card — only problems (offline, failed) get a toast */
    if (!(kind === 'count' && q.st === 'sent') && !(kind === 'handover' && q.st !== 'failed')) toast(r ? r.t : 'Saved on the phone', r ? r.m : label + ' · sent when there is signal', q.st === 'failed' ? 'p1' : q.st === 'waiting' ? 'p2' : '');
    save(); if (after) after(); render();
  }
  function flush(){
    var P = pending(); if (!P.length) return;
    var ok = 0, dup = 0, bad = 0; P.forEach(function(q){ attempt(q); if (q.st === 'sent') ok++; else if (q.st === 'dup') dup++; else bad++; });
    toast(bad ? 'Sent ' + ok + ' of ' + P.length : 'All sent', (bad ? bad + ' still failing — try again · ' : '') + (dup ? dup + ' skipped as already recorded · ' : '') + 'event times kept', bad ? 'p1' : ''); save(); render();
  }
  function audit(u, field, from, to, reason, note, at){ M.audit.push({ uld:u.id, at:at, who:sign(), field:field, from:from, to:to, reason:reason, note:note || '' }); }
  /* the gap between when it happened and when it reached the record (BR-007) */
  function late(q){ if (Date.now() - q.at <= MIN) return ''; var backd = q.data && q.data.at, off = q.queuedAt && Date.now() - q.queuedAt > MIN;
    return backd && !off ? 'happened ' + hhmm(q.at) + ', recorded ' + hhmm(Date.now()) : 'happened ' + hhmm(q.at) + ', saved on the phone, sent ' + hhmm(Date.now()); }
  function send(q){
    var u = q.uld && byId(q.uld), d = q.data || {};
    var done = function(t, m){ q.st = 'sent'; q.sentAt = Date.now(); return { t:t, m:m }; };
    var dupe = function(why){ q.st = 'dup'; q.sentAt = Date.now(); q.why = why; return { t:'Already recorded', m:why }; };
    if (q.kind === 'move'){
      if (!u) return dupe('Unit no longer in the register');
      var twin = M.mobQueue.filter(function(x){ return x !== q && x.st === 'sent' && x.kind === 'move' && x.uld === q.uld && x.data.to === d.to && Math.abs(x.at - q.at) < 10 * MIN; })[0];
      if (twin) return dupe(R.uldId(u.id) + ' was already recorded in ' + zn(d.to) + ' at ' + hhmm(twin.at));
      var was = zn(u.zone), miss = u.flags.indexOf('Missing') >= 0;
      if (!u.zone0) u.zone0 = u.zone;
      u.zone = d.to; u.src = 'MOB'; u.conf = null; u.lastSeenMin = Math.round((Date.now() - q.at) / MIN); u.dwellH = 0;
      var fl0 = u.flight, F = d.flight && M.flightByNo[d.flight];
      var unlink = function(){ if (u.flight && M.flightByNo[u.flight]) M.flightByNo[u.flight].ulds = M.flightByNo[u.flight].ulds.filter(function(x){ return x !== u.id; }); delete u.flight; };
      if (F){ if (u.flight !== F.no){ unlink(); u.flight = F.no; F.ulds.push(u.id); } if (!M.mayFly(F.al, u.owner)) u.operator = F.al; }
      if (d.act === 'Load') u.ops = 'Loaded'; else if (d.act === 'Build-up') u.ops = 'Built-up'; else if (d.act === 'Stage') u.ops = F ? 'Assigned' : u.ops;
      else if (d.act === 'Breakdown'){ unlink(); u.ops = 'Empty'; }
      else if (d.act === 'Unload'){ unlink(); if (u.serv === 'Serviceable') u.ops = 'Available'; }
      else if (d.act === 'Receive' || d.act === 'Return'){ if (u.serv === 'Serviceable' && !u.flight) u.ops = 'Available'; }
      if (miss){ u.flags = u.flags.filter(function(f){ return f !== 'Missing'; }); if (u.ops === 'Unknown') u.ops = 'Available'; delete u.recon; M.alerts = M.alerts.filter(function(a){ return !(a.uld === u.id && a.type === 'Missing ULD'); }); }
      u.flags = u.flags.filter(function(f){ return f !== 'Misplaced'; }); M.alerts = M.alerts.filter(function(a){ return !(a.uld === u.id && a.type === 'Wrong location'); });
      audit(u, 'Location', was, zn(d.to), 'Mobile · ' + d.act + (miss ? ' · found' : ''), ['out of ' + was + ' → into ' + zn(d.to), 'read by ' + (VIA[d.via] || VIA.QR), F ? 'flight ' + F.no : '', d.photo ? 'photo attached' : '', late(q)].filter(Boolean).join(' · '), q.at);
      if (F && F.no !== fl0) audit(u, 'Flight link', fl0 || '—', F.no, 'Mobile · ' + d.act, 'canonical flight record', q.at);
      return done(miss ? 'Missing ULD found' : d.act + ' recorded', R.uldId(u.id) + ' · ' + was + ' → ' + zn(d.to) + (miss ? ' · Missing alert closed' : ''));
    }
    if (q.kind === 'count'){
      var s = (M.auditSessions || []).filter(function(x){ return x.id === d.session; })[0]; if (!s || s.status === 'Completed') return dupe('The count was already finished');
      if (d.extra){ if (s.extra.some(function(e){ return e.id === q.uld; })) return dupe(R.uldId(q.uld) + ' was already counted'); s.extra.push({ id:q.uld, at:q.at, how:'mobile' }); }
      else { if (s.counted[q.uld]) return dupe(R.uldId(q.uld) + ' was already counted'); s.counted[q.uld] = { at:q.at, how:'mobile' }; }
      return done('Counted', R.uldId(q.uld) + (d.extra ? ' · not expected here' : ''));
    }
    if (q.kind === 'insp'){
      var it = WSH.worklist().filter(function(x){ return x.key === d.key; })[0]; if (!it) return dupe('This inspection was already done');
      var r = WSH.record(it, d.ans, d.outcome, d.reason, [d.note, late(q)].filter(Boolean).join(' · '));
      return done(r.t, r.m);
    }
    if (q.kind === 'accept' || q.kind === 'dispute'){
      var t = (M.transfers || []).filter(function(x){ return x.id === d.t; })[0];
      if (!t || t.status === 'Completed' || t.status === 'Cancelled') return dupe(d.t + ' was already ' + (t ? t.status.toLowerCase() : 'closed'));
      (t.log = t.log || []);
      if (q.kind === 'dispute'){ if (t.status === 'Disputed') return dupe(t.id + ' was already disputed');
        t.status = 'Disputed'; t.dispute = { reason:d.reason + (d.note ? ' — ' + d.note : ''), by:sign(), at:q.at }; t.log.push({ at:q.at, what:'Disputed on the ramp app · ' + d.reason, who:sign() });
        return done('Handover disputed', t.id + ' · ' + d.reason + ' · ' + t.from + ' is told'); }
      var U = t.ulds.map(byId).filter(Boolean);
      U.forEach(function(x){ var w0 = x.custodian; x.custodian = t.to; audit(x, 'Custodian', w0, t.to, 'Transfer ' + t.id + ' · accepted on the ramp app · ' + d.reason, [d.note, late(q)].filter(Boolean).join(' · '), q.at); });
      if (t.status === 'Disputed') t.log.push({ at:q.at, what:'Dispute settled · ' + d.reason, who:sign() });
      t.status = 'Completed'; t.accepted = { by:sign(), at:q.at };
      return done('Handover accepted', t.id + ' · ' + U.length + ' unit' + (U.length > 1 ? 's' : '') + ' now held by ' + t.to);
    }
    if (q.kind === 'handover'){
      var busy = (M.transfers || []).filter(function(t2){ return (t2.status === 'Pending' || t2.status === 'Disputed') && t2.ulds.some(function(x){ return d.ulds.indexOf(x) >= 0; }); })[0];
      if (busy) return dupe(busy.id + ' already hands over these units');
      var n = (M.transfers || []).length;
      var tr = { id:'TR-' + (5300 + n * 7), luc:'LUC-' + (89000 + n * 13), kind:d.kind || M.transferKind(d.from, d.to), from:d.from, to:d.to, zone:d.zone, ulds:d.ulds.slice(), created:{ by:sign(), at:q.at }, status:'Pending',
        cam:coverage(d.zone).on ? { cam:'CAM-' + d.zone + '-02', at:q.at } : null, cond:d.ulds.map(function(){ return 'Serviceable'; }), log:[{ at:q.at, what:'Sent from the ramp app' + (d.photo ? ' · photo attached' : '') + ' · units checked', who:sign() }] };
      (M.transfers = M.transfers || []).push(tr);
      return done('Sent for acceptance', tr.id + ' · ' + tr.ulds.length + ' unit' + (tr.ulds.length > 1 ? 's' : '') + ' → ' + d.to + ' · custody changes when they accept');
    }
    if (q.kind === 'unknown'){
      if ((M.unknownReads || []).some(function(x){ return x.id === q.uld; })) return dupe(q.uld + ' was already reported');
      (M.unknownReads = M.unknownReads || []).push({ id:q.uld, cam:'Mobile · ' + sign(), zone:d.zone, conf:100, min:Math.round((Date.now() - q.at) / MIN), note:'typed on the ramp app — not in the register' });
      return done('Reported', q.uld + ' sent to Vision Review to register or correct');
    }
    if (q.kind === 'seen'){
      if (!u) return dupe('Unit no longer in the register');
      u.lastSeenMin = Math.round((Date.now() - q.at) / MIN); u.src = 'MOB';
      audit(u, 'Sighting', '—', 'Seen in ' + zn(u.zone), 'Mobile · ' + (VIA[d.via] || VIA.QR), late(q), q.at);
      return done('Sighting recorded', R.uldId(u.id) + ' · seen in ' + zn(u.zone));
    }
    if (q.kind === 'damage'){
      if (!u) return dupe('Unit no longer in the register');
      if (u.maint === 'Awaiting inspection') return dupe(R.uldId(u.id) + ' is already waiting for inspection');
      var wasM = u.maint; u.maint = 'Awaiting inspection'; u.inspReq = { why:d.reason + (d.area ? ' · ' + d.area.toLowerCase() : ''), by:sign(), at:q.at };
      audit(u, 'Maintenance', wasM, 'Awaiting inspection', 'Mobile · ' + d.reason, [d.area ? 'at ' + d.area.toLowerCase() : '', d.note, d.photo ? 'photo attached' : '', late(q)].filter(Boolean).join(' · '), q.at);
      return done('Sent for inspection', R.uldId(u.id) + ' · ' + d.reason);
    }
    return dupe('Unknown action');
  }

  /* ── toast + bottom sheet ──────────────────────────────────────── */
  var tt = null;
  /* the toast sits just above whatever bars are at the bottom (action bar, tab bar) — never on a button */
  function placeToast(){ var x = $('mtoast'); if (!x) return; var off = 12; ['.mfoot', '.mtabs'].forEach(function(q){ var el = document.querySelector('#screen > ' + q); if (el) off += el.offsetHeight; }); x.style.bottom = off + 'px'; }
  function toast(t, m, cls){ var x = $('mtoast'); if (x) x.remove(); x = document.createElement('div'); x.id = 'mtoast'; x.className = 'mtoast' + (cls ? ' ' + cls : ''); x.setAttribute('role', 'status'); x.innerHTML = '<b>' + R.esc(t) + '</b>' + R.esc(m || ''); $('screen').appendChild(x); placeToast(); clearTimeout(tt); tt = setTimeout(function(){ x.remove(); }, 3400); }
  function sheet(o){
    closeSheet(); var ot = $('mtoast'); if (ot) ot.remove();
    var sc = document.createElement('div'); sc.className = 'msheet-s'; sc.id = 'mss';
    var s = document.createElement('div'); s.className = 'msheet'; s.id = 'msh'; s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true'); s.setAttribute('aria-label', o.title);
    var pick = null;
    s.innerHTML = '<div class="grab"></div><header><h3>' + R.esc(o.title) + '</h3>' + (o.sub ? '<p>' + o.sub + '</p>' : '') + '</header><div class="sb2">' +
      (o.from != null ? '<div class="chg"><span><i>Now</i><b>' + o.from + '</b></span>' + svg(IC.move, 'ar') + '<span><i>After</i><b>' + o.to + '</b></span></div>' : '') + (o.body || '') +
      (o.reasons ? '<div class="lbl2">Why</div><div class="mchips" role="radiogroup" aria-label="Reason">' + o.reasons.map(function(r){ return '<button type="button" class="mchip" data-rs="' + R.esc(r) + '" aria-pressed="false">' + R.esc(r) + '</button>'; }).join('') + '</div>' +
        '<textarea id="msh-n" placeholder="Note (optional)"></textarea><p class="lock">Saved with your name and the time — can’t be edited later.</p>' : '') +
      '</div>' + (o.reasons || !o.required ? '<div class="sfoot">' + (o.reasons ? '<button class="mbtn ' + (o.danger ? 'danger' : 'prim') + '" type="button" data-sh="ok" disabled>' + R.esc(o.confirm || 'Confirm') + '</button>' : '') +
        (o.required ? '' : '<button class="mbtn ghost" type="button" data-sh="x">' + (o.reasons ? 'Cancel' : 'Close') + '</button>') + '</div>' : '');
    $('screen').appendChild(sc); $('screen').appendChild(s);
    if (!o.required) sc.onclick = closeSheet;
    s.addEventListener('click', function(e){
      var r = e.target.closest('[data-rs]'); if (r){ pick = r.dataset.rs; s.querySelectorAll('[data-rs]').forEach(function(x){ x.setAttribute('aria-pressed', x === r); }); s.querySelector('[data-sh="ok"]').disabled = false; return; }
      var b = e.target.closest('[data-sh]'); if (!b || b.disabled) return;
      if (b.dataset.sh === 'x') return closeSheet();
      var n = ($('msh-n') || {}).value || ''; closeSheet(); o.onOk(pick, n.trim());
    });
    if (o.wire) o.wire(s);
  }
  function closeSheet(){ var a = $('msh'), b = $('mss'); if (a) a.remove(); if (b) b.remove(); }
  /* one row for every list in the app. A row with a tag gets a fixed-size icon tile coloured by
     kind (titles always line up), a small coloured label above the title, a detail line that
     wraps to two lines instead of being cut, and an optional pill on the right (due time). */
  var KINDS = {
    '✦ AI':['ai', 'spark', 'AI inspection'], 'RTS':['rts', 'inspect', 'Return to service'], 'Requested':['insp', 'inspect', 'Inspection requested'], 'Periodic':['insp', 'inspect', 'Periodic inspection'],
    'Count':['count', 'count', 'Count in progress'], 'Handover':['hand', 'give', 'Handover to accept'], 'Disputed':['warn', 'give', 'Disputed handover'],
    'Damage?':['bad', 'warn', 'Possible damage'], 'Unserviceable':['bad', 'warn', 'Unserviceable'], 'Wrong zone':['warn', 'pin', 'Wrong zone'], 'Idle':['warn', 'clock', 'Idle too long']
  };
  var row = function(attrs, tag, b, s2, r){
    var k = tag && (KINDS[tag[0]] || [tag[1] === 'p1' ? 'bad' : tag[1] === 'p2' ? 'warn' : 'insp', 'inspect', tag[0]]);
    /* a due time goes under the detail (full width, never squeezes it); red when overdue */
    var due = r && r.indexOf('<svg') !== 0 ? r.replace(/<[^>]+>/g, '') : '', right = r && !due ? r : svg(IC.chev, 'chev');
    return '<button class="mli' + (k ? ' task' : '') + '" type="button" ' + attrs + '>' +
      (k ? '<span class="lic k-' + k[0] + '">' + svg(IC[k[1]]) + '</span>' : '') +
      '<span class="t">' + (k ? '<i class="eb k-' + k[0] + '">' + R.esc(k[2]) + '</i>' : '') + '<b>' + b + '</b>' + (s2 ? '<span>' + s2 + '</span>' : '') + (due ? '<em class="due' + (/overdue/i.test(due) ? ' late' : '') + '">' + svg(IC.clock) + due + '</em>' : '') + '</span>' +
      '<span class="r">' + right + '</span></button>';
  };
  /* big airports hold 40,000+ units: every count on screen is grouped (1,526), every long list
     is searchable and shows a page at a time, badges stop at 99+ */
  var N = function(n){ return R.num(n); };
  function refocus(){ var f = ST.qFocus && $(ST.qFocus); if (f){ f.focus(); var v = f.value; f.value = ''; f.value = v; } ST.qFocus = null; }
  var qfld = function(id, val, ph, n){ return '<label class="mq">' + svg(IC.search || IC.scan) + '<input id="' + id + '" type="search" autocomplete="off" spellcheck="false" placeholder="' + ph + '" value="' + R.esc(val || '') + '" aria-label="' + ph + '">' + (val ? '<button type="button" class="mqx" data-qx="' + id + '" aria-label="Clear">×</button>' : '') + '</label>'; };
  var more = function(key, left, step){ return left > 0 ? '<button type="button" class="mmore" data-more="' + key + '">Show ' + Math.min(step, left) + ' more <i>' + N(left) + ' left</i></button>' : ''; };
  var hit = function(id, q){ return !q || id.indexOf(q) >= 0; };
  var QK = function(v){ return (v || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); };
  /* zone sheets: a filter field once the list is long; rows filter in place */
  var zq = function(n){ return n > 12 ? '<label class="mq">' + svg(IC.search || IC.scan) + '<input id="z-q" type="search" autocomplete="off" placeholder="Find a zone — name or code" aria-label="Find a zone"></label>' : ''; };
  function zfilter(s){ var f = s.querySelector('#z-q'); if (!f) return; f.addEventListener('input', function(){ var q = f.value.trim().toLowerCase(), n = 0;
    s.querySelectorAll('.mlist .mli').forEach(function(r){ var on = !q || r.textContent.toLowerCase().indexOf(q) >= 0; r.hidden = !on; if (on) n++; });
    var e = s.querySelector('.zq0'); if (e) e.hidden = n > 0; }); }
  /* where am I — required after sign-in, offered again after 30 min idle */
  function whereSheet(o){
    o = o || {};
    var mine = myZones(), Z = mine.concat(M.zones.filter(function(z){ return mine.indexOf(z) < 0 && !z.closed; }));
    sheet({ title:o.title || 'Where are you?', sub:o.sub || 'Used for sightings, moves and counts', required:o.required,
      body:(o.keep ? '<button class="mbtn prim" type="button" data-hz="' + ST.here + '">Yes — still at ' + R.esc(zn(ST.here)) + '</button><div class="lbl2">Somewhere else</div>' : '') + zq(Z.length) +
        '<div class="mlist">' + Z.map(function(z){ var c = coverage(z.id); return '<button class="mli' + (z.id === ST.here && !o.required ? ' on' : '') + '" type="button" data-hz="' + z.id + '"><span class="t"><b>' + R.esc(z.name) + '</b><span>' + R.esc(z.id) + (mine.indexOf(z) >= 0 ? ' · your area' : '') + (c.on ? ' · cameras' : ' · no camera') + '</span></span><span class="r">' + (z.id === ST.here && !o.required ? svg(IC.check, 'ok') : '') + '</span></button>'; }).join('') + '</div><div class="mempty zq0" hidden>No zone matches.</div>',
      wire:function(s){ zfilter(s); s.addEventListener('click', function(ev){ var h = ev.target.closest('[data-hz]'); if (!h) return; ST.here = h.dataset.hz; ST.mv.to = null; ST.last = Date.now(); closeSheet(); save(); render(); }); } });
  }
  function syncSheet(){
    var W = waiting(), F = failed(), S = M.mobQueue.filter(function(q){ return q.st === 'sent' || q.st === 'dup'; }).slice(-10).reverse(), P = W.length + F.length;
    var item = function(q, st){ return '<div class="mli"><span class="qdot ' + st + '"></span><span class="t"><b>' + R.esc(q.label) + '</b><span>' + (st === 'failed' ? R.esc(q.err) + ' · tried ' + q.tries + '×' : st === 'dup' ? 'skipped — ' + R.esc(q.why) : st === 'sent' ? 'happened ' + hhmm(q.at) + (q.sentAt - q.at > MIN ? ' · sent ' + hhmm(q.sentAt) : '') : 'happened ' + hhmm(q.at)) + '</span></span>' +
      (st === 'failed' && ST.online ? '<button class="mbtn sm tiny" type="button" data-sy="retry" data-q="' + q.id + '">Retry</button>' : '<span class="r qst ' + st + '">' + { waiting:'waiting', sent:'sent', dup:'duplicate', failed:'failed' }[st] + '</span>') + '</div>'; };
    var cap = function(A, st){ return A.slice(0, 15).map(function(q){ return item(q, st || q.st); }).join('') + (A.length > 15 ? '<div class="mli more"><span class="t"><span>and ' + N(A.length - 15) + ' more — all are kept in order</span></span></div>' : ''); };
    sheet({ title:!ST.online ? 'No signal' : F.length ? N(F.length) + ' couldn’t be sent' : 'Connected', sub:P ? N(P) + ' action' + (P > 1 ? 's' : '') + ' kept on the phone — the time each one happened is kept.' : 'Everything is sent.',
      body:(P && ST.online ? '<button class="mbtn prim" type="button" data-sy="flush">' + (F.length ? 'Retry all ' + N(P) : 'Send ' + N(P) + ' now') + '</button>' : '') +
        (F.length ? '<div class="lbl2">Couldn’t send · ' + N(F.length) + '</div><div class="mlist">' + cap(F, 'failed') + '</div>' : '') +
        (W.length ? '<div class="lbl2">Waiting for signal · ' + N(W.length) + '</div><div class="mlist">' + cap(W, 'waiting') + '</div>' : '') +
        (S.length ? '<div class="lbl2">Sent</div><div class="mlist">' + S.map(function(q){ return item(q, q.st); }).join('') + '</div>' : '') +
        '<p class="lock">The same unit recorded twice in the same place within 10 minutes is sent once.</p>' +
        '<div class="lbl2">Prototype</div><div class="mrow"><button class="mbtn sm" type="button" data-sy="sig">' + (ST.online ? 'Lose signal' : 'Signal back') + '</button><button class="mbtn sm" type="button" data-sy="fail">' + (ST.fail ? 'Server back' : 'Server error') + '</button></div>',
      wire:function(s){ s.addEventListener('click', function(ev){ var b = ev.target.closest('[data-sy]'); if (!b) return;
        if (b.dataset.sy === 'retry'){ var q = M.mobQueue.filter(function(x){ return x.id === b.dataset.q; })[0]; closeSheet(); var r = attempt(q); toast(r.t, r.m, q.st === 'failed' ? 'p1' : ''); save(); render(); return syncSheet(); }
        closeSheet(); if (b.dataset.sy === 'flush') return flush();
        if (b.dataset.sy === 'fail'){ ST.fail = !ST.fail; save(); toast(ST.fail ? 'Server error (prototype)' : 'Server back', ST.fail ? 'Sends will fail until you switch it back' : 'Retry from the queue', ST.fail ? 'p1' : ''); return render(); }
        setSignal(!ST.online); }); } });
  }
  function setSignal(on){ ST.online = on; save(); if (on && pending().length) return flush(); toast(on ? 'Signal is back' : 'No signal', on ? '' : 'Keep working — actions are kept on the phone', on ? '' : 'p2'); render(); }

  /* ── render ─────────────────────────────────────────────────────── */
  var TITLE = { scan:'Scan', card:'ULD', move:'Move', count:'Count', ilist:'Inspect', insp:'Inspection', hand:'Handover', give:'Hand over', gdone:'Hand over sent', dmg:'Report damage', crun:'Counting', cfin:'Finish counting', cdone:'Count sent' };
  function render(){
    var scr = $('screen'), u = me(), P = pending().length, F = failed().length, keep = $('mtoast'), sh = $('msh'), shs = $('mss');
    if (ss.get('uld.mob.skin') === 'night') document.documentElement.removeAttribute('data-view'); else document.documentElement.setAttribute('data-view', 'day');
    var th = null; try { th = localStorage.getItem('uld.theme'); } catch (e){}   /* the colour theme chosen in the console */
    if (th && th !== 'green') document.documentElement.setAttribute('data-theme', th); else document.documentElement.removeAttribute('data-theme');
    var T = u ? top() : null, depth = u ? ST.stacks[ST.tab].length : 1, dark = u && (T.s === 'home' || T.s === 'scan');
    var bar = '<div class="sbar' + (dark ? ' on-dark' : '') + '"><span>' + hhmm(Date.now()) + '</span><button class="sig' + (ST.online ? '' : ' off') + '" type="button" data-x="sync" aria-label="Signal and sending">' +
      (F ? '<em class="p1">' + F + ' failed</em>' : P ? '<em>' + P + ' waiting</em>' : '') + '<span class="bars' + (ST.online ? '' : ' none') + '"><i></i><i></i><i></i><i></i></span><b>' + (ST.online ? '4G' : 'No signal') + '</b></button></div>';
    if (!u){ scr.innerHTML = bar + login(); scr.className = 'screen'; return; }
    var body = ({ home:homeView, scan:scanView, card:cardView, move:moveView, count:countView, ilist:ilistView, insp:inspView, hand:handView, give:giveView, gdone:gdoneView, dmg:dmgView, crun:crunView, cfin:cfinView, cdone:cdoneView })[T.s](T);
    var inner = depth > 1;
    scr.className = 'screen s-' + T.s;
    scr.innerHTML = bar +
      (body.hero ? '' : '<header class="mhd' + (inner ? ' inner' : '') + (dark ? ' on-dark' : '') + '">' + (inner ? '<button class="mback" type="button" data-x="back" aria-label="Back">' + svg(IC.back) + '</button>' : '') +
        '<div class="ttl"><h2>' + (body.title || TITLE[T.s]) + '</h2>' + (body.sub ? '<p>' + body.sub + '</p>' : '') + '</div>' + (body.act || '') +
        '</header>') +
      (!ST.online && !body.hero ? '<button class="moff" type="button" data-x="sync">' + svg(IC.warn) + '<span><b>No signal</b> — ' + (P ? N(P) + ' kept on the phone' : 'keep working, actions are kept') + '</span></button>' : '') +
      (F && ST.online && !body.hero ? '<button class="moff fail" type="button" data-x="sync">' + svg(IC.warn) + '<span><b>' + N(F) + ' couldn’t be sent</b> — tap to retry</span></button>' : '') +
      body.html + (body.foot ? '<div class="mfoot">' + body.foot + '</div>' : '') +
      (inner ? '' : tabbar(u, P));
    if (sh){ scr.appendChild(shs); scr.appendChild(sh); }
    if (keep){ scr.appendChild(keep); placeToast(); }
    if (body.after) body.after();
  }
  /* tab bar: the role's tabs either side of a raised Scan button */
  function tabbar(u, P){
    var T = tabs().filter(function(t){ return t[0] !== 'scan'; }).concat([['me', 'Me']]), half = Math.ceil(T.length / 2), L = T.slice(0, half), Rr = T.slice(half);
    var badge = function(k){ return k === 'home' ? forMe().length + P : k === 'inspect' && /Inspector|Workshop/.test(u.role) ? WSH.worklist().filter(inMine).length : 0; };
    var initials = u.name.split(' ').map(function(x){ return x[0]; }).join('').slice(0, 2);
    var b = function(t){
      if (t[0] === 'me') return '<button type="button" class="mtab me" data-x="me" aria-label="You · ' + R.esc(u.name) + ' — profile and settings"><span class="av">' + initials + '</span><span>Me</span></button>';
      var n = badge(t[0]); return '<button type="button" class="mtab" data-tab="' + t[0] + '"' + (ST.tab === t[0] ? ' aria-current="page"' : '') + '>' + svg(IC[t[0]]) + '<span>' + t[1] + '</span>' + (n ? '<i class="nb' + (n > 99 ? ' w' : '') + '" aria-label="' + N(n) + ' waiting">' + (n > 99 ? '99+' : n) + '</i>' : '') + '</button>'; };
    var cols = L.length + Rr.length + 1;
    return '<nav class="mtabs" style="grid-template-columns:repeat(' + cols + ',1fr)" aria-label="App">' + L.map(b).join('') +
      (ST.tab === 'scan' && top().s === 'scan' ? '<button type="button" class="mfab shutter" data-x="scan" aria-current="page" aria-label="' + (ST.via === 'RFID' ? 'Read the tag' : 'Scan the barcode') + '">' + svg(IC.scan) + '<span>Scan</span></button>' :
        '<button type="button" class="mfab" data-x="fab"' + (ST.tab === 'scan' ? ' aria-current="page"' : '') + ' aria-label="Scan a ULD">' + svg(IC.scan) + '<span>Scan</span></button>') + Rr.map(b).join('') + '</nav>';
  }
  function login(){
    return '<div class="login"><div class="lhero"><div class="logo"><i></i>ULD Ramp</div><h1>Every ULD, in the right place.</h1><p>Scan, move and count units, hand them over and inspect them — with or without signal.</p></div>' +
      '<div class="lform"><label class="mfld"><span class="lbl">Who is using this phone (prototype)</span><select id="lg-who">' + people.map(function(p){ return '<option value="' + p.id + '"' + (p.sign === 'R. Pillai' ? ' selected' : '') + '>' + R.esc(p.name) + ' · ' + R.esc(p.role) + '</option>'; }).join('') + '</select></label>' +
      '<button class="mbtn prim" type="button" data-x="login">Sign in with BOM Airport ID</button><p class="lock">Single sign-on — the same account as the console. Your role decides what you see and can do.</p></div></div>';
  }

  /* ── Home ──────────────────────────────────────────────────────── */
  var LOADED = Date.now();
  function shiftLeft(){ var s = M.shift || { start:'06:00', sinceMin:0 }; var since = s.sinceMin + (Date.now() - LOADED) / MIN, end = (+s.start.slice(0, 2) + 8) % 24;
    return { end:String(end).padStart(2, '0') + ':00', left:Math.max(0, 480 - since), pct:Math.min(1, since / 480) }; }
  function attention(z){
    return M.ulds.filter(function(u){ return u.zone === z && (u.flags.indexOf('Damage suspected') >= 0 || u.flags.indexOf('Dwell exceeded') >= 0 || u.flags.indexOf('Misplaced') >= 0 || (u.serv === 'Unserviceable' && u.ops !== 'Empty')); })
      .map(function(u){ var f = u.flags.indexOf('Damage suspected') >= 0 ? ['Damage?', 'p1', 'Cameras flagged possible damage'] : u.flags.indexOf('Misplaced') >= 0 ? ['Wrong zone', 'p2', 'Recorded somewhere else'] : u.serv === 'Unserviceable' ? ['Unserviceable', 'p1', 'Must not be loaded'] : ['Idle', 'p2', 'Idle ' + Math.round(u.dwellH) + ' h — past the dwell limit'];
        return { u:u, tag:f[0], cls:f[1], why:f[2], rank:f[1] === 'p1' ? 0 : 1 }; })
      .sort(function(a, b){ return a.rank - b.rank; });
  }
  function tasks(){
    var L = [], z = ST.here;
    forMe().forEach(function(t){ var age = (Date.now() - t.created.at) / MIN; L.push({ k:'hand', id:t.id, ic:IC.give, rank:t.status === 'Disputed' ? 1 : age > 30 ? 0 : 2, tag:t.status === 'Disputed' ? ['Disputed', 'p2'] : ['Handover', ''],
      title:'Accept ' + t.id + ' from ' + t.from, rowTitle:t.id + ' · from ' + R.esc(t.from), sub:N(t.ulds.length) + ' unit' + (t.ulds.length > 1 ? 's' : '') + ' · sent ' + R.ago(age), btn:t.status === 'Disputed' ? 'Settle and accept' : 'Check and accept', attr:'data-hand="' + t.id + '"' }); });
    if (can('count')) (M.auditSessions || []).filter(function(s){ return s.status === 'In progress' && myZones().some(function(x){ return x.id === s.zone; }); }).forEach(function(s){
      var E = M.ulds.filter(function(x){ return x.zone === s.zone; }).length, c = Object.keys(s.counted).length;
      L.push({ k:'count', id:s.id, ic:IC.count, rank:s.zone === z ? 1 : 3, tag:['Count', ''], title:'Continue the count in ' + zn(s.zone), rowTitle:R.esc(zn(s.zone)), sub:N(c) + ' of ' + N(E) + ' found · ' + s.id, btn:'Continue counting', attr:'data-cnt="' + s.zone + '"' }); });
    if (can('inspect')) WSH.worklist().filter(inMine).forEach(function(it){
      L.push({ k:'insp', id:it.key, ic:IC.inspect, rank:it.urgent || it.cls === 'p2' ? 1 : (byId(it.uld) || {}).zone === z ? 2 : 4, tag:[it.tag, it.kind === 'ai' ? 'ai' : it.kind === 'rts' ? 'rts' : ''],
        title:'Inspect ' + R.uldId(it.uld), rowTitle:'<span class="mono">' + R.uldId(it.uld) + '</span>', sub:it.why + ' · ' + zn((byId(it.uld) || {}).zone), btn:'Start inspection', attr:'data-ins="' + it.key + '"' }); });
    var hasInsp = {}; L.forEach(function(t){ if (t.k === 'insp'){ var w = WSH.worklist().filter(function(x){ return x.key === t.id; })[0]; if (w) hasInsp[w.uld] = 1; } });
    attention(z).filter(function(a){ return !hasInsp[a.u.id]; }).slice(0, 3).forEach(function(a){ L.push({ k:'unit', id:a.u.id, ic:IC.warn, rank:a.rank ? 3 : 2, tag:[a.tag, a.cls], title:'Check ' + R.uldId(a.u.id), rowTitle:'<span class="mono">' + R.uldId(a.u.id) + '</span>', sub:a.why + ' · here in ' + zn(z), btn:'Open the unit', attr:'data-u="' + a.u.id + '"' }); });
    return L.sort(function(a, b){ return a.rank - b.rank; });
  }
  function greet(){ var h = new Date(Date.now() + 330 * MIN).getUTCHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }
  function homeView(){
    var u = me(), P = pending(), sh = shiftLeft(), L = tasks(), nx = L[0], rest = L.slice(1);
    var zone = M.zoneById[ST.here] || {}, here = M.ulds.filter(function(x){ return x.zone === ST.here; }).length, att = attention(ST.here), cap = zone.cap || 0, fill = cap ? here / cap : 0, cov = coverage(ST.here);
    var today = M.mobQueue.filter(function(q){ return q.who === sign() && q.st === 'sent' && Date.now() - q.at < 16 * 3600e3; });
    var cnt = function(k){ return today.filter(function(q){ return k.indexOf(q.kind) >= 0; }).length; };
    var QA = [['qa-move', IC.move, 'Move'], ['qa-give', IC.give, 'Hand over']];
    if (can('count')) QA.push(['qa-count', IC.count, 'Count']);
    if (can('inspect')) QA.push(['qa-insp', IC.inspect, 'Inspect']);
    QA.push(['qa-dmg', IC.warn, 'Damage']);
    if (!may('transfer')) QA = QA.filter(function(q){ return q[0] !== 'qa-give'; });
    if (!may('move')) QA = QA.filter(function(q){ return q[0] !== 'qa-move'; });
    var html = '<div class="mbody home">' +
      /* compact hero: one line of greeting, one line of who you are, one row of place + shift */
      '<section class="hero"><div class="htop"><h2>' + greet() + ', ' + R.esc(u.name.split(' ')[0]) + '</h2><p class="hr">' + R.esc(u.role) + ' · ' + R.esc(M.orgName ? M.orgName(u.org) : u.org) + '</p></div>' +
        '<div class="hmeta"><button type="button" class="hchip" data-x="here" aria-label="You’re at ' + R.esc(zone.short || zn(ST.here)) + ' — change">' + svg(IC.pin) + '<b>' + R.esc(zone.short || zn(ST.here)) + '</b>' + svg(IC.chev, 'dd') + '</button>' +
          '<div class="hchip ro" title="Shift ends ' + sh.end + '">' + svg(IC.clock) + '<b>' + R.mins(Math.round(sh.left)) + '</b><i>left · ends ' + sh.end + '</i></div></div>' +
        '<div class="hshift"><i style="width:' + Math.round(sh.pct * 100) + '%"></i></div>' +
        (!ST.online || P.length ? '<button class="hq' + (failed().length ? ' fail' : '') + '" type="button" data-x="sync">' + svg(IC.warn) + '<span>' + (!ST.online ? '<b>No signal.</b> ' : '') + (P.length ? N(P.length) + ' action' + (P.length > 1 ? 's' : '') + (failed().length ? ' couldn’t be sent — retry' : ' kept on the phone') : 'Keep working — actions are kept on the phone') + '</span></button>' : '') +
      '</section>' +
      (nx ? '<section class="dnext"><div class="dtop"><span class="dk">Do next</span><span class="tag ' + (nx.tag[1] || '') + '">' + R.esc(nx.tag[0]) + '</span></div>' +
          '<div class="dmain"><span class="dic">' + svg(nx.ic) + '</span><div><h3>' + R.esc(nx.title) + '</h3><p>' + R.esc(nx.sub) + '</p></div></div>' +
          '<button class="mbtn prim" type="button" ' + nx.attr + '>' + R.esc(nx.btn) + '</button></section>' :
        '<section class="dnext clear"><div class="dmain"><span class="dic ok">' + svg(IC.check) + '</span><div><h3>All clear</h3><p>Nothing is waiting for you. Scan units as you move them.</p></div></div></section>') +
      '<div class="qrow">' + QA.slice(0, 4).map(function(q){ return '<button class="qa" type="button" data-x="' + q[0] + '"><span>' + svg(q[1]) + '</span>' + q[2] + '</button>'; }).join('') + '</div>' +
      /* your zone: name + plain status, three labelled figures, a labelled bar, what needs a look */
      (function(){
        var free = Math.max(0, cap - here), st = !cap ? ['', ''] : fill > 1 ? ['p1', 'Over by ' + N(here - cap)] : here >= cap ? ['p1', 'Full'] : fill >= .9 ? ['p2', 'Nearly full'] : ['ok', 'Room for ' + N(free)];
        return '<section class="zcard2"><div class="zhd"><div><i>Your zone</i><b>' + R.esc(zone.name || zn(ST.here)) + '</b></div>' + (st[1] ? '<span class="zst ' + st[0] + '">' + st[1] + '</span>' : '') + '</div>' +
          '<div class="zfig"><div><b class="mono">' + N(here) + '</b><span>units here</span></div><div><b class="mono">' + (cap ? N(free) : '—') + '</b><span>free place' + (free === 1 ? '' : 's') + '</span></div>' +
            '<div class="' + (cov.on ? '' : 'nocam') + '"><b class="mono">' + (cov.on || '0') + '</b><span>' + (cov.on ? 'cameras recording' : 'no camera — record moves') + '</span></div></div>' +
          (cap ? '<div class="zbar2"><i class="' + st[0] + '" style="width:' + Math.min(100, fill * 100) + '%"></i></div><p class="zcap"><b>' + Math.round(fill * 100) + '% full</b> · capacity ' + N(cap) + '</p>' : '') +
          (att.length ? '<div class="zneed"><i>Needs a look · ' + N(att.length) + '</i><div class="mlist flat">' + att.slice(0, 3).map(function(a2){ return row('data-u="' + a2.u.id + '"', [a2.tag, a2.cls], '<span class="mono">' + R.uldId(a2.u.id) + '</span>', R.esc(a2.why)); }).join('') + '</div></div>' :
            '<p class="zok">' + svg(IC.check) + 'Nothing in this zone needs a look</p>') + '</section>';
      })() +
      (rest.length ? (function(){
        var by = { hand:0, count:0, insp:0, unit:0 }; rest.forEach(function(t){ by[t.k]++; });
        var nm = { hand:['handover', 'handovers'], count:['count', 'counts'], insp:['inspection', 'inspections'], unit:['unit to check', 'units to check'] };
        var bd = Object.keys(by).filter(function(k){ return by[k]; }).map(function(k){ return '<b>' + N(by[k]) + '</b> ' + nm[k][by[k] > 1 ? 1 : 0]; }).join(' · ');
        var top5 = rest.slice(0, 5), insLeft = by.insp - top5.filter(function(t){ return t.k === 'insp'; }).length;
        return '<section class="blk"><div class="bhd"><h4>Also waiting · ' + N(rest.length) + '</h4></div><p class="hbd">' + bd + '</p><div class="mlist flat">' + top5.map(function(t){ return row(t.attr, t.tag, t.rowTitle || R.esc(t.title), R.esc(t.sub)); }).join('') +
          (insLeft > 0 && can('inspect') ? row('data-tab="inspect"', null, 'See all ' + N(by.insp) + ' inspections', N(insLeft) + ' more — filter by kind or find an ID') : '') + '</div></section>'; })() : '') +
      '<section class="blk"><div class="bhd"><h4>Today you</h4></div><div class="htoday"><div><b>' + cnt(['seen', 'move']) + '</b><span>moves & scans</span></div><div><b>' + cnt(['accept', 'dispute', 'handover']) + '</b><span>handovers</span></div><div><b>' + cnt(['count']) + '</b><span>counted</span></div>' +
        (can('inspect') ? '<div><b>' + cnt(['insp']) + '</b><span>inspections</span></div>' : '') + '</div></section>' +
      '</div>';
    return { html:html, hero:true };
  }

  /* ── Scan — the camera fills the top (tap it, or the centre button, to scan);
     barcode / RFID switch and torch float on it; where you are sits on its edge;
     typing an ID decodes each part as you type; scanned today below. ── */
  var VALID = /^[A-Z]{3}\d{4,5}[A-Z0-9]{2}$/;
  function check(id){ return { type:!!M.typeById[id.slice(0, 3)], owner:!!M.ownerById[id.slice(-2)], shape:VALID.test(id) }; }
  /* the ID in three parts: type (3 letters) · serial (4–5 digits) · owner (2 characters) */
  function parts(id){
    var t = id.slice(0, 3), rest = id.slice(3), m = /^(\d{0,5})(.*)$/.exec(rest), ser = m[1], own = m[2].slice(0, 2), T = M.typeById[t], O = own.length === 2 ? M.ownerById[own] : null;
    return [
      { v:t, lab:'Type', ok:t.length === 3 ? !!T : null, say:t.length === 3 ? (T ? T.name : 'unknown type') : '3 letters' },
      { v:ser, lab:'Serial', ok:ser.length >= 4 ? true : ser.length ? null : null, say:ser.length >= 4 ? 'serial' : '4–5 digits' },
      { v:own, lab:'Owner', ok:own.length === 2 ? !!O : null, say:own.length === 2 ? (O ? O.name : 'unknown owner') : '2 letters' }
    ];
  }
  function scanView(){
    var rf = ST.via === 'RFID', cov = coverage(ST.here), id = ST.typed, v = id ? check(id) : null;
    var purpose = ST.intent ? { move:'Scan the unit you’re moving', give:'Scan the unit you’re handing over', damage:'Scan the damaged unit' }[ST.intent] : null;
    var P = id ? parts(id) : null;
    var html = '<div class="mbody scan2">' +
      '<section class="cam' + (rf ? ' rf' : '') + (ST.torch ? ' lit' : '') + '" data-x="scan" role="button" aria-label="' + (rf ? 'Read the tag' : 'Scan the barcode') + '">' +
        '<div class="camtop"><div class="mseg sm" role="group" aria-label="How to read the unit">' + [['QR', 'Barcode / QR'], ['RFID', 'RFID / NFC']].map(function(o){ return '<button type="button" data-via="' + o[0] + '" aria-pressed="' + ((ST.via || 'QR') === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>' +
          (rf ? '' : '<button type="button" class="torch" data-x="torch" aria-pressed="' + !!ST.torch + '" aria-label="Torch">' + svg(IC.torch) + '</button>') + '</div>' +
        (purpose ? '<div class="hint-int"><b>' + purpose + '</b><button type="button" data-x="intent-x">Just scan</button></div>' : '') +
        (rf ? '<div class="camc"><span class="tagw"><i></i><i></i><i></i>' + svg(IC.tag, 'tg') + '</span><p>Hold the top of the phone near the tag</p></div>'
            : '<div class="camc"><div class="frame"><span class="cn a"></span><span class="cn b"></span><span class="cn c"></span><span class="cn d"></span><span class="line"></span><span class="plate">AKE 12345 EK</span></div><p>Point at the barcode on the ID plate — <b>tap to scan</b></p></div>') +
        '<button type="button" class="camloc" data-x="here">' + svg(IC.pin) + '<span><b>' + R.esc(zn(ST.here)) + '</b> · ' + (cov.on ? cov.on + ' cameras record moves here' : 'no camera — record moves on the phone') + '</span><i>Change</i></button>' +
      '</section>' +
      '<section class="typer"><div class="bhd"><h4>Can’t scan? Type the ID</h4></div>' +
        '<div class="idin"><input id="m-id" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="AKE 12345 EK" value="' + R.esc(id) + '" maxlength="12" aria-describedby="idparts"><button class="mbtn prim sm" type="button" data-x="look"' + (v && v.shape ? '' : ' disabled') + '>Find</button></div>' +
        '<div class="idparts" id="idparts">' + (P || parts('')).map(function(x){ return '<div class="' + (x.ok === true ? 'ok' : x.ok === false ? 'no' : '') + '"><b class="mono">' + (x.v || '···'.slice(0, x.lab === 'Owner' ? 2 : 3)) + '</b><span>' + x.lab + '</span><i>' + R.esc(x.say) + '</i></div>'; }).join('') + '</div>' +
        (v && v.shape && !(v.type && v.owner) ? '<p class="hint">The format is right but ' + (!v.type ? 'the type' : 'the owner code') + ' isn’t known — check the plate, or report it after Find.</p>' : '') +
      '</section>' +
      (ST.recent.length ? '<section class="blk typer2"><div class="bhd"><h4>Scanned today</h4></div><div class="mlist flat">' + ST.recent.slice(0, 5).map(function(rid){ var x = byId(rid); return row('data-u="' + rid + '"', null, '<span class="mono">' + R.uldId(rid) + '</span>', x ? R.esc(zn(x.zone)) + ' · ' + x.serv : 'not in the register'); }).join('') + '</div></section>' : '') +
      '</div>';
    return { html:html, title:'Scan a ULD', after:function(){ var f = $('m-id'); if (f && ST.focusId){ f.focus(); f.setSelectionRange(f.value.length, f.value.length); ST.focusId = false; } } };
  }

  /* ── Unit card ("passport") ────────────────────────────────────── */
  function cardView(T){
    var u = byId(T.id), miss = u.flags.indexOf('Missing') >= 0, dmg = u.flags.indexOf('Damage suspected') >= 0, bad = u.serv !== 'Serviceable', elsewhere = u.zone !== ST.here && u.zone !== 'FLT';
    var w = can('inspect') && WSH.worklist().filter(function(x){ return x.uld === u.id; })[0], ho = forMe().filter(function(t){ return t.ulds.indexOf(u.id) >= 0; })[0];
    var out = (M.transfers || []).filter(function(t){ return (t.status === 'Pending' || t.status === 'Disputed') && t.ulds.indexOf(u.id) >= 0 && t.from === myOrg(); })[0];
    var mine = u.custodian === myOrg(), f = u.flight && M.flightByNo[u.flight];
    var tone = bad ? 'p1' : miss ? 'p1' : dmg || elsewhere ? 'p2' : 'ok';
    /* the one thing to say about this unit */
    var msg = ho ? ['ok', 'Handover ' + ho.id + ' from ' + ho.from, 'Waiting for you to accept — custody changes when you do.'] :
      miss ? ['p1', 'Marked missing', 'If it’s here in front of you, record it as found — the Missing alert closes.'] :
      bad ? ['p1', u.serv, 'Don’t load or build up this unit.'] :
      elsewhere ? ['p2', 'Recorded in ' + zn(u.zone), 'You’re at ' + zn(ST.here) + '. If it’s here, move it here.'] :
      out ? ['', 'You’re handing this over', out.id + ' — waiting for ' + out.to + ' to accept.'] :
      dmg ? ['p2', 'Possible damage', 'Cameras flagged it — an inspection is waiting.'] : null;
    var main = ho ? (may('accept') ? '<button class="mbtn prim" type="button" data-hand="' + ho.id + '">Open handover</button>' : '') :
      (miss || elsewhere) ? (may('move') ? '<button class="mbtn prim" type="button" data-x="here-move">' + (miss ? 'It’s here — record as found' : 'Move it to ' + R.esc((M.zoneById[ST.here] || {}).short || zn(ST.here))) + '</button>' : '') :
      '<button class="mbtn prim" type="button" data-x="seen">Seen here — confirm</button>';
    var noAct = !main ? '<p class="perm">Your role can’t ' + (ho ? 'accept handovers' : 'record moves') + ' — ask ULD Control.</p>' : '';
    var more = [];
    if (may('move')) more.push(['to-move', IC.move, 'Move…', 'record where it went and what happened']);
    if (giveable(u) && may('transfer')) more.push(['to-give', IC.give, 'Hand over…', 'to another handler or the owner']);
    if (w) more.push(['ins:' + w.key, IC.inspect, 'Inspect', w.why]); else more.push(['dmg', IC.warn, 'Report damage', 'send it for inspection']);
    var html = '<div class="mbody card">' +
      '<section class="pass t-' + tone + '"><div class="pband"></div><div class="pid">' + R.uldId(u.id) + '</div><div class="psub">' + R.esc((M.typeById[u.type] || {}).name || u.type) + ' · owner ' + R.esc((M.ownerById[u.owner] || {}).name || u.owner) + '</div>' +
        '<div class="uchips"><span class="uchip ' + (R.servCls[u.serv] || 'idle') + '">' + u.serv + '</span><span class="uchip">' + R.opsName(u.ops) + '</span>' + u.flags.map(function(fl){ return '<span class="uchip ' + (R.flagCls[fl] || 'p2') + '">' + R.esc(fl) + '</span>'; }).join('') + '</div>' +
        '<div class="pgrid"><div><i>Recorded in</i><b>' + R.esc(zn(u.zone)) + '</b></div><div><i>Last seen</i><b>' + (u.lastSeenMin != null ? R.ago(u.lastSeenMin) : '—') + ' · ' + R.esc(u.src || '') + '</b></div>' +
          '<div><i>Held by</i><b>' + R.esc(M.partyName ? M.partyName(u.custodian) : u.custodian) + (mine ? ' · you' : '') + '</b></div><div><i>' + (f ? 'Flight' : 'Read by') + '</i><b>' + (f ? R.esc(f.no) + ' · bay ' + f.bay : VIA[ST.lastVia || 'QR']) + '</b></div></div></section>' +
      (msg ? '<div class="note ' + msg[0] + '"><b>' + R.esc(msg[1]) + '</b><span>' + R.esc(msg[2]) + '</span></div>' : '') +
      '<section class="blk"><div class="bhd"><h4>More actions</h4></div><div class="mlist flat acts">' + more.map(function(m){ return '<button class="mli" type="button" ' + (m[0].indexOf('ins:') === 0 ? 'data-ins="' + m[0].slice(4) + '"' : 'data-x="' + m[0] + '"') + '><span class="aic">' + svg(m[1]) + '</span><span class="t"><b>' + m[2] + '</b><span>' + R.esc(m[3]) + '</span></span><span class="r">' + svg(IC.chev, 'chev') + '</span></button>'; }).join('') + '</div></section>' +
      noAct + '</div>';
    return { html:html, title:'ULD', sub:'Read by ' + VIA[ST.lastVia || 'QR'] + ' · just now', foot:main || null };   /* the passport shows the ID large — not twice */
  }

  /* ── Move — route card (from → to) · what happened as explained tiles ·
     flight only when needed · details (when, photo) · a sentence above Send ── */
  var ACT = {
    'Receive':['in', 'Arrived here'], 'Stage':['stage', 'Ready for a flight'], 'Load':['load', 'Onto the aircraft'], 'Unload':['unload', 'Off the aircraft'],
    'Return':['ret', 'Back to the owner'], 'Build-up':['build', 'Being filled'], 'Breakdown':['brk', 'Emptied']
  };
  function actsFor(){ var r = (me() || {}).role || '';
    return /Cargo|Baggage/.test(r) ? ['Receive', 'Build-up', 'Breakdown', 'Stage', 'Load', 'Unload'] : ['Receive', 'Stage', 'Load', 'Unload', 'Return']; }
  var NEEDS_FLIGHT = { 'Load':'required', 'Build-up':'optional', 'Stage':'optional' };
  /* flights the owner may fly first (its own + interline partners), then the rest — soonest first */
  function outbound(u){ return M.flights.filter(function(f){ return f.dir === 'D' && f.t > -15; }).sort(function(a, b){ return (M.mayFly(b.al, u.owner) ? 1 : 0) - (M.mayFly(a.al, u.owner) ? 1 : 0) || a.t - b.t; }).slice(0, 6); }
  var step = function(n, label, done, body){ return '<section class="step' + (done ? ' done' : '') + '"><div class="sh"><span class="sn">' + (done ? svg(IC.check) : n) + '</span><h4>' + label + '</h4></div>' + body + '</section>'; };
  function moveView(T){
    var u = byId(T.id), to = ST.mv.to || ST.here, a = ST.mv.act, fl = NEEDS_FLIGHT[a] ? (ST.mv.flight || u.flight || null) : null;
    var forFlight = a === 'Load' || a === 'Stage' || a === 'Build-up', bad = u.serv !== 'Serviceable' && forFlight;
    var needF = NEEDS_FLIGHT[a] === 'required' && !fl, F = fl && M.flightByNo[fl], wrongOp = F && !M.mayFly(F.al, u.owner), ago = ST.mv.ago || 0;
    var same = to === u.zone && !forFlight && a !== 'Breakdown' && a !== 'Unload';
    var why = !a ? 'Choose what happened' : same ? 'It’s already recorded in ' + zn(to) + ' — choose where it went' : bad ? 'Not allowed — ' + u.serv.toLowerCase() : needF ? 'Choose the flight it’s loaded on' : null;
    var tz = M.zoneById[to] || {}, cov = coverage(to);
    var n = 1, html = '<div class="mbody form">' +
      /* the route: where it was → where it is now */
      '<section class="route"><div class="rpt"><i>From</i><b>' + R.esc(zn(u.zone)) + '</b><span>recorded</span></div>' +
        '<span class="rar">' + svg(IC.move) + '</span>' +
        '<button type="button" class="rpt to" data-x="mv-to"><i>To · change</i><b>' + R.esc(tz.short || zn(to)) + '</b><span>' + (to === ST.here ? 'you’re here' : cov.on ? 'cameras' : 'no camera') + '</span></button></section>' +
      step(n++, 'What happened?', !!a, '<div class="atiles">' + actsFor().map(function(x){ var k = ACT[x];
          return '<button type="button" class="atile" data-act="' + x + '" aria-pressed="' + (a === x) + '">' + svg(IC['a_' + k[0]]) + '<b>' + x + '</b><span>' + k[1] + '</span></button>'; }).join('') + '</div>' +
        (bad ? '<div class="note p1"><b>' + u.serv + '</b><span>It can’t be ' + (a === 'Load' ? 'loaded' : a === 'Build-up' ? 'built up' : 'staged for a flight') + '. Doing it anyway would raise a Critical alert.</span></div>' : '')) +
      (forFlight && !bad ? step(n++, 'Which flight? ' + (NEEDS_FLIGHT[a] === 'required' ? '' : '<i class="opt">if you know it</i>'), !!fl, '<div class="mlist">' + outbound(u).map(function(f){
          var al = M.mayFly(f.al, u.owner);
          return '<button class="mli' + (fl === f.no ? ' on' : '') + '" type="button" data-fl="' + f.no + '"><span class="t"><b>' + f.no + ' · ' + f.port + '</b><span>bay ' + f.bay + ' · departs in ' + R.mins(f.t) + (al ? '' : ' · <em class="p2">not ' + f.al + '’s unit</em>') + '</span></span><span class="r">' + (fl === f.no ? svg(IC.check, 'ok') : '') + '</span></button>'; }).join('') + '</div>' +
        (wrongOp ? '<div class="note p2"><b>Operator mismatch</b><span>' + F.al + ' has no agreement to fly ' + u.owner + ' units — recording it raises an alert.</span></div>' : '')) : '') +
      '<section class="mdet"><div class="bhd"><h4>Details</h4></div>' +
        '<div class="drow"><span class="dl">' + svg(IC.clock) + 'When</span><div class="seg4">' + [[0, 'Now'], [5, '5 min'], [15, '15 min'], [30, '30 min']].map(function(o){ return '<button type="button" data-ago="' + o[0] + '" aria-pressed="' + (ago === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div></div>' +
        (ago ? '<p class="hint">Recorded as <b>' + hhmm(Date.now() - ago * MIN) + '</b> — when it happened, not when it’s sent.</p>' : '') +
        '<button class="photo' + (ST.mv.photo ? ' on' : '') + '" type="button" data-x="photo"><i></i>' + (ST.mv.photo ? 'Photo added · tap to remove' : 'Add a photo (optional)') + '</button></section>' +
      '</div>';
    var foot = '<div class="sum">' + (why ? '<span class="why">' + why + '</span>' : '<span><b>' + a + '</b> · ' + R.esc(zn(u.zone)) + ' → ' + R.esc(zn(to)) + (F ? ' · ' + F.no : '') + (ago ? ' · ' + ago + ' min ago' : '') + '</span>') + '</div>' +
      '<button class="mbtn prim big" type="button" data-x="send-move"' + (why ? ' disabled' : '') + '>' + (ST.online ? 'Send' : 'Save — send later') + '</button>';
    return { html:html, title:'Move', sub:R.uldId(u.id), foot:foot };
  }
  /* where it went: your zones first, the rest below */
  function toSheet(){
    var mine = myZones(), Z = mine.concat(M.zones.filter(function(z){ return mine.indexOf(z) < 0 && !z.closed; })), to = ST.mv.to || ST.here;
    sheet({ title:'Where did it go?', sub:'Your area first. You’re at ' + R.esc(zn(ST.here)) + '.',
      body:zq(Z.length) + '<div class="mlist">' + Z.map(function(z){ var c = coverage(z.id); return '<button class="mli' + (z.id === to ? ' on' : '') + '" type="button" data-tz="' + z.id + '"><span class="t"><b>' + R.esc(z.name) + (z.id === ST.here ? ' · you’re here' : '') + '</b><span>' + R.esc(z.id) + (mine.indexOf(z) >= 0 ? ' · your area' : '') + (c.on ? ' · cameras' : ' · no camera') + '</span></span><span class="r">' + (z.id === to ? svg(IC.check, 'ok') : '') + '</span></button>'; }).join('') + '</div><div class="mempty zq0" hidden>No zone matches.</div>',
      wire:function(s){ zfilter(s); s.addEventListener('click', function(ev){ var h = ev.target.closest('[data-tz]'); if (!h) return; ST.mv.to = h.dataset.tz; closeSheet(); render(); }); } });
  }

  /* ── Report damage — what's wrong · where on the unit · photo · send ── */
  var DMG = [['dent', 'Dent or hole', 'warn'], ['door', 'Door or net won’t close', 'd_door'], ['torn', 'Torn curtain or net', 'd_torn'], ['plate', 'ID plate unreadable', 'd_plate'], ['other', 'Something else', 'more']];
  function dmgView(T){
    var u = byId(T.id), D = ST.dm || (ST.dm = {}), k = DMG.filter(function(x){ return x[0] === D.k; })[0];
    var html = '<div class="mbody form">' +
      '<div class="note"><b>' + R.uldId(u.id) + ' stays ' + u.serv.toLowerCase() + ' for now</b><span>Your report sends it to an inspector, who decides if it must come out of service.</span></div>' +
      step(1, 'What’s wrong?', !!D.k, '<div class="atiles">' + DMG.map(function(x){ return '<button type="button" class="atile" data-dk="' + x[0] + '" aria-pressed="' + (D.k === x[0]) + '">' + svg(IC[x[2]]) + '<b>' + x[1] + '</b></button>'; }).join('') + '</div>') +
      step(2, 'Where on the unit? <i class="opt">optional</i>', !!D.area, '<div class="mchips">' + AREAS.map(function(t){ return '<button type="button" class="mchip sm" data-darea="' + t + '" aria-pressed="' + (D.area === t) + '">' + t + '</button>'; }).join('') + '</div>') +
      step(3, 'Photo <i class="opt">recommended</i>', !!D.photo, '<button class="photo big' + (D.photo ? ' on' : '') + '" type="button" data-x="dmg-photo"><i></i><span><b>' + (D.photo ? 'Photo added' : 'Take a photo of the damage') + '</b><em>' + (D.photo ? 'Tap to remove' : 'It helps the inspector decide faster') + '</em></span></button>' +
        '<textarea id="dmg-note" class="cnote" placeholder="Anything else? e.g. found at build-up, door jams halfway">' + R.esc(D.note || '') + '</textarea>') +
      '</div>';
    var foot = '<div class="sum">' + (k ? '<span><b>' + k[1] + '</b>' + (D.area ? ' · ' + D.area.toLowerCase() : '') + (D.photo ? ' · photo' : '') + '</span>' : '<span class="why">Choose what’s wrong</span>') + '</div>' +
      '<button class="mbtn prim big" type="button" data-x="dmg-send"' + (k ? '' : ' disabled') + '>Send for inspection</button>';
    return { html:html, title:'Report damage', sub:R.uldId(u.id), foot:foot };
  }

  /* ── Hand over — route card · who receives (full names, grouped, kind
     of handover) · units (+ scan another) · check + photo · sentence + Send
     → Sent screen. Custody changes only when they accept (FR-035). ── */
  function giveable(u){ return u && u.custodian === myOrg() && u.zone !== 'FLT' && !(M.transfers || []).some(function(t){ return (t.status === 'Pending' || t.status === 'Disputed') && t.ulds.indexOf(u.id) >= 0; }); }
  /* the kind as the worker sees it: an airline that doesn't own the units is an interline, not a return */
  function kindOf(from, to, owners){ var k = M.transferKind(from, to); return k === 'Return to owner' && owners.indexOf(to) < 0 ? 'Interline' : k; }
  var KIND_HINT = { 'Return to owner':'the airline that owns it takes it back', 'Handover':'another ground handler takes custody', 'Interline':'another airline takes it over', 'Receipt from airline':'an airline hands it to you' };
  function giveView(T){
    var u = byId(T.id), G = ST.give, units = [u.id].concat(G.more || []), ok = G.to && G.checked && units.length;
    var me0 = myOrg(), owners = units.map(byId).filter(Boolean).map(function(x){ return x.owner; }).filter(function(c, i, A){ return A.indexOf(c) === i; });
    var groups = [
      ['The owner', owners.filter(function(c){ return c !== me0; })],
      ['Ground handlers', M.handlers.map(function(h){ return h.code; }).filter(function(c){ return c !== me0; })],
      ['Other airlines', M.owners.map(function(o){ return o.code; }).filter(function(c){ return c !== me0 && owners.indexOf(c) < 0; }).slice(0, G.allAir ? 20 : 3)]
    ];
    var party = function(c){ var k = kindOf(me0, c, owners);
      return '<button type="button" class="mli party' + (G.to === c ? ' on' : '') + '" data-gto="' + c + '"><span class="pc">' + c + '</span><span class="t"><b>' + R.esc(M.partyName(c)) + '</b><span>' + k + ' · ' + KIND_HINT[k] + '</span></span><span class="r">' + (G.to === c ? svg(IC.check, 'ok') : '') + '</span></button>'; };
    var html = '<div class="mbody form">' +
      '<section class="route"><div class="rpt"><i>From · you</i><b>' + R.esc(M.partyName(me0)) + '</b><span>' + R.esc(zn(u.zone)) + '</span></div>' +
        '<span class="rar">' + svg(IC.move) + '</span>' +
        '<div class="rpt to' + (G.to ? '' : ' empty') + '"><i>To</i><b>' + (G.to ? R.esc(M.partyName(G.to)) : 'Choose below') + '</b><span>' + (G.to ? kindOf(me0, G.to, owners) : 'who takes the units') + '</span></div></section>' +
      step(1, 'Who receives them?', !!G.to, groups.filter(function(g){ return g[1].length; }).map(function(g){
          return '<div class="lbl2">' + g[0] + '</div><div class="mlist">' + g[1].map(party).join('') + '</div>'; }).join('') +
        (G.allAir ? '' : '<button type="button" class="lnk" data-x="g-allair">Show all airlines</button>')) +
      step(2, 'Units · ' + units.length, true, '<div class="mlist">' + units.map(function(id){ var x = byId(id);
          return '<div class="mli"><span class="t"><b class="mono">' + R.uldId(id) + '</b><span>' + R.esc((M.typeById[x.type] || {}).name || x.type) + ' · ' + x.serv + '</span></span>' + (id !== u.id ? '<button type="button" class="mlx" data-gdel="' + id + '" aria-label="Remove ' + R.uldId(id) + '">×</button>' : '') + '</div>'; }).join('') + '</div>' +
        '<button type="button" class="mbtn sm addu" data-x="g-scan">' + svg(IC.scan) + 'Scan another unit</button>') +
      step(3, 'Check them with the receiver', !!G.checked, '<button type="button" class="isign' + (G.checked ? ' on' : '') + '" data-x="g-check"><span class="box">' + (G.checked ? svg(IC.check) : '') + '</span><span>We checked every unit together — serviceable, nothing missing</span></button>' +
        '<button class="photo' + (G.photo ? ' on' : '') + '" type="button" data-x="g-photo"><i></i>' + (G.photo ? 'Photo of the handover added' : 'Add a photo (optional)') + '</button>') +
      '</div>';
    var foot = '<div class="sum">' + (!G.to ? '<span class="why">Choose who receives the units</span>' : !G.checked ? '<span class="why">Tick that you checked the units together</span>' :
        '<span><b>' + units.length + ' unit' + (units.length > 1 ? 's' : '') + '</b> → ' + R.esc(M.partyName(G.to)) + ' · ' + kindOf(me0, G.to, owners) + '</span>') + '</div>' +
      '<button class="mbtn prim big" type="button" data-x="give-send"' + (ok ? '' : ' disabled') + '>Send for acceptance</button>';
    return { html:html, title:'Hand over', sub:R.uldId(u.id) + (units.length > 1 ? ' + ' + (units.length - 1) + ' more' : ''), foot:foot };
  }
  function gdoneView(T){
    var t = (M.transfers || []).filter(function(x){ return x.id === T.t; })[0], q = !t && pending().filter(function(x){ return x.kind === 'handover'; }).slice(-1)[0], d = t || (q && q.data) || {};
    var html = '<div class="mbody form"><section class="cdone"><span class="big' + (t ? '' : ' wait') + '">' + svg(t ? IC.check : IC.clock) + '</span>' +
      '<h3>' + (t ? 'Sent for acceptance' : 'Saved on the phone') + '</h3><p>' + (d.ulds ? d.ulds.length + ' unit' + (d.ulds.length > 1 ? 's' : '') : '') + ' → ' + R.esc(M.partyName(d.to || '')) + (t ? ' · ' + t.id : ' · sent when there is signal') + '</p></section>' +
      '<section class="blk"><div class="bhd"><h4>What happens next</h4></div><ol class="csteps small">' +
        '<li><span>1</span><div><b>' + R.esc(M.partyName(d.to || '')) + ' accepts</b><p>They check the units on their phone. Custody moves to them only then.</p></div></li>' +
        '<li><span>2</span><div><b>Until then, you still hold them</b><p>The units show “being handed over” on their cards.</p></div></li>' +
        '<li><span>3</span><div><b>If they dispute it, you’re told why</b><p>For example a short count — custody stays with you.</p></div></li></ol></section></div>';
    return { html:html, title:'Hand over sent', sub:t ? t.luc : '', foot:'<button class="mbtn prim big" type="button" data-x="g-home">Back to Home</button><button class="mbtn ghost" type="button" data-x="g-again">Hand over more units</button>' };
  }

  /* ── Handover — the receiver checks each unit, then accepts or disputes ── */
  function handView(T){
    var t = (M.transfers || []).filter(function(x){ return x.id === T.id; })[0];
    if (!t) return { html:'<div class="mbody"><div class="mempty">Handover not found.</div></div>' };
    var U = t.ulds.map(byId).filter(Boolean), open = t.status === 'Pending' || t.status === 'Disputed', pend = pending().some(function(q){ return (q.kind === 'accept' || q.kind === 'dispute') && q.data.t === t.id; });
    var CK = (ST.hck = ST.hck || {})[t.id] = ST.hck[t.id] || {}, n = U.filter(function(x){ return CK[x.id]; }).length, all = n === U.length;
    var big = U.length > 12, hq = QK(ST.hq), todo = U.filter(function(x){ return !CK[x.id]; }), done = U.filter(function(x){ return CK[x.id]; });
    var hrow = function(x){ var on = !!CK[x.id];
      return '<button type="button" class="mli hck' + (on ? ' on' : '') + '" data-hck="' + x.id + '"><span class="box">' + (on ? svg(IC.check) : '') + '</span><span class="t"><b class="mono">' + R.uldId(x.id) + '</b><span>' + R.esc((M.typeById[x.type] || {}).name || x.type) + ' · ' + x.serv + '</span></span></button>'; };
    var bigList = function(){ var T2 = todo.filter(function(x){ return hit(x.id, hq); }), D2 = done.filter(function(x){ return hit(x.id, hq); }), lim = ST.hLim || 20;
      var hl = ST.hLast && ST.hLast.t === t.id ? ST.hLast : null;
      return (all ? '<div class="note ok"><b>All ' + N(U.length) + ' units checked</b><span>' + (ST.hAll && ST.hAll[t.id] ? 'Ticked together · ' + R.esc(ST.hAll[t.id].why) : 'Each one scanned or ticked') + ' — accept below.</span></div>' :
        '<button type="button" class="mbtn prim hscan" data-x="h-scan">' + svg(IC.scan) + 'Scan the next unit</button>' +
        (hl ? '<p class="hlast">' + svg(IC.check) + '<b class="mono">' + R.uldId(hl.id) + '</b> checked — part of this handover</p>' : '') +
        qfld('h-q', ST.hq, 'Find an ID — tick it by hand') +
        '<div class="lbl2">To check · ' + N(T2.length) + '</div><div class="mlist">' + (T2.length ? T2.slice(0, lim).map(hrow).join('') : '<div class="mempty">' + (hq ? 'No unit to check matches.' : 'Every unit is checked.') + '</div>') + '</div>' + more('h', T2.length - lim, 20)) +
        (D2.length ? '<button type="button" class="hdone" data-x="h-done" aria-expanded="' + !!ST.hOpen + '"><span>Checked · ' + N(D2.length) + '</span>' + svg(IC.chev) + '</button>' + (ST.hOpen ? '<div class="mlist">' + D2.slice(0, 50).map(hrow).join('') + (D2.length > 50 ? '<div class="mli more"><span class="t"><span>and ' + N(D2.length - 50) + ' more checked</span></span></div>' : '') + '</div>' : '') : ''); };
    var html = '<div class="mbody form">' +
      '<section class="route"><div class="rpt"><i>From</i><b>' + R.esc(M.partyName(t.from)) + '</b><span>' + t.from + '</span></div><span class="rar">' + svg(IC.move) + '</span>' +
        '<div class="rpt"><i>To · you</i><b>' + R.esc(M.partyName(t.to)) + '</b><span>' + t.to + '</span></div></section>' +
      '<div class="ctx"><span>Sent ' + R.ago((Date.now() - t.created.at) / MIN) + ' by ' + R.esc(t.created.by) + ' · ' + R.esc(zn(t.zone)) + '</span><span class="st ' + (t.status === 'Disputed' ? 'p2' : '') + '">' + (pend ? 'Kept on the phone' : t.status === 'Pending' ? 'Waiting for you' : t.status) + '</span></div>' +
      (t.status === 'Disputed' ? '<div class="note p2"><b>Disputed</b><span>' + R.esc(t.dispute.reason) + '. Accept it once it’s settled.</span></div>' : '') +
      (open && !pend ? '<section class="blk"><div class="bhd"><h4>Check each unit · ' + N(n) + ' of ' + N(U.length) + '</h4>' + (all ? '<span class="okt">' + svg(IC.check) + 'All checked</span>' : '<button type="button" class="lnk" data-x="h-all">Tick all</button>') + '</div>' +
        '<div class="cbar"><i style="width:' + (n ? Math.max(1.5, n / U.length * 100) : 0) + '%"></i></div>' +
        (big ? bigList() : '<div class="mlist">' + U.map(hrow).join('') + '</div>' +
        (all ? '' : '<button type="button" class="mbtn sm addu" data-x="h-scan">' + svg(IC.scan) + 'Scan to check the next unit</button>')) + '</section>' :
        '<section class="blk"><div class="bhd"><h4>Units · ' + N(U.length) + '</h4></div><div class="mlist flat">' + U.slice(0, ST.hLim || 20).map(function(x){ return row('data-u="' + x.id + '"', null, '<span class="mono">' + R.uldId(x.id) + '</span>', R.esc(zn(x.zone)) + ' · ' + x.serv); }).join('') + '</div>' + more('h', U.length - (ST.hLim || 20), 20) + '</section>') +
      '</div>';
    var foot = open && !pend ? (may('accept') ? '<div class="sum">' + (all ? '<span>Custody of <b>' + N(U.length) + ' unit' + (U.length > 1 ? 's' : '') + '</b> moves to you when you accept</span>' : '<span class="why">' + (big ? N(U.length - n) + ' still to check — scan each one, or dispute' : 'Tick each unit as you check it — or dispute if something’s wrong') + '</span>') + '</div>' +
      '<div class="frow">' + (t.status === 'Pending' ? '<button class="mbtn danger" type="button" data-x="dispute" data-t="' + t.id + '">Dispute</button>' : '') +
      '<button class="mbtn prim" type="button" data-x="accept" data-t="' + t.id + '"' + (all ? '' : ' disabled') + '>' + (t.status === 'Disputed' ? 'Settle and accept' : 'Accept ' + N(U.length) + ' unit' + (U.length > 1 ? 's' : '')) + '</button></div>' : '<p class="perm">Your role can’t accept handovers.</p>') : null;
    return { html:html, title:'Handover ' + t.id, sub:t.kind + ' · ' + N(U.length) + ' unit' + (U.length > 1 ? 's' : ''), foot:foot, after:refocus };
  }

  /* ── Count a zone — four stages, each with one job ─────────────────
     1 Before   (Count tab)      what counting is + how many should be here → Start counting
                                 (or the running count → Continue counting)
     2 Counting (focus screen)   no tab bar · "6 of 26 found" · last scan · lists · Scan next unit · Finish
     3 Finish   (full screen)    the result in words · units not scanned yet · one question · Send
     4 Done                      sent to the controller · what happens next · Home / Keep scanning
     The phone never adjusts inventory: the controller finishes the count in the console. */
  function cState(){
    var z = ST.here, zone = M.zoneById[z] || {}, S = (M.auditSessions || []).filter(function(s){ return s.zone === z && s.status === 'In progress'; })[0];
    var E = M.ulds.filter(function(u){ return u.zone === z && u.recon !== 'Unexpected' && u.ops !== 'Retired'; });
    var got = S ? E.filter(function(u){ return S.counted[u.id]; }) : [], todo = S ? E.filter(function(u){ return !S.counted[u.id]; }) : E;
    var extra = S ? S.extra.map(function(e){ return byId(e.id); }).filter(Boolean) : [];
    return { z:z, zone:zone, S:S, E:E, got:got, todo:todo, extra:extra, pct:E.length ? got.length / E.length : 0 };
  }
  var cName = function(c){ return c.zone.name || zn(c.z); };

  /* 1 · before */
  function countView(){
    var c = cState();
    var hero = '<section class="chero"><div class="cz"><i>Zone</i><b>' + R.esc(cName(c)) + '</b>' + (c.S ? '' : '<button type="button" class="lnk" data-x="here">Change zone</button>') + '</div>' +
      '<div class="cexp"><b class="mono">' + N(c.E.length) + '</b><span>units should be here,<br>according to the record</span></div></section>';
    if (!c.S) return { title:'Count a zone', html:'<div class="mbody form">' + hero +
      '<section class="blk"><div class="bhd"><h4>How it works</h4></div><ol class="csteps">' +
        '<li><span>1</span><div><b>Start counting</b><p>The controller sees your count live.</p></div></li>' +
        '<li><span>2</span><div><b>Scan every unit you see</b><p>The phone tells you straight away if each one belongs here.</p></div></li>' +
        '<li><span>3</span><div><b>Finish and send</b><p>The controller compares it with the record and sorts out any differences.</p></div></li></ol></section></div>',
      foot:may('audit') ? '<button class="mbtn prim big" type="button" data-x="au-start">' + svg(IC.count) + 'Start counting</button>' : '<p class="perm">Your role can’t run counts — ask ULD Control.</p>' };
    var S = c.S;
    return { title:'Count a zone', html:'<div class="mbody form">' + hero +
      '<section class="crun-card' + (S.handed ? ' sent' : '') + '"><div class="ct"><span class="dot"></span><b>' + (S.handed ? 'Sent to the controller' : 'Count in progress') + '</b><i>' + S.id + '</i></div>' +
        '<div class="cline"><b>' + N(c.got.length) + ' of ' + N(c.E.length) + '</b><span>found</span></div><div class="cbar"><i style="width:' + (c.got.length ? Math.max(1.5, c.pct * 100) : 0) + '%"></i></div>' +
        '<p>' + (S.handed ? 'Sent ' + R.ago((Date.now() - S.handed.at) / MIN) + ' — the controller finishes it in the console.' : 'Started ' + (S.started ? R.ago((Date.now() - S.started) / MIN) : '') + ' by ' + R.esc(S.by) + '.') + '</p></section></div>',
      foot:'<button class="mbtn prim big" type="button" data-x="c-go">' + svg(IC.scan) + (S.handed ? 'Keep scanning' : 'Continue counting') + '</button>' + (S.handed ? '' : '<button class="mbtn ghost" type="button" data-x="c-fin">Finish counting</button>') };
  }

  /* 2 · counting — a focus screen: no tab bar, one big button */
  function crunView(){
    var c = cState(), S = c.S;
    if (!S) return countView();
    var L = ST.cLast && ST.cLast.s === S.id ? ST.cLast : null, tab = ST.cTab || 'todo', pend = pending().filter(function(q){ return q.kind === 'count' && q.data.session === S.id; });
    var last = !L ? '<section class="clast none">' + svg(IC.scan) + '<div><b>Scan the first unit</b><span>Tap <i>Scan next unit</i> and point at the ID plate.</span></div></section>' :
      L.dup ? '<section class="clast dup">' + svg(IC.check) + '<div><i>Last scan</i><b class="mono">' + R.uldId(L.id) + '</b><span>Already counted — no need to scan it again.</span></div></section>' :
      L.extra ? '<section class="clast extra">' + svg(IC.warn) + '<div><i>Not expected here</i><b class="mono">' + R.uldId(L.id) + '</b><span>The record says <b>' + R.esc(zn(L.from)) + '</b>. Leave it where it is — it’s noted.</span></div></section>' :
      '<section class="clast ok">' + svg(IC.check) + '<div><i>Belongs here</i><b class="mono">' + R.uldId(L.id) + '</b><span>' + (c.todo.length ? 'Counted. ' + N(c.todo.length) + ' still to find.' : 'Counted — that was the last one!') + '</span></div></section>';
    var lists = { todo:[c.todo, 'Still to find', 'The record says these are here — you haven’t scanned them yet.'], found:[c.got, 'Found', 'Scanned and they belong here.'], extra:[c.extra, 'Not expected', 'Scanned here, but the record puts them somewhere else.'] }, cur = lists[tab];
    var cq = QK(ST.cq), shown = cur[0].length > 12 ? cur[0].filter(function(u){ return hit(u.id, cq); }) : cur[0], lim = ST.cLim || 12;
    var html = '<div class="mbody form">' +
      '<section class="cbigp"><div class="cnum"><b>' + N(c.got.length) + '</b><span>of ' + N(c.E.length) + ' found</span></div>' +
        '<div class="cbar big"><i style="width:' + (c.got.length ? Math.max(1.5, c.pct * 100) : 0) + '%"></i></div>' +
        '<p>' + (c.todo.length ? '<b>' + N(c.todo.length) + '</b> still to find' : '<b class="ok">All found</b>') + (c.extra.length ? ' · <b class="p2">' + N(c.extra.length) + '</b> not expected' : '') + (c.E.length ? ' · ' + (c.got.length && c.pct < .01 ? 'under 1%' : Math.floor(c.pct * 100) + '%') : '') + '</p></section>' +
      (pend.length ? '<div class="note p2"><b>' + N(pend.length) + ' scan' + (pend.length > 1 ? 's' : '') + ' saved on the phone</b><span>Added to the count when the signal is back.</span></div>' : '') +
      last +
      '<section class="blk"><div class="ctabs" role="tablist">' + ['todo', 'found', 'extra'].map(function(k){ var l = lists[k];
          return '<button type="button" role="tab" data-ctab="' + k + '" aria-selected="' + (tab === k) + '" class="' + (k === 'extra' && l[0].length ? 'warn' : '') + '"><b>' + N(l[0].length) + '</b><span>' + l[1] + '</span></button>'; }).join('') + '</div>' +
        '<p class="hint">' + cur[2] + '</p>' +
        (cur[0].length > 12 ? qfld('c-q', ST.cq, 'Find an ID in this list') : '') +
        '<div class="mlist flat">' + (shown.length ? shown.slice(0, lim).map(function(u){ return '<div class="mli"><span class="t"><b class="mono">' + R.uldId(u.id) + '</b><span>' + R.esc((M.typeById[u.type] || {}).name || u.type) + (tab === 'extra' ? ' · record says ' + R.esc(zn(u.zone)) : '') + '</span></span>' + (tab === 'found' ? svg(IC.check, 'okic') : '') + '</div>'; }).join('') +
          '' : '<div class="mempty">' + (ST.cq && cur[0].length ? 'No ID with “' + R.esc(ST.cq) + '” in this list.' : tab === 'todo' ? 'Everything the record expects here is found.' : tab === 'found' ? 'Nothing scanned yet.' : 'No surprises so far.') + '</div>') + '</div>' + more('c', shown.length - lim, 20) + '</section>' +
      '<section class="blk">' + (ST.cType ? '<label class="mfld"><span class="lbl">Type the ID, then Enter</span><input id="au-id" autocapitalize="characters" autocomplete="off" placeholder="AKE12345EK" maxlength="12"></label>' :
        '<button type="button" class="lnk" data-x="c-type">Can’t scan the plate? Type the ID instead</button>') + '</section>' +
      '</div>';
    return { html:html, title:'Counting', sub:R.esc(cName(c)) + ' · ' + S.id, act:'<button type="button" class="hact" data-x="c-fin">Finish</button>',
      foot:'<button class="mbtn prim big" type="button" data-x="au-scan">' + svg(IC.scan) + 'Scan next unit</button>',
      after:function(){ var f = $('au-id'); if (f && ST.cTypeFocus){ f.focus(); ST.cTypeFocus = false; } refocus(); } };
  }

  /* 3 · finish — the result in words, one question, send */
  var C_ANS = [['all', 'Yes — I looked everywhere', 'The units not scanned really aren’t here'], ['blocked', 'No — part of the zone was blocked', 'I couldn’t reach every row or stack'], ['shift', 'No — my shift is ending', 'The count isn’t finished; someone can carry on']];
  function cfinView(){
    var c = cState(), S = c.S;
    if (!S) return countView();
    var allFound = !c.todo.length, a = ST.cAns;
    var html = '<div class="mbody form">' +
      '<section class="cres"><div class="cnum"><b>' + N(c.got.length) + '</b><span>of ' + N(c.E.length) + ' found</span></div>' +
        '<ul class="cbreak"><li class="ok">' + svg(IC.check) + '<b>' + N(c.got.length) + '</b><span>found and belong here</span></li>' +
          '<li class="' + (c.todo.length ? 'p2' : 'ok') + '">' + svg(c.todo.length ? IC.warn : IC.check) + '<b>' + N(c.todo.length) + '</b><span>' + (c.todo.length ? 'not scanned yet' : 'still to find') + '</span></li>' +
          '<li class="' + (c.extra.length ? 'p2' : '') + '">' + svg(IC.pin) + '<b>' + N(c.extra.length) + '</b><span>not expected here</span></li></ul></section>' +
      (allFound ? '<div class="note ok"><b>Everything the record expects here is found</b><span>Send it — the controller closes the count.</span></div>' :
        '<section class="blk"><div class="bhd"><h4>Not scanned yet · ' + N(c.todo.length) + '</h4><button type="button" class="lnk" data-x="c-back">Look again</button></div>' +
          '<div class="idchips">' + c.todo.slice(0, 6).map(function(u){ return '<span class="mono">' + R.uldId(u.id) + '</span>'; }).join('') + (c.todo.length > 6 ? '<span class="more">+ ' + N(c.todo.length - 6) + ' more</span>' : '') + '</div></section>' +
        '<section class="blk"><div class="bhd"><h4>Did you look everywhere in the zone?</h4></div><div class="cans">' + C_ANS.map(function(o){
          return '<button type="button" class="cansb' + (a === o[0] ? ' on' : '') + '" data-cans="' + o[0] + '"><span class="rad"></span><span><b>' + o[1] + '</b><i>' + o[2] + '</i></span></button>'; }).join('') + '</div></section>') +
      '<label class="mfld"><span class="lbl">Note for the controller (optional)</span><textarea id="c-note" class="cnote" placeholder="e.g. row C blocked by a tug">' + R.esc(ST.cNote || '') + '</textarea></label>' +
      '</div>';
    var ready = allFound || !!a;
    return { html:html, title:'Finish counting', sub:R.esc(cName(c)) + ' · ' + S.id,
      foot:'<div class="sum">' + (ready ? '<span>The controller finishes the count in Inventory Audit</span>' : '<span class="why">Answer the question above to send</span>') + '</div>' +
        '<button class="mbtn prim big" type="button" data-x="c-send"' + (ready ? '' : ' disabled') + '>Send to the controller</button>' };
  }

  /* 4 · done */
  function cdoneView(){
    var c = cState(), S = c.S || (M.auditSessions || []).filter(function(s){ return s.zone === c.z; }).slice(-1)[0];
    var html = '<div class="mbody form"><section class="cdone"><span class="big">' + svg(IC.check) + '</span><h3>Count sent to the controller</h3>' +
      '<p>' + R.esc(cName(c)) + ' · ' + N(c.got.length) + ' of ' + N(c.E.length) + ' found' + (c.extra.length ? ' · ' + N(c.extra.length) + ' not expected' : '') + '</p></section>' +
      '<section class="blk"><div class="bhd"><h4>What happens next</h4></div><ol class="csteps small">' +
        '<li><span>1</span><div><b>The controller checks the differences</b><p>In Inventory Audit, against the record.</p></div></li>' +
        '<li><span>2</span><div><b>Units not found are looked for</b><p>If they’re really gone, the stock is adjusted — with an approval.</p></div></li>' +
        '<li><span>3</span><div><b>You can keep scanning</b><p>If you find more units in this zone, scan them — the count is still open.</p></div></li></ol></section></div>';
    return { html:html, title:'Count sent', sub:S ? S.id : '', foot:'<button class="mbtn prim big" type="button" data-x="c-home">Back to Home</button><button class="mbtn ghost" type="button" data-x="c-go">Keep scanning</button>' };
  }

  /* ── Inspect — list, then one inspection ───────────────────────── */
  var IKIND = [['all', 'All'], ['✦ AI', 'AI'], ['RTS', 'Return to service'], ['Requested', 'Requested'], ['Periodic', 'Periodic']];
  function ilistView(){
    var L = WSH.worklist(), k = ST.iKind || 'all', q = QK(ST.iq);
    var cnt = {}; L.forEach(function(it){ cnt[it.tag] = (cnt[it.tag] || 0) + 1; });
    var F = L.filter(function(it){ return (k === 'all' || it.tag === k) && hit(it.uld, q); });
    var mine = F.filter(inMine), rest = F.filter(function(it){ return !inMine(it); }), lm = ST.iLim || 25, lr = ST.iLimR || 8;
    var allMine = L.filter(inMine).length;
    var r = function(it){ return row('data-ins="' + it.key + '"', [it.tag, it.kind === 'ai' ? 'ai' : it.kind === 'rts' ? 'rts' : it.cls === 'p2' ? 'p2' : ''], '<span class="mono">' + R.uldId(it.uld) + '</span>', R.esc(it.why) + ' · ' + R.esc(zn((byId(it.uld) || {}).zone)), it.dueLabel ? R.esc(it.dueLabel) : ''); };
    var chips = IKIND.filter(function(o){ return o[0] === 'all' || cnt[o[0]]; }).map(function(o){ var n = o[0] === 'all' ? L.length : cnt[o[0]];
      return '<button type="button" class="mchip sm" data-ik2="' + o[0] + '" aria-pressed="' + (k === o[0]) + '">' + o[1] + ' <i>' + N(n) + '</i></button>'; }).join('');
    var narrowed = k !== 'all' || q;
    return { title:'Inspect', sub:N(allMine) + ' in your area · ' + N(L.length - allMine) + ' elsewhere', html:'<div class="mbody">' +
      (L.length > 8 ? '<section class="ifilt">' + qfld('i-q', ST.iq, 'Find a unit ID') + '<div class="mchips">' + chips + '</div></section>' : '') +
      '<section class="blk"><div class="bhd"><h4>In your area · ' + N(mine.length) + '</h4>' + (narrowed ? '<button type="button" class="lnk" data-x="i-clear">Show all</button>' : '') + '</div><div class="mlist flat">' +
        (mine.length ? mine.slice(0, lm).map(r).join('') : '<div class="mempty">' + (narrowed ? 'Nothing matches in your area.' : 'Nothing waiting in your area.') + '</div>') + '</div>' + more('i', mine.length - lm, 25) + '</section>' +
      (rest.length ? '<section class="blk"><div class="bhd"><h4>Elsewhere · ' + N(rest.length) + '</h4></div><div class="mlist flat">' + rest.slice(0, lr).map(r).join('') + '</div>' + more('ir', rest.length - lr, 25) + '</section>' : '') + '</div>',
      after:refocus };
  }

  var AREAS = ['Top', 'Base', 'Front', 'Rear', 'Left side', 'Right side', 'Door', 'Corner'], SEV = [['Minor', 'ok'], ['Moderate', 'p2'], ['Major', 'p1']];
  /* a defect counts as beyond limits if its size is over the limit or the inspector judges it Major */
  function beyondOf(i, a){ return a.sev === 'Major' || WSH.within(i, a) !== true; }
  function inspView(T){
    var it = WSH.worklist().filter(function(x){ return x.key === T.key; })[0];
    if (!it) return { html:'<div class="mbody"><div class="note ok"><b>Done</b><span>This inspection is recorded.</span></div></div>' };
    if (ST.ansKey !== T.key){ ST.ans = {}; ST.ansKey = T.key; }
    var u = byId(it.uld), C = WSH.checklist(u), A = ST.ans, rts = it.kind === 'rts';
    var defs = C.filter(function(i){ return A[i.k] && A[i.k].res === 'def'; }), open = C.filter(function(i){ return !A[i.k] || !A[i.k].res; }).length, done = C.length - open;
    var untyped = defs.filter(function(i){ return !A[i.k].type || !A[i.k].sev; }).length, beyond = defs.filter(function(i){ return beyondOf(i, A[i.k]); }).length;
    var outcome = rts ? (beyond ? 'fail' : 'pass') : (beyond ? 'quarantine' : 'serviceable');
    var OUT = { pass:'Pass — ready to release', fail:'Fail — back to repair', quarantine:'Quarantine + work order', serviceable:'Record as serviceable' };
    var html = '<div class="mbody form">' +
      '<section class="iprog"><div class="ib"><i style="width:' + Math.round(done / C.length * 100) + '%"></i></div><span>' + done + ' of ' + C.length + ' checked' + (defs.length ? ' · ' + defs.length + ' defect' + (defs.length > 1 ? 's' : '') : '') + '</span>' +
        (open ? '<button type="button" class="lnk" data-x="rest-ok">Mark the other ' + open + ' OK</button>' : '') + '</section>' +
      (it.kind === 'ai' ? '<div class="note gap"><b>✦ Cameras flagged ' + R.esc(it.part) + ' · ' + it.conf + '%</b><span>Mark the item with the defect to confirm it, or mark it OK to reject the AI.</span></div>' : '') +
      C.map(function(i, n){ var a = A[i.k] || {};
        return '<section class="ichk' + (a.res === 'def' ? ' def' : a.res ? ' ans' : '') + '" data-ik="' + i.k + '"><div class="ih2"><span class="inum">' + (a.res === 'pass' ? svg(IC.check) : n + 1) + '</span><div><b>' + R.esc(i.n) + '</b><span>' + R.esc(i.a) + '</span></div></div>' +
          '<div class="ires">' + [['pass', 'OK'], ['def', 'Defect'], ['na', 'N/A']].map(function(r){ return '<button type="button" data-r="' + r[0] + '" aria-pressed="' + (a.res === r[0]) + '">' + r[1] + '</button>'; }).join('') + '</div>' +
          (a.res === 'def' ? '<div class="idef">' +
            '<div class="lbl2">Defect</div><div class="mchips">' + WSH.DEFECTS.map(function(t){ return '<button type="button" class="mchip" data-dt="' + t + '" aria-pressed="' + (a.type === t) + '">' + t + '</button>'; }).join('') + '</div>' +
            '<div class="lbl2">Where on the unit</div><div class="mchips">' + AREAS.map(function(t){ return '<button type="button" class="mchip" data-da="' + t + '" aria-pressed="' + (a.area === t) + '">' + t + '</button>'; }).join('') + '</div>' +
            '<div class="lbl2">Severity</div><div class="sevs">' + SEV.map(function(s){ return '<button type="button" class="sev ' + s[1] + '" data-ds="' + s[0] + '" aria-pressed="' + (a.sev === s[0]) + '">' + s[0] + '</button>'; }).join('') + '</div>' +
            (i.lim ? '<label class="sz"><span>Size</span><input type="number" inputmode="numeric" data-sz="1" value="' + R.esc(a.size == null ? '' : a.size) + '" placeholder="mm"><span>mm · allowed ≤ ' + i.lim + '</span></label>' : '<p class="hint">Any defect on this item fails it.</p>') +
            '<div class="mrow"><button class="photo' + (a.photo ? ' on' : '') + '" type="button" data-ph="1"><i></i>' + (a.photo ? 'Photo added' : 'Photo') + '</button><button class="photo' + (a.video ? ' on' : '') + '" type="button" data-vd="1"><i class="v"></i>' + (a.video ? 'Video added' : 'Video') + '</button></div>' +
            '<input class="dnote" type="text" data-dn="1" placeholder="Comment — what exactly, how it happened" value="' + R.esc(a.note || '') + '"></div>' : '') + '</section>'; }).join('') +
      '</div>';
    var foot = '<div class="sum">' + (open ? '<span class="why">' + open + ' item' + (open > 1 ? 's' : '') + ' still to check</span>' : untyped ? '<span class="why">Choose the defect type and severity</span>' : '<span>' + (beyond ? '<b class="p1">' + beyond + ' beyond limits</b>' : defs.length ? 'All defects within limits' : 'Everything OK') + '</span>') + '</div>' +
      '<button class="mbtn ' + (beyond ? 'danger solid' : 'prim') + '" type="button" data-x="ins-send" data-k="' + it.key + '" data-o="' + outcome + '"' + (open || untyped ? ' disabled' : '') + '>' + OUT[outcome] + '</button>';
    return { html:html, title:'<span class="mono">' + R.uldId(u.id) + '</span>', sub:it.tag + ' · ' + it.why, foot:foot };
  }

  /* ── what a scan finds (prototype: cycles through useful cases) ── */
  function nextScan(){
    var here = M.ulds.filter(function(u){ return u.zone === ST.here; });
    var pool = [M.ulds.filter(function(u){ return u.flags.indexOf('Missing') >= 0; })[0], M.ulds.filter(function(u){ return u.zone !== ST.here && u.zone !== 'FLT' && u.serv === 'Serviceable' && !u.flags.length; })[3]].concat(here).filter(Boolean);
    ST.sc++; return pool[(ST.sc - 1) % pool.length];
  }
  /* a scan started with a purpose (Move / Hand over / Damage) goes straight there after the card */
  function show(id){
    ST.recent = [id].concat(ST.recent.filter(function(x){ return x !== id; })); ST.mv = {}; ST.typed = '';
    var intent = ST.intent; ST.intent = null; ST.tab = 'scan';
    if (intent === 'damage') ST.dm = {};
    var u = byId(id), extra = intent === 'damage' ? [{ s:'dmg', id:id }] : intent === 'move' && may('move') ? [{ s:'move', id:id }] : intent === 'give' && u && u.custodian === myOrg() && may('transfer') ? [{ s:'give', id:id }] : [];
    if (intent === 'give') ST.give = { to:null, more:[], checked:false, photo:false };
    ST.stacks.scan = [ROOT.scan, { s:'card', id:id }].concat(extra);
    history.pushState({ mob:1 }, ''); save(); render();
    if (intent === 'give' && !extra.length) toast('Not yours to hand over', R.uldId(id) + ' is held by ' + (u ? u.custodian : '—'), 'p2');
  }

  /* ── events ─────────────────────────────────────────────────────── */
  document.addEventListener('click', function(e){
    if (!$('screen').contains(e.target) || e.target.closest('#msh')) return;
    /* idle for 30 min: confirm where you are before the next action */
    if (me() && Date.now() - ST.last > 30 * MIN && !e.target.closest('[data-x="sync"],[data-tab]')){ ST.last = Date.now(); save(); e.preventDefault(); return whereSheet({ title:'Still at ' + zn(ST.here) + '?', sub:'It’s been a while — check before recording anything', keep:true }); }
    ST.last = Date.now(); ss.set('uld.mob.last', ST.last);
    var t = e.target.closest('[data-tab]'); if (t){ ST.intent = null; if (ST.tab === t.dataset.tab) ST.stacks[ST.tab] = [ROOT[ST.tab]]; ST.tab = t.dataset.tab; save(); return render(); }
    var uu = e.target.closest('[data-u]'); if (uu) return show(uu.dataset.u);
    var to = e.target.closest('[data-to]'); if (to){ ST.mv.to = to.dataset.to; return render(); }
    var ac = e.target.closest('[data-act]'); if (ac){ ST.mv.act = ac.dataset.act; if (!NEEDS_FLIGHT[ST.mv.act]) ST.mv.flight = null; return render(); }   /* a flight only belongs to Load / Build-up / Stage */
    var hd = e.target.closest('[data-hand]'); if (hd) ST.hq = '', ST.hLim = 0, ST.hOpen = false; if (hd) return ST.tab === 'home' || ST.tab === 'scan' ? push({ s:'hand', id:hd.dataset.hand }) : go('home', { s:'hand', id:hd.dataset.hand });
    var cn = e.target.closest('[data-cnt]'); if (cn){ ST.here = cn.dataset.cnt; ST.tab = 'count'; ST.stacks.count = [ROOT.count, { s:'crun' }]; history.pushState({ mob:1 }, ''); save(); return render(); }
    var ins = e.target.closest('[data-ins]'); if (ins){ ST.ans = {}; ST.ansKey = ins.dataset.ins; return ST.tab === 'inspect' ? push({ s:'insp', key:ins.dataset.ins }) : go('inspect', { s:'insp', key:ins.dataset.ins }); }
    var ik = e.target.closest('[data-ik]');
    if (ik){ var k = ik.dataset.ik, a = ST.ans[k] = ST.ans[k] || {};
      var r = e.target.closest('[data-r]'); if (r){ a.res = r.dataset.r; if (a.res !== 'def'){ delete a.type; delete a.size; delete a.photo; delete a.video; delete a.area; delete a.sev; } return render(); }
      var dt = e.target.closest('[data-dt]'); if (dt){ a.type = dt.dataset.dt; return render(); }
      var da = e.target.closest('[data-da]'); if (da){ a.area = a.area === da.dataset.da ? null : da.dataset.da; return render(); }
      var ds = e.target.closest('[data-ds]'); if (ds){ a.sev = ds.dataset.ds; return render(); }
      if (e.target.closest('[data-ph]')){ a.photo = !a.photo; return render(); }
      if (e.target.closest('[data-vd]')){ a.video = !a.video; return render(); }
      return; }
    var ca = e.target.closest('[data-cans]'); if (ca){ ST.cAns = ca.dataset.cans; ST.cNote = ($('c-note') || {}).value || ST.cNote; return render(); }
    var ct = e.target.closest('[data-ctab]'); if (ct){ ST.cTab = ct.dataset.ctab; ST.cq = ''; ST.cLim = 0; return render(); }
    var ik2 = e.target.closest('[data-ik2]'); if (ik2){ ST.iKind = ik2.dataset.ik2; ST.iLim = ST.iLimR = 0; return render(); }
    var mo = e.target.closest('[data-more]'); if (mo){ var mk = mo.dataset.more;
      if (mk === 'c') ST.cLim = (ST.cLim || 12) + 20; if (mk === 'i') ST.iLim = (ST.iLim || 25) + 25; if (mk === 'ir') ST.iLimR = (ST.iLimR || 8) + 25; if (mk === 'h') ST.hLim = (ST.hLim || 20) + 20; return render(); }
    var qx = e.target.closest('[data-qx]'); if (qx){ ST[{ 'c-q':'cq', 'i-q':'iq', 'h-q':'hq' }[qx.dataset.qx]] = ''; ST.qFocus = qx.dataset.qx; return render(); }
    var dk = e.target.closest('[data-dk]'); if (dk){ ST.dm.k = dk.dataset.dk; ST.dm.note = ($('dmg-note') || {}).value || ST.dm.note; return render(); }
    var dar = e.target.closest('[data-darea]'); if (dar){ ST.dm.area = ST.dm.area === dar.dataset.darea ? null : dar.dataset.darea; ST.dm.note = ($('dmg-note') || {}).value || ST.dm.note; return render(); }
    var hk = e.target.closest('[data-hck]'); if (hk){ var tid = top().id; ST.hck[tid][hk.dataset.hck] = !ST.hck[tid][hk.dataset.hck]; return render(); }
    var vb = e.target.closest('[data-via]'); if (vb){ e.stopPropagation(); ST.via = vb.dataset.via; return render(); }
    var fb = e.target.closest('[data-fl]'); if (fb){ ST.mv.flight = ST.mv.flight === fb.dataset.fl ? null : fb.dataset.fl; return render(); }
    var ab = e.target.closest('[data-ago]'); if (ab){ ST.mv.ago = +ab.dataset.ago; return render(); }
    var gt = e.target.closest('[data-gto]'); if (gt){ ST.give.to = gt.dataset.gto; return render(); }
    var ga = e.target.closest('[data-gadd]'); if (ga){ (ST.give.more = ST.give.more || []).push(ga.dataset.gadd); return render(); }
    var gd = e.target.closest('[data-gdel]'); if (gd){ ST.give.more = (ST.give.more || []).filter(function(y){ return y !== gd.dataset.gdel; }); return render(); }
    var x = e.target.closest('[data-x]'); if (!x) return;
    var T = top(), u = T.id && byId(T.id);
    switch (x.dataset.x){
      case 'login': ST.who = $('lg-who').value; ST.here = (myZones()[0] || M.zones[0]).id; ST.tab = 'home'; resetStacks(); ULDACT.actor = sign(); ST.last = Date.now(); save(); render();
        return whereSheet({ title:'Where are you starting?', sub:'Moves, sightings and counts are recorded here — change it any time from “You’re at”.', required:true });
      case 'back': return back();
      case 'sync': return syncSheet();
      case 'here': return whereSheet();
      case 'me': var p = me(); return sheet({ title:p.name, sub:R.esc(p.role) + ' · ' + R.esc(M.orgName ? M.orgName(p.org) : p.org) + '<br>Signs records as <b>' + R.esc(sign()) + '</b>',
        body:'<div class="mlist flat">' + row('data-pf="skin"', null, ss.get('uld.mob.skin') === 'night' ? 'Day skin' : 'Night skin', 'Day is easier to read outdoors') + row('data-pf="queue"', null, 'Sending queue', pending().length ? pending().length + ' kept on the phone' : 'everything sent') +
          '<a class="mli" href="../pages/uld-list.html"><span class="t"><b>Open the console</b><span>ULD Registry on a desktop</span></span><span class="r">' + svg(IC.chev, 'chev') + '</span></a></div><button class="mbtn danger" type="button" data-pf="out">Sign out</button>',
        wire:function(s){ s.addEventListener('click', function(ev){ var b = ev.target.closest('[data-pf]'); if (!b) return; if (b.dataset.pf === 'skin') ss.set('uld.mob.skin', ss.get('uld.mob.skin') === 'night' ? 'day' : 'night'); if (b.dataset.pf === 'out'){ ST.who = null; ss.del('uld.mob.who'); ULDACT.actor = null; } closeSheet(); render(); if (b.dataset.pf === 'queue') syncSheet(); }); } });
      case 'fab': case 'go-scan': case 'qa-scan': ST.intent = null; ST.tab = 'scan'; ST.stacks.scan = [ROOT.scan]; save(); return render();
      case 'qa-move': case 'qa-dmg': case 'qa-give': ST.intent = { 'qa-move':'move', 'qa-dmg':'damage', 'qa-give':'give' }[x.dataset.x]; ST.tab = 'scan'; ST.stacks.scan = [ROOT.scan]; save(); return render();
      case 'qa-count': return go('count');
      case 'qa-insp': return go('inspect');
      case 'torch': ST.torch = !ST.torch; return render();
      case 'intent-x': ST.intent = null; return render();
      case 'scan': var n = nextScan(); ST.lastVia = ST.via || 'QR'; if (n) return show(n.id); return toast('Nothing to read', 'Point at the ID plate');
      case 'look': var id = ST.typed; ST.lastVia = 'Typed'; if (byId(id)) return show(id);
        return sheet({ title:R.uldId(id) + ' isn’t in the register', sub:'Check the plate again. If it’s right, report it — the controller registers it or corrects a misread.', from:'Unknown ID', to:'Sent to Vision Review', reasons:['New unit, never registered', 'Plate looks right — record may be wrong', 'Plate damaged — best guess'], confirm:'Report this ID',
          onOk:function(rr){ act('unknown', id, { zone:ST.here, why:rr }, 'Unknown ID ' + id); ST.typed = ''; } });
      case 'seen': return act('seen', u.id, { via:ST.lastVia }, 'Seen · ' + R.uldId(u.id));
      case 'here-move': return act('move', u.id, { to:ST.here, act:'Receive', photo:false, via:ST.lastVia }, (u.flags.indexOf('Missing') >= 0 ? 'Found · ' : 'Moved · ') + R.uldId(u.id) + ' → ' + (M.zoneById[ST.here] || {}).short);
      case 'to-move': ST.mv = {}; return push({ s:'move', id:u.id });
      case 'to-give': ST.give = { to:null, more:[], checked:false, photo:false }; return push({ s:'give', id:u.id });
      case 'g-check': ST.give.checked = !ST.give.checked; return render();
      case 'g-photo': ST.give.photo = !ST.give.photo; return render();
      case 'give-send': var G = ST.give, U2 = [u.id].concat(G.more || []);
        var before = (M.transfers || []).length, toastLess = true;
        return act('handover', u.id, { from:myOrg(), to:G.to, ulds:U2, zone:u.zone, photo:G.photo, kind:kindOf(myOrg(), G.to, U2.map(byId).map(function(x){ return x.owner; })) }, 'Hand over · ' + U2.length + ' unit' + (U2.length > 1 ? 's' : '') + ' → ' + G.to, function(){
          var tr = (M.transfers || []).length > before ? M.transfers[M.transfers.length - 1] : null;
          ST.give = {}; ST.stacks[ST.tab].pop(); ST.stacks[ST.tab].push({ s:'gdone', t:tr ? tr.id : null }); });
      case 'g-home': ST.stacks.scan = [ROOT.scan]; ST.tab = 'home'; save(); return render();
      case 'g-again': ST.intent = 'give'; ST.stacks.scan = [ROOT.scan]; ST.tab = 'scan'; save(); return render();
      case 'g-allair': ST.give.allAir = true; return render();
      case 'g-scan':   /* prototype: the next unit you hold in the same place */
        var base = byId(T.id), have = [T.id].concat(ST.give.more || []), nx = M.ulds.filter(function(v){ return v.zone === base.zone && have.indexOf(v.id) < 0 && giveable(v) && v.serv === 'Serviceable'; })[0];
        if (!nx) return toast('No more of your units here', 'Only units you hold in ' + zn(base.zone) + ' can be added', 'p2');
        (ST.give.more = ST.give.more || []).push(nx.id); return render();
      case 'h-all': var tH = (M.transfers || []).filter(function(y){ return y.id === T.id; })[0], left = tH.ulds.filter(function(id2){ return !ST.hck[tH.id][id2]; }).length;
        return sheet({ title:'Tick all ' + N(left) + ' units as checked?', sub:'Only if you really checked them another way. Your name and the reason go on the handover record.', from:N(tH.ulds.length - left) + ' checked', to:'All ' + N(tH.ulds.length) + ' checked',
          reasons:['Counted the stack — all there', 'Sealed or strapped load — checked the seal', 'Checked with the sender at the gate'], confirm:'Tick all',
          onOk:function(rr, nt){ tH.ulds.forEach(function(id2){ ST.hck[tH.id][id2] = true; }); ST.hAll = ST.hAll || {}; ST.hAll[tH.id] = { why:rr, note:nt }; (tH.log = tH.log || []).push({ at:Date.now(), what:'Ticked all ' + N(left) + ' remaining units on the ramp app · ' + rr + (nt ? ' — ' + nt : ''), who:sign() }); render(); } });
      case 'h-done': ST.hOpen = !ST.hOpen; return render();
      case 'i-clear': ST.iKind = 'all'; ST.iq = ''; ST.iLim = ST.iLimR = 0; return render();
      case 'h-scan': var tS = (M.transfers || []).filter(function(y){ return y.id === T.id; })[0], nxt = tS.ulds.filter(function(id2){ return !ST.hck[tS.id][id2]; })[0];
        if (nxt){ ST.hck[tS.id][nxt] = true; if (tS.ulds.length > 12) ST.hLast = { t:tS.id, id:nxt }; else toast('Checked', R.uldId(nxt) + ' is part of this handover'); } return render();
      case 'dmg': ST.dm = {}; return push({ s:'dmg', id:u.id });
      case 'mv-to': return toSheet();
      case 'dmg-photo': ST.dm.photo = !ST.dm.photo; return render();
      case 'dmg-send': var Dm = ST.dm, kk = DMG.filter(function(y){ return y[0] === Dm.k; })[0], nt2 = (($('dmg-note') || {}).value || '').trim();
        return act('damage', u.id, { reason:kk[1], area:Dm.area || null, photo:!!Dm.photo, note:nt2 }, 'Damage · ' + R.uldId(u.id), function(){ ST.dm = {}; ST.stacks[ST.tab].pop(); });
      case 'photo': ST.mv.photo = !ST.mv.photo; return render();
      case 'send-move': var to2 = ST.mv.to || ST.here;
        return act('move', u.id, { to:to2, act:ST.mv.act, photo:ST.mv.photo, flight:NEEDS_FLIGHT[ST.mv.act] ? (ST.mv.flight || u.flight || null) : null, via:ST.lastVia, at:Date.now() - (ST.mv.ago || 0) * MIN }, ST.mv.act + ' · ' + R.uldId(u.id) + ' → ' + ((M.zoneById[to2] || {}).short || to2), function(){ ST.mv = {}; ST.stacks[ST.tab].pop(); });
      case 'accept': var tA = M.transfers.filter(function(y){ return y.id === x.dataset.t; })[0];
        return sheet({ title:(tA.status === 'Disputed' ? 'Settle and accept ' : 'Accept ') + tA.id, sub:'Custody of ' + N(tA.ulds.length) + ' unit' + (tA.ulds.length > 1 ? 's' : '') + ' moves to ' + R.esc(M.partyName(tA.to)) + '.', from:'Held by ' + R.esc(tA.from), to:'Held by ' + R.esc(tA.to),
          reasons:tA.status === 'Disputed' ? ['Recounted — all units here', 'Damage was there before — noted on the LUC', 'Right unit swapped in'] : ['All units here and undamaged', 'Counted and checked', 'Damage noted on the LUC'], confirm:'Accept handover',
          onOk:function(rr, nt){ act('accept', null, { t:tA.id, reason:rr, note:nt }, 'Accept · ' + tA.id); } });
      case 'dispute': var tD = M.transfers.filter(function(y){ return y.id === x.dataset.t; })[0];
        return sheet({ title:'Dispute ' + tD.id, sub:'Custody stays with ' + R.esc(tD.from) + ' — they’re told why.', from:'Waiting for you', to:'Disputed', danger:true,
          reasons:['Count short', 'Unit damaged at handover', 'Wrong unit handed over', 'Not at the agreed handover point'], confirm:'Dispute',
          onOk:function(rr, nt){ act('dispute', null, { t:tD.id, reason:rr, note:nt }, 'Dispute · ' + tD.id); } });
      case 'c-type': ST.cType = true; ST.cTypeFocus = true; return render();
      case 'au-start': var sid = 'AU-' + (2300 + (M.auditSessions || []).length + 1);
        (M.auditSessions = M.auditSessions || []).push({ id:sid, zone:ST.here, status:'In progress', why:'Started on the ramp app', by:sign(), planned:Date.now(), started:Date.now(), counted:{}, extra:[], log:[{ at:Date.now(), what:'Started on the ramp app', who:sign() }] });
        ST.cLast = null; ST.cTab = 'todo'; ST.cType = false; M.saveSoon(); return push({ s:'crun' });
      case 'c-go': ST.tab = 'count'; ST.stacks.count = [ROOT.count, { s:'crun' }]; history.pushState({ mob:1 }, ''); save(); return render();
      case 'c-fin': ST.cAns = null; ST.cNote = ''; return push({ s:'cfin' });
      case 'c-back': ST.cTab = 'todo'; return back();
      case 'c-home': ST.stacks.count = [ROOT.count]; ST.tab = 'home'; save(); return render();
      case 'c-send': var cs = cState(), S4 = cs.S, ans = C_ANS.filter(function(o){ return o[0] === ST.cAns; })[0], why = cs.todo.length ? (ans ? ans[1] : '') : 'Whole zone counted — everything found', note = (($('c-note') || {}).value || '').trim();
        S4.log.push({ at:Date.now(), what:'Counting done on the ramp app · ' + cs.got.length + ' of ' + cs.E.length + ' found · ' + why + (note ? ' — ' + note : ''), who:sign() });
        S4.handed = { by:sign(), at:Date.now(), why:why, note:note, found:cs.got.length, of:cs.E.length };
        M.saveSoon(); ST.stacks.count = [ROOT.count, { s:'cdone' }]; history.pushState({ mob:1 }, ''); return render();
      case 'au-scan': case 'au-type':
        var S = M.auditSessions.filter(function(s){ return s.zone === ST.here && s.status === 'In progress'; })[0];
        var E = M.ulds.filter(function(v){ return v.zone === ST.here && v.recon !== 'Unexpected' && v.ops !== 'Retired' && !S.counted[v.id] && !pending().some(function(q){ return q.kind === 'count' && q.uld === v.id; }); });
        ST.ac++; var pick = x.dataset.x === 'au-type' ? byId(x.dataset.id) : (ST.ac % 7 === 0 ? M.ulds.filter(function(v){ return v.zone !== ST.here && v.zone !== 'FLT' && !S.extra.some(function(e2){ return e2.id === v.id; }); })[ST.ac % 40] : E[0]);
        if (!pick) return toast('Everything expected is found', 'Tap “I’ve finished counting” to tell the controller');
        var extra = pick.zone !== ST.here, dup = !!S.counted[pick.id] || S.extra.some(function(e2){ return e2.id === pick.id; });
        ST.cLast = { s:S.id, id:pick.id, extra:extra, from:pick.zone, dup:dup };
        if (dup) return render();   /* the last-scan card says it's already counted */
        if (extra && ST.cTab !== 'extra') ST.cTab = ST.cTab || 'todo';
        return act('count', pick.id, { session:S.id, extra:extra }, 'Count · ' + R.uldId(pick.id) + (extra ? ' (not expected)' : ''));
      case 'au-done': ST.cAns = null; ST.cNote = ''; return push({ s:'cfin' });
      case 'rest-ok': WSH.checklist(byId(WSH.worklist().filter(function(w2){ return w2.key === T.key; })[0].uld)).forEach(function(i){ if (!ST.ans[i.k] || !ST.ans[i.k].res) ST.ans[i.k] = { res:'pass' }; }); return render();
      case 'ins-send': var it = WSH.worklist().filter(function(w2){ return w2.key === x.dataset.k; })[0], oc = x.dataset.o, bad = oc === 'quarantine' || oc === 'fail';
        return sheet({ title:{ pass:'Pass the RTS inspection', fail:'Fail the RTS inspection', quarantine:'Quarantine ' + R.uldId(it.uld), serviceable:'Record as serviceable' }[oc], danger:bad,
          from:it.kind === 'rts' ? 'Awaiting RTS' : (byId(it.uld) || {}).serv, to:{ pass:'Ready to release', fail:'Back to repair', quarantine:'Quarantine + work order', serviceable:'Serviceable' }[oc],
          reasons:bad ? ['Defect beyond the allowed limit', 'Structural damage', 'Can’t be checked safely'] : ['All checks passed', 'Defects within limits', it.kind === 'ai' ? 'No damage — camera was wrong' : 'Checked against the owner manual'], confirm:'Record inspection',
          onOk:function(rr, nt){
            /* damage record detail (FRD §10): area, severity, comment, video — carried into the inspection note and the work order */
            var C2 = WSH.checklist(byId(it.uld)), ev = C2.filter(function(i){ var q2 = ST.ans[i.k]; return q2 && q2.res === 'def'; }).map(function(i){ var q2 = ST.ans[i.k];
              return i.n + ': ' + [q2.type && q2.type.toLowerCase(), q2.area ? 'at ' + q2.area.toLowerCase() : '', q2.sev ? q2.sev.toLowerCase() : '', q2.note, q2.video ? 'video attached' : ''].filter(Boolean).join(', '); });
            var ans = JSON.parse(JSON.stringify(ST.ans));
            /* the measured size is kept as measured; a Major judgement drives the outcome (quarantine), not a changed number */
            nt = [nt].concat(ev).filter(Boolean).join(' · ');
            act('insp', it.uld, { key:it.key, ans:ans, outcome:oc, reason:rr, note:nt }, 'Inspection · ' + R.uldId(it.uld) + ' · ' + (bad ? 'failed' : 'passed'), function(){ ST.ans = {}; ST.ansKey = null; ST.stacks[ST.tab].pop(); }); } });
    }
  });
  document.addEventListener('input', function(e){
    if (e.target.id === 'm-id'){ ST.typed = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10); ST.focusId = true; render(); }
    if (e.target.dataset.sz){ var k = e.target.closest('[data-ik]').dataset.ik; ST.ans[k].size = e.target.value; render();   /* live: the decision follows the size; keep typing in the same field */
      var f = document.querySelector('.ichk[data-ik="' + k + '"] [data-sz]'); if (f){ f.focus(); var v = f.value; f.value = ''; f.value = v; } }
    var qk = { 'c-q':['cq', 'cLim'], 'i-q':['iq', 'iLim'], 'h-q':['hq', 'hLim'] }[e.target.id];
    if (qk){ ST[qk[0]] = e.target.value; ST[qk[1]] = 0; ST.qFocus = e.target.id; render(); }
    if (e.target.id === 'c-note') ST.cNote = e.target.value;
    if (e.target.id === 'dmg-note') ST.dm.note = e.target.value;
    if (e.target.dataset.dn){ var k2 = e.target.closest('[data-ik]').dataset.ik; ST.ans[k2].note = e.target.value; }
  });
  document.addEventListener('change', function(e){
    if (e.target.id === 'm-to' && e.target.value){ ST.mv.to = e.target.value; render(); }
  });
  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape' && document.querySelector('#msh [data-sh="x"]')) closeSheet();   /* a required sheet (where you start) can't be dismissed */
    if (e.key === 'Enter' && e.target.id === 'm-id' && VALID.test(ST.typed)) document.querySelector('[data-x="look"]').click();
    if (e.key === 'Enter' && e.target.id === 'au-id'){ var id = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!byId(id)) return toast('Not in the register', id + ' — check the plate', 'p2');
      var b = document.createElement('button'); b.dataset.x = 'au-type'; b.dataset.id = id; document.querySelector('.mbody').appendChild(b); b.click(); }
  });

  if (me()) ULDACT.actor = sign();
  render();
  setInterval(function(){ var s = document.querySelector('.sbar > span'); if (s) s.textContent = hhmm(Date.now()); }, 30000);
})();
