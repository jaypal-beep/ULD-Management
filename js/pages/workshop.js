/* Workshop — the repair pipeline from confirmed defect to return-to-service.
   Same two steps as Inspections and Vision Review:
     1. Overview — what is in the shop: one "Work on next order" action,
        count tiles that filter, work orders as cards (or the stage board).
        Nothing is open yet.
     2. One work order — header with back · ULD + stage · pager; the job on
        the left (stages, defect, diagnosis, cost, history), the next step
        and the release gate on the right.
   FR-073 · FR-64 · BR-010 · AC-011–013 · A2, A3, A23 */
(function(){
  var M = window.MOCK, $ = function(id){ return document.getElementById(id); };
  var P = new URLSearchParams(location.search);
  var ST = { mode:'list', f:'all', q:'', view:'cards', wo:null };

  var FILTERS = {
    all:      function(w){ return w.stage !== 'Released'; },
    over:     function(w){ return w.stage !== 'Released' && WSH.sla(w).over; },
    approval: function(w){ return w.stage === 'Awaiting approval'; },
    parts:    function(w){ return w.stage === 'Awaiting parts'; },
    rts:      function(w){ return w.stage === 'Awaiting RTS'; },
    released: function(w){ return w.stage === 'Released'; }
  };
  /* one colour per stage — chip and card edge */
  var SCK = { 'New':'loc', 'Diagnosed':'review', 'Awaiting parts':'per', 'Awaiting approval':'approval', 'In repair':'custody', 'Awaiting RTS':'rts', 'Released':'other' };
  function uld(id){ return M.ulds.filter(function(u){ return u.id === id; })[0] || { id:id, type:'—', owner:'—', zone:'—' }; }
  function recent(w){ return w.stage !== 'Released' || Date.now() - w.releasedAt <= 24 * 3600e3; }
  function order(a, b){
    if (a.stage === 'Released' || b.stage === 'Released') return (a.stage === 'Released' ? 1 : 0) - (b.stage === 'Released' ? 1 : 0) || b.releasedAt - a.releasedAt;
    var sa = WSH.sla(a), sb = WSH.sla(b);
    return (sb.over ? 1 : 0) - (sa.over ? 1 : 0) || sb.age - sa.age;
  }
  function fOf(f){ return FILTERS[f] ? f : 'all'; }   /* unknown ?f= values fall back to all open orders */
  function listUrl(){ return location.pathname + (ST.f !== 'all' ? '?f=' + ST.f : ''); }
  /* search: WO number, ULD ID, owner, type or defect — case, spaces and dashes ignored ("ake 12345", "wo 1234") */
  function norm(s){ return String(s || '').replace(/[^a-z0-9]/gi, '').toUpperCase(); }
  function match(w){ var q = norm(ST.q), u = uld(w.uld); return !q || norm(w.id + '|' + w.uld + '|' + u.owner + '|' + u.type + '|' + w.defect).indexOf(q) >= 0; }
  function visible(f){
    var fn = FILTERS[f || ST.f] || FILTERS.all;
    return M.workOrders.filter(function(w){ return recent(w) && fn(w) && match(w); }).sort(order);
  }
  var LABEL = { all:'open work orders', over:'over SLA', approval:'waiting on owner', parts:'waiting for parts', rts:'awaiting RTS', released:'closed in 24 h' };
  /* a written-off job closes like a release, but it is not back in service */
  function ck(w){ return w.writtenOff ? 'damage' : SCK[w.stage]; }
  function chip(w){ return '<span class="vtag cchip c-' + ck(w) + '">' + (w.writtenOff ? 'Written off' : w.stage === 'Awaiting approval' ? 'Owner approval' : w.stage) + '</span>'; }
  /* one icon per stage — the tile on the card and in the header */
  var SIC = {
    'New':'<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    'Diagnosed':'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h4"/>',
    'Awaiting parts':'<path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9"/>',
    'Awaiting approval':'<circle cx="10" cy="8" r="3.5"/><path d="M3.5 20c.6-3.4 3.2-5.5 6.5-5.5 1.3 0 2.5.3 3.5.9M15 18l2 2 4-4"/>',
    'In repair':'<path d="M14.7 6.3a4 4 0 00-5.4 5.4L3.5 17.5a1.8 1.8 0 002.5 2.5l5.8-5.8a4 4 0 005.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
    'Awaiting RTS':'<path d="M12 3l7.5 3v5.5c0 4.6-3.1 8.3-7.5 9.5-4.4-1.2-7.5-4.9-7.5-9.5V6z"/><path d="M8.8 12.2l2.3 2.3 4.2-4.4"/>',
    'Released':'<circle cx="12" cy="12" r="9"/><path d="M8 12.3l2.7 2.7L16 9.6"/>',
    off:'<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>'
  };
  function sic(w, cls){ return '<span class="' + (cls || 'vrc-ic') + '" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' + (w.writtenOff ? SIC.off : SIC[w.stage] || SIC['In repair']) + '</svg></span>'; }
  var INX = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>';
  function closedLabel(w){ return (w.writtenOff ? 'Written off ' : 'Released ') + R.ago((Date.now() - w.releasedAt) / 60000); }
  function nextLabel(w){ return WSH.next(w).label.replace('…', '').replace(' →', ''); }
  function tags(w){
    var t = [];
    if (w.found === 'Vision') t.push('<span class="wt gap">✦ Vision</span>');
    if (w.shop === 'External MRO') t.push('<span class="wt">External</span>');
    if (w.stage === 'Awaiting parts') t.push('<span class="wt">Parts ' + R.esc(w.partsEta || '') + '</span>');
    if (w.ber) t.push('<span class="wt p1">Beyond repair</span>');
    if (w.stage === 'Awaiting RTS') t.push(w.rts && w.rts.result === 'Passed' ? '<span class="wt ok">✓ RTS passed</span>' : '<span class="wt p2">' + R.LOCK + ' RTS inspection</span>');
    if (w.rts && w.rts.result === 'Failed' && w.stage === 'In repair') t.push('<span class="wt p1">RTS failed</span>');
    return t.join('');
  }

  /* ── step 1 · overview ──────────────────────────────────────────── */
  function renderOverview(){
    var open = WSH.open(), rel = WSH.releasedToday(), L = visible();
    var first = open.slice().sort(order).filter(function(w){ return WSH.next(w).k; })[0] || open.slice().sort(order)[0];
    var tat = rel.length ? Math.round(rel.reduce(function(a, w){ return a + WSH.ageH(w); }, 0) / rel.length) : 0;
    var n = function(k){ return M.workOrders.filter(function(w){ return recent(w) && FILTERS[k](w); }); };
    var over = n('over'), rts = n('rts'), ready = rts.filter(function(w){ return w.rts && w.rts.result === 'Passed'; });
    var T = [
      { k:'all', t:'Open work orders', G:open, s:open.filter(function(w){ return w.shop === 'External MRO'; }).length + ' at an external shop' },
      { k:'over', t:'Over repair SLA', G:over, ck:'damage', s:'open longer than ' + M.maint.slaH + ' h', red:over.length },
      { k:'approval', t:'Waiting on owner', G:n('approval'), ck:'approval', s:'cost above ' + WSH.inr(M.maint.threshold) },
      { k:'parts', t:'Waiting for parts', G:n('parts'), ck:'per', s:n('parts').length ? 'next delivery tomorrow 10:00' : 'nothing on order' },
      { k:'rts', t:'Awaiting RTS', G:rts, ck:'rts', s:ready.length + ' passed · ready to release' },
      { k:'released', t:'Closed 24 h', G:n('released'), ck:'other', s:rel.length + ' released' + (n('released').length > rel.length ? ' · ' + (n('released').length - rel.length) + ' written off' : '') + (rel.length ? ' · avg ' + tat + ' h' : '') }
    ];
    var label = LABEL[ST.f];
    $('ov').innerHTML = '<header class="iov-h"><div><h2 id="h-ov">Workshop</h2><p class="vq-sub">Repair confirmed damage and return units to service</p></div>' +
        (first ? '<button type="button" class="abtn prim istart" data-open="' + first.id + '" title="' + R.esc(String(first.id + ' · ' + R.uldId(first.uld) + ' · ' + R.esc(nextLabel(first))).replace(/<[^>]+>/g, '')) + '"><span>Work on next order →</span></button>' : '') + '</header>' +
      '<div class="iov-k">' + T.map(function(x){
        return '<button type="button" class="itile' + (x.ck ? ' c-' + x.ck : ' all') + (ST.f === x.k ? ' on' : '') + '" data-f="' + x.k + '" aria-pressed="' + (ST.f === x.k) + '">' +
          '<span class="tl">' + x.t + '</span><b>' + x.G.length + '</b><span class="ts' + (x.red ? ' p1' : '') + '">' + x.s + '</span></button>';
      }).join('') + '</div>' +
      '<div class="iov-bar"><span><b id="wb-n">' + L.length + '</b> ' + label + (ST.f === 'released' ? ' · latest first' : ' · over SLA first') + '</span>' +
        (ST.f !== 'all' ? '<button type="button" class="lnk" data-f="all">Show all</button>' : '') + '<span class="sp"></span>' +
        '<label class="wsrch"><input id="wb-q" type="search" placeholder="WO or ULD ID" aria-label="Find a work order or ULD" autocomplete="off" value="' + R.esc(ST.q) + '"></label>' +
        '<span class="seg sm" role="group" aria-label="View">' + [['cards', 'Cards'], ['board', 'Board']].map(function(v){
          return '<button type="button" class="fbtn" data-view="' + v[0] + '" aria-pressed="' + (ST.view === v[0]) + '">' + v[1] + '</button>'; }).join('') + '</span></div>' +
      '<div class="iov-t' + (ST.view === 'board' ? ' is-board' : '') + '" id="wbody">' + body() + '</div>';
  }
  /* the board always shows its Released column, so the flow reads end to end */
  function body(){
    if (ST.view !== 'board') return cards(visible());
    var L = visible();
    if (ST.f === 'all') L = L.concat(visible('released'));
    return board(L);
  }
  function cards(L){
    if (!L.length){
      /* say where the matches are instead of a dead end */
      var alt = ST.q ? Object.keys(FILTERS).filter(function(k){ return k !== ST.f && k !== 'all' && visible(k).length; }).slice(0, 2) : [];
      var out = alt.map(function(k){ return '<button type="button" class="lnk" data-f="' + k + '">' + visible(k).length + ' ' + LABEL[k] + ' →</button>'; })
        .concat(ST.q ? ['<button type="button" class="lnk" data-clear="1">Clear search</button>'] : [], ST.f !== 'all' ? ['<button type="button" class="lnk" data-f="all">Show all open work orders</button>'] : []);
      return '<div class="iq-empty big"><b' + (ST.q ? ' class="none">No work order matches “' + R.esc(ST.q) + '”' : '>' + (ST.f === 'all' ? 'No open work orders' : 'Nothing ' + LABEL[ST.f])) + '</b><span>' +
        (ST.q ? (ST.f !== 'all' ? 'Looked in ' + LABEL[ST.f] + ' only. ' : '') + 'Search looks at the WO number, ULD ID, owner, type and defect.' : 'No work orders are in this group right now.') + '</span>' + (out.length ? '<span>' + out.join(' · ') + '</span>' : '') + '</div>';
    }
    return '<div class="icards vrcards" role="list">' + L.map(function(w){
      var u = uld(w.uld), s = WSH.sla(w), rel = w.stage === 'Released', nx = WSH.next(w), t = rel ? 'ok' : s.cls || 'ok';
      return '<button type="button" class="iqc vrc woq c-' + ck(w) + '" role="listitem" data-open="' + w.id + '">' +
        '<span class="vrc-top">' + sic(w) + '<span class="vrc-id"><b>' + R.uldId(u.id) + '</b><span>' + w.id + ' · ' + u.type + ' · ' + u.owner + '</span></span></span>' +
        '<span class="vrc-what"><span class="vrc-note" title="' + R.esc(w.defect) + '">' + R.esc(w.defect) + '</span>' +
          '<span class="vrc-meta"><span class="wnx' + (rel ? ' done' : '') + '">' + INX + (rel ? closedLabel(w) : (nx.k ? 'Next: ' : '') + R.esc(nextLabel(w))) + '</span></span></span>' +
        '<span class="vrc-cf"><span class="k">' + (rel ? 'Turnaround' : 'Open for · SLA ' + M.maint.slaH + ' h') + '</span><b class="' + t + '">' + R.dur(s.age) + (!rel && s.over ? ' · over' : '') + '</b>' +
          (rel ? '' : '<span class="vrc-bar" aria-hidden="true"><i class="' + t + '" style="width:' + Math.min(100, Math.round(s.pct * 100)) + '%"></i></span>') + '</span>' +
        (tags(w) ? '<span class="wtags">' + tags(w) + '</span>' : '') +
        '<span class="vrc-foot"><span>' + chip(w) + '</span><span class="go">Open <i>→</i></span></span></button>';
    }).join('') + '</div>';
  }
  function board(L){
    return '<div class="board">' + WSH.COLS.map(function(c){
      var C = L.filter(function(w){ return c.stages.indexOf(w.stage) >= 0; });
      return '<section class="wcol" aria-label="' + (c.label || c.k) + '"><header title="' + R.esc(c.t) + '"><b>' + (c.label || c.k) + '</b><span class="n">' + C.length + '</span></header>' +
        '<div class="wcards">' + (C.length ? C.map(function(w){
          var u = uld(w.uld), s = WSH.sla(w), rel = w.stage === 'Released';
          return '<button type="button" class="woc c-' + ck(w) + (!rel && s.over ? ' over' : '') + '" data-open="' + w.id + '">' +
            '<span class="w1"><b>' + R.uldId(u.id) + '</b><span class="wage ' + (rel ? 'ok' : s.cls) + '">' + (rel ? 'TAT ' : '') + R.dur(s.age) + '</span></span>' +
            '<span class="w2">' + w.id + ' <i>' + u.type + ' · ' + u.owner + '</i></span>' +
            '<span class="w3">' + R.esc(w.defect) + '</span>' +
            (rel ? '' : '<span class="wbar ' + s.cls + '"><i style="width:' + Math.round(s.pct * 100) + '%"></i></span>') +
            (tags(w) ? '<span class="w4">' + tags(w) + '</span>' : '') +
            '<span class="w5">' + (rel ? closedLabel(w) : 'Next: ' + R.esc(nextLabel(w))) + '</span></button>';
        }).join('') : '<div class="wempty">Nothing here</div>') + '</div></section>';
    }).join('') + '</div>';
  }

  /* ── step 2 · one work order ────────────────────────────────────── */
  function open(id){
    var w = WSH.byId(id); if (!w) return back();
    ST.wo = id; ST.mode = 'wo';
    if (ST.f !== 'all' && !FILTERS[ST.f](w)) ST.f = 'all';   /* deep link to an order outside the filter */
    UI.hist('?wo=' + id + (ST.f !== 'all' ? '&f=' + ST.f : ''), 1);
    render(); window.scrollTo(0, 0);
  }
  function back(){
    if (UI.histBack()) return;   /* opened from the list: Back returns to it through history */
    ST.mode = 'list'; ST.wo = null;
    UI.hist(listUrl());
    render();
  }
  function step(d){
    var L = visible(), i = L.findIndex(function(w){ return w.id === ST.wo; }), n = L[Math.max(0, Math.min(L.length - 1, i + d))];
    if (n && n.id !== ST.wo) open(n.id);
  }
  function renderWO(){
    var w = WSH.byId(ST.wo), u = uld(w.uld), L = visible(), pos = L.findIndex(function(x){ return x.id === w.id; });
    var own = (M.ownerById[u.owner] || {}).name || u.owner, sl = WSH.sla(w), relx = w.stage === 'Released';
    $('wmain').innerHTML = '<header class="ihd vrh">' +
        '<button type="button" class="iback" data-nav="back" aria-label="All work orders" title="All work orders · Esc"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>' +
        sic(w, 'vrc-ic vrh-ic') + '<div class="ihd-m"><div class="ihd-1"><h2 id="h-w" class="ihd-id">' + R.uldLink(u.id) + '</h2>' + chip(w) + (u.serv ? R.serv(u.serv) : '') + tags(w) + '</div>' +
          '</div>' +
        '<div class="ihd-a"><a class="abtn" href="uld-detail.html?id=' + u.id + '">Open ULD 360° →</a>' +
          (pos >= 0 ? '<span class="ipager"><button type="button" data-nav="prev" aria-label="Previous work order" title="Previous · K"' + (pos > 0 ? '' : ' disabled') + '>‹</button>' +
            '<span>' + (pos + 1) + ' <i>of</i> ' + L.length + '</span>' +
            '<button type="button" data-nav="next" aria-label="Next work order" title="Next · J"' + (pos < L.length - 1 ? '' : ' disabled') + '>›</button></span>' : '') + '</div></header>' +
      '<div class="wm-b"><div class="vr-strip vr-facts">' +
        '<div><span>Work order</span><b>' + w.id + '</b><em>' + R.esc(w.defect) + '</em></div>' +
        '<div><span>Owner</span><b>' + R.esc(own) + '</b><em>' + u.type + ' · ' + (u.cat === 'Pallet' ? 'pallet' : 'container') + '</em></div>' +
        '<div><span>Repair by</span><b>' + R.esc(w.tech) + '</b><em>' + R.esc(w.shop) + (w.extRef ? ' · ' + w.extRef : '') + '</em></div>' +
        '<div><span>' + (relx ? 'Turnaround' : 'Repair SLA') + '</span><b class="' + (relx ? 'ok' : sl.cls) + '">' + (relx ? R.dur(WSH.ageH(w)) : R.esc(sl.label)) + '</b><em>' + (relx ? closedLabel(w) : 'open for ' + R.dur(sl.age)) + '</em></div></div>' +
        mainBody(w, u) + '</div>';
    $('wside').innerHTML = side(w, u);
  }
  /* one work order, read top to bottom: where it is in the journey · what is damaged ·
     how it gets fixed and what it costs · what has happened so far */
  function mainBody(w, u){
    var cur = WSH.stepOf(w), s = WSH.sla(w), c = WSH.cost(w), rel = w.stage === 'Released', ev = w.evidence || {}, still = w.found === 'Vision';
    var ago = function(t){ return R.ago((Date.now() - t) / 60000); };
    /* 1 · journey: connected steps, the current one says what it is waiting for */
    var wait = w.stage === 'Awaiting parts' ? (w.partsEta ? 'due ' + w.partsEta : 'ordered') : w.stage === 'Awaiting approval' ? 'owner deciding' : w.stage === 'Awaiting RTS' ? (WSH.releaseLock(w) ? 'inspection due' : 'ready to release') : w.stage === 'In repair' ? 'under way' : w.stage === 'New' ? 'to diagnose' : '';
    var steps = '<ol class="wtrack">' + WSH.STEPS.map(function(t, i){
      var lbl = i === 2 && w.stage === 'Awaiting approval' ? 'Owner approval' : i === 2 && w.stage === 'Awaiting parts' ? 'Parts' : t, st = i < cur || rel ? 'done' : i === cur ? 'now' : '';
      return '<li class="' + st + '"><i>' + (st === 'done' ? '✓' : i + 1) + '</i><b>' + lbl + '</b>' + (st === 'now' && wait ? '<span>' + R.esc(wait) + '</span>' : '') + '</li>';
    }).join('') + '</ol>';
    /* 2 · damage: the part on the drawing, the defect in words, four facts as pills */
    var mk = WSH.itemFor(u, w.comp), marks = {}; marks[mk] = rel ? 'pass' : 'beyond';
    var part = (WSH.checklist(u).filter(function(i){ return i.k === mk; })[0] || {}).n || w.comp, what = w.defect.split(' · ')[1] || 'damage';
    var sevC = /Major|Severe/.test(w.sev) ? 'p1' : /Moderate/.test(w.sev) ? 'p2' : '';
    var pill = function(k, v, cls){ return '<div class="wpill' + (cls ? ' ' + cls : '') + '"><span>' + k + '</span><b>' + v + '</b></div>'; };
    var dmg = '<section class="wcard wdmg"><header><h4>Damage</h4><span>' + R.esc(u.type) + ' · ' + (u.cat === 'Pallet' ? 'pallet' : 'container') + '</span></header>' +
      '<div class="wdmg-b"><figure class="wmap">' + WSH.diagram(u, marks, null) + '<figcaption><i class="' + (rel ? 'pass' : 'beyond') + '"></i>' + R.esc(part) + ' · ' + (rel ? 'repaired' : 'damaged') + '</figcaption></figure>' +
        '<div class="wdmg-t"><div class="wwhat"><b>' + R.esc(what.charAt(0).toUpperCase() + what.slice(1)) + '</b><span>' + R.esc(w.comp) + '</span></div>' +
          '<div class="wpills">' + pill('Severity', R.esc(w.sev), sevC) + pill('Found by', still ? '✦ Vision' : 'Inspection', still ? 'gap' : '') +
            pill('Opened', ago(w.openedAt)) + pill('Repair SLA', rel ? 'met in ' + R.dur(WSH.ageH(w)) : R.esc(s.label), rel ? 'ok' : s.cls) + '</div>' +
          (still ? '<div class="wstill">' + R.still({ id:u.id, pallet:u.cat === 'Pallet', conf:null, ai:ev.ai || 84, cam:'CAM-' + u.zone + '-04', caption:'' }) + '</div>' : '') +
          (ev.rec ? '<p class="wnote">From inspection ' + ev.rec + (ev.defects && ev.defects.length ? ' · ' + ev.defects.map(function(d){ return d.n + ': ' + d.type.toLowerCase() + (d.size ? ' ' + d.size + ' mm' : '') + (d.within ? ' (within limits)' : ''); }).join(' · ') : '') + '</p>' : '') +
        '</div></div></section>';
    /* 3 · repair plan: who fixes it how, the parts with their stock, the estimate against the owner's limit */
    var shop = w.shop === 'External MRO' ? 'External repair shop' + (w.extRef ? ' · ' + w.extRef : '') : 'In-house workshop';
    var ini = String(w.tech || '?').split(/[\s.]+/).filter(Boolean).map(function(x){ return x[0]; }).join('').slice(0, 2).toUpperCase();
    var stock = function(p){ return p.stock ? '<span class="wst ok">In stock</span>' : p.ordered ? '<span class="wst p2">Ordered · ' + R.esc(w.partsEta || 'on the way') + '</span>' : '<span class="wst p1">Not in stock</span>'; };
    var over = WSH.needsApproval(w), ber = w.ber || WSH.overBer(w), own = (M.ownerById[u.owner] || {}).name || u.owner;
    var plan = '<section class="wcard wplan"><header><h4>Repair plan</h4>' + (w.diag ? '<span>diagnosed ' + ago(w.diag.at) + '</span>' : '') + '</header>' +
      (w.diag ? '<div class="wdx"><span class="av">' + ini + '</span><div><b>' + R.esc(w.diag.text.replace(/^repair:\s*/i, '').replace(/^./, function(x){ return x.toUpperCase(); })) + '</b><span>' + shop + ' · ' + R.esc(w.tech) + (w.diag.by !== w.tech ? ' · diagnosed by ' + R.esc(w.diag.by) : '') + '</span>' +
          (w.diag.note ? '<span class="q">“' + R.esc(w.diag.note) + '”</span>' : '') + '</div></div>' :
        '<div class="wempty2"><b>Not diagnosed yet</b><span>Diagnose to record the repair, the parts and the estimate.</span></div>') +
      (w.parts.length ? '<div class="wparts">' + w.parts.map(function(p){
          return '<div class="wpr"><span class="n">' + R.esc(p.n) + '<i>× ' + p.qty + '</i></span>' + stock(p) + '<b>' + WSH.inr(p.qty * p.cost) + '</b></div>'; }).join('') +
        '<div class="wpr"><span class="n">Labour<i>' + w.labourH + ' h × ' + WSH.inr(M.maint.rate) + '</i></span><span></span><b>' + WSH.inr(c.labour) + '</b></div>' +
        '<div class="wpr tot"><span class="n">Estimate</span><span></span><b>' + WSH.inr(c.total) + '</b></div></div>' +
        /* the bar runs to twice the limit, the tick is the limit */
        '<div class="wthr' + (over ? ' over' : '') + '"><div class="bar"><i style="width:' + Math.min(100, c.total / (M.maint.threshold * 2) * 100) + '%"></i><b style="left:50%"></b></div>' +
          '<div class="wthr-l"><span>' + (over ? 'Above' : 'Within') + ' ' + R.esc(own) + '’s approval limit of <b>' + WSH.inr(M.maint.threshold) + '</b></span><span class="st">' +
          (w.approval ? 'Owner ' + (w.approval.state === 'Pending' ? 'approval pending' : w.approval.state.toLowerCase()) + ' · ' + w.approval.ap : over ? 'Owner approval needed' : 'No approval needed') + '</span></div>' +
          (ber ? '<p class="wber">Beyond economical repair — over ' + Math.round(M.maint.berPct * 100) + '% of the ' + WSH.inr(WSH.value(w)) + ' unit value</p>' : '') + '</div>' : '') +
      '</section>';
    /* 4 · activity: newest first, on a line */
    var hist = '<section class="wcard wact"><header><h4>Activity</h4><span>' + w.hist.length + ' update' + (w.hist.length === 1 ? '' : 's') + '</span></header><ol class="wtl">' + w.hist.slice().reverse().map(function(h, i){
      return '<li' + (i ? '' : ' class="last"') + '><i></i><div><b>' + R.esc(h.what.charAt(0).toUpperCase() + h.what.slice(1)) + '</b><span>' + R.esc(h.who) + ' · <time title="' + new Date(h.at).toLocaleString('en-GB', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' }) + '">' + ago(h.at) + '</time></span></div></li>';
    }).join('') + '</ol></section>';
    return steps + '<div class="wjob"><div class="wcol1">' + dmg + hist + '</div><div class="wcol2">' + plan + '</div></div>';
  }
  /* right column: what to do now · the release gate · other actions */
  function side(w, u){
    var nx = WSH.next(w), lock = WSH.releaseLock(w), rel = w.stage === 'Released', s = WSH.sla(w);
    if (w.writtenOff) return '<header><h2>Next step</h2></header><div class="pbody wd-b"><div class="vq-q">Written off · unit retired</div>' +
      '<p class="wd-d">Approved ' + R.ago((Date.now() - w.releasedAt) / 60000) + (w.retire ? ' · ' + R.esc(w.retire) : '') + '. The unit left the inventory counts and stays in the history; the work order is closed.</p>' +
      '<a class="abtn wgo2" href="uld-detail.html?id=' + u.id + '" style="text-decoration:none">Open ULD 360° →</a></div>';
    var now = rel ? '<div class="vq-q">Released to service</div><p class="wd-d">' + R.ago((Date.now() - w.releasedAt) / 60000) + ' · turnaround ' + R.dur(WSH.ageH(w)) + ' · RTS inspection by ' + R.esc(w.rts.by) + '</p>' :
      /* the shared clock card first (same as Alerts and Approvals), then what to do */
      R.pclock({ lbl:'Repair SLA', val:s.over ? R.dur(-s.left) + ' over' : R.dur(s.left) + ' left', st:s.over ? 'over' : s.cls === 'p2' ? 'soon' : 'ok', pct:s.pct * 100, l:'Open for <b>' + R.dur(s.age) + '</b>', r:'target ' + R.dur(M.maint.slaH) }) +
      '<div class="vq-q">' + R.esc(nextLabel(w)) + '</div><p class="wd-d">' + R.esc(nx.t) + '</p>' +
      (nx.k ? '<button class="abtn ' + (nx.danger ? 'danger solid' : 'prim') + ' wgo" type="button" data-run="' + nx.k + '">' + R.esc(nx.label) + '</button>' : '') +
      (w.stage === 'Awaiting approval' ? '<button class="abtn wgo2" type="button" data-run="decline">Record a decline…</button>' : '');
    /* the gate, always visible so nobody wonders why the unit is still out (BR-010) */
    var gate = '<section class="isec"><h4>Release to service</h4><div class="wgate ' + (rel ? 'ok' : lock ? 'lock' : 'open') + '"><span class="gi">' + (rel ? '✓' : lock ? R.LOCK.replace(/12/g, '16') : '✓') + '</span><div><b>' + (rel ? 'Released' : lock ? 'Locked' : 'Ready to release') + '</b><span>' +
      (rel ? 'serviceable and available' : lock ? R.esc(lock) + ' · the unit stays out of allocation until the RTS inspection passes' :
        'RTS inspection passed · ' + R.esc(w.rts.by) + ' · ' + R.ago((Date.now() - w.rts.at) / 60000)) + '</span></div></div>' +
      (rel || nx.k === 'release' ? '' : '<button class="abtn wgo2" type="button" data-run="release"' + (lock ? ' disabled title="' + R.esc(lock) + '"' : '') + '>Release to service</button>') + '</section>';
    var more = !rel && !w.ber && !w.retire && nx.k !== 'ber' ? '<section class="isec"><h4>Other actions</h4><button class="abtn wgo2" type="button" data-run="ber">Beyond economical repair…</button></section>' : '';
    return '<header><h2>Next step</h2><span class="whotag">' + (w.writtenOff ? 'Written off' : w.stage === 'Awaiting approval' ? 'Owner approval' : w.stage) + '</span></header><div class="pbody wd-b">' + now + gate + more + '</div>';
  }

  /* ── wiring ─────────────────────────────────────────────────────── */
  function render(){
    var w = ST.mode === 'wo' && WSH.byId(ST.wo);
    if (ST.mode === 'wo' && !w) ST.mode = 'list';
    $('ov').hidden = !!w; $('wv').hidden = !w;
    if (w) renderWO(); else renderOverview();
  }
  $('ov').addEventListener('click', function(e){
    var f = e.target.closest('button[data-f]'); if (f){ ST.f = ST.f === f.dataset.f ? 'all' : f.dataset.f; UI.hist(listUrl()); return renderOverview(); }
    if (e.target.closest('[data-clear]')){ ST.q = ''; renderOverview(); return $('wb-q').focus(); }
    var v = e.target.closest('button[data-view]'); if (v){ ST.view = v.dataset.view; return renderOverview(); }
    var o = e.target.closest('[data-open]'); if (o) open(o.dataset.open);
  });
  $('ov').addEventListener('input', function(e){
    if (e.target.id !== 'wb-q') return;
    ST.q = e.target.value; $('wbody').innerHTML = body(); $('wb-n').textContent = visible().length;   /* the field itself is not redrawn, so focus stays */
  });
  $('wv').addEventListener('click', function(e){
    var nv = e.target.closest('[data-nav]'); if (nv) return nv.dataset.nav === 'back' ? back() : step(nv.dataset.nav === 'next' ? 1 : -1);
    var b = e.target.closest('[data-run]'); if (!b || b.disabled) return;
    var w = WSH.byId(ST.wo), k = b.dataset.run;
    var done = function(t, m){ M.save(); render(); UI.toast(t, m); };
    if (k === 'decline') return WSH.decide(w, done, false);
    WSH.run(w, k, done);
  });
  document.addEventListener('keydown', function(e){
    if (ST.mode !== 'wo' || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey || $('modal') || document.querySelector('.drill.open')) return;
    if (e.key === 'Escape') return back();
    if (e.key === 'j' || e.key === 'k') step(e.key === 'j' ? 1 : -1);
  });

  ST.f = fOf(P.get('f'));
  if (P.get('wo') && WSH.byId(P.get('wo'))) open(P.get('wo')); else render();
  /* browser Back / Forward inside the module */
  UI.onPop(function(Q){ if (Q.get('wo') && WSH.byId(Q.get('wo'))) return open(Q.get('wo')); ST.f = fOf(Q.get('f')); back(); });
})();
