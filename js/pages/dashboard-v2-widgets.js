/* Dashboard V2 — the widget catalogue (29 Oct 2026).
   Extra widgets a user can add to the customisable dashboard. Each one only READS the data the other
   screens already use (MOCK, INV, WSH, VIS, PRI) and opens the existing screens — no data or rules change.
   A widget: k · t (title) · w (default width) · multi (can be added more than once, with its own settings)
   · cfg (settings asked for when it is added) · title(cfg) · render(body, cfg). */
(function(){
  var M = window.MOCK, IS = INV.IS, count = INV.count;
  var esc = R.esc, cssv = Charts.cssv;
  var GO = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>';
  var tname = function(id){ return (M.terminals.filter(function(t){ return t.id === id; })[0] || {}).name || id; };
  var inT = function(t){ return function(u){ if (!t || t === 'ALL') return true; var z = M.zoneById[u.zone]; return !!z && z.t === t; }; };
  /* one row in the Dashboard's list style: dot · name · detail · number · › */
  var row = function(o){
    return '<button class="fz-r' + (o.none ? ' none' : '') + '" type="button"' + (o.data || '') + '>' +
      '<i class="dot ' + (o.cls || 'none') + '"></i><b class="nm">' + esc(o.nm) + '</b><span class="ds">' + esc(o.ds || '') + '</span>' +
      '<b class="n ' + (o.ncls || '') + '">' + esc(o.n) + '</b><span class="go">' + GO + '</span></button>';
  };
  /* figure tiles: number on top, label under it; a tile with data-* opens something */
  var figs = function(L){
    return '<div class="dw-figs">' + L.map(function(f){
      return '<div class="dw-f' + (f.data ? ' go' : '') + '"' + (f.data ? ' role="button" tabindex="0"' + f.data : '') + '><b class="' + (f.cls || '') + '">' + esc(f.v) + '</b><span>' + esc(f.k) + '</span></div>';
    }).join('') + '</div>';
  };
  var keyOpen = function(host, fn){
    host.onclick = function(e){ var b = e.target.closest('[data-go]'); if (b) fn(b.dataset.go, b); };
    host.onkeydown = function(e){ if (e.key !== 'Enter' && e.key !== ' ') return; var b = e.target.closest('[data-go]'); if (b){ e.preventDefault(); fn(b.dataset.go, b); } };
  };
  var nav = function(href){ location.href = href; };

  var W = [];

  /* 1 · This shift — what changed since the shift started (the A/B variant B panel, same rules) */
  /* the shift start goes in the title — no sub-line under it.
     Hidden for now (30 Oct 2026): not in the FRD, an operational extra for handover — off the catalogue and
     dropped from saved layouts; set off:false to offer it again. */
  W.push({ k:'shift', t:'This shift', w:'narrow', off:true,
    title:function(){ return 'This shift · since ' + M.shift.start + ' IST'; },
    render:function(b){
      var since = M.shift.sinceMin, was = function(u){ return u.was || {}; };
      var T = [
        { k:'Arrived', fn:function(u){ return was(u).ops === 'In-flight' && u.ops !== 'In-flight'; } },
        { k:'Allocated', fn:function(u){ return was(u).ops === 'Available' && /Assigned|Built-up|Loaded/.test(u.ops); } },
        { k:'Found damaged', cls:'p1', fn:function(u){ return was(u).serv === 'Serviceable' && u.serv !== 'Serviceable'; } },
        { k:'Released', cls:'ok', fn:function(u){ return u.releasedH != null && u.releasedH * 60 < since; } }
      ];
      var ev = function(a){ return PRI.evaluate(a.type, a.ctx, a.min, a.acked); };
      var fresh = M.alerts.filter(function(a){ return a.min < since; }).length, over = M.alerts.filter(function(a){ return ev(a).breachIn < 0; }).length;
      b.innerHTML = figs(T.map(function(t, i){ var n = count(M.ulds, t.fn); return { k:t.k, v:n, cls:n && t.cls ? t.cls : '', data:' data-go="' + i + '"' }; })
          .concat([{ k:'New alerts', v:fresh, data:' data-go="al"' }, { k:'Overdue now', v:over, cls:over ? 'p1' : 'ok', data:' data-go="al"' }]));
      keyOpen(b, function(k){ if (k === 'al') return nav('alerts.html'); var t = T[+k]; INV.openList(t.k + ' this shift', M.ulds.filter(t.fn), 'Since ' + M.shift.start + ' IST'); });
    } });

  /* 2 · Next departures — the next 6 departing flights and how far their ULDs are */
  W.push({ k:'deps', t:'Next departures', w:'wide',
    render:function(b){
      var byId = {}; M.ulds.forEach(function(u){ byId[u.id] = u; });
      var F = M.flights.filter(function(f){ return f.dir === 'D' && f.t > 0; }).sort(function(x, y){ return x.t - y.t; }).slice(0, 6);
      if (!F.length){ b.innerHTML = '<div class="dw-empty">No departures in the plan.</div>'; return; }
      b.innerHTML = '<div class="dw-tw"><table class="tbl dw-tbl"><thead><tr><th>Flight</th><th>To</th><th>Bay</th><th class="r">Departs in</th><th>ULDs loaded</th><th class="r">Built up</th></tr></thead><tbody>' +
        F.map(function(f){
          var L = (f.ulds || []).map(function(id){ return byId[id]; }).filter(Boolean), n = L.length;
          var ld = L.filter(function(u){ return u.ops === 'Loaded'; }).length, bu = L.filter(function(u){ return u.ops === 'Built-up'; }).length;
          /* no red / amber here: the product has no departure-readiness rule (Flights shows none either) */
          var p = n ? ld / n : 1;
          return '<tr data-go="' + esc(f.no) + '" tabindex="0"><td><b>' + esc(f.no) + '</b></td><td>' + esc(f.port) + '</td><td>' + esc(f.bay || '—') + '</td>' +
            '<td class="r m">' + R.mins(f.t) + '</td>' +
            '<td><span class="dw-pg"><span class="dw-pb"><i style="width:' + Math.round(p * 100) + '%"></i></span><span class="m">' + ld + ' / ' + n + '</span></span></td>' +
            '<td class="r m">' + bu + '</td></tr>';
        }).join('') + '</tbody></table></div>';
      keyOpen(b, function(no){ if (SHELL.openFlight) SHELL.openFlight(no); else nav('flights.html'); });
    } });

  /* 3 · Vision Review queue — reads waiting for a person */
  W.push({ k:'vision', t:'Vision Review queue', w:'narrow',
    render:function(b){
      var L = window.VIS ? VIS.items() : [], old = L.reduce(function(m, x){ return Math.max(m, x.min || 0); }, 0), urg = L.filter(function(x){ return x.urgent; }).length;
      var T = M.modelTrend, kinds = {}; L.forEach(function(x){ kinds[x.kind] = (kinds[x.kind] || 0) + 1; });
      /* Vision Review's own types, in its order and its category colours; a row opens that type */
      var CK = { damage:'ai', read:'read', unknown:'unknown', dup:'dup', dir:'dir' };
      b.innerHTML = figs([{ k:'Waiting', v:L.length, cls:L.length ? 'p2' : 'ok', data:' data-go="q"' }, { k:'Oldest', v:L.length ? R.ago(old).replace(' ago', '') : '—', data:' data-go="q"' }, { k:'Urgent', v:urg, cls:urg ? 'p1' : '', data:' data-go="q"' }]) +
        '<div class="fz-rows dw-rows">' + VIS.KINDS.filter(function(x){ return kinds[x.k]; }).map(function(x){ return row({ nm:x.label, ds:x.who, n:kinds[x.k], cls:'cat c-' + CK[x.k], data:' data-go="k:' + x.k + '"' }); }).join('') +
        row({ nm:'OCR accuracy 7 d', ds:'auto-accept at ' + M.models.autoAccept + ' %', n:T.ocr[T.ocr.length - 1] + '%', cls:T.ocr[T.ocr.length - 1] < T.ocrBase ? 'p2' : 'ok', data:' data-go="cv"' }) + '</div>';
      keyOpen(b, function(k){ nav(k === 'cv' ? 'cv-health.html?view=models' : 'vision-review.html' + (k.indexOf('k:') === 0 ? '?kind=' + k.slice(2) : '')); });
    } });

  /* 4 · Camera health — what is not reading, and the coverage that is left */
  W.push({ k:'cams', t:'Camera health', w:'narrow',
    render:function(b){
      /* the cameras as Camera & Model Health counts them: switched-off ones left out, restored ones online */
      var CS = M.camState || {}, RS = CS.restored || {};
      var C = (M.cams || []).filter(function(c){ return !c.off; }).map(function(c){ return RS[c.id] && c.status !== 'Online' ? Object.assign({}, c, { status:'Online', why:'', silentMin:0 }) : c; });
      var off = C.filter(function(c){ return c.status === 'Offline'; }), dg = C.filter(function(c){ return c.status === 'Degraded'; });
      var man = Object.keys(CS.manual || {}).filter(function(z){ return CS.manual[z]; }).length;
      var up = C.length ? C.reduce(function(s, c){ return s + c.uptime; }, 0) / C.length : 100;
      b.innerHTML = figs([{ k:'Coverage uptime 7 d', v:up.toFixed(2) + '%', cls:up < 99 ? 'p2' : 'ok', data:' data-go="view=zones"' }, { k:'Offline', v:off.length, cls:off.length ? 'p1' : 'ok', data:' data-go="f=Offline"' }, { k:'Degraded', v:dg.length, cls:dg.length ? 'p2' : '', data:' data-go="f=Degraded"' }]) +
        '<div class="fz-rows dw-rows">' + off.concat(dg).slice(0, 4).map(function(c){
          return row({ nm:c.id, ds:(c.why || c.status).split(' — ')[0], n:c.status === 'Offline' ? c.silentMin + ' min' : c.acc.toFixed(1) + '%', cls:c.status === 'Offline' ? 'p1' : 'p2', ncls:c.status === 'Offline' ? 'p1' : 'p2', data:' data-go="id=' + esc(c.id) + '"' });
        }).join('') + (man ? row({ nm:'Zones on manual capture', n:man, cls:'p2', data:' data-go="f=manual"' }) : '') + '</div>';
      keyOpen(b, function(k){ var i = k.indexOf('='); nav('cv-health.html?' + k.slice(0, i) + '=' + encodeURIComponent(k.slice(i + 1))); });
    } });

  /* 5 · Inspections due — the inspector's worklist (the same list as the Inspections badge) */
  W.push({ k:'insp', t:'Inspections due', w:'narrow',
    render:function(b){
      var L = window.WSH ? WSH.worklist() : [], urg = L.filter(function(x){ return x.urgent || x.cls === 'p2'; }).length;
      /* Inspections' own types, in its order and its category colours; a row opens that type */
      var G = [['rts', 'Return to service', 'rts'], ['ai', '✦ AI damage candidates', 'ai'], ['req', 'Requested', 'req'], ['periodic', 'Periodic checks', 'per']];
      b.innerHTML = figs([{ k:'To inspect', v:L.length, cls:L.length ? 'p2' : 'ok', data:' data-go="all"' }, { k:'Due soon / late', v:urg, cls:urg ? 'p1' : '', data:' data-go="all"' }]) +
        '<div class="fz-rows dw-rows">' + G.map(function(g){ var v = L.filter(function(x){ return x.kind === g[0]; }).length;
          return row({ nm:g[1], n:v, cls:v ? 'cat c-' + g[2] : 'none', none:!v, data:' data-go="' + g[0] + '"' }); }).join('') + '</div>';
      keyOpen(b, function(k){ nav('inspection.html' + (k !== 'all' ? '?kind=' + k : '')); });
    } });

  /* 6 · Approvals waiting — the Approvals inbox: its kinds, its 2 h target, its category colours */
  W.push({ k:'appr', t:'Approvals waiting', w:'narrow',
    render:function(b){
      var K = [['repair', 'Repair cost', 'approval', ['Repair approval']], ['retire', 'Write-off & retirement', 'damage', ['Write-off', 'Retirement']],
               ['override', 'Damage override', 'ai', ['Damage override']], ['adjust', 'Inventory adjustment', 'missing', ['Inventory adjustment']]];
      var now = Date.now(), due = function(a){ return PRI.task('Approval', {}, a.at ? (now - a.at) / 60000 : (a.min || 0)); };
      var L = (M.approvals || []).slice().sort(function(x, y){ return due(x).due - due(y).due; }), od = L.filter(function(a){ return due(a).overdue; }).length;
      b.innerHTML = figs([{ k:'Waiting', v:L.length, cls:L.length ? 'p2' : 'ok', data:' data-go="all"' }, { k:'Overdue', v:od, cls:od ? 'p1' : 'ok', data:' data-go="all"' },
          /* the time alone; "late by" goes in the label so the figure stays one line */
          { k:L.length && due(L[0]).overdue ? 'Next, late by' : 'Next due in', v:L.length ? due(L[0]).label.replace(/^(overdue|due in|due)\s*/i, '') : '—', cls:L.length && due(L[0]).overdue ? 'p1' : '', data:' data-go="all"' }]) +
        '<div class="fz-rows dw-rows">' + K.map(function(k){
          var G = L.filter(function(a){ return k[3].indexOf(a.kind) >= 0; }), o = G.filter(function(a){ return due(a).overdue; }).length;
          return row({ nm:k[1], ds:!G.length ? '' : o ? o + ' overdue' : due(G[0]).label, n:G.length, cls:G.length ? 'cat c-' + k[2] : 'none', ncls:o ? 'p1' : '', none:!G.length, data:' data-go="' + k[0] + '"' });
        }).join('') + '</div>';
      keyOpen(b, function(k){ nav('admin/approvals.html' + (k !== 'all' ? '?kind=' + k : '')); });
    } });

  /* 7 · Transfers & custody — open handovers, as Transfers counts them (waiting over 2 h = late, its rule) */
  W.push({ k:'xfer', t:'Transfers & custody', w:'narrow',
    render:function(b){
      var now = Date.now(), wait = function(t){ return (now - t.created.at) / 60000; };
      var T = M.transfers || [], pend = T.filter(function(t){ return t.status === 'Pending'; }), disp = T.filter(function(t){ return t.status === 'Disputed'; });
      var late = pend.filter(function(t){ return wait(t) > 120; }).length, mism = M.ulds.filter(function(u){ return u.flags.indexOf('Custody mismatch') >= 0; }).length;
      /* disputed first, then oldest waiting — Transfers' own order */
      var open = disp.slice().sort(function(a, c){ return a.created.at - c.created.at; }).concat(pend.slice().sort(function(a, c){ return a.created.at - c.created.at; }));
      b.innerHTML = figs([{ k:'Waiting', v:pend.length, cls:late ? 'p1' : '', data:' data-go="f=pending"' }, { k:'Disputed', v:disp.length, cls:disp.length ? 'p1' : 'ok', data:' data-go="f=disputed"' },
          { k:'Custody mismatch', v:mism, cls:mism ? 'p1' : 'ok', data:' data-go="mism"' }]) +
        '<div class="fz-rows dw-rows">' + (open.length ? open.slice(0, 4).map(function(t){
          var d = t.status === 'Disputed';
          return row({ nm:t.from + ' → ' + t.to, ds:t.kind + ' · ' + t.ulds.length + ' ULD' + (t.ulds.length === 1 ? '' : 's'), n:d ? 'Disputed' : R.ago(wait(t)).replace(' ago', ''),
            cls:'cat c-' + (d ? 'damage' : 'missing'), ncls:d || wait(t) > 120 ? 'p1' : '', data:' data-go="id=' + esc(t.id) + '"' });
        }).join('') : '<div class="dw-empty">Nothing open.</div>') + '</div>';
      keyOpen(b, function(k){ if (k === 'mism') return nav('alerts.html?cat=custody'); var i = k.indexOf('='); nav('transfers.html?' + k.slice(0, i) + '=' + encodeURIComponent(k.slice(i + 1))); });
    } });

  /* 8 · Missing ULDs — the Missing units with where and when they were last seen (FR-044 · FR-060) */
  W.push({ k:'miss', t:'Missing ULDs', w:'narrow',
    render:function(b){
      var L = M.ulds.filter(IS.missing).sort(function(x, y){ return y.lastSeenMin - x.lastSeenMin; });
      var al = M.alerts.filter(function(a){ return a.type === 'Missing ULD' || a.type === 'Inventory mismatch'; }).length;
      b.innerHTML = figs([{ k:'Missing', v:L.length, cls:L.length ? 'p2' : 'ok', data:' data-go="reg"' }, { k:'Longest', v:L.length ? R.ago(L[0].lastSeenMin).replace(' ago', '') : '—', data:' data-go="reg"' },
          { k:'Open alerts', v:al, cls:al ? 'p2' : 'ok', data:' data-go="al"' }]) +
        '<div class="fz-rows dw-rows">' + (L.length ? L.slice(0, 4).map(function(u){
          return row({ nm:R.uldId(u.id), ds:'last seen ' + R.zoneName(u.zone) + ' · ' + u.custodian, n:R.ago(u.lastSeenMin).replace(' ago', ''), cls:'p2', data:' data-go="id=' + esc(u.id) + '"' });
        }).join('') : '<div class="dw-empty">No ULD is missing.</div>') + '</div>';
      keyOpen(b, function(k){ nav(k === 'al' ? 'alerts.html?cat=missing' : k === 'reg' ? 'uld-list.html?v=missing' : 'uld-detail.html?id=' + encodeURIComponent(k.slice(3))); });
    } });

  /* 10 · Headline figure — one figure with its trend line (added once per figure) */
  var FIG = {
    ocr:{ t:'OCR accuracy', unit:'%', L:function(){ return M.modelTrend.days; }, V:function(){ return M.modelTrend.ocr; }, base:function(){ return M.modelTrend.ocrBase; }, href:'cv-health.html' },
    dmg:{ t:'Damage precision', unit:'%', L:function(){ return M.modelTrend.days; }, V:function(){ return M.modelTrend.dmg; }, base:function(){ return M.modelTrend.dmgBase; }, href:'cv-health.html' },
    recon:{ t:'ULDs observed', unit:'', L:function(){ return M.recon.trendHrs; }, V:function(){ return M.recon.trendObs; }, base:null, href:'reconciliation.html?view=trend' }
  };
  W.push({ k:'figure', t:'Headline figure', w:'narrow', multi:true,
    /* option: value · label · the screen it opens (offered only to roles that can open it) · once per dashboard */
    cfg:[{ k:'f', label:'Figure', uniq:true, options:[['ocr', 'OCR accuracy · 7 days', 'cv-health'], ['dmg', 'Damage precision · 7 days', 'cv-health'], ['recon', 'ULDs observed · 24 h', 'reconciliation']] }],
    title:function(c){ return (FIG[c.f] || FIG.ocr).t; },
    render:function(b, c){
      var F = FIG[c.f] || FIG.ocr, L = F.L(), V = F.V(), base = F.base ? F.base() : null, last = V[V.length - 1], d = last - V[0];
      var fv = function(v){ return F.unit ? (+v).toFixed(1) + F.unit : R.num(v); };
      b.innerHTML = '<div class="dw-hero"><b class="' + (base != null && last < base ? 'p2' : '') + '">' + fv(last) + '</b><span>' + (Math.abs(d) < 1e-9 ? 'no change' : (d > 0 ? '▲ ' : '▼ ') + (F.unit ? Math.abs(d).toFixed(1) + ' points' : R.num(Math.abs(d))) + ' since ' + esc(L[0])) + (base != null ? ' · target ' + base + F.unit : '') + '</span></div>' +
        '<div class="dw-ch"></div>';
      var el = b.querySelector('.dw-ch'), lo = Math.min.apply(null, V.concat(base != null ? [base] : [])), hi = Math.max.apply(null, V.concat(base != null ? [base] : [])), pad = (hi - lo) * .2 || 1;
      Charts.mk(el, function(){
        return Object.assign(Charts.base(), {
          grid:{ left:6, right:22, top:12, bottom:4, containLabel:true },   /* room for the last date under the line's end */
          tooltip:Object.assign(Charts.base().tooltip, { trigger:'axis', axisPointer:Charts.cross(), formatter:function(ps){ var v = ps[0].value;
            return Charts.tip({ t:ps[0].axisValue, totalLabel:F.t, total:fv(v), notes:base != null && v < base ? [{ t:'Below the ' + base + F.unit + ' target', warn:true }] : [] }); } }),
          xAxis:Object.assign(Charts.axis(), { type:'category', data:L, boundaryGap:false, axisLabel:Charts.lbl({ fontSize:11, hideOverlap:true }) }),
          /* a count keeps whole numbers on its scale */
          yAxis:Object.assign(Charts.axis(), { type:'value', min:F.unit ? +(lo - pad).toFixed(1) : undefined, max:F.unit ? +(hi + pad).toFixed(1) : undefined, scale:!F.unit, splitNumber:3, minInterval:F.unit ? 0 : 1, splitLine:Charts.dash(), axisLabel:Charts.lbl({ fontSize:11, formatter:function(v){ return F.unit ? v.toFixed(1) : v; } }) }),
          series:[Object.assign(Charts.area({ dots:V.length <= 12 }), { data:V,
            markLine:base != null ? { symbol:'none', silent:true, label:{ show:false }, lineStyle:{ type:'dashed', color:cssv('--ink-3') }, data:[{ yAxis:base }] } : undefined })]
        });
      }, function(){ nav(F.href); });
    } });

  /* 11 · Status tile — one big number: a status, optionally in one terminal / area */
  var ST = [['total', 'Total ULD', '--ink-2', function(){ return true; }], ['serviceable', 'Serviceable', '--ok', IS.serviceable]]
    .concat(INV.LIVE.map(function(x){ return [x.k, x.t, x.c, function(u){ return INV.liveOf(u) === INV.LIVE.indexOf(x); }]; }));
  W.push({ k:'status', t:'Status tile', w:'narrow', multi:true,
    /* units in the air have no area, so In flight is always for all areas */
    cfg:[{ k:'s', label:'Status', options:ST.map(function(s){ return [s[0], s[1]]; }) },
         { k:'t', label:'Area', options:[['ALL', 'All areas']].concat(M.terminals.map(function(t){ return [t.id, t.name]; })),
           off:function(v){ return v.s === 'flight'; }, offNote:'In the air — not in any area' },
         /* an airline follows its own fleet (FRD §4: Airline / ULD Owner — view owned fleet) */
         { k:'o', label:'Owner', options:[['ALL', 'All owners']].concat(M.owners.map(function(o){ return [o.code, o.code + ' · ' + o.name]; })) }],
    title:function(c){ var s = ST.filter(function(x){ return x[0] === c.s; })[0] || ST[0]; return s[1] + scope(c); },
    render:function(b, c){
      var s = ST.filter(function(x){ return x[0] === c.s; })[0] || ST[0], a = areaOf(c), o = ownOf(c);
      var F = M.ulds.filter(function(u){ return o === 'ALL' || u.owner === o; }), A = F.filter(inT(a)), L = A.filter(s[3]);
      /* Total: its share of the fleet — the owner's fleet when one is chosen (no bar when it is that whole fleet); a status: its share of the units in scope */
      var tot = s[0] === 'total', base = tot ? F : A, share = base.length ? L.length / base.length : 0, p = R.pct(share, share && share < .01 ? 1 : 0);
      var fl = o === 'ALL' ? 'ULD fleet' : esc(o) + ' fleet';
      var cap = tot ? (a === 'ALL' ? (o === 'ALL' ? 'Whole fleet' : 'Whole ' + fl) : p + ' of the ' + R.num(F.length) + ' ' + fl) :
        p + ' of ' + R.num(A.length) + (o === 'ALL' ? '' : ' ' + esc(o)) + ' ULDs' + (a !== 'ALL' ? ' in ' + esc(tname(a)) : '');
      b.innerHTML = '<div class="dw-tile" role="button" tabindex="0" data-go="1" style="--kc:var(' + s[2] + ')"><b>' + R.num(L.length) + '</b>' +
        '<span class="cap">' + cap + '</span>' +
        (tot && a === 'ALL' ? '' : '<span class="dw-pb"><i style="width:' + (share * 100).toFixed(1) + '%;background:var(' + s[2] + ')"></i></span>') + '</div>';
      keyOpen(b, function(){ INV.openList(s[1] + scope(c), L); });
    } });
  function ownOf(c){ return c.o && c.o !== 'ALL' ? c.o : 'ALL'; }
  function scope(c){ var a = areaOf(c), o = ownOf(c); return (o !== 'ALL' ? ' · ' + o : '') + (a !== 'ALL' ? ' · ' + tname(a) : ''); }
  function areaOf(c){ return c.t && c.t !== 'ALL' && c.s !== 'flight' ? c.t : 'ALL'; }

  window.DASH_WIDGETS = W;
})();
