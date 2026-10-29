/* Flights — the ULDs linked to departures and arrivals, and the checks this
   system owns (BR-003): every unit due out must be serviceable, present, of
   confirmed identity and owned by the airline or a partner it has an
   agreement with. Readiness and build-up belong to load control (A21), so
   there is no ready / not-ready verdict — only "n ULD issues".
   Same two steps as the other worklists:
     1. Overview — "Check next flight with issues", tiles (departing 3 h,
        flights with issues, units that may not fly, AI to confirm, arriving
        3 h), Departures | Arrivals, flight cards with their ULD checks.
     2. One flight — the checks and the linked ULDs (left); for each problem
        unit: swap for a free unit that may fly, remove it, or inspect it (right).
   FR-033 · FR-062 · FR-072 · BR-003 · BR-006 · BR-013 · A21 */
(function(){
  var M = window.MOCK, $ = function(id){ return document.getElementById(id); };
  var P = new URLSearchParams(location.search);
  var IS = INV.IS, ME = (window.SESSION && SESSION.user) || 'Master Admin';
  var ST = { mode:'list', dir:'D', f:'all', q:'', no:null, tf:'all' };
  var DONLY = { soon:1, issues:1, blocked:1, ai:1 }, TILES = ['all', 'soon', 'issues', 'blocked', 'ai', 'arr'];
  /* filters from the URL (?dir= ?f= ?q=) — unknown values fall back to the default */
  function fromUrl(Q){
    ST.dir = /^(D|A|all)$/.test(Q.get('dir') || '') ? Q.get('dir') : 'D';
    ST.f = TILES.indexOf(Q.get('f')) >= 0 ? Q.get('f') : 'all';
    if (DONLY[ST.f] && ST.dir === 'A' || ST.f === 'arr' && ST.dir === 'D') ST.dir = ST.f === 'arr' ? 'A' : 'D';
    ST.q = Q.get('q') || '';
  }
  /* the list URL carries the filters, so Back from a flight (or a reload) comes back to the same list */
  function listUrl(){
    var Q = []; if (ST.dir !== 'D') Q.push('dir=' + ST.dir); if (ST.f !== 'all') Q.push('f=' + ST.f); if (ST.q) Q.push('q=' + encodeURIComponent(ST.q));
    return location.pathname + (Q.length ? '?' + Q.join('&') : '');
  }
  function byId(id){ return M.ulds.filter(function(u){ return u.id === id; })[0]; }
  function F(no){ return M.flightByNo[no]; }
  function airline(code){ return (M.ownerById[code] || {}).name || code; }
  function route(f){ return f.dir === 'D' ? 'BOM → ' + f.port : f.port + ' → BOM'; }
  function when(f){ return (f.dir === 'D' ? 'STD in ' : 'STA in ') + R.mins(f.t); }

  /* the checks — one line per problem; p1 blocks the unit, gap = AI to confirm */
  function checks(f){
    var L = f.ulds.map(byId).filter(Boolean), out = [];
    L.forEach(function(u){
      if (IS.unserv(u)) out.push({ u:u, lvl:'p1', k:'unserv', t:(u.serv === 'Quarantine' ? 'In quarantine' : 'Unserviceable') + ' — may not fly' });
      else if (IS.missing(u)) out.push({ u:u, lvl:'p1', k:'missing', t:'Missing — last seen ' + R.ago(u.lastSeenMin) });
      else if (u.flags.indexOf('Duplicate identity') >= 0) out.push({ u:u, lvl:'p1', k:'dup', t:'Identity not confirmed — duplicate sighting' });
      if (f.dir === 'D' && !M.mayFly(f.al, u.owner)) out.push({ u:u, lvl:'p1', k:'owner', t:'Owned by ' + u.owner + ' — no interline agreement with ' + f.al });
      if (IS.suspected(u)) out.push({ u:u, lvl:'gap', k:'ai', t:'AI damage suspected — an inspector should confirm or reject it' });
    });
    return out.sort(function(a, b){ return (a.lvl === 'p1' ? 0 : 1) - (b.lvl === 'p1' ? 0 : 1); });
  }
  function blocked(f){ return checks(f).filter(function(c){ return c.lvl === 'p1'; }); }
  function stateOf(f){ var C = checks(f); return !C.length ? 'ok' : C.some(function(c){ return c.lvl === 'p1'; }) ? 'p1' : 'gap'; }
  /* a free unit of the same type that this airline may fly, nearest the apron first */
  function swapFor(u, f){
    var near = function(x){ return /APR/.test(x.zone) ? 0 : /STG|BMA/.test(x.zone) ? 1 : 2; };
    return M.ulds.filter(function(x){ return x !== u && x.type === u.type && x.serv === 'Serviceable' && x.ops === 'Available' && !x.flags.length && !x.recon && !x.flight && x.zone !== 'FLT' && M.mayFly(f.al, x.owner); })
      .sort(function(a, b){ return near(a) - near(b) || (b.owner === f.al ? 1 : 0) - (a.owner === f.al ? 1 : 0); })[0];
  }

  /* ── step 1 · overview ──────────────────────────────────────────── */
  /* flight number, airport, airline code or name, aircraft, bay or a linked ULD — spaces and case ignored ("ake 12345" finds AKE12345EK) */
  function matchQ(f){
    var q = ST.q.replace(/\s+/g, '').toUpperCase();
    return !q || [f.no, f.port, f.al, airline(f.al), f.ac, f.reg, 'BAY' + f.bay].concat(f.ulds).join('|').replace(/\s+/g, '').toUpperCase().indexOf(q) >= 0;
  }
  /* o.dir overrides the direction, so each direction button can count what it would show.
     The departure tiles (3 h · issues · may not fly · AI) only ever pick departures. */
  function flights(o){
    var dir = (o && o.dir) || ST.dir;
    return M.flights.filter(function(f){ return dir === 'all' || f.dir === dir; }).filter(function(f){
      if (DONLY[ST.f] && f.dir !== 'D') return false;
      if (ST.f === 'issues' && stateOf(f) === 'ok') return false;
      if (ST.f === 'blocked' && !blocked(f).length) return false;
      if (ST.f === 'ai' && !checks(f).some(function(c){ return c.k === 'ai'; })) return false;
      if (ST.f === 'soon' && !(f.dir === 'D' && f.t <= 180)) return false;
      if (ST.f === 'arr' && !(f.dir === 'A' && f.t <= 180)) return false;
      return matchQ(f);
    }).sort(function(a, b){ var r = { p1:0, gap:1, ok:2 }; return a.dir !== b.dir ? (a.dir === 'D' ? -1 : 1) : r[stateOf(a)] - r[stateOf(b)] || a.t - b.t; });
  }
  /* tiles follow the search (not the direction — they set it); "All flights" is on only when nothing narrows the list */
  function tiles(){
    var B = M.flights.filter(matchQ), D = B.filter(function(f){ return f.dir === 'D'; }), A = B.filter(function(f){ return f.dir === 'A'; });
    var soon = D.filter(function(f){ return f.t <= 180; }), iss = D.filter(function(f){ return stateOf(f) !== 'ok'; });
    var bf = D.filter(function(f){ return blocked(f).length; }), units = bf.reduce(function(n, f){ return n + blocked(f).filter(function(c, i, a){ return a.findIndex(function(y){ return y.u === c.u; }) === i; }).length; }, 0);
    var af = D.filter(function(f){ return checks(f).some(function(c){ return c.k === 'ai'; }); }), ai = af.reduce(function(n, f){ return n + checks(f).filter(function(c){ return c.k === 'ai'; }).length; }, 0);
    var arr = A.filter(function(f){ return f.t <= 180; }), inb = arr.reduce(function(n, f){ return n + f.ulds.length; }, 0);
    var on = function(k){ return k === 'all' ? ST.f === 'all' && ST.dir === 'all' : ST.f === k; };
    var on2 = function(n){ return ' on ' + n + ' departure' + (n === 1 ? '' : 's'); };
    var tile = function(k, label, n, s, ck, red){
      return '<button type="button" class="itile' + (ck ? ' c-' + ck : ' all') + (on(k) ? ' on' : '') + '" data-f="' + k + '" aria-pressed="' + on(k) + '">' +
        '<span class="tl">' + label + '</span><b>' + n + '</b><span class="ts' + (red ? ' p1' : '') + '">' + s + '</span></button>';
    };
    return tile('all', 'All flights', B.length, D.length + ' departures · ' + A.length + ' arrivals') +
      tile('soon', 'Departing in 3 h', soon.length, soon.reduce(function(n, f){ return n + f.ulds.length; }, 0) + ' ULDs linked', 'review') +
      tile('issues', 'Departures with ULD issues', iss.length, iss.length ? 'next ' + iss.sort(function(a, b){ return a.t - b.t; })[0].no : 'none', 'damage', iss.length) +
      tile('blocked', 'Units that may not fly', units, units ? on2(bf.length).trim() + ' · swap or remove' : 'none', 'missing', units) +
      tile('ai', 'AI damage to confirm', ai, ai ? on2(af.length).trim() : 'none', 'ai') +
      tile('arr', 'Arriving in 3 h', arr.length, inb + ' ULDs inbound', 'insp');
  }
  function dirs(){
    return [['D', 'Departures'], ['A', 'Arrivals'], ['all', 'All']].map(function(v){
      return '<button type="button" class="fbtn" data-dir="' + v[0] + '" aria-pressed="' + (ST.dir === v[0]) + '">' + v[1] + ' <span class="n">' + flights({ dir:v[0] }).length + '</span></button>'; }).join('');
  }
  function hint(L){ return '<b>' + L.length + '</b> flight' + (L.length === 1 ? '' : 's') + ' · issues first, then soonest'; }
  /* after a search keystroke: counts and cards only, so the field keeps its focus */
  function refresh(){ var L = flights(); $('fl-k').innerHTML = tiles(); $('fl-dir').innerHTML = dirs(); $('fl-n').innerHTML = hint(L); $('fl-body').innerHTML = cards(L); }
  function renderOverview(){
    var D = M.flights.filter(function(f){ return f.dir === 'D'; });
    var first = D.filter(function(f){ return stateOf(f) !== 'ok'; }).sort(function(a, b){ return (stateOf(a) === 'p1' ? 0 : 1) - (stateOf(b) === 'p1' ? 0 : 1) || a.t - b.t; })[0];
    var L = flights();
    $('ov').innerHTML = '<header class="iov-h"><div><h2 id="h-ov">Flights</h2><p class="vq-sub">ULDs linked to departures and arrivals, and the checks this system owns — build-up and readiness stay with load control</p></div>' +
        (first ? '<button type="button" class="abtn prim istart" data-open="' + first.no + '" title="' + R.esc(String(first.no + ' · ' + when(first) + ' · ' + checks(first).length + ' issue' + (checks(first).length > 1 ? 's' : '')).replace(/<[^>]+>/g, '')) + '"><span>Check next flight with issues →</span></button>' : '') + '</header>' +
      '<div class="iov-k" id="fl-k">' + tiles() + '</div>' +
      '<div class="iov-bar"><span class="seg sm" role="group" aria-label="Direction" id="fl-dir">' + dirs() + '</span>' +
        (ST.f !== 'all' ? '<button type="button" class="lnk" data-f="all">Show all</button>' : '') + '<span class="sp"></span>' +
        '<span class="ihint" id="fl-n">' + hint(L) + '</span>' +
        '<label class="wsrch"><input id="fl-q" type="search" placeholder="Flight, airport, airline or ULD" aria-label="Find a flight" autocomplete="off" value="' + R.esc(ST.q) + '"></label></div>' +
      '<div class="iov-t" id="fl-body">' + cards(L) + '</div>';
  }
  function cards(L){
    if (!L.length) return '<div class="iq-empty big"><b class="none">No matching flights</b><span>No ' + ({ D:'departures', A:'arrivals', all:'flights' })[ST.dir] +
      (ST.f !== 'all' ? ' in “' + ({ soon:'Departing in 3 h', issues:'Departures with ULD issues', blocked:'Units that may not fly', ai:'AI damage to confirm', arr:'Arriving in 3 h' })[ST.f] + '”' : '') +
      (ST.q ? ' match “' + R.esc(ST.q) + '”' : '') + '.</span>' +
      (ST.f !== 'all' || ST.q || ST.dir !== 'all' ? '<span><button type="button" class="lnk" data-clear="1">Clear filters</button></span>' : '') + '</div>';
    return '<div class="icards fcards" role="list">' + L.map(card).join('') + '</div>';
  }
  /* one flight card (redesigned 27 Oct 2026) — read like a boarding pass, top to bottom:
     who (airline mark · flight · airline) and when (countdown) · where (route as the hero, a flight path between
     the codes) · what (the linked ULDs as one bar: loaded → built-up → assigned, one brand hue light → dark) ·
     is anything wrong (a tinted footer with the first problem unit, or a quiet "No ULD issues") */
  var STEPS = [['Loaded', 'ld'], ['Built-up', 'bu'], ['Assigned', 'as']];
  /* real airline marks (assets/airlines/<code>.png); any other airline keeps the lettered tile in the theme colour */
  var LOGO = { '6E':1, 'AI':1, 'QP':1, 'SG':1, 'EK':1, 'EY':1, 'QR':1, 'SQ':1, 'BA':1, 'LH':1, 'AC':1 };
  function mark(al){
    return LOGO[al] ? '<span class="fc-al logo" aria-hidden="true"><img src="../assets/airlines/' + al + '.png" alt=""></span>'
      : '<span class="fc-al" aria-hidden="true">' + R.esc(al) + '</span>';
  }
  var PLANE = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 00-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" transform="rotate(90 12 12)"/></svg>';
  var CLOCK = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  /* the linked ULDs by stage: bar parts (only stages present) · columns (departures always all three) · share loaded */
  function stages(f, U){
    var by = {}, D = f.dir === 'D'; U.forEach(function(u){ by[u.ops] = (by[u.ops] || 0) + 1; });
    var parts = STEPS.filter(function(x){ return by[x[0]]; }).map(function(x){ return [x[0], x[1], by[x[0]]]; });
    Object.keys(by).forEach(function(k){ if (!STEPS.some(function(x){ return x[0] === k; })) parts.push([k, 'ot', by[k]]); });
    return { parts:parts, cols:D ? STEPS.map(function(x){ return [x[0], x[1], by[x[0]] || 0]; }) : parts, ld:D && U.length ? Math.round((by.Loaded || 0) / U.length * 100) : null };
  }
  function bar(parts){ return '<span class="fc-bar" aria-hidden="true">' + parts.map(function(x){ return '<i class="b-' + x[1] + '" style="flex:' + x[2] + '"></i>'; }).join('') + '</span>'; }
  function stcols(cols){
    return cols.map(function(x){ return '<span' + (x[2] ? '' : ' class="z"') + '><b>' + x[2] + '</b><em><i class="b-' + x[1] + '"></i>' + R.esc(x[0] === 'In-flight' ? 'In flight' : x[0]) + '</em></span>'; }).join('');
  }
  function card(f){
    var C = checks(f), s = stateOf(f), U = f.ulds.map(byId).filter(Boolean), D = f.dir === 'D', S = stages(f, U), parts = S.parts;
    var from = D ? 'BOM' : f.port, to = D ? f.port : 'BOM';
    var foot = s === 'ok' ? '<span class="ff-ok">✓ No ULD issues</span>' :
      '<span class="ff-n">' + (s === 'p1' ? C.length + ' ULD issue' + (C.length > 1 ? 's' : '') : '✦ ' + C.length + ' to confirm') + '</span>';   /* which units and why: in the flight itself */
    var ld = S.ld, cols = S.cols;     /* departures: how much is already on board */
    return '<button type="button" class="iqc flc s-' + s + '" role="listitem" data-open="' + f.no + '">' +
      /* who · when · where */
      '<span class="fc-head"><span class="fc-top">' + mark(f.al) +
        '<span class="fc-id"><b>' + f.no + '</b><span>' + R.esc(airline(f.al)) + '</span></span>' +
        '<span class="fc-when' + (D && f.t <= 60 ? ' soon' : '') + '">' + CLOCK + when(f) + '</span></span>' +
      '<span class="fc-route"><b>' + from + '</b><span class="fc-path">' + PLANE + '</span><b>' + to + '</b></span>' +
      '<span class="fc-sub"><span>' + (D ? 'Departure' : 'Arrival') + ' · Bay ' + f.bay + '</span><span>' + f.ac + ' · ' + f.reg + '</span></span></span>' +

      /* the ULDs: count + share on board · one bar · the stages as number-first columns (departures always show all three,
         a zero muted, so every card lines up; arrivals show what they have). Colours follow the theme (--btn-pri ramp). */
      '<span class="fc-ulds"><span class="fc-n"><b>' + U.length + '</b> ULD' + (U.length === 1 ? '' : 's') + '</span>' +
        (ld != null ? '<span class="fc-pct"><b>' + ld + '%</b> loaded</span>' : '') +
        (U.length ? bar(parts) : '') + '</span>' +
      (U.length ? '<span class="fc-st" style="--n:' + cols.length + '">' + stcols(cols) + '</span>' : '') +
      '<span class="fc-foot">' + foot + '<span class="go">Open <i>→</i></span></span></button>';
  }

  /* ── step 2 · one flight ────────────────────────────────────────── */
  function open(no){
    if (!F(no)) return back();
    if (ST.no !== no) ST.tf = 'all';   /* the ULD table filter starts at All on every flight; its tabs show only when they split the list */
    ST.no = no; ST.mode = 'one';
    UI.hist('?no=' + encodeURIComponent(no), 1);
    render(); window.scrollTo(0, 0);
  }
  SHELL.openFlight = open;
  function back(){
    if (UI.histBack()) return;   /* opened from the list: Back returns to it through history */
    ST.mode = 'list'; ST.no = null;
    UI.hist(listUrl());
    render();
  }
  function step(d){
    var L = flights(), i = L.findIndex(function(f){ return f.no === ST.no; }), n = L[Math.max(0, Math.min(L.length - 1, i + d))];
    if (n && n.no !== ST.no) open(n.no);
  }
  function renderOne(){
    var f = F(ST.no), C = checks(f), s = stateOf(f), U = f.ulds.map(byId).filter(Boolean), L = flights(), pos = L.findIndex(function(x){ return x.no === f.no; });
    var bad = {}; C.forEach(function(c){ (bad[c.u.id] = bad[c.u.id] || []).push(c); });
    U.sort(function(a, b){ return (bad[b.id] ? 1 : 0) - (bad[a.id] ? 1 : 0); });
    var D = f.dir === 'D', S = stages(f, U), from = D ? 'BOM' : f.port, to = D ? f.port : 'BOM';
    var at = new Date(Date.now() + f.t * 60000), hm = ('0' + at.getHours()).slice(-2) + ':' + ('0' + at.getMinutes()).slice(-2);
    var zone = function(v, k){ return '<span class="fd-z"><b>' + v + '</b><em>' + k + '</em></span>'; };
    /* header: one line — back · airline mark · flight · airline · direction · ULD verdict · pager */
    $('fmain').innerHTML = '<header class="ihd fdh">' +
        '<button type="button" class="iback" data-nav="back" aria-label="All flights" title="All flights · Esc"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>' +
        mark(f.al) +
        '<div class="ihd-m"><div class="ihd-1"><h2 id="h-f" class="ihd-id">' + f.no + '</h2><span class="fdh-al">' + R.esc(airline(f.al)) + '</span>' +
            '<span class="fdh-dir">' + (D ? 'Departure' : 'Arrival') + '</span>' +
            (s === 'ok' ? '<span class="vtag cchip c-insp">No ULD issues</span>' : s === 'p1' ? '<span class="vtag cchip c-damage">' + C.length + ' ULD issue' + (C.length > 1 ? 's' : '') + '</span>' : '<span class="vtag cchip c-ai">✦ ' + C.length + ' to confirm</span>') + '</div></div>' +
        '<div class="ihd-a">' + (pos >= 0 ? '<span class="ipager"><button type="button" data-nav="prev" aria-label="Previous flight" title="Previous · K"' + (pos > 0 ? '' : ' disabled') + '>‹</button>' +
            '<span>' + (pos + 1) + ' <i>of</i> ' + L.length + '</span>' +
            '<button type="button" data-nav="next" aria-label="Next flight" title="Next · J"' + (pos < L.length - 1 ? '' : ' disabled') + '>›</button></span>' : '') + '</div></header>' +
      '<div class="fm-b">' +
        /* one strip: route (the time and countdown ride on the flight path) · stand · aircraft */
        '<section class="fd-strip" aria-label="Flight"><div class="fd-route"><span class="fd-pt"><b>' + from + '</b><em>Origin</em></span>' +
            '<span class="fd-mid"><span class="fc-path">' + PLANE + '</span><span class="fc-when' + (D && f.t <= 60 ? ' soon' : '') + '">' + CLOCK + (D ? 'STD ' : 'STA ') + hm + ' · in ' + R.mins(f.t) + '</span></span>' +
            '<span class="fd-pt r"><b>' + to + '</b><em>Destination</em></span></div>' +
          zone('Bay ' + f.bay, R.esc(R.zoneName(M.apronOf(f.bay)))) + zone(f.ac, f.reg) + '</section>' +
        /* the ULDs in one line: count · stages with their numbers · share loaded, the bar under it */
        (U.length ? '<section class="fd-prog" aria-label="ULDs linked"><div class="fd-ph"><span class="fc-n"><b>' + U.length + '</b> ULD' + (U.length === 1 ? '' : 's') + ' linked</span>' +
            '<span class="fd-lg">' + S.cols.map(function(x){ return '<span' + (x[2] ? '' : ' class="z"') + '><i class="b-' + x[1] + '"></i><b>' + x[2] + '</b> ' + R.esc(x[0] === 'In-flight' ? 'In flight' : x[0]) + '</span>'; }).join('') + '</span>' +
            (S.ld != null ? '<span class="fc-pct"><b>' + S.ld + '%</b> loaded</span>' : '') + '</div>' + bar(S.parts) + '</section>' : '') +
        /* the checks: one row per problem — unit, what is wrong, how serious */
        '<section class="asec"><h4>' + (C.length ? 'Needs attention · ' + units(C).length : 'ULD checks') + '</h4><div class="fck">' + (C.length ? units(C).map(function(u){ return attn(f, u, C); }).join('') :
          '<div class="ok"><span class="ci" aria-hidden="true">' + FXI.ok + '</span><span class="ct"><b>No ULD issues</b><span>' + (D ? 'Every linked ULD is serviceable, present, of confirmed identity and owned by ' + f.al + ' or an agreed partner.' : 'Inbound units are added to the expected stock at STA.') + '</span></span></div>') + '</div></section>' +
        '<section class="asec fd-us"><div class="fd-uh"><h4>ULDs on this flight</h4>' + (tfOf(U, bad).length > 2 ? '<span class="seg sm" role="group" aria-label="Show ULDs" id="fd-tf">' + tfs(U, bad) + '</span>' : '') + '</div>' +
          (U.length ? '<div class="fd-tw" id="fd-tb">' + utable(f, U, bad) + '</div>' : '<p class="anote">No ULDs are linked to this flight yet.</p>') + '</section>' +
        '<p class="anote">Flight record from the airport operational database. Build-up progress and readiness are load control’s; this screen only checks the ULDs. Every swap or removal is recorded in the audit trail with your name, the time and the reason.</p>' +
      '</div>';
  }
  /* the ULD table filter: All · With issues · each stage present */
  function tfOf(U, bad){
    var T = [['all', 'All', U.length]], n = U.filter(function(u){ return bad[u.id]; }).length, seen = {};
    if (n) T.push(['iss', 'With issues', n]);
    U.forEach(function(u){ seen[u.ops] = (seen[u.ops] || 0) + 1; });
    STEPS.map(function(x){ return x[0]; }).concat(Object.keys(seen)).forEach(function(k){ if (seen[k] && !T.some(function(t){ return t[0] === k; })) T.push([k, k === 'In-flight' ? 'In flight' : k, seen[k]]); });
    return T;
  }
  function tfs(U, bad){
    var T = tfOf(U, bad); if (!T.some(function(t){ return t[0] === ST.tf; })) ST.tf = 'all';
    return T.map(function(t){ return '<button type="button" class="fbtn" data-tf="' + R.esc(t[0]) + '" aria-pressed="' + (ST.tf === t[0]) + '">' + R.esc(t[1]) + ' <span class="n">' + t[2] + '</span></button>'; }).join('');
  }
  function utable(f, U, bad){
    var V = U.filter(function(u){ return ST.tf === 'all' || (ST.tf === 'iss' ? bad[u.id] : u.ops === ST.tf); });
    return '<table class="tbl ftbl"><thead><tr><th>ULD</th><th>Type</th><th>Owner</th><th>State</th><th>Serviceability</th><th>Where</th><th>Last seen</th><th>Check</th></tr></thead><tbody>' +
      V.map(function(u){
        var B = bad[u.id] || [], blk = B.some(function(c){ return c.lvl === 'p1'; });
        return '<tr class="' + (blk ? 'blk' : B.length ? 'sus' : '') + '"><td>' + R.uldLink(u.id) + '</td><td class="m">' + u.type + '</td>' +
          '<td>' + u.owner + (f.dir === 'D' && !M.mayFly(f.al, u.owner) ? '<span class="sub p1">not agreed</span>' : '') + '</td>' +
          '<td>' + R.sb(u.ops, R.opsCls[u.ops]) + '</td><td>' + R.serv(u.serv) + '</td><td>' + R.esc(R.zoneName(u.zone)) + '</td>' +
          '<td class="m">' + (u.zone === 'FLT' ? '—' : R.ago(u.lastSeenMin)) + '</td>' +
          '<td>' + (blk ? '<b class="p1">✕ may not fly</b>' : B.length ? '<b class="gap">✦ confirm</b>' : '<span class="ok">✓</span>') + '</td></tr>';
      }).join('') + '</tbody></table>';
  }
  var FXI = {
    x:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M7 7l10 10M17 7L7 17"/></svg>',
    ok:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 12.5l4.2 4.2L18.5 8"/></svg>'
  };
  /* the problem units, in check order (may-not-fly first) */
  function units(C){ var L = []; C.forEach(function(c){ if (L.indexOf(c.u) < 0) L.push(c.u); }); return L; }
  /* one "Needs attention" row per unit: what is wrong, then its fixes on the same row, so the problem and the action
     never sit apart. Departures: swap for a free unit that may fly (the recommended fix) · remove · inspect · resolve
     in Vision Review. Arrivals carry no fixes here — the units are not on the ground yet. */
  function attn(f, u, C){
    var mine = C.filter(function(c){ return c.u === u; }), blk = mine.some(function(c){ return c.lvl === 'p1'; }), D = f.dir === 'D', sw = D && blk && swapFor(u, f);
    var act = !D ? '' :
      (blk ? (sw ? '<button type="button" class="abtn prim" data-x="swap" data-u="' + u.id + '" data-w="' + sw.id + '" title="Recommended — the flight keeps its position">' + R.pico('swap', 14) + 'Swap for ' + R.uldId(sw.id) + '</button>' +
            '<span class="csw">' + sw.type + ' · ' + sw.owner + ' · serviceable · in ' + R.esc(R.zoneName(sw.zone)) + '</span>' :
          '<span class="csw">No free ' + u.type + ' that ' + f.al + ' may fly is on the ground</span>') +
        '<button type="button" class="abtn sec danger" data-x="remove" data-u="' + u.id + '" title="The flight goes without it — tell load control">' + R.pico('minus', 14) + 'Remove from ' + f.no + '</button>' : '') +
      (mine.some(function(c){ return c.k === 'ai'; }) ? '<a class="abtn ' + (blk ? 'sec' : 'prim') + '" href="inspection.html?uld=' + u.id + '">' + R.pico('clip', 14) + 'Inspect it</a>' : '') +
      (mine.some(function(c){ return c.k === 'dup'; }) ? '<a class="abtn sec" href="vision-review.html?uld=' + u.id + '">' + R.pico('eye', 14) + 'Resolve in Vision Review</a>' : '');
    return '<div class="' + (blk ? 'p1' : 'gap') + '"><span class="ci" aria-hidden="true">' + (blk ? FXI.x : '✦') + '</span>' +
      '<span class="ct">' + R.uldLink(u.id) + mine.map(function(c){ return '<span>' + R.esc(c.t) + '</span>'; }).join('') + '</span>' +
      '<span class="ctag">' + (blk ? 'May not fly' : 'To confirm') + '</span>' +
      (act ? '<span class="cact">' + act + '</span>' : '') + '</div>';
  }

  /* ── fixing ─────────────────────────────────────────────────────── */
  function swap(f, u, w){
    UI.reason({ title:'Swap on ' + f.no, sub:R.uldId(u.id) + ' off · ' + R.uldId(w.id) + ' on · same type ' + u.type, from:R.uldId(u.id) + ' · ' + u.ops, to:R.uldId(w.id) + ' · Assigned',
      reasons:['Unserviceable — allocation not allowed', 'Owner not agreed for this airline', 'Missing or identity not confirmed'], confirm:'Swap units',
      onConfirm:function(reason, note){
        var was = u.ops, unserv = u.serv !== 'Serviceable';
        f.ulds = f.ulds.map(function(id){ return id === u.id ? w.id : id; });
        delete u.flight; u.ops = unserv ? 'Empty' : 'Available'; u.operator = u.owner;
        w.flight = f.no; w.ops = 'Assigned'; w.operator = f.al;
        M.alerts = M.alerts.filter(function(a){ return !(a.uld === u.id && /Unserviceable allocation|Custodian/.test(a.type)); });
        ULDACT.audit(u, 'Flight link', f.no + ' · ' + was, 'none · swapped for ' + R.uldId(w.id), reason, note);
        ULDACT.audit(w, 'Flight link', 'none', f.no + ' · Assigned (swap for ' + R.uldId(u.id) + ')', reason, note);
        M.save(); UI.toast('Units swapped', f.no + ' · ' + R.uldId(u.id) + ' → ' + R.uldId(w.id) + ' · load control notified · audit entries created.'); render();
      } });
  }
  $('fv').addEventListener('click', function(e){
    var nv = e.target.closest('[data-nav]'); if (nv) return nv.dataset.nav === 'back' ? back() : step(nv.dataset.nav === 'next' ? 1 : -1);
    var tf = e.target.closest('button[data-tf]'); if (tf){
      var f0 = F(ST.no), U0 = f0.ulds.map(byId).filter(Boolean), bad0 = {}; checks(f0).forEach(function(c){ (bad0[c.u.id] = bad0[c.u.id] || []).push(c); });
      U0.sort(function(a, b){ return (bad0[b.id] ? 1 : 0) - (bad0[a.id] ? 1 : 0); });
      ST.tf = tf.dataset.tf; $('fd-tf').innerHTML = tfs(U0, bad0); $('fd-tb').innerHTML = utable(f0, U0, bad0); return;
    }
    var b = e.target.closest('button[data-x]'); if (!b) return;
    var f = F(ST.no), u = byId(b.dataset.u);
    if (b.dataset.x === 'swap') return swap(f, u, byId(b.dataset.w));
    if (b.dataset.x === 'remove') return ULDACT.removeFromFlight(u, function(t, m){ M.save(); UI.toast(t, m); render(); });
  });

  /* ── wiring ─────────────────────────────────────────────────────── */
  function render(){
    var one = ST.mode === 'one' && F(ST.no);
    if (ST.mode === 'one' && !one) ST.mode = 'list';
    $('ov').hidden = !!one; $('fv').hidden = !one;
    if (one) renderOne(); else renderOverview();
  }
  $('ov').addEventListener('click', function(e){
    var f = e.target.closest('button[data-f]'); if (f){
      ST.f = ST.f === f.dataset.f && f.dataset.f !== 'all' ? 'all' : f.dataset.f;
      if (f.dataset.f === 'all') ST.dir = 'all'; else if (ST.f === 'arr') ST.dir = 'A'; else if (ST.f !== 'all') ST.dir = 'D';
      UI.hist(listUrl()); return renderOverview();
    }
    /* a direction that the picked tile cannot show drops the tile */
    var d = e.target.closest('button[data-dir]'); if (d){ ST.dir = d.dataset.dir; if (DONLY[ST.f] && ST.dir === 'A' || ST.f === 'arr' && ST.dir === 'D') ST.f = 'all'; UI.hist(listUrl()); return renderOverview(); }
    if (e.target.closest('[data-clear]')){ ST.f = 'all'; ST.dir = 'all'; ST.q = ''; UI.hist(listUrl()); renderOverview(); return $('fl-q').focus(); }
    var o = e.target.closest('[data-open]'); if (o) open(o.dataset.open);
  });
  $('ov').addEventListener('input', function(e){ if (e.target.id === 'fl-q'){ ST.q = e.target.value; UI.hist(listUrl()); refresh(); } });
  document.addEventListener('keydown', function(e){
    if (ST.mode !== 'one' || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey || $('modal')) return;
    if (e.key === 'Escape') return back();
    if (e.key === 'j' || e.key === 'k') step(e.key === 'j' ? 1 : -1);
  });

  /* deep links: ?no=EK 501 · ?uld=… (its flight) · ?dir=A · ?f=issues · ?q=… */
  fromUrl(P);
  var want = P.get('no') || (P.get('uld') && (byId(P.get('uld')) || {}).flight);
  if (want && F(want)) open(want); else render();
  /* browser Back / Forward inside the module */
  UI.onPop(function(Q){ if (Q.get('no') && F(Q.get('no'))) return open(Q.get('no')); fromUrl(Q); back(); });
})();
