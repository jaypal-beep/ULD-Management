/* Camera & Model Health — can we trust the eyes? (FR-065, NFR)
   Same two steps as the other worklists:
     1. Overview — "Fix next camera", tiles (coverage uptime · offline ·
        degraded · zones on manual capture · OCR accuracy · damage precision),
        then Cameras (problems first) · By zone (coverage) · Models (accuracy
        against the baseline, drifting zones, retraining).
     2. One camera — last frame or "no signal", health figures, reads per hour
        over 24 h, who else covers the zone, recent events (left); "Is the zone
        still covered?" with Switch to manual capture, Raise a field ticket,
        Schedule recalibration, Mark restored (right).
   Restoring a silent camera closes its Camera / sensor outage alert.
   FR-065 · BR-009 · §13 · BR-006 */
(function(){
  var M = window.MOCK, $ = function(id){ return document.getElementById(id); };
  var P = new URLSearchParams(location.search);
  var ME = (window.SESSION && SESSION.user) || 'Master Admin';
  var CS = M.camState;
  var ST = { mode:'list', view:'cams', f:'problems', q:'', id:null };
  var SCK = { Offline:'damage', Degraded:'missing', Online:'insp' };

  /* apply what people changed in this session */
  function cams(){
    return M.cams.filter(function(c){ return !c.off; }).map(function(c){   /* switched off in Cameras & Coverage = not in service, not monitored */
      if (CS.restored[c.id] && c.status !== 'Online') return Object.assign({}, c, { status:'Online', why:'', silentMin:0, lastMin:0, restored:CS.restored[c.id] });
      return c;
    });
  }
  function C(id){ return cams().filter(function(c){ return c.id === id; })[0]; }
  function zoneOf(id){ return M.zoneById[id] || { name:id, short:id }; }
  function zoneStats(z){
    var Z = cams().filter(function(c){ return c.zone === z.id; });
    var on = Z.filter(function(c){ return c.status === 'Online'; }).length, dg = Z.filter(function(c){ return c.status === 'Degraded'; }).length, off = Z.length - on - dg;
    return { Z:Z, on:on, dg:dg, off:off, cov:Z.length ? (on + dg) / Z.length * 100 : 100, manual:!!CS.manual[z.id] };
  }
  function uptime(){ var A = cams(); return A.reduce(function(s, c){ return s + c.uptime; }, 0) / A.length; }
  function ticketOf(c){ return CS.tickets.filter(function(t){ return t.cam === c.id && !t.closed; })[0]; }
  var CIC = '<path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/>';
  function cic(cls){ return '<span class="' + (cls || 'vrc-ic') + '" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' + CIC + '</svg></span>'; }
  var IPIN = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.1 7-11.5a7 7 0 00-14 0C5 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
      ICLK = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  function log(c, what){ (CS.log = CS.log || []).push({ cam:c.id, at:Date.now(), what:what, who:ME }); }

  /* ── step 1 · overview ──────────────────────────────────────────── */
  var VIEWS = { cams:1, zones:1, models:1 }, CF = { problems:1, all:1, Offline:1, Degraded:1, manual:1 };
  function listUrl(){ var Q = []; if (ST.view !== 'cams') Q.push('view=' + ST.view); if (ST.f !== 'problems' && (ST.view !== 'zones' || ST.f !== 'all')) Q.push('f=' + ST.f); return location.pathname + (Q.length ? '?' + Q.join('&') : ''); }
  /* search: camera ID, zone code or zone name — case, spaces and dashes ignored ("cam t2 bba 04") */
  function norm(s){ return String(s || '').replace(/[^a-z0-9]/gi, '').toUpperCase(); }
  function hit(c){ var q = norm(ST.q); return !q || norm(c.id + '|' + c.zone + '|' + zoneOf(c.zone).name + '|' + c.pos).indexOf(q) >= 0; }
  function zhit(z){ var q = norm(ST.q); return !q || norm(z.id + '|' + z.name + '|' + z.short).indexOf(q) >= 0 || cams().some(function(c){ return c.zone === z.id && norm(c.id).indexOf(q) >= 0; }); }
  function filtered(){
    var r = { Offline:0, Degraded:1, Online:2 };
    return cams().filter(function(c){
      if (ST.f === 'problems' && c.status === 'Online') return false;
      if (ST.f === 'Offline' || ST.f === 'Degraded') { if (c.status !== ST.f) return false; }
      if (ST.f === 'manual' && !CS.manual[c.zone]) return false;
      return hit(c);
    }).sort(function(a, b){ return r[a.status] - r[b.status] || b.silentMin - a.silentMin || a.acc - b.acc; });
  }
  function renderOverview(){
    var A = cams(), off = A.filter(function(c){ return c.status === 'Offline'; }), dg = A.filter(function(c){ return c.status === 'Degraded'; });
    var man = Object.keys(CS.manual).filter(function(z){ return CS.manual[z]; }), T = M.modelTrend, first = off[0] || dg[0];
    var up = uptime(), ocr = T.ocr[T.ocr.length - 1], dm = T.dmg[T.dmg.length - 1];
    var tile = function(k, label, big, s, ck, red, view){
      return '<button type="button" class="itile' + (ck ? ' c-' + ck : ' all') + (ST.f === k && ST.view === (view || 'cams') ? ' on' : '') + '" data-f="' + k + '"' + (view ? ' data-view="' + view + '"' : '') + '>' +
        '<span class="tl">' + label + '</span><b>' + big + '</b><span class="ts' + (red ? ' p1' : '') + '">' + s + '</span></button>';
    };
    $('ov').innerHTML = '<header class="iov-h"><div><h2 id="h-ov">Camera &amp; Model Health</h2><p class="vq-sub">Every zone needs a working camera, and the models need to stay accurate — targets: uptime ≥ 99 %, ID accuracy ≥ 98 %</p></div>' +
        (first ? '<button type="button" class="abtn prim istart" data-open="' + first.id + '" title="' + R.esc(String(first.id + ' · ' + first.status.toLowerCase() + (first.silentMin ? ' ' + first.silentMin + ' min' : '')).replace(/<[^>]+>/g, '')) + '"><span>Fix next camera →</span></button>' : '') + '</header>' +
      '<div class="iov-k">' +
        tile('all', 'Coverage uptime 7 d', up.toFixed(2) + '%', A.length + ' cameras · target 99 %', null, up < 99, 'zones') +
        tile('Offline', 'Offline', off.length, off.length ? 'longest silent ' + Math.max.apply(null, off.map(function(c){ return c.silentMin; })) + ' min' : 'none', 'damage', off.length) +
        tile('Degraded', 'Degraded', dg.length, dg.length ? 'low light · lens · glare' : 'none', 'missing') +
        tile('manual', 'Zones on manual capture', man.length, man.length ? man.map(function(z){ return zoneOf(z).short; }).join(' · ') : 'all automatic', 'loc', false, 'zones') +
        tile('ocr', 'OCR accuracy 7 d', ocr + '%', M.models.ocr + ' · baseline ' + T.ocrBase + ' %', 'review', ocr < T.ocrBase, 'models') +
        tile('dmg', 'Damage precision', dm + '%', M.models.dmg + ' · baseline ' + T.dmgBase + ' %', 'ai', dm < T.dmgBase, 'models') +
      '</div>' +
      '<div class="iov-bar"><span class="seg sm" role="group" aria-label="View">' + [['cams', 'Cameras'], ['zones', 'By zone'], ['models', 'Models']].map(function(v){
          return '<button type="button" class="fbtn" data-view="' + v[0] + '" aria-pressed="' + (ST.view === v[0]) + '">' + v[1] + '</button>'; }).join('') + '</span>' +
        (ST.view === 'cams' ? '<span class="seg sm" role="group" aria-label="Show">' + [['problems', 'Needs attention'], ['all', 'All cameras']].map(function(v){
          return '<button type="button" class="fbtn" data-f="' + v[0] + '" aria-pressed="' + (ST.f === v[0] || (v[0] === 'problems' && /Offline|Degraded/.test(ST.f))) + '">' + v[1] + '</button>'; }).join('') + '</span>' : '') +
        (ST.view === 'zones' && ST.f === 'manual' ? '<button type="button" class="lnk" data-f="all">Show all zones</button>' : '') +
        '<span class="sp"></span>' + (ST.view !== 'models' ? '<span class="ihint">' + hint() + '</span>' +
        '<label class="wsrch"><input id="cv-q" type="search" placeholder="' + (ST.view === 'zones' ? 'Zone or camera' : 'Camera or zone') + '" aria-label="' + (ST.view === 'zones' ? 'Find a zone' : 'Find a camera') + '" autocomplete="off" value="' + R.esc(ST.q) + '"></label>' : '') + '</div>' +
      '<div class="iov-t" id="cv-body">' + body() + '</div>';
    if (ST.view === 'models') charts();
  }
  function hint(){ return ST.view === 'zones' ? '<b id="cv-n">' + zrows().length + '</b> zones' + (ST.f === 'manual' ? ' on manual capture' : ' · problems first') : '<b id="cv-n">' + filtered().length + '</b> cameras · silent first'; }
  /* never a dead end: say why it is empty and how to get back */
  function empty(what, none, how){
    var out = (ST.q ? ['<button type="button" class="lnk" data-clear="1">Clear search</button>'] : []).concat(how || []);
    return '<div class="iq-empty big"><b' + (ST.q || none ? ' class="none"' : '') + '>' + what + '</b>' + (ST.q ? '<span>Search looks at the camera ID, zone code and zone name.</span>' : '') + (out.length ? '<span>' + out.join(' · ') + '</span>' : '') + '</div>';
  }
  function body(){
    if (ST.view === 'zones') return zones();
    if (ST.view === 'models') return models();
    var L = filtered();
    if (!L.length){
      var all = ST.f !== 'all' ? ['<button type="button" class="lnk" data-f="all">Show all cameras</button>'] : [];
      if (ST.q) return empty('No ' + ({ problems:'camera needing attention', Offline:'offline camera', Degraded:'degraded camera', manual:'camera on manual capture' }[ST.f] || 'camera') + ' matches “' + R.esc(ST.q) + '”', true, all);
      if (ST.f === 'manual') return empty('No zone on manual capture', false, all);
      return empty(ST.f === 'Offline' ? 'No camera offline' : ST.f === 'Degraded' ? 'No camera degraded' : 'All cameras healthy', false, all);
    }
    return '<div class="icards vrcards" role="list">' + L.map(function(c){
      var z = zoneStats(zoneOf(c.zone)), t = ticketOf(c), off = c.status === 'Offline';
      var col = function(v, k, cls){ return '<span><b class="' + (cls || '') + '">' + v + '</b><em>' + k + '</em></span>'; };
      return '<button type="button" class="iqc vrc cvq c-' + SCK[c.status] + '" role="listitem" data-open="' + c.id + '">' +
        '<span class="vrc-top">' + cic() + '<span class="vrc-id"><b>' + c.id + '</b><span>' + R.esc(zoneOf(c.zone).name) + ' · ' + c.pos + '</span></span></span>' +
        '<span class="vrc-what"><span class="vrc-note" title="' + R.esc(c.why || 'Working normally') + '">' + R.esc(c.why || 'Working normally') + '</span>' +
          '<span class="vrc-meta"><span>' + ICLK + (off ? 'silent ' + c.silentMin + ' min' : 'last read ' + (c.lastMin ? c.lastMin + ' min ago' : 'now')) + '</span>' +
          '<span>' + IPIN + (z.manual ? '◐ manual capture' : z.off ? z.on + z.dg + ' of ' + z.Z.length + ' covering' : 'zone covered') + '</span></span></span>' +
        '<span class="cvst">' + col(c.uptime.toFixed(1) + '%', 'Uptime', c.uptime < 99 ? 'p2' : '') + col(c.acc.toFixed(1) + '%', 'Accuracy', c.acc < 98 ? 'p2' : '') + col(off ? 0 : c.readsH, 'Reads / h', off ? 'p1' : '') + '</span>' +
        (t ? '<span class="wtags"><span class="wt">Ticket ' + t.id + '</span></span>' : '') +
        '<span class="vrc-foot"><span><span class="vtag cchip c-' + SCK[c.status] + '">' + c.status + '</span></span><span class="go">Open <i>→</i></span></span></button>';
    }).join('') + '</div>';
  }
  function zrows(){
    return M.zones.filter(function(z){ return (ST.f !== 'manual' || CS.manual[z.id]) && zhit(z); }).map(function(z){ return { z:z, s:zoneStats(z) }; }).sort(function(a, b){ return (b.s.off + b.s.dg) - (a.s.off + a.s.dg) || a.s.cov - b.s.cov; });
  }
  function zones(){
    var rows = zrows(), allz = ST.f === 'manual' ? ['<button type="button" class="lnk" data-f="all">Show all zones</button>'] : [];
    if (!rows.length) return ST.q ? empty('No ' + (ST.f === 'manual' ? 'zone on manual capture' : 'zone') + ' matches “' + R.esc(ST.q) + '”', true, allz) : empty('No zone on manual capture', false, allz);
    return '<table class="tbl cvz"><thead><tr><th>Zone</th><th class="r">Cameras</th><th class="r">Online</th><th class="r">Degraded</th><th class="r">Offline</th><th>Coverage</th><th>Capture</th><th></th></tr></thead><tbody>' +
      rows.map(function(r){
        var s = r.s;
        return '<tr data-zone="' + r.z.id + '" tabindex="0" class="' + (s.off ? 'z-off' : s.dg ? 'z-dg' : 'clean') + '"><td><b>' + R.esc(r.z.name) + '</b></td><td class="m r">' + s.Z.length + '</td><td class="m r">' + s.on + '</td>' +
          '<td class="m r">' + (s.dg ? '<b class="p2">' + s.dg + '</b>' : '<span class="mute">0</span>') + '</td><td class="m r">' + (s.off ? '<b class="p1">' + s.off + '</b>' : '<span class="mute">0</span>') + '</td>' +
          '<td><span class="zacc"><i class="' + (s.off ? 'p1' : s.dg ? 'p2' : 'ok') + '" style="width:' + s.cov + '%"></i></span><span class="m">' + s.cov.toFixed(0) + '%</span></td>' +
          '<td>' + (s.manual ? '<span class="wt p2">◐ Manual</span>' : '<span class="wt ok">Automatic</span>') + '</td><td class="go">' + (s.off + s.dg ? '<span>' + (s.off + s.dg) + ' to check →</span>' : '') + '</td></tr>';
      }).join('') + '</tbody></table>';
  }
  function models(){
    var T = M.modelTrend, low = cams().filter(function(c){ return c.acc < 98 && c.status !== 'Offline'; });
    var byZ = {}; low.forEach(function(c){ (byZ[c.zone] = byZ[c.zone] || []).push(c); });
    var drift = M.alerts.filter(function(a){ return a.type === 'Vision model drift'; })[0];
    var reviews = window.VIS ? VIS.count() : (M.reviews || []).length;
    var card = function(k, name, ver, val, base, el, note){
      return '<div class="mcard"><div class="mh"><div><span class="lbl">' + name + '</span><b>' + ver + '</b><span class="ms">deployed ' + M.models.deployed + '</span></div>' +
        '<div class="mv ' + (val < base ? 'p2' : 'ok') + '"><b>' + val + '%</b><span>7 d · baseline ' + base + ' %</span></div></div><div class="mchart" id="' + el + '"></div><p class="anote">' + note + '</p>' +
        '<div class="aoth two"><button type="button" class="abtn" data-retrain="' + k + '">Schedule retraining…</button><a class="abtn" href="vision-review.html' + (k === 'dmg' ? '?kind=damage' : '') + '" style="text-decoration:none">Review queue →</a></div></div>';
    };
    return '<div class="mgrid">' +
      card('ocr', 'ID reading (OCR)', M.models.ocr, T.ocr[T.ocr.length - 1], T.ocrBase, 'ch-ocr', 'Reads at or above ' + M.models.autoAccept + ' % confidence are accepted automatically; lower ones go to Vision Review (' + reviews + ' waiting).') +
      card('dmg', 'Damage detection', M.models.dmg, T.dmg[T.dmg.length - 1], T.dmgBase, 'ch-dmg', 'Damage is never accepted automatically — an inspector confirms or rejects every detection; rejections are fed back to the model.') +
      '</div>' +
      '<section class="asec"><h4>Where accuracy is low · ' + low.length + ' cameras below 98 %</h4><div class="drift">' + Object.keys(byZ).sort(function(a, b){ return byZ[b].length - byZ[a].length; }).map(function(z){
        var L = byZ[z], avg = L.reduce(function(s, c){ return s + c.acc; }, 0) / L.length;
        return '<div><b>' + R.esc(zoneOf(z).name) + '</b><span>' + L.length + ' camera' + (L.length > 1 ? 's' : '') + ' · avg ' + avg.toFixed(1) + '%</span><span class="mute">' + R.esc(L.filter(function(c){ return c.why; }).map(function(c){ return c.why.split(' — ')[0]; }).filter(function(x, i, a){ return a.indexOf(x) === i; }).join(' · ') || 'within normal spread') + '</span>' +
          '<button type="button" class="lnk" data-zone="' + z + '">Cameras →</button></div>'; }).join('') + '</div>' +
        (drift ? '<p class="anote">' + drift.body.replace(/<[^>]+>/g, '') + ' · <a href="alerts.html?id=' + drift.id + '">open the drift alert →</a></p>' : '') + '</section>';
  }
  function charts(){
    var T = M.modelTrend;
    [['ch-ocr', T.ocr, T.ocrBase], ['ch-dmg', T.dmg, T.dmgBase]].forEach(function(x){
      var el = $(x[0]); if (!el) return;
      Charts.mk(el, function(){
        var c = Charts.cssv, lo = Math.floor(Math.min.apply(null, x[1].concat([x[2]])) - 1);
        /* 29 Oct 2026: the Dashboard look — theme area line with its 7 daily points, dashed grid, tooltip title · figure · detail */
        return Object.assign(Charts.base(), {
          grid:{ left:8, right:26, top:14, bottom:6, containLabel:true },   /* room for the last date label */
          tooltip:Object.assign(Charts.base().tooltip, { trigger:'axis', axisPointer:Charts.cross(), formatter:function(ps){
            var v = ps[0].value, d = +(v - x[2]).toFixed(1);
            return Charts.tip({ t:ps[0].axisValue, totalLabel:'Accuracy', total:v + '%', totalSub:(d >= 0 ? d + ' points above' : -d + ' points below') + ' the ' + x[2] + ' % baseline',
              notes:v < x[2] ? [{ t:'Below the baseline', warn:true }] : [] }); } }),
          xAxis:Object.assign(Charts.axis(), { type:'category', data:T.days, boundaryGap:false, axisLabel:Charts.lbl({ fontSize:11.5, margin:12 }), splitLine:Object.assign({ show:true }, Charts.dash()) }),
          yAxis:Object.assign(Charts.axis(), { type:'value', min:lo, max:Math.ceil(Math.max.apply(null, x[1]) + .5), splitLine:Charts.dash(), axisLabel:Charts.lbl({ fontSize:11.5, formatter:'{value}%' }) }),
          series:[Object.assign(Charts.area({ dots:true }), { data:x[1],
            markLine:{ symbol:'none', silent:true, label:{ formatter:'baseline ' + x[2] + ' %', position:'insideEndTop', color:c('--ink-3'), fontSize:11.5, fontFamily:'Manrope, sans-serif' }, lineStyle:{ type:'dashed', color:c('--ink-3') }, data:[{ yAxis:x[2] }] } })]
        });
      });
    });
  }

  /* ── step 2 · one camera ────────────────────────────────────────── */
  function open(id){
    if (!C(id)) return back();
    ST.id = id; ST.mode = 'one';
    UI.hist('?id=' + id, 1);
    render(); window.scrollTo(0, 0);
  }
  function back(){
    if (UI.histBack()) return;   /* opened from the list: Back returns to it through history */
    ST.mode = 'list'; ST.id = null;
    UI.hist(listUrl());
    render();
  }
  function step(d){
    var L = filtered(), i = L.findIndex(function(c){ return c.id === ST.id; }), n = L[Math.max(0, Math.min(L.length - 1, i + d))];
    if (n && n.id !== ST.id) open(n.id);
  }
  function renderOne(){
    var c = C(ST.id), z = zoneOf(c.zone), zs = zoneStats(z), L = filtered(), pos = L.findIndex(function(x){ return x.id === c.id; });
    var mates = zs.Z.filter(function(x){ return x.id !== c.id && x.status !== 'Offline'; });
    var anyU = M.ulds.filter(function(u){ return u.zone === c.zone; })[0];
    var evs = (CS.log || []).filter(function(l){ return l.cam === c.id; }).slice().reverse();
    $('cvmain').innerHTML = '<header class="ihd vrh">' +
        '<button type="button" class="iback" data-nav="back" aria-label="All cameras" title="All cameras · Esc"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>' +
        cic('vrc-ic vrh-ic') + '<div class="ihd-m"><div class="ihd-1"><h2 id="h-cv" class="ihd-id">' + c.id + '</h2><span class="vtag cchip c-' + SCK[c.status] + '">' + c.status + '</span>' + (zs.manual ? '<span class="wt p2">◐ Zone on manual capture</span>' : '') + (ticketOf(c) ? '<span class="wt">Ticket ' + ticketOf(c).id + '</span>' : '') + '</div>' +
          '</div>' +
        '<div class="ihd-a">' + (pos >= 0 ? '<span class="ipager"><button type="button" data-nav="prev" aria-label="Previous camera" title="Previous · K"' + (pos > 0 ? '' : ' disabled') + '>‹</button>' +
            '<span>' + (pos + 1) + ' <i>of</i> ' + L.length + '</span>' +
            '<button type="button" data-nav="next" aria-label="Next camera" title="Next · J"' + (pos < L.length - 1 ? '' : ' disabled') + '>›</button></span>' : '') + '</div></header>' +
      '<div class="cvm-b"><div class="vr-strip vr-facts">' +
        '<div><span>Zone</span><b>' + R.esc(z.name) + '</b><em>' + c.pos + '</em></div>' +
        '<div><span>' + (c.status === 'Offline' ? 'Silent for' : 'Last read') + '</span><b class="' + (c.status === 'Offline' ? 'p1' : '') + '">' + (c.status === 'Offline' ? c.silentMin + ' min' : c.lastMin ? c.lastMin + ' min ago' : 'just now') + '</b><em>' + (c.status === 'Offline' ? 'no frames' : 'frames coming in') + '</em></div>' +
        '<div><span>Coverage</span><b class="' + (zs.off ? 'p1' : zs.dg ? 'p2' : 'ok') + '">' + (zs.on + zs.dg) + ' of ' + zs.Z.length + '</b><em>' + zs.cov.toFixed(0) + '% · ' + (zs.manual ? 'manual capture' : 'automatic') + '</em></div>' +
        '<div><span>Calibrated</span><b>' + c.calDays + ' days ago</b><em>' + (CS.cal[c.id] ? 'next ' + CS.cal[c.id] : 'normal cycle') + '</em></div></div>' +
        (c.why ? '<div class="iwhy c-' + SCK[c.status] + '"><div><span class="lbl">What is wrong</span><p><b>' + R.esc(c.why) + '</b>' + (c.alert ? ' — raised as <a href="alerts.html?id=' + c.alert + '">' + c.alert + '</a>' : '') + '.</p></div></div>' : '') +
        '<div class="cvtop"><figure class="cvframe' + (c.status === 'Offline' ? ' dead' : '') + '">' + (c.status === 'Offline' ? '<div class="nosig"><b>No signal</b><span>last frame ' + c.silentMin + ' min ago</span></div>' :
            R.still({ id:anyU ? anyU.id : 'AKE 00000 XX', pallet:anyU && anyU.cat === 'Pallet', conf:c.conf, cam:c.id, caption:c.lastMin ? c.lastMin + ' min ago' : 'now' })) + '<figcaption>' + c.id + ' · ' + R.esc(z.short) + ' · ' + (c.status === 'Offline' ? 'no frames' : 'latest frame') + '</figcaption></figure>' +
          '<div class="cvfig">' + [['Uptime 7 d', c.uptime.toFixed(2) + '%', c.uptime < 99 ? 'p2' : 'ok', 'target 99 %'], ['ID accuracy', c.acc.toFixed(1) + '%', c.acc < 98 ? 'p2' : 'ok', 'rolling 7 d · target 98 %'], ['Avg confidence', c.conf + '%', c.conf < 90 ? 'p2' : '', 'auto-accept at ' + M.models.autoAccept + ' %'], ['Reads / hour', c.status === 'Offline' ? '0' : c.readsH, c.status === 'Offline' ? 'p1' : '', 'normal ' + c.readsH]].map(function(f){
            return '<div><span>' + f[0] + '</span><b class="' + f[2] + '">' + f[1] + '</b><i>' + f[3] + '</i></div>'; }).join('') + '</div></div>' +
        '<section class="asec"><h4>Reads per hour · last 24 h</h4><div class="cvbars" id="ch-reads"></div></section>' +
        '<section class="asec"><h4>Coverage of ' + R.esc(z.name) + '</h4><div class="cvcov"><div class="covl"><b>' + (zs.on + zs.dg) + ' of ' + zs.Z.length + '</b> cameras working · ' + zs.cov.toFixed(0) + '%' + (zs.manual ? ' · <span class="p2">◐ manual capture on</span>' : '') + '</div>' +
          '<div class="covg">' + zs.Z.map(function(x){ return '<button type="button" class="cvdot s-' + x.status.toLowerCase() + (x.id === c.id ? ' me' : '') + '" data-open="' + x.id + '" title="' + x.id + ' · ' + x.status + '">' + x.id.split('-').pop() + '</button>'; }).join('') + '</div>' +
          '<p class="anote">' + (c.status === 'Offline' ? (mates.length ? 'Neighbours ' + mates.slice(0, 2).map(function(x){ return x.id; }).join(' and ') + ' still see most of this area at a wider angle; reads near ' + c.pos + ' may be missed.' : 'No other camera covers this zone — switch it to manual capture.') : 'This camera is part of the zone’s coverage.') + '</p></div></section>' +
        (evs.length ? '<section class="asec"><h4>What was done</h4><ol class="whist">' + evs.map(function(l){ return '<li><span class="t">' + R.ago((Date.now() - l.at) / 60000) + '</span><span class="x">' + R.esc(l.what) + '</span><span class="who">' + R.esc(l.who) + '</span></li>'; }).join('') + '</ol></section>' : '') +
      '</div>';
    $('cvside').innerHTML = side(c, zs);
    bars(c);
  }
  function bars(c){
    var el = $('ch-reads'); if (!el) return;
    var hrs = [], v = [], now = new Date();
    for (var i = 23; i >= 0; i--){
      var hh = (now.getHours() - i + 24) % 24; hrs.push(String(hh).padStart(2, '0'));
      var night = hh < 6 || hh > 21, base = c.readsH * (night ? .45 : 1) * (0.8 + ((i * 7 + c.id.length) % 5) / 10);
      v.push(c.status === 'Offline' && i === 0 ? 0 : Math.round(base));
    }
    Charts.mk(el, function(){
      var cv = Charts.cssv;
      /* 29 Oct 2026: the Dashboard bars — theme gradient, rounded tops, dashed grid; an hour with no frames stays red */
      return Object.assign(Charts.base(), { grid:{ left:4, right:8, top:10, bottom:4, containLabel:true }, tooltip:Object.assign(Charts.base().tooltip, { trigger:'axis', axisPointer:Charts.band(), formatter:function(ps){
          return Charts.tip({ t:ps[0].axisValue + ':00 hour', totalLabel:'Reads', total:R.num(ps[0].value), totalSub:'normal ' + R.num(c.readsH) + ' an hour', notes:ps[0].value === 0 ? [{ t:'No frames this hour', warn:true }] : [] }); } }),
        xAxis:Object.assign(Charts.axis(), { type:'category', data:hrs, axisLabel:Charts.lbl({ fontSize:11, hideOverlap:true }) }),
        yAxis:Object.assign(Charts.axis(), { type:'value', splitNumber:3, splitLine:Charts.dash(), axisLabel:Charts.lbl({ fontSize:11 }) }),
        series:[{ type:'bar', data:v.map(function(x){ return { value:x, itemStyle:{ color:x === 0 ? cv('--p1') : Charts.grad(), borderRadius:[4, 4, 0, 0] } }; }), barWidth:'58%', barMaxWidth:18 }] });
    });
  }
  function side(c, zs){
    var t = ticketOf(c), F = [];
    if (c.status === 'Offline'){
      F.push(zs.manual ? ['auto', 'Back to automatic capture…', 'the zone’s other cameras cover it again'] : ['manual', 'Switch ' + zoneOf(c.zone).short + ' to manual capture…', 'ramp staff record moves on mobile until it is back', 'danger']);
      if (!t) F.push(['ticket', 'Raise a field ticket…', 'send a technician — power, network or mount']);
      F.push(['restore', 'Mark restored…', 'frames are coming in again — closes the outage alert']);
    } else if (c.status === 'Degraded'){
      F.push(['cal', 'Schedule recalibration…', CS.cal[c.id] ? 'booked ' + CS.cal[c.id] : 'focus, exposure and the read area']);
      if (!t) F.push(['ticket', 'Raise a field ticket…', 'clean the lens or fit a hood']);
      F.push(['restore', 'Mark healthy…', 'reads are back above the target']);
    } else F.push(['cal', 'Schedule recalibration…', 'last calibrated ' + c.calDays + ' days ago']);
    var q = c.status === 'Offline' ? 'Is ' + R.esc(zoneOf(c.zone).short) + ' still covered?' : c.status === 'Degraded' ? 'Can its reads be trusted?' : 'Camera healthy';
    var rec = c.status === 'Offline' ? (zs.on + zs.dg > 1 ? 'Neighbouring cameras still see most of the zone. Raise a field ticket; switch the zone to manual capture only if moves are being missed.' : 'No other camera covers the zone — switch it to manual capture now, then raise a field ticket.') :
      c.status === 'Degraded' ? 'Low-confidence reads go to Vision Review, so nothing is lost — but schedule a recalibration or clean the lens before accuracy drops further.' : 'Nothing to fix. Recalibrate on the normal cycle.';
    return '<header><h2>Next step</h2><span class="whotag">' + c.status + '</span></header><div class="pbody cvd-b">' +
      '<div class="vq-q">' + q + '</div>' + R.steps(R.esc(rec)) +
      (t ? '<div class="aown"><span class="dot"></span><div><b>Ticket ' + t.id + '</b> · ' + R.esc(t.reason) + '<span>raised ' + R.ago((Date.now() - t.at) / 60000) + ' by ' + R.esc(t.by) + '</span></div></div>' : '') +
      '<section class="isec"><h4>Fix and close</h4><div class="afix">' + F.map(function(f, i){
        return R.prow(f[0], f[1], R.esc(f[2]), { rec:i === 0, danger:f[3] }); }).join('') + '</div></section>' +
      (c.alert ? '<section class="isec"><h4>Alert</h4><a class="abtn wgo2" href="alerts.html?id=' + c.alert + '" style="text-decoration:none">' + c.alert + ' · Camera / sensor outage →</a></section>' : '') +
      '<p class="anote">Every change is recorded with your name, the time and the reason.</p></div>';
  }

  /* ── fixing ─────────────────────────────────────────────────────── */
  function done(t, m){ M.save(); UI.toast(t, m); render(); }
  function act(x){
    var c = C(ST.id); if (!c) return;
    var zn = zoneOf(c.zone).short;
    if (x === 'manual') return UI.reason({ title:'Manual capture · ' + zn, sub:'Moves in this zone are recorded on mobile until the camera is back', from:'Automatic (cameras)', to:'Manual capture', danger:true,
      reasons:['Camera offline — moves would be missed', 'No other camera covers the zone', 'Planned maintenance'], confirm:'Switch to manual',
      onConfirm:function(r, n){ CS.manual[c.zone] = { at:Date.now(), by:ME, why:r }; log(c, 'Zone switched to manual capture · ' + r); done('Manual capture on', zn + ' · ramp staff are told to record moves on mobile'); } });
    if (x === 'auto') return UI.reason({ title:'Automatic capture · ' + zn, sub:'The zone’s cameras record moves again', from:'Manual capture', to:'Automatic',
      reasons:['Camera restored', 'Neighbouring cameras cover the area'], confirm:'Back to automatic',
      onConfirm:function(r){ delete CS.manual[c.zone]; log(c, 'Zone back to automatic capture · ' + r); done('Automatic capture', zn + ' · cameras record moves again'); } });
    if (x === 'ticket') return UI.reason({ title:'Field ticket · ' + c.id, sub:R.esc(zoneOf(c.zone).name) + ' · ' + c.pos, from:'No ticket', to:'Technician dispatched',
      reasons:c.status === 'Offline' ? ['Power to the camera', 'Network / switch port', 'Camera mount or cable'] : ['Clean the lens', 'Fit a sun hood', 'Add lighting at night'], confirm:'Raise ticket',
      onConfirm:function(r, n){ var id = 'FT-' + (4100 + CS.tickets.length); CS.tickets.push({ id:id, cam:c.id, reason:r + (n ? ' — ' + n : ''), by:ME, at:Date.now() }); log(c, 'Field ticket ' + id + ' · ' + r); done('Ticket raised', id + ' · System Support / CV Ops notified'); } });
    if (x === 'cal') return UI.reason({ title:'Recalibrate · ' + c.id, sub:'Focus, exposure and the read area are re-set by CV Ops', from:'Calibrated ' + c.calDays + ' days ago', to:'Recalibration booked',
      reasons:['Accuracy below target', 'Camera moved or re-mounted', 'Routine cycle'], confirm:'Book recalibration',
      onConfirm:function(r){ CS.cal[c.id] = 'tonight 02:00'; log(c, 'Recalibration booked for tonight 02:00 · ' + r); done('Recalibration booked', c.id + ' · tonight 02:00 (low traffic)'); } });
    if (x === 'restore') return UI.reason({ title:(c.status === 'Offline' ? 'Mark restored · ' : 'Mark healthy · ') + c.id, sub:c.status === 'Offline' ? 'Frames are coming in again' : 'Reads are back above the target', from:c.status, to:'Online',
      reasons:c.status === 'Offline' ? ['Power restored', 'Network fixed', 'Camera replaced'] : ['Lens cleaned', 'Recalibrated', 'Lighting fixed'], confirm:'Mark online',
      onConfirm:function(r, n){
        CS.restored[c.id] = { at:Date.now(), by:ME, why:r };
        CS.tickets.forEach(function(t){ if (t.cam === c.id) t.closed = Date.now(); });
        var a = c.alert && M.alerts.filter(function(y){ return y.id === c.alert; })[0];
        if (a){ M.alerts = M.alerts.filter(function(y){ return y !== a; }); (M.alertsClosed = M.alertsClosed || []).push({ a:a, how:'Resolved', disp:'Corrected · ' + r, note:n || '', by:ME, at:Date.now() }); }
        if (CS.manual[c.zone] && zoneStats(zoneOf(c.zone)).off === 0) delete CS.manual[c.zone];
        log(c, 'Marked online · ' + r);
        done('Camera online', c.id + (a ? ' · ' + a.id + ' resolved' : '') + ' · audit entry created.');
      } });
  }

  /* ── wiring ─────────────────────────────────────────────────────── */
  function render(){
    var one = ST.mode === 'one' && C(ST.id);
    if (ST.mode === 'one' && !one) ST.mode = 'list';
    $('ov').hidden = !!one; $('cv').hidden = !one;
    if (one) renderOne(); else renderOverview();
  }
  $('ov').addEventListener('click', function(e){
    var r = e.target.closest('[data-retrain]'); if (r){ var k = r.dataset.retrain;
      return UI.reason({ title:'Schedule retraining · ' + (k === 'ocr' ? M.models.ocr : M.models.dmg), sub:'CV Operations retrain on the reads people corrected in Vision Review, then test before deploying', from:'Deployed ' + M.models.deployed, to:'Retraining scheduled',
        reasons:['Accuracy below the baseline', 'Drift on night cameras', 'New ULD types or labels'], confirm:'Schedule',
        onConfirm:function(reason){ (CS.retrain = CS.retrain || {})[k] = { at:Date.now(), by:ME, why:reason }; M.save(); UI.toast('Retraining scheduled', (k === 'ocr' ? M.models.ocr : M.models.dmg) + ' · next window Sunday 01:00 · ' + reason); } }); }
    var t = e.target.closest('button[data-f]');
    if (t){ var k = t.dataset.f;
      /* tiles: coverage / manual → By zone · offline / degraded → cameras · accuracy → Models; a second click goes back to the default */
      if (t.closest('.iov-k')){ if (t.classList.contains('on')){ ST.view = 'cams'; ST.f = 'problems'; } else { ST.view = t.dataset.view || 'cams'; ST.f = k; } }
      else ST.f = k;
      UI.hist(listUrl()); return renderOverview(); }
    if (e.target.closest('[data-clear]')){ ST.q = ''; renderOverview(); return $('cv-q') && $('cv-q').focus(); }
    var v = e.target.closest('button[data-view]'); if (v){ ST.view = v.dataset.view; if (ST.view === 'cams' && !CF[ST.f]) ST.f = 'problems'; if (ST.view === 'zones' && ST.f !== 'manual') ST.f = 'all'; UI.hist(listUrl()); return renderOverview(); }
    var z = e.target.closest('[data-zone]'); if (z){ ST.view = 'cams'; ST.f = 'all'; ST.q = z.dataset.zone; UI.hist(listUrl()); return renderOverview(); }
    var o = e.target.closest('[data-open]'); if (o) open(o.dataset.open);
  });
  $('ov').addEventListener('input', function(e){ if (e.target.id === 'cv-q'){ ST.q = e.target.value; $('cv-body').innerHTML = body(); var h = document.querySelector('#ov .ihint'); if (h) h.innerHTML = hint(); } });   /* the field itself is not redrawn, so focus stays */
  $('cv').addEventListener('click', function(e){
    var nv = e.target.closest('[data-nav]'); if (nv) return nv.dataset.nav === 'back' ? back() : step(nv.dataset.nav === 'next' ? 1 : -1);
    var o = e.target.closest('[data-open]'); if (o) return open(o.dataset.open);
    var b = e.target.closest('[data-x]'); if (b && !b.disabled) act(b.dataset.x);
  });
  document.addEventListener('keydown', function(e){
    if (ST.mode !== 'one' || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey || $('modal')) return;
    if (e.key === 'Escape') return back();
    if (e.key === 'j' || e.key === 'k') step(e.key === 'j' ? 1 : -1);
  });

  /* deep links: ?id=CAM-… · ?zone=T2-BBA · ?view=models|zones · ?f=Offline|Degraded|manual|all */
  function preset(Q){
    ST.view = VIEWS[Q.get('view')] ? Q.get('view') : 'cams';
    ST.f = CF[Q.get('f')] ? Q.get('f') : ST.view === 'zones' ? 'all' : 'problems';
    if (ST.view === 'zones' && ST.f !== 'manual') ST.f = 'all';
  }
  preset(P);
  if (P.get('zone')){ ST.q = P.get('zone'); if (ST.f === 'problems') ST.f = 'all'; }
  var c0 = P.get('id') && C(P.get('id'));
  if (c0 && !filtered().some(function(c){ return c.id === c0.id; })) ST.f = 'all';   /* so ‹ › step through every camera */
  if (c0) open(c0.id); else render();
  /* browser Back / Forward inside the module */
  UI.onPop(function(Q){ if (Q.get('id') && C(Q.get('id'))) return open(Q.get('id')); back(); });   /* the list keeps its view, filter and search in memory */
})();
