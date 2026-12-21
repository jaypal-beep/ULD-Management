/* Reports — how is the operation doing, and the numbers to send on
   (FRD §3.1 analytics, FR-075 export, PRD A4).
   Same two steps as the other screens, in the ULD Registry frame:
     1. Overview — tabs per report category, search + Period, the nine
        headline figures (value · change against the previous period · trend),
        then the report catalogue as cards. Nothing is open yet.
     2. One report — back · its own filters (period, owner, zone, group by) ·
        key figures · chart · table · Export CSV (a real file); XLSX / PDF and
        Schedule e-mail are mocked.
   Figures come from the prototype's data (owners, zones, dwell, work orders
   and their cost, alerts against their deadlines, camera accuracy). Trends
   over time are generated but always end at today's real value. */
(function(){
  var M = window.MOCK, $ = function(id){ return document.getElementById(id); };
  var P = new URLSearchParams(location.search);
  var ST = { mode:'list', cat:'all', q:'', period:P.get('period') || '7d', rep:null, owner:'', zone:'', by:'owner', peek:null, pf:{ owner:'', zone:'', by:'owner' } };   /* peek = { rep, kpi } shown in the side panel */
  var NOW = Date.now(), HR = 3600e3, DAY = 24 * HR;
  var PER = { '24h':{ n:24, label:'Last 24 h', ms:DAY, prev:'the 24 h before' }, '7d':{ n:7, label:'Last 7 days', ms:7 * DAY, prev:'the week before' }, '30d':{ n:30, label:'Last 30 days', ms:30 * DAY, prev:'the 30 days before' } };
  if (!PER[ST.period]) ST.period = '7d';   /* an unknown ?period= falls back to the default */
  if (P.get('cat')) ST.cat = P.get('cat');
  if (P.get('q')) ST.q = P.get('q');
  var CAT = { inv:{ label:'Inventory', ck:'review' }, mnt:{ label:'Maintenance', ck:'approval' }, vis:{ label:'Tracking & vision', ck:'ai' }, ops:{ label:'Operations', ck:'loc' } };
  /* one icon per category — the tile on each report card */
  var RIC = {
    inv:'<path d="M21 16V8a2 2 0 00-1-1.7l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.7l7 4a2 2 0 002 0l7-4a2 2 0 001-1.7z"/><path d="M3.3 7L12 12l8.7-5M12 22V12"/>',
    mnt:'<path d="M14.7 6.3a4 4 0 00-5.4 5.4L3.5 17.5a1.8 1.8 0 002.5 2.5l5.8-5.8a4 4 0 005.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
    vis:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    ops:'<path d="M3 3v18h18"/><path d="M8 17v-5M13 17V8M18 17v-9"/>',
    log:'<path d="M3 12a9 9 0 109-9 9.7 9.7 0 00-6.7 2.7L3 8"/><path d="M3 3v5h5M12 7v5l4 2"/>'
  };
  function ric(k){ return '<span class="rc-ic" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' + (RIC[k] || RIC.ops) + '</svg></span>'; }

  /* ── data helpers ───────────────────────────────────────────────── */
  function fleet(){ return M.ulds.filter(function(u){ return u.ops !== 'Retired' && (!ST.owner || u.owner === ST.owner); }); }
  function ground(){ return fleet().filter(function(u){ return u.zone !== 'FLT' && (!ST.zone || u.zone === ST.zone); }); }
  function avail(){ return ground().filter(function(u){ return INV.IS.available(u); }); }
  function wos(){ return (M.workOrders || []).filter(function(w){ var u = M.ulds.filter(function(x){ return x.id === w.uld; })[0]; return !ST.owner || (u && u.owner === ST.owner); }); }
  function pct(a, b){ return b ? a / b * 100 : 0; }
  function inr(n){ return '₹' + Math.round(n).toLocaleString('en-IN'); }
  /* a deterministic trend that ends at today's value */
  function trend(end, n, amp, seed, dec){
    var out = [];
    for (var i = 0; i < n; i++){
      var w = (n - 1 - i) / Math.max(1, n - 1), v = end * (1 + amp * w * (Math.sin((i + seed) * 1.3) * .6 + Math.cos((i * 7 + seed) % 11) * .4) + amp * .35 * w);
      out.push(+v.toFixed(dec == null ? 1 : dec));
    }
    out[n - 1] = +(+end).toFixed(dec == null ? 1 : dec);
    return out;
  }
  function labels(){
    var p = PER[ST.period], L = [];
    for (var i = p.n - 1; i >= 0; i--){
      var d = new Date(NOW - i * (ST.period === '24h' ? HR : DAY) + (SHELL.tz() === 'IST' ? 330 * 60000 : 0));
      L.push(ST.period === '24h' ? String(d.getUTCHours()).padStart(2, '0') + ':00' : d.getUTCDate() + ' ' + ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getUTCMonth()]);
    }
    return L;
  }

  /* ── the nine headline figures (FRD §3.1) ───────────────────────── */
  function kpis(){
    var F = fleet(), A = avail(), G = ground(), n = PER[ST.period].n;
    var idle = A.filter(function(u){ return u.dwellH >= 48; }).length;
    var avgDwell = A.reduce(function(s, u){ return s + (u.dwellH || 0); }, 0) / Math.max(1, A.length);
    var miss = F.filter(INV.IS.missing).length, inUse = F.filter(function(u){ return /Assigned|Built-up|Loaded|In-flight/.test(u.ops); }).length;
    var W = wos(), opened = W.filter(function(w){ return NOW - w.openedAt < PER[ST.period].ms; }).length;
    var costed = W.filter(function(w){ return w.parts && w.parts.length; }), avgCost = costed.reduce(function(s, w){ return s + WSH.cost(w).total; }, 0) / Math.max(1, costed.length);
    var bad = {}; G.forEach(function(u){ if (u.recon || u.flags.indexOf('Misplaced') >= 0 || u.flags.indexOf('Custody mismatch') >= 0) bad[u.id] = 1; });
    var T = M.modelTrend || { ocr:[98] };
    return [
      { k:'ageing', rep:'dwell', label:'Inventory ageing', v:avgDwell, f:Math.round(avgDwell) + ' h', s:'avg idle time of available units', good:'down', amp:.18 },
      { k:'idle', rep:'dwell', label:'Idle over 48 h', v:idle, f:String(idle), s:'available units past the dwell limit', good:'down', amp:.3, dec:0 },
      { k:'cycle', rep:'util', label:'Cycle time', v:3.4, f:'3.4 d', s:'arrival to next departure (est.)', good:'down', amp:.12 },
      { k:'loss', rep:'loss', label:'Loss rate', v:pct(miss, F.length), f:pct(miss, F.length).toFixed(2) + '%', s:miss + ' missing of ' + F.length, good:'down', amp:.5, dec:2 },
      { k:'damage', rep:'damage', label:'Damage rate', v:pct(opened, F.length), f:pct(opened, F.length).toFixed(1) + '%', s:opened + ' work orders opened', good:'down', amp:.25 },
      { k:'util', rep:'util', label:'Utilisation', v:pct(inUse, F.length), f:Math.round(pct(inUse, F.length)) + '%', s:'of the fleet assigned or flying', good:'up', amp:.08, dec:0 },
      { k:'repair', rep:'repair', label:'Repair cost', v:avgCost, f:inr(avgCost), s:'avg per work order', good:'down', amp:.15, dec:0 },
      { k:'vision', rep:'vision', label:'Vision accuracy', v:T.ocr[T.ocr.length - 1], f:T.ocr[T.ocr.length - 1] + '%', s:'ID reads read correctly by the cameras', good:'up', amp:.012, target:98 },
      { k:'recon', rep:'recon', label:'Reconciliation accuracy', v:pct(G.length - Object.keys(bad).length, G.length), f:pct(G.length - Object.keys(bad).length, G.length).toFixed(1) + '%', s:'records that match what was seen', good:'up', amp:.01, target:98 }
    ].map(function(x, i){ x.series = trend(x.v, n, x.amp * (ST.period === '30d' ? 1.6 : ST.period === '24h' ? .45 : 1), i + 2 + n, x.dec); x.prev = x.series[0]; return x; });   /* a longer period moves further */
  }
  function spark(S, cls){
    var lo = Math.min.apply(null, S), hi = Math.max.apply(null, S), r = hi - lo || 1, w = 120, h = 28;
    var pts = S.map(function(v, i){ return (i / (S.length - 1) * w).toFixed(1) + ',' + (h - 3 - (v - lo) / r * (h - 6)).toFixed(1); }).join(' ');
    return '<svg class="spk ' + cls + '" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true"><polyline points="' + pts + '"/></svg>';
  }
  function delta(x){
    var d = x.v - x.prev, rel = x.prev ? d / Math.abs(x.prev) * 100 : 0, better = (d < 0) === (x.good === 'down');
    if (Math.abs(rel) < .5) return { t:'no change', cls:'' };
    return { t:(d > 0 ? '▲ ' : '▼ ') + Math.abs(rel).toFixed(Math.abs(rel) < 10 ? 1 : 0) + '% vs ' + PER[ST.period].prev, cls:better ? 'ok' : 'p1' };
  }

  /* ── the reports ────────────────────────────────────────────────── */
  var ZB = [['< 6 h', 0, 6], ['6–24 h', 6, 24], ['1–2 d', 24, 48], ['2–3 d', 48, 72], ['3–7 d', 72, 168], ['> 7 d', 168, 1e9]];
  function byKey(L, key){ var o = {}; L.forEach(function(x){ var k = key(x); (o[k] = o[k] || []).push(x); }); return o; }
  function zn(z){ return z === 'FLT' ? 'In flight' : R.zoneName(z); }
  var REPORTS = [
    { k:'inv', cat:'inv', title:'Inventory by owner, type and location', q:'Whose ULDs are here, what kind, and where?', params:['owner', 'zone', 'by'],
      build:function(){
        var F = ST.by === 'zone' ? ground() : fleet().filter(function(u){ return !ST.zone || u.zone === ST.zone; });
        var key = ST.by === 'type' ? function(u){ return u.type; } : ST.by === 'zone' ? function(u){ return zn(u.zone); } : function(u){ return u.owner; };
        var G = byKey(F, key), rows = Object.keys(G).map(function(k){ var L = G[k];
          return [k, L.length, L.filter(INV.IS.serviceable).length, L.filter(INV.IS.available).length, L.filter(function(u){ return u.zone === 'FLT'; }).length, L.filter(INV.IS.maint).length]; }).sort(function(a, b){ return b[1] - a[1]; });
        return { fig:[['ULDs', F.length], ['Serviceable', Math.round(pct(F.filter(INV.IS.serviceable).length, F.length)) + '%'], ['Available', F.filter(INV.IS.available).length], ['Groups', rows.length]],
          chart:bars(rows.slice(0, 14).map(function(r){ return r[0]; }), [['Available', rows.slice(0, 14).map(function(r){ return r[3]; }), '--st-unasg'], ['Assigned or in flight', rows.slice(0, 14).map(function(r){ return r[1] - r[3] - r[5]; }), '--st-asg'], ['Under repair', rows.slice(0, 14).map(function(r){ return r[5]; }), '--st-repair']], true),
          cols:[{ owner:'Owner', type:'Type', zone:'Zone' }[ST.by], 'ULDs', 'Serviceable', 'Available', 'In flight', 'Under repair'], rows:rows };
      } },
    { k:'dwell', cat:'inv', title:'Dwell & ageing', q:'How long do available units sit before they are used?', params:['owner', 'zone'],
      build:function(){
        var A = avail(), B = ZB.map(function(b){ return A.filter(function(u){ return u.dwellH >= b[1] && u.dwellH < b[2]; }).length; });
        var G = byKey(A, function(u){ return zn(u.zone); }), rows = Object.keys(G).map(function(k){ var L = G[k], avg = L.reduce(function(s, u){ return s + u.dwellH; }, 0) / L.length;
          return [k, L.length, Math.round(avg) + ' h', L.filter(function(u){ return u.dwellH >= 48; }).length, Math.round(Math.max.apply(null, L.map(function(u){ return u.dwellH; }))) + ' h']; }).sort(function(a, b){ return b[3] - a[3] || b[1] - a[1]; });
        return { fig:[['Available', A.length], ['Over 48 h', A.filter(function(u){ return u.dwellH >= 48; }).length], ['Avg idle', Math.round(A.reduce(function(s, u){ return s + u.dwellH; }, 0) / Math.max(1, A.length)) + ' h'], ['Over 7 days', B[5]]],
          /* the Dashboard's ageing scale: green → amber → orange → crimson */
          chart:Object.assign(bars(ZB.map(function(b){ return b[0]; }), [['Available units', B, '--f-done', ['--f-done', '--f-done', '--f-risk', '--f-warn', '--f-late', '--f-late']]]),
            { lg:[['--f-done', 'Under 24 h'], ['--f-risk', '1–2 days'], ['--f-warn', 'Over 48 h limit'], ['--f-late', 'Over 3 days']] }),
          cols:['Zone', 'Available', 'Avg idle', 'Over 48 h', 'Longest'], rows:rows };
      } },
    { k:'loss', cat:'inv', title:'Missing & loss rate', q:'How many units are lost, and where were they last seen?', params:['owner', 'zone'],
      build:function(){
        var F = fleet().filter(function(u){ return !ST.zone || u.zone === ST.zone; }), Mi = F.filter(INV.IS.missing), n = PER[ST.period].n;
        return { fig:[['Missing now', Mi.length], ['Loss rate', pct(Mi.length, F.length).toFixed(2) + '%'], ['Not seen > 3 days', Mi.filter(function(u){ return u.lastSeenMin > 72 * 60; }).length], ['Fleet', F.length]],
          chart:line(labels(), [['Missing units', trend(Mi.length, n, .6, 3, 0), '--p1']]),
          cols:['ULD', 'Owner', 'Last seen in', 'Last seen', 'Held by'], rows:Mi.map(function(u){ return [R.uldId(u.id), u.owner, zn(u.zone), R.ago(u.lastSeenMin), u.custodian]; }) };
      } },
    { k:'damage', cat:'mnt', title:'Damage rate & categories', q:'What gets damaged, and who finds it — the cameras or people?', params:['owner'],
      build:function(){
        var W = wos(), G = byKey(W, function(w){ return w.comp; }), comps = Object.keys(G).sort(function(a, b){ return G[b].length - G[a].length; });
        var vis = comps.map(function(c){ return G[c].filter(function(w){ return w.found === 'Vision'; }).length; }), man = comps.map(function(c, i){ return G[c].length - vis[i]; });
        var tv = vis.reduce(function(a, b){ return a + b; }, 0);
        return { fig:[['Work orders', W.length], ['Found by vision', Math.round(pct(tv, W.length)) + '%'], ['Damage rate', pct(W.length, fleet().length).toFixed(1) + '%'], ['Top part', comps[0] || '—']],
          chart:bars(comps, [['✦ Vision', vis, '--sc-amber-chart'], ['Inspection', man, '--sc-slate-chart']], true),
          cols:['Damaged part', 'Work orders', 'Found by vision', 'Found at inspection', 'Share'], rows:comps.map(function(c, i){ return [c, G[c].length, vis[i], man[i], Math.round(pct(G[c].length, W.length)) + '%']; }) };
      } },
    { k:'repair', cat:'mnt', title:'Repair cost & turnaround', q:'What do repairs cost, and how long do units stay out?', params:['owner'],
      build:function(){
        var W = wos(), G = byKey(W.filter(function(w){ return w.parts && w.parts.length; }), function(w){ return w.comp; }), comps = Object.keys(G);
        var rel = W.filter(function(w){ return w.stage === 'Released' && !w.writtenOff; }), tat = rel.reduce(function(s, w){ return s + WSH.ageH(w); }, 0) / Math.max(1, rel.length);
        var rows = comps.map(function(c){ var L = G[c], avg = L.reduce(function(s, w){ return s + WSH.cost(w).total; }, 0) / L.length, R2 = W.filter(function(w){ return w.comp === c && w.stage === 'Released' && !w.writtenOff; });
          return [c, L.length, inr(avg), R2.length ? Math.round(R2.reduce(function(s, w){ return s + WSH.ageH(w); }, 0) / R2.length) + ' h' : '—', W.filter(function(w){ return w.comp === c && w.stage !== 'Released' && WSH.sla(w).over; }).length, avg]; }).sort(function(a, b){ return b[5] - a[5]; });
        var all = W.filter(function(w){ return w.parts && w.parts.length; }), tot = all.reduce(function(s, w){ return s + WSH.cost(w).total; }, 0);
        return { fig:[['Estimated spend', inr(tot)], ['Avg per repair', inr(tot / Math.max(1, all.length))], ['Avg turnaround', Math.round(tat) + ' h'], ['Over repair SLA', W.filter(function(w){ return w.stage !== 'Released' && WSH.sla(w).over; }).length]],
          chart:bars(rows.map(function(r){ return r[0]; }), [['Avg cost (₹)', rows.map(function(r){ return Math.round(r[5]); }), '--info']]),
          cols:['Damaged part', 'Repairs costed', 'Avg cost', 'Avg turnaround', 'Over SLA now'], rows:rows.map(function(r){ return r.slice(0, 5); }) };
      } },
    { k:'util', cat:'ops', title:'Utilisation & cycle time', q:'How much of each owner’s fleet is working?', params:['owner'],
      build:function(){
        var F = fleet(), G = byKey(F, function(u){ return u.owner; }), n = PER[ST.period].n;
        var use = function(L){ return L.filter(function(u){ return /Assigned|Built-up|Loaded|In-flight/.test(u.ops); }).length; };
        var rows = Object.keys(G).map(function(k){ var L = G[k]; return [k, L.length, Math.round(pct(use(L), L.length)) + '%', L.filter(function(u){ return u.zone === 'FLT'; }).length, L.filter(function(u){ return INV.IS.available(u) && u.dwellH >= 48; }).length]; }).sort(function(a, b){ return b[1] - a[1]; });
        return { fig:[['Utilisation', Math.round(pct(use(F), F.length)) + '%'], ['In flight', F.filter(function(u){ return u.zone === 'FLT'; }).length], ['Cycle time', '3.4 d'], ['Idle > 48 h', F.filter(function(u){ return INV.IS.available(u) && u.dwellH >= 48; }).length]],
          chart:line(labels(), [['Utilisation %', trend(pct(use(F), F.length), n, .08, 5, 0), '--info']]),
          cols:['Owner', 'Fleet', 'In use', 'In flight', 'Idle > 48 h'], rows:rows };
      } },
    { k:'recon', cat:'vis', title:'Reconciliation history', q:'Does the record match what the cameras see — and is it getting better?', params:[],
      build:function(){
        var r = M.recon, G = ground(), rows = M.zones.map(function(z){ var L = G.filter(function(u){ return u.zone === z.id; }), bad = L.filter(function(u){ return u.recon || u.flags.indexOf('Misplaced') >= 0 || u.flags.indexOf('Custody mismatch') >= 0; }).length;
          return [z.name, L.length, bad, pct(L.length - bad, L.length).toFixed(1) + '%']; }).sort(function(a, b){ return b[2] - a[2]; });
        return { fig:[['Expected', r.expected], ['Observed', r.observed], ['Open differences', r.unresolved], ['Waived 24 h', M.reconWaived.filter(function(w){ return w.h < 24; }).length]],
          chart:line(r.trendHrs, [['Expected', r.trendExp, '--ink-3', 'dashed'], ['Observed', r.trendObs, '--info']]),
          cols:['Zone', 'On the ground', 'Differences', 'Accuracy'], rows:rows, note:'Hourly checks for the last 24 h, whatever the period.' };
      } },
    { k:'vision', cat:'vis', title:'Vision accuracy by camera & zone', q:'Which cameras and zones read IDs reliably?', params:[],
      build:function(){
        var C = M.cams || [], G = byKey(C, function(c){ return c.zone; }), rows = Object.keys(G).map(function(z){ var L = G[z], avg = L.reduce(function(s, c){ return s + c.acc; }, 0) / L.length, lo = L.slice().sort(function(a, b){ return a.acc - b.acc; })[0];
          return [zn(z), L.length, avg.toFixed(1) + '%', lo.id + ' · ' + lo.acc.toFixed(1) + '%', L.filter(function(c){ return c.acc < 98; }).length, avg]; }).sort(function(a, b){ return a[5] - b[5]; });
        var T = M.modelTrend;
        return { fig:[['OCR accuracy', T.ocr[T.ocr.length - 1] + '%'], ['Damage precision', T.dmg[T.dmg.length - 1] + '%'], ['Cameras below 98 %', C.filter(function(c){ return c.acc < 98; }).length], ['Auto-accept at', M.models.autoAccept + '%']],
          chart:Object.assign(bars(rows.map(function(r){ return r[0]; }), [['Avg ID accuracy %', rows.map(function(r){ return +r[5].toFixed(1); }), '--ok', rows.map(function(r){ return r[5] < 98 ? '--p2' : null; })]], false, 94),
            { lg:[['--ok', '98 % or better'], ['--p2', 'Below 98 %']] }),
          cols:['Zone', 'Cameras', 'Avg accuracy', 'Lowest camera', 'Below 98 %'], rows:rows.map(function(r){ return r.slice(0, 5); }) };
      } },
    { k:'alerts', cat:'ops', title:'Alert response performance', q:'Are alerts acknowledged and closed within their targets?', params:[],
      build:function(){
        var A = M.alerts.map(function(a){ return { a:a, e:PRI.evaluate(a.type, a.ctx, a.min, a.acked) }; }), G = byKey(A, function(x){ return x.a.type; });
        var rows = Object.keys(G).map(function(t){ var L = G[t]; return [t, L[0].e.sev, L.length, L.filter(function(x){ return x.a.acked; }).length, L.filter(function(x){ return x.e.breachIn < 0; }).length, Math.round(L.reduce(function(s, x){ return s + x.a.min; }, 0) / L.length) + ' min']; })
          .sort(function(a, b){ return b[4] - a[4] || b[2] - a[2]; });
        var sev = ['Critical', 'High', 'Medium'], onT = sev.map(function(s){ return A.filter(function(x){ return x.e.sev === s && x.e.breachIn >= 0; }).length; }), late = sev.map(function(s){ return A.filter(function(x){ return x.e.sev === s && x.e.breachIn < 0; }).length; });
        var closed = (M.alertsClosed || []).length;
        return { fig:[['Open alerts', A.length], ['On time', Math.round(pct(A.filter(function(x){ return x.e.breachIn >= 0; }).length, A.length)) + '%'], ['Overdue', A.filter(function(x){ return x.e.breachIn < 0; }).length], ['Closed this session', closed]],
          chart:bars(sev, [['Within target', onT, '--ok'], ['Overdue', late, '--p1']], true),
          cols:['Alert type', 'Severity', 'Open', 'Acknowledged', 'Overdue', 'Avg age'], rows:rows };
      } },
    { k:'audit', cat:'ops', title:'Audit & override log', q:'Who changed what — and which decisions went against a rule or the AI?', params:[], link:'audit-log.html?period=7d',
      build:function(){ return null; } }
  ];
  function rep(k){ return REPORTS.filter(function(r){ return r.k === k; })[0]; }

  /* ── charts ─────────────────────────────────────────────────────── */
  var pendingChart = null;
  function bars(cats, series, stack, min){ return { kind:'bar', cats:cats, series:series, stack:stack, min:min }; }
  function line(cats, series){ return { kind:'line', cats:cats, series:series }; }
  function draw(spec, id){
    var el = $(id || 'rp-chart'); if (!el || !spec) return;
    Charts.disposeIn(el.parentNode);
    var bar = spec.kind === 'bar', S = spec.series, one = S.length === 1;
    var horiz = bar && (spec.cats.length > 7 || (id === 'rp-pchart2' && spec.cats.length > 4));   /* narrow panel: long category names read better as rows */
    /* 29 Oct 2026, the Dashboard bar chart: rows on their side get a fixed room each (the Dashboard's phone layout) */
    el.style.height = horiz ? Math.max(200, spec.cats.length * 34 + (one ? 34 : 60)) + 'px' : '';
    /* values as people write them: ₹1,23,400 · 98.8% · 1,234 */
    var dec = S.some(function(s){ return s[1].some(function(v){ return v % 1; }); }) ? 1 : 0;   /* one decimal for all when any value has one (98.8% · 99.0%) */
    var fmt = function(v, name){ v = +v || 0; return /₹/.test(name) ? '₹' + Math.round(v).toLocaleString('en-IN') : /%/.test(name) ? v.toFixed(dec) + '%' : v.toLocaleString('en-IN', { maximumFractionDigits:1 }); };
    var tots = spec.cats.map(function(x, i){ return S.reduce(function(t, s){ return t + (+s[1][i] || 0); }, 0); });
    var all = spec.stack ? tots : S.reduce(function(a, s){ return a.concat(s[1]); }, []);
    var hi = Math.max.apply(null, all.concat([1]));
    var nice = function(v){ var m = Math.pow(10, Math.floor(Math.log10(v))), f = v / m; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * m; };
    var top = spec.min != null ? Math.ceil(hi + (hi - spec.min) * .15) : nice(hi * 1.15);   /* room for the value at the end of the longest bar */
    /* the key under the chart (Dashboard style): the series, or the colour scale the report gives (spec.lg) */
    var lgEl = el.nextElementSibling && el.nextElementSibling.classList.contains('rp-lg') ? el.nextElementSibling : null;
    if (!lgEl){ lgEl = document.createElement('div'); lgEl.className = 'lgs rp-lg'; el.parentNode.insertBefore(lgEl, el.nextSibling); }
    var LG = spec.lg || (one ? [] : S.map(function(s){ return [s[2], s[0], s[3]]; }));
    lgEl.hidden = !LG.length;
    lgEl.innerHTML = LG.map(function(x){ return '<span class="lg"><i style="' + (x[2] === 'dashed' ? 'height:0;background:none;border-top:2px dashed var(' + x[0] + ');box-shadow:none;border-radius:0' : 'background:var(' + x[0] + ')') + '"></i>' + window.R.esc(x[1]) + '</span>'; }).join('');
    Charts.mk(el, function(){
      var c = Charts.cssv;
      var cat = Object.assign(Charts.axis(), { type:'category', data:spec.cats, axisLabel:Charts.lbl(bar ? { interval:0, width:110, overflow:'truncate', margin:12 } : { interval:Math.max(0, Math.ceil(spec.cats.length / 6) - 1), margin:12 }), boundaryGap:true   /* lines: about six time labels, never on top of each other; side room so the first value label clears the axis */ });
      /* big numbers as 5k · 10k so the axis labels never run into each other in the narrow panel */
      var val = Object.assign(Charts.axis(), { type:'value', min:spec.min, max:bar ? top : null, splitNumber:4, splitLine:Charts.dash(),
        axisLabel:Charts.lbl({ hideOverlap:true, formatter:function(v){ return Math.abs(v) >= 1000 ? (v / 1000).toLocaleString('en-IN') + 'k' : v; } }) });
      /* 3 Nov 2026, the Dashboard chart look: every colour has a meaning (status base colours, --info for a plain measure);
         square ends, no outline, no track — the hovered row gets the grey band and the rest steps back */
      var key = function(k){ return c(k); };
      var bw = horiz ? 16 : '44%';
      var endLbl = { show:true, position:horiz ? 'right' : 'top', distance:6, color:c('--ink-2'), fontSize:12, fontWeight:700, fontFamily:'Manrope, sans-serif' };
      var series = spec.series.map(function(s, si){
        if (!bar) return s[3] !== 'dashed' ? Object.assign(Charts.area({ col:c(s[2]), fill:one, dots:s[1].length <= 12 }), { name:s[0], data:s[1],
            label:{ show:one && s[1].length <= 12, position:'top', distance:9, color:c('--ink-2'), fontSize:12, fontWeight:700, fontFamily:'Manrope, sans-serif', formatter:function(p){ return fmt(p.value, s[0]); } } }) :
          { name:s[0], type:'line', data:s[1], smooth:.25, showSymbol:false, symbol:'circle', symbolSize:9, emphasis:{ itemStyle:{ borderColor:c('--panel'), borderWidth:2 } }, lineStyle:{ width:2, color:c(s[2]), type:s[3] || 'solid' }, itemStyle:{ color:c(s[2]) } };
        var last = si === S.length - 1;
        return Object.assign({ name:s[0], type:'bar', stack:spec.stack ? 't' : null, barWidth:bw, barMaxWidth:40, z:2, cursor:'default',
          itemStyle:{ color:key(s[2]), borderRadius:0, borderWidth:0 },
          /* the value at the end of each bar — the bar's total when it is stacked */
          label:last ? Object.assign({}, endLbl, { formatter:function(p){ return fmt(spec.stack ? tots[p.dataIndex] : p.value, s[0]); } }) : { show:false },
          data:s[1].map(function(v, i){ var k = (s[3] && s[3][i]) || s[2]; return { value:v, itemStyle:{ color:c(k), borderRadius:0 } }; }) }, Charts.lift());
      });
      var off = 0;
      return Object.assign(Charts.base(), {
        grid:{ left:8, right:horiz ? 56 : 16, top:horiz ? 6 : 24, bottom:horiz ? 6 : 10, containLabel:true },
        legend:{ show:false },   /* the key is drawn under the chart */
        tooltip:Object.assign(Charts.base().tooltip, { trigger:'axis', axisPointer:bar ? Charts.band() : Charts.cross(),
          formatter:function(ps){ ps = ps.filter(function(p){ return p.seriesName !== 'Track'; }); if (!ps.length) return '';
            var i = ps[0].dataIndex, tot = tots[i], hv = Charts.hovered(el);
            var dot = function(p){ var s = S[p.seriesIndex - off], k = s[3] && s[3][p.dataIndex]; return k ? c(k) : key(s[2]); };
            if (one) return Charts.tip({ t:ps[0].axisValue, totalLabel:ps[0].seriesName, total:fmt(ps[0].value, ps[0].seriesName) });
            /* stacked: title · Total · each part, number then its share; lines: each series' value */
            return Charts.tip({ t:ps[0].axisValue, totalLabel:spec.stack ? 'Total' : null, total:spec.stack ? fmt(tot, '') : null,
              rows:ps.map(function(p){ return { c:dot(p), n:p.seriesName, v:fmt(p.value, p.seriesName), s:spec.stack ? (tot ? Math.round(p.value / tot * 100) + '%' : '0%') : null, on:p.seriesIndex === hv }; }) }); } }),
        xAxis:horiz ? val : cat, yAxis:horiz ? Object.assign(cat, { inverse:true }) : val,
        series:series
      });
    }, null, { rows:bar });
  }

  /* ── step 1 · overview ──────────────────────────────────────────── */
  function renderOverview(){
    if (ST.cat !== 'all' && !CAT[ST.cat]) ST.cat = 'all';
    /* search ignores case and spaces, and also finds the category; the tab counts follow it */
    var K = kpis(), q = ST.q.replace(/\s+/g, '').toLowerCase(), hit = function(r){ return !q || (r.title + r.q + CAT[r.cat].label).replace(/\s+/g, '').toLowerCase().indexOf(q) >= 0; };
    var list = REPORTS.filter(function(r){ return (ST.cat === 'all' || r.cat === ST.cat) && hit(r); });
    if (ST.peek && ST.peek.kpi == null && !list.some(function(r){ return r.k === ST.peek.rep; })) ST.peek = null;   /* a report card that drops out of the list closes */
    var tab = function(k, label){ var n = REPORTS.filter(function(r){ return (k === 'all' || r.cat === k) && hit(r); }).length, on = ST.cat === k;
      return '<button type="button" role="tab" class="rtab' + (on ? ' on' : '') + '" data-cat="' + k + '" aria-selected="' + on + '">' + label + '<span class="n">' + n + '</span></button>'; };
    $('ov').innerHTML = '<header><h2 id="h-ov">Reports</h2><span class="hint">' + REPORTS.length + ' reports · data as of ' + clock() + ' ' + SHELL.tz() + '</span><span class="sp"></span>' +
        '<button type="button" class="abtn" data-x="kpicsv">Export headline figures</button></header>' +
      '<div class="pbody reg-body rp-body">' +
        '<div class="rtabs" role="tablist" aria-label="Report category">' + tab('all', 'All reports') + Object.keys(CAT).map(function(k){ return tab(k, CAT[k].label); }).join('') + '</div>' +
        '<div class="rbar"><label class="bigsearch"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>' +
            '<input id="rp-q" type="search" placeholder="Find a report — e.g. repair cost, missing, owner" autocomplete="off" aria-label="Find a report" value="' + R.esc(ST.q) + '"></label>' +
          '<div class="rfil">' + periodSel() + (ST.q.trim() || ST.cat !== 'all' || ST.period !== '7d' ? '<button class="rclear" type="button" data-x="oclear">Clear all</button>' : '') + '</div></div>' +
        '<section class="rsec"><h4>Report catalogue · ' + list.length + '</h4>' + (list.length ? '<div class="rcat">' + list.map(function(r){
          var C = CAT[r.cat], b = r.build(), fig = b ? b.fig[0] : null;
          return '<button type="button" class="rcard c-' + C.ck + (ST.peek && ST.peek.kpi == null && ST.peek.rep === r.k ? ' sel' : '') + '" data-open="' + r.k + '">' +
            '<span class="rc-top">' + ric(r.link ? 'log' : r.cat) + '<span class="rc-id"><b>' + R.esc(r.title) + '</b><span>' + C.label + '</span></span></span><span class="rq">' + R.esc(r.q) + '</span>' +
            '<span class="rf2">' + (fig ? '<i>' + fig[0] + '</i><em>' + fig[1] + '</em>' : '<i>Opens the</i><em class="w">Audit Trail</em>') + '<span class="go">View <i>→</i></span></span></button>'; }).join('') + '</div>' :
          '<div class="nores"><h3>No report matches' + (ST.q.trim() ? ' “' + R.esc(ST.q.trim()) + '”' : '') + '</h3><p>Try another word' + (ST.cat !== 'all' ? ', or look in all categories' : '') + '.</p><button class="abtn" type="button" data-x="oclear">Clear search' + (ST.cat !== 'all' ? ' · all reports' : '') + '</button></div>') + '</section>' +
        '<section class="rsec"><h4>Headline figures · ' + PER[ST.period].label.toLowerCase() + '</h4><div class="kgrid">' + K.map(function(x, i){
          var d = delta(x), tone = d.cls === 'ok' ? 'up' : d.cls === 'p1' ? 'down' : 'flat';
          var on = ST.peek && ST.peek.kpi === i;
          return '<button type="button" class="kfig t-' + tone + (on ? ' sel' : '') + '" data-open="' + x.rep + '" data-kpi="' + i + '" aria-pressed="' + !!on + '">' +
            '<span class="kt"><span class="kl">' + x.label + '</span><span class="kpill" title="' + R.esc(d.t) + '">' + (d.cls ? d.t.split(' vs ')[0] : '— no change') + '</span></span>' +
            '<span class="kv"><b>' + x.f + '</b><span class="kvs">vs ' + PER[ST.period].prev + (x.target != null ? ' · target ' + x.target + ' %' : '') + '</span></span>' +
            '<span class="kch" id="kc-' + i + '" aria-hidden="true"></span>' +
            '<span class="kfoot"><span>' + R.esc(x.s) + '</span><span class="go">Report →</span></span></button>'; }).join('') + '</div></section>' +
      '</div>';
    Charts.disposeIn($('ov')); drawKpis(K); peekPanel();
  }

  /* the side panel: a summary of the figure or report, docked like the Registry inspector */
  function peek(k, kpi){
    var r = rep(k); if (!r) return;
    if (r.link && kpi == null){ location.href = r.link; return; }
    if (!ST.peek || ST.peek.rep !== k) ST.pf = { owner:'', zone:'', by:'owner' };
    ST.peek = { rep:k, kpi:kpi == null ? null : +kpi };
    $('ov').querySelectorAll('.kfig.sel,.rcard.sel').forEach(function(x){ x.classList.remove('sel'); x.setAttribute('aria-pressed', 'false'); });
    var el = kpi != null ? $('ov').querySelector('.kfig[data-kpi="' + kpi + '"]') : $('ov').querySelector('.rcard[data-open="' + k + '"]');
    if (el){ el.classList.add('sel'); el.setAttribute('aria-pressed', 'true'); }
    peekPanel();
  }
  function closePeek(){ ST.peek = null; $('ov').querySelectorAll('.kfig.sel,.rcard.sel').forEach(function(x){ x.classList.remove('sel'); }); peekPanel(); }
  /* build a report with the panel's own filters, leaving the overview's alone */
  function withPF(fn){ var k = { owner:ST.owner, zone:ST.zone, by:ST.by }; ST.owner = ST.pf.owner; ST.zone = ST.pf.zone; ST.by = ST.pf.by; try { return fn(); } finally { ST.owner = k.owner; ST.zone = k.zone; ST.by = k.by; } }
  /* the side panel holds the whole report — no second click to a separate page */
  function peekPanel(){
    var box = $('rp-det'), pk = ST.peek, reg = $('rpreg');
    if (!pk){ reg.classList.remove('with-insp'); box.hidden = true; box.innerHTML = ''; return; }
    var r = rep(pk.rep), C = CAT[r.cat], x = pk.kpi != null ? kpis()[pk.kpi] : null, b = r.link ? null : withPF(function(){ return r.build(); }), d = x ? delta(x) : null;
    var st = d ? (d.cls === 'ok' ? 'ok' : d.cls === 'p1' ? 'no' : 'busy') : 'busy';
    var row = function(k, v, sub){ return '<div class="ir"><span class="ik">' + k + '</span><span class="iv">' + v + (sub ? '<i>' + sub + '</i>' : '') + '</span></div>'; };
    var owners = Object.keys(M.ulds.reduce(function(o, u){ o[u.owner] = 1; return o; }, {})).sort();
    var sel = function(id, label, val, opts){ return '<label class="rf' + (val ? ' on' : '') + '"><span class="sr">' + label + '</span><select id="' + id + '" aria-label="' + label + '"><option value="">' + label + ': all</option>' +
      opts.map(function(o){ return '<option value="' + o[0] + '"' + (val === o[0] ? ' selected' : '') + '>' + R.esc(o[1]) + '</option>'; }).join('') + '</select></label>'; };
    var P2 = r.params || [];
    var filters = (P2.indexOf('owner') >= 0 ? sel('pp-owner', 'Owner', ST.pf.owner, owners.map(function(o){ return [o, o + ' · ' + ((M.ownerById[o] || {}).name || o)]; })) : '') +
      (P2.indexOf('zone') >= 0 ? sel('pp-zone', 'Zone', ST.pf.zone, M.zones.map(function(z){ return [z.id, z.name]; })) : '') +
      (P2.indexOf('by') >= 0 ? '<label class="rf on"><span class="sr">Group by</span><select id="pp-by" aria-label="Group by">' + [['owner', 'Owner'], ['type', 'Type'], ['zone', 'Zone']].map(function(o){ return '<option value="' + o[0] + '"' + (ST.pf.by === o[0] ? ' selected' : '') + '>Group by: ' + o[1] + '</option>'; }).join('') + '</select></label>' : '');
    reg.classList.add('with-insp'); box.hidden = false;
    box.innerHTML = '<header class="ih v-' + st + '"><div><div class="iid">' + R.esc(x ? x.label : r.title) + '</div><div class="isub">' + C.label + ' · ' + (x ? R.esc(r.title) + ' · ' : '') + PER[ST.period].label + '</div></div>' +
        '<button class="xbtn" type="button" data-x="closep" aria-label="Close" title="Close · Esc"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></header>' +
      '<div class="ibody">' +
        (x ? '<div class="pkv"><b>' + x.f + '</b><span class="kpill ' + (d.cls || '') + '">' + (d.cls ? d.t.split(' vs ')[0] : 'no change') + '</span></div>' +
             '<div class="pkc" id="rp-pchart"></div>' +
             '<section class="isec"><h4>This figure</h4>' + row('Now', '<b>' + x.f + '</b>') + row('Start of period', fmtK(x.k, x.prev)) + row('Change', R.esc(d.t)) + (x.target != null ? row('Target', x.target + ' %', x.v >= x.target ? 'met' : 'below target') : '') + row('Meaning', R.esc(x.s)) + '</section>' : '') +
        (r.link ? '<p class="pkq">' + R.esc(r.q) + '</p>' : '<section class="isec prep">' + (x ? '<h4>The report · ' + R.esc(r.title) + '</h4>' : '') + '<p class="pkq">' + R.esc(r.q) + '</p>' +
          (filters ? '<div class="pfil">' + filters + (ST.pf.owner || ST.pf.zone ? '<button class="rclear" type="button" data-x="pclear">Clear</button>' : '') + '</div>' : '') +
          '<div class="pfig">' + b.fig.map(function(f){ return '<div><span>' + f[0] + '</span><b>' + R.esc(String(f[1])) + '</b></div>'; }).join('') + '</div>' +
          '<div class="pchart" id="rp-pchart2"></div>' + (b.note ? '<p class="anote">' + b.note + '</p>' : '') +
          '<div class="ptw"><table class="tbl pk-tbl"><thead><tr>' + b.cols.map(function(c, i){ return '<th' + (i ? ' class="r"' : '') + '>' + c + '</th>'; }).join('') + '</tr></thead><tbody>' +
            (b.rows.length ? b.rows.slice(0, 60).map(function(rw){ return '<tr>' + rw.map(function(v, i){ return '<td' + (i ? ' class="m r"' : '') + '>' + R.esc(String(v)) + '</td>'; }).join('') + '</tr>'; }).join('') :
              '<tr><td colspan="' + b.cols.length + '" class="mute">Nothing for these filters.</td></tr>') + '</tbody></table></div>' +
          '<p class="anote">' + b.rows.length + ' row' + (b.rows.length === 1 ? '' : 's') + (b.rows.length > 60 ? ' · showing 60 — the export has them all' : '') + ' · trends before today are modelled for the prototype.</p></section>') +
      '</div>' +
      '<div class="iacts">' + (r.link ? '<a class="abtn prim" href="' + r.link + '">Open the Audit Trail →</a>' :
        '<button class="abtn prim" type="button" data-x="csvp">Export CSV</button><div class="irow"><button class="abtn" type="button" data-x="xlsxp">XLSX</button><button class="abtn" type="button" data-x="pdfp">PDF</button><button class="abtn" type="button" data-x="mailp">Schedule e-mail…</button></div>') + '</div>';
    setTimeout(function(){ if (x) bigKpi(x); if (b) draw(b.chart, 'rp-pchart2'); }, 0);
  }
  /* the figure's chart in the panel, with dates and values */
  function bigKpi(x){
    var el = $('rp-pchart'); if (!el || !Charts.HAS) return;
    Charts.disposeIn(el.parentNode);
    var L = labels(), d = delta(x), tone = d.cls === 'ok' ? '--ok' : d.cls === 'p1' ? '--p1' : '--info';   /* no change = neutral */
    Charts.mk(el, function(){
      var c = Charts.cssv(tone), lo = Math.min.apply(null, x.series.concat(x.target != null ? [x.target] : [])), hi = Math.max.apply(null, x.series.concat(x.target != null ? [x.target] : [])), pad = (hi - lo) * .2 || 1;
      return Object.assign(Charts.base(), {
        grid:{ left:6, right:14, top:12, bottom:22, containLabel:true },
        tooltip:Object.assign(Charts.base().tooltip, { trigger:'axis', axisPointer:{ type:'line', lineStyle:{ color:hexA(c, .4), width:1, type:'dashed' } }, formatter:function(ps){ return kTip(x, L, ps[0].dataIndex); } }),
        xAxis:Object.assign(Charts.axis(), { type:'category', data:L, boundaryGap:false, axisLabel:Charts.lbl({ fontSize:11.5, margin:12, interval:Math.max(0, Math.ceil(L.length / 5) - 1) }) }),
        yAxis:Object.assign(Charts.axis(), { type:'value', min:+(lo - pad).toFixed(2), max:+(hi + pad).toFixed(2), splitNumber:3, splitLine:Charts.dash(), axisLabel:Charts.lbl({ fontSize:11.5, formatter:function(v){ return fmtK(x.k, v); } }) }),
        series:[{ type:'line', data:x.series, smooth:.35, showSymbol:false, lineStyle:{ width:2.4, color:c }, itemStyle:{ color:c },
          areaStyle:{ color:{ type:'linear', x:0, y:0, x2:0, y2:1, colorStops:[{ offset:0, color:hexA(c, .3) }, { offset:1, color:hexA(c, 0) }] } },
          markPoint:{ silent:true, symbol:'circle', symbolSize:9, label:{ show:false }, itemStyle:{ color:c, borderColor:Charts.cssv('--panel'), borderWidth:2.5 }, data:[{ coord:[x.series.length - 1, x.series[x.series.length - 1]] }] },
          markLine:x.target != null ? { symbol:'none', silent:true, label:{ formatter:'target ' + x.target + ' %', position:'insideEndTop', color:Charts.cssv('--ink-3'), fontSize:11.5 }, lineStyle:{ type:'dashed', color:Charts.cssv('--ink-3') }, data:[{ yAxis:x.target }] } : undefined }]
      });
    });
  }
  /* mini area charts for the headline figures: smooth line, soft gradient,
     today's point marked, the target as a dashed line, a tooltip per point */
  function hexA(col, a){
    col = (col || '').trim();
    if (col[0] === '#'){ var h = col.slice(1); if (h.length === 3) h = h.split('').map(function(c){ return c + c; }).join('');
      return 'rgba(' + parseInt(h.slice(0, 2), 16) + ',' + parseInt(h.slice(2, 4), 16) + ',' + parseInt(h.slice(4, 6), 16) + ',' + a + ')'; }
    var m = /rgba?\(([^)]+)\)/.exec(col); if (m){ var p = m[1].split(','); return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')'; }
    return col;
  }
  function fmtK(k, v){
    return k === 'ageing' ? Math.round(v) + ' h' : k === 'idle' ? Math.round(v) : k === 'cycle' ? v.toFixed(1) + ' d' : k === 'loss' ? v.toFixed(2) + '%' :
      k === 'repair' ? inr(v) : k === 'util' ? Math.round(v) + '%' : v.toFixed(1) + '%';
  }
  /* a headline figure's tooltip (29 Oct 2026, the Dashboard card): the date · the figure · the change since the
     start of the period, and the target when it has one */
  function kTip(x, L, i){
    var v = x.series[i], d = v - x.series[0], ft = function(n){ return fmtK(x.k, Math.abs(n)).replace(/%$/, ' points'); };   /* a change in a % figure is in points */
    return Charts.tip({ t:L[i], totalLabel:x.label, total:fmtK(x.k, v),
      totalSub:i ? (Math.abs(d) < 1e-9 ? 'Same as ' + L[0] : (d > 0 ? 'Up ' : 'Down ') + ft(d) + ' since ' + L[0]) : 'Start of the period',
      notes:x.target != null ? [{ t:(v >= x.target ? 'Meets' : 'Below') + ' the ' + x.target + ' % target', warn:v < x.target }] : [] });
  }
  function drawKpis(K){
    if (!window.Charts || !Charts.HAS) return;
    var L = labels();
    K.forEach(function(x, i){
      var el = $('kc-' + i); if (!el) return;
      var d = delta(x), tone = d.cls === 'ok' ? '--ok' : d.cls === 'p1' ? '--p1' : '--info';   /* no change = neutral */
      Charts.mk(el, function(){
        var c = Charts.cssv(tone), lo = Math.min.apply(null, x.series.concat(x.target != null ? [x.target] : [])), hi = Math.max.apply(null, x.series.concat(x.target != null ? [x.target] : [])), pad = (hi - lo) * .25 || 1;
        var data = x.series.map(function(v, j){ return j === x.series.length - 1 ? { value:v, symbol:'circle', symbolSize:8, itemStyle:{ color:c, borderColor:Charts.cssv('--panel'), borderWidth:2 } } : v; });
        return Object.assign(Charts.base(), {
          animationDuration:700, grid:{ left:0, right:14, top:10, bottom:4 },
          tooltip:Object.assign(Charts.base().tooltip, { trigger:'axis', axisPointer:{ type:'line', lineStyle:{ color:Charts.cssv('--edge-2') } },
            formatter:function(ps){ return kTip(x, L, ps[0].dataIndex); } }),
          xAxis:{ type:'category', data:L, boundaryGap:false, show:false },
          yAxis:{ type:'value', show:false, min:lo - pad, max:hi + pad },
          series:[{ type:'line', data:data, smooth:.35, showSymbol:false, symbol:'circle', lineStyle:{ width:2.4, color:c }, itemStyle:{ color:c },
            areaStyle:{ color:{ type:'linear', x:0, y:0, x2:0, y2:1, colorStops:[{ offset:0, color:hexA(c, .32) }, { offset:1, color:hexA(c, 0) }] } },
            markPoint:{ silent:true, symbol:'circle', symbolSize:9, label:{ show:false }, itemStyle:{ color:c, borderColor:Charts.cssv('--panel'), borderWidth:2.5 }, data:[{ coord:[x.series.length - 1, x.series[x.series.length - 1]] }] },
            markLine:x.target != null ? { symbol:'none', silent:true, label:{ show:false }, lineStyle:{ type:'dashed', width:1, color:Charts.cssv('--ink-3') }, data:[{ yAxis:x.target }] } : undefined }]
        });
      });
    });
  }
  function periodSel(){
    return '<label class="rf' + (ST.period !== '7d' ? ' on' : '') + '"><span class="sr">Period</span><select id="rp-period" aria-label="Period">' + Object.keys(PER).map(function(k){ return '<option value="' + k + '"' + (ST.period === k ? ' selected' : '') + '>Period: ' + PER[k].label + '</option>'; }).join('') + '</select></label>';
  }
  function clock(){ var d = new Date(NOW + (SHELL.tz() === 'IST' ? 330 * 60000 : 0)); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); }

  /* ── step 2 · one report ────────────────────────────────────────── */
  function open(k){
    var r = rep(k); if (!r) return back();
    if (r.link){ location.href = r.link; return; }
    ST.rep = k; ST.mode = 'one';
    UI.hist('?r=' + k + '&period=' + ST.period, 1);
    render(); window.scrollTo(0, 0);
  }
  function back(){ if (UI.histBack()) return; ST.mode = 'list'; ST.rep = null; UI.hist(location.pathname + (ST.period !== '7d' ? '?period=' + ST.period : '')); render(); }
  function renderOne(){
    var r = rep(ST.rep), C = CAT[r.cat], b = r.build();
    var owners = Object.keys(M.ulds.reduce(function(o, u){ o[u.owner] = 1; return o; }, {})).sort();
    var sel = function(id, label, val, opts, all){ return '<label class="rf' + (val ? ' on' : '') + '"><span class="sr">' + label + '</span><select id="' + id + '" aria-label="' + label + '"><option value="">' + label + ': ' + (all || 'all') + '</option>' +
      opts.map(function(o){ return '<option value="' + o[0] + '"' + (val === o[0] ? ' selected' : '') + '>' + R.esc(o[1]) + '</option>'; }).join('') + '</select></label>'; };
    var P2 = r.params;
    $('rv').innerHTML = '<header><button type="button" class="iback" data-x="back" aria-label="All reports" title="All reports · Esc"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>' +
        '<h2 id="h-r">' + R.esc(r.title) + '</h2><span class="vtag cchip c-' + C.ck + '">' + C.label + '</span><span class="hint">' + R.esc(r.q) + '</span><span class="sp"></span>' +
        '<button type="button" class="abtn" data-x="mail">Schedule e-mail…</button><button type="button" class="abtn" data-x="pdf">PDF</button><button type="button" class="abtn" data-x="xlsx">XLSX</button><button type="button" class="abtn prim" data-x="csv">Export CSV</button></header>' +
      '<div class="pbody reg-body rp-body">' +
        '<div class="rbar"><div class="rfil">' + (r.k === 'recon' || r.k === 'vision' || r.k === 'alerts' ? '' : periodSel()) +
          (P2.indexOf('owner') >= 0 ? sel('rp-owner', 'Owner', ST.owner, owners.map(function(o){ return [o, o + ' · ' + ((M.ownerById[o] || {}).name || o)]; })) : '') +
          (P2.indexOf('zone') >= 0 ? sel('rp-zone', 'Zone', ST.zone, M.zones.map(function(z){ return [z.id, z.name]; })) : '') +
          (P2.indexOf('by') >= 0 ? '<label class="rf on"><span class="sr">Group by</span><select id="rp-by" aria-label="Group by">' + [['owner', 'Owner'], ['type', 'Type'], ['zone', 'Zone']].map(function(o){ return '<option value="' + o[0] + '"' + (ST.by === o[0] ? ' selected' : '') + '>Group by: ' + o[1] + '</option>'; }).join('') + '</select></label>' : '') +
          (ST.owner || ST.zone ? '<button class="rclear" type="button" data-x="clear">Clear all</button>' : '') + '</div></div>' +
        '<div class="rfigs">' + b.fig.map(function(f){ return '<div><span>' + f[0] + '</span><b>' + f[1] + '</b></div>'; }).join('') + '</div>' +
        '<div class="rchart"><div id="rp-chart"></div>' + (b.note ? '<p class="anote">' + b.note + '</p>' : '') + '</div>' +
        '<div class="tblwrap rtw"><table class="tbl reg-tbl"><thead><tr>' + b.cols.map(function(c, i){ return '<th' + (i ? ' class="r"' : '') + '>' + c + '</th>'; }).join('') + '</tr></thead><tbody>' +
          (b.rows.length ? b.rows.slice(0, 60).map(function(row){ return '<tr>' + row.map(function(v, i){ return '<td' + (i ? ' class="m r"' : '') + '>' + R.esc(String(v)) + '</td>'; }).join('') + '</tr>'; }).join('') :
            '<tr><td colspan="' + b.cols.length + '" class="mute">Nothing for these filters.</td></tr>') + '</tbody></table></div>' +
        '<p class="anote">' + b.rows.length + ' row' + (b.rows.length === 1 ? '' : 's') + (b.rows.length > 60 ? ' · showing 60 — the export has them all' : '') + ' · figures from the live record; trends before today are modelled for the prototype.</p>' +
      '</div>';
    pendingChart = b.chart; setTimeout(function(){ draw(pendingChart); }, 0);
  }

  /* ── export ─────────────────────────────────────────────────────── */
  function download(name, cols, rows){
    var q = function(v){ v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var blob = new Blob(['﻿' + cols.map(q).join(',') + '\n' + rows.map(function(r){ return r.map(q).join(','); }).join('\n')], { type:'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name + '-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 500);
    UI.toast('Exported', rows.length + ' rows · ' + a.download);
  }
  function act(x){
    if (x === 'back') return back();
    if (x === 'oclear') return oclear();
    if (x === 'closep') return closePeek();
    if (x === 'pclear'){ ST.pf.owner = ''; ST.pf.zone = ''; return peekPanel(); }
    if (/^(csvp|xlsxp|pdfp|mailp)$/.test(x) && ST.peek){
      var pr = rep(ST.peek.rep);
      if (x === 'csvp'){ var pb = withPF(function(){ return pr.build(); }); return download(pr.k + '-' + ST.period, pb.cols, pb.rows); }
      var keep = ST.rep; ST.rep = ST.peek.rep; act(x === 'xlsxp' ? 'xlsx' : x === 'pdfp' ? 'pdf' : 'mail'); ST.rep = keep; return;
    }
    if (x === 'kpicsv'){ var K = kpis(); return download('headline-figures-' + ST.period, ['Figure', 'Value', 'Start of period', 'Change', 'Meaning'], K.map(function(k){ return [k.label, k.f, k.prev, delta(k).t, k.s]; })); }
    var r = rep(ST.rep); if (!r) return;
    if (x === 'csv'){ var b = r.build(); return download(r.k + '-' + ST.period, b.cols, b.rows); }
    if (x === 'xlsx' || x === 'pdf') return UI.toast(x.toUpperCase() + ' export', r.title + ' · ' + PER[ST.period].label + ' · file generation is mocked in the prototype (CSV is real)');
    if (x === 'mail') return UI.reason({ title:'Schedule e-mail · ' + r.title, sub:'Sent as PDF with the filters you have set now', from:'Not scheduled', to:'Scheduled',
      field:{ label:'How often', options:[['daily', 'Every day at 06:00'], ['weekly', 'Every Monday at 06:00'], ['monthly', '1st of the month at 06:00']], value:'weekly' },
      reasons:['Shift hand-over', 'Owner airline report', 'Management review'], confirm:'Schedule',
      onConfirm:function(reason, note, how){ UI.toast('E-mail scheduled', r.title + ' · ' + ({ daily:'every day', weekly:'every Monday', monthly:'monthly' })[how] + ' at 06:00 · ' + reason); } });
    if (x === 'clear'){ ST.owner = ''; ST.zone = ''; return render(); }
  }
  /* overview Clear all: category, search and period back to the default; the headline figures follow the period */
  function oclear(){ ST.cat = 'all'; ST.q = ''; ST.period = '7d'; UI.hist(location.pathname); renderOverview(); }

  /* ── wiring ─────────────────────────────────────────────────────── */
  function render(){
    var one = ST.mode === 'one' && rep(ST.rep);
    if (ST.mode === 'one' && !one) ST.mode = 'list';
    $('rpreg').hidden = !!one; $('rv').hidden = !one;
    if (one) renderOne(); else renderOverview();
  }
  $('rp-det').addEventListener('change', function(e){
    var t = e.target.id;
    if (t === 'pp-owner') ST.pf.owner = e.target.value; else if (t === 'pp-zone') ST.pf.zone = e.target.value; else if (t === 'pp-by') ST.pf.by = e.target.value; else return;
    var sc = $('rp-det').querySelector('.ibody').scrollTop; peekPanel(); $('rp-det').querySelector('.ibody').scrollTop = sc;
  });
  $('rp-det').addEventListener('click', function(e){
    var fl = e.target.closest('[data-full]'); if (fl) return open(fl.dataset.full);
    var x = e.target.closest('[data-x]'); if (x) act(x.dataset.x);
  });
  ['ov', 'rv'].forEach(function(id){
    $(id).addEventListener('click', function(e){
      var c = e.target.closest('button[data-cat]'); if (c){ ST.cat = c.dataset.cat; return renderOverview(); }
      var fl = e.target.closest('[data-full]'); if (fl) return open(fl.dataset.full);
      var o = e.target.closest('[data-open]'); if (o) return id === 'ov' ? peek(o.dataset.open, o.dataset.kpi) : open(o.dataset.open);
      var x = e.target.closest('[data-x]'); if (x) act(x.dataset.x);
    });
    $(id).addEventListener('change', function(e){
      var t = e.target.id;
      if (t === 'rp-period') ST.period = e.target.value;
      else if (t === 'rp-owner') ST.owner = e.target.value;
      else if (t === 'rp-zone') ST.zone = e.target.value;
      else if (t === 'rp-by') ST.by = e.target.value;
      else return;
      if (ST.mode === 'one'){ UI.hist('?r=' + ST.rep + '&period=' + ST.period, 1); }
      else if (t === 'rp-period') UI.hist(location.pathname + (ST.period !== '7d' ? '?period=' + ST.period : ''));   /* a reload keeps the period */
      render();
    });
  });
  $('ov').addEventListener('input', function(e){ if (e.target.id !== 'rp-q') return; ST.q = e.target.value; var pos = e.target.selectionStart; renderOverview(); var f = $('rp-q'); f.focus(); f.setSelectionRange(pos, pos); });
  document.addEventListener('keydown', function(e){
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || $('modal')) return;
    if (e.key !== 'Escape') return;
    if (ST.mode === 'one') back(); else if (ST.peek) closePeek();
  });

  /* deep links: ?r=repair&period=30d · ?cat=mnt · ?q= */
  render();
  if (P.get('r') && rep(P.get('r')) && !rep(P.get('r')).link) peek(P.get('r'));   /* links to a report open it in the panel */
  /* browser Back / Forward inside the module */
  UI.onPop(function(Q){ if (PER[Q.get('period')]) ST.period = Q.get('period'); if (Q.get('r') && rep(Q.get('r')) && !rep(Q.get('r')).link) return open(Q.get('r')); back(); });
})();
