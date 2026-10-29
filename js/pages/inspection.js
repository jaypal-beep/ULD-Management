/* Inspections — the inspector's screen. Worklist (left) → checklist for the
   ULD type with the component diagram (centre) → the outcome (right).
   The outcome is suggested from the answers but the inspector decides;
   going against the suggestion, or against the AI, needs a reason.
     · Return to service: Passed (ready to release) / Failed (back to repair) — BR-010
     · Everything else:   Serviceable / Quarantine + work order — BR-004, AC-010, AC-011
   FR-050–057 · BR-004, BR-005, BR-010 · AC-009–011, AC-013 */
(function(){
  var M = window.MOCK, $ = function(id){ return document.getElementById(id); };
  var P = new URLSearchParams(location.search);
  var ST = { mode:'list', kind:'all', sel:null, ans:{}, out:null, signed:false, focus:null, auto:true, done:[] };
  var GUESS = { 'base rail':'Dent', door:'Tear', 'side panel':'Hole / puncture', roof:'Dent', net:'Tear' };
  /* why the unit is on the list — one colour each, as everywhere else */
  var KIND = {
    rts:      { label:'Return to service', chip:'Return to service', ck:'rts', title:'Return-to-service inspection', q:'Did the repair pass?' },
    ai:       { label:'AI damage candidate', chip:'✦ AI damage', ck:'ai', title:'Check the AI damage candidate', q:'Is there real damage?' },
    req:      { label:'Requested', chip:'Requested', ck:'req', title:'Requested inspection', q:'Can this unit stay in service?' },
    periodic: { label:'Periodic check', chip:'Periodic', ck:'per', title:'Periodic serviceability check', q:'Can this unit stay in service?' }
  };
  var ORDER = ['rts', 'ai', 'req', 'periodic'];
  var KIC = {
    rts:'<path d="M14.7 6.3a4 4 0 00-5.4 5.4L3.5 17.5a1.8 1.8 0 002.5 2.5l5.8-5.8a4 4 0 005.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
    ai:'<path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    req:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    periodic:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M8.5 14.5l2 2 4-4"/>'
  };
  function kic(k, cls){ return '<span class="' + (cls || 'vrc-ic') + '" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' + (KIC[k] || KIC.req) + '</svg></span>'; }
  var IPIN = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.1 7-11.5a7 7 0 00-14 0C5 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
      IWO = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H6.5A1.5 1.5 0 005 4.5v15A1.5 1.5 0 006.5 21h11a1.5 1.5 0 001.5-1.5V8z"/><path d="M14 3v5h5M8.5 13h7M8.5 16.5h5"/></svg>',
      IURG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/></svg>';
  /* one queue card, the same as Vision Review: kind tile + ID · why it is here · where · when it is due */
  function card(i){
    var u = uld(i.uld), K = KIND[i.kind], due = late(i) ? 'p1' : i.cls === 'p2' ? 'p2' : '';
    return '<button type="button" class="iqc vrc c-' + K.ck + '" role="listitem" data-open="' + i.key + '">' +
      '<span class="vrc-top">' + kic(i.kind) + '<span class="vrc-id"><b>' + R.uldId(i.uld) + '</b><span>' + K.label + ' · ' + u.type + ' · ' + u.owner + '</span></span></span>' +
      '<span class="vrc-what"><span class="vrc-note" title="' + R.esc(i.why) + '">' + R.esc(i.why) + '</span>' +
        '<span class="vrc-meta"><span>' + IPIN + R.esc(R.zoneName(u.zone)) + '</span>' + (i.wo ? '<span>' + IWO + i.wo + '</span>' : '') + '</span></span>' +
      (i.urgent && i.urgency ? '<span class="vrc-urg">' + IURG + '<span>' + R.esc(i.urgency) + '</span></span>' : '') +
      '<span class="vrc-foot"><span class="vrc-due ' + due + '">' + R.esc(i.dueLabel) + '</span><span class="go">Inspect <i>→</i></span></span></button>';
  }
  function uld(id){ return M.ulds.filter(function(u){ return u.id === id; })[0]; }

  function items(){ return WSH.worklist(); }
  function list(){ return items().filter(function(i){ return ST.kind === 'all' || i.kind === ST.kind; }); }
  function cur(){ return items().filter(function(i){ return i.key === ST.sel; })[0]; }
  function kindOf(k){ return KIND[k] ? k : 'all'; }   /* unknown ?kind= values fall back to everything */
  function listUrl(){ return location.pathname + (ST.kind !== 'all' ? '?kind=' + ST.kind : ''); }

  /* a fresh form for the selected item; AI candidates arrive pre-marked ✦ */
  function reset(it){
    ST.ans = {}; ST.out = null; ST.signed = false; ST.focus = null;
    if (!it) return;
    var u = uld(it.uld), L = WSH.checklist(u);
    if (it.kind === 'ai'){
      var comp = (VIS_PART(it.part)), k = WSH.itemFor(u, comp);
      ST.ans[k] = { res:null, sugg:true, type:GUESS[Object.keys(GUESS).filter(function(g){ return it.part.indexOf(g) >= 0; })[0]] || 'Dent', size:'' };
      ST.focus = k;
    } else ST.focus = it.kind === 'rts' ? WSH.itemFor(u, WSH.byId(it.wo).comp) : L[0].k;
  }
  function VIS_PART(part){
    var P2 = [['base rail', 'Base / rails'], ['door', 'Door / curtain'], ['side panel', 'Side panel'], ['roof', 'Roof'], ['net', 'Net / straps']];
    return (P2.filter(function(p){ return part.indexOf(p[0]) >= 0; })[0] || [0, 'Side panel'])[1];
  }

  /* ── what the answers say ───────────────────────────────────────── */
  function state(it){
    var u = uld(it.uld), L = WSH.checklist(u), open = 0, measure = 0, defs = [], beyond = [], pass = 0, na = 0;
    L.forEach(function(i){
      var a = ST.ans[i.k];
      if (!a || !a.res){ open++; return; }
      if (a.res === 'pass') pass++;
      if (a.res === 'na') na++;
      if (a.res !== 'def') return;
      var w = WSH.within(i, a);
      if (!a.type || w === null){ measure++; return; }
      defs.push({ i:i, a:a, within:w }); if (!w) beyond.push(i);
    });
    var rts = it.kind === 'rts', ready = !open && !measure;
    var sugg = !ready ? null : rts ? (beyond.length ? 'fail' : 'pass') : (beyond.length ? 'quarantine' : 'serviceable');
    return { u:u, L:L, open:open, measure:measure, defs:defs, beyond:beyond, pass:pass, na:na, ready:ready, sugg:sugg, rts:rts };
  }
  function outcomes(it, S){
    var b = S.beyond.length;
    return S.rts ? [
      { k:'pass', t:'Passed — ready to release', d:'The workshop can release it to service', dis:b ? 'A defect is still beyond limits' : null },
      { k:'fail', t:'Failed — back to repair', d:'Work order returns to In repair', danger:true }
    ] : [
      { k:'serviceable', t:'Serviceable', d:S.defs.length ? S.defs.length + ' defect(s) within limits recorded' : it.kind === 'ai' ? 'AI detection closed as no damage' : 'Stays in service', dis:b ? 'A defect is beyond allowable limits' : null },
      { k:'quarantine', t:'Quarantine + open work order', d:'Locked out of allocation' + (S.u.flight ? ', removed from ' + S.u.flight : '') + ' · the workshop gets a work order', danger:true }
    ];
  }
  /* each check's state: open · pass · na · within · beyond · measure · sugg */
  function stOf(i){
    var a = ST.ans[i.k]; if (!a) return 'open';
    if (a.sugg && !a.res) return 'sugg';
    if (!a.res) return 'open';
    if (a.res !== 'def') return a.res;
    var w = WSH.within(i, a); return w === false ? 'beyond' : w ? 'within' : 'measure';
  }

  /* ── step 1 · overview: what is waiting, nothing opened yet ─────── */
  function late(i){ return i.cls === 'p1' || i.due < 0 || /overdue/i.test(i.dueLabel); }
  function renderOverview(){
    var all = items(), L = list(), first = L[0];
    var tile = function(k, label, G, ck){
      var od = G.filter(late).length, nx = G[0];
      return '<button type="button" class="itile' + (ck ? ' c-' + ck : ' all') + (ST.kind === k ? ' on' : '') + '" data-kind="' + k + '" aria-pressed="' + (ST.kind === k) + '">' +
        '<span class="tl">' + label + '</span><b>' + G.length + '</b>' +
        '<span class="ts' + (od ? ' p1' : '') + '">' + (!G.length ? 'Nothing waiting' : od ? od + ' overdue' : 'Next: ' + R.esc(nx.dueLabel)) + '</span></button>';
    };
    $('ov').innerHTML = '<header class="iov-h"><div><h2 id="h-ov">Inspections</h2><p class="vq-sub">Check the unit in person, then record whether it can fly</p></div>' +
        (first ? '<button type="button" class="abtn prim istart" data-open="' + first.key + '" title="' + R.esc(String(R.uldId(first.uld) + ' · ' + KIND[first.kind].label).replace(/<[^>]+>/g, '')) + '"><span>Start next inspection →</span></button>' : '') + '</header>' +
      '<div class="iov-k">' + tile('all', 'To inspect', all) + ORDER.map(function(k){ return tile(k, KIND[k].label, all.filter(function(i){ return i.kind === k; }), KIND[k].ck); }).join('') + '</div>' +
      '<div class="iov-bar"><span><b>' + L.length + '</b> ' + (ST.kind === 'all' ? 'units' : KIND[ST.kind].label.toLowerCase()) + ' · most urgent first</span>' +
        (ST.kind !== 'all' ? '<button type="button" class="lnk" data-kind="all">Show all</button>' : '') + '</div>' +
      '<div class="iov-t">' + (L.length ? '<div class="icards vrcards" role="list">' +
        L.map(function(i){ return card(i);
        }).join('') + '</div>' :
        '<div class="iq-empty big"><b>Worklist clear</b><span>No ' + (ST.kind === 'all' ? '' : KIND[ST.kind].label.toLowerCase() + ' ') + 'inspections waiting.</span></div>') + '</div>' +
      (ST.done.length ? '<details class="vq-done"><summary>Recorded this session · <b>' + ST.done.length + '</b></summary>' +
        ST.done.slice().reverse().map(function(d){ return '<div><span class="mono">' + R.uldId(d.uld) + '</span><span>' + R.esc(d.what) + '</span>' + (d.wo ? '<a href="workshop.html?wo=' + d.wo + '">' + d.wo + ' →</a>' : '') + '</div>'; }).join('') + '</details>' : '');
  }
  function open(key){
    ST.sel = key; ST.mode = 'insp'; reset(cur());
    var it = cur(); if (!it) return back();
    if (ST.kind !== 'all' && it.kind !== ST.kind) ST.kind = 'all';   /* deep link to a unit outside the filter: step through everything */
    UI.hist('?' + (it.kind === 'rts' ? 'wo=' + it.wo : 'uld=' + it.uld) + (ST.kind !== 'all' ? '&kind=' + ST.kind : ''), 1);
    render(); window.scrollTo(0, 0);
  }
  function back(){
    if (UI.histBack()) return;   /* opened from the list: Back returns to it through history */
    ST.mode = 'list'; ST.sel = null;
    UI.hist(listUrl());
    render();
  }

  /* ── checklist + diagram ────────────────────────────────────────── */
  function trigger(it, u){
    var K = KIND[it.kind];
    if (it.kind === 'rts'){
      var w = WSH.byId(it.wo);
      return '<div class="iwhy c-' + K.ck + '"><div><span class="lbl">Why it’s here</span><p><b>Repaired ' + R.esc(w.defect.toLowerCase()) + '</b>' + (w.diag ? ' — ' + R.esc(w.diag.text.toLowerCase()) : '') + ' · by ' + R.esc(w.tech) + '.' +
        (w.rts && w.rts.result === 'Failed' ? ' <b class="p1">It failed its last return-to-service inspection.</b>' : '') + ' Release stays locked until this inspection passes.</p></div></div>';
    }
    if (it.kind === 'ai') return '<div class="iwhy c-' + K.ck + ' has-still"><div class="its">' + R.still({ id:u.id, pallet:u.cat === 'Pallet', conf:null, ai:it.conf, cam:'CAM-' + u.zone + '-04', caption:R.ago(it.since) }) + '</div>' +
      '<div><span class="lbl">Why it’s here</span><p><b>Vision flagged ' + R.esc(it.part) + ' · ' + it.conf + '%</b>. The suggested area is marked ✦ on the diagram — check it in person. The AI never changes serviceability by itself.</p>' +
      (it.urgent ? '<p class="urg">⏱ ' + R.esc(it.urgency) + '</p>' : '') + '</div></div>';
    if (it.kind === 'req') return '<div class="iwhy c-' + K.ck + '"><div><span class="lbl">Why it’s here</span><p><b>' + R.esc(it.why) + '</b> · requested ' + R.ago(it.since) + '</p></div></div>';
    return '<div class="iwhy c-' + K.ck + '"><div><span class="lbl">Why it’s here</span><p><b>' + R.esc(it.why) + '</b> · ' + R.esc(it.dueLabel) + '</p></div></div>';
  }
  function marks(S){
    var m = {};
    S.L.forEach(function(i){
      var s = stOf(i);
      if (s === 'pass' || s === 'na' || s === 'within' || s === 'beyond' || s === 'sugg') m[i.k] = s;
      else if (s === 'measure') m[i.k] = 'sugg';
    });
    return m;
  }
  var ICON = { pass:'✓', na:'–', within:'!', beyond:'!', measure:'?', sugg:'✦' };
  function row(it, S, i, n){
    var a = ST.ans[i.k] || {}, s = stOf(i);
    var rep = it.kind === 'rts' && WSH.itemFor(S.u, WSH.byId(it.wo).comp) === i.k;
    var verdict = { within:['p2', 'Within limits'], beyond:['p1', 'Beyond limits'], measure:['mute', i.lim && a.type && !/Crack|Missing|Illegible/.test(a.type) ? 'Measure it' : 'Choose the defect'], sugg:['gap', 'Confirm with Pass or Defect'] }[s];
    return '<div class="ick st-' + s + (ST.focus === i.k ? ' on' : '') + '" data-k="' + i.k + '">' +
      '<div class="ih"><span class="in">' + (ICON[s] || n) + '</span><div class="ib"><b>' + i.n + '</b>' + (a.sugg ? '<span class="wt gap">✦ AI suggested</span>' : '') + (rep ? '<span class="wt p2">Repaired</span>' : '') +
        '<span class="ia">Allowable: ' + R.esc(i.a) + '</span></div>' +
        '<span class="ians" role="group" aria-label="' + R.esc(i.n) + '">' + [['pass', '✓', 'Pass', 1], ['def', '✕', 'Defect', 2], ['na', '–', 'N/A', 3]].map(function(r){
          return '<button type="button" class="r-' + r[0] + '" data-res="' + r[0] + '" aria-pressed="' + (a.res === r[0]) + '" title="' + r[2] + ' · key ' + r[3] + '"><i>' + r[1] + '</i>' + r[2] + '</button>'; }).join('') + '</span></div>' +
      (a.res === 'def' || (a.sugg && !a.res) ? '<div class="idef">' +
        '<label><span>Defect</span><select data-f="type"><option value="">Choose…</option>' + WSH.DEFECTS.map(function(d){ return '<option' + (a.type === d ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select></label>' +
        '<label><span>Size (mm)</span><input data-f="size" type="number" min="0" step="1" inputmode="numeric" value="' + R.esc(a.size || '') + '" placeholder="' + (i.lim ? '≤ ' + i.lim : 'n/a') + '"' + (!i.lim || /Crack|Missing|Illegible/.test(a.type || '') ? ' disabled' : '') + '></label>' +
        '<button type="button" class="abtn sm iph' + (a.photo ? ' on' : '') + '" data-photo="1">' + (a.photo ? '✓ Photo added' : '+ Add photo') + '</button>' +
        (verdict ? '<span class="iv ' + verdict[0] + '">' + verdict[1] + '</span>' : '') +
      '</div>' : '') + '</div>';
  }
  function progress(S){
    var n = S.L.length - S.open;
    return '<div class="iprog"><div class="iprog-t"><span class="lbl">Checklist · ' + (S.u.cat === 'Pallet' ? 'pallet' : 'container') + '</span><span class="sp"></span><span><b>' + n + '</b> of ' + S.L.length + ' checked</span>' +
        (S.open ? '<button type="button" class="lnk" data-rest="1" title="Every unanswered check becomes Pass">Mark the rest as Pass</button>' : '') + '</div>' +
      '<div class="iprog-b">' + S.L.map(function(i){ return '<i class="s-' + stOf(i) + '"></i>'; }).join('') + '</div></div>';
  }
  function renderForm(){
    var it = cur();
    if (!it){ $('form').innerHTML = '<div class="iq-empty big"><b>Nothing to inspect</b><span>New requests, AI candidates and repaired units appear here.</span></div>'; return; }
    var S = state(it), u = S.u, K = KIND[it.kind], L = list(), pos = L.findIndex(function(x){ return x.key === it.key; });
    var spec = (M.typeSpec[u.type] || {}).contour;
    $('form').innerHTML = '<header class="ihd vrh">' +
        '<button type="button" class="iback" data-nav="back" aria-label="All inspections" title="All inspections · Esc"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>' +
        kic(it.kind, 'vrc-ic vrh-ic') + '<div class="ihd-m"><div class="ihd-1"><h2 id="h-f" class="ihd-id">' + R.uldLink(u.id) + '</h2><span class="vtag cchip c-' + K.ck + '">' + K.chip + '</span>' +
            R.serv(u.serv) + (u.maint !== 'None' ? R.sb(u.maint, R.maintCls[u.maint]) : '') + (u.flight ? '<span class="wt">On ' + u.flight + '</span>' : '') + '</div>' +
          '</div>' +
        '<div class="ihd-a">' + (it.wo ? '<a class="abtn" href="workshop.html?wo=' + it.wo + '">' + it.wo + '</a>' : '') + '<a class="abtn" href="uld-detail.html?id=' + u.id + '">Open ULD 360° →</a>' +
          '<span class="ipager"><button type="button" data-nav="prev" aria-label="Previous unit" title="Previous unit · K"' + (pos > 0 ? '' : ' disabled') + '>‹</button>' +
            '<span>' + (pos + 1) + ' <i>of</i> ' + L.length + '</span>' +
            '<button type="button" data-nav="next" aria-label="Next unit" title="Next unit · J"' + (pos < L.length - 1 ? '' : ' disabled') + '>›</button></span></div></header>' +
      '<div class="if-b"><div class="vr-strip vr-facts">' +
        '<div><span>Inspection</span><b>' + K.title + '</b><em>' + u.type + (spec ? ' · ' + R.esc(spec) : '') + '</em></div>' +
        '<div><span>Owner</span><b>' + u.owner + '</b><em>' + (u.cat === 'Pallet' ? 'pallet' : 'container') + '</em></div>' +
        '<div><span>Location</span><b>' + R.esc(R.zoneName(u.zone)) + '</b><em>' + (u.flight ? 'on ' + u.flight : 'not on a flight') + '</em></div>' +
        '<div><span>Due</span><b class="' + (late(it) ? 'p1' : it.cls === 'p2' ? 'p2' : '') + '">' + R.esc(it.dueLabel) + '</b><em>' + (it.wo ? 'work order ' + it.wo : K.label) + '</em></div></div>' +
        trigger(it, u) +
        '<div class="igrid"><div class="imap"><span class="lbl">Component diagram</span>' + WSH.diagram(u, marks(S), ST.focus) +
          '<div class="ilg"><span><i class="pass"></i>Pass</span><span><i class="within"></i>Within limits</span><span><i class="beyond"></i>Beyond limits</span><span><i class="sugg"></i>✦ AI suggested</span></div>' +
          '<p class="note">Click an area to jump to its check.</p></div>' +
          '<div class="icol">' + progress(S) + '<div class="ilist">' + S.L.map(function(i, n){ return row(it, S, i, n + 1); }).join('') + '</div></div></div>' +
      '</div>';
  }

  /* ── outcome ────────────────────────────────────────────────────── */
  function renderDec(){
    var it = cur();
    if (!it){ $('dec').innerHTML = ''; return; }
    var S = state(it), O = outcomes(it, S), K = KIND[it.kind];
    if (ST.out && O.some(function(o){ return o.k === ST.out && o.dis; })) ST.out = null;
    var pick = S.ready ? ST.out || S.sugg : null;
    var block = !S.ready ? (S.open ? S.open + ' check' + (S.open > 1 ? 's' : '') + ' still to answer' : 'Measure or classify ' + S.measure + ' defect' + (S.measure > 1 ? 's' : '')) : !pick ? 'Choose an outcome' : !ST.signed ? 'Tick that you inspected it in person' : null;
    var within = S.defs.filter(function(d){ return d.within; }).length;
    var nDone = S.L.length - S.open, OT = {}; O.forEach(function(o){ OT[o.k] = o.t; });
    var tone = !S.ready ? 'p2' : (pick || S.sugg) === 'quarantine' || (pick || S.sugg) === 'fail' ? 'p1' : 'ok';
    $('dec').innerHTML = '<header><h2>Outcome</h2><span class="whotag">' + K.label + '</span></header><div class="id-b">' +
      '<div class="istat ' + tone + '"><div class="istat-t"><span>Checked</span><b>' + nDone + ' / ' + S.L.length + '</b></div>' +
        '<div class="iprog-b">' + S.L.map(function(i){ return '<i class="s-' + stOf(i) + '"></i>'; }).join('') + '</div>' +
        '<span class="istat-n">' + (S.ready ? 'Suggested: <b>' + R.esc(OT[S.sugg] || S.sugg) + '</b>' : R.esc(S.open ? S.open + ' check' + (S.open > 1 ? 's' : '') + ' still to answer' : 'Measure or classify ' + S.measure + ' defect' + (S.measure > 1 ? 's' : ''))) + '</span></div>' +
      '<div class="vq-q">' + K.q + '</div>' +
      '<div class="itally">' + [['ok', S.pass, 'Passed'], ['p2', within, 'Within limits'], ['p1', S.beyond.length, 'Beyond limits'], ['mute', S.open + S.measure, 'To check']].map(function(x){
        return '<div class="' + x[0] + (x[1] ? '' : ' zero') + '"><b>' + x[1] + '</b><span>' + x[2] + '</span></div>'; }).join('') + '</div>' +
      '<div class="iouts"><span class="lbl">Your decision' + (S.ready ? '' : ' <em>· suggested once every check is answered</em>') + '</span>' + O.map(function(o){
        var on = pick === o.k;
        return '<button type="button" class="obtn' + (on ? ' on' : '') + (o.danger ? ' danger' : '') + '" data-out="' + o.k + '" aria-pressed="' + on + '"' + (o.dis || !S.ready ? ' disabled title="' + R.esc(o.dis || 'Answer every check first') + '"' : '') + '>' +
          '<i class="ro"></i><span class="ot"><b>' + o.t + '</b>' + (S.ready && S.sugg === o.k ? '<em class="spill">Suggested</em>' : '') + '</span><span class="od">' + R.esc(o.dis || o.d) + '</span></button>';
      }).join('') + '</div>' +
      (pick && pick !== S.sugg ? '<div class="warnbox">You chose differently from the suggestion — you will be asked for a reason.</div>' : '') +
      (it.kind === 'ai' && S.ready && !S.defs.length ? '<div class="warnbox">This rejects the AI detection — you will be asked for a reason, and the model gets it as feedback.</div>' : '') +
      (S.defs.length ? '<section class="isec"><h4>Defects recorded</h4><div class="idefs">' + S.defs.map(function(d){
        return '<div class="' + (d.within ? 'p2' : 'p1') + '"><span>' + R.esc(d.i.n) + ' · ' + R.esc(d.a.type.toLowerCase()) + (d.a.size ? ' ' + d.a.size + ' mm' : '') + (d.a.photo ? ' · photo' : '') + '</span><b>' + (d.within ? 'Within' : 'Beyond') + '</b></div>'; }).join('') + '</div></section>' : '') +
      history(S.u) + '</div>' +
      '<footer class="id-f">' +
        '<label class="isign' + (ST.signed ? ' on' : '') + '"><input type="checkbox" id="i-sign"' + (ST.signed ? ' checked' : '') + '><span>I inspected this unit in person<i>Signed as ' + SESSION.user + ' · ' + new Date().toTimeString().slice(0, 5) + '</i></span></label>' +
        '<button type="button" class="abtn ' + (pick === 'quarantine' || pick === 'fail' ? 'danger solid' : 'prim') + ' irec" id="i-rec"' + (block ? ' disabled' : '') + '>Record inspection</button>' +
        '<div class="ifoot"><span class="iwhy2' + (block ? '' : ' ok') + '">' + (block ? R.esc(block) : 'Ready — saved to the audit trail') + '</span>' +
        '<label class="auto"><input type="checkbox" id="i-auto"' + (ST.auto ? ' checked' : '') + '> Open next unit</label></div></footer>';
  }
  function history(u){
    var R2 = M.inspRecords.filter(function(r){ return r.uld === u.id; }).slice().reverse(), w = WSH.lastOf(u.id);
    return '<section class="isec ihist"><h4>This unit</h4>' + R2.map(function(r){ return '<div><span>' + r.id + ' · ' + r.outcome + '</span><i>' + R.ago((Date.now() - r.at) / 60000) + '</i></div>'; }).join('') +
      '<div><span>Last periodic check</span><i>' + M.uldMaster(u).lastInspDays + ' days ago</i></div>' +
      (w ? '<div><span>' + w.id + ' · ' + w.stage + '</span><a href="workshop.html?wo=' + w.id + '">Open →</a></div>' : '') + '</section>';
  }
  function render(){
    var ins = ST.mode === 'insp' && cur();
    if (ST.mode === 'insp' && !ins) ST.mode = 'list';
    $('ov').hidden = !!ins; $('ins').hidden = !ins;
    if (ins){ renderForm(); renderDec(); } else renderOverview();
  }

  /* ── record ─────────────────────────────────────────────────────── */
  function record(){
    var it = cur(), S = state(it), pick = ST.out || S.sugg;
    var go = function(reason, note){
      var r = WSH.record(it, ST.ans, pick, reason, note);
      M.save();
      ST.done.push({ uld:it.uld, what:r.t.replace('Inspection recorded · ', ''), wo:r.w ? r.w.id : null });
      UI.toast(r.t, r.m);
      var nx = ST.auto ? list().filter(function(i){ return i.key !== it.key; })[0] : null;
      if (nx) open(nx.key); else back();
    };
    var aiReject = it.kind === 'ai' && !S.defs.length && pick === 'serviceable';
    if (pick !== S.sugg || aiReject){
      return UI.reason({ title:(aiReject ? 'Reject the AI detection · ' : 'Override the suggestion · ') + R.uldId(it.uld), sub:aiReject ? 'Every check passed — the AI was wrong' : 'Suggested: ' + S.sugg + ' · chosen: ' + pick,
        from:aiReject ? '✦ AI damage suspected' : S.sugg, to:pick,
        reasons:aiReject ? ['False positive — no damage', 'Old, already repaired damage', 'Camera artefact (glare, rain, shadow)'] :
          pick === 'quarantine' ? ['Safety concern — needs the workshop', 'Damage hard to measure on the ramp', 'Owner manual is stricter than the default limit'] :
          ['Repair not to standard', 'Another defect found during the check'],
        confirm:'Record inspection', danger:pick === 'quarantine' || pick === 'fail', onConfirm:go });
    }
    go();
  }

  /* ── wiring ─────────────────────────────────────────────────────── */
  function setRes(k, res){
    var a = ST.ans[k] || {}; a.res = res; delete a.sugg; ST.ans[k] = a;
    if (res !== 'def'){ ST.focus = nextOpen(k) || k; }
    else ST.focus = k;
    renderForm(); renderDec();
    if (res === 'def'){ var s = document.querySelector('.ick[data-k="' + k + '"] select'); if (s && !a.type) s.focus(); }
  }
  function nextOpen(after){
    var L = WSH.checklist(uld(cur().uld)), i = L.findIndex(function(x){ return x.k === after; });
    for (var j = 1; j <= L.length; j++){ var x = L[(i + j) % L.length]; if (!ST.ans[x.k] || !ST.ans[x.k].res) return x.k; }
    return null;
  }
  function step(d){
    var L = list(), i = L.findIndex(function(x){ return x.key === ST.sel; }), n = L[Math.max(0, Math.min(L.length - 1, i + d))];
    if (n && n.key !== ST.sel) open(n.key);
  }
  $('ov').addEventListener('click', function(e){
    var k = e.target.closest('[data-kind]'); if (k){ ST.kind = ST.kind === k.dataset.kind ? 'all' : k.dataset.kind; UI.hist(listUrl()); return renderOverview(); }
    var o = e.target.closest('[data-open]'); if (o && !e.target.closest('a')) open(o.dataset.open);
  });
  $('form').addEventListener('click', function(e){
    var nv = e.target.closest('[data-nav]');
    if (nv) return nv.dataset.nav === 'back' ? back() : step(nv.dataset.nav === 'next' ? 1 : -1);
    var r = e.target.closest('[data-res]'), row = e.target.closest('.ick'), area = e.target.closest('.dm-r');
    if (r && row) return setRes(row.dataset.k, r.dataset.res);
    if (e.target.closest('[data-photo]') && row){ var a = ST.ans[row.dataset.k]; a.photo = !a.photo; return renderForm(); }
    if (e.target.closest('[data-rest]')){
      WSH.checklist(uld(cur().uld)).forEach(function(i){ if (!ST.ans[i.k] || !ST.ans[i.k].res){ if (ST.ans[i.k] && ST.ans[i.k].sugg) return; ST.ans[i.k] = { res:'pass' }; } });
      ST.focus = nextOpen(ST.focus) || ST.focus; renderForm(); renderDec(); return;
    }
    if (area){ ST.focus = area.dataset.k; renderForm(); var el = document.querySelector('.ick[data-k="' + area.dataset.k + '"]'); if (el) el.scrollIntoView({ block:'nearest' }); return; }
    if (row && !e.target.closest('select,input,button') && ST.focus !== row.dataset.k){ ST.focus = row.dataset.k; renderForm(); }
  });
  $('form').addEventListener('change', function(e){
    var f = e.target.dataset.f, row = e.target.closest('.ick'); if (!f || !row || f === 'size') return;   /* size updates in place (input below), so a click after it isn't lost */
    var a = ST.ans[row.dataset.k] = ST.ans[row.dataset.k] || {};
    if (a.sugg && !a.res){ a.res = 'def'; delete a.sugg; }
    a[f] = e.target.value; if (f === 'type' && /Crack|Missing|Illegible/.test(a.type)) a.size = '';
    renderForm(); renderDec();
    if (f === 'type'){ var s = document.querySelector('.ick[data-k="' + row.dataset.k + '"] input[data-f="size"]'); if (s && !s.disabled) s.focus(); }
  });
  $('form').addEventListener('input', function(e){
    if (e.target.dataset.f !== 'size') return;
    var row = e.target.closest('.ick'), k = row.dataset.k, a = ST.ans[k]; a.size = e.target.value;
    if (a.sugg && !a.res){ a.res = 'def'; delete a.sugg; }
    /* repaint this row's state, the diagram and the progress bar without rebuilding the field being typed in */
    var it = cur(), S = state(it), i = S.L.filter(function(x){ return x.k === k; })[0], s = stOf(i), iv = row.querySelector('.iv');
    row.className = 'ick st-' + s + (ST.focus === k ? ' on' : '');
    row.querySelector('.in').textContent = ICON[s] || (S.L.indexOf(i) + 1);
    if (iv){ iv.className = 'iv ' + ({ within:'p2', beyond:'p1' }[s] || 'mute'); iv.textContent = s === 'within' ? 'Within limits' : s === 'beyond' ? 'Beyond limits' : 'Measure it'; }
    var map = document.querySelector('.imap .dmap'); if (map) map.outerHTML = WSH.diagram(S.u, marks(S), ST.focus);
    var pg = document.querySelector('.iprog'); if (pg) pg.outerHTML = progress(S);
    renderDec();
  });
  $('dec').addEventListener('click', function(e){
    var o = e.target.closest('[data-out]'); if (o && !o.disabled){ ST.out = o.dataset.out; return renderDec(); }
    if (e.target.closest('#i-rec') && !e.target.closest('#i-rec').disabled) return record();
  });
  $('dec').addEventListener('change', function(e){
    if (e.target.id === 'i-sign'){ ST.signed = e.target.checked; renderDec(); }
    if (e.target.id === 'i-auto') ST.auto = e.target.checked;
  });
  document.addEventListener('keydown', function(e){
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey || document.getElementById('modal')) return;
    if (ST.mode !== 'insp') return;
    if (e.key === 'Escape') return back();
    if (e.key === 'j' || e.key === 'k') return step(e.key === 'j' ? 1 : -1);
    if (/^[123]$/.test(e.key) && ST.focus && cur()) setRes(ST.focus, ['pass', 'def', 'na'][+e.key - 1]);
  });

  /* deep links: ?wo=WO-… (from the workshop) · ?uld=… (from the 360° or the dashboard) · ?kind=ai */
  ST.kind = kindOf(P.get('kind'));
  var L0 = items(), want = P.get('wo') ? 'rts:' + P.get('wo') : P.get('uld');
  var hit = want && L0.filter(function(i){ return i.key === want || i.uld === want; })[0];
  if (hit) open(hit.key); else render();
  /* browser Back / Forward inside the module */
  UI.onPop(function(Q){ ST.kind = kindOf(Q.get('kind')); var w = Q.get('wo') ? 'rts:' + Q.get('wo') : Q.get('uld'), h = w && items().filter(function(i){ return i.key === w || i.uld === w; })[0]; if (h) return open(h.key); back(); });
})();
