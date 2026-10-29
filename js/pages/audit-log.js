/* Audit Trail — every recorded change, read-only (FR-082, FR-084, BR-012).
   Not a worklist (there is nothing to fix here), so it follows the ULD
   Registry instead: tabs with counts, search + dropdown filters, a table
   with a pager, and the selected entry in the docked inspector (who · when ·
   before → after · reason · note · the record it belongs to).
   The log is assembled from everything the prototype records — ULD changes
   (M.audit), work-order history, alert acknowledgements and closures,
   approvals, transfers, reconciliation, audits, inspections and Vision
   Review decisions — newest first. Entries are append-only: a correction is
   a new entry, never an edit. */
(function(){
  var M = window.MOCK, $ = function(id){ return document.getElementById(id); };
  var P = new URLSearchParams(location.search);
  var ST = { k:'all', who:'', type:'', period:'24h', q:P.get('q') || '', sel:null, page:0 };
  var NOW = Date.now(), MIN = 60000, HR = 3600e3;

  /* record types — chip colour per type */
  var TYPES = {
    uld:{ label:'ULD', ck:'review' }, wo:{ label:'Work order', ck:'approval' }, alert:{ label:'Alert', ck:'missing' },
    approval:{ label:'Approval', ck:'custody' }, transfer:{ label:'Transfer', ck:'per' }, recon:{ label:'Reconciliation', ck:'loc' },
    audit:{ label:'Inventory audit', ck:'insp' }, insp:{ label:'Inspection', ck:'rts' }, vision:{ label:'Vision Review', ck:'ai' }, cam:{ label:'Camera', ck:'cam' }, user:{ label:'User account', ck:'dup' }, role:{ label:'Role', ck:'dup' }, thr:{ label:'Threshold', ck:'review' }, menu:{ label:'Menu', ck:'dup' }, setup:{ label:'Setup list', ck:'other' }
  };
  function href(type, id){
    return ({ uld:'uld-detail.html?id=', wo:'workshop.html?wo=', alert:'alerts.html?id=', approval:'admin/approvals.html?id=', transfer:'transfers.html?id=', audit:'audit-session.html?id=', cam:'cv-health.html?id=', user:'admin/users.html?id=', role:'admin/roles.html?id=', thr:'admin/thresholds.html?id=', menu:'admin/menu-assignment.html?role=' })[type] ? ({ uld:'uld-detail.html?id=', wo:'workshop.html?wo=', alert:'alerts.html?id=', approval:'admin/approvals.html?id=', transfer:'transfers.html?id=', audit:'audit-session.html?id=', cam:'cv-health.html?id=', user:'admin/users.html?id=', role:'admin/roles.html?id=', thr:'admin/thresholds.html?id=', menu:'admin/menu-assignment.html?role=' })[type] + encodeURIComponent(id) : null;
  }
  /* which tiles an entry counts for */
  function tags(e){
    var t = {}, s = (e.action + ' ' + (e.field || '') + ' ' + (e.to || '')).toLowerCase();
    if (/waiv|override|reject|declin|cancel|write-off|written off|retire/.test(s) || (e.type === 'setup' && /retire|deactivat|switched off|deleted/i.test(e.action)) || (e.type === 'role' && /approve.*: (do|yes)|users and roles: do/i.test(e.to || '')) || (e.type === 'user' && /role changed|\blocked\b|deactivat|two-step sign-in off/.test(s))) t.sensitive = 1;
    if (e.type === 'approval' && /approved|declined/.test(s)) t.decided = 1;
    if (/location|custod|zone|transfer|move|flight link/.test(s) || e.type === 'transfer') t.where = 1;
    if (/servic|quarant|work order|repair|release|inspection|rts|damage/.test(s) || e.type === 'wo' || e.type === 'insp') t.maint = 1;
    return t;
  }
  var SEQ = 0;
  function E(o){ o.id = 'EV-' + (900000 - (++SEQ)); o.t = tags(o); return o; }

  /* ── build the log from every source ────────────────────────────── */
  function build(){
    SEQ = 0; var L = [];
    (M.audit || []).forEach(function(a){
      L.push(E({ at:a.at, who:a.who, type:'uld', obj:a.uld, label:R.uldId(a.uld), action:a.field + ' changed', field:a.field, from:a.from, to:a.to, reason:a.reason, note:a.note }));
    });
    (M.workOrders || []).forEach(function(w){
      (w.hist || []).forEach(function(h){ L.push(E({ at:h.at, who:h.who, type:'wo', obj:w.id, label:w.id + ' · ' + R.uldId(w.uld), action:h.what, reason:'', note:'' })); });
    });
    (M.alerts || []).forEach(function(a){
      L.push(E({ at:NOW - a.min * MIN, who:'System', type:'alert', obj:a.id, label:a.id + ' · ' + a.type, action:'Raised · routed to ' + a.to, from:'—', to:'Open', reason:'Rule: ' + a.type, note:'' }));
      if (a.acked) L.push(E({ at:a.ackAt || NOW - Math.max(1, a.min - 3) * MIN, who:a.ackBy, type:'alert', obj:a.id, label:a.id + ' · ' + a.type, action:'Acknowledged', from:'Open', to:'Acknowledged', reason:'', note:'' }));
      (a.log || []).forEach(function(l){ if (!/Acknowledged/.test(l.what)) L.push(E({ at:l.at, who:l.who, type:'alert', obj:a.id, label:a.id + ' · ' + a.type, action:l.what, reason:'', note:'' })); });
    });
    (M.alertsClosed || []).forEach(function(c){ L.push(E({ at:c.at, who:c.by, type:'alert', obj:c.a.id, label:c.a.id + ' · ' + c.a.type, action:c.how, from:'Open', to:c.how, reason:c.disp, note:c.note, gone:true })); });
    (M.approvals || []).forEach(function(a){ L.push(E({ at:a.at || NOW - (a.min || 0) * MIN, who:a.by, type:'approval', obj:a.id, label:a.id + ' · ' + a.kind, action:'Requested · ' + a.kind, from:'—', to:'Waiting', reason:a.note, note:'' })); });
    (M.approvalsDone || []).forEach(function(d){
      L.push(E({ at:d.a.at || NOW, who:d.a.by, type:'approval', obj:d.a.id, label:d.a.id + ' · ' + d.a.kind, action:'Requested · ' + d.a.kind, from:'—', to:'Waiting', reason:d.a.note, note:'', gone:true }));
      L.push(E({ at:d.at, who:d.by, type:'approval', obj:d.a.id, label:d.a.id + ' · ' + d.a.kind, action:d.ok ? 'Approved' : 'Declined', from:'Waiting', to:(d.ok ? 'Approved' : 'Declined') + ' · ' + d.effect, reason:d.reason, note:d.note, gone:true }));
    });
    (M.transfers || []).forEach(function(t){
      var lab = t.id + ' · ' + t.from + ' → ' + t.to;
      L.push(E({ at:t.created.at, who:t.created.by, type:'transfer', obj:t.id, label:lab, action:'Sent for acceptance · ' + t.ulds.length + ' unit' + (t.ulds.length > 1 ? 's' : ''), from:'Held by ' + t.from, to:'Waiting for ' + t.to, reason:t.kind + ' · ' + t.luc, note:'' }));
      if (t.accepted) L.push(E({ at:t.accepted.at, who:t.accepted.by, type:'transfer', obj:t.id, label:lab, action:'Custody accepted', from:'Held by ' + t.from, to:'Held by ' + t.to, reason:t.luc, note:'' }));
      if (t.dispute) L.push(E({ at:t.dispute.at, who:t.dispute.by, type:'transfer', obj:t.id, label:lab, action:'Disputed', from:'Waiting', to:'Disputed', reason:t.dispute.reason, note:'' }));
      if (t.cancelled) L.push(E({ at:t.cancelled.at, who:t.cancelled.by, type:'transfer', obj:t.id, label:lab, action:'Cancelled', from:'Waiting', to:'Cancelled', reason:t.cancelled.reason, note:'' }));
    });
    (M.reconWaived || []).forEach(function(w){ L.push(E({ at:NOW - w.h * HR, who:w.by || 'Supervisor', type:'recon', obj:w.uld || w.zone, label:(w.uld ? R.uldId(w.uld) + ' · ' : '') + R.zoneName(w.zone), action:'Difference waived', from:'Open', to:'Waived', reason:w.why, note:'' })); });
    (M.reconClosed || []).forEach(function(c){ L.push(E({ at:c.at, who:c.by, type:'recon', obj:c.uld, label:R.uldId(c.uld) + ' · ' + R.zoneName(c.zone), action:'Difference closed', from:'Open', to:'Closed', reason:c.disp, note:c.note })); });
    (M.auditSessions || []).forEach(function(s){
      if (s.started) L.push(E({ at:s.started, who:s.by, type:'audit', obj:s.id, label:s.id + ' · ' + R.zoneName(s.zone), action:'Count started', from:'Planned', to:'Counting', reason:s.why, note:'' }));
      if (s.finished) L.push(E({ at:s.finished, who:s.by, type:'audit', obj:s.id, label:s.id + ' · ' + R.zoneName(s.zone), action:'Audit finished', from:'Counting', to:s.result ? s.result.counted + ' of ' + s.result.expected + ' counted' : 'Finished', reason:s.result && s.result.notFound ? s.result.notFound + ' not found' : 'all found', note:'' }));
    });
    (M.inspRecords || []).forEach(function(r){ L.push(E({ at:r.at, who:r.by, type:'insp', obj:r.uld, label:r.id + ' · ' + R.uldId(r.uld), action:'Inspection recorded', from:'Inspection due', to:r.outcome, reason:r.reason || 'Checklist answered', note:r.note })); });
    (M.visDecided || []).forEach(function(d){ L.push(E({ at:d.at || NOW, who:d.by || 'Master Admin', type:'vision', obj:d.id, label:R.uldId(d.id) + ' · ' + d.kind, action:d.what, from:'Waiting for a person', to:'Decided', reason:'', note:'' })); });
    var CS = M.camState; if (CS && CS.log) CS.log.forEach(function(l){ L.push(E({ at:l.at, who:l.who, type:'cam', obj:l.cam, label:l.cam, action:l.what, reason:'', note:'' })); });
    var UB = {}; (M.users || []).forEach(function(u){ UB[u.id] = u; });
    (M.userLog || []).forEach(function(l){ var u = UB[l.user]; L.push(E({ at:l.at, who:l.who, type:'user', obj:l.user, label:(u ? u.name : l.user) + ' · ' + (u ? u.role : 'account'), action:l.what, from:l.from, to:l.to, reason:l.reason, note:l.note || '' })); });
    (M.roleLog || []).forEach(function(l){ L.push(E({ at:l.at, who:l.who, type:'role', obj:l.role, label:(l.name || ((M.roleDefs || []).filter(function(r){ return r.id === l.role; })[0] || {}).name || l.role) + ' · role', action:l.what, from:l.from, to:l.to, reason:l.reason, note:l.note || '', gone:/deleted/i.test(l.what) })); });
    var TD = {}; (M.thrDefs || []).forEach(function(d){ TD[d.k] = d.label; });
    (M.thrLog || []).forEach(function(l){ L.push(E({ at:l.at, who:l.who, type:'thr', obj:l.key, label:(l.label || TD[l.key] || l.key) + ' · threshold', action:l.what, from:l.from, to:l.to, reason:l.reason, note:l.note || '' })); });
    (M.menuLog || []).forEach(function(l){ L.push(E({ at:l.at, who:l.who, type:'menu', obj:l.role, label:l.role + ' · menu', action:l.what, from:l.from, to:l.to, reason:l.reason, note:l.note || '' })); });
    (M.setupLog || []).forEach(function(l){ L.push(E({ at:l.at, who:l.who, type:'setup', obj:l.list + ':' + l.id, label:l.name + ' · ' + l.title, action:l.what, from:l.from, to:l.to, reason:l.reason, note:l.note || '', link:l.href })); });
    return L.filter(function(e){ return e.at && e.at <= NOW + MIN; }).sort(function(a, b){ return b.at - a.at; });
  }
  var LOG = build();

  /* ── filters ────────────────────────────────────────────────────── */
  var PERIOD = { '1h':HR, '24h':24 * HR, '7d':7 * 24 * HR, all:1e15 };
  /* one test for the list and for every count: skip = the filter whose own counts are being worked out.
     Search ignores case and spaces ("ake 12345" finds AKE12345EK) and covers the record, action,
     before / after, reason, note, person and record type */
  function hay(e){ return e.hay || (e.hay = (e.label + e.obj + e.action + (e.from || '') + (e.to || '') + (e.reason || '') + (e.note || '') + e.who + TYPES[e.type].label).replace(/\s+/g, '').toUpperCase()); }
  function pool(skip){
    var q = ST.q.replace(/\s+/g, '').toUpperCase(), from = NOW - PERIOD[ST.period];
    return LOG.filter(function(e){
      if (skip !== 'period' && e.at < from) return false;
      if (skip !== 'tab' && ST.k !== 'all' && !e.t[ST.k]) return false;
      if (skip !== 'type' && ST.type && e.type !== ST.type) return false;
      if (skip !== 'who' && ST.who && e.who !== ST.who) return false;
      return !q || hay(e).indexOf(q) >= 0;
    });
  }
  function list(){ return pool(); }
  function initials(n){ return (n || '?').split(/[\s.]+/).filter(Boolean).map(function(x){ return x[0]; }).join('').slice(0, 2).toUpperCase(); }
  function clock(at){ var d = new Date(at + (SHELL.tz() === 'IST' ? 330 * MIN : 0)); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); }
  function day(at){ var d = new Date(at + (SHELL.tz() === 'IST' ? 330 * MIN : 0)), t = new Date(NOW + (SHELL.tz() === 'IST' ? 330 * MIN : 0));
    var dd = Math.round((Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()) - Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())) / 864e5);
    return dd === 0 ? 'Today' : dd === 1 ? 'Yesterday' : d.getUTCDate() + ' ' + ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getUTCMonth()]; }


  /* ── render — the ULD Registry layout: one panel (header · tabs · search +
     filters · table · pager) and the inspector docked on the right only
     while an entry is selected ────────────────────────────────────────── */
  var PAGE_N = 50;
  var GEAR = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></svg>';
  var LOCK = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>';
  function render(){
    var D = LOG.filter(function(e){ return e.at >= NOW - 24 * HR; }), L = list();
    var people = {}; D.forEach(function(e){ if (e.who && e.who !== 'System' && e.who !== 'Vision') people[e.who] = 1; });
    if (ST.sel && !L.some(function(e){ return e.id === ST.sel; })) ST.sel = null;
    var B = pool('tab'), pp = pool('period');   /* tab and period counts follow the other filters and the search, like the Registry */
    var tab = function(k, label, cls){ var on = ST.k === k, n = B.filter(function(e){ return k === 'all' || e.t[k]; }).length;
      return '<button type="button" role="tab" class="rtab' + (on ? ' on' : '') + (cls && n ? ' ' + cls : '') + '" data-k="' + k + '" aria-selected="' + on + '">' + label + '<span class="n">' + R.num(n) + '</span></button>'; };
    /* dropdown counts follow the other filters, like the Registry */
    var pt = pool('type'), pw = pool('who');
    var tOpts = Object.keys(TYPES).map(function(k){ return [k, TYPES[k].label, pt.filter(function(e){ return e.type === k; }).length]; }).filter(function(o){ return o[2] || ST.type === o[0]; });
    var wc = {}; pw.forEach(function(e){ wc[e.who] = (wc[e.who] || 0) + 1; });
    var wOpts = Object.keys(wc).sort(function(x, y){ return wc[y] - wc[x]; }); if (ST.who && !wc[ST.who]) wOpts.unshift(ST.who);
    var nf = (ST.type ? 1 : 0) + (ST.who ? 1 : 0) + (ST.period !== '24h' ? 1 : 0);
    $('ov').innerHTML = '<header><h2 id="h-ov">Audit Trail</h2><span class="hint">' + R.num(D.length) + ' changes in 24 h · ' + Object.keys(people).length + ' people · read-only</span><span class="sp"></span>' +
        '<button type="button" class="abtn" data-x="csv">Export CSV</button></header>' +
      '<div class="pbody reg-body">' +
        '<div class="rtabs" role="tablist" aria-label="What changed">' + tab('all', 'All changes') + tab('sensitive', 'Overrides & waivers', 'p1') + tab('decided', 'Approvals decided') +
          tab('where', 'Location & custody') + tab('maint', 'Serviceability & repair') + '</div>' +
        '<div class="rbar">' +
          '<label class="bigsearch" title="Search by ULD, record ID, person or reason"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>' +
            '<input id="lg-q" type="search" placeholder="Search ULD, record ID, person or reason" autocomplete="off" aria-label="Search the log" value="' + R.esc(ST.q) + '"></label>' +
          '<div class="rfil">' +
            '<label class="rf' + (ST.type ? ' on' : '') + '"><span class="sr">Record</span><select id="lg-type" aria-label="Record"><option value="">Record: all</option>' + tOpts.map(function(o){ return '<option value="' + o[0] + '"' + (ST.type === o[0] ? ' selected' : '') + '>' + o[1] + ' (' + o[2] + ')</option>'; }).join('') + '</select></label>' +
            '<label class="rf' + (ST.who ? ' on' : '') + '"><span class="sr">Person</span><select id="lg-who" aria-label="Person"><option value="">Person: all</option>' + wOpts.map(function(w){ return '<option value="' + R.esc(w) + '"' + (ST.who === w ? ' selected' : '') + '>' + R.esc(w) + ' (' + (wc[w] || 0) + ')</option>'; }).join('') + '</select></label>' +
            '<label class="rf' + (ST.period !== '24h' ? ' on' : '') + '"><span class="sr">Period</span><select id="lg-period" aria-label="Period">' + [['1h', 'Last hour'], ['24h', 'Last 24 h'], ['7d', 'Last 7 days'], ['all', 'All time']].map(function(v){
              return '<option value="' + v[0] + '"' + (ST.period === v[0] ? ' selected' : '') + '>Period: ' + v[1] + ' (' + pp.filter(function(e){ return e.at >= NOW - PERIOD[v[0]]; }).length + ')</option>'; }).join('') + '</select></label>' +
            (nf || ST.q || ST.k !== 'all' ? '<button class="rclear" type="button" data-x="clear">Clear all</button>' : '') +
          '</div></div>' +
        '<div class="tblwrap" id="tblwrap">' + table(L) + '</div>' +
        '<div class="pager" id="pager">' + pager(L.length) + '</div>' +
      '</div>';
    panel();
  }
  function table(L){
    if (!L.length) return '<div class="nores"><h3>No entries</h3><p>Nothing matches these filters.</p><button class="abtn" type="button" data-x="clear">Clear all filters</button></div>';
    var pages = Math.max(1, Math.ceil(L.length / PAGE_N)); if (ST.page >= pages) ST.page = pages - 1;
    var R0 = L.slice(ST.page * PAGE_N, ST.page * PAGE_N + PAGE_N);
    return '<table class="tbl reg-tbl lg-tbl"><thead><tr><th>When</th><th>Who</th><th>Record</th><th>What changed</th><th>Reason</th></tr></thead><tbody>' +
      R0.map(function(e){
        var T = TYPES[e.type], sys = e.who === 'System' || e.who === 'Vision', chg = e.from != null && e.to != null && e.from !== e.to && e.from !== '—';
        return '<tr data-e="' + e.id + '" class="' + (e.id === ST.sel ? 'sel' : '') + (e.t.sensitive ? ' sens' : '') + '">' +
          '<td><span class="ow">' + clock(e.at) + '</span><span class="sub">' + day(e.at) + ' · ' + R.ago((NOW - e.at) / MIN) + '</span></td>' +
          '<td><span class="lw"><i class="lav' + (sys ? ' sys' : '') + '" aria-hidden="true">' + (sys ? GEAR : initials(e.who)) + '</i><span>' + R.esc(e.who) + '<span class="sub">' + (sys ? 'rule' : 'person') + '</span></span></span></td>' +
          '<td><span class="lo"><i class="dot c-' + T.ck + '"></i><b>' + R.esc(e.label) + '</b></span><span class="sub">' + T.label + (e.t.sensitive ? ' · <b class="p1">override / waiver</b>' : '') + '</span></td>' +
          '<td>' + R.esc(e.action) + (chg ? '<span class="sub">' + R.esc(e.from) + ' → <b>' + R.esc(e.to) + '</b></span>' : '') + '</td>' +
          '<td class="lr">' + (e.reason ? R.esc(e.reason) : '<span class="mute">—</span>') + (e.note ? '<span class="sub">“' + R.esc(e.note) + '”</span>' : '') + '</td></tr>';
      }).join('') + '</tbody></table>';
  }
  function pager(n){
    if (n <= PAGE_N) return '<span>' + R.num(n) + ' entr' + (n === 1 ? 'y' : 'ies') + ' · newest first</span>';
    var pages = Math.ceil(n / PAGE_N), a = ST.page * PAGE_N + 1, b = Math.min(n, a + PAGE_N - 1);
    return '<span>' + a + '–' + b + ' of ' + R.num(n) + ' · newest first</span><span class="sp"></span>' +
      '<button class="qnav" type="button" data-pg="-1" aria-label="Previous page"' + (ST.page ? '' : ' disabled') + '>‹</button>' +
      '<span class="mono">' + (ST.page + 1) + ' / ' + pages + '</span>' +
      '<button class="qnav" type="button" data-pg="1" aria-label="Next page"' + (ST.page < pages - 1 ? '' : ' disabled') + '>›</button>';
  }

  /* the record label: its ID in mono; a name after it on its own line in the UI face (a ULD ID stays mono) */
  function idLine(l){
    var i = l.indexOf(' · '); if (i < 0) return R.esc(l);
    var rest = l.slice(i + 3), uldLike = /^[A-Z]{3}\W?\d{4,5}\W?[A-Z0-9]{2}$/.test(rest);
    return R.esc(l.slice(0, i)) + '<span class="iid-n' + (uldLike ? ' m' : '') + '">' + R.esc(rest) + '</span>';
  }
  /* the inspector — same parts as the Registry's: header with a coloured edge,
     chips, a verdict line, sections of label / value rows, actions pinned below */
  function panel(){
    var e = ST.sel && LOG.filter(function(x){ return x.id === ST.sel; })[0], box = $('lg-det');
    $('lgreg').classList.toggle('with-insp', !!e);
    box.hidden = !e; if (!e){ box.innerHTML = ''; return; }
    var T = TYPES[e.type], link = !e.gone && (e.link || href(e.type, e.obj)), sys = e.who === 'System' || e.who === 'Vision';
    var st = e.t.sensitive ? 'no' : sys ? 'busy' : 'ok';
    var ul = (e.type === 'insp' || e.type === 'recon') && M.ulds.some(function(u){ return u.id === e.obj; }) ? e.obj : null;
    var same = LOG.filter(function(x){ return x.obj === e.obj && x.id !== e.id; }).slice(0, 5);
    var row = function(k, v, sub){ return '<div class="ir"><span class="ik">' + k + '</span><span class="iv">' + v + (sub ? '<i>' + sub + '</i>' : '') + '</span></div>'; };
    box.innerHTML = '<header class="ih v-' + st + '"><div><div class="iid">' + idLine(e.label) + '</div><div class="isub">' + T.label + ' · ' + R.esc(e.action) + '</div></div>' +
        '<button class="xbtn" type="button" data-x="close" aria-label="Close" title="Close · Esc"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></header>' +
      '<div class="ibody">' +
        '<div class="ichips"><span class="vtag cchip c-' + T.ck + '">' + T.label + '</span>' + (e.t.sensitive ? '<span class="vtag cchip c-damage">Override / waiver</span>' : '') + (sys ? '<span class="vtag cchip c-other">Rule</span>' : '') + '</div>' +
        '<div class="iverdict ' + st + '"><i class="vi">' + (st === 'no' ? '!' : st === 'busy' ? '•' : '✓') + '</i><div><b>' + (e.from != null && e.to != null && e.from !== '—' ? R.esc(e.from) + ' → ' + R.esc(e.to) : R.esc(e.to || e.action)) + '</b><span>' + (e.reason ? R.esc(e.reason) : 'no reason needed for this step') + '</span></div></div>' +
        '<section class="isec"><h4>Change</h4>' + row('Action', R.esc(e.action)) + (e.from != null ? row('Before', R.esc(e.from || '—')) : '') + (e.to != null ? row('After', '<b>' + R.esc(e.to || '—') + '</b>') : '') + '</section>' +
        '<section class="isec"><h4>Who and when</h4>' + row('Who', R.esc(e.who), sys ? 'system rule' : '') + row('When', clock(e.at) + ' ' + SHELL.tz(), day(e.at) + ' · ' + R.ago((NOW - e.at) / MIN)) + row('Entry', '<span class="mono">' + e.id + '</span>') + '</section>' +
        '<section class="isec"><h4>Why</h4>' + row('Reason', e.reason ? R.esc(e.reason) : '<span class="mute">—</span>') + (e.note ? row('Note', '“' + R.esc(e.note) + '”') : '') + '</section>' +
        (same.length ? '<section class="isec"><h4>Same record</h4><ol class="iev">' + same.map(function(x){ return '<li><span class="t">' + R.ago((NOW - x.at) / MIN) + '</span><span class="x">' + R.esc(x.action) + ' · ' + R.esc(x.who) + '</span></li>'; }).join('') + '</ol></section>' : '') +
        '<p class="mute ilock">' + LOCK + ' Can’t be edited or deleted — corrections are new entries.</p>' +
      '</div>' +
      '<div class="iacts">' + (link ? '<a class="abtn prim" href="' + link + '">Open ' + (e.type === 'uld' ? 'ULD 360°' : T.label.toLowerCase()) + ' →</a>' : '') +
        '<div class="irow">' + (ul ? '<a class="abtn" href="uld-detail.html?id=' + encodeURIComponent(ul) + '">ULD 360° →</a>' : '') + '<button class="abtn" type="button" data-x="same" data-o="' + R.esc(e.obj) + '">All entries for this record</button></div></div>';
  }
  function select(id){
    ST.sel = id;
    $('tblwrap').querySelectorAll('tr.sel').forEach(function(x){ x.classList.remove('sel'); });
    var r = id && $('tblwrap').querySelector('tr[data-e="' + id + '"]'); if (r){ r.classList.add('sel'); r.scrollIntoView({ block:'nearest' }); }
    panel();
  }

  /* ── actions ────────────────────────────────────────────────────── */
  function csv(){
    var L = list(), q = function(v){ v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var H = ['Entry', 'Time (UTC)', 'Who', 'Record type', 'Record', 'Action', 'Before', 'After', 'Reason', 'Note'];
    var body = L.map(function(e){ return [e.id, new Date(e.at).toISOString(), e.who, TYPES[e.type].label, e.label, e.action, e.from, e.to, e.reason, e.note].map(q).join(','); });
    var blob = new Blob(['﻿' + H.join(',') + '\n' + body.join('\n')], { type:'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'audit-trail-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 500);
    UI.toast('Exported', L.length + ' entries · ' + a.download);
  }
  $('lgreg').addEventListener('click', function(e){
    var k = e.target.closest('button[data-k]'); if (k){ ST.k = ST.k === k.dataset.k && k.dataset.k !== 'all' ? 'all' : k.dataset.k; ST.page = 0; return render(); }
    var pg = e.target.closest('[data-pg]'); if (pg && !pg.disabled){ ST.page += +pg.dataset.pg; $('tblwrap').innerHTML = table(list()); $('pager').innerHTML = pager(list().length); $('tblwrap').scrollTop = 0; return; }
    var r = e.target.closest('tr[data-e]'); if (r) return select(r.dataset.e);
    var x = e.target.closest('[data-x]'); if (!x) return;
    if (x.dataset.x === 'csv') return csv();
    if (x.dataset.x === 'close') return select(null);
    if (x.dataset.x === 'clear'){ ST.k = 'all'; ST.type = ''; ST.who = ''; ST.q = ''; ST.period = '24h'; ST.page = 0; return render(); }
    if (x.dataset.x === 'same'){ ST.q = x.dataset.o; ST.k = 'all'; ST.type = ''; ST.who = ''; ST.period = 'all'; ST.page = 0; return render(); }
  });
  $('lgreg').addEventListener('change', function(e){
    if (e.target.id === 'lg-type'){ ST.type = e.target.value; ST.page = 0; render(); }
    if (e.target.id === 'lg-who'){ ST.who = e.target.value; ST.page = 0; render(); }
    if (e.target.id === 'lg-period'){ ST.period = e.target.value; ST.page = 0; render(); }
  });
  $('lgreg').addEventListener('input', function(e){
    if (e.target.id !== 'lg-q') return;
    ST.q = e.target.value; ST.page = 0; var L = list();
    if (ST.sel && !L.some(function(x){ return x.id === ST.sel; })) ST.sel = null;
    $('tblwrap').innerHTML = table(L); $('pager').innerHTML = pager(L.length); panel();
    clearTimeout(ST.qt); ST.qt = setTimeout(function(){ var f = $('lg-q'), pos = f.selectionStart; render(); var g = $('lg-q'); g.focus(); g.setSelectionRange(pos, pos); }, 450);   /* refresh tab and dropdown counts after typing */
  });
  document.addEventListener('keydown', function(e){
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey || $('modal')) return;
    if (e.key === 'Escape' && ST.sel) return select(null);
    if (e.key !== 'j' && e.key !== 'k' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    var L = list().slice(ST.page * PAGE_N, ST.page * PAGE_N + PAGE_N), i = L.findIndex(function(x){ return x.id === ST.sel; }), d = e.key === 'j' || e.key === 'ArrowDown' ? 1 : -1;
    var n = i < 0 ? L[0] : L[Math.max(0, Math.min(L.length - 1, i + d))];
    if (n){ e.preventDefault(); select(n.id); }
  });

  /* deep links: ?q=AKE12345EK · ?uld=AKE12345EK · ?type=wo · ?who=R. Menon · ?period=7d · ?tab=sensitive (unknown values are ignored) */
  if (!ST.q && P.get('uld')) ST.q = P.get('uld');
  if (TYPES[P.get('type')]) ST.type = P.get('type');
  if (P.get('who')) ST.who = P.get('who');
  if (PERIOD[P.get('period')]) ST.period = P.get('period');
  if (ST.q && !PERIOD[P.get('period')]) ST.period = 'all';
  if (['sensitive', 'decided', 'where', 'maint'].indexOf(P.get('tab')) >= 0) ST.k = P.get('tab');
  render();
})();
