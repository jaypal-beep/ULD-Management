/* Reconciliation — is the record right, and what do I fix?
   Expected (messages: UCM / CPM, transfers, WMS) vs observed (cameras, scans).
   Same two steps as the other worklists:
     1. Overview — record accuracy and one tile per kind of difference (Not
        seen · Unexpected · Wrong zone · Wrong holder · Waived 24 h), then the
        differences as cards, the same counts By zone (expected, observed,
        gap), or the 24 h trend. "Reconcile next difference" opens the oldest.
     2. One difference — what each source says (message · camera · scan), the
        last sighting, the ULD now and its recent events (left); the question
        and the fixes for this kind, Adjust inventory (→ Approvals), Waive (right).
   Every difference closes with an outcome or a waiver reason (BR-011).
   FR-041–047 · FR-063 · FR-074 · BR-006 · BR-011 */
(function(){
  var M = window.MOCK, $ = function(id){ return document.getElementById(id); };
  var P = new URLSearchParams(location.search);
  var ME = (window.SESSION && SESSION.user) || 'Master Admin';
  var ST = { mode:'list', view:'cards', k:'all', zone:'', q:'', id:null };
  M.reconClosed = M.reconClosed || [];

  /* the four kinds — same words and order as the dashboard panel */
  var KINDS = [
    { k:'notseen', t:'Not seen', ck:'damage', d:'Expected here, but no camera or scan has seen it since the check', q:'Where is this unit?',
      fn:function(u){ return u.recon === 'Not seen'; }, age:function(u){ return u.lastSeenMin / 60; } },
    { k:'unexpected', t:'Unexpected', ck:'missing', d:'Seen here, but no message or transfer says it should be', q:'Should this unit be here?',
      fn:function(u){ return u.recon === 'Unexpected'; }, age:function(u){ return u.reconAgeH || 0; } },
    { k:'misplaced', t:'Wrong zone', ck:'loc', d:'Outside the zones it is allowed in', q:'Did it really move there?',
      fn:function(u){ return u.flags.indexOf('Misplaced') >= 0; }, age:function(u){ return alertAgeH(u, 'Wrong location'); } },
    { k:'custody', t:'Wrong holder', ck:'custody', d:'Holder does not match the owner or the flight', q:'Who should hold this unit?',
      fn:function(u){ return u.flags.indexOf('Custody mismatch') >= 0; }, age:function(u){ return alertAgeH(u, 'Custodian / operator mismatch'); } }
  ];
  var KBY = {}; KINDS.forEach(function(k){ KBY[k.k] = k; });
  function alertAgeH(u, type){ var a = alertOf(u, type); return a ? a.min / 60 : 0; }
  function alertOf(u, type){ return M.alerts.filter(function(x){ return x.uld === u.id && x.type === type; })[0]; }
  function byId(id){ return M.ulds.filter(function(u){ return u.id === id; })[0]; }
  function ground(){ return M.ulds.filter(function(u){ return u.zone !== 'FLT' && u.ops !== 'Retired'; }); }
  function clock(min){ var d = new Date(Date.now() - min * 60000 + (SHELL.tz() === 'IST' ? 330 * 60000 : 0)); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); }

  /* every open difference, one per unit per kind, oldest first */
  function items(){
    var out = [];
    KINDS.forEach(function(k){ M.ulds.filter(k.fn).forEach(function(u){ out.push({ key:k.k + ':' + u.id, k:k, u:u, ageH:k.age(u) }); }); });
    return out.sort(function(a, b){ return b.ageH - a.ageH; });
  }
  function matchQ(x){ var q = ST.q.replace(/\s+/g, '').toUpperCase(); return !q || (x.u.id + x.u.owner + x.u.zone + R.zoneName(x.u.zone)).replace(/\s+/g, '').toUpperCase().indexOf(q) >= 0; }
  /* differences left by the zone and the search — the tiles count inside these */
  function scoped(){ return items().filter(function(x){ return (!ST.zone || x.u.zone === ST.zone) && matchQ(x); }); }
  function list(){ return scoped().filter(function(x){ return ST.k === 'all' || x.k.k === ST.k; }); }
  /* the list view lives in the URL (?kind= ?zone= ?view= ?q=), so Back and reload return to it */
  var VIEWS = ['cards', 'zones', 'trend', 'waived'];
  function listURL(){
    var p = new URLSearchParams();
    if (ST.k !== 'all') p.set('kind', ST.k); if (ST.zone) p.set('zone', ST.zone); if (ST.view !== 'cards') p.set('view', ST.view); if (ST.q) p.set('q', ST.q);
    var qs = p.toString(); return location.pathname + (qs ? '?' + qs : '');
  }
  function readQ(Q){
    ST.k = KBY[Q.get('kind')] ? Q.get('kind') : 'all'; ST.zone = M.zoneById[Q.get('zone')] ? Q.get('zone') : '';
    ST.view = VIEWS.indexOf(Q.get('view')) >= 0 ? Q.get('view') : 'cards'; ST.q = Q.get('q') || '';
  }
  function cur(){ return items().filter(function(x){ return x.key === ST.id; })[0]; }
  function accuracy(){
    var G = ground(), bad = {};
    items().forEach(function(x){ if (x.u.zone !== 'FLT') bad[x.u.id] = 1; });
    var ok = G.length - Object.keys(bad).length;
    return { ok:ok, n:G.length, pct:ok / Math.max(1, G.length) * 100 };
  }
  function waived24(){ return M.reconWaived.filter(function(w){ return w.h < 24; }); }

  /* ── step 1 · overview ──────────────────────────────────────────── */
  function renderOverview(){
    var all = items(), first = all[0], r = M.recon;
    $('ov').innerHTML = '<header class="iov-h"><div><h2 id="h-ov">Reconciliation</h2><p class="vq-sub">Expected from messages and transfers vs observed by cameras and scans · last check ' + r.at + ' ' + SHELL.tz() + ' (' + (r.sinceMin ? r.sinceMin + ' min ago' : 'just now') + ') · daily run ' + r.daily + '</p></div>' +
        '<button type="button" class="abtn rrun" data-x="run">↻ Run check now</button>' +
        (first ? '<button type="button" class="abtn prim istart" data-open="' + first.key + '" title="' + R.esc(String(first.k.t + ' · ' + R.uldId(first.u.id) + ' · ' + R.dur(first.ageH)).replace(/<[^>]+>/g, '')) + '"><span>Reconcile next difference →</span></button>' : '') + '</header>' +
      '<div class="iov-k" id="rc-k">' + tiles() + '</div>' +
      '<div class="iov-bar"><span class="seg sm" role="group" aria-label="View" id="rc-views">' + views() + '</span>' +
        (ST.zone ? '<span class="rchip">' + R.esc(R.zoneName(ST.zone)) + ' <button type="button" data-zone="" aria-label="Clear zone">×</button></span>' : '') +
        (ST.k !== 'all' && ST.view === 'cards' ? '<button type="button" class="lnk" data-k="all">Show all kinds</button>' : '') + '<span class="sp"></span>' +
        '<span id="rc-hint">' + hint() + '</span>' +
        (ST.view === 'trend' ? '' : '<label class="wsrch"><input id="rc-q" type="search" placeholder="' + (ST.view === 'zones' ? 'Zone' : 'ULD, owner or zone') + '" aria-label="' + (ST.view === 'zones' ? 'Find a zone' : 'Find a difference') + '" autocomplete="off" value="' + R.esc(ST.q) + '"></label>') + '</div>' +
      '<div class="iov-t" id="rc-body">' + body() + '</div>';
    if (ST.view === 'trend') trend();
  }
  /* the view switch: every list view carries its count (the trend is a chart, so none) — counts follow the zone and search */
  function views(){
    return [['cards', 'Differences', list().length], ['zones', 'By zone', zoneRows().filter(function(r){ return r.n; }).length], ['trend', 'Trend 24 h', null], ['waived', 'Waived & closed', closedItems().length]].map(function(v){
      return '<button type="button" class="fbtn" data-view="' + v[0] + '" aria-pressed="' + (ST.view === v[0]) + '">' + v[1] + (v[2] != null ? ' <span class="n">' + v[2] + '</span>' : '') + '</button>'; }).join('');
  }
  function hint(){ return ST.view === 'cards' ? '<span class="ihint"><b>' + list().length + '</b> open · oldest first</span>' : ''; }
  function tiles(){
    var all = scoped(), acc = accuracy();
    var tile = function(k, label, big, s, ck, red){
      return '<button type="button" class="itile' + (ck ? ' c-' + ck : ' all') + (ST.k === k && ST.view === 'cards' ? ' on' : '') + '" data-k="' + k + '" aria-pressed="' + (ST.k === k && ST.view === 'cards') + '">' +
        '<span class="tl">' + label + '</span><b>' + big + '</b><span class="ts' + (red ? ' p1' : '') + '">' + s + '</span></button>';
    };
    return tile('all', 'Record accuracy', acc.pct.toFixed(1) + '%', R.num(acc.ok) + ' of ' + R.num(acc.n) + ' on the ground match', null) +
      KINDS.map(function(k){ var G = all.filter(function(x){ return x.k === k; }), old = G.reduce(function(m, x){ return Math.max(m, x.ageH); }, 0);
        return tile(k.k, k.t, G.length, G.length ? 'oldest ' + R.dur(old) : 'nothing open', k.ck, old > 72); }).join('') +
      '<button type="button" class="itile c-other' + (ST.view === 'waived' ? ' on' : '') + '" data-view="waived" aria-pressed="' + (ST.view === 'waived') + '"><span class="tl">Waived 24 h</span><b>' + waived24().length + '</b><span class="ts">accepted with a reason</span></button>';
  }
  function body(){
    if (ST.view === 'zones') return zones();
    if (ST.view === 'trend') return '<div class="rtrend"><div class="rtc" id="ch-trend"></div><p class="anote">Hourly checks for the last 24 h. Expected comes from UCM / CPM messages, transfers and WMS; observed from cameras and scans. The gap is what the differences explain.</p></div>';
    if (ST.view === 'waived') return closed();
    var L = list();
    if (!L.length) return ST.k !== 'all' || ST.q ? '<div class="iq-empty big"><b>No differences match</b><span>Nothing open for ' + [ST.k !== 'all' ? KBY[ST.k].t.toLowerCase() : '', ST.zone ? R.esc(R.zoneName(ST.zone)) : '', ST.q ? '“' + R.esc(ST.q) + '”' : ''].filter(Boolean).join(' · ') + '.</span><span><button type="button" class="lnk" data-clear="1">Clear filters</button></span></div>' :
      '<div class="iq-empty big"><b>Nothing open</b><span>The record matches what was seen' + (ST.zone ? ' in ' + R.esc(R.zoneName(ST.zone)) + '.</span><span><button type="button" class="lnk" data-zone="">Show every zone</button>' : '.') + '</span></div>';
    return '<div class="icards rccards" role="list">' + L.map(card).join('') + '</div>';
  }
  /* difference card (redesigned 27 Oct 2026, the alert card's family): kind icon tile · kind · how long open  →
     unit · zone  →  record vs seen in one soft panel  →  footer: type · owner · Reconcile → */
  var KIC = {
    notseen:'<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3M11 8.5v3M11 13.8v.2"/>',
    unexpected:'<circle cx="12" cy="12" r="9"/><path d="M9.2 9.3a3 3 0 015.6 1.2c0 2-2.8 2.4-2.8 4M12 17.2v.3"/>',
    misplaced:'<path d="M12 21s7-6.1 7-11.5a7 7 0 00-14 0C5 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    custody:'<path d="M7 7h11l-3-3M17 17H6l3 3"/>'
  };
  function kic(k){ return '<span class="rc-ic" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' + KIC[k] + '</svg></span>'; }
  var PIN = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.1 7-11.5a7 7 0 00-14 0C5 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
  /* record vs seen: two rows — icon · small label · the value on one line (full text on hover) */
  var CI = {
    rec:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>',
    out:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.6 2.6L16 9.6"/></svg>',
    seen:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>'
  };
  function row(ic, k, v){ return '<span class="rc-r">' + ic + '<span><em>' + k + '</em><b title="' + R.esc(v) + '">' + R.esc(v) + '</b></span></span>'; }
  function card(x){
    var u = x.u, s = sources(x), tone = x.ageH > 72 ? 'p1' : x.ageH > 24 ? 'p2' : '';
    return '<button type="button" class="iqc rcc" role="listitem" data-open="' + x.key + '" title="' + R.esc(x.k.d) + '">' +
      '<span class="rc-top">' + kic(x.k.k) + '<b class="rc-t">' + x.k.t + '</b><span class="sb' + (tone ? ' ' + tone : '') + '">Open ' + R.dur(x.ageH) + '</span></span>' +
      '<span class="rc-u"><span class="qid">' + R.uldId(u.id) + '</span><span class="rc-z">' + PIN + R.esc(R.zoneName(u.zone)) + (u.flight ? ' · ' + u.flight : '') + '</span></span>' +
      '<span class="rc-cmp">' + row(CI.rec, 'Record', s.rec) + row(CI.seen, 'Seen', s.seen) + '</span>' +
      '<span class="rc-foot"><span>' + u.type + ' · ' + R.esc((M.ownerById[u.owner] || {}).name || u.owner) + '</span><span class="go">Reconcile <i>→</i></span></span></button>';
  }
  /* by zone: expected vs observed with the gap, and the differences behind it */
  function zoneRows(){
    var all = items();
    return M.zones.map(function(z){
      var inZ = ground().filter(function(u){ return u.zone === z.id; }), D = all.filter(function(x){ return x.u.zone === z.id; });
      var c = function(k){ return D.filter(function(x){ return x.k.k === k; }).length; };
      var ns = c('notseen'), ux = c('unexpected'), obs = inZ.length - ns, exp = obs - ux + ns;
      var bad = {}; D.forEach(function(x){ bad[x.u.id] = 1; });
      return { z:z, exp:exp, obs:obs, gap:obs - exp, ns:ns, ux:ux, mp:c('misplaced'), cu:c('custody'), acc:inZ.length ? (inZ.length - Object.keys(bad).length) / inZ.length * 100 : 100, n:D.length };
    }).filter(function(r){ var q = ST.q.replace(/\s+/g, '').toUpperCase(); return (r.exp || r.obs) && (!q || (r.z.id + r.z.name + r.z.short).replace(/\s+/g, '').toUpperCase().indexOf(q) >= 0); }).sort(function(a, b){ return b.n - a.n || Math.abs(b.gap) - Math.abs(a.gap); });
  }
  function zones(){
    var rows = zoneRows();
    if (!rows.length) return '<div class="iq-empty big"><b>No zone matches “' + R.esc(ST.q) + '”</b><span>Search by zone name.</span><span><button type="button" class="lnk" data-clear="1">Clear search</button></span></div>';
    var cell = function(n, cls){ return '<td class="m r">' + (n ? '<b class="' + cls + '">' + n + '</b>' : '<span class="mute">0</span>') + '</td>'; };
    return '<table class="tbl ztbl"><thead><tr><th>Zone</th><th class="r">Expected</th><th class="r">Observed</th><th class="r">Gap</th><th class="r">Not seen</th><th class="r">Unexpected</th><th class="r">Wrong zone</th><th class="r">Wrong holder</th><th>Accuracy</th><th></th></tr></thead><tbody>' +
      rows.map(function(r){
        return '<tr data-zone="' + r.z.id + '" tabindex="0"' + (r.n ? '' : ' class="clean"') + '><td><b>' + R.esc(r.z.name) + '</b></td><td class="m r">' + r.exp + '</td><td class="m r">' + r.obs + '</td>' +
          '<td class="m r"><b class="' + (r.gap < 0 ? 'p1' : r.gap > 0 ? 'p2' : 'mute') + '">' + (r.gap > 0 ? '+' : '') + r.gap + '</b></td>' +
          cell(r.ns, 'p1') + cell(r.ux, 'p2') + cell(r.mp, 'p2') + cell(r.cu, 'p1') +
          '<td><span class="zacc"><i style="width:' + r.acc.toFixed(1) + '%" class="' + (r.acc >= 99 ? 'ok' : r.acc >= 95 ? 'p2' : 'p1') + '"></i></span><span class="m">' + r.acc.toFixed(1) + '%</span></td>' +
          '<td class="go">' + (r.n ? '<span>' + r.n + ' to fix →</span>' : '') + '</td></tr>';
      }).join('') + '</tbody></table>';
  }
  function closedItems(){
    return waived24().map(function(w){ return { at:Date.now() - w.h * 3600e3, how:'Waived', what:w.why, zone:w.zone, uld:w.uld, k:w.k, by:w.by || 'Supervisor' }; })
      .concat(M.reconClosed.map(function(c){ return { at:c.at, how:'Closed', what:c.disp + (c.note ? ' · “' + c.note + '”' : ''), zone:c.zone, uld:c.uld, k:c.k, by:c.by }; }))
      .filter(function(w){ var q = ST.q.replace(/\s+/g, '').toUpperCase(); return (!ST.zone || w.zone === ST.zone) && (!q || ((w.uld || '') + (w.zone || '') + R.zoneName(w.zone || '')).replace(/\s+/g, '').toUpperCase().indexOf(q) >= 0); })
      .sort(function(a, b){ return b.at - a.at; });
  }
  function closed(){
    var W = closedItems();
    if (!W.length) return ST.zone || ST.q ? '<div class="iq-empty big"><b>Nothing waived or closed here</b><span>Nothing for ' + [ST.zone ? R.esc(R.zoneName(ST.zone)) : '', ST.q ? '“' + R.esc(ST.q) + '”' : ''].filter(Boolean).join(' · ') + ' yet.</span><span><button type="button" class="lnk" data-clear="1">Clear filters</button></span></div>' :
      '<div class="iq-empty big"><b>Nothing yet</b><span>Differences you close or waive appear here with their outcome.</span></div>';
    /* closed and waived as cards (27 Oct 2026) — the open card's shell, read-only: kind tile · kind · outcome chip ·
       unit + zone · the outcome in the soft panel · who and when · ULD 360° */
    return '<div class="icards rccards" role="list">' + W.map(function(w){
      var kk = w.k && KBY[w.k];
      return '<div class="iqc rcc closed' + (w.how === 'Waived' ? ' waived' : '') + '" role="listitem">' +
        '<span class="rc-top">' + (kk ? kic(w.k) : '<span class="rc-ic" aria-hidden="true">' + CI.rec + '</span>') + '<b class="rc-t">' + (kk ? kk.t : 'Difference') + '</b>' +
          '<span class="sb ' + (w.how === 'Waived' ? 'p2' : 'ok') + '">' + w.how + '</span></span>' +
        '<span class="rc-u"><span class="qid' + (w.uld ? '' : ' zn') + '">' + (w.uld ? R.uldId(w.uld) : R.esc(R.zoneName(w.zone || ''))) + '</span>' + (w.uld ? '<span class="rc-z">' + PIN + R.esc(R.zoneName(w.zone || '')) + '</span>' : '') + '</span>' +
        '<span class="rc-cmp">' + row(CI.out, w.how === 'Waived' ? 'Waiver reason' : 'Outcome', w.what) + '</span>' +
        '<span class="rc-foot"><span>' + R.esc(w.by) + ' · ' + R.ago((Date.now() - w.at) / 60000) + '</span>' + (w.uld ? '<a class="go" href="uld-detail.html?id=' + w.uld + '">ULD 360° <i>→</i></a>' : '') + '</span></div>';
    }).join('') + '</div>';
  }
  function trend(){
    var r = M.recon, el = $('ch-trend'); if (!el || !window.Charts) return;
    Charts.disposeIn(el.parentNode);
    Charts.mk(el, function(){
      var c = Charts.cssv;
      return Object.assign(Charts.base(), {
        grid:{ left:8, right:18, top:36, bottom:6, containLabel:true }, legend:Object.assign(Charts.legend(), { data:['Expected', 'Observed'] }),
        /* 29 Oct 2026, the Dashboard look: Observed as the theme area line, Expected dashed, dashed grid; tooltip = hour ·
           Total ULD seen · expected and observed, each with its share of the record */
        tooltip:Object.assign(Charts.base().tooltip, { trigger:'axis', axisPointer:Charts.cross(), formatter:function(ps){ var e = ps[0].value, o = ps[1].value, g = o - e;
          return Charts.tip({ t:ps[0].axisValue, totalLabel:'Total ULD observed', total:R.num(o), totalSub:g ? Math.abs(g) + (g < 0 ? ' fewer' : ' more') + ' than the record expects' : 'Matches the record',
            rows:[{ c:c('--ink-3'), n:'Expected', v:R.num(e), s:'100%' }, { c:Charts.pri().c, n:'Observed', v:R.num(o), s:e ? Math.round(o / e * 100) + '%' : '' }] }); } }),
        xAxis:Object.assign(Charts.axis(), { type:'category', data:r.trendHrs, boundaryGap:false, axisLabel:Charts.lbl({ fontSize:11.5, hideOverlap:true, margin:12 }) }),
        yAxis:Object.assign(Charts.axis(), { type:'value', scale:true, splitLine:Charts.dash(), axisLabel:Charts.lbl({ fontSize:11.5 }) }),
        series:[
          { name:'Expected', type:'line', data:r.trendExp, smooth:.25, symbol:'none', lineStyle:{ width:2, color:c('--ink-3'), type:'dashed' }, itemStyle:{ color:c('--ink-3') } },
          Object.assign(Charts.area(), { name:'Observed', data:r.trendObs, itemStyle:{ color:Charts.pri().c } })
        ]
      });
    });
  }

  /* what each source says about this unit */
  function sources(x){
    var u = x.u, k = x.k.k, z = R.zoneName(u.zone), seenBy = u.src === 'CAM' ? 'camera' : u.src === 'MOB' ? 'mobile scan' : u.src === 'MAN' ? 'manual entry' : u.src;
    if (k === 'notseen') return { rec:'Expected in ' + z, seen:'Not seen for ' + R.dur(u.lastSeenMin / 60) + ' (last by ' + seenBy + ')' };
    if (k === 'unexpected') return { rec:'No record for ' + z + ' — ' + (u.reconNote || 'no message'), seen:'Seen in ' + z + ' · ' + R.ago(u.lastSeenMin) };
    if (k === 'misplaced') return { rec:'Allowed zones exclude ' + z, seen:'Seen in ' + z + ' · ' + R.ago(u.lastSeenMin) };
    return { rec:'Owner ' + u.owner + ' · operator ' + u.operator + (u.flight ? ' · ' + u.flight : ''), seen:'Held by ' + u.custodian + ' · ' + z };
  }

  /* ── step 2 · one difference ────────────────────────────────────── */
  function open(key){
    ST.id = key; ST.mode = 'one';
    if (!cur()) return back();
    UI.hist('?id=' + encodeURIComponent(key), 1);
    render(); window.scrollTo(0, 0);
  }
  function back(){
    if (UI.histBack()) return;   /* opened from the list: Back returns to it through history */
    ST.mode = 'list'; ST.id = null;
    UI.hist(listURL());
    render();
  }
  function step(d){
    var L = list(), i = L.findIndex(function(x){ return x.key === ST.id; }), n = L[Math.max(0, Math.min(L.length - 1, i + d))];
    if (n && n.key !== ST.id) open(n.key);
  }
  function renderOne(){
    var x = cur(), u = x.u, k = x.k, s = sources(x), L = list(), pos = L.findIndex(function(y){ return y.key === x.key; });
    var cam = 'CAM-' + u.zone + '-03', ev = M.eventsFor(u).slice(0, 5);
    /* a source: white card, a tile that says agrees (✓) / contradicts (✕) / nothing (–), what it says, where from */
    var srcCard = function(lbl, ico, line, sub, cls){ return '<div class="rs2 ' + (cls || 'na') + '"><span class="rs-ic" aria-hidden="true">' + (cls === 'ok' ? '✓' : cls === 'no' ? '✕' : '–') + '</span><div><span class="lbl">' + lbl + '</span><b>' + R.esc(line) + '</b><span>' + R.esc(sub) + '</span></div></div>'; };
    var cell = function(v, kk){ return '<span class="rz"><b>' + v + '</b><em>' + kk + '</em></span>'; };
    var msg = k.k === 'unexpected' ? ['No message', (u.reconNote || 'no UCM, transfer or WMS record') + ' for ' + R.zoneName(u.zone), 'no'] :
      k.k === 'custody' ? ['Owner ' + u.owner + ' · operator ' + u.operator, (u.flight ? 'planned on ' + u.flight + ' · ' : '') + (M.mayFly(u.operator, u.owner) ? 'agreement on file' : 'no interline agreement on file'), 'no'] :
      k.k === 'misplaced' ? ['Assigned elsewhere', 'its owner and holder are not authorised in ' + R.zoneName(u.zone), 'no'] :
      ['Expected in ' + R.zoneName(u.zone), 'last UCM / record location', 'ok'];
    var camS = k.k === 'notseen' ? ['Not seen since ' + clock(u.lastSeenMin), 'last ' + (u.src === 'CAM' ? 'by ' + cam : 'sighting by ' + u.src) + ' · ' + R.ago(u.lastSeenMin), 'no'] :
      ['Seen in ' + R.zoneName(u.zone), (u.src === 'CAM' ? cam : u.src) + ' · ' + R.ago(u.lastSeenMin), 'ok'];
    var scanS = u.src === 'MOB' || u.src === 'MAN' ? ['Scanned ' + R.ago(u.lastSeenMin), u.src === 'MOB' ? 'mobile scan' : 'manual entry', 'ok'] : ['No scan since the check', 'ask the ramp team for a mobile scan', ''];
    /* one line (27 Oct 2026): back · kind tile · the kind · how long open · flags — the unit and the rest in the strip */
    $('rmain').innerHTML = '<header class="ihd rch">' +
        '<button type="button" class="iback" data-nav="back" aria-label="All differences" title="All differences · Esc"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>' + kic(k.k) +
        '<div class="ihd-m"><div class="ihd-1"><h2 id="h-r" class="rch-t">' + k.t + '</h2><span class="sb' + (x.ageH > 72 ? ' p1' : x.ageH > 24 ? ' p2' : '') + '">Open ' + R.dur(x.ageH) + '</span>' + u.flags.map(R.flag).join('') + '</div></div>' +
        '<div class="ihd-a"><a class="abtn" href="uld-detail.html?id=' + u.id + '">Open ULD 360° →</a>' +
          (pos >= 0 ? '<span class="ipager"><button type="button" data-nav="prev" aria-label="Previous difference" title="Previous · K"' + (pos > 0 ? '' : ' disabled') + '>‹</button>' +
            '<span>' + (pos + 1) + ' <i>of</i> ' + L.length + '</span>' +
            '<button type="button" data-nav="next" aria-label="Next difference" title="Next · J"' + (pos < L.length - 1 ? '' : ' disabled') + '>›</button></span>' : '') + '</div></header>' +
      '<div class="rm-b">' +
        '<section class="rc-strip" aria-label="Difference"><span class="rz-u">' + R.uldLink(u.id) + '<em>' + PIN + R.esc(R.zoneName(u.zone)) + '</em></span>' +
          cell(u.type + ' · ' + u.owner, 'Type · owner') + cell(R.dur(x.ageH), 'Open for') + cell(M.recon.at + ' check', 'Found by') + '</section>' +
        '<section class="asec"><h4>The difference</h4><div class="rc-what"><span class="rs-ic" aria-hidden="true">!</span><p><b>' + R.esc(s.rec) + '</b> — but <b>' + R.esc(s.seen.charAt(0).toLowerCase() + s.seen.slice(1)) + '</b>. ' + R.esc(k.d) + '.</p></div></section>' +
        '<section class="asec"><h4>What each source says</h4><div class="rsrcs">' +
          srcCard('Messages & transfers', '✉', msg[0], msg[1], msg[2]) + srcCard('Cameras', '◉', camS[0], camS[1], camS[2]) + srcCard('Scans & manual', '▣', scanS[0], scanS[1], scanS[2]) + '</div></section>' +
        '<div class="rc-two"><section class="asec"><h4>' + (k.k === 'notseen' ? 'Last sighting' : 'Sighting') + '</h4><div class="aev"><figure>' + R.still({ id:u.id, pallet:u.cat === 'Pallet', conf:93, cam:cam, caption:R.ago(u.lastSeenMin) }) +
          '<figcaption>' + cam + ' · ' + R.esc(R.zoneName(u.zone)) + ' · ' + R.ago(u.lastSeenMin) + '</figcaption></figure></div></section>' +
        '<section class="asec"><h4>The ULD now</h4><div class="rc-card"><div class="ichips">' + R.serv(u.serv) + R.sb(u.ops === 'Unknown' ? 'Unknown (missing)' : u.ops, R.opsCls[u.ops]) + (u.maint !== 'None' ? R.sb(u.maint, R.maintCls[u.maint]) : '') + '</div>' +
          '<dl class="rc-dl">' + [['Location', R.zoneName(u.zone)], ['Owner', u.owner], ['Operator', u.operator], ['Held by', u.custodian], ['Flight', u.flight || '—']].map(function(f){ return '<div><dt>' + f[0] + '</dt><dd>' + R.esc(f[1]) + '</dd></div>'; }).join('') + '</dl></div></section></div>' +
        '<section class="asec"><h4>Recent events</h4>' + R.timeline(ev, { evBtn:false }) + '</section>' +   /* the shared unit timeline */
      '</div>';
    $('rside').innerHTML = side(x);
  }
  function fixes(x){
    var u = x.u, k = x.k.k, F = [];
    if (k === 'notseen'){ F.push(['sighting', 'Record sighting…', 'found it — it was in ' + R.zoneName(u.zone) + ' or nearby']); F.push(['scan', 'Ask for a mobile scan', 'the ramp team scans the zone']);
      F.push(['adjust', 'Adjust inventory…', 'remove it from the expected count — goes to Approvals', 'danger']); }
    if (k === 'unexpected'){ F.push(['confirm', 'Confirm the arrival…', 'record the missing message — it belongs here']); F.push(['transfer', 'Record the transfer →', 'it came from another party']); F.push(['correct', 'Correct location…', 'the read put it in the wrong zone']); }
    if (k === 'misplaced'){ F.push(['correct', 'Correct location…', 'the record was wrong']); F.push(['move', 'Record manual move…', 'it really moved — update where it is']); }
    if (k === 'custody'){ if (u.flight) F.push(['remove', 'Remove from ' + u.flight + '…', 'stop the allocation', 'danger']); F.push(['agree', 'Record the agreement…', u.operator + ' may fly ' + u.owner + ' units']); F.push(['xfer', 'Transfer custody…', 'hand it to the right party']); }
    F.push(['close', 'Close with outcome…', 'Found · Corrected · Transferred · Data error']);
    return F;
  }
  function side(x){
    var F = fixes(x), k = x.k.k;
    var rec = ({ notseen:'Ask for a scan of ' + R.zoneName(x.u.zone) + ' first. If nobody finds it, adjust the inventory so the books stay honest — the unit stays Missing until seen.',
      unexpected:'Find the message that should have come with it (UCM, transfer, truck delivery) and confirm the arrival.',
      misplaced:'Check the last frames: if it really moved, record the move; if the read was wrong, correct the location.',
      custody:'Check the interline agreement. Without one, take it off the flight or hand it to the right party.' })[k];
    var adj = k === 'notseen' && M.approvals.filter(function(a){ return a.kind === 'Inventory adjustment' && a.note.indexOf(R.uldId(x.u.id)) >= 0; })[0];
    return '<header><h2>Next step</h2></header><div class="pbody rd-b">' +
      '<div class="vq-q">' + x.k.q + '</div>' +
      R.steps(R.esc(rec)) +
      (adj ? '<div class="warnbox">An inventory adjustment for this unit is waiting in Approvals (' + adj.id + '). <a href="admin/approvals.html?id=' + adj.id + '">Open it →</a></div>' : '') +
      '<section class="isec"><h4>Fix and close</h4><div class="afix">' + F.map(function(f, i){
        if (f[0] === 'adjust' && adj) return '';
        return R.prow(f[0], f[1], R.esc(f[2]), { rec:i === 0, danger:f[3] }); }).join('') + '</div></section>' +
      '<section class="isec"><h4>Other actions</h4><div class="aoth two"><button type="button" class="abtn" data-x="audit">Start a zone audit</button><button type="button" class="abtn danger" data-x="waive">Waive…</button></div></section>' +
      '<p class="anote">Every difference closes with an outcome or a waiver reason, recorded with your name and the time.</p></div>';
  }

  /* ── fixing ─────────────────────────────────────────────────────── */
  /* clear the difference on the unit (and its alert), then record how it closed */
  function clear(x){
    var u = x.u, k = x.k.k;
    if (k === 'notseen' || k === 'unexpected'){ delete u.recon; }
    if (k === 'misplaced'){ u.flags = u.flags.filter(function(f){ return f !== 'Misplaced'; }); drop(alertOf(u, 'Wrong location')); }
    if (k === 'custody'){ u.flags = u.flags.filter(function(f){ return f !== 'Custody mismatch'; }); drop(alertOf(u, 'Custodian / operator mismatch')); }
  }
  function drop(a){ if (a) M.alerts = M.alerts.filter(function(y){ return y !== a; }); }
  function closeRec(x, disp, note){ M.reconClosed.push({ k:x.k.k, uld:x.u.id, zone:x.u.zone, disp:disp, note:note || '', by:ME, at:Date.now() }); }
  function after(t, m){
    M.save(); UI.toast(t, m);
    var n = list()[0]; if (n) open(n.key); else back();
  }
  /* shared ULD actions (record sighting, correct location …) — then close this difference too */
  function viaUld(x, fn, disp){
    fn(x.u, function(t, m){ clear(x); closeRec(x, disp); after(t, m); });
  }
  function act(a){
    if (a === 'run'){ M.recon.sinceMin = 0; M.save(); UI.toast('Check started', 'Expected vs observed for every zone · results in about 2 minutes (prototype: figures stay as they are)'); return render(); }
    var x = cur(); if (!x) return;
    var u = x.u;
    if (a === 'sighting' || a === 'move') return viaUld(x, ULDACT.manualMove, a === 'sighting' ? 'Found · sighting recorded' : 'Moved · location updated');
    if (a === 'correct') return viaUld(x, ULDACT.correctLocation, 'Corrected · location adjusted');
    if (a === 'remove') return viaUld(x, ULDACT.removeFromFlight, 'Removed from the flight');
    if (a === 'xfer') return viaUld(x, ULDACT.transferCustody, 'Transferred · custody updated');
    if (a === 'transfer'){ location.href = 'transfers.html?new=1'; return; }
    if (a === 'scan'){ ULDACT.audit(u, 'Scan request', '—', R.zoneName(u.zone), 'Reconciliation · ' + x.k.t); M.save(); return UI.toast('Scan requested', R.uldId(u.id) + ' · the ramp team gets a scan task for ' + R.zoneName(u.zone)); }
    if (a === 'audit'){ location.href = 'audit-session.html?new=1&zone=' + u.zone + '&why=' + encodeURIComponent('Reconciliation · ' + x.k.t + ' · ' + R.uldId(u.id)); return; }
    if (a === 'adjust') return UI.reason({ title:'Adjust inventory · ' + R.uldId(u.id), sub:'Sent to Approvals — the expected count changes only when a supervisor approves', from:'Expected in ' + R.zoneName(u.zone), to:'Removed from the expected count',
      reasons:['Searched the zone — not found', 'Confirmed off-airport', 'Duplicate record'], confirm:'Request adjustment', danger:true,
      onConfirm:function(reason, note){
        var id = 'AP-' + (3400 + M.approvals.length + 50);
        M.approvals.unshift({ id:id, kind:'Inventory adjustment', uld:null, by:ME, min:0, at:Date.now(), log:[], note:R.zoneName(u.zone) + ' −1 after reconciliation (' + R.uldId(u.id) + ' not found) · ' + reason.toLowerCase() + (note ? ' — ' + note : '') });
        ULDACT.audit(u, 'Inventory adjustment', 'Expected', 'Requested · ' + id, reason, note); M.save();
        UI.toast('Adjustment requested', id + ' is waiting in Approvals · the difference stays open until it is approved'); render();
      } });
    if (a === 'confirm') return UI.reason({ title:'Confirm the arrival · ' + R.uldId(u.id), sub:'Records the message that was missing, so the unit is expected here', from:'Unexpected in ' + R.zoneName(u.zone), to:'Expected · record matches',
      reasons:['UCM received late', 'Transfer recorded now', 'Truck delivery — WMS updated'], confirm:'Confirm arrival',
      onConfirm:function(reason, note){ clear(x); closeRec(x, 'Corrected · ' + reason, note); ULDACT.audit(u, 'Expected location', 'not expected', R.zoneName(u.zone), reason, note); after('Arrival confirmed', R.uldId(u.id) + ' · now expected in ' + R.zoneName(u.zone) + ' · audit entry created.'); } });
    if (a === 'agree') return UI.reason({ title:'Record the agreement · ' + R.uldId(u.id), sub:u.operator + ' flying ' + u.owner + ' units', from:'No agreement on file', to:'Agreement recorded',
      reasons:['Interline agreement confirmed by the owner', 'One-off approval by the owner', 'Lease to the operator'], confirm:'Record agreement',
      onConfirm:function(reason, note){ clear(x); closeRec(x, 'Corrected · ' + reason, note); ULDACT.audit(u, 'Custody agreement', 'none', u.operator + ' may fly ' + u.owner, reason, note); after('Agreement recorded', R.uldId(u.id) + ' · custody mismatch cleared · audit entry created.'); } });
    if (a === 'close' || a === 'waive'){
      var waive = a === 'waive';
      return UI.reason({ title:(waive ? 'Waive · ' : 'Close · ') + R.uldId(u.id), sub:x.k.t + ' · ' + R.zoneName(u.zone), from:'Open · ' + x.k.t, to:waive ? 'Waived' : 'Closed',
        reasons:waive ? ['Accepted operational risk', 'Duplicate message for the same unit', 'Recorded after the check', 'Known data issue — ticket raised'] : ['Found', 'Corrected', 'Transferred', 'Written off', 'Data error'],
        confirm:waive ? 'Waive' : 'Close', danger:waive,
        onConfirm:function(reason, note){
          clear(x);
          if (waive) M.reconWaived.unshift({ zone:u.zone, h:0, why:reason + (note ? ' — ' + note : ''), uld:u.id, k:x.k.k, by:ME });
          else closeRec(x, reason, note);
          ULDACT.audit(u, 'Reconciliation', x.k.t, waive ? 'Waived' : 'Closed · ' + reason, reason, note);
          after(waive ? 'Waived' : 'Closed', R.uldId(u.id) + ' · ' + x.k.t + ' · ' + reason + ' · audit entry created.');
        } });
    }
  }

  /* ── wiring ─────────────────────────────────────────────────────── */
  function render(){
    var one = ST.mode === 'one' && cur();
    if (ST.mode === 'one' && !one) ST.mode = 'list';
    $('ov').hidden = !!one; $('rv').hidden = !one;
    if (one) renderOne(); else renderOverview();
  }
  $('ov').addEventListener('click', function(e){
    if (e.target.closest('[data-x="run"]')) return act('run');
    var k = e.target.closest('button[data-k]'); if (k){ ST.k = ST.k === k.dataset.k && k.dataset.k !== 'all' && ST.view === 'cards' ? 'all' : k.dataset.k; ST.view = 'cards'; return relist(); }
    var v = e.target.closest('button[data-view]'); if (v){ ST.view = v.dataset.view; return relist(); }
    if (e.target.closest('[data-clear]')){ ST.k = 'all'; ST.zone = ''; ST.q = ''; return relist(); }
    var z = e.target.closest('[data-zone]'); if (z && !e.target.closest('a')){ ST.zone = z.dataset.zone; if (z.tagName === 'TR'){ ST.view = 'cards'; ST.q = ''; } return relist(); }
    var o = e.target.closest('[data-open]'); if (o) open(o.dataset.open);
  });
  /* typing redraws tiles, counts and list — not the search box, so it keeps focus */
  $('ov').addEventListener('input', function(e){ if (e.target.id === 'rc-q'){ ST.q = e.target.value; UI.hist(listURL()); $('rc-k').innerHTML = tiles(); $('rc-hint').innerHTML = hint(); $('rc-views').innerHTML = views(); $('rc-body').innerHTML = body(); } });
  function relist(){ UI.hist(listURL()); renderOverview(); }
  $('rv').addEventListener('click', function(e){
    var nv = e.target.closest('[data-nav]'); if (nv) return nv.dataset.nav === 'back' ? back() : step(nv.dataset.nav === 'next' ? 1 : -1);
    var b = e.target.closest('[data-x]'); if (b && !b.disabled) act(b.dataset.x);
  });
  document.addEventListener('keydown', function(e){
    if (ST.mode !== 'one' || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey || $('modal')) return;
    if (e.key === 'Escape') return back();
    if (e.key === 'j' || e.key === 'k') step(e.key === 'j' ? 1 : -1);
  });

  /* deep links: ?id=notseen:AKE12345EK · ?kind=notseen · ?zone=CT-STG · ?uld=… (its first difference) · ?view=zones */
  readQ(P);
  var want = P.get('id') || (P.get('uld') && ((items().filter(function(x){ return x.u.id === P.get('uld'); })[0]) || {}).key);
  if (want && items().some(function(x){ return x.key === want; })) open(want); else { if (P.toString()) UI.hist(listURL()); render(); }
  /* browser Back / Forward inside the module */
  UI.onPop(function(Q){ if (Q.get('id')) return open(Q.get('id')); readQ(Q); back(); });
})();
