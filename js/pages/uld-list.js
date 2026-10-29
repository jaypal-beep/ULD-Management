/* ULD Registry — "find any ULD, build a working set, act on it".
   Search first (OCR-tolerant), quick views, five common filters (+ more),
   a lean sortable table, a side inspector to peek, the ULD 360° to go deep.
   All state lives in the URL so Back from the 360° returns to the same list. */
(function(){
  var M = window.MOCK, U = M.ulds, IS = INV.IS, count = INV.count;
  var $ = function(id){ return document.getElementById(id); };
  var PAGE_N = 50;

  /* ── state (mirrors the URL) ───────────────────────────────────── */
  var F_MAIN = ['type', 'owner', 'zone', 'ops', 'serv'];
  var F_MORE = ['operator', 'custodian', 'maint', 'src', 'seen'];
  var ST = { q:'', view:'all', area:'ALL', f:{}, sort:'id', dir:1, page:0, sel:null, more:false, checked:{}, set:null };
  (function readURL(){
    var p = new URLSearchParams(location.search);
    ST.q = p.get('q') || ''; ST.view = p.get('v') || 'all';
    ST.view = ({ available:'unassigned', transit:'flight', unserv:'repair' })[ST.view] || ST.view;     /* links from before the tab redesign */ ST.area = p.get('a') || 'ALL';
    ST.sort = p.get('s') || 'id'; ST.dir = p.get('d') === '-1' ? -1 : 1; ST.page = +(p.get('p') || 0);
    F_MAIN.concat(F_MORE).forEach(function(k){ if (p.get(k)) ST.f[k] = p.get(k); });
    ST.more = F_MORE.some(function(k){ return ST.f[k]; });
    if (p.get('set')){ try { ST.set = JSON.parse(sessionStorage.getItem('uld.handoff')); } catch (e){} }
  })();
  function writeURL(){
    var p = new URLSearchParams();
    if (ST.q) p.set('q', ST.q); if (ST.view !== 'all') p.set('v', ST.view); if (ST.area !== 'ALL') p.set('a', ST.area);
    if (ST.sort !== 'id') p.set('s', ST.sort); if (ST.dir < 0) p.set('d', '-1'); if (ST.page) p.set('p', ST.page);
    Object.keys(ST.f).forEach(function(k){ if (ST.f[k]) p.set(k, ST.f[k]); });
    if (ST.set) p.set('set', '1');
    var qs = p.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
    try { sessionStorage.setItem('uld.listq', qs); } catch (e){}      /* the 360° "Back" returns here */
  }

  /* ── search: OCR-tolerant (O/0, I/L/1, B/8, S/5, Z/2) ─────────────── */
  function norm(s){ return String(s || '').toUpperCase().replace(/\s+/g, ''); }
  function ocr(s){ return norm(s).replace(/O/g, '0').replace(/[IL]/g, '1').replace(/B/g, '8').replace(/S/g, '5').replace(/Z/g, '2'); }
  var FULL_ID = /^[A-Z]{3}\d{4,5}[A-Z0-9]{2}$/;
  /* ID (OCR-tolerant), flight, or the zone / owner by name ("bay 4", "emirates").
     Names match from the start of a word, so "AKE" never finds "Make-up". */
  function byWord(name, q){ var w = String(name || '').toUpperCase().split(/[^A-Z0-9]+/); q = q.replace(/[^A-Z0-9]/g, ''); if (!q) return false; for (var i = 0; i < w.length; i++) if (w.slice(i).join('').indexOf(q) === 0) return true; return false; }
  function matchQ(u){
    if (!ST.q) return true;
    var q = norm(ST.q), z = M.zoneById[u.zone], o = M.ownerById[u.owner];
    return u.id.indexOf(q) >= 0 || ocr(u.id).indexOf(ocr(q)) >= 0 || (u.flight && norm(u.flight) === q) ||
      (u.zone === 'FLT' ? q === 'INFLIGHT' : !!z && (byWord(z.name, q) || byWord(z.short, q))) || (q.length > 2 && !!o && byWord(o.name, q));
  }
  /* near misses for an unknown full ID: same type + owner, serial one character off */
  function similar(q){
    var t = q.slice(0, 3), o = q.slice(-2), s = q.slice(3, -2);
    return U.filter(function(u){
      if (u.type !== t || u.owner !== o) return false;
      var us = u.id.slice(3, -2); if (us.length !== s.length) return false;
      var d = 0; for (var i = 0; i < s.length; i++) if (us[i] !== s[i]) d++;
      return d === 1;
    }).slice(0, 5);
  }

  /* ── tabs: the same groups as the dashboard Live inventory (INV.LIVE),
     plus two working views ────────────────────────────────────────── */
  var ACTION_FLAGS = ['Missing', 'Duplicate identity', 'Custody mismatch', 'Damage suspected', 'Misplaced'];
  function live(k){ var i = INV.LIVE.map(function(x){ return x.k; }).indexOf(k); return function(u){ return INV.liveOf(u) === i; }; }
  var VIEWS = [
    { k:'all', label:'All', fn:function(){ return true; } },
    { k:'assigned', label:'Assigned', fn:live('assigned') },
    { k:'unassigned', label:'Unassigned', fn:live('unassigned') },
    { k:'flight', label:'In flight', fn:live('flight') },
    { k:'missing', label:'Missing', fn:live('missing'), cls:'p2' },
    { k:'repair', label:'Under repair', fn:live('repair'), cls:'p1' },
    { k:'action', label:'Needs action', fn:function(u){ return u.flags.some(function(f){ return ACTION_FLAGS.indexOf(f) >= 0; }); }, cls:'p2' },
    { k:'dwell', label:'Idle > 48 h', fn:function(u){ return u.flags.indexOf('Dwell exceeded') >= 0; } }
  ];

  /* ── filters ─────────────────────────────────────────────────────── */
  var SEEN = [['h1', 'Last hour', 0, 60], ['h6', '1–6 h', 60, 360], ['h24', '6–24 h', 360, 1440], ['old', 'Over 24 h', 1440, 1e9]];
  var FILTERS = {
    owner:{ label:'Owner', opts:function(){ return M.owners.map(function(o){ return [o.code, o.code + ' · ' + o.name]; }); }, fn:function(u, v){ return u.owner === v; } },
    type:{ label:'Type', opts:function(){ return M.types.map(function(t){ return [t.code, t.code + ' · ' + t.name]; }); }, fn:function(u, v){ return u.type === v; } },
    zone:{ label:'Zone', opts:function(){ return M.zones.filter(function(z){ return ST.area === 'ALL' || z.t === ST.area; }).map(function(z){ return [z.id, z.short]; }).concat(ST.area === 'ALL' ? [['FLT', 'In flight']] : []); }, fn:function(u, v){ return u.zone === v; } },
    serv:{ label:'Condition', opts:function(){ return [['Serviceable', 'Serviceable'], ['Unserviceable', 'Unserviceable'], ['Quarantine', 'Quarantine']]; }, fn:function(u, v){ return u.serv === v; } },
    ops:{ label:'Status', opts:function(){ return ['Available', 'Assigned', 'Built-up', 'Loaded', 'In-flight', 'In-transit', 'Empty', 'Unknown'].map(function(x){ return [x, x]; }); }, fn:function(u, v){ return u.ops === v; } },
    operator:{ label:'Operator', opts:function(){ return M.owners.map(function(o){ return [o.code, o.code + ' · ' + o.name]; }); }, fn:function(u, v){ return u.operator === v; } },
    custodian:{ label:'Custodian', opts:function(){ return M.handlers.map(function(h){ return [h.code, h.code + ' · ' + h.name]; }).concat(M.owners.map(function(o){ return [o.code, o.code + ' (in flight)']; })); }, fn:function(u, v){ return u.custodian === v; } },
    maint:{ label:'Maintenance', opts:function(){ return ['None', 'Awaiting inspection', 'WO open', 'Under repair', 'Awaiting RTS'].map(function(x){ return [x, x]; }); }, fn:function(u, v){ return u.maint === v; } },
    src:{ label:'Last source', opts:function(){ return [['CAM', 'Camera'], ['RFID', 'RFID'], ['MOB', 'Mobile scan'], ['MAN', 'Manual']]; }, fn:function(u, v){ return u.src === v; } },
    seen:{ label:'Last seen', opts:function(){ return SEEN.map(function(s){ return [s[0], s[1]]; }); }, fn:function(u, v){ var s = SEEN.filter(function(x){ return x[0] === v; })[0]; return u.zone !== 'FLT' && u.lastSeenMin >= s[2] && u.lastSeenMin < s[3]; } }
  };
  function inArea(u){ if (ST.area === 'ALL') return true; var z = M.zoneById[u.zone]; return !!z && z.t === ST.area; }
  function base(){                                         /* everything except the quick view */
    var ids = ST.set ? ST.set.ids : null;
    return U.filter(function(u){
      if (ids && ids.indexOf(u.id) < 0) return false;
      if (!inArea(u) || !matchQ(u)) return false;
      for (var k in ST.f) if (ST.f[k] && !FILTERS[k].fn(u, ST.f[k])) return false;
      return true;
    });
  }
  function current(){ var v = VIEWS.filter(function(x){ return x.k === ST.view; })[0] || VIEWS[0]; return base().filter(v.fn); }

  /* ── sorting ─────────────────────────────────────────────────────── */
  var SERV_R = { Serviceable:0, Unserviceable:1, Quarantine:2 };
  var SORT = {
    id:function(u){ return u.id; }, type:function(u){ return u.type; }, owner:function(u){ return u.owner; },
    serv:function(u){ return SERV_R[u.serv]; }, ops:function(u){ return (u.serv === 'Serviceable' ? 'b' : 'a') + u.ops; }, zone:function(u){ return u.zone === 'FLT' ? '~' : R.zoneName(u.zone); },
    seen:function(u){ return u.lastSeenMin; }, dwell:function(u){ return u.dwellH; }
  };
  function sorted(L){
    var f = SORT[ST.sort] || SORT.id, air = ST.sort === 'seen' || ST.sort === 'dwell';
    return L.slice().sort(function(a, b){
      if (air && (a.zone === 'FLT') !== (b.zone === 'FLT')) return a.zone === 'FLT' ? 1 : -1;     /* airborne always last */
      var x = f(a), y = f(b); return (x < y ? -1 : x > y ? 1 : 0) * ST.dir || (a.id < b.id ? -1 : 1);
    });
  }

  /* ── render ──────────────────────────────────────────────────────── */
  function render(){
    writeURL();
    var B = base();
    if (!VIEWS.some(function(v){ return v.k === ST.view; })) ST.view = 'all';
    $('views').innerHTML = VIEWS.map(function(v){
      var n = count(B, v.fn), on = v.k === ST.view;
      return '<button type="button" role="tab" class="rtab' + (on ? ' on' : '') + (v.cls && n ? ' ' + v.cls : '') + '" data-view="' + v.k + '" aria-selected="' + on + '">' + v.label + '<span class="n">' + R.num(n) + '</span></button>';
    }).join('');
    renderFilters(); renderChips();
    var L = sorted(current()), pages = Math.max(1, Math.ceil(L.length / PAGE_N));
    if (ST.page >= pages){ ST.page = pages - 1; writeURL(); }
    $('reg-hint').textContent = (L.length === U.length ? R.num(U.length) : R.num(L.length) + ' of ' + R.num(U.length)) + ' ULDs';
    renderTable(L.slice(ST.page * PAGE_N, ST.page * PAGE_N + PAGE_N), L);
    renderPager(L.length, pages);
    renderBulk();
    if (ST.sel) renderInsp(); else $('insp').hidden = true;
    $('reg').classList.toggle('with-insp', !!ST.sel);
  }
  function areaName(){ return (M.terminals.filter(function(t){ return t.id === ST.area; })[0] || {}).name; }

  /* a compact dropdown; each option shows how many ULDs it would leave */
  function sel(k){
    var F = FILTERS[k], others = {}; Object.keys(ST.f).forEach(function(x){ if (x !== k) others[x] = ST.f[x]; });
    var vf = (VIEWS.filter(function(x){ return x.k === ST.view; })[0] || VIEWS[0]).fn, ids = ST.set ? ST.set.ids : null;
    var pool = U.filter(function(u){
      if (ids && ids.indexOf(u.id) < 0) return false;
      if (!inArea(u) || !matchQ(u) || !vf(u)) return false;
      for (var x in others) if (!FILTERS[x].fn(u, others[x])) return false;
      return true;
    });
    var opts = F.opts().map(function(o){ return { v:o[0], t:o[1], n:count(pool, function(u){ return F.fn(u, o[0]); }) }; })
      .filter(function(o){ return o.n || ST.f[k] === o.v; });
    return '<label class="rf' + (ST.f[k] ? ' on' : '') + '"><span class="sr">' + F.label + '</span><select data-f="' + k + '" aria-label="' + F.label + '">' +
      '<option value="">' + F.label + ': all</option>' +
      opts.map(function(o){ return '<option value="' + o.v + '"' + (ST.f[k] === o.v ? ' selected' : '') + '>' + R.esc(R.opsName(o.t)) + ' (' + o.n + ')</option>'; }).join('') + '</select></label>';
  }
  function renderFilters(){
    var n = Object.keys(ST.f).filter(function(k){ return ST.f[k]; }).length, nMore = F_MORE.filter(function(k){ return ST.f[k]; }).length;
    $('filters-bar').innerHTML = F_MAIN.map(sel).join('') + (ST.more ? F_MORE.map(sel).join('') : '') +
      '<button class="rmore" type="button" data-more="1" aria-expanded="' + ST.more + '">' + (ST.more ? '− Fewer filters' : '+ More filters' + (nMore ? ' · ' + nMore : '')) + '</button>' +
      (n || ST.q || ST.view !== 'all' || ST.set || ST.area !== 'ALL' ? '<button class="rclear" type="button" data-clear="1">Clear all</button>' : '');
  }
  function renderChips(){
    var C = [];
    if (ST.set) C.push('<span class="fchip from">From dashboard: ' + R.esc(ST.set.title) + ' · ' + ST.set.ids.length + '<button type="button" data-x="set" aria-label="Remove">×</button></span>');
    if (ST.area !== 'ALL') C.push('<span class="fchip">Area: ' + R.esc(areaName() || ST.area) + '<button type="button" data-x="area" aria-label="Remove">×</button></span>');
    if (ST.q) C.push('<span class="fchip">Search “' + R.esc(ST.q) + '”<button type="button" data-x="q" aria-label="Remove">×</button></span>');
    Object.keys(ST.f).forEach(function(k){
      if (!ST.f[k]) return;
      var o = FILTERS[k].opts().filter(function(x){ return x[0] === ST.f[k]; })[0];
      C.push('<span class="fchip">' + FILTERS[k].label + ': ' + R.esc(o ? o[1] : ST.f[k]) + '<button type="button" data-x="' + k + '" aria-label="Remove">×</button></span>');
    });
    $('chips').innerHTML = C.join('');
    $('chips').hidden = !C.length;
  }

  /* columns answer, in order: which unit · whose · where · what state · how
     fresh · how long idle. Condition, maintenance and flags show only when
     they are not normal, so exceptions stand out. */
  var COLS = [
    { k:'id', t:'ULD' }, { k:'owner', t:'Owner' }, { k:'zone', t:'Location' }, { k:'ops', t:'Status' },
    { k:'seen', t:'Last seen' }, { k:'dwell', t:'Dwell', r:true }
  ];
  /* sub-zone and slot under the zone ("Row C · C-07") */
  function slotTxt(u){ var p = M.placeOf ? M.placeOf(u) : {}; return p.sub ? p.sub.name + (p.slot ? ' · ' + p.slot : '') : ''; }
  function renderTable(rows, all){
    if (!all.length) return $('tblwrap').innerHTML = emptyState();
    var allOn = rows.length && rows.every(function(u){ return ST.checked[u.id]; });
    $('tblwrap').innerHTML = '<table class="tbl reg-tbl"><thead><tr><th class="ck"><input type="checkbox" data-all="1" aria-label="Select this page"' + (allOn ? ' checked' : '') + '></th>' +
      COLS.map(function(c){
        var on = ST.sort === c.k;
        return '<th' + (c.r ? ' class="r"' : '') + ' aria-sort="' + (on ? (ST.dir > 0 ? 'ascending' : 'descending') : 'none') + '"><button type="button" class="sortb' + (on ? ' on' : '') + '" data-sort="' + c.k + '">' + c.t + '<i>' + (on ? (ST.dir > 0 ? '↑' : '↓') : '↕') + '</i></button></th>';
      }).join('') + '</tr></thead><tbody>' +
      rows.map(function(u){
        var v = ULDACT.verdict(u), t = M.typeById[u.type] || {};
        var op = u.operator && u.operator !== u.owner, held = u.custodian && u.custodian !== u.owner && u.zone !== 'FLT';
        var extra = [];
        if (u.maint !== 'None') extra.push(R.esc(u.maint));
        if (u.flags.length) extra.push(u.flags.map(R.flag).join(' '));
        return '<tr data-id="' + u.id + '" class="' + (ST.sel === u.id ? 'sel' : '') + '" tabindex="-1">' +
          '<td class="ck"><input type="checkbox" data-ck="' + u.id + '" aria-label="Select ' + R.uldId(u.id) + '"' + (ST.checked[u.id] ? ' checked' : '') + '></td>' +
          '<td class="m">' + R.uldLink(u.id) + (v.ok || v.busy ? '' : '<span class="lockic" title="Not allocatable: ' + R.esc(v.why) + '">' + LOCK + '</span>') +
            '<span class="sub">' + u.type + ' · ' + R.esc(t.name || u.cat) + '</span></td>' +
          '<td><b class="ow">' + u.owner + '</b>' + (op || held ? '<span class="sub">' + (op ? 'operated by ' + u.operator : '') + (op && held ? ' · ' : '') + (held ? 'held by ' + u.custodian : '') + '</span>' : '') + '</td>' +
          '<td>' + (u.zone === 'FLT' ? 'In flight' : R.zoneName(u.zone)) + (u.flight || slotTxt(u) ? '<span class="sub">' + R.esc(slotTxt(u)) + (u.flight && slotTxt(u) ? ' · ' : '') + (u.flight ? '<span class="mono">' + (u.zone === 'FLT' ? '' : 'for ') + u.flight + (u.inbound ? ' · inbound' : '') + '</span>' : '') + '</span>' : '') + '</td>' +
          '<td><span class="ust">' + R.sb(u.ops, R.opsCls[u.ops]) + (u.serv !== 'Serviceable' ? ' ' + R.serv(u.serv) : '') + '</span>' + (extra.length ? '<span class="sub">' + extra.join(' · ') + '</span>' : '') + '</td>' +
          '<td class="m">' + (u.zone === 'FLT' ? '<span class="mute">at departure</span>' : R.ago(u.lastSeenMin)) + '<span class="sub">' + R.src(u.src, u.conf) + '</span></td>' +
          '<td class="m r">' + (u.ops === 'In-flight' ? '<span class="mute">—</span>' : R.dur(u.dwellH)) + '</td></tr>';
      }).join('') + '</tbody></table>';
  }
  var LOCK = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>';

  /* FR-006: an unknown or malformed ID is answered, not just "no results" */
  function emptyState(){
    var q = norm(ST.q);
    if (q && FULL_ID.test(q)){
      var sim = similar(q);
      return '<div class="nores"><h3>' + R.uldId(q) + ' is not in the registry</h3>' +
        '<p>Check the characters cameras often confuse (O/0, I/1, B/8, S/5).' + (sim.length ? ' Did you mean:' : '') + '</p>' +
        (sim.length ? '<div class="simlist">' + sim.map(function(u){ return R.uldLink(u.id) + '<span class="mute"> · ' + R.zoneName(u.zone) + ' · ' + u.serv + '</span>'; }).join('<br>') + '</div>' : '') +
        '<div class="acts"><button class="abtn prim" type="button" data-registerq="1">Register ' + R.uldId(q) + '…</button></div></div>';
    }
    if (q && !/^[A-Z0-9]+$/.test(q)) return '<div class="nores"><h3>Nothing matches “' + R.esc(ST.q) + '”</h3><p>Search by ULD ID (3 letters, 4–5 digits, 2 characters, e.g. AKE 12345 EK), flight, zone or owner name.</p><div class="acts"><button class="abtn" type="button" data-clear="1">Clear all filters</button></div></div>';
    return '<div class="nores"><h3>No ULDs match</h3><p>Try removing a filter or switching the quick view.</p><div class="acts"><button class="abtn" type="button" data-clear="1">Clear all filters</button></div></div>';
  }

  function renderPager(n, pages){
    if (n <= PAGE_N){ $('pager').innerHTML = '<span>' + R.num(n) + ' ULD' + (n === 1 ? '' : 's') + '</span>'; return; }
    var a = ST.page * PAGE_N + 1, b = Math.min(n, a + PAGE_N - 1);
    $('pager').innerHTML = '<span>' + a + '–' + b + ' of ' + R.num(n) + '</span><span class="sp"></span>' +
      '<button class="qnav" type="button" data-pg="-1" aria-label="Previous page"' + (ST.page ? '' : ' disabled') + '>‹</button>' +
      '<span class="mono">' + (ST.page + 1) + ' / ' + pages + '</span>' +
      '<button class="qnav" type="button" data-pg="1" aria-label="Next page"' + (ST.page < pages - 1 ? '' : ' disabled') + '>›</button>';
  }
  /* a real CSV download of the rows on screen (or the ticked ones) */
  function exportCsv(L, what){
    if (!L.length) return UI.toast('Export CSV', 'Nothing to export.');
    var H = ['ULD ID', 'Type', 'Owner', 'Operator', 'Held by', 'Serviceability', 'Operational', 'Maintenance', 'Location', 'Flight', 'Last seen (min ago)', 'Source', 'Dwell (h)', 'Flags'];
    var q = function(v){ v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var rows = L.map(function(u){ return [R.uldId(u.id), u.type, u.owner, u.operator, u.custodian, u.serv, u.ops, u.maint, R.zoneName(u.zone), u.flight || '', Math.round(u.lastSeenMin), u.src, Math.round(u.dwellH || 0), u.flags.join('; ')].map(q).join(','); });
    var blob = new Blob(['﻿' + H.join(',') + '\n' + rows.join('\n')], { type:'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'uld-registry-' + what + '-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 500);
    UI.toast('Exported', R.num(L.length) + ' ULDs (' + what + ') · ' + a.download);
  }
  function checkedList(){ return U.filter(function(u){ return ST.checked[u.id]; }); }
  function renderBulk(){
    var L = checkedList();
    $('bulk').hidden = !L.length;
    if (!L.length) return;
    $('bulk').innerHTML = '<b>' + L.length + ' selected</b><button class="abtn" type="button" data-bulk="export">Export CSV</button>' +
      '<button class="abtn" type="button" data-bulk="audit">Start zone audit</button><button class="abtn" type="button" data-bulk="insp">Raise inspection</button>' +
      '<span class="sp"></span><button class="kreset" type="button" data-bulk="none">Clear selection</button>';
  }

  /* ── inspector: peek without leaving the list ─────────────────────── */
  function renderInsp(){
    var u = U.filter(function(x){ return x.id === ST.sel; })[0];
    if (!u){ ST.sel = null; $('insp').hidden = true; return; }
    var v = ULDACT.verdict(u), t = M.typeById[u.type] || {}, f = u.flight && M.flightByNo[u.flight];
    var st = v.ok ? (v.warn ? 'warn' : 'ok') : v.busy ? 'busy' : 'no', icon = v.ok ? (v.warn ? '!' : '✓') : v.busy ? '↻' : LOCK;
    var prim = u.flags.indexOf('Damage suspected') >= 0 ? ['confirm', 'Confirm AI damage…'] : u.flags.indexOf('Missing') >= 0 ? ['move', 'Record sighting…'] :
      u.flags.indexOf('Misplaced') >= 0 ? ['correct', 'Correct location…'] : u.serv === 'Serviceable' ? ['inspect', 'Raise inspection…'] : null;
    var HN = {}; M.handlers.forEach(function(h){ HN[h.code] = h.name; });
    var on = function(c){ return (M.ownerById[c] || {}).name || c; };
    var E = M.eventsFor(u).slice(0, 4);
    var cell = function(v2, k){ return '<span class="iz"><b>' + v2 + '</b><em>' + k + '</em></span>'; };
    /* redesigned 27 Oct 2026, the flight and alert views' language: header with the type tile · the verdict as a
       tinted card · chips · a soft strip (where · last seen · flight) · facts as rows · recent activity as a dotted timeline */
    $('insp').hidden = false;
    $('insp').innerHTML =
      '<header class="ih"><span class="u-ty" aria-hidden="true">' + u.type + '</span><div><div class="iid">' + R.uldId(u.id) + '</div><div class="isub">' + R.esc(t.name || u.type) + '</div></div>' +
        '<button class="xbtn" type="button" data-close="1" aria-label="Close" title="Close · Esc"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></header>' +
      '<div class="ibody">' +
        '<div class="iverdict ' + st + '"><i class="vi">' + icon + '</i><div><b>' + (v.ok ? 'Allocatable' : v.busy ? 'In use' : 'Not allocatable') + '</b><span>' + R.esc(v.ok ? (v.warn || 'serviceable, free and nothing holding it') : v.why) + '</span></div></div>' +
        '<div class="ichips">' + R.serv(u.serv) + R.sb(u.ops === 'Unknown' ? 'Unknown (missing)' : u.ops, R.opsCls[u.ops]) + (u.maint !== 'None' ? R.sb(u.maint, R.maintCls[u.maint]) : '') + u.flags.map(R.flag).join('') + '</div>' +
        '<div class="istrip">' + cell(u.zone === 'FLT' ? 'In flight' : R.esc(R.zoneName(u.zone)), u.zone === 'FLT' ? 'Location' : 'Location · ' + R.dur(u.dwellH) + ' here') +
          cell(u.zone === 'FLT' ? 'at departure' : R.ago(u.lastSeenMin), 'Last seen · ' + R.src(u.src, u.conf)) +
          (f ? cell('<span class="mono">' + f.no + '</span>', (f.dir === 'D' ? 'departs in ' : 'arrives in ') + R.mins(f.t)) : '') + '</div>' +
        (slotTxt(u) ? '<section class="isec"><h4>Exact place</h4><dl class="idl"><div><dt>Slot</dt><dd>' + R.esc(slotTxt(u)) + '</dd></div><div><dt>Path</dt><dd>' + R.esc(M.locPath(u).slice(0, 3).join(' › ')) + '</dd></div></dl></section>' : '') +
        '<section class="isec"><h4>Who</h4><dl class="idl">' +
          '<div><dt>Owner</dt><dd><b class="mono">' + u.owner + '</b> ' + R.esc(on(u.owner)) + '</dd></div>' +
          (u.operator !== u.owner ? '<div><dt>Operator</dt><dd><b class="mono">' + u.operator + '</b> ' + R.esc(on(u.operator)) + '<i>flown under an agreement</i></dd></div>' : '') +
          '<div><dt>Held by</dt><dd><b class="mono">' + u.custodian + '</b> ' + R.esc(HN[u.custodian] || on(u.custodian)) + '</dd></div></dl></section>' +
        '<section class="isec"><h4>Recent activity</h4>' + (E.length ? '<ol class="itl">' + E.map(function(e){
          return '<li><i aria-hidden="true"></i><span class="x">' + R.esc(e.text) + '</span><span class="t">' + R.ago(e.min) + '</span></li>'; }).join('') + '</ol>' : '<p class="mute">No events yet.</p>') + '</section>' +
      '</div>' +
      '<div class="iacts"><a class="abtn prim" href="uld-detail.html?id=' + u.id + '">Open ULD 360° →</a>' +
        '<div class="irow">' + (prim ? '<button class="abtn" type="button" data-act="' + prim[0] + '">' + prim[1] + '</button>' : '') +
          (prim && prim[0] === 'move' ? '' : '<button class="abtn" type="button" data-act="move">Record manual move…</button>') + '</div></div>';
  }
  function act(name, u){
    var done = function(t, m){ render(); UI.toast(t, m); };
    ({ confirm:ULDACT.confirmDamage, move:ULDACT.manualMove, correct:ULDACT.correctLocation, inspect:ULDACT.raiseInspection })[name](u, done);
  }

  /* ── events ──────────────────────────────────────────────────────── */
  var qT = 0;
  $('rq').value = ST.q;
  $('rq').addEventListener('input', function(){ clearTimeout(qT); var v = this.value; qT = setTimeout(function(){ ST.q = v.trim(); ST.page = 0; render(); }, 150); });
  $('rq').addEventListener('keydown', function(e){
    if (e.key !== 'Enter') return;
    var q = norm(this.value), hit = U.filter(function(u){ return u.id === q || ocr(u.id) === ocr(q); });
    if (hit.length === 1){ clearTimeout(qT); ST.q = this.value.trim(); writeURL(); location.href = 'uld-detail.html?id=' + hit[0].id; }     /* exact ID → straight to its 360° */
  });
  $('filters-bar').addEventListener('change', function(e){
    var s = e.target.closest('select[data-f]'); if (!s) return;
    if (s.value) ST.f[s.dataset.f] = s.value; else delete ST.f[s.dataset.f];
    ST.page = 0; render();
  });
  document.addEventListener('click', function(e){
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.view){ ST.view = b.dataset.view; ST.page = 0; return render(); }
    if (b.dataset.more){ ST.more = !ST.more; return renderFilters(); }
    if (b.dataset.clear){ ST.f = {}; ST.q = ''; $('rq').value = ''; ST.view = 'all'; ST.area = 'ALL'; ST.set = null; ST.page = 0; return render(); }
    if (b.dataset.x){ var k = b.dataset.x; if (k === 'set') ST.set = null; else if (k === 'area') ST.area = 'ALL'; else if (k === 'q'){ ST.q = ''; $('rq').value = ''; } else delete ST.f[k]; ST.page = 0; return render(); }
    if (b.dataset.sort){ var c = b.dataset.sort; if (ST.sort === c) ST.dir = -ST.dir; else { ST.sort = c; ST.dir = c === 'seen' || c === 'dwell' ? -1 : 1; } ST.page = 0; return render(); }
    if (b.dataset.pg){ ST.page += +b.dataset.pg; render(); $('tblwrap').scrollTop = 0; return; }
    if (b.dataset.close){ ST.sel = null; return render(); }
    if (b.dataset.act){ return act(b.dataset.act, U.filter(function(x){ return x.id === ST.sel; })[0]); }
    if (b.dataset.registerq) return location.href = 'uld-register.html?id=' + encodeURIComponent(norm(ST.q));
    if (b.id === 'b-register') return location.href = 'uld-register.html';
    if (b.id === 'b-export') return exportCsv(current(), 'filtered');
    if (b.dataset.bulk){
      var L = checkedList();
      if (b.dataset.bulk === 'none'){ ST.checked = {}; return render(); }
      if (b.dataset.bulk === 'audit' && L.length){ var zc = {}; L.forEach(function(u){ if (u.zone !== 'FLT') zc[u.zone] = (zc[u.zone] || 0) + 1; }); var z = Object.keys(zc).sort(function(a, b){ return zc[b] - zc[a]; })[0];
        if (z) return location.href = 'audit-session.html?new=1&zone=' + z + '&why=' + encodeURIComponent('Spot check from the Registry · ' + L.length + ' selected'); }
      if (b.dataset.bulk === 'export') return exportCsv(L, 'selected');
      if (b.dataset.bulk === 'insp'){
        /* only serviceable units on the ground can be inspected on the ramp; the others are already in the workshop or flying */
        var ok = L.filter(function(u){ return u.serv === 'Serviceable' && u.zone !== 'FLT' && !u.inspReq; }), skip = L.length - ok.length;
        if (!ok.length) return UI.toast('Nothing to inspect', 'The selected units are already in the workshop, in flight or on the inspection worklist.');
        return UI.reason({ title:'Raise inspection · ' + ok.length + ' ULD' + (ok.length > 1 ? 's' : ''), sub:skip ? skip + ' selected unit' + (skip > 1 ? 's are' : ' is') + ' skipped (in the workshop, in flight or already requested)' : 'They join the inspector’s worklist',
          from:'No request', to:'Requested inspection', reasons:['Spot check', 'Owner asked for a check', 'Suspected damage reported by the ramp'], confirm:'Raise inspections',
          onConfirm:function(reason, note){
            ok.forEach(function(u){ u.inspReq = { why:reason + (note ? ' — ' + note : ''), by:'Master Admin', at:Date.now() }; if (u.maint === 'None') u.maint = 'Awaiting inspection'; ULDACT.audit(u, 'Inspection', 'none', 'Requested', reason, note); });
            ST.checked = {}; M.save(); render(); if (SHELL.badges) SHELL.badges();
            UI.toast('Inspections raised', ok.length + ' ULD' + (ok.length > 1 ? 's' : '') + ' on the inspector’s worklist' + (skip ? ' · ' + skip + ' skipped' : '') + ' · audit entries created.');
          } });
      }
      if (b.dataset.bulk === 'audit') return UI.toast('Start zone audit', 'Pick units on the ground to audit their zone.');
    }
  });
  $('tblwrap').addEventListener('change', function(e){
    var c = e.target;
    if (c.dataset.all){ var on = c.checked; Array.prototype.forEach.call($('tblwrap').querySelectorAll('[data-ck]'), function(x){ if (on) ST.checked[x.dataset.ck] = 1; else delete ST.checked[x.dataset.ck]; }); render(); }
    if (c.dataset.ck){ if (c.checked) ST.checked[c.dataset.ck] = 1; else delete ST.checked[c.dataset.ck]; render(); }
  });
  $('tblwrap').addEventListener('click', function(e){
    if (e.target.closest('a,input,button')) return;
    var tr = e.target.closest('tr[data-id]'); if (!tr) return;
    ST.sel = ST.sel === tr.dataset.id ? null : tr.dataset.id; render();
  });
  $('tblwrap').addEventListener('dblclick', function(e){
    var tr = e.target.closest('tr[data-id]'); if (tr) location.href = 'uld-detail.html?id=' + tr.dataset.id;
  });
  /* keyboard: J / K move the selection, Enter opens the 360°, Esc closes the inspector */
  document.addEventListener('keydown', function(e){
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey || document.getElementById('modal')) return;
    var rows = Array.prototype.map.call($('tblwrap').querySelectorAll('tr[data-id]'), function(r){ return r.dataset.id; });
    var i = rows.indexOf(ST.sel);
    if (e.key === 'j' || e.key === 'J' || e.key === 'ArrowDown'){ e.preventDefault(); ST.sel = rows[Math.min(rows.length - 1, i + 1)] || rows[0]; render(); }
    if (e.key === 'k' || e.key === 'K' || e.key === 'ArrowUp'){ e.preventDefault(); ST.sel = rows[Math.max(0, i - 1)] || rows[0]; render(); }
    if (e.key === 'Enter' && ST.sel) location.href = 'uld-detail.html?id=' + ST.sel;
    if (e.key === 'Escape' && ST.sel){ ST.sel = null; render(); }
  });

  render();
})();
