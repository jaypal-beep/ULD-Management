/* Approvals — the inbox for changes that need a second person (Supervisor /
   Master Admin, or the owner airline for its own fleet).
   Same two steps as the other worklists:
     1. Overview — "Decide next request", a tile per kind (repair cost,
        write-off & retirement, damage override, inventory adjustment) and a
        Waiting | Decided switch; cards show what changes, the amount or
        impact, who asked and when it is due. Nothing is open yet.
     2. One request — what changes (now → after), the evidence for this kind
        (cost against the owner threshold and the unit value; the AI read and
        the measurement; the zone count) and the ULD now (left); the
        question, the recommendation, Approve · Decline · Ask for more (right).
   Approving acts on the record: a repair moves its work order on, a
   write-off retires the unit, an override clears the AI flag, an adjustment
   closes the inventory mismatch. Every decision needs a reason (BR-006).
   FR-047 · FR-057 · BR-006 · BR-011 · A3 · A23 */
(function(){
  var M = window.MOCK, $ = function(id){ return document.getElementById(id); };
  var P = new URLSearchParams(location.search);
  var ROOT = '../';
  var ME = (window.SESSION && SESSION.user) || 'Master Admin';
  var ST = { mode:'list', k:'all', status:'wait', q:'', id:null };
  M.approvalsDone = M.approvalsDone || [];
  var NOW = Date.now();
  M.approvals.forEach(function(a){ if (!a.at) a.at = NOW - (a.min || 0) * 60000; a.log = a.log || []; });

  var KINDS = [
    { k:'repair', label:'Repair cost', ck:'approval', types:['Repair approval'] },
    { k:'retire', label:'Write-off & retirement', ck:'damage', types:['Write-off', 'Retirement'] },
    { k:'override', label:'Damage override', ck:'ai', types:['Damage override'] },
    { k:'adjust', label:'Inventory adjustment', ck:'missing', types:['Inventory adjustment'] }
  ];
  function kindOf(a){ return KINDS.filter(function(k){ return k.types.indexOf(a.kind) >= 0; })[0] || { k:'other', label:a.kind, ck:'other' }; }
  var Q = {
    'Repair approval':'Approve this repair cost?', 'Write-off':'Write this unit off?', 'Retirement':'Retire this unit?',
    'Damage override':'Accept the inspector’s override of the AI?', 'Inventory adjustment':'Accept the inventory adjustment?'
  };
  function byId(id){ return M.ulds.filter(function(u){ return u.id === id; })[0]; }
  /* one icon per kind of request — the tile on the card and in the header */
  var AIC = {
    repair:'<path d="M14.7 6.3a4 4 0 00-5.4 5.4L3.5 17.5a1.8 1.8 0 002.5 2.5l5.8-5.8a4 4 0 005.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
    retire:'<rect x="2.5" y="3.5" width="19" height="5" rx="1"/><path d="M4.5 8.5v10a2 2 0 002 2h11a2 2 0 002-2v-10M10 12.5h4"/>',
    override:'<path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    adjust:'<path d="M12 3v18M5 21h14M5 7h14"/><path d="M5 7l-3 7a3 3 0 006 0zM19 7l-3 7a3 3 0 006 0z"/>',
    other:'<path d="M5 22h14M19 18H5v-3a2 2 0 012-2h3V9a2 2 0 112 0v4h3a2 2 0 012 2z"/>'
  };
  function aic(a, cls){ return '<span class="' + (cls || 'vrc-ic') + '" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' + (AIC[kindOf(a).k] || AIC.other) + '</svg></span>'; }
  var IPER = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c.7-4 3.9-6 8-6s7.3 2 8 6"/></svg>',
      ICLK = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  function apTitle(a){ return a.uld ? R.uldId(a.uld) : R.esc(R.zoneName((mismatch() || {}).zone || '')) || a.id; }
  function A(id){ return M.approvals.filter(function(a){ return a.id === id; })[0]; }
  function woOf(a){ return a.wo && WSH.byId(a.wo) || (a.uld && (WSH.ofUld(a.uld) || WSH.lastOf(a.uld))); }
  function due(a){ return PRI.task('Approval', {}, (Date.now() - a.at) / 60000); }
  function idsIn(s){ return ((s || '').match(/[A-Z]{3} \d{5} [A-Z0-9]{2}/g) || []).map(function(x){ return x.replace(/\s+/g, ''); }); }
  function mismatch(){ return M.alerts.filter(function(x){ return x.type === 'Inventory mismatch'; })[0]; }
  function log(a, what){ a.log.push({ at:Date.now(), what:what, who:ME }); }

  /* what this request changes, and how big it is */
  function impact(a){
    var u = a.uld && byId(a.uld), w = woOf(a);
    if (a.kind === 'Repair approval' && w){ var c = WSH.cost(w); return { now:'Diagnosed · waiting for ' + (u ? u.owner : 'owner'), after:'Approved · repair can start', big:WSH.inr(c.total), small:'vs ' + WSH.inr(WSH.threshold(w)) + ' threshold' }; }
    if (a.kind === 'Write-off' || a.kind === 'Retirement') return { now:u ? u.serv + ' · ' + u.ops : '—', after:'Retired · leaves the inventory', big:u ? WSH.inr(M.maint.value[u.cat === 'Pallet' ? 'Pallet' : 'Container']) : '—', small:'unit value written off' };
    if (a.kind === 'Damage override') return { now:'✦ AI damage suspected', after:'No damage · AI rejected', big:(/(\d+) ?mm/.exec(a.note) || [0, '—'])[1] + ' mm', small:'measured · limit ' + ((/(\d+) ?mm/.exec(a.note) ? '15 mm' : '—')) };
    if (a.kind === 'Inventory adjustment'){ var n = idsIn(a.note).length, m = mismatch(); return { now:'Expected includes ' + n + ' unit' + (n > 1 ? 's' : ''), after:'Removed from ' + (m ? R.zoneName(m.zone) : 'the zone') + ' · marked Missing', big:'−' + (n || (/−(\d+)/.exec(a.note) || [0, '?'])[1]), small:'units in the expected count' }; }
    return { now:'Pending', after:'Approved', big:'', small:'' };
  }

  /* ── step 1 · overview ──────────────────────────────────────────── */
  function waiting(){ return M.approvals.slice().sort(function(x, y){ return due(x).due - due(y).due; }); }
  /* search ignores case and spaces; the note is searched too ("dent", "₹1.2 L") */
  function matchQ(a){ var q = ST.q.replace(/\s+/g, '').toUpperCase(); return !q || (a.id + (a.uld || '') + a.kind + a.by + (a.wo || '') + (a.note || '')).replace(/\s+/g, '').toUpperCase().indexOf(q) >= 0; }
  function inK(a, k){ return k === 'all' || kindOf(a).k === k; }
  function done(){ return M.approvalsDone.slice().reverse(); }
  function list(){
    if (ST.status === 'done') return done().filter(function(d){ return inK(d.a, ST.k) && matchQ(d.a); });
    return waiting().filter(function(a){ return inK(a, ST.k) && matchQ(a); });
  }
  function renderOverview(){
    var W = waiting(), first = W[0], D = ST.status === 'done';
    /* tile counts follow the Waiting | Decided switch and the search; the switch counts follow the tile and the search */
    var Wq = W.filter(matchQ), Dq = done().filter(function(d){ return matchQ(d.a); });
    var tile = function(k, label, ck){
      var cls = '<button type="button" class="itile' + (ck ? ' c-' + ck : ' all') + (ST.k === k ? ' on' : '') + '" data-k="' + k + '" aria-pressed="' + (ST.k === k) + '">';
      if (D){ var G2 = Dq.filter(function(d){ return inK(d.a, k); }), ok = G2.filter(function(d){ return d.ok; }).length;
        return cls + '<span class="tl">' + (k === 'all' ? 'All decided' : label) + '</span><b>' + G2.length + '</b><span class="ts">' + (!G2.length ? 'Nothing decided' : ok + ' approved · ' + (G2.length - ok) + ' declined') + '</span></button>'; }
      var G = Wq.filter(function(a){ return inK(a, k); }), od = G.filter(function(a){ return due(a).overdue; }).length;
      return cls + '<span class="tl">' + label + '</span><b>' + G.length + '</b><span class="ts' + (od ? ' p1' : '') + '">' + (!G.length ? 'Nothing waiting' : od ? od + ' overdue' : 'next ' + due(G[0]).label.toLowerCase()) + '</span></button>';
    };
    $('ov').innerHTML = '<header class="iov-h"><div><h2 id="h-ov">Approvals</h2><p class="vq-sub">Changes that need a second person — nothing happens until you decide</p></div>' +
        (first ? '<button type="button" class="abtn prim istart" data-open="' + first.id + '" title="' + R.esc(String(first.kind + ' · ' + (first.uld ? R.uldId(first.uld) : first.id)).replace(/<[^>]+>/g, '')) + '"><span>Decide next request →</span></button>' : '') + '</header>' +
      '<div class="iov-k">' + tile('all', 'Waiting for you') + KINDS.map(function(k){ return tile(k.k, k.label, k.ck); }).join('') + '</div>' +
      '<div class="iov-bar"><span class="seg sm" role="group" aria-label="Status">' + [['wait', 'Waiting', Wq.filter(function(a){ return inK(a, ST.k); }).length], ['done', 'Decided', Dq.filter(function(d){ return inK(d.a, ST.k); }).length]].map(function(s){
          return '<button type="button" class="fbtn" data-status="' + s[0] + '" aria-pressed="' + (ST.status === s[0]) + '">' + s[1] + ' <span class="n">' + s[2] + '</span></button>'; }).join('') + '</span>' +
        (ST.k !== 'all' ? '<button type="button" class="lnk" data-k="all">Show all kinds</button>' : '') + '<span class="sp"></span>' +
        '<span class="ihint">' + (ST.status === 'done' ? 'latest first' : 'nearest due first · target 2 h (to be agreed)') + '</span>' +
        '<label class="wsrch"><input id="ap-q" type="search" placeholder="Request, ULD, WO or person" aria-label="Find a request" autocomplete="off" value="' + R.esc(ST.q) + '"></label></div>' +
      '<div class="iov-t" id="ap-body">' + body(list()) + '</div>';
  }
  function body(L){
    if (!L.length && (ST.q.trim() || ST.k !== 'all')) return '<div class="iq-empty big"><b>Nothing matches' + (ST.q.trim() ? ' “' + R.esc(ST.q.trim()) + '”' : '') + '</b><span>' +
      (ST.k !== 'all' ? 'No ' + (ST.status === 'done' ? 'decided ' : 'waiting ') + R.esc(KINDS.filter(function(k){ return k.k === ST.k; })[0].label.toLowerCase()) + ' requests' + (ST.q.trim() ? ' match the search' : '') + '.' : 'Try a request, ULD, work order or person.') + '</span>' +
      '<button type="button" class="abtn" data-x="clear">' + (ST.q.trim() ? 'Clear search' + (ST.k !== 'all' ? ' and show all kinds' : '') : 'Show all kinds') + '</button></div>';
    if (!L.length) return '<div class="iq-empty big"><b>' + (ST.status === 'done' ? 'Nothing decided yet' : 'Inbox clear') + '</b><span>' + (ST.status === 'done' ? 'Requests you approve or decline in this session appear here.' : 'No requests are waiting for a decision.') + '</span></div>';
    return '<div class="icards vrcards" role="list">' + L.map(ST.status === 'done' ? doneCard : card).join('') + '</div>';
  }
  function card(a){
    var k = kindOf(a), d = due(a), im = impact(a);
    return '<button type="button" class="iqc vrc apq c-' + k.ck + '" role="listitem" data-open="' + a.id + '">' +
      '<span class="vrc-top">' + aic(a) + '<span class="vrc-id"><b class="' + (a.uld ? '' : 'zn') + '">' + apTitle(a) + '</b><span>' + a.kind + ' · ' + a.id + '</span></span>' + (im.big ? '<span class="apamt">' + R.esc(im.big) + '</span>' : '') + '</span>' +
      '<span class="vrc-what"><span class="vrc-note" title="' + R.esc(a.note) + '">' + R.esc(a.note) + '</span>' +
        '<span class="vrc-meta"><span>' + IPER + R.esc(a.by) + '</span><span>' + ICLK + R.ago((Date.now() - a.at) / 60000) + '</span></span></span>' +
      '<span class="apchg"><span>' + R.esc(im.now) + '</span><i>→</i><b>' + R.esc(im.after) + '</b></span>' +
      '<span class="vrc-foot"><span class="vrc-due ' + (d.overdue ? 'p1' : d.due < 30 ? 'p2' : '') + '">' + d.label + '</span><span class="go">Decide <i>→</i></span></span></button>';
  }
  function doneCard(d){
    var a = d.a, k = kindOf(a);
    return '<div class="iqc vrc apq closed c-' + k.ck + '" role="listitem">' +
      '<span class="vrc-top">' + aic(a) + '<span class="vrc-id"><b>' + (a.uld ? R.uldId(a.uld) : a.id) + '</b><span>' + a.kind + ' · ' + a.id + '</span></span></span>' +
      '<span class="vrc-what"><span class="vrc-note" title="' + R.esc(d.reason) + '">' + R.esc(d.reason) + (d.note ? ' · “' + R.esc(d.note) + '”' : '') + '</span>' +
        '<span class="vrc-meta"><span>' + IPER + R.esc(d.by) + '</span><span>' + ICLK + R.ago((Date.now() - d.at) / 60000) + '</span></span></span>' +
      '<span class="apchg"><b>' + R.esc(d.effect) + '</b></span>' +
      '<span class="vrc-foot"><span class="vrc-due ' + (d.ok ? 'ok' : 'p1') + '">' + (d.ok ? 'Approved' : 'Declined') + '</span>' + (a.uld ? '<a class="go" href="' + ROOT + 'uld-detail.html?id=' + a.uld + '">ULD 360° <i>→</i></a>' : '') + '</span></div>';
  }

  /* ── step 2 · one request ───────────────────────────────────────── */
  function open(id){
    if (!A(id)) return back();
    ST.id = id; ST.mode = 'one';
    UI.hist('?id=' + id, 1);
    render(); window.scrollTo(0, 0);
  }
  function back(){
    if (UI.histBack()) return;   /* opened from the list: Back returns to it through history */
    ST.mode = 'list'; ST.id = null;
    UI.hist(location.pathname);
    render();
  }
  function step(d){
    var L = ST.status === 'done' ? [] : list(), i = L.findIndex(function(a){ return a.id === ST.id; }), n = L[Math.max(0, Math.min(L.length - 1, i + d))];
    if (n && n.id !== ST.id) open(n.id);
  }
  function renderOne(){
    var a = A(ST.id), k = kindOf(a), u = a.uld && byId(a.uld), d = due(a), im = impact(a), L = list(), pos = L.findIndex(function(x){ return x.id === a.id; });
    var who = a.kind === 'Repair approval' ? (u ? u.owner + ' (owner airline)' : 'Owner') : a.kind === 'Inventory adjustment' ? 'Inventory Controller / Supervisor' : 'Supervisor';
    $('pmain').innerHTML = '<header class="ihd vrh">' +
        '<button type="button" class="iback" data-nav="back" aria-label="All requests" title="All requests · Esc"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>' +
        aic(a, 'vrc-ic vrh-ic') + '<div class="ihd-m"><div class="ihd-1"><h2 id="h-p" class="ihd-id' + (u ? '' : ' txt') + '">' + (u ? R.uldLink(u.id) : R.esc(R.zoneName((mismatch() || {}).zone || '')) || a.id) + '</h2>' +
            '<span class="vtag cchip c-' + k.ck + '">' + a.kind + '</span>' + R.sb(d.overdue ? 'Overdue' : 'Waiting', d.overdue ? 'p1' : 'p2') + (u ? R.serv(u.serv) : '') + '</div>' +
          '</div>' +
        '<div class="ihd-a">' + (u ? '<a class="abtn" href="' + ROOT + 'uld-detail.html?id=' + u.id + '">Open ULD 360° →</a>' : '') +
          (pos >= 0 ? '<span class="ipager"><button type="button" data-nav="prev" aria-label="Previous request" title="Previous · K"' + (pos > 0 ? '' : ' disabled') + '>‹</button>' +
            '<span>' + (pos + 1) + ' <i>of</i> ' + L.length + '</span>' +
            '<button type="button" data-nav="next" aria-label="Next request" title="Next · J"' + (pos < L.length - 1 ? '' : ' disabled') + '>›</button></span>' : '') + '</div></header>' +
      '<div class="pm-b"><div class="vr-strip vr-facts">' +
        '<div><span>Request</span><b>' + a.id + '</b><em>' + a.kind + '</em></div>' +
        '<div><span>Requested by</span><b>' + R.esc(a.by) + '</b><em>' + R.ago((Date.now() - a.at) / 60000) + '</em></div>' +
        '<div><span>Decided by</span><b>' + R.esc(who) + '</b><em>' + (a.wo ? 'work order ' + a.wo : 'second person') + '</em></div>' +
        '<div><span>Due</span><b class="' + (d.overdue ? 'p1' : d.due < 30 ? 'p2' : '') + '">' + d.label + '</b><em>target 2 h</em></div></div>' +
        '<div class="iwhy c-' + k.ck + '"><div><span class="lbl">The request</span><p><b>' + R.esc(a.note) + '</b></p></div></div>' +
        '<section class="asec"><h4>What changes</h4><div class="pchg"><div class="pnow"><i>Now</i>' + R.esc(im.now) + '</div><span class="par">→</span><div class="paft c-' + k.ck + '"><i>After you approve</i>' + R.esc(im.after) + '</div>' +
          '<div class="pbig"><b>' + R.esc(im.big) + '</b><span>' + R.esc(im.small) + '</span></div></div></section>' +
        evidence(a, u) + unitNow(u) + timeline(a) +
      '</div>';
    $('pside').innerHTML = side(a, u, d, k);
  }
  function evidence(a, u){
    var w = woOf(a);
    if (a.kind === 'Repair approval' && w){
      var c = WSH.cost(w), thr = WSH.threshold(w), val = WSH.value(w), pct = Math.round(c.total / val * 100);
      return '<section class="asec"><h4>Cost · ' + w.id + '</h4><div class="pcard">' +
        '<table class="tbl wcost"><thead><tr><th>Item</th><th class="r">Qty</th><th class="r">Cost</th></tr></thead><tbody>' +
          w.parts.map(function(p){ return '<tr><td>' + R.esc(p.n) + '</td><td class="m r">' + p.qty + '</td><td class="m r">' + WSH.inr(p.qty * p.cost) + '</td></tr>'; }).join('') +
          '<tr><td>Labour · ' + w.labourH + ' h × ' + WSH.inr(M.maint.rate) + '</td><td></td><td class="m r">' + WSH.inr(c.labour) + '</td></tr></tbody>' +
          '<tfoot><tr><td><b>Estimate</b></td><td></td><td class="m r"><b>' + WSH.inr(c.total) + '</b></td></tr></tfoot></table>' +
        '<div class="pscale"><div class="bar"><i style="width:' + Math.min(100, c.total / val * 100) + '%"></i><b style="left:' + (thr / val * 100) + '%" title="Owner threshold"></b><b class="ber" style="left:' + (M.maint.berPct * 100) + '%" title="Beyond economical repair"></b></div>' +
          '<div class="pleg"><span>₹0</span><span>Owner threshold ' + WSH.inr(thr) + '</span><span>Beyond repair ' + WSH.inr(val * M.maint.berPct) + '</span><span>Unit value ' + WSH.inr(val) + '</span></div>' +
          '<p class="anote">' + WSH.inr(c.total) + ' is ' + pct + '% of the unit value — above the ' + (u ? u.owner : '') + ' threshold, ' + (WSH.overBer(w) ? '<b class="p1">and beyond economical repair</b>' : 'below the beyond-repair line, so repairing is cheaper than replacing') + '.</p></div>' +
        '<p class="anote">' + R.esc(w.defect) + (w.diag ? ' · ' + R.esc(w.diag.text) : '') + ' · <a href="' + ROOT + 'workshop.html?wo=' + w.id + '">open the work order →</a></p></div></section>';
    }
    if ((a.kind === 'Write-off' || a.kind === 'Retirement') && u){
      var val2 = M.maint.value[u.cat === 'Pallet' ? 'Pallet' : 'Container'], quote = (/₹([\d.]+) ?L/.exec(a.note) || [0, null])[1];
      var q = quote ? Math.round(parseFloat(quote) * 100000) : (w ? WSH.cost(w).total : null);
      return '<section class="asec"><h4>Why write it off</h4><div class="pcard"><div class="pfacts">' + [['Unit value', WSH.inr(val2)], ['Repair quote', q ? WSH.inr(q) : '—'], ['Beyond-repair line', Math.round(M.maint.berPct * 100) + '% · ' + WSH.inr(val2 * M.maint.berPct)], ['Work order', w ? w.id + ' · ' + w.stage : '—']].map(function(f){
          return '<div><span>' + f[0] + '</span><b>' + R.esc(f[1]) + '</b></div>'; }).join('') + '</div>' +
        (q ? '<div class="pscale"><div class="bar"><i class="p1" style="width:' + Math.min(100, q / val2 * 100) + '%"></i><b class="ber" style="left:' + (M.maint.berPct * 100) + '%"></b></div><p class="anote">The quote is ' + Math.round(q / val2 * 100) + '% of the unit value' + (q > val2 * M.maint.berPct ? ' — past the beyond-repair line.' : '.') + '</p></div>' : '') +
        '<p class="anote">Approving retires the unit: it leaves the inventory counts, stays in the history, and ' + u.owner + ' is told.</p></div></section>';
    }
    if (a.kind === 'Damage override' && u){
      var mm = (/(\d+) ?mm/.exec(a.note) || [0, '—'])[1];
      return '<section class="asec"><h4>Evidence</h4><div class="aev two"><figure>' + R.still({ id:u.id, pallet:u.cat === 'Pallet', conf:95, ai:84, cam:'CAM-' + u.zone + '-04', caption:'AI detection' }) + '<figcaption><b>The AI</b> · base rail dent · 84%</figcaption></figure>' +
        '<div class="pcard pmeas"><span class="lbl">The inspector measured</span><b>' + mm + ' mm</b><span>allowable limit 15 mm · within limits</span><div class="pscale"><div class="bar"><i class="ok" style="width:' + Math.min(100, mm / 30 * 100) + '%"></i><b class="ber" style="left:50%"></b></div></div>' +
          '<p class="anote">Overriding the AI keeps the unit serviceable and sends the read to the model as feedback.</p></div></div></section>';
    }
    if (a.kind === 'Inventory adjustment'){
      var m = mismatch(), ids = idsIn(a.note);
      return '<section class="asec"><h4>Zone count</h4><div class="pcard">' + (m ? '<p class="pmis">' + m.body + '</p>' : '') +
        '<div class="plist">' + ids.map(function(id){ var x = byId(id); return '<div>' + R.uldLink(id) + '<span>' + (x ? x.type + ' · ' + x.owner + ' · last seen ' + R.ago(x.lastSeenMin) : '') + '</span><b>not found</b></div>'; }).join('') + '</div>' +
        '<p class="anote">Approving removes ' + (ids.length > 1 ? 'these units' : 'this unit') + ' from the expected count of ' + (m ? R.esc(R.zoneName(m.zone)) : 'the zone') + ' and closes the Inventory mismatch alert. The units stay Missing until someone sees them.</p></div></section>';
    }
    return '';
  }
  function unitNow(u){
    if (!u) return '';
    var v = ULDACT.verdict(u);
    return '<section class="asec"><h4>The ULD now</h4><div class="aunit pcard"><div class="ichips">' + R.serv(u.serv) + R.sb(u.ops === 'Unknown' ? 'Unknown (missing)' : u.ops, R.opsCls[u.ops]) + (u.maint !== 'None' ? R.sb(u.maint, R.maintCls[u.maint]) : '') + u.flags.map(R.flag).join('') + '</div>' +
      '<div class="pfacts">' + [['Type', u.type], ['Location', u.zone === 'FLT' ? 'In flight' : R.zoneName(u.zone)], ['Owner', u.owner], ['Held by', u.custodian]].map(function(f){ return '<div><span>' + f[0] + '</span><b>' + R.esc(f[1]) + '</b></div>'; }).join('') + '</div>' +
      '<div class="averd ' + (v.ok ? 'ok' : v.busy ? 'busy' : 'no') + '">' + (v.ok ? '✓ Allocatable' : v.busy ? 'In use' : R.LOCK + ' Not allocatable') + ' — ' + R.esc(v.ok ? (v.warn || 'nothing holding it') : v.why) + '</div></div></section>';
  }
  function timeline(a){
    var H = [{ at:a.at, what:'Requested · ' + a.kind, who:a.by }].concat(a.log).sort(function(x, y){ return y.at - x.at; });
    return '<section class="asec"><h4>Timeline</h4><ol class="whist">' + H.map(function(h){
      return '<li><span class="t">' + R.ago((Date.now() - h.at) / 60000) + '</span><span class="x">' + R.esc(h.what) + '</span><span class="who">' + R.esc(h.who) + '</span></li>'; }).join('') + '</ol></section>';
  }
  function side(a, u, d, k){
    var w = woOf(a), rec = ({
      'Repair approval':w && WSH.overBer(w) ? 'The repair is past the beyond-repair line — consider declining and writing the unit off.' : 'The repair costs less than replacing the unit. Approve unless the owner has a reason to scrap it.',
      'Write-off':'The quote is past the beyond-repair line — writing it off is cheaper than repairing.',
      'Retirement':'Check the reason and that no flight still needs the unit, then approve.',
      'Damage override':'The measured dent is within the allowable limit; the inspector saw it in person. Approve unless the evidence disagrees.',
      'Inventory adjustment':'The zone audit could not find these units. Approving keeps the books honest; they stay Missing until seen.'
    })[a.kind] || '';
    return '<header><h2>Decision</h2></header><div class="pbody pd-b">' +
      R.pclock({ lbl:'Decide', val:d.label, st:d.overdue ? 'over' : d.due < 30 ? 'soon' : 'ok', l:'Requested ' + R.ago((Date.now() - a.at) / 60000), r:R.esc(a.by || '') }) +
      '<div class="vq-q">' + R.esc(Q[a.kind] || 'Approve this request?') + '</div>' + R.steps(R.esc(rec)) +
      '<section class="isec"><h4>Your decision</h4><div class="afix">' +
        R.prow('approve', 'Approve', R.esc(impact(a).after), { rec:true }) +
        R.prow('decline', 'Decline', R.esc(({ 'Repair approval':'work order goes back for a re-quote or write-off', 'Write-off':'the unit stays in the workshop', Retirement:'the unit stays in service', 'Damage override':'the AI flag stays — the unit needs repair or a new inspection', 'Inventory adjustment':'the expected count stays; recount the zone' })[a.kind] || 'nothing changes'), { danger:true }) + '</div></section>' +
      '<section class="isec"><h4>Other actions</h4><div class="aoth two"><button type="button" class="abtn" data-x="info">Ask for more…</button>' +
        (w ? '<a class="abtn" href="' + ROOT + 'workshop.html?wo=' + w.id + '">' + w.id + ' →</a>' : u ? '<a class="abtn" href="' + ROOT + 'uld-detail.html?id=' + u.id + '">ULD 360° →</a>' : '<a class="abtn" href="' + ROOT + 'alerts.html?cat=missing">Alerts →</a>') + '</div></section>' +
      '<p class="anote">Your decision is recorded in the audit trail with your name, the time and the reason.</p></div>';
  }

  /* ── deciding ───────────────────────────────────────────────────── */
  /* the record changes only here, after a person decides */
  function apply(a, ok, reason, note){
    var u = a.uld && byId(a.uld), w = woOf(a), eff;
    if (a.kind === 'Repair approval' && w){
      w.approval = { state:ok ? 'Approved' : 'Declined', ap:a.id, by:ME, at:Date.now() }; w.stage = 'Diagnosed'; if (!ok) w.ber = true;
      w.hist.push({ at:Date.now(), who:ME, what:'Owner approval ' + (ok ? 'approved' : 'declined') + ' · ' + a.id + ' · ' + reason.toLowerCase() });
      eff = w.id + ' → ' + (ok ? WSH.next(w).label.replace('…', '') : 'back for a re-quote or write-off');
    } else if (a.kind === 'Write-off' || a.kind === 'Retirement'){
      if (ok && u){ u.ops = 'Retired'; u.serv = 'Unserviceable'; u.flags = []; }
      if (w){ if (ok){ w.stage = 'Released'; w.writtenOff = true; w.releasedAt = Date.now(); w.retire = a.id; } else w.retire = null;
        w.hist.push({ at:Date.now(), who:ME, what:(ok ? 'Written off · unit retired · ' : 'Write-off declined · ') + a.id }); }
      eff = ok ? 'Unit retired · removed from inventory counts' : 'Unit stays ' + (w ? 'in the workshop' : 'in service');
    } else if (a.kind === 'Damage override'){
      if (ok && u){ u.flags = u.flags.filter(function(f){ return f !== 'Damage suspected'; }); M.alerts = M.alerts.filter(function(x){ return !(x.uld === u.id && x.type === 'Damage detected'); }); }
      eff = ok ? 'AI rejected · flag cleared · model feedback sent' : 'AI flag stays';
    } else if (a.kind === 'Inventory adjustment'){
      if (ok){ var m = mismatch(); if (m){ M.alerts = M.alerts.filter(function(x){ return x !== m; }); (M.alertsClosed = M.alertsClosed || []).push({ a:m, how:'Resolved', disp:'Corrected · adjustment ' + a.id, note:'', by:ME, at:Date.now() }); } }
      eff = ok ? 'Expected count adjusted · Inventory mismatch closed' : 'Expected count unchanged';
    }
    if (u) ULDACT.audit(u, a.kind, 'Pending', ok ? 'Approved' : 'Declined', reason + ' · ' + a.id, note);
    M.approvals = M.approvals.filter(function(x){ return x !== a; });
    M.approvalsDone.push({ a:a, ok:ok, reason:reason, note:note || '', effect:eff, by:ME, at:Date.now() });
    M.save();
    UI.toast(ok ? 'Approved' : 'Declined', a.id + ' · ' + eff + ' · recorded in the audit trail.');
    var n = waiting()[0]; if (n) open(n.id); else back();
    if (window.SHELL && SHELL.badges) try { SHELL.badges(); } catch (e){}
    var nb = document.querySelector('.nv-i[data-href="admin/approvals.html"] .nb'); if (nb){ nb.textContent = M.approvals.length; nb.hidden = !M.approvals.length; }
  }
  function act(x){
    var a = A(ST.id); if (!a) return;
    var im = impact(a);
    if (x === 'approve') return UI.reason({ title:'Approve ' + a.id, sub:a.kind + (a.uld ? ' · ' + R.uldId(a.uld) : ''), from:im.now, to:im.after,
      reasons:({ 'Repair approval':['Cost justified by the diagnosis', 'Owner agreed by phone / e-mail', 'Cheaper than a replacement'], 'Damage override':['Measurement within the limit', 'Old, already repaired damage', 'Camera artefact confirmed'],
        'Inventory adjustment':['Audit could not find the units', 'Units confirmed off-airport'] })[a.kind] || ['Beyond economical repair', 'Destroyed', 'Lease return to owner'],
      confirm:'Approve', onConfirm:function(r, n){ apply(a, true, r, n); } });
    if (x === 'decline') return UI.reason({ title:'Decline ' + a.id, sub:a.kind + ' · requested by ' + a.by, from:'Pending', to:'Declined', danger:true,
      reasons:['Insufficient evidence', 'Cost not justified', 'Wrong disposition', 'Needs the owner’s approval first'], confirm:'Decline',
      onConfirm:function(r, n){ apply(a, false, r, n); } });
    if (x === 'info') return UI.reason({ title:'Ask for more · ' + a.id, sub:'Goes back to ' + a.by + ' — the request stays in the inbox', from:'Waiting', to:'Waiting · question sent',
      reasons:['Photo of the damage', 'Second quote', 'Owner’s written approval', 'Recount of the zone'], confirm:'Send question',
      onConfirm:function(r, n){ log(a, 'Asked ' + a.by + ' for: ' + r.toLowerCase() + (n ? ' — “' + n + '”' : '')); M.save(); UI.toast('Question sent', a.id + ' · ' + a.by + ' is notified'); render(); } });
  }

  /* ── wiring ─────────────────────────────────────────────────────── */
  function render(){
    var one = ST.mode === 'one' && A(ST.id);
    if (ST.mode === 'one' && !one) ST.mode = 'list';
    $('ov').hidden = !!one; $('pv').hidden = !one;
    if (one) renderOne(); else renderOverview();
  }
  $('ov').addEventListener('click', function(e){
    var k = e.target.closest('button[data-k]'); if (k){ ST.k = ST.k === k.dataset.k ? 'all' : k.dataset.k; return renderOverview(); }
    var s = e.target.closest('button[data-status]'); if (s){ ST.status = s.dataset.status; return renderOverview(); }
    if (e.target.closest('[data-x="clear"]')){ ST.k = 'all'; ST.q = ''; return renderOverview(); }
    var o = e.target.closest('[data-open]'); if (o && !e.target.closest('a')) open(o.dataset.open);
  });
  /* typing redraws the counts too; the search box keeps focus and the caret */
  $('ov').addEventListener('input', function(e){ if (e.target.id === 'ap-q'){ ST.q = e.target.value; var pos = e.target.selectionStart; renderOverview(); var f = $('ap-q'); f.focus(); try { f.setSelectionRange(pos, pos); } catch (x){} } });
  $('pv').addEventListener('click', function(e){
    var nv = e.target.closest('[data-nav]'); if (nv) return nv.dataset.nav === 'back' ? back() : step(nv.dataset.nav === 'next' ? 1 : -1);
    var b = e.target.closest('[data-x]'); if (b && !b.disabled) act(b.dataset.x);
  });
  document.addEventListener('keydown', function(e){
    if (ST.mode !== 'one' || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey || $('modal')) return;
    if (e.key === 'Escape') return back();
    if (e.key === 'j' || e.key === 'k') step(e.key === 'j' ? 1 : -1);
  });

  /* deep links: ?id=AP-… · ?kind=repair · ?status=done · ?q= · ?wo=WO-… (its pending request) */
  if (KINDS.some(function(k){ return k.k === P.get('kind'); })) ST.k = P.get('kind');
  if (P.get('status') === 'done') ST.status = 'done';
  if (P.get('q')) ST.q = P.get('q');
  var want = P.get('id') || (P.get('wo') && (M.approvals.filter(function(a){ return a.wo === P.get('wo'); })[0] || {}).id);
  if (want && A(want)) open(want); else render();
  /* browser Back / Forward inside the module */
  UI.onPop(function(Q){ if (Q.get('id')) return open(Q.get('id')); back(); });
})();
