/* Live inventory — the FRD FR-70 KPI set, its definitions and its drill-down.
   One definition for every screen, so every number on every page counts the
   same way. (window.INV) */
(function(){
  var INV = {};
  var has = function(u, f){ return u.flags.indexOf(f) >= 0; };
  /* flags that stop a serviceable unit from being allocated (BR-003, IA §4) */
  var BLOCK = ['Missing', 'Duplicate identity', 'Custody mismatch'];
  INV.blocked = function(u){ return BLOCK.some(function(f){ return has(u, f); }); };

  INV.IS = {
    total:function(){ return true; },
    serviceable:function(u){ return u.serv === 'Serviceable'; },
    /* allocatable: serviceable, free, nothing blocking. AI damage suspicion is a
       warning, not a block — the AI may not change serviceability (BR-005) */
    available:function(u){ return u.serv === 'Serviceable' && u.ops === 'Available' && !INV.blocked(u); },
    assigned:function(u){ return /Assigned|Built-up|Loaded/.test(u.ops); },
    transit:function(u){ return u.ops === 'In-flight' || u.ops === 'In-transit'; },
    unserv:function(u){ return u.serv === 'Unserviceable' || u.serv === 'Quarantine'; },
    quar:function(u){ return u.serv === 'Quarantine'; },
    missing:function(u){ return has(u, 'Missing'); },
    maint:function(u){ return /WO open|Under repair|Awaiting RTS/.test(u.maint); },
    suspected:function(u){ return has(u, 'Damage suspected'); },
    awaitinsp:function(u){ return u.maint === 'Awaiting inspection'; },
    inrepair:function(u){ return u.maint === 'Under repair' || u.maint === 'Awaiting RTS'; },
    /* tracking */
    located:function(u){ return u.zone !== 'FLT' && u.lastSeenMin <= 60 && !has(u, 'Missing'); },
    misplaced:function(u){ return has(u, 'Misplaced'); },
    camread:function(u){ return u.src === 'CAM'; },
    lowconf:function(u){ return u.src === 'CAM' && u.conf < 90; }
  };
  var IS = INV.IS;
  IS.inuse = IS.assigned; IS.flight = IS.transit;           /* older names */
  INV.count = function(list, fn){ var n = 0; for (var i = 0; i < list.length; i++) if (fn(list[i])) n++; return n; };

  /* ── fleet buckets: every ULD in exactly one, so parts always add up to the
     total. Shared by the Live inventory bar and the distribution chart.
     Array order = attention order (used for stacking); DISPLAY = healthy → problem. */
  INV.BUCKETS = [
    { k:'missing',  n:'Missing',       c:'--st-missing',   fn:IS.missing, d:'Expected but not observed beyond the missing threshold — last seen location kept' },
    { k:'unserv',   n:'Unserviceable', c:'--st-repair', fn:IS.unserv, d:'Unserviceable or in quarantine — never allocatable' },
    { k:'held',     n:'Held by a flag', c:'--f-risk', fn:function(u){ return u.serv === 'Serviceable' && INV.blocked(u); }, d:'Serviceable but blocked by a Duplicate identity or Custody mismatch flag' },
    { k:'assigned', n:'Assigned',      c:'--st-asg', fn:IS.assigned, d:'Linked to a flight or operation: assigned, built up or loaded' },
    { k:'transit',  n:'In-transit',    c:'--st-flight', fn:IS.transit, d:'In flight or moving off-airport' },
    { k:'available', n:'Available',    c:'--st-unasg', fn:IS.available, d:'Serviceable, free, not held by a flag — can be allocated' }
  ];
  INV.bucketOf = function(u){ for (var i = 0; i < INV.BUCKETS.length; i++) if (INV.BUCKETS[i].fn(u)) return i; return INV.BUCKETS.length - 1; };
  var DISPLAY = ['available', 'assigned', 'transit', 'held', 'unserv', 'missing'];

  /* FR-70 tiles kept for drill-down titles and definitions */
  INV.KPIS = [
    { k:'serviceable', t:'Serviceable',       d:'Serviceability = Serviceable (an AI suspicion does not change it)' },
    { k:'available',   t:'Available',         d:'Serviceable, free and not held by a Missing, Duplicate or Custody flag — can be allocated' },
    { k:'assigned',    t:'Assigned',          d:'Linked to a flight or operation: assigned, built up or loaded' },
    { k:'transit',     t:'In-transit',        d:'In flight or moving off-airport' },
    { k:'unserv',      t:'Unserviceable',     d:'Unserviceable or in quarantine — never allocatable' },
    { k:'quar',        t:'Quarantine',        d:'Confirmed beyond limits, held in quarantine' },
    { k:'missing',     t:'Missing',           d:'Expected but not observed beyond the missing threshold' },
    { k:'maint',       t:'Under maintenance', d:'Open work order: WO open, under repair or awaiting RTS' }
  ];
  INV.SETS = { inventory:INV.KPIS };

  /* a unit as it was at shift start (data/ops.js keeps u.was for the ones that changed) */
  INV.atShiftStart = function(u){ return u.was ? Object.assign({}, u, u.was) : u; };

  /* status of one KPI against its norm (MOCK.kpiRules): st = '' (normal) | 'p2' | 'p1' */
  INV.status = function(k, n, S){
    var r = (window.MOCK.kpiRules || {})[k]; if (!r) return { st:'', txt:'' };
    var M = window.MOCK, v, txt = r.txt;
    if (r.ratio) v = n / Math.max(1, r.ratio === 'ground' ? INV.count(S, function(u){ return u.zone !== 'FLT'; }) : S.length);
    else if (r.cap){ var z = M.zoneById[r.cap], inZ = INV.count(S, function(u){ return u.zone === r.cap; }); v = inZ / z.cap; txt = 'area ' + inZ + '/' + z.cap + ' full'; }
    else if (r.overSla){
      var late = INV.count(S, function(u){ return INV.IS.maint(u) && u.woAgeH >= M.maint.slaH; });
      return { st:late >= Math.max(1, Math.ceil(n * r.red)) ? 'p1' : late >= r.amber ? 'p2' : '', txt:late + ' over the ' + M.maint.slaH + ' h SLA' };
    }
    else v = n;
    var bad = r.dir === 'min' ? (v < r.red ? 'p1' : v < r.amber ? 'p2' : '') : (v >= r.red ? 'p1' : v >= r.amber ? 'p2' : '');
    return { st:bad, txt:txt };
  };

  function delta(d, shift){
    return '<span class="cd' + (d ? '' : ' z') + '" title="Change since the shift started at ' + shift + '">' + (d > 0 ? '▲ ' + d : d < 0 ? '▼ ' + (-d) : '±0') + '</span>';
  }

  /* ── Live inventory KPI row (FR-70, full width) ───────────────────
     Total ULD · Serviceable % · then five exclusive buckets that always add
     up to the total: Assigned · Unassigned · In flight · Missing · Under
     repair. A unit is counted in the first bucket that matches, in this
     order: Missing › Under repair › In flight › Assigned › Unassigned.
     Each tile: count, share, change since shift start, what it means.
     Colour only when a norm is breached. Every tile opens its list. */
  INV.LIVE = [
    { k:'missing', t:'Missing', c:'--st-missing', fn:IS.missing, d:'Expected but not observed beyond the missing threshold — last seen location kept' },
    { k:'repair', t:'Under repair', c:'--st-repair', fn:IS.unserv, d:'Unserviceable or in quarantine: defect confirmed, in the repair pipeline until the RTS inspection passes' },
    { k:'flight', t:'In flight', c:'--st-flight', fn:function(u){ return u.ops === 'In-flight'; }, d:'Airborne on a flight' },
    { k:'assigned', t:'Assigned', c:'--st-asg', fn:IS.assigned, d:'On the ground, linked to a flight or operation: assigned, built up or loaded' },
    { k:'unassigned', t:'Unassigned', c:'--st-unasg', fn:function(){ return true; }, d:'On the ground, serviceable and not linked to a flight (available, moving between zones, or held by a flag)' }
  ];
  INV.liveOf = function(u){ for (var i = 0; i < INV.LIVE.length; i++) if (INV.LIVE[i].fn(u)) return i; return INV.LIVE.length - 1; };
  var LIVE_SHOW = ['repair', 'assigned', 'unassigned', 'flight', 'missing'];   /* repair third, right after Serviceable (22 Oct 2026) */

  INV.render = function(host, S, opts){
    opts = opts || {};
    var count = INV.count, M = window.MOCK, shift = M.shift ? M.shift.start : '';
    var P = S.map(INV.atShiftStart), n = S.length || 1;
    var ground = count(S, function(u){ return u.zone !== 'FLT'; });
    var sv = count(S, IS.serviceable), svSt = INV.status('serviceable', sv, S), svD = sv - count(P, IS.serviceable);
    var L = LIVE_SHOW.map(function(k){
      var li = INV.LIVE.map(function(b){ return b.k; }).indexOf(k), b = INV.LIVE[li];
      var inB = function(u){ return INV.liveOf(u) === li; }, v = count(S, inB);
      var st = { st:'', txt:'' };
      if (k === 'missing') st = INV.status('missing', v, S);
      if (k === 'repair'){ st = INV.status('unserv', v, S); var late = count(S, function(u){ return inB(u) && u.woAgeH >= M.maint.slaH; }); st.txt = late + ' over the ' + M.maint.slaH + ' h SLA'; if (late && !st.st) st.st = 'p2'; }
      if (k === 'unassigned'){ var av = count(S, function(u){ return inB(u) && IS.available(u); }); st.txt = R.num(av) + ' ready to allocate'; }
      if (k === 'assigned') st.txt = count(S, function(u){ return inB(u) && u.ops === 'Loaded'; }) + ' loaded';
      if (k === 'flight') st.txt = 'last seen at departure';
      return { b:b, li:li, n:v, d:v - count(P, inB), st:st };
    });
    /* hover breakdown (27 Oct 2026): what the number is made of — rows that add up to it, nothing else.
       Drawn with the chart tooltip (Charts.tip), so every tooltip looks the same. */
    var grp = function(L, keyOf, order){
      var g = {}; L.forEach(function(u){ var k = keyOf(u); if (k) g[k] = (g[k] || 0) + 1; });
      return (order || []).filter(function(k){ return g[k[0]]; }).map(function(k){ return [k[1] || k[0], g[k[0]], k[2]]; })
        .concat(Object.keys(g).filter(function(k){ return !(order || []).some(function(o){ return o[0] === k; }); }).map(function(k){ return [k, g[k], '--ink-3']; }));
    };
    var inLive = function(k){ var li = INV.LIVE.map(function(b){ return b.k; }).indexOf(k); return S.filter(function(u){ return INV.liveOf(u) === li; }); };
    var cv = function(c){ return 'var(' + c + ')'; };
    /* 3 Nov 2026: Assigned and Unassigned break down by area — the four named areas always listed (0 included), any other
       zone in one "Other areas" row so the rows still add up to the tile */
    var AREAS = [['MBA', ['T1-BMA', 'T2-BMA']], ['Parking Stand', ['APR-E', 'APR-W']], ['Cargo Buildup Area', ['CT-BU']], ['Staging Area', ['T2-STG']]];
    /* all:true (Unassigned) lists every other zone holding units by name, most first, instead of one "Other areas" row */
    var byArea = function(L, c, all){
      var rows = AREAS.map(function(a){ return [a[0], L.filter(function(u){ return a[1].indexOf(u.zone) >= 0; }).length, c]; });
      var rest = L.filter(function(u){ return !AREAS.some(function(a){ return a[1].indexOf(u.zone) >= 0; }); });
      if (all){ var g = {}; rest.forEach(function(u){ g[u.zone] = (g[u.zone] || 0) + 1; });
        return rows.concat(Object.keys(g).sort(function(a, b){ return g[b] - g[a]; }).map(function(z){ var zo = M.zoneById[z]; return [zo ? zo.name : R.zoneName(z), g[z], c]; })); }
      return rest.length ? rows.concat([['Other areas', rest.length, '--ink-3']]) : rows;
    };
    var BREAK = {
      total:function(){ return [['On the ground', ground, '--st-unasg'], ['In flight', S.length - ground, '--st-flight']]; },
      serviceable:function(){ return grp(S.filter(IS.serviceable), function(u){ return INV.LIVE[INV.liveOf(u)].k; },
        [['unassigned', 'Unassigned', '--st-unasg'], ['assigned', 'Assigned', '--st-asg'], ['flight', 'In flight', '--st-flight'], ['missing', 'Missing', '--st-missing']]); },
      repair:function(){ return grp(inLive('repair'), function(u){ return u.serv; }, [['Unserviceable', 'Unserviceable', '--st-repair'], ['Quarantine', 'In quarantine', '--r-p2']]); },
      assigned:function(){ return byArea(inLive('assigned'), '--st-asg'); },
      unassigned:function(){ return byArea(inLive('unassigned'), '--st-unasg', true); },
      /* inbound = on a flight arriving at BOM; outbound = left BOM (on a departure, or last seen at departure) */
      flight:function(){ var L = inLive('flight'), inb = L.filter(function(u){ var f = u.flight && M.flightByNo[u.flight]; return f && f.dir === 'A'; }).length;
        return [['Inbound', inb, '--st-flight'], ['Outbound', L.length - inb, '--st-flight']]; },
      missing:function(){ return grp(inLive('missing'), function(u){ return 'Last seen in ' + R.zoneName(u.zone); }, []).map(function(r){ r[2] = '--st-missing'; return r; }); }
    };
    var TIPS = [];
    var tile = function(o){
      var rows = (BREAK[o.bk] || function(){ return []; })();
      /* the Dashboard tooltip (29 Oct 2026): title · Total ULD · the breakdown, number then its share of the tile */
      var sum = rows.reduce(function(t, r){ return t + r[1]; }, 0);
      TIPS.push({ t:o.bk === 'total' ? 'Whole fleet' : o.t, total:o.v, rowsTitle:rows.length ? 'Breakdown' : null,
        rows:rows.map(function(r){ return { c:cv(r[2] || '--ink-3'), n:r[0], v:R.num(r[1]), s:!sum ? '0%' : r[1] && r[1] / sum < .005 ? '<1%' : Math.round(r[1] / sum * 100) + '%' }; }) });
      o.tip = o.t + ' ' + o.v + ' — ' + rows.map(function(r){ return r[0] + ' ' + r[1]; }).join(', ');
      /* one colour per tile = its meaning (same as the charts): stripe, tint and border.
         Problem tiles also colour their number; a breached norm makes the border stronger. */
      return '<button class="kp' + (o.st ? ' breach' : '') + (o.alarm ? ' alarm' : '') + (o.hero ? ' hero' : '') + '" type="button" ' + o.data +
        ' style="--kc:var(' + o.c + ');--kci:var(' + (o.ci || '--ink') + ')" data-ti="' + (TIPS.length - 1) + '" aria-label="' + R.esc(o.tip) + '">' +
        '<span class="kt"><i></i>' + o.t + '</span>' +
        '<span class="kv">' + o.v + (o.share ? '<span class="kp-s">' + o.share + '</span>' : '') + '</span>' +
        '</button>';
    };
    var html = '<div class="kp-row">' +
      tile({ t:'Total ULD', c:'--ink-2', v:R.num(S.length), hero:true, data:'data-all="1"', bk:'total' }) +
      tile({ t:'Serviceable', c:'--ok', ci:svSt.st ? '--ink-p2' : '--ink', v:R.num(sv), share:R.pct(sv / n), hero:true, st:svSt.st, d:svD, data:'data-k="serviceable"', bk:'serviceable' }) +
      L.map(function(x){
        var alarm = (x.b.k === 'missing' || x.b.k === 'repair') && x.n > 0;
        return tile({ t:x.b.t, c:x.b.c, alarm:alarm, ci:x.b.k === 'missing' ? '--ink-p2' : x.b.k === 'repair' ? '--ink-p1' : '--ink', v:R.num(x.n), share:R.pct(x.n / n, x.n / n < .01 && x.n ? 1 : 0), st:x.st.st, d:x.d, data:'data-l="' + x.li + '"', bk:x.b.k });
      }).join('') + '</div>';
    host.innerHTML = html;
    /* the breakdown tooltip: on hover or keyboard focus, beside the tile (below it, or above near the bottom), never off screen */
    var tipEl = document.getElementById('kp-tip');
    if (!tipEl){ tipEl = document.createElement('div'); tipEl.id = 'kp-tip'; tipEl.className = 'kp-tip'; tipEl.setAttribute('role', 'tooltip'); tipEl.hidden = true; document.body.appendChild(tipEl); }
    var show = function(b){
      if (!window.Charts) return;
      tipEl.innerHTML = Charts.tip(TIPS[+b.dataset.ti]); tipEl.hidden = false;
      var r = b.getBoundingClientRect(), z = UI.zoom ? UI.zoom() : 1, w = tipEl.offsetWidth, h = tipEl.offsetHeight, W = window.innerWidth / z, H = window.innerHeight / z;
      var x = Math.max(12, Math.min(W - w - 12, r.left / z)), y = r.bottom / z + 8; if (y + h > H - 12) y = r.top / z - h - 8;
      tipEl.style.left = x + 'px'; tipEl.style.top = Math.max(12, y) + 'px';
    };
    var hide = function(){ tipEl.hidden = true; };
    host.onmouseover = function(e){ var b = e.target.closest('button[data-ti]'); if (b && host.contains(b)) show(b); };
    host.onmouseout = function(e){ var b = e.target.closest('button[data-ti]'); if (b && !b.contains(e.relatedTarget)) hide(); };
    host.onfocusin = function(e){ var b = e.target.closest('button[data-ti]'); if (b) show(b); };
    host.onfocusout = hide;
    host.onclick = function(e){
      hide();
      var b = e.target.closest('button'); if (!b || !host.contains(b)) return;
      if (b.dataset.all) return INV.openList(opts.heroTitle || 'All ULDs under management', S, opts.scope);
      if (b.dataset.l != null){ var lb = INV.LIVE[+b.dataset.l]; return INV.openList(lb.t, S.filter(function(u){ return INV.liveOf(u) === +b.dataset.l; }), opts.scope, lb.d); }
      var def = INV.KPIS.filter(function(x){ return x.k === b.dataset.k; })[0];
      if (def) INV.openList(def.t, S.filter(IS[def.k]), opts.scope, def.d);
    };
  };

  /* ── drill-down: the ULDs behind a number ───────────────────────── */
  /* ── the ULDs behind a number: filter bar + a compact, sortable table ──
     Columns answer, in order: which unit · whose · where · what state ·
     how fresh · how long idle. Serviceability, maintenance and flags show
     only when they are not normal, so exceptions stand out. */
  var COLS = [
    { k:'id', t:'ULD', v:function(u){ return u.id; } },
    { k:'owner', t:'Owner', v:function(u){ return u.owner; } },
    { k:'loc', t:'Location', v:function(u){ return u.zone === 'FLT' ? '~' + (u.flight || '') : R.zoneName(u.zone); } },
    { k:'status', t:'Status', v:function(u){ return (u.serv === 'Serviceable' ? 'b' : 'a') + u.ops; } },
    { k:'seen', t:'Last seen', v:function(u){ return u.zone === 'FLT' ? 1e9 : u.lastSeenMin; }, num:true },
    { k:'dwell', t:'Dwell', v:function(u){ return u.ops === 'In-flight' ? -1 : u.dwellH; }, num:true, r:true }
  ];
  function row(u, one){
    var held = u.custodian && u.custodian !== u.owner && u.zone !== 'FLT', op = u.operator && u.operator !== u.owner;
    var status = R.sb(u.ops, R.opsCls[u.ops]) + (u.serv !== 'Serviceable' ? ' ' + R.serv(u.serv) : '');
    var extra = [];
    if (u.maint !== 'None') extra.push(R.esc(u.maint));
    if (u.flags.length) extra.push(u.flags.map(R.flag).join(' '));
    if (one){ if (u.recon) extra.push(R.esc(u.recon)); if (u.flight) extra.push('for <span class="mono">' + u.flight + '</span>'); }
    return '<tr><td class="m">' + R.uldLink(u.id) + '<span class="sub">' + u.type + ' · ' + ((M().typeById || {})[u.type] || {}).name + '</span></td>' +
      '<td><b class="ow">' + u.owner + '</b>' + (op || held ? '<span class="sub">' + (op ? 'operated by ' + u.operator : '') + (op && held ? ' · ' : '') + (held ? 'held by ' + u.custodian : '') + '</span>' : '') + '</td>' +
      (one ? '' : '<td>' + (u.zone === 'FLT' ? 'In flight' + (u.flight ? '<span class="sub mono">' + u.flight + '</span>' : '') :
        R.zoneName(u.zone) + (u.recon ? '<span class="sub">' + u.recon + '</span>' : '') + (u.flight ? '<span class="sub mono">for ' + u.flight + '</span>' : '')) + '</td>') +
      '<td><span class="ust">' + status + '</span>' + (extra.length ? '<span class="sub">' + extra.join(' · ') + '</span>' : '') + '</td>' +
      '<td class="m">' + (u.zone === 'FLT' ? '<span class="mute">at departure</span>' : R.ago(u.lastSeenMin)) + '<span class="sub">' + R.src(u.src, u.conf) + '</span></td>' +
      '<td class="m r">' + (u.ops === 'In-flight' ? '<span class="mute">—</span>' : R.dur(u.dwellH)) + '</td></tr>';
  }
  function M(){ return window.MOCK; }
  INV.uldTable = function(list, st){
    st = st || { sort:'seen', dir:-1, max:100 };
    var c = COLS.filter(function(x){ return x.k === st.sort; })[0] || COLS[4];
    var rows = list.slice().sort(function(a, b){ var x = c.v(a), y = c.v(b); return (x < y ? -1 : x > y ? 1 : 0) * st.dir; });
    var one = st.one && list.every(function(u){ return u.zone === list[0].zone; });   /* every row in the same place */
    return '<table class="tbl utbl"><thead><tr>' + COLS.filter(function(x){ return !(one && x.k === 'loc'); }).map(function(x){
        return '<th' + (x.r ? ' class="r"' : '') + '><button type="button" data-sort="' + x.k + '" class="' + (x.k === st.sort ? 'on' : '') + '">' + x.t +
          (x.k === st.sort ? (st.dir > 0 ? ' ↑' : ' ↓') : '') + '</button></th>'; }).join('') + '</tr></thead><tbody>' +
      rows.slice(0, st.max).map(function(u){ return row(u, one); }).join('') + '</tbody></table>' +
      (rows.length > st.max ? '<div class="tmore"><button class="abtn" type="button" data-more="1">Show ' + Math.min(100, rows.length - st.max) + ' more</button><span>' + st.max + ' of ' + R.num(rows.length) + ' shown</span></div>' : '');
  };
  /* filters shown only when the list has more than one value for them */
  /* filters (28 Oct 2026, one per question): Status · Location · Owner · Type.
     Status is the chart groups with their detail nested under each — Under repair › Unserviceable / Quarantine,
     Assigned › Built-up / Loaded / In transit…, Unassigned › Available / Empty — so the old Ops status and
     Condition filters are part of it instead of competing with it. A value is "Group" or "Group › Detail". */
  var GRP_ORD = ['Under repair', 'Assigned', 'Unassigned', 'In flight', 'Missing'];
  var SEP = ' › ';
  var FILT = [
    { k:'grp', t:'Status', all:'statuses', v:function(u){ return grpOf(u); }, ord:function(k){ var o = GRP_ORD.indexOf(k); return o < 0 ? 9 : o; },
      sub:function(u){ return grpOf(u) === 'Under repair' ? u.serv : R.opsName(u.ops); },
      subName:function(g, d){ return d === g ? d + ' · not built up yet' : d; } },
    { k:'loc', t:'Location', v:function(u){ return u.zone === 'FLT' ? 'In flight' : R.zoneName(u.zone); } },
    { k:'owner', t:'Owner', v:function(u){ return u.owner; }, name:function(k){ var o = (M().ownerById || {})[k]; return o ? k + ' · ' + o.name : k; } },
    { k:'type', t:'Type', v:function(u){ return u.type; }, name:function(k){ var t = (M().typeById || {})[k]; return t ? k + ' · ' + t.name : k; } }
  ];
  function fmatch(f, u, val){
    if (!val) return true;
    var at = f.sub ? val.indexOf(SEP) : -1;
    return at > 0 ? f.v(u) === val.slice(0, at) && f.sub(u) === val.slice(at + SEP.length) : f.v(u) === val;
  }
  function fname(f, k){
    var at = f.sub ? k.indexOf(SEP) : -1;
    return at > 0 ? f.subName(k.slice(0, at), k.slice(at + SEP.length)) : f.name ? f.name(k) : k;
  }
  /* the values a filter offers for this list: groups (ranked or in their own order) and, under a group with
     more than one kind, its details */
  function fkeys(f, list){
    var n = {}, d = {};
    list.forEach(function(u){ var v = f.v(u); n[v] = (n[v] || 0) + 1; if (f.sub){ var x = f.sub(u); (d[v] = d[v] || {})[x] = (d[v][x] || 0) + 1; } });
    var keys = Object.keys(n).sort(f.ord ? function(a, b){ return f.ord(a) - f.ord(b); } : function(a, b){ return n[b] - n[a]; });
    var out = [];
    keys.forEach(function(k){
      out.push({ k:k, n:n[k] });
      var D = f.sub && d[k] ? Object.keys(d[k]).sort(function(a, b){ return d[k][b] - d[k][a]; }) : [];
      if (D.length > 1) D.forEach(function(x){ out.push({ k:k + SEP + x, n:d[k][x], sub:true }); });
    });
    return out;
  }
  function filterBar(list, F){
    return '<div class="ufb">' +
      '<input type="search" class="ufq" data-q="1" placeholder="Search ULD ID" value="' + R.esc(F.q || '') + '" aria-label="Search ULD ID" autocomplete="off">' +
      FILT.map(function(f){
        var K = fkeys(f, list);
        if (K.length < 2) return '';          /* one value only — the title already says it */
        return '<label class="ufs"><span class="sr">' + f.t + '</span><select data-f="' + f.k + '" aria-label="' + f.t + '" class="' + (F[f.k] ? 'on' : '') + '"><option value="" data-all="All ' + (f.all || f.t.toLowerCase() + 's') + '">' + f.t + '</option>' +
          K.map(function(x){ return '<option value="' + R.esc(x.k) + '"' + (x.sub ? ' data-sub="1"' : '') + (F[f.k] === x.k ? ' selected' : '') + '>' + R.esc(fname(f, x.k)) + ' (' + x.n + ')</option>'; }).join('') + '</select></label>';
      }).join('') +
      '<button type="button" class="ufc" data-clear="1"' + (Object.keys(F).some(function(k){ return F[k]; }) ? '' : ' hidden') + '>Clear</button>' +
      '</div>';
  }
  var grpOf = function(u){ return INV.LIVE[INV.liveOf(u)].t; };
  function applyF(list, F){
    var q = (F.q || '').replace(/\s+/g, '').toUpperCase();
    return list.filter(function(u){
      if (q && u.id.indexOf(q) < 0) return false;
      return FILT.every(function(f){ return fmatch(f, u, F[f.k]); });
    });
  }
  /* breakdown: the top of each, then three ranked lists side by side — where, whose, what.
     Each row is a filter: clicking it shows those ULDs in the list tab. */
  var BK = [
    { k:'grp', t:'By status', top:'Mostly', v:function(u){ return grpOf(u); }, name:function(){ return ''; } },
    { k:'loc', t:'By location', top:'Most in', v:function(u){ return u.zone === 'FLT' ? 'In flight' : R.zoneName(u.zone); }, name:function(v, M){ var z = (M.zones || []).filter(function(x){ return x.short === v; })[0]; return z ? z.name : ''; } },
    { k:'owner', t:'By owner', top:'Biggest owner', v:function(u){ return u.owner; }, name:function(v, M){ return ((M.ownerById || {})[v] || {}).name || ''; } },
    { k:'type', t:'By type', top:'Main type', v:function(u){ return u.type; }, name:function(v, M){ return ((M.typeById || {})[v] || {}).name || ''; } }
  ];
  INV.breakdown = function(list, open){
    var M = window.MOCK || {}, n = list.length || 1;
    var G = BK.map(function(b){ var g = {}; list.forEach(function(u){ var v = b.v(u); g[v] = (g[v] || 0) + 1; });
      return { b:b, e:Object.keys(g).map(function(k){ return [k, g[k]]; }).sort(function(x, y){ return y[1] - x[1]; }) }; })
      .filter(function(x){ return x.e.length > 1 || x.b.k === 'grp'; });   /* one value = what the title already says */
    return '<div class="bktop" style="--bkn:' + G.length + '">' + G.map(function(x){ var t = x.e[0] || ['—', 0], nm = x.b.name(t[0], M);
        return '<div class="bkt"><span>' + x.b.top + '</span><b title="' + R.esc(nm || t[0]) + '">' + R.esc(x.b.k === 'loc' ? t[0] : t[0] + (nm ? ' · ' + nm : '')) + '</b><i>' + R.num(t[1]) + ' ULDs · ' + R.pct(t[1] / n) + '</i></div>'; }).join('') + '</div>' +
      '<div class="bkcols" style="--bkn:' + G.length + '">' + G.map(function(x){
        var max = x.e.length ? x.e[0][1] : 1, all = open && open[x.b.k], L = all ? x.e : x.e.slice(0, 8);
        return '<section class="bkc"><header><h4>' + x.b.t + '</h4><span>' + x.e.length + '</span></header><ol>' + L.map(function(r){
            var nm = x.b.name(r[0], M);
            return '<li><button type="button" class="bkr" data-bk="' + x.b.k + '" data-v="' + R.esc(r[0]) + '" title="Show these ' + r[1] + ' ULDs"><span class="bn"><b>' + R.esc(r[0]) + '</b>' + (nm && nm !== r[0] ? '<i>' + R.esc(nm) + '</i>' : '') + '</span>' +
              '<span class="bv"><b>' + R.num(r[1]) + '</b><i>' + R.pct(r[1] / n, r[1] / n < .01 ? 1 : 0) + '</i></span><span class="bb"><i style="width:' + (r[1] / max * 100) + '%"></i></span></button></li>'; }).join('') + '</ol>' +
          (x.e.length > 8 && !all ? '<button type="button" class="lnk bkmore" data-bkmore="' + x.b.k + '">+ ' + (x.e.length - 8) + ' more</button>' : '') + '</section>';
      }).join('') + '</div><p class="anote bkhint">Click a row to see those ULDs in the list.</p>';
  };
  INV.openList = function(title, list, scope, def){
    var F = {}, ST = { sort:'seen', dir:-1, max:100, one:true }, body = null, BKO = {};
    var paint = function(){
      var L = applyF(list, F), host = body && body.querySelector('#ul-t');
      if (!host) return;
      host.innerHTML = L.length ? INV.uldTable(L, ST) : '<div class="empty">No ULDs match these filters. <button type="button" class="lnk" data-clear="1">Clear filters</button></div>';
      /* each option counts what it would leave with the other filters applied */
      body.querySelectorAll('.ufb select[data-f]').forEach(function(s){
        var f = FILT.filter(function(x){ return x.k === s.dataset.f; })[0], o = {}, n = {};
        for (var k in F) if (k !== f.k) o[k] = F[k];
        var base = applyF(list, o);
        [].forEach.call(s.options, function(op){ if (!op.value) return; n[op.value] = base.filter(function(u){ return fmatch(f, u, op.value); }).length;
          op.text = fname(f, op.value) + ' (' + n[op.value] + ')'; op.hidden = !n[op.value] && s.value !== op.value; });
      });
      var c = body.querySelector('[data-clear]'); if (c) c.hidden = !Object.keys(F).some(function(k){ return F[k]; });
      var bar = body.querySelector('.ufb'), b0 = body;          /* column headers stick under the filter bar (measured once the sheet is visible) */
      if (bar) requestAnimationFrame(function(){ if (bar.offsetHeight) b0.style.setProperty('--ufh', bar.offsetHeight + 'px'); });
    };
    UI.drill({
      title:title, action:{ label:'Open in Registry', run:function(){ INV.handoff(title, applyF(list, F)); } },
      tabs:[
        { label:'ULDs', render:function(){ return list.length ? filterBar(list, F) + '<div id="ul-t"></div>' : '<div class="empty">No ULDs.</div>'; } },
        { label:'Breakdown', render:function(){ return INV.breakdown(list, BKO); } }
      ],
      onRender:function(b){
        body = b; paint();
        b.onclick = function(e){
          var bk = e.target.closest('[data-bk]');
          if (bk){ F = {}; F[bk.dataset.bk] = bk.dataset.v; ST.max = 100; var t0 = document.querySelector('#drill-tabs .tab[data-i="0"]'); if (t0) t0.click(); return; }
          var bm = e.target.closest('[data-bkmore]'); if (bm){ BKO[bm.dataset.bkmore] = 1; b.innerHTML = INV.breakdown(list, BKO); return; }
          var s = e.target.closest('[data-sort]');
          if (s){ var k = s.dataset.sort; ST.dir = ST.sort === k ? -ST.dir : (k === 'seen' || k === 'dwell' ? -1 : 1); ST.sort = k; return paint(); }
          if (e.target.closest('[data-more]')){ ST.max += 100; return paint(); }
          if (e.target.closest('[data-clear]')){ F = {}; b.querySelectorAll('.ufb select').forEach(function(x){ x.value = ''; x.classList.remove('on'); }); var q = b.querySelector('[data-q]'); if (q) q.value = ''; ST.max = 100; return paint(); }
        };
        b.onchange = function(e){ var f = e.target.dataset.f; if (!f) return; F[f] = e.target.value; e.target.classList.toggle('on', !!e.target.value); ST.max = 100; paint(); };
        b.oninput = function(e){ if (!e.target.dataset.q) return; F.q = e.target.value; ST.max = 100; paint(); };
      }
    });
  };
  /* hand a set of ULDs to the Registry (kept for this browser tab only) */
  INV.handoff = function(title, list){
    try { sessionStorage.setItem('uld.handoff', JSON.stringify({ title:title, ids:list.map(function(u){ return u.id; }) })); } catch (e){}
    var root = (document.getElementById('app') || { dataset:{} }).dataset.root || '';
    location.href = root + 'uld-list.html?set=1';
  };

  window.INV = INV;
})();
