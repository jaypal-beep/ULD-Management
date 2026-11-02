/* ULD 360° — the full truth and history of one ULD.
   Reading order follows the questions people bring:
   1. Can I use it?          → header verdict (allocatable / not, and why)
   2. Is anything wrong?     → one banner with its fix
   3. What is it doing now?  → five states in one strip, each with since-when and source
   4. How sure are we?       → evidence: latest camera still, OCR box, confidence
   5. Who has it?            → owner → operator → held by
   6. What happened?         → tabs: Timeline · Maintenance · Alerts · Audit
   Every action goes through js/uldactions.js (reason dialog + audit entry). */
(function(){
  var M = window.MOCK, IS = INV.IS;
  var $ = function(id){ return document.getElementById(id); };
  var id = (new URLSearchParams(location.search).get('id') || '').toUpperCase().replace(/\s+/g, '');
  var u = M.ulds.filter(function(x){ return x.id === id; })[0];
  var ST = { tab:'timeline', src:'all', ev:null };     /* ev: the evidence reference picked in the timeline */
  var LOCK = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>';

  /* back to the Registry with the same filters (kept by the Registry) */
  var backQ = ''; try { backQ = sessionStorage.getItem('uld.listq') || ''; } catch (e){}
  /* back to where you came from (Alerts, Flights, Workshop…), else the Registry with its filters */
  var FROM = SHELL.from('uld-list.html' + (backQ ? '?' + backQ : ''), 'ULD Registry'), BACK = FROM.href;
  SHELL.crumb([{ t:FROM.label, k:'reg' }, u ? R.uldId(u.id) : 'Not found'], function(){ location.href = BACK; });

  /* clock time for "n minutes ago" in the chosen time zone */
  function clock(min){
    var d = new Date(Date.now() - min * 60000 + (SHELL.tz() === 'IST' ? 330 * 60000 : 0));
    var day = Math.floor(min / 1440);
    return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0') + (day >= 1 ? ' · ' + d.getUTCDate() + ' ' + ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getUTCMonth()] : '');
  }

  if (!u){
    $('u360').innerHTML = '<section class="panel nf"><h2>' + (id ? R.uldId(id) + ' is not in the registry' : 'No ULD selected') + '</h2>' +
      '<p>Check the ID for characters cameras often confuse (O/0, I/1, B/8, S/5), or search the Registry.</p>' +
      '<div class="acts"><a class="abtn prim" href="' + BACK + '">← Back to ' + R.esc(FROM.label) + '</a></div></section>';
    return;
  }
  document.title = R.uldId(u.id) + ' · ULD 360° · ULD Control Console';

  /* ── lifecycle (FRD §5): which of the 14 stages is it in? ─────────── */
  var STAGES = ['Receipt', 'Storage', 'Inspection', 'Build-up', 'Security', 'Airside', 'Loading', 'Flight', 'Unloading', 'Breakdown', 'Return', 'Maintenance', 'RTS', 'Retirement'];
  function stageOf(){
    if (u.ops === 'Retired') return 13;
    if (u.maint === 'Awaiting RTS') return 12;
    if (IS.unserv(u)) return 11;
    if (u.zone === 'FLT') return 7;
    if (u.ops === 'Loaded') return 6;
    if (u.ops === 'Built-up') return /APR/.test(u.zone) ? 5 : 3;
    if (u.ops === 'Assigned') return 3;
    if (u.ops === 'In-transit') return 10;
    if (IS.suspected(u)) return 2;
    if (/BBA|CT-BD/.test(u.zone)) return 9;
    if (u.zone === 'CG-IN') return 0;
    return 1;
  }

  /* ── render everything ───────────────────────────────────────────── */
  function render(){
    var v = ULDACT.verdict(u), t = M.typeById[u.type] || {}, own = M.ownerById[u.owner] || {}, f = u.flight && M.flightByNo[u.flight];
    var mst = M.uldMaster(u), E = M.eventsFor(u);
    /* redesigned 27 Oct 2026: identity + verdict on top · the five states · then what changes (main) beside what is fixed (side) */
    $('u360').innerHTML = head(v, t, own, f, states(E, f)) +
      '<div class="u-main">' + whereWho() + life() + tabs(E, mst) + '</div>' +
      '<div class="u-side">' + evidence(E) + spec() + '</div>';
    wire();
  }

  /* 1 · header: identity + flags + actions, then ONE strip that answers "can I use it?" —
     the verdict, and when something is wrong, what it is and its fix (was a separate banner) */
  function head(v, t, own, f, st5){
    var prim = primary(), st = v.ok ? (v.warn ? 'warn' : 'ok') : v.busy ? 'busy' : 'no';
    var icon = v.ok ? (v.warn ? '!' : '✓') : v.busy ? '↻' : LOCK, b = banner(f);
    if (prim && b && b[3] && b[3][0] === prim[0]) prim = null;     /* the fix sits beside its reason, once */
    var why = v.ok ? (v.warn || 'serviceable, free and nothing holding it') : v.why;
    /* the same item header as every other detail page (worklist.css .ihd): back · ID + flags · one line · actions */
    return '<section class="panel uh"><header class="ihd">' +
      '<a class="iback" href="' + BACK + '" aria-label="Back to ' + R.esc(FROM.label) + '" title="Back to ' + R.esc(FROM.label) + '"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></a>' +
      '<span class="u-ty" aria-hidden="true">' + u.type + '</span>' +
      '<div class="ihd-m"><div class="ihd-1"><h1 class="ihd-id">' + R.uldId(u.id) + '</h1><span class="uhd-n" title="' + R.esc(u.type + ' · ' + (t.name || '') + ' · owned by ' + (own.name || u.owner)) + '">' + R.esc(t.name || '') + '</span>' + u.flags.map(R.flag).join('') + '</div></div>' +
      '<div class="ihd-a">' + (prim ? '<button class="abtn prim" type="button" data-act="' + prim[0] + '">' + prim[1] + '</button>' : '') +
        '<button class="abtn" type="button" id="b-more" aria-haspopup="true" aria-expanded="false">More actions ▾</button></div>' +
    '</header>' +
    /* the banner's title already says why a unit is blocked, so the verdict keeps only its word then ("in use" keeps its own reason) */
    '<div class="ustrip t-' + (b ? b[0] : st) + '"><span class="verdict ' + st + '"' + (b && !v.busy ? ' title="' + R.esc(why) + '"' : '') + '><i class="vi">' + icon + '</i><b>' + (v.ok ? 'Allocatable' : v.busy ? 'In use' : 'Not allocatable') + '</b>' +
        (b && !v.busy ? '' : '<span>' + R.esc(why) + '</span>') + '</span>' +
      (b ? '<span class="ub"><b>' + b[1] + '</b><span>' + b[2] + '</span></span><span class="sp"></span>' +
        '<span class="uacts">' + b.slice(3).map(function(a, i){ return '<button class="abtn' + (i || prim ? '' : ' prim') + '" type="button" data-act="' + a[0] + '">' + a[1] + '</button>'; }).join('') + '</span>' : '') +
    '</div>' + st5 + '</section>';
  }
  function primary(){
    var bad = IS.unserv(u) || u.flags.indexOf('Custody mismatch') >= 0 || u.flags.indexOf('Duplicate identity') >= 0;
    if (u.flight && M.flightByNo[u.flight].dir === 'D' && bad) return ['unflight', 'Remove from ' + u.flight + '…'];
    if (IS.suspected(u)) return ['confirm', 'Confirm AI damage…'];
    if (IS.missing(u)) return ['move', 'Record sighting…'];
    if (u.flags.indexOf('Duplicate identity') >= 0) return ['vision', 'Resolve duplicate →'];
    if (u.flags.indexOf('Custody mismatch') >= 0) return ['transfer', 'Transfer custody…'];
    if (u.flags.indexOf('Misplaced') >= 0) return ['correct', 'Correct location…'];
    var w = WSH.ofUld(u.id);
    if (w && !WSH.releaseLock(w)) return ['release', 'Release to service…'];
    if (w && w.stage === 'Awaiting RTS') return ['rtsgo', 'Do the RTS inspection →'];
    if (w) return ['wo', 'Open work order ' + w.id];
    if (u.maint === 'Awaiting inspection') return ['inspect', 'Open in Inspections →'];
    if (u.serv === 'Serviceable' && u.maint === 'None' && u.zone !== 'FLT') return ['inspect', 'Raise inspection…'];
    return null;
  }

  /* 2 · the exceptional state and its fix: [tone, title, text, ...actions] — shown in the header strip */
  function banner(f){
    var b = null;
    if (IS.missing(u)) b = ['p1', 'Missing', 'Not seen for ' + R.dur(u.lastSeenMin / 60) + ' — last seen in ' + R.zoneName(u.zone) + ' by ' + u.src + '. Search the zone, then record the sighting.', ['move', 'Record sighting…']];
    else if (IS.suspected(u)) b = ['gap', '✦ AI damage suspected', 'A camera flagged possible damage. Serviceability stays Serviceable until an inspector confirms or rejects it.', ['confirm', 'Confirm…'], ['reject', 'Reject…']];
    else if (u.flags.indexOf('Duplicate identity') >= 0) b = ['p1', 'Duplicate identity', 'This ID was read in two places at once. Allocation is blocked until the true identity is confirmed in Vision Review.', ['vision', 'Resolve in Vision Review →']];
    else if (u.flags.indexOf('Custody mismatch') >= 0) b = ['p1', 'Owner not agreed for the operator', 'Owned by ' + u.owner + ' but on ' + (f ? f.no + ' (' + f.al + ')' : 'another airline') + ' with no interline agreement. Remove it from the flight or record an agreement.'].concat(f ? [['unflight', 'Remove from ' + f.no + '…']] : []);
    else if (u.serv === 'Quarantine') b = ['p1', LOCK + ' In quarantine', 'Confirmed beyond limits. Locked out of allocation until a work order is completed and the RTS inspection passes.' + (f ? ' It is still assigned to ' + f.no + '.' : '')].concat(f ? [['unflight', 'Remove from ' + f.no + '…']] : []);
    else if (u.serv === 'Unserviceable') b = ['p1', LOCK + ' Unserviceable', 'In the workshop (' + u.maint + '). Returns to service only after the RTS inspection.'];
    else if (u.flags.indexOf('Misplaced') >= 0) b = ['p2', 'Wrong location', 'Seen in ' + R.zoneName(u.zone) + ', outside the zones authorised for its owner and custodian.', ['correct', 'Correct location…']];
    if (b) b[1] = b[1].replace(LOCK + ' ', '');      /* the verdict beside it already carries the lock */
    return b;
  }

  /* 3 · the five states (FR-005: one current value per dimension), each with since-when and its source.
     A state that is the problem gets the soft tint of its colour, so the eye lands on it. */
  function states(E, f){
    var last = E.filter(function(e){ return e.now; })[0] || {}, mst = M.uldMaster(u);
    var maintSince = u.woAgeH != null && u.maint !== 'None' ? u.woAgeH * 60 : null;
    var cells = [
      ['Serviceability', R.serv(u.serv), u.serv === 'Serviceable' ? (u.releasedH != null ? 'back since ' + R.ago(u.releasedH * 60) : mst.lastInspDays == null ? 'not inspected yet' : mst.lastInspDays === 0 ? 'inspected on receipt' : 'last inspected ' + mst.lastInspDays + ' d ago') : 'since ' + R.ago((u.woAgeH || 6) * 60), u.serv === 'Serviceable' ? 'inspector' : 'inspector · F. Shaikh',
        u.serv !== 'Serviceable' ? 'p1' : ''],
      ['Operational', R.sb(u.ops === 'Unknown' ? 'Unknown' : u.ops, R.opsCls[u.ops]) + (f ? ' <span class="mono">' + f.no + '</span>' : ''), f ? (f.dir === 'D' ? 'STD in ' + R.mins(f.t) + ' · Bay ' + f.bay : 'STA in ' + R.mins(f.t)) : u.zone === 'FLT' ? 'away from BOM' : 'since ' + R.ago(Math.max(1, u.dwellH * 60)), f ? 'flight record' : 'events',
        u.ops === 'Unknown' ? 'p1' : ''],
      ['Maintenance', u.maint === 'None' ? '<span class="u2-none">None</span>' : R.sb(u.maint, R.maintCls[u.maint]), maintSince != null ? 'WO open ' + R.dur(u.woAgeH) + (u.woAgeH > M.maint.slaH ? ' · <b class="p1">over SLA</b>' : '') : 'next check in ' + mst.nextInspDays + ' d', u.wo || (u.maint !== 'None' ? 'workshop' : 'schedule'),
        maintSince != null && u.woAgeH > M.maint.slaH ? 'p2' : ''],
      ['Location', '<b>' + R.zoneName(u.zone) + '</b>' + (last.now && last.dir === 'out' ? ' <span class="dir d-out">' + DIR.out[0] + ' leaving</span>' : ''), u.zone === 'FLT' ? 'airborne' : (IS.missing(u) ? 'last seen ' : 'seen ') + R.ago(u.lastSeenMin) + (u.zone !== 'FLT' ? ' · here ' + R.dur(u.dwellH) : ''),
        u.zone === 'FLT' ? 'flight record' : R.src(u.src, u.conf) + (u.px && !u.zone0 ? ' <span class="mute">won over ' + M.pxOf(u).lose.src + '</span>' : ''),
        IS.missing(u) ? 'p1' : u.flags.indexOf('Misplaced') >= 0 ? 'p2' : ''],
      ['Custody', '<b>' + R.esc(M.partyName ? M.partyName(u.custodian) : u.custodian) + '</b>', 'owner ' + u.owner + (u.operator !== u.owner ? ' · operator ' + u.operator : ''), 'custody record',
        u.flags.indexOf('Custody mismatch') >= 0 ? 'p1' : '']
    ];
    return '<div class="ust" role="group" aria-label="Current state">' + cells.map(function(x){
      return '<div class="usc' + (x[4] ? ' t-' + x[4] : '') + '"><span class="k">' + x[0] + '</span><span class="v">' + x[1] + '</span><span class="s">' + x[2] + '</span><span class="src2">' + x[3] + '</span></div>'; }).join('') + '</div>';
  }

  /* 4 · where it is and who has it — two lists in the same row style, side by side:
     the location from airport down to the slot, and the hand-over owner → operator → held by */
  var lrow = function(k, v, cls){ return '<li' + (cls ? ' class="' + cls + '"' : '') + '><span class="k">' + k + '</span><span class="v">' + v + '</span></li>'; };
  function whereWho(){
    var hdl = ((M.handlers.filter(function(h){ return h.code === u.custodian; })[0]) || {}).name || (u.zone === 'FLT' ? 'in the air' : '');
    var diff = u.operator !== u.owner, agreed = diff && M.mayFly(u.operator, u.owner);
    var op = diff ? (agreed ? 'interline · agreed' : '<b class="p1">not agreed</b>') : 'same as owner';
    var who = function(name, code, note){ return '<b>' + R.esc(name) + '</b><span class="cd">' + code + '</span>' + (note ? '<em>' + note + '</em>' : ''); };
    return '<section class="panel uwhere"><header><h2>Location &amp; custody</h2></header><div class="pbody uw2">' +
      '<section class="uw-c"><h4>Where it is</h4>' + whereRow() + '</section>' +
      '<section class="uw-c"><h4>Who has it</h4><ol class="ulist">' +
        lrow('Owner', who((M.ownerById[u.owner] || {}).name || u.owner, u.owner, '')) +
        lrow('Operator', who((M.ownerById[u.operator] || {}).name || u.operator, u.operator, op), diff && !agreed ? 'bad' : diff ? 'warn' : '') +
        lrow('Held by', who(hdl && hdl !== 'in the air' ? hdl : u.custodian, u.custodian, hdl === 'in the air' ? hdl : 'custody now'), 'on') +
      '</ol></section>' +
    '</div></section>';
  }

  /* 5 · lifecycle (FRD §5): the 14 stages, the current one named in the header */
  function life(){
    var st = stageOf();
    return '<section class="panel ulife"><header><h2>Lifecycle</h2><span class="sp"></span><span class="lfs"><b>' + STAGES[st] + '</b>' +
        (IS.missing(u) ? 'last known stage — current stage unknown' : 'stage ' + (st + 1) + ' of ' + STAGES.length) + '</span></header><div class="pbody">' +
      '<ol class="u2-lc">' + STAGES.map(function(s2, i){
        return '<li class="' + (i < st ? 'done' : i === st ? (IS.unserv(u) || IS.missing(u) ? 'late' : 'now') : '') + '" title="' + (i + 1) + ' · ' + s2 + '"><i></i><span>' + s2 + '</span></li>'; }).join('') + '</ol></div></section>';
  }

  /* 6 · the fixed facts: specification and what it fits (side column, under Evidence) */
  function spec(){
    var mst = M.uldMaster(u), sp = mst.spec;
    var kv = function(k, v, wide){ return '<div' + (wide ? ' class="w"' : '') + '><dt>' + k + '</dt><dd>' + v + '</dd></div>'; };
    var nm = function(L, k){ return (L.filter(function(x){ return x[0] === k; })[0] || [k, k])[1]; };
    return '<section class="panel uspec"><header><h2>Specification</h2></header><div class="pbody"><dl class="u2-spec">' +
        kv('Type', u.type + ' · ' + R.esc(u.cat)) + kv('Contour', R.esc(sp.contour || '—')) + kv('Base', R.esc(sp.base || '—')) + kv('Height', R.esc(sp.h || '—')) +
        kv('Tare', sp.tare != null ? R.num(sp.tare) + ' kg' : '—') + kv('Max gross', sp.mgw != null ? R.num(sp.mgw) + ' kg' : '—') + kv('Serial', R.esc(mst.serial)) + kv('Made', R.esc(mst.maker + ' · ' + mst.made)) + kv('Certification', R.esc(mst.cert), true) +
      '</dl>' + (sp.deck || sp.ac ? '<h4 class="ufit-h">Fits</h4><dl class="u2-spec u2-fit">' +
        kv('Deck', R.esc((sp.deck || []).join(' and ') || '—'), true) + kv('Aircraft', R.esc((sp.ac || []).map(function(k){ return nm(M.AC, k); }).join(', ') || '—'), true) +
        kv('Positions', R.esc((sp.pos || []).map(function(k){ return nm(M.POS, k); }).join(', ') || '—'), true) + kv('Load contours', R.esc((sp.lc || []).map(function(k){ return nm(M.LC, k); }).join(', ') || '—'), true) +
        (sp.note ? kv('Handling', R.esc(sp.note), true) : '') + '</dl>' : '') + '</div></section>';
  }

  /* where exactly: airport › area › zone › sub-zone › slot, and the geofence it is inside */
  function whereRow(){
    if (u.zone === 'FLT') return '<p class="u2-note">Airborne — the location comes back with the arrival.</p>';
    var P = M.locPath(u), p = M.placeOf(u), g = p.sub && M.fenceOf(u.zone, p.sub.id) || M.fenceOf(u.zone), alt = u.px && !u.zone0 && !p.slot;
    var K = ['Airport', 'Terminal', 'Zone', 'Sub-zone'], last = P.length - 1;
    var rows = P.map(function(x, i){
      var k = K[i] || (/^Slot /.test(x) ? 'Slot' : 'Stand'), v = K[i] ? x : x.replace(/^Slot /, '');
      return lrow(k, i === last ? '<b>' + R.esc(v) + '</b>' : R.esc(v), i === last ? 'on' : '');
    }).join('');
    /* what is not known is said in the row where it would be */
    if (!p.sub && !alt) rows += lrow('Sub-zone', '<span class="mute">No sub-zone or slot recorded.</span>', 'na');
    else if (alt) rows += lrow('Slot', '<span class="mute">Slot not known — placed by the ' + R.esc(M.SRCN[u.src] || u.src).toLowerCase() + '.</span>', 'na');
    return '<ol class="ulist">' + rows + '</ol>' +
      (g ? '<span class="u2-geo' + (u.geoHit ? ' bad' : '') + '" title="Geofence — entering: ' + g.enter + ' · leaving: ' + g.leave + '">◎ inside “' + R.esc(g.name) + '”</span>' : '');
  }

  /* 4 · evidence: the latest camera still with the OCR box (synthetic, no people);
     under it what happened, where and which way; then the recent camera events */
  function evidence(E){
    var cams = E.filter(function(e){ return e.src === 'CAM' && e.cam; }), pick = ST.ev && cams.filter(function(c){ return c.ev === ST.ev; })[0];
    var e = pick || cams[0];
    var ai = IS.suspected(u) && !pick ? E.filter(function(x){ return x.type === 'AI detection'; })[0] : null;
    return '<section class="panel uev" id="u-ev"><header><h2>Evidence</h2><span class="hint">' + (pick ? 'picked in the timeline' : e ? 'latest camera event' : 'no camera image') + '</span>' +
        (pick ? '<span class="sp"></span><button class="lnk" type="button" data-ev="">Show latest</button>' : '') + '</header><div class="pbody">' +
      (e ? still(e, ai) : '<div class="nostill">' + (u.zone === 'FLT' ? 'Airborne — the last image was taken at departure.' : 'Last seen by ' + ({ MOB:'a mobile scan', MAN:'manual entry', RFID:'an RFID reader' })[u.src] + ' — no camera image for this sighting.') + '</div>') +
      '<h3 class="sec">Recent camera events</h3><div class="sights2">' + (cams.length ? cams.slice(0, 4).map(function(c){
        return '<button type="button" class="sg2' + (c === e ? ' on' : '') + '" data-ev="' + c.ev + '" title="' + c.cam + ' · ' + c.ev + '">' +
          '<span class="sgt2"><b>' + hhmm(c.min) + '</b><i>' + dayShort(c.min) + '</i></span>' +
          '<span class="sgb"><b>' + R.esc(c.type) + '</b><span>' + R.esc(place(c.to || c.zone)) + (c.dir ? ' <em class="d-' + c.dir + '">' + DIR[c.dir][0] + ' ' + DIR[c.dir][1] + '</em>' : '') + '</span></span>' +
          (c.conf ? '<span class="cf ' + (c.conf >= 90 ? 'ok' : 'p2') + '">' + Math.round(c.conf) + '%</span>' : '') + '</button>';
      }).join('') : '<div class="mute">None in the recent history.</div>') + '</div></div></section>';
  }
  function still(e, ai){
    var how = e.sess ? R.esc(e.by.charAt(0).toUpperCase() + e.by.slice(1)) + ' in Vision Review' : e.confirmed ? 'Read below 90% — confirmed by a person' : 'Read by the vision engine';
    return '<figure class="still">' + R.still({ id:u.id, pallet:u.cat === 'Pallet', conf:e.conf != null ? Math.round(e.conf) : null, ai:ai ? ai.conf : null, cam:e.cam, dir:e.dir ? (e.dir === 'in' ? 'in' : 'out') : null,
      caption:clock(e.min) + ' ' + SHELL.tz() + ' · ' + R.zoneName(e.zone) }) +
      '<figcaption class="fc"><div class="fc1"><b>' + R.esc(e.type) + '</b>' + (e.loc ? '<span>' + (e.from && e.from !== e.to ? R.esc(place(e.from)) + ' → ' : '') + '<b>' + R.esc(e.to ? place(e.to) : 'leaving ' + place(e.zone)) + '</b></span>' : '') +
        (e.dir ? '<em class="d-' + e.dir + '">' + DIR[e.dir][0] + ' ' + DIR[e.dir][1] + '</em>' : '') + '</div>' +
        '<div class="fc2">' + e.cam + (e.conf != null ? ' · ' + Math.round(e.conf) + '% read' : '') + ' · ' + how + (e.sup ? ' · superseded' : '') + (e.lagMin ? ' · received ' + e.lagMin + ' min late' : '') + '</div>' +
        '<div class="fc3">' + (/^CLIP/.test(e.ev) ? 'Clip ' : 'Still ') + e.ev + '</div></figcaption></figure>';
  }
  /* times, places, route + direction: the shared timeline helpers (render.js R.TL) */
  var hhmm = R.TL.hhmm, dayShort = R.TL.dayShort, place = R.TL.place, DIR = R.TL.DIR, moved = R.TL.moved;


  /* 5 · tabs */
  function tabs(E, mst){
    var al = M.alerts.filter(function(a){ return a.uld === u.id; }), au = M.auditFor(u);
    var T = [['timeline', 'Timeline', E.length], ['maint', 'Maintenance', null], ['alerts', 'Alerts', al.length], ['audit', 'Audit', au.length]];
    return '<section class="panel utabs"><header class="uth"><div class="tabs" role="tablist">' + T.map(function(x){
        return '<button class="tab" role="tab" type="button" data-tab="' + x[0] + '" aria-selected="' + (ST.tab === x[0]) + '">' + x[1] + (x[2] != null ? ' <span class="n">' + x[2] + '</span>' : '') + '</button>';
      }).join('') + '</div><span class="sp"></span>' + tool(E) + '</header><div class="tbody">' +
      ({ timeline:timeline, maint:maint, alerts:alerts, audit:audit })[ST.tab](E, mst, al, au) + '</div></section>';
  }
  function tool(E){
    if (ST.tab === 'timeline'){
      var n = { all:E.length, vision:E.filter(function(e){ return e.src === 'CAM'; }).length }; n.other = n.all - n.vision;
      return '<span class="hint">Newest first · times in ' + SHELL.tz() + '</span><span class="seg sm" id="tl-src">' + SRCS.map(function(s){
        return '<button type="button" class="fbtn" data-src="' + s[0] + '" aria-pressed="' + (ST.src === s[0]) + '">' + s[1] + ' <span class="n">' + n[s[0]] + '</span></button>'; }).join('') + '</span>';
    }
    if (ST.tab === 'audit') return '<span class="hint">' + LOCK + ' Read-only — entries can’t be edited or deleted, by anyone.</span><a class="abtn" href="audit-log.html?q=' + encodeURIComponent(new URLSearchParams(location.search).get('id') || '') + '">Open in Audit Trail →</a>';
    return '';
  }
  var SRCS = [['all', 'All sources'], ['vision', 'Vision'], ['other', 'Other sources']];
  function timeline(E){
    var L = E.filter(function(e){ return ST.src === 'all' || (ST.src === 'vision' ? e.src === 'CAM' : e.src !== 'CAM'); });
    return (L.length ? R.timeline(L, { ev:ST.ev }) : '<div class="mute tl0">No events from ' + (ST.src === 'vision' ? 'vision' : 'other sources') + ' yet.</div>');
  }
  function maint(E, mst){
    var w = WSH.ofUld(u.id), last = WSH.lastOf(u.id), lock = WSH.releaseLock(w), cur = w ? WSH.stepOf(w) : -1;
    var ins = WSH.worklist().filter(function(i){ return i.uld === u.id; })[0];
    var kv = function(k, v){ return '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>'; };
    /* flat like the Now panel: facts as a definition list · the repair as a step bar · next step · actions */
    return '<div class="u2 u2-mt"><dl class="u2-spec">' +
        kv('Last inspection', mst.lastInspDays == null ? 'not inspected yet' : mst.lastInspDays === 0 ? 'today' : mst.lastInspDays + ' days ago') + kv('Next periodic check', 'in ' + mst.nextInspDays + ' days') +
        (w ? kv('Work order', '<a href="workshop.html?wo=' + w.id + '">' + w.id + '</a> · ' + R.esc(w.stage)) + kv('Defect', R.esc(w.defect)) +
          kv('Found by', w.found === 'Vision' ? 'vision, confirmed by inspector' : 'inspector') : kv('Work order', 'none open')) + '</dl>' +
      (IS.suspected(u) ? '<div class="rec mrec"><span>✦ The vision engine suspects damage. Nothing changes until an inspector decides.</span><span class="sp"></span>' +
        '<button class="abtn prim" type="button" data-act="confirm">Confirm damage…</button><button class="abtn" type="button" data-act="reject">Reject…</button>' +
        '<a class="abtn" href="inspection.html?uld=' + u.id + '">Inspect in person →</a></div>' : '') +
      (u.maint === 'Awaiting inspection' && ins ? '<div class="rec mrec"><span>Inspection requested' + (u.inspReq ? ' — ' + R.esc(u.inspReq.why) + ' · ' + R.esc(u.inspReq.by) : '') + '. It is on the inspector’s worklist.</span><span class="sp"></span>' +
        '<a class="abtn prim" href="inspection.html?uld=' + u.id + '">Open in Inspections →</a></div>' : '') +
      (w ? '<section class="u2-sec"><h4>Repair to return-to-service <b>' + R.esc(WSH.STEPS[cur] || w.stage) + '</b><span>step ' + (cur + 1) + ' of ' + WSH.STEPS.length + ' · open ' + R.dur(WSH.ageH(w)) +
          (WSH.sla(w).over ? ' · <b class="p1">past the ' + M.maint.slaH + ' h repair SLA</b>' : ' · repair SLA ' + M.maint.slaH + ' h') + '</span></h4>' +
        '<ol class="u2-lc u2-rs">' + WSH.STEPS.map(function(s2, i){
          return '<li class="' + (i < cur ? 'done' : i === cur ? (WSH.sla(w).over ? 'late' : 'now') : '') + '"><i></i><span>' + s2 + '</span></li>'; }).join('') + '</ol>' +
        '<p class="u2-next">Next: <b>' + R.esc(WSH.next(w).label.replace('…', '').replace(' →', '')) + '</b> — ' + R.esc(WSH.next(w).t) + '.</p>' +
        '<div class="acts u2-acts"><button class="abtn' + (lock ? '' : ' prim') + '" type="button" data-act="release"' + (lock ? ' disabled title="' + R.esc(lock) + '"' : '') + '>Release to service</button>' +
          (w.stage === 'Awaiting RTS' && lock ? '<a class="abtn prim" href="inspection.html?wo=' + w.id + '">Do the RTS inspection →</a>' : '') +
          '<button class="abtn" type="button" data-act="wo">Open work order</button>' + (lock ? '<span class="u2-lock">' + LOCK + R.esc(lock) + '</span>' : '') + '</div></section>'
        : last && last.stage === 'Released' ? '<p class="u2-note">Returned to service ' + R.ago((Date.now() - last.releasedAt) / 60000) + ' after ' + R.dur(WSH.ageH(last)) + ' in the workshop (<a href="workshop.html?wo=' + last.id + '">' + last.id + '</a>).</p>' :
          u.releasedH != null ? '<p class="u2-note">Returned to service ' + R.ago(u.releasedH * 60) + ' after ' + u.tatH + ' h in the workshop.</p>' : '') +
      '</div>';
  }
  /* alert card (2 Nov 2026) — the Alerts worklist card, minus the unit (this page is the unit):
     icon tile · type · severity chip · raised  →  what happened  →  the urgent fact  →  time left or over · target · raised  →  who has it · Handle in Alerts → */
  var ACAT = { 'Unserviceable allocation':'damage', 'Damage detected':'damage', 'Repair SLA breach':'damage', 'Duplicate identity':'dup', 'Wrong location':'loc',
    'Camera / sensor outage':'cam', 'Vision model drift':'cam', 'Missing ULD':'missing', 'Inventory mismatch':'missing', 'Custodian / operator mismatch':'custody', 'Inbound vs outbound operator':'custody' };
  var AIC = {
    damage:'<path d="M12 3l9.5 16.5h-19z"/><path d="M12 10v4M12 17.2v.3"/>',
    dup:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/>',
    loc:'<path d="M12 21s7-6.1 7-11.5a7 7 0 00-14 0C5 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    cam:'<path d="M15 10l5-3v10l-5-3z"/><rect x="3" y="6" width="12" height="12" rx="2"/><path d="M3 3l18 18"/>',
    missing:'<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3M11 8.5v3M11 13.8v.2"/>',
    custody:'<path d="M7 16l-4-4 4-4M3 12h12M17 8l4 4-4 4M21 12H9" transform="scale(.9) translate(1.3 1.3)"/>',
    other:'<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16v.2"/>'
  };
  var aSvg = function(d, s){ return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var aShort = function(min){ min = Math.abs(Math.round(min)); return min < 60 ? min + ' min' : min < 1440 ? Math.round(min / 60) + ' h' : Math.round(min / 1440) + ' d'; };
  function alerts(E, mst, al){
    if (!al.length) return '<div class="u2-empty"><b>No open alerts for this ULD</b><span>New alerts for it show here and in Alerts.</span><a class="abtn" href="alerts.html">Open Alerts →</a></div>';
    return '<div class="u2-als">' + al.map(function(a){
      var ev = PRI.evaluate(a.type, a.ctx, a.min, a.acked), over = ev.breachIn < 0, tone = over ? 'p1' : ev.breachIn < 15 ? 'p2' : '';
      var col = function(v, k, cls){ return '<span' + (cls ? ' class="' + cls + '"' : '') + '><b>' + v + '</b><em>' + k + '</em></span>'; };
      return '<article class="u2-al">' +
        '<div class="al-top"><span class="al-ic">' + aSvg(AIC[ACAT[a.type]] || AIC.other, 17) + '</span><b class="al-ty">' + R.esc(a.type) + '</b>' +
          '<span class="sb qsev ' + ev.p + '" title="Severity (FRD §13)"><i></i>' + ev.sev + '</span><span class="al-tm">' + R.ago(a.min) + '</span></div>' +
        '<p class="al-bd">' + a.body + '</p>' +
        (ev.urgent ? '<p class="al-u">' + aSvg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 15) + R.esc(ev.urgency) + '</p>' : '') +
        '<div class="al-st">' +
          col(aShort(ev.breachIn), over ? 'Overdue' : ev.toward === 'ack' ? 'To acknowledge' : 'To resolve', tone) +
          col(aShort(ev.toward === 'ack' ? ev.sla.ack : ev.sla.res), 'Target') +
          col(aShort(a.min), 'Raised') + '</div>' +
        '<div class="al-foot"><span class="al-to">' + R.esc(a.to) + '</span>' +
          (a.acked ? '<span class="al-ok">✓ ' + R.esc(a.assignee || a.ackBy) + '</span>' : '<span class="al-na">Not acknowledged</span>') +
          '<a class="abtn prim" href="alerts.html?id=' + a.id + '">Handle in Alerts →</a></div></article>';
    }).join('') + '</div>';
  }
  function audit(E, mst, al, au){
    return '<table class="tbl"><thead><tr><th>When</th><th>Who</th><th>What</th><th>Old → new</th><th>Reason</th></tr></thead><tbody>' +
      au.map(function(a){
        var min = a.at ? (Date.now() - a.at) / 60000 : a.min;
        return '<tr' + (a.at ? ' class="fresh"' : '') + '><td class="m">' + clock(min) + '<span class="sub">' + R.ago(min) + '</span></td><td>' + R.esc(a.who) + '</td><td>' + R.esc(a.field) + '</td>' +
          '<td>' + R.esc(a.from) + ' → <b>' + R.esc(a.to) + '</b></td><td>' + R.esc(a.reason) + (a.note ? '<span class="sub">' + R.esc(a.note) + '</span>' : '') + '</td></tr>';
      }).join('') + '</tbody></table>';
  }

  /* ── actions ─────────────────────────────────────────────────────── */
  var ACTS = { unflight:'removeFromFlight', confirm:'confirmDamage', reject:'rejectDamage', move:'manualMove', correct:'correctLocation', inspect:'raiseInspection',
    transfer:'transferCustody', quar:'quarantine', retire:'requestRetirement' };
  function run(name){
    if (name === 'wo'){ var w = WSH.ofUld(u.id) || WSH.lastOf(u.id); return location.href = 'workshop.html' + (w ? '?wo=' + w.id : ''); }
    if (name === 'release') return WSH.release(WSH.ofUld(u.id), function(t, m){ ST.tab = 'maint'; M.save(); render(); UI.toast(t, m); if (SHELL.badges) SHELL.badges(); });
    if (name === 'inspect' && u.maint === 'Awaiting inspection') return location.href = 'inspection.html?uld=' + u.id;
    if (name === 'rtsgo') return location.href = 'inspection.html?wo=' + WSH.ofUld(u.id).id;
    if (name === 'edit') return location.href = 'uld-register.html?edit=' + u.id;
    if (name === 'vision') return location.href = 'vision-review.html?uld=' + u.id;
    ULDACT[ACTS[name]](u, function(t, m){ ST.tab = 'audit'; render(); UI.toast(t, m + ' See the Audit tab.'); if (SHELL.badges) SHELL.badges(); });
  }
  function wire(){
    $('u360').onclick = function(e){
      var b = e.target.closest('[data-act],[data-tab],[data-src],[data-ev]'); if (!b) return;
      if (b.dataset.act) return run(b.dataset.act);
      if (b.dataset.ev != null){ var fromTl = !!b.closest('.tl, .tlv'); ST.ev = b.dataset.ev || null; render(); if (fromTl && $('u-ev')) $('u-ev').scrollIntoView({ behavior:'smooth', block:'nearest' }); return; }
      if (b.dataset.tab){ ST.tab = b.dataset.tab; return render(); }
      if (b.dataset.src){ ST.src = b.dataset.src; return render(); }
    };
    var more = $('b-more');
    more.onclick = function(){
      if (UI.isPopFor(more)) return UI.closePop();
      var items = [['move', 'Record manual move…'], ['correct', 'Correct location…'], ['transfer', 'Transfer custody…'],
        u.maint === 'None' && u.serv === 'Serviceable' ? ['inspect', 'Raise inspection…'] : null,
        u.serv === 'Serviceable' ? ['quar', 'Move to quarantine…'] : null, ['retire', 'Request retirement…'], ['edit', 'Edit master details…']].filter(Boolean);
      UI.pop(more, '<div class="ph">Actions · every change is audited</div>' + items.map(function(i){ return '<button type="button" data-a="' + i[0] + '">' + i[1] + '</button>'; }).join(''),
        function(b){ UI.closePop(); run(b.dataset.a); });
    };
  }
  SHELL.onSkin.push(render);
  render();
})();
