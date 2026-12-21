/* Alerts & Exceptions — every exception closes with a documented outcome.
   Same two steps as Inspections, Vision Review and Workshop:
     1. Overview — what is open: one "Handle next alert" action, a tile per
        category (the dashboard's categories and colours), a status switch
        (To acknowledge · In progress · Closed) and alert cards with their
        response timer and owner. Nothing is open yet.
     2. One alert — what happened, evidence, response time against the
        targets, the ULD now and the alert's own timeline (left); the
        question, the recommended action, Acknowledge, the fix for this kind
        of alert, then Assign · Escalate · Waive (right).
   Severity is the FRD §13 word, fixed per type; urgency is a separate line.
   An alert closes only with a disposition or a waiver reason (BR-011).
   FR-060–066 · §13 · BR-006, BR-011 · AC-014 · A9, A10, A11, A13 */
(function(){
  var M = window.MOCK, $ = function(id){ return document.getElementById(id); };
  var P = new URLSearchParams(location.search);
  var ME = (window.SESSION && SESSION.user) || 'Master Admin';
  var ST = { mode:'list', cat:'all', status:'open', sev:'all', q:'', id:null };   /* ?q= from Alert Rules */
  M.alertsClosed = M.alertsClosed || [];
  var STATUS = [['open', 'All open'], ['ack', 'To acknowledge'], ['prog', 'In progress'], ['closed', 'Closed']];
  /* severity filter — the FRD §13 words; p1–p3 are only the colour classes */
  var SEVS = [['all', 'All severities'], ['p1', 'Critical'], ['p2', 'High'], ['p3', 'Medium']];

  /* categories = the dashboard's, with the same chip colours */
  var CAT = [
    { k:'damage', label:'Unserviceable / Damage', types:['Unserviceable allocation', 'Damage detected', 'Repair SLA breach'] },
    { k:'dup', label:'Duplicate', types:['Duplicate identity'] },
    { k:'loc', label:'Wrong location', types:['Wrong location'] },
    { k:'cam', label:'Camera silence', types:['Camera / sensor outage', 'Vision model drift'] },
    { k:'missing', label:'Missing', types:['Missing ULD', 'Inventory mismatch'] },
    { k:'custody', label:'Handler / Owner mismatch', types:['Custodian / operator mismatch', 'Inbound vs outbound operator'] }
  ];
  function catOf(a){ return CAT.filter(function(c){ return c.types.indexOf(a.type) >= 0; })[0] || { k:'other', label:'Other' }; }
  /* filters from the URL (?cat= ?status= ?sev= ?q=) — unknown values fall back to the default */
  function fromUrl(Q){
    ST.cat = CAT.some(function(c){ return c.k === Q.get('cat'); }) ? Q.get('cat') : 'all';
    ST.status = STATUS.some(function(s){ return s[0] === Q.get('status'); }) ? Q.get('status') : 'open';
    ST.sev = SEVS.some(function(s){ return s[0] === Q.get('sev'); }) ? Q.get('sev') : 'all';
    ST.q = Q.get('q') || '';
  }
  fromUrl(P);
  /* the list URL carries the filters, so Back from an alert (or a reload) comes back to the same list */
  function listUrl(){
    var Q = []; if (ST.cat !== 'all') Q.push('cat=' + ST.cat); if (ST.status !== 'open') Q.push('status=' + ST.status); if (ST.sev !== 'all') Q.push('sev=' + ST.sev); if (ST.q) Q.push('q=' + encodeURIComponent(ST.q));
    return location.pathname + (Q.length ? '?' + Q.join('&') : '');
  }
  var PEOPLE = ['R. Menon', 'A. Khan', 'S. Iyer', 'J. Fernandes', 'M. Rao', 'F. Shaikh'];
  var Q = {
    'Unserviceable allocation':'Take it off the flight?', 'Duplicate identity':'Which sighting is really this unit?', 'Custodian / operator mismatch':'Can this operator use this unit?',
    'Missing ULD':'Where is this unit?', 'Wrong location':'Did it really move there?', 'Inventory mismatch':'Why don’t the counts match?',
    'Damage detected':'Is the damage real?', 'Repair SLA breach':'How does the repair get back on track?', 'Camera / sensor outage':'Is the zone still covered?',
    'Vision model drift':'Does the model need attention?', 'Inbound vs outbound operator':'Is the operator change agreed?'
  };
  var REC = {
    'Unserviceable allocation':'Remove the unit from the flight and allocate a serviceable unit of the same type.',
    'Duplicate identity':'Compare both camera frames for an OCR misread (O/0, I/1) or a cloned label, and confirm the true identity in Vision Review.',
    'Custodian / operator mismatch':'Hold loading and tell the owner’s ULD control; take the unit off the flight or record an interline agreement.',
    'Missing ULD':'Check the last known location and custodian; ask the ramp team to scan the last zone. Record the sighting when found.',
    'Wrong location':'Check whether it really moved. If it did, record the move; if the record was wrong, correct the location.',
    'Inventory mismatch':'Reconcile the zone and document the outcome; start a zone audit if the gap stays.',
    'Damage detected':'Look at the evidence and confirm or reject. Confirming quarantines the unit and opens a work order; serviceability changes only on your confirmation.',
    'Repair SLA breach':'Open the work order, find what is holding it (parts, owner approval, labour) and update the recovery plan.',
    'Camera / sensor outage':'Restore the camera, or switch the zone to manual capture so moves are still recorded.',
    'Vision model drift':'Review the low-accuracy reads and schedule retraining with CV Operations.',
    'Inbound vs outbound operator':'Confirm the agreement with the owner, or correct the CPM before departure.'
  };

  function byId(id){ return M.ulds.filter(function(u){ return u.id === id; })[0]; }
  function ev(a){ return PRI.evaluate(a.type, a.ctx, a.min, a.acked); }
  function clean(html){ var d = document.createElement('div'); d.innerHTML = html || ''; return d.textContent; }
  function camOf(a){ var m = /CAM-[A-Z0-9-]+/.exec(clean(a.body)); return m ? m[0] : 'CAM-' + a.zone + '-03'; }
  function log(a, what, who){ (a.log = a.log || []).push({ at:Date.now(), what:what, who:who || ME }); }
  function hm(min){ min = Math.max(0, Math.round(min)); return min >= 60 ? Math.floor(min / 60) + ' h ' + String(min % 60).padStart(2, '0') + ' min' : min + ' min'; }

  /* ── lists ──────────────────────────────────────────────────────── */
  function openAll(){ return M.alerts.slice().map(function(a){ return { a:a, e:ev(a) }; }).sort(function(x, y){
    var ox = x.e.breachIn < 0 ? 0 : 1, oy = y.e.breachIn < 0 ? 0 : 1;
    return ox - oy || PRI.compare(x.e, y.e); }); }
  /* ULD, alert ID, type, zone code or name, category, owner — spaces and case ignored ("ake 12345" finds AKE12345EK) */
  function matchQ(a){
    var q = ST.q.replace(/\s+/g, '').toUpperCase(); if (!q) return true;
    return [a.id, a.uld || '', a.type, a.zone, R.zoneName(a.zone), catOf(a).label, a.assignee || '', a.ackBy || ''].join('|').replace(/\s+/g, '').toUpperCase().indexOf(q) >= 0;
  }
  /* o overrides the category or status, so each tile and status button can count what it would show */
  function list(o){
    o = o || {}; var cat = o.cat || ST.cat, status = o.status || ST.status, sev = o.sev || ST.sev;
    if (status === 'closed') return M.alertsClosed.slice().reverse().filter(function(c){ return (cat === 'all' || catOf(c.a).k === cat) && (sev === 'all' || ev(c.a).p === sev) && matchQ(c.a); });
    return openAll().filter(function(x){
      if (cat !== 'all' && catOf(x.a).k !== cat) return false;
      if (sev !== 'all' && x.e.p !== sev) return false;
      if (status === 'ack' && x.a.acked) return false;
      if (status === 'prog' && !x.a.acked) return false;
      return matchQ(x.a);
    });
  }
  function cur(){ return M.alerts.filter(function(a){ return a.id === ST.id; })[0]; }

  /* ── step 1 · overview ──────────────────────────────────────────── */
  /* tiles count within the status and search; status buttons count within the category and search —
     so the number on whatever you pick is the number of cards you get */
  function tiles(){
    var cl = ST.status === 'closed';
    var tile = function(k, label, ck){
      var G = list({ cat:k }), od = cl ? 0 : G.filter(function(x){ return x.e.breachIn < 0; }).length, na = cl ? 0 : G.filter(function(x){ return !x.a.acked; }).length;
      return '<button type="button" class="itile' + (ck ? ' c-' + ck : ' all') + (ST.cat === k ? ' on' : '') + '" data-cat="' + k + '" aria-pressed="' + (ST.cat === k) + '">' +
        '<span class="tl">' + label + '</span><b>' + G.length + '</b>' +
        '<span class="ts' + (od ? ' p1' : na ? ' p2' : '') + '">' + (cl ? (G.length ? 'closed' : 'none closed') : !G.length ? (ST.q ? 'none match' : 'All clear') : od ? od + ' overdue' : na ? na + ' to acknowledge' : 'all owned') + '</span></button>';
    };
    return tile('all', { open:'Open alerts', ack:'To acknowledge', prog:'In progress', closed:'Closed alerts' }[ST.status]) + CAT.map(function(c){ return tile(c.k, c.label, c.k); }).join('');
  }
  function stats(){
    return STATUS.map(function(s){
      return '<button type="button" class="fbtn" data-status="' + s[0] + '" aria-pressed="' + (ST.status === s[0]) + '">' + s[1] + ' <span class="n">' + list({ status:s[0] }).length + '</span></button>'; }).join('');
  }
  /* severity buttons count within the category, status and search, like every other count on the page */
  function sevs(){
    return SEVS.map(function(s){
      return '<button type="button" class="fbtn' + (s[0] === 'all' ? '' : ' sv-' + s[0]) + '" data-sev="' + s[0] + '" aria-pressed="' + (ST.sev === s[0]) + '">' + (s[0] === 'all' ? '' : '<i aria-hidden="true"></i>') + s[1] + ' <span class="n">' + list({ sev:s[0] }).length + '</span></button>'; }).join('');
  }
  /* after a search keystroke: counts and cards only, so the field keeps its focus */
  function refresh(){ $('al-k').innerHTML = tiles(); $('al-st').innerHTML = stats(); $('al-sev').innerHTML = sevs(); $('al-body').innerHTML = body(list()); }
  function renderOverview(){
    var all = openAll(), L = list(), first = all[0];
    $('ov').innerHTML = '<header class="iov-h"><div><h2 id="h-ov">Alerts & Exceptions</h2><p class="vq-sub">Every exception closes with a documented outcome</p></div>' +
        (first ? '<button type="button" class="abtn prim istart" data-open="' + first.a.id + '" title="' + R.esc(String(R.esc(first.a.type) + ' · ' + (first.a.uld ? R.uldId(first.a.uld) : R.esc(R.zoneName(first.a.zone)))).replace(/<[^>]+>/g, '')) + '"><span>Handle next alert →</span></button>' : '') + '</header>' +
      '<div class="iov-k" id="al-k">' + tiles() + '</div>' +
      '<div class="iov-bar"><span class="seg sm" role="group" aria-label="Status" id="al-st">' + stats() + '</span>' +
        '<span class="seg sm" role="group" aria-label="Severity" id="al-sev">' + sevs() + '</span>' +
        (ST.cat !== 'all' ? '<button type="button" class="lnk" data-cat="all">Show all categories</button>' : '') + '<span class="sp"></span>' +
        '<span class="ihint">' + (ST.status === 'closed' ? 'latest first' : 'overdue first · then severity') + '</span>' +
        '<label class="wsrch"><input id="al-q" type="search" placeholder="ULD, alert ID or zone" aria-label="Find an alert" autocomplete="off" value="' + R.esc(ST.q) + '"></label></div>' +
      '<div class="iov-t" id="al-body">' + body(L) + '</div>';
  }
  function body(L){
    if (!L.length && (ST.cat !== 'all' || ST.sev !== 'all' || ST.q)){
      var c = CAT.filter(function(x){ return x.k === ST.cat; })[0], w = { open:'open', ack:'unacknowledged', prog:'in-progress', closed:'closed' }[ST.status];
      return '<div class="iq-empty big"><b class="none">No matching alerts</b><span>No ' + w + (ST.sev !== 'all' ? ' ' + PRI.SEV[ST.sev] : '') + ' alerts' + (c ? ' in ' + c.label : '') + (ST.q ? ' match “' + R.esc(ST.q) + '”' : '') + '.</span>' +
        '<span><button type="button" class="lnk" data-clear="1">Clear filters</button></span></div>';
    }
    if (!L.length){
      var E = { open:['All clear', 'No open alerts.'], ack:['All clear', 'Every open alert has an owner.'], prog:['Nothing in progress', 'No open alert has been acknowledged yet.'],
        closed:['Nothing closed yet', 'Alerts you resolve or waive in this session appear here with their outcome.'] }[ST.status];
      return '<div class="iq-empty big"><b' + (ST.status === 'prog' ? ' class="none"' : '') + '>' + E[0] + '</b><span>' + E[1] + '</span>' +
        (ST.status !== 'open' && openAll().length ? '<span><button type="button" class="lnk" data-status="open">Show all open alerts</button></span>' : '') + '</div>';
    }
    return '<div class="icards" role="list">' + L.map(ST.status === 'closed' ? closedCard : card).join('') + '</div>';
  }
  /* the one fact worth reading on a card: the first clause of the alert text,
     without filler ("Vision flagged …", "on a camera in …" — the zone is in the footer) */
  function gist(a){
    var t = clean(a.body), m;
    if (a.type === 'Damage detected' && (m = /flagged (.+?) on a camera.*?confidence (\d+%)/.exec(t))) return m[1].charAt(0).toUpperCase() + m[1].slice(1) + ' · ' + m[2] + ' confidence';
    t = t.split(/ — |\. (?=[A-Z])/)[0].replace(/\.$/, '').replace(/ after the .*$/, '');
    return t;
  }
  /* alert card (v3, 27 Oct 2026) — the flight card's structure, so both worklists read the same:
     icon tile · alert type · severity chip  →  unit · zone  →  the one fact  →  number-first columns
     (time left or over · target · raised)  →  footer: who owns it · Open → */
  var CIC = {
    damage:'<path d="M12 3l9.5 16.5h-19z"/><path d="M12 10v4M12 17.2v.3"/>',
    dup:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/>',
    loc:'<path d="M12 21s7-6.1 7-11.5a7 7 0 00-14 0C5 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    cam:'<path d="M15 10l5-3v10l-5-3z"/><rect x="3" y="6" width="12" height="12" rx="2"/><path d="M3 3l18 18"/>',
    missing:'<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3M11 8.5v3M11 13.8v.2"/>',
    custody:'<path d="M7 16l-4-4 4-4M3 12h12M17 8l4 4-4 4M21 12H9" transform="scale(.9) translate(1.3 1.3)"/>',
    other:'<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16v.2"/>'
  };
  function icon(k){ return '<span class="ac-ic" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (CIC[k] || CIC.other) + '</svg></span>'; }
  function top(a, c, chip, fact){
    return '<span class="ac-top">' + icon(c.k) + '<span class="ac-tt"><span class="ac-aid">' + R.esc(a.id) + '</span><b class="ac-ty">' + R.esc(a.type) + '</b></span>' + chip + '</span>' +
      '<span class="ac-u"><span class="qid' + (a.uld ? '' : ' zn') + '">' + (a.uld ? R.uldId(a.uld) : R.esc(R.zoneName(a.zone))) + '</span>' +
        (a.uld ? '<span class="ac-z">' + FI.pin + R.esc(R.zoneName(a.zone)) + '</span>' : '') + '</span>' + fact;
  }
  /* the one fact, in its own panel with an icon: urgent (amber, clock) · a fact (neutral, info) · an outcome (check) */
  var FI = {
    pin:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.1 7-11.5a7 7 0 00-14 0C5 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    u:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    i:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.2"/></svg>',
    ok:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.6 2.6L16 9.6"/></svg>'
  };
  function fact(kind, html){ return '<span class="ac-f ' + kind + '">' + FI[kind] + '<span title="' + R.esc(clean(html)) + '">' + html + '</span></span>'; }   /* full text on hover if it needs a third line */
  var short = function(min){ min = Math.abs(Math.round(min)); return min < 60 ? min + ' min' : min < 1440 ? Math.round(min / 60) + ' h' : Math.round(min / 1440) + ' d'; };
  function card(x){
    var a = x.a, e = x.e, c = catOf(a), over = e.breachIn < 0, tone = over ? 'p1' : e.breachIn < 15 ? 'p2' : '';
    var col = function(v, k, cls){ return '<span' + (cls ? ' class="' + cls + '"' : '') + '><b>' + v + '</b><em>' + k + '</em></span>'; };
    return '<button type="button" class="iqc alc c-' + c.k + '" role="listitem" data-open="' + a.id + '" title="' + R.esc(c.label + ' · ' + e.sev + ' severity') + '">' +
      top(a, c, '<span class="sb qsev ' + e.p + '" title="Severity (FRD §13)"><i></i>' + e.sev + '</span>',
        e.urgent ? fact('u', R.esc(e.urgency)) : fact('i', R.esc(gist(a)))) +
      '<span class="ac-st">' +
        col(short(e.breachIn), over ? 'Overdue' : e.toward === 'ack' ? 'To acknowledge' : 'To resolve', tone) +
        col(short(e.toward === 'ack' ? e.sla.ack : e.sla.res), 'Target') +
        col(short(a.min), 'Raised') + '</span>' +
      '<span class="ac-foot">' + (a.acked ? '<span class="ff-ok">✓ ' + R.esc(a.assignee || a.ackBy) + (a.escalated ? ' · escalated' : '') + '</span>' : '<span class="ff-na">Not acknowledged' + (a.escalated ? ' · escalated' : '') + '</span>') +
        '<span class="go">Open <i>→</i></span></span></button>';
  }
  function closedCard(c){
    var a = c.a, k = catOf(a);
    return '<div class="iqc alc closed c-' + k.k + '" role="listitem" title="' + R.esc(k.label + ' · ' + a.id) + '">' +
      top(a, k, '<span class="sb qsev ' + (c.how === 'Waived' ? 'p2' : 'ok') + '"><i></i>' + c.how + '</span>',
        fact('ok', R.esc(c.disp) + (c.note ? ' · “' + R.esc(c.note) + '”' : ''))) +
      '<span class="ac-foot"><span class="ff-by">' + R.esc(c.by) + ' · ' + R.ago((Date.now() - c.at) / 60000) + '</span>' + (a.uld ? '<a class="go" href="uld-detail.html?id=' + a.uld + '">ULD 360° <i>→</i></a>' : '') + '</span></div>';
  }

  /* ── step 2 · one alert ─────────────────────────────────────────── */
  function open(id){
    ST.id = id; ST.mode = 'one';
    if (!cur()) return back();
    UI.hist('?id=' + id, 1);
    render(); window.scrollTo(0, 0);
  }
  function back(){
    if (UI.histBack()) return;   /* opened from the list: Back returns to it through history */
    ST.mode = 'list'; ST.id = null;
    UI.hist(listUrl());
    render();
  }
  function step(d){
    var L = list(), i = L.findIndex(function(x){ return x.a.id === ST.id; }), n = L[Math.max(0, Math.min(L.length - 1, i + d))];
    if (n && n.a && n.a.id !== ST.id) open(n.a.id);
  }
  /* one alert (redesigned 27 Oct 2026, the flight view's language): a one-line header (category icon · type · severity ·
     owner) · a soft strip (the unit and where · alert ID · raised · routed to) · what happened, highlighted · the response
     steps · evidence beside the ULD now · the alert's own timeline */
  function renderOne(){
    var a = cur(), e = ev(a), c = catOf(a), u = a.uld && byId(a.uld), L = ST.status === 'closed' ? [] : list(), pos = L.findIndex(function(x){ return x.a.id === a.id; });
    var zone = R.esc(R.zoneName(a.zone));
    var cell = function(v, k){ return '<span class="ax-z"><b>' + v + '</b><em>' + k + '</em></span>'; };
    $('amain').innerHTML = '<header class="ihd axh">' +
        '<button type="button" class="iback" data-nav="back" aria-label="All alerts" title="All alerts · Esc"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>' +
        icon(c.k) +
        '<div class="ihd-m"><div class="ihd-1"><h2 id="h-a" class="axh-t">' + R.esc(a.type) + '</h2>' +
            '<span class="sb qsev ' + e.p + '" title="Severity (FRD §13)"><i></i>' + e.sev + '</span>' +
            (a.acked ? '<span class="axh-own ok">✓ ' + R.esc(a.assignee || a.ackBy) + '</span>' : '<span class="axh-own na">Not acknowledged</span>') +
            (a.escalated ? '<span class="axh-own p1">Escalated</span>' : '') + '</div></div>' +
        '<div class="ihd-a">' + (u ? '<a class="abtn" href="uld-detail.html?id=' + u.id + '">Open ULD 360° →</a>' : '') +
          (pos >= 0 ? '<span class="ipager"><button type="button" data-nav="prev" aria-label="Previous alert" title="Previous · K"' + (pos > 0 ? '' : ' disabled') + '>‹</button>' +
            '<span>' + (pos + 1) + ' <i>of</i> ' + L.length + '</span>' +
            '<button type="button" data-nav="next" aria-label="Next alert" title="Next · J"' + (pos < L.length - 1 ? '' : ' disabled') + '>›</button></span>' : '') + '</div></header>' +
      '<div class="am-b">' +
        '<section class="ax-strip" aria-label="Alert"><span class="ax-unit">' + (u ? R.uldLink(u.id) : '<b>' + zone + '</b>') + '<em>' + FI.pin + (u ? zone : 'Zone') + '</em></span>' +
          cell(a.id, 'Alert ID') + cell(R.ago(a.min), 'Raised') + cell(R.esc(a.to), 'Routed to') + cell(R.esc(c.label), 'Category') + '</section>' +
        '<section class="asec"><h4>What happened</h4><div class="ax-what">' + FI.i + '<div><p>' + a.body + '</p>' +
          (e.urgent ? '<p class="urg">' + FI.u + R.esc(e.urgency) + '</p>' : '') + '</div></div></section>' +
        timeline(a, e) +
        ((evidence(a, u) || unitNow(u)) ? '<div class="ax-two">' + evidence(a, u) + unitNow(u) + '</div>' : '') +
        history(a) +
      '</div>';
    $('aside').innerHTML = side(a, e, u);
  }
  /* response steps: raised → acknowledged → resolved, against the targets for this severity (the live clock is in Next step) */
  function timeline(a, e){
    var sla = e.sla, ackDone = !!a.acked, res = sla.res >= 60 ? sla.res / 60 + ' h' : sla.res + ' min';
    var st = function(cls, n, t, sub){ return '<li class="' + cls + '"><i>' + (cls === 'done' ? '✓' : n) + '</i><b>' + t + '</b><span>' + sub + '</span></li>'; };
    return '<section class="asec"><h4>Response time</h4><ol class="ax-steps">' +
        st('done', 1, 'Raised', R.ago(a.min) + ' · notified by ' + R.esc(sla.notify)) +
        st(ackDone ? 'done' : e.breachIn < 0 ? 'late' : 'now', 2, 'Acknowledged', ackDone ? 'by ' + R.esc(a.ackBy) + (a.ackAt ? ' · ' + R.ago((Date.now() - a.ackAt) / 60000) : '') : 'target ' + sla.ack + ' min · ' + R.esc(e.breach)) +
        st(ackDone ? (e.breachIn < 0 ? 'late' : 'now') : '', 3, 'Resolved', 'target ' + res + (ackDone ? ' · ' + R.esc(e.breach) : '')) +
      '</ol><p class="anote">Targets for ' + e.sev + ' alerts (to be agreed): acknowledge within ' + sla.ack + ' min, resolve within ' + res + '.</p></section>';
  }
  function evidence(a, u){
    if (a.type === 'Duplicate identity' && u){
      var cams = clean(a.body).match(/CAM-[A-Z0-9-]+/g) || [camOf(a), 'CAM-APR-E-12'];
      return '<section class="asec ax-ev"><h4>Evidence · two sightings</h4><div class="aev two">' + cams.slice(0, 2).map(function(cm, i){
        return '<figure>' + R.still({ id:u.id, pallet:u.cat === 'Pallet', conf:i ? 88 : 92, cam:cm, caption:i ? '40 s later' : R.ago(a.min), frame:i ? 1.2 : 1 }) + '<figcaption><b>Sighting ' + (i ? 'B' : 'A') + '</b> · ' + cm + '</figcaption></figure>'; }).join('') + '</div></section>';
    }
    if (!u || /Repair SLA|Inventory|Inbound/.test(a.type)) return '';
    var dmg = a.type === 'Damage detected';
    return '<section class="asec ax-ev"><h4>Evidence · ' + (a.type === 'Missing ULD' ? 'last sighting' : 'camera') + '</h4><div class="aev"><figure>' +
      R.still({ id:u.id, pallet:u.cat === 'Pallet', conf:dmg ? 95 : 93, ai:dmg ? ((/(\d+)%/.exec(clean(a.body)) || [0, 84])[1]) : null, cam:camOf(a), caption:R.ago(a.type === 'Missing ULD' ? u.lastSeenMin : a.min) }) +
      '<figcaption>' + camOf(a) + ' · ' + R.esc(R.zoneName(a.zone)) + ' · ' + (a.type === 'Missing ULD' ? 'last seen ' + R.ago(u.lastSeenMin) : R.ago(a.min)) + '</figcaption></figure></div></section>';
  }
  /* the ULD now: may it be allocated (the verdict leads) · its states · five facts as rows */
  function unitNow(u){
    if (!u) return '';
    var v = ULDACT.verdict(u), k = v.ok ? (v.warn ? 'warn' : 'ok') : v.busy ? 'busy' : 'no';
    return '<section class="asec ax-un"><h4>The ULD now</h4><div class="ax-card">' +
      '<div class="averd ' + k + '"><b>' + (v.ok ? '✓ Allocatable' : v.busy ? 'In use' : R.LOCK + ' Not allocatable') + '</b><span>' + R.esc(v.ok ? (v.warn || 'nothing holding it') : v.why) + '</span></div>' +
      '<div class="ichips">' + R.serv(u.serv) + R.sb(u.ops === 'Unknown' ? 'Unknown (missing)' : u.ops, R.opsCls[u.ops]) + (u.maint !== 'None' ? R.sb(u.maint, R.maintCls[u.maint]) : '') + u.flags.map(R.flag).join('') + (u.flight ? '<span class="wt">' + u.flight + '</span>' : '') + '</div>' +
      '<dl class="ax-dl">' + [['Type', u.type], ['Location', u.zone === 'FLT' ? 'In flight' : R.zoneName(u.zone)], ['Owner', u.owner], ['Operator', u.operator], ['Held by', u.custodian]].map(function(f){
        return '<div><dt>' + f[0] + '</dt><dd>' + R.esc(f[1]) + '</dd></div>'; }).join('') + '</dl></div></section>';
  }
  function history(a){
    var H = [{ at:Date.now() - a.min * 60000, what:'Raised · routed to ' + a.to, who:'System' }];
    if (a.acked && !(a.log || []).some(function(l){ return /Acknowledged/.test(l.what); })) H.push({ at:a.ackAt || Date.now() - Math.max(1, a.min - 3) * 60000, what:'Acknowledged', who:a.ackBy });
    H = H.concat(a.log || []).sort(function(x, y){ return y.at - x.at; });
    return '<section class="asec"><h4>Alert timeline</h4><ol class="ax-tl">' + H.map(function(h){
      return '<li><i aria-hidden="true"></i><span class="x">' + R.esc(h.what) + '</span><span class="who">' + R.esc(h.who) + ' · ' + R.ago((Date.now() - h.at) / 60000) + '</span></li>'; }).join('') + '</ol></section>';
  }
  /* the fix depends on the kind of alert; Resolve with a disposition is always there */
  function fixes(a, u){
    var F = [];
    var dmg = a.type === 'Damage detected' && u && u.flags.indexOf('Damage suspected') >= 0;
    if (dmg){ F.push(['confirm', 'Confirm damage…', 'quarantine + work order', 'danger']); F.push(['reject', 'Reject AI · within limits…', 'stays serviceable · model gets feedback']); }
    if (a.type === 'Missing ULD' && u) F.push(['sighting', 'Record sighting…', 'found it — clears Missing']);
    if (a.type === 'Wrong location' && u){ F.push(['correct', 'Correct location…', 'the record was wrong']); F.push(['move', 'Record manual move…', 'it really moved']); }
    if (a.type === 'Duplicate identity' && u) F.push(['vision', 'Resolve in Vision Review →', 'pick the sighting that is this unit']);
    if ((a.type === 'Unserviceable allocation' || a.type === 'Custodian / operator mismatch') && u && u.flight) F.push(['remove', 'Remove from ' + u.flight + '…', 'stop the allocation', 'danger']);
    if (a.type === 'Custodian / operator mismatch' && u) F.push(['transfer', 'Transfer custody…', 'record who holds it']);
    if (a.type === 'Repair SLA breach'){ var w = u && WSH.ofUld(u.id); F.push(['wo', 'Open the work order →', w ? w.id + ' · ' + w.stage : 'in the Workshop']); }
    if (a.type === 'Inventory mismatch') F.push(['audit', 'Start a zone audit', R.zoneName(a.zone)]);
    F.push(['resolve', 'Resolve with outcome…', 'Found · Corrected · Transferred · Written off · False positive']);
    return F;
  }
  /* right panel, top to bottom: the clock that matters now · the question and the steps · one main action ·
     the fixes that close it · the rest. Every button opens a dialog that asks for a reason. */
  function side(a, e, u){
    var F = fixes(a, u), tgt = e.toward === 'ack' ? e.sla.ack : e.sla.res, used = tgt - e.breachIn, pct = Math.max(2, Math.min(100, used / tgt * 100));
    var st = e.breachIn < 0 ? 'over' : e.breachIn <= tgt * .25 ? 'soon' : 'ok';
    var who = a.acked ? '<b>' + R.esc(a.assignee || a.ackBy) + '</b> owns it' + (a.ackAt ? ' · since ' + R.ago((Date.now() - a.ackAt) / 60000) : '') : 'Nobody owns it yet';
    return '<header><h2>Next step</h2></header><div class="pbody ad-b">' +
      R.pclock({ lbl:e.toward === 'ack' ? 'Acknowledge' : 'Resolve', val:e.breachIn < 0 ? 'Overdue ' + hm(-e.breachIn) : hm(e.breachIn) + ' left', st:st, pct:pct,
        l:who, r:'target ' + (tgt >= 60 && tgt % 60 === 0 ? tgt / 60 + ' h' : hm(tgt)) }) +
      '<section class="anext"><h3>' + R.esc(Q[a.type] || 'What happens next?') + '</h3>' +
        R.steps(R.esc(REC[a.type] || '')) + '</section>' +
      (a.acked ? '' : '<button type="button" class="abtn prim agobtn" data-x="ack">' + R.pico('check', 16) + 'Acknowledge — I’m on it</button>') +
      '<section class="isec"><h4>' + (a.acked ? 'Fix and close' : 'Then fix and close') + '</h4><div class="afx">' + F.map(function(f, i){
        return R.prow(f[0], R.esc(f[1]), R.esc(f[2]), { rec:i === 0 && f[0] !== 'resolve', danger:f[3], quiet:f[0] === 'resolve', ico:{ sighting:'pin', move:'arrow', correct:'edit', confirm:'warn', reject:'check', vision:'eye', remove:'minus', transfer:'swap', wo:'wrench', audit:'clip', resolve:'done' }[f[0]] }); }).join('') + '</div></section>' +
      '<section class="isec"><h4>Other actions</h4><div class="aoth">' +
        '<button type="button" class="abtn" data-x="assign">Assign…</button>' +
        '<button type="button" class="abtn" data-x="escalate"' + (a.escalated ? ' disabled title="Already escalated"' : '') + '>' + (a.escalated ? 'Escalated' : 'Escalate…') + '</button>' +
        '<button type="button" class="abtn danger" data-x="waive">Waive…</button></div></section>' +
      '<p class="anote">Every action asks for a reason and is recorded in the audit trail with your name and the time.</p></div>';
  }

  /* ── actions ────────────────────────────────────────────────────── */
  function closeRec(a, how, disp, note){
    M.alertsClosed.push({ a:a, how:how, disp:disp, note:note || '', by:ME, at:Date.now() });
    M.alerts = M.alerts.filter(function(x){ return x !== a; });
  }
  function after(t, m){
    M.save(); UI.toast(t, m);
    var L = list(); var n = L[0];
    if (n && n.a) open(n.a.id); else back();
  }
  /* a shared ULD action may remove the alert itself (e.g. Record sighting) — keep it under Closed */
  function viaUld(a, fn, disp){
    var u = byId(a.uld);
    fn(u, function(t, m){
      if (M.alerts.indexOf(a) >= 0) closeRec(a, 'Resolved', disp);
      else M.alertsClosed.push({ a:a, how:'Resolved', disp:disp, note:'', by:ME, at:Date.now() });
      after(t, m);
    });
  }
  function act(x){
    var a = cur(); if (!a) return;
    var u = a.uld && byId(a.uld);
    if (x === 'ack'){ a.acked = true; a.ackBy = ME; a.ackAt = Date.now(); a.min = a.min; log(a, 'Acknowledged'); M.save(); UI.toast('Acknowledged', a.id + ' · you own it now · resolve target running'); return render(); }
    if (x === 'confirm') return viaUld(a, ULDACT.confirmDamage, 'Damage confirmed · quarantined with a work order');
    if (x === 'reject') return viaUld(a, ULDACT.rejectDamage, 'False positive · AI rejected');
    if (x === 'sighting' || x === 'move') return viaUld(a, ULDACT.manualMove, x === 'sighting' ? 'Found' : 'Moved · location updated');
    if (x === 'correct') return viaUld(a, ULDACT.correctLocation, 'Corrected · location adjusted');
    if (x === 'remove') return viaUld(a, ULDACT.removeFromFlight, 'Removed from the flight');
    if (x === 'transfer') return viaUld(a, ULDACT.transferCustody, 'Transferred · custody updated');
    if (x === 'vision'){ location.href = 'vision-review.html?uld=' + a.uld; return; }
    if (x === 'wo'){ var w = u && WSH.ofUld(u.id); location.href = 'workshop.html' + (w ? '?wo=' + w.id : ''); return; }
    if (x === 'audit'){ log(a, 'Zone audit started · ' + R.zoneName(a.zone)); if (!a.acked){ a.acked = true; a.ackBy = ME; a.ackAt = Date.now(); } M.save(); location.href = 'audit-session.html?new=1&zone=' + a.zone + '&why=' + encodeURIComponent('Inventory mismatch · ' + a.id); return; }
    if (x === 'resolve' || x === 'waive'){
      var waive = x === 'waive';
      return UI.reason({ title:(waive ? 'Waive ' : 'Resolve ') + a.id, sub:a.type + (a.uld ? ' · ' + R.uldId(a.uld) : ' · ' + R.zoneName(a.zone)),
        from:'Open · ' + ev(a).sev, to:waive ? 'Waived' : 'Resolved',
        reasons:waive ? ['Accepted operational risk', 'Duplicate of another alert', 'Outside our responsibility', 'Known data issue — ticket raised'] : ['Found', 'Corrected', 'Transferred', 'Written off', 'False positive'],
        confirm:waive ? 'Waive alert' : 'Resolve alert', danger:waive,
        onConfirm:function(reason, note){ closeRec(a, waive ? 'Waived' : 'Resolved', reason, note); after(waive ? 'Alert waived' : 'Alert resolved', a.id + ' · ' + reason + ' · audit entry created.'); } });
    }
    if (x === 'assign'){
      return UI.reason({ title:'Assign ' + a.id, sub:a.type, from:a.assignee || a.ackBy || 'Unassigned', to:'the person you choose',
        field:{ label:'Assign to', options:PEOPLE.map(function(p){ return [p, p]; }), value:'' },
        reasons:['Their area or shift', 'Needs their expertise', 'Hand-over at shift change'], confirm:'Assign',
        onConfirm:function(reason, note, who){ a.assignee = who; if (!a.acked){ a.acked = true; a.ackBy = who; a.ackAt = Date.now(); } log(a, 'Assigned to ' + who + ' · ' + reason); M.save(); UI.toast('Assigned', a.id + ' → ' + who); render(); } });
    }
    if (x === 'escalate'){
      return UI.reason({ title:'Escalate ' + a.id, sub:a.type + ' · goes to the Duty Manager', from:a.to, to:'Duty Manager',
        reasons:['Response target about to be missed', 'Needs a decision above my level', 'Affects a departing flight', 'Owner airline not responding'], confirm:'Escalate', danger:true,
        onConfirm:function(reason){ a.escalated = true; log(a, 'Escalated to the Duty Manager · ' + reason); M.save(); UI.toast('Escalated', a.id + ' · Duty Manager notified by push and sound'); render(); } });
    }
  }

  /* ── wiring ─────────────────────────────────────────────────────── */
  function render(){
    var a = ST.mode === 'one' && cur();
    if (ST.mode === 'one' && !a) ST.mode = 'list';
    $('ov').hidden = !!a; $('av').hidden = !a;
    if (a) renderOne(); else renderOverview();
    if (window.SHELL && SHELL.badges) try { SHELL.badges(); } catch (e){}
  }
  $('ov').addEventListener('click', function(e){
    var c = e.target.closest('button[data-cat]'); if (c){ ST.cat = ST.cat === c.dataset.cat ? 'all' : c.dataset.cat; UI.hist(listUrl()); return renderOverview(); }
    var s = e.target.closest('button[data-status]'); if (s){ ST.status = s.dataset.status; UI.hist(listUrl()); return renderOverview(); }
    var sv = e.target.closest('button[data-sev]'); if (sv){ ST.sev = sv.dataset.sev; UI.hist(listUrl()); return renderOverview(); }
    if (e.target.closest('[data-clear]')){ ST.cat = 'all'; ST.sev = 'all'; ST.q = ''; UI.hist(listUrl()); renderOverview(); return $('al-q').focus(); }
    var o = e.target.closest('[data-open]'); if (o) open(o.dataset.open);
  });
  $('ov').addEventListener('input', function(e){ if (e.target.id === 'al-q'){ ST.q = e.target.value; UI.hist(listUrl()); refresh(); } });
  $('av').addEventListener('click', function(e){
    var nv = e.target.closest('[data-nav]'); if (nv) return nv.dataset.nav === 'back' ? back() : step(nv.dataset.nav === 'next' ? 1 : -1);
    var b = e.target.closest('[data-x]'); if (b && !b.disabled) act(b.dataset.x);
  });
  document.addEventListener('keydown', function(e){
    if (ST.mode !== 'one' || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey || $('modal')) return;
    if (e.key === 'Escape') return back();
    if (e.key === 'j' || e.key === 'k') step(e.key === 'j' ? 1 : -1);
    if (e.key === 'a' && cur() && !cur().acked) act('ack');
  });

  /* deep links: ?id=AL-… opens one alert · ?cat=missing filters · ?uld= opens that unit's first alert */
  var want = P.get('id') || (P.get('uld') && (M.alerts.filter(function(a){ return a.uld === P.get('uld'); })[0] || {}).id);
  if (want && M.alerts.some(function(a){ return a.id === want; })) open(want);
  else { if (P.get('uld') && !ST.q) ST.q = P.get('uld'); render(); }   /* a unit with no open alert: search for it, the empty state says so */
  /* browser Back / Forward inside the module */
  UI.onPop(function(Q){ if (Q.get('id')) return open(Q.get('id')); fromUrl(Q); back(); });
})();
