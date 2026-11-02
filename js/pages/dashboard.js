/* Dashboard — "What is the ULD situation right now, and what needs me?"
   FRD: FR-70 live inventory · FR-71 distribution (chart, no map) · FR-72 flight view
   (aircraft level + search) · FR-040/046 ownership & custody · FR-73 maintenance ·
   FR-74 reconciliation · FR-60–66 alerts.
   Every number comes from MOCK through the shared definitions in js/inventory.js,
   so the area filter in the top bar re-cuts every panel the same way. */
(function(){
  var M = window.MOCK, U = M.ulds;
  var $ = function(id){ return document.getElementById(id); };
  var cssv = Charts.cssv, IS = INV.IS, count = INV.count;
  var byId = {}; U.forEach(function(u){ byId[u.id] = u; });

  var ST = { term:'ALL', lvl:'all', own:'owner', alKind:'alerts', alTab:'all', locMode:'loc' };
  /* A/B test (T3.1i): ?v=b shows the restructured layout — ownership merged
     into the distribution panel, a "This shift" panel, slim reconciliation,
     damage categories off the dashboard. Variant A is the default. */
  var VB = new URLSearchParams(location.search).get('v') === 'b';
  document.getElementById('app').dataset.v = VB ? 'b' : 'a';
  var ACKED = {};
  var LOCK = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>';

  /* ── scope ──────────────────────────────────────────────────────── */
  function inTerm(u){
    if (ST.term === 'ALL') return true;
    var z = M.zoneById[u.zone]; return !!z && z.t === ST.term;
  }
  function subset(){ return U.filter(inTerm); }
  function termName(){ return ST.term === 'ALL' ? 'all areas' : (M.terminals.filter(function(t){ return t.id === ST.term; })[0] || {}).name; }
  function zoneInTerm(zid){ return ST.term === 'ALL' || (M.zoneById[zid] && M.zoneById[zid].t === ST.term); }

  /* ── live inventory (FR-70) ─────────────────────────────────────── */
  function stamp(){
    var d = new Date(Date.now() + (SHELL.tz() === 'IST' ? 330 * 60000 : 0));
    return [d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()].map(function(n){ return String(n).padStart(2, '0'); }).join(':');
  }
  function renderKpis(S){
    INV.render($('kpis'), S, { scope:termName(), idp:'g' });
  }
  /* NFR: the live figures refresh on an interval set in Thresholds Management
     ("Dashboard refresh interval", default 10 s). Each tick re-reads the
     record: tiles, reconciliation, maintenance and the alert list; charts
     are rebuilt only when their numbers moved, so nothing flickers. The
     stamp says when; Pause holds the screen still (e.g. while presenting). */
  var RF = { ms:Math.max(5, Math.min(120, +((M.thrVals || {}).dashRefresh) || 10)) * 1000, paused:false, t:null, sig:'' };
  function sigOf(S){ return [ST.locBy, ST.lvl, ST.own, S.length, M.alerts.length].join('|') + '|' + S.map(function(u){ return u.zone + INV.liveOf(u); }).join(''); }
  function paintStamp(){
    $('upd-t').textContent = stamp() + ' ' + SHELL.tz();
    $('upd-n').textContent = RF.paused ? 'paused' : 'every ' + RF.ms / 1000 + ' s';
    var p = $('upd-p'); p.textContent = RF.paused ? 'Resume' : 'Pause'; p.setAttribute('aria-pressed', RF.paused);
    p.title = RF.paused ? 'Start refreshing again' : 'Hold the figures still · the interval is set in Thresholds Management';
    document.getElementById('live').classList.toggle('off', RF.paused);
    document.getElementById('live').lastChild.textContent = RF.paused ? 'Paused' : 'Live';
  }
  function refresh(){
    if (RF.paused || document.hidden) return;
    var S = subset(), sig = sigOf(S), al = document.querySelector('.a-alerts');
    renderKpis(S); renderRec(); renderMaint(S);
    if (!al.contains(document.activeElement)) renderAlerts();      /* never pull a list out from under a choice being made */
    if (sig !== RF.sig){ RF.sig = sig; renderLoc(S); renderOwn(S); renderDwell(S); if (VB) renderShift(S); }
    paintStamp();
    var u = $('kpi-upd'); u.classList.remove('tick'); void u.offsetWidth; u.classList.add('tick');
  }
  function arm(){ clearInterval(RF.t); if (!RF.paused) RF.t = setInterval(refresh, RF.ms); }
  $('upd-p').onclick = function(){ RF.paused = !RF.paused; if (!RF.paused) refresh(); arm(); paintStamp(); };
  document.addEventListener('visibilitychange', function(){ if (!document.hidden) refresh(); });   /* back on the tab: catch up at once */

  /* ── distribution (FR-71) ───────────────────────────────────────
     Every ULD falls into exactly one bucket, so a bar always sums to the
     units at that place. Order = what needs attention first. */
  /* the same exclusive buckets as the Live inventory bar (js/inventory.js) */
  /* the same five groups, names, colours and order as the Live inventory tiles (INV.LIVE) */
  var LIVE_ORDER = ['repair', 'assigned', 'unassigned', 'flight', 'missing'];
  var BUCKETS = LIVE_ORDER.map(function(k){
    var b = INV.LIVE.filter(function(x){ return x.k === k; })[0];
    return { k:k, n:b.t, c:b.c, d:b.d };
  });
  var bucketOf = function(u){ return LIVE_ORDER.indexOf(INV.LIVE[INV.liveOf(u)].k); };
  /* ULD by zone: one bar per zone, filtered by zone type. Labels show the
     number of ULDs in the zone (occupancy % is in the tooltip). */
  var LEVELS = [
    { k:'all', label:'All', z:null },
    { k:'apron', label:'Apron Stand', z:['APR-E', 'APR-W'] },
    { k:'gate', label:'Cargo Gate', z:['CG-IN', 'CG-OUT'] },
    { k:'terminal', label:'Cargo Terminal', z:['CT-BU', 'CT-BD', 'CT-STG'] },
    { k:'bma', label:'BMA', z:['T1-BMA', 'T2-BMA'] },
    { k:'bba', label:'BBA', z:['T1-BBA', 'T2-BBA'] },
    { k:'staging', label:'Staging Area', z:['T2-STG', 'CT-STG'] },
    { k:'buildup', label:'Build up Area', z:['CT-BU'] },
    { k:'workshop', label:'Workshop', z:['WSH'] },
    { k:'quarantine', label:'Quarantine', z:['QUA'] }
  ];
  function lvlOf(k){ return LEVELS.filter(function(l){ return l.k === k; })[0] || LEVELS[0]; }
  /* three levels of the same chart (FR-71, no map): terminal / area roll-up ·
     zone (filtered by zone type) · stand / aircraft on the apron. Same
     stacked groups, same click-through to the ULDs behind a bar. */
  var LOC_BY = [
    { k:'term', label:'By terminal / area', h:'ULD by terminal / area' },
    { k:'zone', label:'By zone', h:'ULD by zone' },
    { k:'stand', label:'By stand / aircraft', h:'ULD by stand / aircraft' }
  ];
  ST.locBy = 'zone';
  function cats(S){
    if (ST.locBy === 'term') return M.terminals.filter(function(t){ return ST.term === 'ALL' || t.id === ST.term; }).map(function(t){
      var Z = M.zones.filter(function(z){ return z.t === t.id; }), ids = Z.map(function(z){ return z.id; });
      var fn = function(u){ return ids.indexOf(u.zone) >= 0; }, n = count(S, fn), man = ids.some(function(z){ return manualZones()[z]; });
      return { name:t.name, label:(man ? '◐ ' : '') + t.name + '  ' + n, cap:Z.reduce(function(a, z){ return a + z.cap; }, 0), n:n, fn:fn, man:man,
        sub:Z.map(function(z){ return z.short + ' ' + count(S, function(u){ return u.zone === z.id; }); }).join(' · ') };
    });
    if (ST.locBy === 'stand') return stands(S);
    var g = lvlOf(ST.lvl);
    return M.zones.filter(function(z){ return zoneInTerm(z.id) && (!g.z || g.z.indexOf(z.id) >= 0); }).map(function(z){
      var n = count(S, function(u){ return u.zone === z.id; });
      return { name:z.short, label:(manualZones()[z.id] ? '◐ ' : '') + z.short + '  ' + n, cap:z.cap, n:n, man:!!manualZones()[z.id], fn:function(u){ return u.zone === z.id; } };
    });
  }
  /* the aircraft level: one bar per stand / bay with a flight on it
     (data/flights.js). Units on the apron for the departure at that bay,
     plus the units inbound on the aircraft arriving there (In flight).
     Apron units not linked to an aircraft get one bar per apron. */
  function stands(S){
    var bays = {}, onBay = {};
    M.flights.forEach(function(f){ var b = bays[f.bay] = bays[f.bay] || { bay:f.bay, F:[] }; b.F.push(f); });
    var fn = function(b){ return function(u){
      var f = u.flight && M.flightByNo[u.flight]; if (!f || f.bay !== b.bay) return false;
      return f.dir === 'D' ? u.zone === M.apronOf(f.bay) : u.zone === 'FLT'; }; };
    var out = Object.keys(bays).sort(function(a, b){ return a - b; }).map(function(k){
      var b = bays[k], f = fn(b), n = count(S, f), ap = M.apronOf(b.bay);
      S.forEach(function(u){ if (f(u)) onBay[u.id] = 1; });
      b.F.sort(function(x, y){ return x.dir < y.dir ? 1 : -1; });     /* departure first */
      return { name:'Bay ' + b.bay + ' · ' + b.F.map(function(x){ return x.no; }).join(' / '), label:'Bay ' + b.bay + ' ' + b.F[0].no + (b.F.length > 1 ? ' +1' : '') + '  ' + n, n:n, fn:f, man:!!manualZones()[ap], flight:b.F[0],
        sub:b.F.map(function(x){ return x.no + ' ' + x.ac + ' ' + x.reg + ' · ' + (x.dir === 'D' ? 'departs in ' : 'arrives in ') + R.mins(x.t); }).join('<br>') + '<br>' + R.zoneName(ap) };
    }).filter(function(c){ return c.n && zoneInTerm(M.apronOf(c.flight.bay)); });
    ['APR-E', 'APR-W'].filter(zoneInTerm).forEach(function(z){
      var f = function(u){ return u.zone === z && !onBay[u.id]; }, n = count(S, f);
      out.push({ name:R.zoneName(z) + ' · no aircraft', label:(manualZones()[z] ? '◐ ' : '') + R.zoneName(z) + ' · open  ' + n, n:n, fn:f, man:!!manualZones()[z], sub:'on the apron, not linked to an aircraft at a bay' });
    });
    return out;
  }
  /* where the location comes from — mostly cameras (FR-71); ground units in the view */
  /* a source is not a status, so the bar is neutral greys (Design.md §1.1) */
  var SRCS = [['CAM', 'cameras', '--ink-3'], ['MOB', 'ramp app', '--idle'], ['RFID', 'RFID', '--edge-2'], ['MAN', 'manual', '--ink-2']];
  function paintSrc(S, C){
    var L = S.filter(function(u){ return u.zone !== 'FLT' && C.some(function(c){ return c.fn(u); }); }), n = L.length || 1;
    var by = {}; L.forEach(function(u){ by[u.src] = (by[u.src] || 0) + 1; });
    $('loc-src').innerHTML = '<span>Location source</span><span class="bar" aria-hidden="true">' + SRCS.map(function(s){ return by[s[0]] ? '<i style="width:' + (by[s[0]] / n * 100) + '%;background:var(' + s[2] + ')"></i>' : ''; }).join('') + '</span>' +
      SRCS.filter(function(s){ return by[s[0]]; }).map(function(s){ return '<span><b>' + Math.round(by[s[0]] / n * 100) + '%</b> ' + s[1] + '</span>'; }).join('') +
      (C.some(function(c){ return c.man; }) ? '<span title="A camera is out; part of this place is on manual capture">Manual capture: <b>' + C.filter(function(c){ return c.man; }).map(function(c){ return R.esc(c.name); }).join(', ') + '</b></span>' : '');
  }
  /* zones where a camera is out and part of the zone is on manual capture (FR-65, BR-009) */
  /* stacked bars: the segments keep their values; only the two outer ends of
     each bar are rounded and a thin card-coloured gap splits the segments (Design.md §8) */
  function roundStack(data, r, vert){
    return data.map(function(row, si){
      return row.map(function(v, ci){
        var first = -1, last = -1;
        data.forEach(function(r, k){ if (r[ci]){ if (first < 0) first = k; last = k; } });
        r = r || 6;
        return { value:v, itemStyle:{ borderRadius:vert ? [si === last ? r : 0, si === last ? r : 0, si === first ? r : 0, si === first ? r : 0]
          : [si === first ? r : 0, si === last ? r : 0, si === last ? r : 0, si === first ? r : 0] } };
      });
    });
  }
  function stackSeries(data, stack, w, vert){
    var R6 = roundStack(data, w ? Math.min(6, w / 2) : 6, vert);
    return BUCKETS.map(function(bk, bi){
      return Object.assign({ name:bk.n, type:'bar', stack:stack, barWidth:w || 12, cursor:'pointer',
        itemStyle:{ color:cssv(bk.c), borderColor:cssv('--panel'), borderWidth:1.5 }, data:R6[bi] }, Charts.lift());
    });
  }
  var CAT_LABEL = function(){ return { color:cssv('--ink-2'), fontSize:12, fontWeight:600, fontFamily:'Manrope, sans-serif' }; };
  function manualZones(){
    var z = {}; M.alerts.forEach(function(a){ if (a.type === 'Camera / sensor outage') z[a.zone] = 1; }); return z;
  }
  function renderLoc(S){
    var el = $('ch-loc'); Charts.disposeIn(el.parentNode);
    var C = cats(S), stand = ST.locBy === 'stand';   /* left to right in list order (vertical bars) */
    $('h-loc').textContent = LOC_BY.filter(function(l){ return l.k === ST.locBy; })[0].h;
    /* on the ground only, so In flight is not in this legend (except the stand view: units inbound to a bay); Missing sits where it was last seen */
    $('loc-lg').innerHTML = BUCKETS.filter(function(b){ return b.k !== 'flight' || stand; }).map(function(b){ return '<span class="lg" title="' + R.esc(b.d) + '"><i style="background:var(' + b.c + ')"></i>' + (b.k === 'missing' ? 'Missing (last seen here)' : b.k === 'flight' ? 'Inbound to the bay' : b.n) + '</span>'; }).join('');
    paintSrc(S, C);
    if (!C.length){ el.style.height = '120px'; el.innerHTML = '<div class="empty">' + (stand ? 'No units on the apron stands right now.' : 'No ' + lvlOf(ST.lvl).label + ' zones in ' + termName() + '.') + '</div>'; return; }
    /* How full is each place? Every place gets the same grey track = 100 % of its positions; the
       status stack fills it in proportion (count ÷ capacity), so a small gate and the cargo store
       read on the same scale. The count stays in the label and the tooltip; the right column says
       how full: orange over 90 %, red over capacity (the same thresholds as the zone sheet). */
    var cap = C.some(function(c){ return c.cap; });
    var occ = function(c){ return c.cap ? c.n / c.cap : null; };
    var occCls = function(o){ return o == null ? 'na' : o > 1 ? 'p1' : o > .9 ? 'p2' : 'ok'; };
    $('loc-key').innerHTML = cap ? '<span class="lg"><i style="background:var(--track);box-shadow:inset 0 0 0 1px var(--edge-2)"></i>Free positions</span>' : '';
    /* 28 Oct 2026, reference layout: one vertical bar per place on a light full-height track — bar height = the total
       ULDs in that place (count on top, count axis on the left). Hover lists the split: Under repair · Assigned ·
       Unassigned · Missing (and inbound units on a bay); a click opens the place's ULDs. */
    el.style.height = '400px';
    if (VB && ST.locMode === 'own') return;
    var data = BUCKETS.map(function(b, bi){
      return C.map(function(c){ return count(S, function(u){ return c.fn(u) && bucketOf(u) === bi; }); });
    });
    var nm = function(c){ var m = /^(.*?)\s+\d+$/.exec(c.label); return (m ? m[1] : c.label).replace(/^◐\s*/, ''); };   /* plain names; manual capture is in the tooltip and the source line */
    var val = function(c){ return c.n; };
    /* 29 Oct 2026: labels fit the column — two lines when a name is wider than its column; where even that cannot
       fit (phone) the chart turns on its side: one row per place, names on the left, read top to bottom. The mode
       is kept on the element so a resize across it draws the chart again */
    var slot = (el.clientWidth - 56) / C.length, hz = slot < 46, fs = slot < 76 ? 11.5 : 12;   /* a half point smaller where the columns are narrow */
    el.__lm = hz ? 'hz' : 'col';
    if (hz) el.style.height = (C.length * 34 + 40) + 'px';
    var fit = function(v){ return v.length * fs * .58 > slot - 4 && v.indexOf(' ') > 0 ? v.replace(' ', '\n') : v; };
    var two = !hz && C.some(function(c){ var v = nm(c); return /^Bay /.test(v) || v.indexOf(' · ') > 0 || fit(v).indexOf('\n') > 0; });
    var hi = Math.max.apply(null, C.map(val).concat([1]));
    var stp = hi > 100 ? 25 : hi > 40 ? 10 : 5, top = Math.max(stp, Math.ceil(hi * 1.12 / stp) * stp);   /* room for the count above the tallest bar */
    $('loc-lg').innerHTML = '';   /* one series, named by the card title — no legend */
    $('loc-key').innerHTML = '';
    Charts.mk(el, function(){
      var b = Charts.base(), g1 = cssv('--pri-g1') || cssv('--btn-pri'), g2 = cssv('--pri-g2') || cssv('--btn-pri');
      /* hovered column: its track deepens a step (no band behind it — that was the same tint as the track) */
      var pm = /^#([0-9a-f]{6})$/i.exec(String(cssv('--btn-pri')).trim()), hov = pm ? 'rgba(' + [0, 2, 4].map(function(k){ return parseInt(pm[1].substr(k, 2), 16); }).join(',') + ',.2)' : cssv('--accent-bg');
      var lbl = { color:cssv('--ink-2'), fontSize:12, fontWeight:600, fontFamily:'Manrope, sans-serif' };   /* value axis in the same face as the category names */
      var cat = Object.assign({ type:'category', triggerEvent:stand, data:C.map(nm), inverse:hz }, Charts.axis(), {
          splitLine:{ show:false }, axisTick:{ show:false },
          axisLabel:{ interval:0, margin:12, color:cssv('--ink-2'), fontSize:fs, fontWeight:600, fontFamily:'Manrope, sans-serif', hideOverlap:false, lineHeight:15,
            /* two lines where it reads naturally: "Bay 58" over "AI 131 +1", "Apron East" over "open"; one line on its side */
            formatter:function(v){ if (hz) return v.replace(' · ', ' ');
              var m = /^(Bay \S+)\s+(.+)$/.exec(v); if (m) return m[1] + '\n' + m[2];
              if (v.indexOf(' · ') > 0) return v.replace(' · ', '\n');
              return fit(v); } } });
      var num = Object.assign({ type:'value', min:0, max:top, interval:stp * (top / stp > 6 ? 2 : 1), name:'', nameLocation:'end', nameGap:12,
            nameTextStyle:{ color:cssv('--ink-2'), fontSize:12, fontWeight:600, fontFamily:'Manrope, sans-serif', align:'right' } }, Charts.axis(), { axisLine:{ show:false },
            splitLine:{ lineStyle:{ color:cssv('--edge'), type:'dashed' } }, axisLabel:lbl });
      var rad = hz ? [0, 6, 6, 0] : [6, 6, 0, 0], bw = hz ? 16 : '44%';
      return Object.assign(b, {
        tooltip:Object.assign({}, b.tooltip, { trigger:'axis', axisPointer:{ type:'none' }, formatter:function(ps){
          var i = ps[0].dataIndex, c = C[i], o = occ(c);
          return Charts.tip({ t:c.name, total:R.num(c.n), sub:c.sub, rowsTitle:'By status',
            /* how full: the ULDs counted here ÷ the place's positions (zone master capacity) */
            meter:c.cap ? { pct:o * 100, cls:occCls(o), t:R.num(c.n) + ' of ' + R.num(c.cap) + ' positions used · ' + Math.round(o * 100) + '%' } : null,
            /* the four ground states always listed (0 included); In flight only on a bay, as inbound units */
            rows:BUCKETS.map(function(bk, bi){ var v = data[bi][i];
              if (bk.k === 'flight' && !(stand && v)) return null;
              return { c:cssv(bk.c), n:bk.k === 'flight' ? 'Inbound on the arriving aircraft' : bk.n, v:v, s:c.n ? Math.round(v / c.n * 100) + '%' : '0%' }; }).filter(Boolean),
            notes:(o > 1 ? [{ t:'Over capacity by ' + (c.n - c.cap) + ' ULDs', warn:true }] : o === 1 ? [{ t:'Full · no free positions', warn:true }] : o > .9 ? [{ t:'Over 90 % full', warn:true }] : []).concat(c.man ? [{ t:'◐ Part of this place is on manual capture (camera out)', warn:true }] : []),
            foot:c.flight ? 'Click the bar for its ULDs · click the bay name to open the flight' : 'Click to open its ULDs' }); } }),
        grid:hz ? { left:4, right:30, top:4, bottom:26, containLabel:true } : { left:40, right:16, top:16, bottom:two ? 50 : 34, containLabel:false },
        xAxis:hz ? num : cat,
        yAxis:[hz ? cat : num],
        series:[
          { name:'Track', type:'bar', barWidth:bw, barGap:'-100%', z:1, silent:true, tooltip:{ show:false },
            itemStyle:{ color:cssv('--accent-dim'), borderRadius:rad }, blur:{ itemStyle:{ opacity:1 } },
            emphasis:{ itemStyle:{ color:hov } }, data:C.map(function(){ return top; }) },
          { name:'ULDs', type:'bar', barWidth:bw, z:2, cursor:'pointer',
            itemStyle:{ borderRadius:rad, color:new echarts.graphic.LinearGradient(0, 0, hz ? 1 : 0, hz ? 0 : 1, [{ offset:0, color:hz ? g2 : g1 }, { offset:1, color:hz ? g1 : g2 }]) },
            emphasis:{ itemStyle:{ shadowBlur:10, shadowColor:cssv('--btn-pri-glow') } },
            label:{ show:true, position:hz ? 'right' : 'top', distance:6, color:cssv('--ink-2'), fontSize:12, fontWeight:700, fontFamily:'Manrope, sans-serif', formatter:function(p){ return C[p.dataIndex].n; } },
            data:C.map(function(c){ return { value:val(c) }; }) }
        ]
      });
    }, function(p){
      if (p.componentType === 'xAxis' || p.componentType === 'yAxis'){ var y = C.filter(function(c){ return nm(c) === p.value; })[0]; if (y && y.flight) openFlight(y.flight); return; }
      var c = C[p.dataIndex]; if (!c) return;
      openList(c.name, S.filter(function(u){ return c.fn(u); }));
    }, { rows:true });
  }

  /* ── flight sheet (FR-72, FR-033, BR-003, BR-013) ─────────────────
     Opened from the Aircraft level of the distribution chart or by searching
     a flight number. It shows only what this system owns: the ULDs linked to
     the flight, their state and the ULD checks. Build-up progress and flight
     readiness belong to load control (FRD §3.2), so they are not judged here. */
  function blocks(u, f){ return IS.unserv(u) || IS.missing(u) || INV.blocked(u) || (f.dir === 'D' && !M.mayFly(f.al, u.owner)); }
  function issues(f){
    var L = f.ulds.map(function(id){ return byId[id]; }).filter(Boolean), out = [];
    L.forEach(function(u){
      if (IS.unserv(u)) out.push({ u:u, lvl:'p1', t:'<b>' + R.uldId(u.id) + '</b> is ' + (u.serv === 'Quarantine' ? 'in quarantine' : 'unserviceable') + ' — not allocatable', fix:'remove' });
      else if (IS.missing(u)) out.push({ u:u, lvl:'p1', t:'<b>' + R.uldId(u.id) + '</b> is missing — last seen ' + R.ago(u.lastSeenMin), fix:'remove' });
      else if (u.flags.indexOf('Duplicate identity') >= 0) out.push({ u:u, lvl:'p1', t:'<b>' + R.uldId(u.id) + '</b> has a duplicate-identity sighting — confirm which unit this is', fix:'remove' });
      if (f.dir === 'D' && !M.mayFly(f.al, u.owner)) out.push({ u:u, lvl:'p1', t:'<b>' + R.uldId(u.id) + '</b> belongs to ' + u.owner + ' — no interline agreement with ' + f.al + '', fix:'remove' });
      if (IS.suspected(u)) out.push({ u:u, lvl:'gap', t:'<b>' + R.uldId(u.id) + '</b> has ✦ AI damage suspected — an inspector should confirm or reject it first' });
    });
    var RANK = { p1:0, gap:1 };
    out.sort(function(a, b){ return RANK[a.lvl] - RANK[b.lvl]; });
    L.sort(function(a, b){ return (blocks(a, f) ? 0 : a.flags.length ? 1 : 2) - (blocks(b, f) ? 0 : b.flags.length ? 1 : 2); });
    return { L:L, list:out };
  }
  function openFlight(f){
    var I = issues(f), n = I.list.length, worst = n ? I.list[0].lvl : 'ok';
    UI.drill({
      title:f.no + ' · ' + (f.dir === 'D' ? 'BOM → ' + f.port : f.port + ' → BOM'),
      body:'<div class="ref dsum">' +
          '<div class="c"><span class="k">ULD checks</span><span class="v ' + (worst === 'gap' ? 'p2' : worst) + '" style="font-size:13px">' + (n ? n + ' ULD issue' + (n > 1 ? 's' : '') : 'No ULD issues') + '</span><span class="s">serviceability · presence · ownership · AI</span></div>' +
          '<div class="c"><span class="k">ULDs linked</span><span class="v">' + I.L.length + '</span><span class="s">' + (f.dir === 'D' ? 'assigned, built up or loaded' : 'inbound — added to expected stock') + '</span></div>' +
          '<div class="c"><span class="k">' + (f.dir === 'D' ? 'STD in' : 'STA in') + '</span><span class="v">' + R.mins(f.t) + '</span><span class="s">Bay ' + f.bay + ' · ' + R.zoneName(M.apronOf(f.bay)) + '</span></div>' +
          '<div class="c"><span class="k">Operator</span><span class="v">' + f.al + '</span><span class="s">' + ((M.owners.filter(function(o){ return o.code === f.al; })[0] || {}).name || '') + '</span></div>' +
        '</div>' +
        '<h3 class="sec">ULD checks</h3><div class="checks">' + (n ? I.list.map(function(i){
          return '<div class="' + i.lvl + '"><span>' + i.t + '</span>' + (i.fix ? '<span class="acts"><button class="abtn danger" type="button" data-fix="remove" data-u="' + i.u.id + '">Remove from flight…</button></span>' : '') + '</div>';
        }).join('') : '<div>Every linked ULD is serviceable, present and owned by ' + f.al + ' or an agreed partner.</div>') + '</div>' +
        '<h3 class="sec">ULDs on this flight</h3>' + flightTable(f, I.L),
      onRender:function(body){
        body.onclick = function(e){
          var b = e.target.closest('[data-fix]'); if (b) removeFromFlight(byId[b.dataset.u], f);
        };
      }
    });
  }
  SHELL.openFlight = function(no){ var f = M.flightByNo[no]; if (f) openFlight(f); };
  function flightTable(f, L){
    return '<table class="tbl"><thead><tr><th>ULD ID</th><th>Type</th><th>Owner</th><th>Operational</th><th>Serviceability</th><th>Location</th><th>Last seen</th></tr></thead><tbody>' +
      L.map(function(u){
        var blk = blocks(u, f);
        return '<tr class="' + (blk ? 'blk' : '') + '"><td class="m">' + (blk ? '<span class="lockic" title="Not allocatable">' + LOCK + '</span>' : '') + R.uldLink(u.id) +
            (u.flags.length ? '<span class="sub">' + u.flags.map(R.flag).join(' ') + '</span>' : '') + '</td>' +
          '<td class="m">' + u.type + '</td><td>' + u.owner + (f.dir === 'D' && !M.mayFly(f.al, u.owner) ? '<span class="sub" style="color:var(--ink-p1)">not agreed</span>' : '') + '</td>' +
          '<td>' + R.sb(u.ops, R.opsCls[u.ops]) + '</td><td>' + R.serv(u.serv) + '</td>' +
          '<td>' + R.zoneName(u.zone) + '</td><td class="m">' + (u.zone === 'FLT' ? '—' : R.ago(u.lastSeenMin)) + '<span class="sub">' + R.src(u.src, u.conf) + '</span></td></tr>';
      }).join('') + '</tbody></table>';
  }
  /* AC-010 / FR-62: pulling a unit that may not fly off a flight clears its
     allocation alert — always with a reason (BR-006) */
  function removeFromFlight(u, f){
    ULDACT.removeFromFlight(u, function(t, m){ renderAll(); openFlight(f); UI.toast(t, m); });
  }


  /* ── ownership & custody (FR-040, FR-046, FR-003, BR-015) ──────────
     The same buckets as the distribution chart, cut by who owns the unit,
     who physically holds it, or its type. Owner and custodian are separate
     attributes and never merged (BR-015). */
  var OWN_BY = [{ k:'owner', label:'Owner' }, { k:'custodian', label:'Custodian' }, { k:'type', label:'Type' }];
  var HANDLER = {}; M.handlers.forEach(function(x){ HANDLER[x.code] = x.name; });
  var OWNER = {}; M.owners.forEach(function(x){ OWNER[x.code] = x.name; });
  /* one column per owner / custodian / type, largest first; the Live inventory
     groups as the stack, the code and count under each column. Variant B keeps
     horizontal bars inside its shared panel. */
  function renderOwn(S){
    var key = ST.own, groups = {};
    var gOf = function(u){ return key === 'custodian' && u.zone === 'FLT' ? 'In flight' : u[key]; };
    S.forEach(function(u){ var g = gOf(u); groups[g] = (groups[g] || 0) + 1; });
    var COL = !VB;
    var C = Object.keys(groups).sort(function(a, b){ return COL ? groups[b] - groups[a] : groups[a] - groups[b]; });
    var name = function(g){ return key === 'custodian' && HANDLER[g] ? g + ' · ' + HANDLER[g].replace(/^BOM /, '').split(' ')[0] : g; };
    var full = function(g){ return key === 'owner' ? g + ' · ' + (OWNER[g] || g) : key === 'custodian' ? (HANDLER[g] ? g + ' · ' + HANDLER[g] : g) : g + ' · ' + ((M.typeById && M.typeById[g]) || {}).name; };
    var match = function(g){ return function(u){ return gOf(u) === g; }; };
    $('own-lg').innerHTML = BUCKETS.map(function(b){ return '<span class="lg" title="' + R.esc(b.d) + '"><i style="background:var(' + b.c + ')"></i>' + b.n + '</span>'; }).join('');
    var el = $('ch-own'); Charts.disposeIn(el.parentNode);
    /* A: fills its panel so the row lines up with ULD by zone; B: sized by rows inside the shared panel */
    el.style.height = VB ? Math.max(200, C.length * 17 + 36) + 'px' : '';
    if (VB && ST.locMode !== 'own') return;
    if (COL){ ownBars(S, C, groups, name, full, match, el); return; }
    Charts.mk(el, function(){
      var b = Charts.base();
      return Object.assign(b, {
        tooltip:Object.assign({}, b.tooltip, { trigger:'axis', axisPointer:Charts.band(), formatter:function(ps){
          var g = C[ps[0].dataIndex], hv = Charts.hovered(el);
          return Charts.tip({ t:full(g), total:R.num(groups[g]),
            rows:ps.filter(function(p){ return p.value; }).map(function(p){
              return { c:p.color, n:p.seriesName, v:p.value, s:Math.round(p.value / groups[g] * 100) + '%', on:p.seriesIndex === hv }; }),
            foot:'Click a segment to open its ULDs' }); } }),
        grid:COL ? { left:34, right:8, top:12, bottom:44 } : { left:key === 'custodian' ? 132 : 84, right:28, top:8, bottom:24 },
        /* columns: code over its count under each column ("AI" / "140"); the stored label keeps the full "name  count" */
        xAxis:COL ? Object.assign({ type:'category', data:C.map(function(g){ return name(g) + '  ' + groups[g]; }) }, Charts.axis(), { splitLine:{ show:false }, axisLabel:{ interval:0, margin:10, lineHeight:16,
            formatter:function(v){ var m = /^(.*?)\s+(\d+)$/.exec(v); return m ? '{n|' + m[1].split(' · ')[0] + '}\n{v|' + m[2] + '}' : v; },
            rich:{ n:{ color:cssv('--ink-2'), fontSize:12, fontWeight:600, fontFamily:'Manrope, sans-serif' }, v:{ color:cssv('--ink'), fontSize:12, fontWeight:800, fontFamily:'Manrope, sans-serif' } } } })
          : Object.assign({ type:'value', minInterval:1 }, Charts.axis()),
        yAxis:COL ? Object.assign({ type:'value', minInterval:1 }, Charts.axis())
          : Object.assign({ type:'category', data:C.map(function(g){ return name(g) + '  ' + groups[g]; }) }, Charts.axis(), { splitLine:{ show:false }, axisLabel:CAT_LABEL() }),
        series:stackSeries(BUCKETS.map(function(bk, bi){
          return C.map(function(g){ var m = match(g); return count(S, function(u){ return m(u) && bucketOf(u) === bi; }); });
        }), 'o', COL ? 18 : 12, COL).map(function(sr){ if (COL){ sr.barWidth = '52%'; sr.barMaxWidth = 26; } return sr; })
      });
    }, function(p){
      var g = C[p.dataIndex], m = match(g), bi = p.seriesIndex;
      openList(BUCKETS[bi].n + ' · ' + OWN_BY.filter(function(o){ return o.k === key; })[0].label + ' ' + full(g), S.filter(function(u){ return m(u) && bucketOf(u) === bi; }));
    }, { rows:true });
  }
  /* 28 Oct 2026, same look as ULD by zone: one bar per owner / custodian / type = its total ULDs, on a light
     full-height track, count on top, a count axis; no legend — hover lists Under repair · Assigned · Unassigned ·
     In flight · Missing (0 included); a click opens that group's ULDs */
  function ownBars(S, C, groups, name, full, match, el){
    $('own-lg').innerHTML = '';
    var split = BUCKETS.map(function(bk, bi){ return C.map(function(g){ var m = match(g); return count(S, function(u){ return m(u) && bucketOf(u) === bi; }); }); });
    var hi = Math.max.apply(null, C.map(function(g){ return groups[g]; }).concat([1]));
    var stp = hi > 100 ? 25 : hi > 40 ? 10 : 5, top = Math.max(stp, Math.ceil(hi * 1.12 / stp) * stp);
    /* the card's height is set by its row (Reconciliation / Maintenance render after it): measure again once laid out */
    setTimeout(function(){ var c = window.echarts && echarts.getInstanceByDom(el); if (c && !c.isDisposed()) c.resize(); }, 80);
    Charts.mk(el, function(){
      var b = Charts.base(), g1 = cssv('--pri-g1') || cssv('--btn-pri'), g2 = cssv('--pri-g2') || cssv('--btn-pri');
      var pm = /^#([0-9a-f]{6})$/i.exec(String(cssv('--btn-pri')).trim()), hov = pm ? 'rgba(' + [0, 2, 4].map(function(k){ return parseInt(pm[1].substr(k, 2), 16); }).join(',') + ',.2)' : cssv('--accent-bg');
      var lbl = { color:cssv('--ink-2'), fontSize:12, fontWeight:600, fontFamily:'Manrope, sans-serif' };   /* value axis in the same face as the category names */
      return Object.assign(b, {
        tooltip:Object.assign({}, b.tooltip, { trigger:'axis', axisPointer:{ type:'none' }, formatter:function(ps){
          var i = ps[0].dataIndex, g = C[i], n = groups[g];
          return Charts.tip({ t:full(g), total:R.num(n), rowsTitle:'By status',
            rows:BUCKETS.map(function(bk, bi){ var v = split[bi][i]; return { c:cssv(bk.c), n:bk.n, v:v, s:n ? Math.round(v / n * 100) + '%' : '0%' }; }),
            foot:'Click to open its ULDs' }); } }),
        grid:{ left:40, right:12, top:16, bottom:34, containLabel:false },
        xAxis:Object.assign({ type:'category', data:C.map(function(g){ return name(g).split(' · ')[0]; }) }, Charts.axis(), { splitLine:{ show:false }, axisTick:{ show:false },
          axisLabel:{ interval:0, margin:12, color:cssv('--ink-2'), fontSize:12, fontWeight:600, fontFamily:'Manrope, sans-serif' } }),
        yAxis:Object.assign({ type:'value', min:0, max:top, interval:stp * (top / stp > 6 ? 2 : 1), name:'', nameLocation:'end', nameGap:12,
          nameTextStyle:{ color:cssv('--ink-2'), fontSize:12, fontWeight:600, fontFamily:'Manrope, sans-serif', align:'right' } }, Charts.axis(), { axisLine:{ show:false },
          splitLine:{ lineStyle:{ color:cssv('--edge'), type:'dashed' } }, axisLabel:lbl }),
        series:[
          { name:'Track', type:'bar', barWidth:'48%', barMaxWidth:40, barGap:'-100%', z:1, silent:true, tooltip:{ show:false },
            itemStyle:{ color:cssv('--accent-dim'), borderRadius:[6, 6, 0, 0] }, blur:{ itemStyle:{ opacity:1 } }, emphasis:{ itemStyle:{ color:hov } },
            data:C.map(function(){ return top; }) },
          { name:'ULDs', type:'bar', barWidth:'48%', barMaxWidth:40, z:2, cursor:'pointer',
            itemStyle:{ borderRadius:[6, 6, 0, 0], color:new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset:0, color:g1 }, { offset:1, color:g2 }]) },
            emphasis:{ itemStyle:{ shadowBlur:10, shadowColor:cssv('--btn-pri-glow') } },
            label:{ show:true, position:'top', distance:6, color:cssv('--ink-2'), fontSize:12, fontWeight:700, fontFamily:'Manrope, sans-serif' },
            data:C.map(function(g){ return groups[g]; }) }
        ]
      });
    }, function(p){
      var g = C[p.dataIndex]; if (g == null) return;
      openList(OWN_BY.filter(function(o){ return o.k === ST.own; })[0].label + ' ' + full(g), S.filter(match(g)));
    }, { rows:true });
  }
  $('own-by').innerHTML = OWN_BY.map(function(o){ return '<option value="' + o.k + '">By ' + o.label.toLowerCase() + '</option>'; }).join('');
  $('own-by').value = ST.own;
  $('own-by').onchange = function(){ ST.own = this.value; renderOwn(subset()); };

  /* ── reconciliation (FR-74) ─────────────────────────────────────── */
  /* ── reconciliation (FR-041–047, FR-74, BR-011) ────────────────────
     One question: is our record right, and what do I fix? Accuracy first,
     then the four kinds of discrepancy in plain words, each with how old the
     oldest one is and what to do. Every row opens its ULDs. */
  var REC = [
    { k:'notseen', t:'Not seen', cls:'p1', d:'Expected here, but no camera or scan has seen it since the check', act:'Search the zone',
      fn:function(u){ return u.recon === 'Not seen'; }, age:function(u){ return u.lastSeenMin / 60; } },
    { k:'unexpected', t:'Unexpected', cls:'p2', d:'Seen here, but no message or transfer says it should be', act:'Confirm the arrival or transfer',
      fn:function(u){ return u.recon === 'Unexpected'; }, age:function(u){ return u.reconAgeH || 0; } },
    { k:'misplaced', t:'Wrong zone', cls:'p2', d:'Outside the zones it is allowed in', act:'Move it back or correct the record',
      fn:IS.misplaced, age:function(u){ return alertAgeH(u, 'Wrong location'); } },
    { k:'custody', t:'Wrong holder', cls:'p1', d:'Holder does not match the owner or the flight', act:'Fix the custody',
      fn:function(u){ return u.flags.indexOf('Custody mismatch') >= 0; }, age:function(u){ return alertAgeH(u, 'Custodian / operator mismatch'); } }
  ];
  /* how long a discrepancy has been open = the age of its alert */
  function alertAgeH(u, type){ var a = M.alerts.filter(function(x){ return x.uld === u.id && x.type === type; })[0]; return a ? a.min / 60 : 0; }
  function renderRec(){
    var r = M.recon, ground = U.filter(function(u){ return u.zone !== 'FLT'; });
    var rows = REC.map(function(x){ var L = U.filter(x.fn); return { x:x, L:L, oldest:L.reduce(function(m, u){ return Math.max(m, x.age(u)); }, 0) }; });
    var open = rows.reduce(function(t, y){ return t + y.L.length; }, 0);
    var bad = {}; rows.forEach(function(y){ y.L.forEach(function(u){ if (u.zone !== 'FLT') bad[u.id] = 1; }); });
    var ok = ground.length - Object.keys(bad).length, acc = ok / Math.max(1, ground.length);
    var oldest = rows.reduce(function(m, y){ return Math.max(m, y.oldest); }, 0);
    var waived = M.reconWaived.filter(function(w){ return w.h < 24; }).length;
    /* flat: one summary line, then one row per kind — dot · name · meaning · count · › */
    var st = acc >= .98 ? 'ok' : acc >= .95 ? 'p2' : 'p1';
    $('rec-acc').innerHTML = '<div class="fz-sum"><b class="fz-big ' + st + '">' + (acc * 100).toFixed(1) + '%</b><span class="fz-k">record accuracy</span>' +
      '<span class="fz-meta"><b>' + R.num(ok) + '</b> of <b>' + R.num(ground.length) + '</b> ULDs on the ground match the record</span>' +
      '<span class="fz-bar ' + st + '" aria-hidden="true"><i style="width:' + (acc * 100).toFixed(1) + '%"></i></span></div>' +
      /* 29 Oct 2026: open · oldest · waived as three figures (they were the tail of one long sentence) */
      '<div class="fz-figs"><div><b>' + open + '</b><span>Open</span></div><div><b>' + R.dur(oldest) + '</b><span>Oldest open</span></div><div><b>' + waived + '</b><span>Waived in 24 h</span></div></div>';
    $('rec-list').className = 'fz-rows';
    $('rec-list').innerHTML = rows.map(function(y, i){
      var n = y.L.length, c = n ? y.x.cls : 'none';
      return '<button class="fz-r' + (n ? '' : ' none') + '" type="button" data-r="' + i + '" title="' + R.esc(y.x.d + (n ? ' · oldest ' + R.dur(y.oldest) : '')) + '">' +
        '<i class="dot ' + c + '"></i><b class="nm">' + y.x.t + '</b><span class="ds">' + y.x.d + '</span><b class="n ' + c + '">' + n + '</b>' +
        '<span class="go">' + icon('<path d="M9 18l6-6-6-6"/>', 15) + '</span></button>';
    }).join('');
    $('rec-list').onclick = function(e){
      var b = e.target.closest('[data-r]'); if (!b) return;
      var y = rows[+b.dataset.r]; if (y.L.length) location.href = 'reconciliation.html?kind=' + y.x.k;   /* the Reconciliation screen fixes them one by one */
    };
  }
  $('b-rec').onclick = function(){ location.href = 'reconciliation.html'; };

  /* ── idle stock ageing ──────────────────────────────────────────── */
  /* ageing runs green → yellow → orange → red, never through grey (Design.md §3.6) */
  var AGE = [
    { n:'< 6 h', lo:0, hi:6, c:'--f-done' }, { n:'6–24 h', lo:6, hi:24, c:'--f-done' },
    { n:'1–2 d', lo:24, hi:48, c:'--f-risk' }, { n:'2–3 d', lo:48, hi:72, c:'--f-warn' },
    { n:'3–7 d', lo:72, hi:168, c:'--f-late' }, { n:'> 7 d', lo:168, hi:1e9, c:'--f-late' }
  ];
  function renderDwell(S){
    var el = $('ch-dwell'); Charts.disposeIn(el.parentNode);
    el.style.height = '400px';
    var idle = S.filter(IS.available);
    var V = AGE.map(function(k){ return count(idle, function(u){ return u.dwellH >= k.lo && u.dwellH < k.hi; }); });
    var top = Math.max(10, Math.ceil(Math.max.apply(null, V.concat([1])) * 1.1 / 20) * 20);
    /* 29 Oct 2026, reference: an area line — one point per age bucket on the theme colour, a soft fill fading to the
       baseline, dashed grid both ways, the count over each point. Hover anywhere in a column for its tooltip; click
       anywhere in the column (not only on the point) to open its ULDs. Data, tooltip and click-through unchanged. */
    var open = function(i){ var k = AGE[i]; if (!k || !V[i]) return;
      openList('Idle ' + k.n + ' · available', idle.filter(function(u){ return u.dwellH >= k.lo && u.dwellH < k.hi; })); };
    var c = Charts.mk(el, function(){
      var b = Charts.base(), lbl = { color:cssv('--ink-2'), fontSize:el.clientWidth < 360 ? 11 : 12, fontWeight:600, fontFamily:'Manrope, sans-serif' };
      var pri = String(cssv('--btn-pri')).trim(), g1 = cssv('--pri-g1') || pri, g2 = cssv('--pri-g2') || pri;
      var m = /^#([0-9a-f]{6})$/i.exec(pri), rgb = m ? [0, 2, 4].map(function(k){ return parseInt(m[1].substr(k, 2), 16); }).join(',') : '37,99,235';
      var grid = { lineStyle:{ color:cssv('--edge'), type:'dashed' } }, night = document.documentElement.getAttribute('data-view') !== 'day';   /* a stronger fill on the dark card */
      return Object.assign(b, {
        tooltip:Object.assign({}, b.tooltip, { trigger:'axis', axisPointer:{ type:'line', lineStyle:{ color:'rgba(' + rgb + ',.35)', width:1, type:'dashed' } }, formatter:function(ps){
          var i = ps[0].dataIndex, k = AGE[i], v = V[i];
          /* idle = serviceable, available, not blocked; age = time in the current zone. Breakdown: where they sit
             (largest first, the rest as "Other zones"), each with its share of this bucket */
          var L = idle.filter(function(u){ return u.dwellH >= k.lo && u.dwellH < k.hi; }), z = {};
          L.forEach(function(u){ z[u.zone] = (z[u.zone] || 0) + 1; });
          var Z = Object.keys(z).sort(function(a, b2){ return z[b2] - z[a]; }), top = Z.slice(0, 4), rest = Z.slice(4).reduce(function(t, x){ return t + z[x]; }, 0);
          var pc = function(n){ return Math.round(n / v * 100) + '%'; };
          return Charts.tip({ t:'Idle for ' + k.n.replace('< ', 'under ').replace('> ', 'over '), total:R.num(v),
            totalSub:!v ? 'None right now' : Math.round(v / idle.length * 100) + '% of all ' + R.num(idle.length) + ' idle ULDs',
            rowsTitle:v ? 'Where they are' : null,
            rows:top.map(function(x){ return { c:cssv(k.c), n:R.zoneName(x), v:z[x], s:pc(z[x]) }; })
              .concat(rest ? [{ c:cssv('--edge-2'), n:'Other zones (' + (Z.length - 4) + ')', v:rest, s:pc(rest) }] : []),
            notes:k.lo >= 48 && v ? [{ t:'Over the 48 h dwell limit', warn:true }] : [],
            foot:v ? 'Click to open these ULDs' : null }); } }),
        grid:{ left:8, right:16, top:28, bottom:8, containLabel:true },
        xAxis:Object.assign({ type:'category', boundaryGap:true, data:AGE.map(function(k){ return k.n; }) }, Charts.axis(), {
          axisLine:{ show:true, lineStyle:{ color:cssv('--edge-2') } }, axisTick:{ show:false }, splitLine:{ show:true, lineStyle:grid.lineStyle },
          axisLabel:Object.assign({ interval:0, hideOverlap:false, margin:14 }, lbl) }),
        yAxis:Object.assign({ type:'value', min:0, max:top, splitNumber:5 }, Charts.axis(), { axisLine:{ show:false }, axisTick:{ show:false },
          splitLine:grid, axisLabel:Object.assign({ margin:12 }, lbl) }),
        series:[{ type:'line', name:'Available ULDs', data:V, smooth:.25, smoothMonotone:'x', z:3, cursor:'pointer',
          symbol:'circle', symbolSize:10, showAllSymbol:true,
          lineStyle:{ width:2.5, cap:'round', join:'round', color:new echarts.graphic.LinearGradient(0, 0, 1, 0, [{ offset:0, color:g1 }, { offset:1, color:g2 }]) },
          itemStyle:{ color:cssv('--panel'), borderColor:pri, borderWidth:2 },
          emphasis:{ scale:1.4, itemStyle:{ color:pri, borderColor:cssv('--panel'), borderWidth:2.5, shadowBlur:8, shadowColor:'rgba(' + rgb + ',.45)' } },
          areaStyle:{ color:new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset:0, color:'rgba(' + rgb + ',' + (night ? .42 : .30) + ')' }, { offset:1, color:'rgba(' + rgb + ',.02)' }]) },
          label:{ show:true, position:'top', distance:9, color:cssv('--ink-2'), fontSize:12, fontWeight:700, fontFamily:'Manrope, sans-serif' } }]
      });
    }, null, { rows:true });
    if (c){
      var at = function(e){ var p = [e.offsetX, e.offsetY]; return c.containPixel({ gridIndex:0 }, p) ? Math.round(c.convertFromPixel({ gridIndex:0 }, p)[0]) : -1; };
      c.getZr().on('click', function(e){ var i = at(e); if (i >= 0) open(i); });
      c.getZr().on('mousemove', function(e){ var i = at(e); c.getZr().setCursorStyle(i >= 0 && V[i] ? 'pointer' : 'default'); });
    }
  }

  /* ── maintenance (FR-73, BR-005, BR-010) ──────────────────────────
     Where is every damaged ULD in the repair flow, and what is late? The
     steps are the Workshop board's columns, plus the AI candidates waiting
     for an inspector in front. Then the repair SLA in three plain states,
     and the damage seen most. */
  function renderMaint(S){
    var inS = {}; S.forEach(function(u){ inS[u.id] = 1; });
    var W = M.workOrders.filter(function(w){ return inS[w.uld]; }), sla = M.maint.slaH;
    var open = W.filter(function(w){ return w.stage !== 'Released'; });
    var rel = WSH.releasedToday().filter(function(w){ return inS[w.uld]; });
    var uOf = function(L){ return L.map(function(w){ return byId[w.uld]; }).filter(Boolean); };
    var STEPS = [
      { t:'To inspect', s:'✦ AI suspects damage', L:null, U:S.filter(IS.suspected), cls:'gap' },
      { t:'New', s:'waiting for diagnosis', L:open.filter(function(w){ return w.stage === 'New'; }) },
      { t:'Diagnosed', s:'repair decided', L:open.filter(function(w){ return w.stage === 'Diagnosed'; }) },
      { t:'Parts / approval', s:'waiting on parts or owner', L:open.filter(function(w){ return /Awaiting (parts|approval)/.test(w.stage); }) },
      { t:'In repair', s:'work in progress', L:open.filter(function(w){ return w.stage === 'In repair'; }) },
      { t:'Awaiting RTS', s:'repaired · to be checked', L:open.filter(function(w){ return w.stage === 'Awaiting RTS'; }) },
      { t:'Released', s:'back in service · 24 h', L:rel, cls:'ok' }
    ];
    $('mnt-flow').innerHTML = STEPS.map(function(x, i){
      var n = x.U ? x.U.length : x.L.length;
      /* step tile: name, count, then "n late" as a chip — or a quiet "on time" / "in 24 h" (To inspect has no status line) */
      return '<li><button type="button" class="fz-st' + (n ? '' : ' none') + (x.cls ? ' ' + x.cls : '') + '" data-s="' + i + '" title="' + R.esc(x.t + ' — ' + x.s) + '">' +
        '<span>' + x.t + '</span><b>' + n + '</b></button></li>';
    }).join('');
    $('mnt-flow').onclick = function(e){
      var b = e.target.closest('[data-s]'); if (!b) return;
      var x = STEPS[+b.dataset.s]; openList(x.t + ' · ' + x.s, x.U || uOf(x.L));
    };
    /* SLA: three plain states, one bar */
    var SL = [
      { k:'ok', t:'On track', d:'more than 12 h left', fn:function(w){ return WSH.sla(w).left >= 12; } },
      { k:'p2', t:'Due within 12 h', d:'act today', fn:function(w){ var l = WSH.sla(w).left; return l >= 0 && l < 12; } },
      { k:'p1', t:'Over SLA', d:'past ' + sla + ' h', fn:function(w){ return WSH.sla(w).over; } }
    ].map(function(x){ x.L = open.filter(x.fn); return x; });
    $('sla-h').textContent = 'target ' + sla + ' h from defect to release';
    var worst = SL[2].L.length ? SL[2] : SL[1].L.length ? SL[1] : SL[0];
    /* donut of the three states (part of the open work orders), the worst one in the centre;
       beside it one row per state; the late count per step stays in each step's list and in the SLA rows */
    var tot = Math.max(1, open.length), deg = 0, live = SL.filter(function(x){ return x.L.length; }), gap = live.length > 1 ? 2 : 0;
    var ring = live.map(function(x){ var a0 = deg, a1 = deg + x.L.length / tot * 360; deg = a1;
      return 'var(--' + x.k + ') ' + (a0 + gap / 2) + 'deg ' + (a1 - gap / 2) + 'deg, var(--panel) ' + (a1 - gap / 2) + 'deg ' + a1 + 'deg'; }).join(', ');
    $('mnt-sla').innerHTML = '<div class="sla">' +
        '<div class="sla-d" role="img" aria-label="' + SL.map(function(x){ return x.t + ' ' + x.L.length; }).join(', ') + '" style="background:conic-gradient(' + (ring || 'var(--track) 0deg 360deg') + ')">' +
          '<div><b class="' + worst.k + '">' + worst.L.length + '</b><span>' + worst.t + '</span></div></div>' +
        '<div class="fz-lg sla-l">' + SL.map(function(x){ return '<button type="button" data-sl="' + x.k + '" title="' + x.t + ' — ' + x.d + '"><i class="dot ' + x.k + '"></i>' +
          '<span class="t">' + x.t + '<small>' + x.d + '</small></span><b>' + x.L.length + '</b><em>' + Math.round(x.L.length / tot * 100) + '%</em></button>'; }).join('') + '</div>' +
      '</div>';
    $('mnt-sla').onclick = function(e){
      var b = e.target.closest('[data-sl]'); if (!b) return;
      var x = SL.filter(function(y){ return y.k === b.dataset.sl; })[0]; openList('Repair SLA · ' + x.t, uOf(x.L), x.d);
    };
    /* damage: ranked, one neutral colour */
    var dmg = {}; open.forEach(function(w){ dmg[w.comp] = (dmg[w.comp] || 0) + 1; });
    var D = Object.keys(dmg).sort(function(a, b){ return dmg[b] - dmg[a]; }), mx = D.length ? dmg[D[0]] : 1;
    var vis = open.filter(function(w){ return w.found === 'Vision'; }).length;
    $('dmg-h').textContent = open.length ? Math.round(vis / open.length * 100) + '% found by cameras' : '';
    /* ranked rows — the same as the Live inventory breakdown */
    $('mnt-dmg').innerHTML = D.length ? '<ol class="bkl">' + D.slice(0, 5).map(function(c){
      return '<li><button type="button" class="bkr" data-c="' + R.esc(c) + '"><span class="bn"><b>' + R.esc(c) + '</b></span><span class="bv"><b>' + dmg[c] + '</b><i>' + R.pct(dmg[c] / Math.max(1, open.length)) + '</i></span><span class="bb"><i style="width:' + (dmg[c] / mx * 100) + '%"></i></span></button></li>';
    }).join('') + '</ol>' : '<div class="empty">No open damage.</div>';
    $('mnt-dmg').onclick = function(e){
      var b = e.target.closest('[data-c]'); if (!b) return;
      openList('Damage · ' + b.dataset.c, uOf(open.filter(function(w){ return w.comp === b.dataset.c; })));
    };
  }
  $('b-wsh').onclick = function(){ location.href = 'workshop.html'; };

  /* ── needs attention (FR-60–66, FRD §13, FR-027, FR-054) ──────────
     Two kinds of work, one list each:
     · ALERTS — the FRD §13 types. The tag is the FRD severity (Critical ·
       High · Medium), fixed per type. What makes one more pressing (a flight
       soon, days missing) is an urgency line, and urgent alerts sort first
       within their severity. Alerts are acknowledged, then resolved.
     · TASKS — vision reviews, approvals and inspections due. Not FRD alerts,
       so no severity: just what it is and when it is due.
     Rules live in js/priority.js. */
  var KINDS = [{ k:'alerts', label:'Alerts' }, { k:'tasks', label:'Tasks' }];
  var TASK_TO = { Review:'CV Operations', Approval:'Supervisor / Master Admin', Inspection:'ULD Inspector' };
  function isAcked(a){ return a.acked; }
  function setAck(a){ a.acked = true; a.ackBy = 'Master Admin'; a.ackAt = Date.now(); }
  function evalA(a){ return PRI.evaluate(a.type, a.ctx, a.min, isAcked(a)); }
  function itemsOf(kind){
    if (kind === 'alerts') return M.alerts.filter(function(a){ return zoneInTerm(a.zone); }).map(function(a){ return { kind:'alert', a:a, ev:evalA(a) }; });
    return M.reviews.filter(function(r){ return zoneInTerm(r.zone); }).map(function(r){ return { kind:'Review', r:r, t:PRI.task('Review', { conf:r.conf }, r.min) }; })
      .concat(M.approvals.map(function(a){ return { kind:'Approval', ap:a, t:PRI.task('Approval', {}, a.min) }; }))
      .concat(M.inspections.filter(function(x){ return zoneInTerm(x.zone); }).map(function(x){ return { kind:'Inspection', ins:x, t:PRI.task('Inspection', { dueMin:x.dueMin }, 0) }; }));
  }
  function timer(label, min){ return '<span class="who sla' + (min < 0 ? ' late' : min < 15 ? ' soon' : '') + '">' + label + '</span>'; }
  /* needs-attention card (redesigned 27 Oct 2026, the Alerts page card's family, fitted to this column):
     icon tile · what · severity (alerts) or kind (tasks)  →  unit · where · when raised  →  the message, one panel  →
     footer: Acknowledge or the owner · Details · the timer. Routing stays in the card's tooltip. */
  var CIC = {     /* the category icons of js/pages/alerts.js */
    damage:'<path d="M12 3l9.5 16.5h-19z"/><path d="M12 10v4M12 17.2v.3"/>',
    dup:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/>',
    loc:'<path d="M12 21s7-6.1 7-11.5a7 7 0 00-14 0C5 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    cam:'<path d="M15 10l5-3v10l-5-3z"/><rect x="3" y="6" width="12" height="12" rx="2"/><path d="M3 3l18 18"/>',
    missing:'<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3M11 8.5v3M11 13.8v.2"/>',
    custody:'<path d="M7 16l-4-4 4-4M3 12h12M17 8l4 4-4 4M21 12H9" transform="scale(.9) translate(1.3 1.3)"/>',
    Review:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    Approval:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
    Inspection:'<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2"/><path d="M9 14l2 2 4-4"/>',
    other:'<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16v.2"/>'
  };
  var PIN = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.1 7-11.5a7 7 0 00-14 0C5 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
  function dac(o){
    return '<article class="alertcard dac' + (o.cls ? ' ' + o.cls : '') + '" title="' + R.esc(o.tip) + '">' +
      '<div class="dac-top"><span class="dac-ic" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (CIC[o.ic] || CIC.other) + '</svg></span>' +
        '<b class="dac-t">' + o.title + '</b>' + o.chip + '</div>' +
      '<div class="dac-u"><span class="dac-id">' + o.unit + '</span>' + (o.where ? '<span class="dac-z">' + PIN + o.where + '</span>' : '') + (o.when ? '<span class="dac-w">' + o.when + '</span>' : '') + '</div>' +
      '<div class="dac-f' + (o.urg ? ' u' : '') + '"><span>' + o.body + '</span>' + (o.urg ? '<em>⏱ ' + o.urg + '</em>' : '') + '</div>' +
      '<div class="acts">' + o.acts + '</div></article>';
  }
  function card(it){
    if (it.kind === 'alert'){
      var a = it.a, ev = it.ev, by = a.ackBy || null, c = catOf(a);
      return dac({ cls:ev.p + ' c-' + c.k, ic:c.k, title:R.esc(a.type), tip:c.label + ' · ' + ev.sev + ' · ' + ev.why + ' · routed to ' + a.to,
        chip:'<span class="sb asev ' + ev.p + '" title="' + R.esc(ev.sev + ' · ' + ev.why) + '"><i></i>' + ev.sev + '</span>',
        unit:a.uld ? R.uldLink(a.uld) : '<b>' + R.esc(R.zoneName(a.zone)) + '</b>', where:a.uld ? R.esc(R.zoneName(a.zone)) : '', when:R.ago(a.min),
        body:a.body, urg:ev.urgent ? R.esc(ev.urgency) : '',
        acts:(by ? '<span class="ackd">✓ ' + R.esc(by) + '</span>' : '<button class="abtn prim" type="button" data-ack="' + a.id + '">Acknowledge</button>') +
          '<button class="abtn" type="button" data-open="' + a.id + '">Details</button>' + timer(ev.breach, ev.breachIn) });
    }
    var t = it.t, chip = '<span class="dac-k">' + it.kind + '</span>';
    if (it.kind === 'Review'){
      var r = it.r;
      return dac({ cls:'task c-review', ic:'Review', title:R.esc(r.kind) + ' · ' + r.conf + '%', tip:'Review · routed to ' + TASK_TO.Review, chip:chip,
        unit:'<b class="mono">' + R.uldId(r.uld) + '</b>', where:R.esc(R.zoneName(r.zone)), when:R.ago(r.min),
        body:'AI read it at <b>' + r.cam + '</b> — ' + R.esc(r.alt) + '. Below the 90% auto-accept band.',
        acts:'<button class="abtn prim" type="button" data-rv="ok" data-u="' + r.uld + '">Confirm read</button>' +
          '<button class="abtn" type="button" data-rv="open" data-u="' + r.uld + '">Correct in Vision Review</button>' + timer(t.label, t.due) });
    }
    if (it.kind === 'Approval'){
      var ap = it.ap;
      return dac({ cls:'task c-approval', ic:'Approval', title:R.esc(ap.kind), tip:'Approval · routed to ' + TASK_TO.Approval, chip:chip,
        unit:'<b class="mono">' + ap.id + '</b>' + (ap.uld ? ' · <b class="mono">' + R.uldId(ap.uld) + '</b>' : ''), where:'', when:R.ago(ap.min),
        body:R.esc(ap.note) + '. Requested by ' + R.esc(ap.by) + '.',
        acts:'<button class="abtn prim" type="button" data-ap="' + ap.id + '">Approve</button>' +
          '<button class="abtn danger" type="button" data-rj="' + ap.id + '">Reject…</button>' + timer(t.label, t.due) });
    }
    var x = it.ins;
    return dac({ cls:'task c-insp', ic:'Inspection', title:'Periodic inspection', tip:'Inspection · routed to ' + TASK_TO.Inspection, chip:chip,
      unit:'<b class="mono">' + R.uldId(x.uld) + '</b>', where:R.esc(R.zoneName(x.zone)), when:'',
      body:R.esc(x.note) + '. Stays allocatable until the due date.',
      acts:'<button class="abtn prim" type="button" data-in="' + x.uld + '">Inspect now →</button>' + timer(t.label, t.due) });
  }
  var ALERT_F = [{ k:'p1', label:'Critical' }, { k:'p2', label:'High' }, { k:'p3', label:'Medium' }];
  /* alert categories (dropdown + card tag). Severity stays as the card colour and in the tag's tooltip. */
  var ACAT = [
    { k:'damage', label:'Unserviceable / Damage', types:['Unserviceable allocation', 'Damage detected', 'Repair SLA breach'] },
    { k:'dup', label:'Duplicate', types:['Duplicate identity'] },
    { k:'loc', label:'Wrong location', types:['Wrong location'] },
    { k:'cam', label:'Camera silence', types:['Camera / sensor outage', 'Vision model drift'] },
    { k:'missing', label:'Missing', types:['Missing ULD', 'Inventory mismatch'] },
    { k:'custody', label:'Handler / Owner mismatch', types:['Custodian / operator mismatch', 'Inbound vs outbound operator'] }
  ];
  function catOf(a){ return ACAT.filter(function(c){ return c.types.indexOf(a.type) >= 0; })[0] || { k:'other', label:'Other' }; }
  ST.alCat = 'all'; ST.alSev = 'all';
  var TASK_F = [{ k:'Review', label:'Reviews' }, { k:'Approval', label:'Approvals' }, { k:'Inspection', label:'Inspections' }];
  function renderAlerts(){
    UI.seg($('al-kind'), KINDS.map(function(k){ return { k:k.k, label:k.label, n:itemsOf(k.k).length }; }),
      ST.alKind, function(k){ ST.alKind = k; ST.alTab = 'all'; renderAlerts(); }, 'fbtn');
    var all = itemsOf(ST.alKind), isA = ST.alKind === 'alerts';
    $('al-tabs').hidden = true;
    var sel = $('al-cat'); sel.setAttribute('aria-label', isA ? 'Alert type' : 'Task type');
    /* severity (alerts only): each dropdown counts what it would show with the other one applied */
    var bySev = function(i){ return ST.alSev === 'all' || i.ev.p === ST.alSev; }, byCat = function(i){ return ST.alCat === 'all' || catOf(i.a).k === ST.alCat; };
    $('al-sevw').hidden = !isA;
    if (isA){
      var sv = $('al-sev'), inCat = all.filter(byCat);
      sv.innerHTML = '<option value="all">Severity: all (' + inCat.length + ')</option>' + ['p1', 'p2', 'p3'].map(function(p){
        return '<option value="' + p + '">Severity: ' + PRI.SEV[p] + ' (' + inCat.filter(function(i){ return i.ev.p === p; }).length + ')</option>'; }).join('');
      sv.value = ST.alSev; sv.classList.toggle('on', ST.alSev !== 'all');
      sv.onchange = function(){ ST.alSev = this.value; renderAlerts(); };
      var inSev = all.filter(bySev);
      sel.innerHTML = '<option value="all">All alerts (' + inSev.length + ')</option>' + ACAT.map(function(c){
        return '<option value="' + c.k + '">' + c.label + ' (' + inSev.filter(function(i){ return catOf(i.a).k === c.k; }).length + ')</option>'; }).join('');
      sel.value = ST.alCat;
      sel.onchange = function(){ ST.alCat = this.value; renderAlerts(); };
    } else {
      if (ST.alTab !== 'all' && !TASK_F.some(function(s){ return s.k === ST.alTab; })) ST.alTab = 'all';
      sel.innerHTML = '<option value="all">All tasks (' + all.length + ')</option>' + TASK_F.map(function(s){
        return '<option value="' + s.k + '">' + s.label + ' (' + all.filter(function(i){ return i.kind === s.k; }).length + ')</option>'; }).join('');
      sel.value = ST.alTab;
      sel.onchange = function(){ ST.alTab = this.value; renderAlerts(); };
    }
    var list = all.filter(function(i){
      if (isA) return byCat(i) && bySev(i);
      return ST.alTab === 'all' || i.kind === ST.alTab;
    }).sort(isA ? function(x, y){ return PRI.compare(x.ev, y.ev); } : function(x, y){ return x.t.due - y.t.due; });
    var picked = isA ? ST.alCat !== 'all' || ST.alSev !== 'all' : ST.alTab !== 'all';
    var vk = ST.alKind + '|' + ST.alCat + '|' + ST.alSev + '|' + ST.alTab;   /* a new filter starts the slider at the first card */
    if (vk !== renderAlerts.vk){ renderAlerts.vk = vk; $('alerts').scrollLeft = 0; }
    $('alerts').innerHTML = list.length ? list.map(card).join('') :
      '<div class="empty">' + (picked ? 'No ' + R.esc((isA ? [ST.alSev !== 'all' ? PRI.SEV[ST.alSev] : '', ST.alCat !== 'all' ? sel.options[sel.selectedIndex].text.replace(/ \(\d+\)$/, '') : ''].filter(Boolean).join(' / ') : sel.options[sel.selectedIndex].text.replace(/ \(\d+\)$/, ''))) + (isA ? ' alerts' : '') + ' open right now. <button type="button" class="lnk" data-clr="1">Show all ' + (isA ? 'alerts' : 'tasks') + '</button>'
        : 'Nothing here' + (ST.term !== 'ALL' ? ' for ' + termName() : '') + ' — no open ' + (isA ? 'alerts' : 'tasks') + '.') + '</div>';
    paintBell();
  }
  /* the top-bar bell counts the same thing the panel shows: open Critical + High alerts */
  function paintBell(){
    var n = M.alerts.filter(function(a){ var p = evalA(a).p; return p === 'p1' || p === 'p2'; }).length;
    var b = document.querySelector('#b-bell .bdg');
    if (b){ b.textContent = n; b.hidden = !n; }
    var bell = $('b-bell'); if (bell) bell.title = n + ' open Critical and High alerts';
  }
  function ack(id){
    setAck(M.alerts.filter(function(a){ return a.id === id; })[0]); M.save(); renderAlerts();
    UI.toast('Alert acknowledged', id + ' · resolve time now running · audit entry created.');
  }
  /* Needs attention is a horizontal slider: drag with the mouse (a drag never fires the card's buttons),
     scroll sideways with a trackpad / shift + wheel, or step with ‹ › — touch scrolls natively */
  (function(){
    var el = $('alerts'), down = false, moved = false, x0 = 0, s0 = 0;
    el.addEventListener('pointerdown', function(e){
      if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('select,input,textarea')) return;
      down = true; moved = false; x0 = e.clientX; s0 = el.scrollLeft; e.preventDefault();
    });
    window.addEventListener('pointermove', function(e){
      if (!down) return;
      var dx = e.clientX - x0;
      if (!moved && Math.abs(dx) > 5){ moved = true; el.classList.add('dragging'); }
      if (moved) el.scrollLeft = s0 - dx;
    });
    window.addEventListener('pointerup', function(){ if (!down) return; down = false; el.classList.remove('dragging'); paintNav(); });
    el.addEventListener('click', function(e){ if (moved){ e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
    el.addEventListener('dragstart', function(e){ e.preventDefault(); });
    var step = function(d){ var c = el.querySelector('.dac'); el.scrollBy({ left:d * (c ? c.offsetWidth + 14 : 360), behavior:'smooth' }); };
    function paintNav(){
      $('al-prev').disabled = el.scrollLeft <= 2; $('al-next').disabled = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
      /* where you are: "4–6 of 38" (the cards in view) */
      var cs = el.querySelectorAll('.dac'), n = cs.length, pos = $('al-pos');
      if (!n){ pos.textContent = ''; return; }
      var w = cs[0].offsetWidth + 14, a = Math.min(n, Math.round(el.scrollLeft / w) + 1), z = Math.min(n, a + Math.max(1, Math.floor((el.clientWidth - 40 + 14) / w)) - 1);
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 2) z = n;
      pos.textContent = (a === z ? a : a + '–' + z) + ' of ' + n;
    }
    $('al-prev').addEventListener('click', function(){ step(-1); });
    $('al-next').addEventListener('click', function(){ step(1); });
    el.addEventListener('scroll', function(){ paintNav(); }, { passive:true });
    /* the 10 s live refresh re-renders the cards: keep the reader's place (the browser clamps it if the list got shorter) */
    new MutationObserver(function(){ paintNav(); }).observe(el, { childList:true });
    window.addEventListener('resize', paintNav); setTimeout(paintNav, 0);
  })();
  $('alerts').addEventListener('click', function(e){
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.clr){ ST.alCat = 'all'; ST.alSev = 'all'; ST.alTab = 'all'; return renderAlerts(); }
    if (b.dataset.ack) return ack(b.dataset.ack);
    if (b.dataset.open) return openAlert(M.alerts.filter(function(a){ return a.id === b.dataset.open; })[0]);
    if (b.dataset.rv === 'ok'){
      M.reviews = M.reviews.filter(function(r){ return r.uld !== b.dataset.u; }); renderAlerts();
      return UI.toast('Read confirmed', R.uldId(b.dataset.u) + ' · event attached as CAM (human-confirmed) · audit entry created.');
    }
    if (b.dataset.rv === 'open') return location.href = 'vision-review.html?uld=' + b.dataset.u;
    if (b.dataset.in) return location.href = 'inspection.html?uld=' + b.dataset.in;
    var id = b.dataset.ap || b.dataset.rj; if (!id) return;
    var ap = M.approvals.filter(function(a){ return a.id === id; })[0];
    var done = function(word, why){
      M.approvals = M.approvals.filter(function(a){ return a.id !== id; });
      /* a repair approval moves its work order on (A2) */
      var w = ap.wo && window.WSH && WSH.byId(ap.wo), u = ap.uld && M.ulds.filter(function(x){ return x.id === ap.uld; })[0];
      if (w && ap.kind === 'Repair approval'){
        w.approval = { state:word === 'Approved' ? 'Approved' : 'Declined', ap:id, by:'Master Admin', at:Date.now() }; w.stage = 'Diagnosed'; if (word !== 'Approved') w.ber = true;
        w.hist.push({ at:Date.now(), who:'Master Admin', what:'Owner approval ' + word.toLowerCase() + ' · ' + id + (why ? ' · ' + why.toLowerCase() : '') });
      }
      if (u) ULDACT.audit(u, ap.kind, 'Pending', word, why || 'Approved in the inbox', id);
      M.save(); renderAlerts();
      UI.toast(word, id + ' · ' + ap.kind + (w ? ' · ' + w.id + ' → ' + WSH.next(w).label.replace('…', '') : '') + (why ? ' · ' + why : '') + ' · recorded in the audit trail.');
    };
    if (b.dataset.ap) done('Approved');
    else UI.reason({ title:'Reject ' + id, sub:ap.kind + ' · requested by ' + ap.by, from:'Pending', to:'Rejected',
      reasons:['Insufficient evidence', 'Cost not justified', 'Wrong disposition', 'Needs owner approval first'],
      confirm:'Reject request', danger:true, onConfirm:function(r){ done('Rejected', r); } });
  });

  var DXI = {
    pin:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    info:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
    clock:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
  };
  function openAlert(a){
    var u = a.uld ? byId[a.uld] : null, ev = evalA(a), sla = PRI.SLA[ev.p];
    var dmg = a.type === 'Damage detected' && u && u.flags.indexOf('Damage suspected') >= 0;
    /* left: what happened, the unit, the targets · right: the same "Next step" panel as the Alerts page */
    var tgt = ev.toward === 'ack' ? sla.ack : sla.res, used = tgt - ev.breachIn;
    var hm = function(m){ m = Math.max(0, Math.round(m)); return m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '') : m + ' min'; };
    var cell = function(v, k){ return '<span class="dx-z"><b title="' + R.esc(String(v).replace(/<[^>]+>/g, '')) + '">' + v + '</b><em>' + k + '</em></span>'; };
    var row = function(k, v){ return '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>'; };
    var step = function(cls, n, t, sub){ return '<li class="' + cls + '"><i>' + (cls === 'done' ? '✓' : n) + '</i><b>' + t + '</b><span>' + sub + '</span></li>'; };
    var verdict = function(x){ if (!window.ULDACT || !ULDACT.verdict) return ''; var v = ULDACT.verdict(x), k = v.ok ? (v.warn ? 'warn' : 'ok') : v.busy ? 'busy' : 'no';
      return '<div class="dx-verd ' + k + '"><b>' + (v.ok ? '✓ Allocatable' : v.busy ? 'In use' : R.LOCK + ' Not allocatable') + '</b><span>' + R.esc(v.ok ? (v.warn || 'nothing holding it') : v.why) + '</span></div>'; };
    UI.drill({
      title:a.type,
      body:'<div class="dal dx"><div class="dal-l">' +
          /* same reading order as the Alerts page: the unit and the alert's facts, what happened, response time, the ULD now */
          '<section class="dx-strip"><div class="dx-unit">' + (u ? '<a href="uld-detail.html?id=' + u.id + '" title="Open ULD 360°">' + R.uldId(u.id) + '</a>' : '<b>' + R.esc(R.zoneName(a.zone)) + '</b>') +
            '<em>' + DXI.pin + R.esc(u ? (u.zone === 'FLT' ? 'In flight' : R.zoneName(u.zone)) : ((M.zoneById[a.zone] || {}).name || 'Zone')) + '</em></div>' +
            '<div class="dx-f">' + cell(a.id, 'Alert ID') + cell(R.ago(a.min), 'Raised') + cell(R.esc(a.to), 'Routed to') + '</div></section>' +
          '<section class="dsec"><h4>What happened</h4><div class="dx-what">' + DXI.info + '<div><p>' + a.body + '</p>' +
            (ev.urgent ? '<p class="urg">' + DXI.clock + R.esc(ev.urgency) + '</p>' : '') + '</div></div></section>' +
          '<section class="dsec"><h4>Response time</h4><ol class="dx-steps">' +
            step('done', 1, 'Raised', R.ago(a.min) + ' · notified by ' + sla.notify) +
            step(isAcked(a) ? 'done' : ev.breachIn < 0 ? 'late' : 'now', 2, 'Acknowledged', isAcked(a) ? 'by ' + R.esc(a.ackBy || a.assignee || '—') : 'target ' + hm(sla.ack) + (ev.toward === 'ack' ? ' · ' + (ev.breachIn < 0 ? 'overdue ' + hm(-ev.breachIn) : hm(ev.breachIn) + ' left') : '')) +
            step(isAcked(a) ? (ev.breachIn < 0 ? 'late' : 'now') : '', 3, 'Resolved', 'target ' + hm(sla.res) + (isAcked(a) ? ' · ' + (ev.breachIn < 0 ? 'overdue ' + hm(-ev.breachIn) : hm(ev.breachIn) + ' left') : '')) +
            '</ol><p class="anote">“' + R.esc(a.type) + '” alerts are always <b>' + ev.sev + '</b>' + (ev.urgent ? ' — <b>urgent</b>, so it is listed first' : '') +
            '. Acknowledge within ' + hm(sla.ack) + ', resolve within ' + hm(sla.res) + '.</p></section>' +
          (u ? '<section class="dsec"><h4>The ULD now</h4><div class="dx-card">' + verdict(u) +
              '<div class="dx-chips">' + R.serv(u.serv) + R.sb(u.ops, R.opsCls[u.ops]) + (u.maint !== 'None' ? R.sb(u.maint, R.maintCls[u.maint]) : '') + u.flags.map(R.flag).join('') + '</div>' +
              '<dl class="dx-dl">' + row('Type', u.type + ' · ' + R.esc((M.typeById[u.type] || {}).name || '')) + row('Location', R.esc(u.zone === 'FLT' ? 'In flight' : R.zoneName(u.zone))) + row('Flight', u.flight || '—') +
                row('Owner', R.esc((M.ownerById[u.owner] || {}).name || u.owner)) + row('Operator', u.operator) + row('Held by', u.custodian) + '</dl></div></section>' : '') +
        '</div><div class="dal-r pbody">' +
          R.pclock({ lbl:ev.toward === 'ack' ? 'Acknowledge' : 'Resolve', val:ev.breachIn < 0 ? 'Overdue ' + hm(-ev.breachIn) : hm(ev.breachIn) + ' left', st:ev.breachIn < 0 ? 'over' : ev.breachIn <= tgt * .25 ? 'soon' : 'ok',
            pct:used / tgt * 100, l:isAcked(a) ? 'Acknowledged' : 'Nobody owns it yet', r:'target ' + hm(tgt) }) +
          '<section class="anext"><h3>What to do</h3>' + R.steps(recommend(a)) + '</section>' +
          (isAcked(a) ? '' : '<button class="abtn prim agobtn" type="button" data-x="ack">' + R.pico('check', 16) + 'Acknowledge — I’m on it</button>') +
          '<section class="isec"><h4>' + (isAcked(a) ? 'Fix and close' : 'Then fix and close') + '</h4><div class="afx">' +
            (dmg ? R.prow('confirm', 'Confirm damage', 'quarantine + work order', { rec:true, danger:true }) + R.prow('reject', 'Reject AI · within limits', 'stays serviceable · the model gets feedback')
                 : R.prow('resolve', 'Resolve with outcome', 'Found · Corrected · Transferred · Written off · False positive', { rec:true, ico:'done' })) +
            R.prow('open', 'Open in Alerts', 'the full alert — evidence, history, every fix', { href:'alerts.html?id=' + a.id, quiet:true, ico:'arrow' }) + '</div></section>' +
          '<section class="isec"><h4>Other actions</h4><div class="aoth"><button class="abtn" type="button" data-x="assign">Assign…</button><button class="abtn" type="button" data-x="esc">Escalate…</button><button class="abtn danger" type="button" data-x="waive">Waive…</button></div></section>' +
          '<p class="anote">Every action asks for a reason and is recorded in the audit trail with your name and the time.</p>' +
        '</div></div>',
      onRender:function(body){
        body.onclick = function(e){
          var b = e.target.closest('[data-x]'); if (!b) return;
          var x = b.dataset.x;
          if (x === 'ack'){ ack(a.id); UI.closeDrill(); }
          else if (x === 'resolve' || x === 'waive') closeAlert(a, x);
          else if (x === 'confirm') confirmDamage(a, u);
          else if (x === 'reject') rejectDamage(a, u);
          else location.href = 'alerts.html?id=' + a.id;
        };
      }
    });
  }
  /* FR-054 / AC-009: only a human changes serviceability. Confirming moves the
     unit to quarantine with a work order (BR-004, AC-010, AC-011); if it was on
     a flight, that allocation now breaks BR-003 and raises FR-62 */
  /* confirm / reject AI damage — shared with the Registry and the ULD 360° (js/uldactions.js) */
  function confirmDamage(a, u){ ULDACT.confirmDamage(u, function(t, m){ UI.closeDrill(); renderAll(); UI.toast(t, m); }); }
  function rejectDamage(a, u){ ULDACT.rejectDamage(u, function(t, m){ UI.closeDrill(); renderAll(); UI.toast(t, m); }); }
  /* BR-011: an alert closes only with a disposition, or is waived with a reason */
  function closeAlert(a, how){
    var waive = how === 'waive';
    UI.reason({
      title:(waive ? 'Waive ' : 'Resolve ') + a.id, sub:a.type + (a.uld ? ' · ' + R.uldId(a.uld) : ''),
      from:'Open · ' + evalA(a).sev, to:waive ? 'Waived' : 'Resolved',
      reasons:waive ? ['Accepted operational risk', 'Duplicate of another alert', 'Outside our responsibility', 'Known data issue — ticket raised']
        : ['Found', 'Corrected', 'Transferred', 'Written off', 'False positive'],
      confirm:waive ? 'Waive alert' : 'Resolve alert', danger:waive,
      onConfirm:function(reason){
        M.alerts = M.alerts.filter(function(x){ return x !== a; });
        UI.closeDrill(); renderAll();
        UI.toast(waive ? 'Alert waived' : 'Alert resolved', a.id + ' · ' + reason + ' · audit entry created.');
      }
    });
  }
  function recommend(a){
    return ({
      'Unserviceable allocation':'Remove the unit from the flight (Flights · ULD readiness) and allocate a serviceable unit of the same type.',
      'Duplicate identity':'Check both camera frames for an OCR misread (O/0, I/1) or a cloned label; confirm the true identity in Vision Review.',
      'Custodian / operator mismatch':'Hold loading on EK 501 and notify Air Canada ULD control; remove the unit or record an interline agreement.',
      'Missing ULD':'Investigate last known location and custodian; request a mobile scan of the last zone.',
      'Damage detected':'Look at the evidence and confirm or reject. Confirming quarantines the unit and opens a work order; serviceability changes only on your confirmation.',
      'Wrong location':'Verify the movement and update custody/location, or move the unit back.',
      'Inventory mismatch':'Reconcile and document the disposition; start a zone audit if the gap persists.',
      'Repair SLA breach':'Escalate to the Workshop Manager and update the recovery plan.',
      'Camera / sensor outage':'Restore the camera or keep the sub-zone on manual capture.',
      'Vision model drift':'Review model performance and schedule retraining.',
      'Inbound vs outbound operator':'Send a CPM update and inform the parties concerned.',
      'Dwell nearing limit':'Reposition to staging or allocate to an outbound flight before the 48 h limit.',
    })[a.type] || 'Investigate and resolve with a documented disposition.';
  }

  /* ── drill-downs ────────────────────────────────────────────────── */
  function openList(title, list, def){ INV.openList(title, list, termName(), def); }

  $('lvl').innerHTML = LEVELS.map(function(l){ return '<option value="' + l.k + '">' + (l.k === 'all' ? 'All zones' : l.label) + '</option>'; }).join('');
  $('lvl').value = ST.lvl;
  /* ULD by zone draws again when a resize crosses its mode (columns ↔ on its side) */
  var lmT; window.addEventListener('resize', function(){ clearTimeout(lmT); lmT = setTimeout(function(){
    var el = $('ch-loc'), c = el && el.__lm && window.echarts && echarts.getInstanceByDom(el);
    var o = c && c.getOption(), ax = o && (o.xAxis[0].type === 'category' ? o.xAxis[0] : o.yAxis[0]), n = ax ? (ax.data || []).length : 0;
    if (n && ((el.clientWidth - 56) / n < 46 ? 'hz' : 'col') !== el.__lm) renderLoc(subset());
  }, 200); });
  $('lvl').onchange = function(){ ST.lvl = this.value; renderLoc(subset()); };
  /* level select: terminal / zone / stand; the zone-type select only means something at zone level */
  $('loc-by').innerHTML = LOC_BY.map(function(l){ return '<option value="' + l.k + '">' + l.label + '</option>'; }).join('');
  $('loc-by').value = ST.locBy;
  function syncLocCtl(){ var own = VB && ST.locMode === 'own'; $('lvl').parentNode.hidden = own || ST.locBy !== 'zone'; $('loc-by').parentNode.hidden = own; }
  $('loc-by').onchange = function(){ ST.locBy = this.value; syncLocCtl(); renderLoc(subset()); };
  syncLocCtl();

  function renderAll(){
    var S = subset();
    renderKpis(S); renderLoc(S); renderOwn(S); renderDwell(S); renderMaint(S); renderAlerts();
    if (VB) renderShift(S);
    RF.sig = sigOf(S); paintStamp();
  }

  /* ── B: "This shift" — what changed since the shift started, for the handover ── */
  function renderShift(S){
    var since = M.shift.sinceMin, was = function(u){ return u.was || {}; };
    var T = [
      { k:'Arrived', s:'landed and offloaded', fn:function(u){ return was(u).ops === 'In-flight' && u.ops !== 'In-flight'; } },
      { k:'Allocated', s:'assigned to a flight', fn:function(u){ return was(u).ops === 'Available' && /Assigned|Built-up|Loaded/.test(u.ops); } },
      { k:'Found damaged', s:'quarantined or unserviceable', cls:'p1', fn:function(u){ return was(u).serv === 'Serviceable' && u.serv !== 'Serviceable'; } },
      { k:'Released', s:'back to service after RTS', cls:'ok', fn:function(u){ return u.releasedH != null && u.releasedH * 60 < since; } }
    ];
    var A = M.alerts.filter(function(a){ return zoneInTerm(a.zone); });
    var fresh = A.filter(function(a){ return a.min < since; }).length;
    var over = A.filter(function(a){ return evalA(a).breachIn < 0; }).length;
    var crit = A.filter(function(a){ return evalA(a).p === 'p1'; }).length;
    $('sh-ms').innerHTML = T.map(function(t, i){
      var n = count(S, t.fn);
      return '<div class="ms" role="button" tabindex="0" data-sh="' + i + '"><span class="k">' + t.k + '</span><span class="t' + (n && t.cls ? ' ' + t.cls : '') + '">' + n + '</span><span class="s">' + t.s + '</span></div>';
    }).join('') +
      '<div class="ms"><span class="k">New alerts</span><span class="t">' + fresh + '</span><span class="s">raised this shift</span></div>' +
      '<div class="ms"><span class="k">Overdue now</span><span class="t' + (over ? ' p1' : ' ok') + '">' + over + '</span><span class="s">past their response time</span></div>';
    $('sh-hand').innerHTML = '<b>Hand over:</b> ' + crit + ' Critical open · ' + over + ' overdue · ' + (M.reviews.length + M.approvals.length) + ' tasks waiting';
    $('sh-ms').onclick = function(e){
      var b = e.target.closest('[data-sh]'); if (!b) return;
      var t = T[+b.dataset.sh]; openList(t.k + ' this shift', S.filter(t.fn), 'Since ' + M.shift.start + ' IST');
    };
  }

  /* ── B: one panel answers both "where" and "whose" ── */
  if (VB){
    document.querySelector('.a-shift').hidden = false;
    var lh = document.querySelector('.a-loc .ch-a'), lb = document.querySelector('.a-loc .pbody');
    var mode = document.createElement('span'); mode.className = 'seg sm'; mode.id = 'loc-mode';
    lh.appendChild(mode);
    var ob = $('own-by').parentNode; lh.appendChild(ob); ob.hidden = true;
    var ow = document.createElement('div'); ow.className = 'own-wrap'; ow.hidden = true;
    ow.appendChild($('ch-own')); ow.appendChild($('own-lg')); lb.appendChild(ow);
    document.querySelector('.a-own').hidden = true;
    $('h-loc').textContent = 'ULD by zone';
    UI.seg(mode, [{ k:'loc', label:'By location' }, { k:'own', label:'By party' }], 'loc', function(k){
      ST.locMode = k; var own = k === 'own';
      syncLocCtl(); ob.hidden = !own; ow.hidden = !own;
      ['loc-lg', 'ch-loc', 'loc-src'].forEach(function(id){ $(id).hidden = own; });
      var S = subset(); if (own) renderOwn(S); else renderLoc(S);
    }, 'fbtn');
  }
  renderRec(); renderAll(); arm();          /* the top-bar Area filter was removed (16 Oct 2026): the dashboard is airport-wide */
})();
