/* Locations & Zones — BOM › area › zone › sub-zone › slot, with what each
   zone is for, its capacity, which unit categories it accepts, the cameras
   that cover it and its geofences. Built on the setup-list engine; the area
   tabs stand in for the tree (the list is grouped by area, in area order).
   Sub-zones (rows, belts, bays, docks, racks, stands…) and their slots are
   kept on the zone and edited in the same panel. A geofence on a zone or a
   sub-zone says what entering and leaving does: nothing, an event in the
   unit's history, or the event plus a Wrong location alert. A zone can be
   closed only when it's empty. Capacity drives the "near / over capacity"
   states here and on the Dashboard. */
(function(){
  var M = window.MOCK;
  var KINDS = [['makeup', 'Baggage make-up'], ['breakdown', 'Breakdown'], ['staging', 'Staging'], ['storage', 'Storage'], ['gate', 'Gate'], ['buildup', 'Build-up'], ['apron', 'Apron stands'], ['workshop', 'Workshop'], ['quarantine', 'Quarantine']];
  var KN = {}; KINDS.forEach(function(k){ KN[k[0]] = k[1]; });
  var SUBK = ['Row', 'Belt', 'Bay', 'Lane', 'Dock', 'Rack', 'Stands', 'Bench', 'Cage', 'Dolly park', 'Restricted area'];
  var GACT = [['none', 'Nothing'], ['event', 'Record an event'], ['alert', 'Record an event and raise a Wrong location alert']];
  var GN = { none:'nothing', event:'event', alert:'event + alert' };
  function guess(z){ var n = z.name.toLowerCase(); return /make-up/.test(n) ? 'makeup' : /breakdown/.test(n) ? 'breakdown' : /staging/.test(n) ? 'staging' : /storage/.test(n) ? 'storage' : /gate/.test(n) ? 'gate' : /build-up/.test(n) ? 'buildup' : /apron/.test(n) ? 'apron' : /workshop/.test(n) ? 'workshop' : /quarantine/.test(n) ? 'quarantine' : 'storage'; }
  var TORD = {}; M.terminals.forEach(function(t, i){ TORD[t.id] = i; });
  var TN = function(id){ return (M.terminals.filter(function(t){ return t.id === id; })[0] || {}).name || id; };
  function rows(){ return M.zones.map(function(z){ if (!z.kind) z.kind = guess(z); if (!z.accepts) z.accepts = z.kind === 'makeup' || z.kind === 'breakdown' ? ['Container'] : ['Container', 'Pallet']; if (!z.subs) z.subs = []; return z; }); }
  var here = function(z){ return M.ulds.filter(function(u){ return u.zone === z.id; }); };
  var inSub = function(z, s){ return here(z).filter(function(u){ return M.placeOf(u).sub === s; }); };
  var cams = function(z){ var CS = M.camState || { restored:{} }; return (M.cams || []).filter(function(c){ return c.zone === z.id; }).map(function(c){ return CS.restored && CS.restored[c.id] ? 'Online' : c.status; }); };
  function fill(z){ var n = here(z).length; return { n:n, pct:z.cap ? n / z.cap : 0 }; }
  function state(z){ if (z.closed) return ['Closed', 'idle']; var f = fill(z); return f.pct > 1 ? ['Over capacity', 'p1'] : f.pct >= .9 ? ['Near capacity', 'p2'] : ['OK', 'ok']; }
  var slots = function(z){ return z.subs.reduce(function(a, s){ return a + (+s.n || 0); }, 0); };
  /* every geofence in the zone: [where, fence, sub | null] */
  function fences(z){ return [[z.name, M.fenceOf(z.id), null]].concat(z.subs.map(function(s){ return [s.name, M.fenceOf(z.id, s.id), s]; })).filter(function(f){ return f[1]; }); }
  function fenceKind(z){ var F = fences(z); return !F.length ? 'No geofence' : F.some(function(f){ return f[1].enter === 'alert' || f[1].leave === 'alert'; }) ? 'Raises alerts' : 'Records events'; }
  var gtxt = function(g){ return 'in: ' + GN[g.enter] + ' · out: ' + GN[g.leave]; };
  var AREA_CK = { T1:'review', T2:'custody', CARGO:'loc', APRON:'per', MRO:'approval' };

  /* geofence fields, shared by the zone form and the sub-zone form */
  var GEOF = [
    { k:'geo', label:'Geofence', type:'select', opts:function(){ return [['off', 'No geofence'], ['on', 'Geofence on']]; }, hint:'Crossings are seen by the cameras that cover it (tags or mobile scans where none do)' },
    { k:'gname', label:'Geofence name', ph:'e.g. Airside apron', hint:'Shown in the unit’s history and on the alert' },
    { k:'genter', label:'When a ULD enters', type:'select', opts:function(){ return GACT; } },
    { k:'gleave', label:'When a ULD leaves', type:'select', opts:function(){ return GACT; } }
  ];
  var gShow = function(k, v){ return !/^g(name|enter|leave)$/.test(k) || v.geo === 'on'; };
  var gVals = function(o){ var g = o.geo && o.geo.on !== false ? o.geo : null; return { geo:g ? 'on' : 'off', gname:(o.geo || {}).name || '', genter:(o.geo || {}).enter || 'event', gleave:(o.geo || {}).leave || 'event' }; };
  var gCheck = function(v, e){ if (v.geo === 'on' && v.genter === 'none' && v.gleave === 'none') e.genter = 'Choose what entering or leaving does'; if (v.geo === 'on' && !String(v.gname || '').trim()) e.gname = 'Give the geofence a name'; return e; };
  var gApply = function(o, v){ o.geo = v.geo === 'on' ? { name:v.gname.trim(), enter:v.genter, leave:v.gleave } : o.geo ? Object.assign(o.geo, { on:false }) : null; if (!o.geo) delete o.geo; };

  /* slots out of use: "C-07, C-08" → names that exist in the sub-zone */
  var offList = function(t){ return String(t || '').split(/[,;]+/).map(function(x){ return x.trim().toUpperCase(); }).filter(Boolean); };
  function subForm(z, s){
    var isNew = !s;
    var fields = [
      { k:'id', label:'Sub-zone code', req:true, fixed:true, ph:'e.g. E', hint:'Capitals and digits — painted on the floor or rack' },
      { k:'name', label:'Name', req:true, ph:'e.g. Row E' },
      { k:'kind', label:'Kind', type:'select', req:true, opts:function(){ return SUBK.map(function(k){ return [k, k]; }); } },
      { k:'n', label:'Slots', type:'number', unit:'positions', req:true, min:1, max:500 },
      { k:'pre', label:'Slot names start with', ph:'e.g. E-', hint:'For example E- gives E-01, E-02…' },
      { k:'st', label:'First stand', type:'number', min:1, max:999, hint:'Slots are named Stand 51 · 1, Stand 51 · 2…' },
      { k:'per', label:'Positions per stand', type:'number', min:1, max:12 },
      { k:'off', label:'Slots out of use', ph:'e.g. E-03, E-04', hint:'Never handed out — floor damage, a column, works' },
      { k:'cover', label:'Seen by', type:'select', opts:function(){ return [['cam', 'The zone’s cameras'], ['tags', 'Tags and mobile scans only — no camera here']]; } }
    ].concat(GEOF);
    return {
      isNew:isNew, fields:fields, confirm:isNew ? 'Add sub-zone' : 'Save changes', sub:isNew ? 'A row, belt, bay, dock, rack or run of stands' : 'Every change asks for a reason',
      reasons:['Layout changed', 'Correction', 'Slots re-marked on the floor', 'Agreed with operations'],
      title:function(){ return isNew ? 'New sub-zone in ' + R.esc(z.short) : R.esc(s.name) + ' · ' + R.esc(z.short); },
      values:function(){ return Object.assign({ id:s ? s.id : '', name:s ? s.name : '', kind:s ? s.kind : 'Row', n:s ? s.n : '', pre:s ? s.pre || '' : '', st:s && s.st || '', per:s && s.per || '', off:s ? (s.off || []).join(', ') : '', cover:s && s.cover === 'tags' ? 'tags' : 'cam' }, gVals(s || {})); },
      show:function(k, v){ if (k === 'pre') return v.kind !== 'Stands'; if (k === 'st' || k === 'per') return v.kind === 'Stands'; return gShow(k, v); },
      check:function(v){
        var e = {}, id = String(v.id || '').trim().toUpperCase();
        if (isNew){ if (!/^[A-Z0-9]{1,4}$/.test(id)) e.id = 'One to four capitals or digits'; else if (z.subs.some(function(x){ return x.id === id; })) e.id = id + ' already exists in ' + z.short; }
        if (v.kind === 'Stands' && !(+v.st > 0)) e.st = 'Enter the first stand number';
        if (v.kind === 'Stands' && !(+v.per > 0)) e.per = 'Enter the positions per stand';
        if (+v.n > 0 && !e.st && !e.per){
          var L = M.slotsOf({ n:+v.n, pre:v.kind === 'Stands' ? '' : v.pre, st:v.kind === 'Stands' ? +v.st : 0, per:+v.per }), U = s ? inSub(z, s) : [];
          var lost = U.filter(function(u){ return L.indexOf(u.slot) < 0; }); if (lost.length) e.n = lost.length + ' unit' + (lost.length === 1 ? ' is' : 's are') + ' in slots that would go (' + lost.slice(0, 3).map(function(u){ return u.slot; }).join(', ') + ') — move them first';
          var off = offList(v.off), bad = off.filter(function(x){ return L.indexOf(x) < 0; }), used = off.filter(function(x){ return U.some(function(u){ return u.slot === x; }); });
          if (bad.length) e.off = bad.slice(0, 3).join(', ') + ' isn’t a slot here'; else if (used.length) e.off = used.join(', ') + ' has a unit in it — move it first';
        }
        return gCheck(v, e);
      },
      apply:function(r, v){
        var o = s || { id:String(v.id).trim().toUpperCase() };
        o.name = v.name.trim(); o.kind = v.kind; o.n = +v.n;
        if (v.kind === 'Stands'){ o.st = +v.st; o.per = +v.per; o.pre = ''; } else { o.pre = v.pre.trim(); delete o.st; delete o.per; }
        o.off = offList(v.off); if (!o.off.length) delete o.off;
        if (v.cover === 'tags') o.cover = 'tags'; else delete o.cover;
        gApply(o, v);
        if (isNew) r.subs.push(o);
        return (isNew ? 'Added sub-zone ' : 'Changed sub-zone ') + o.name;
      }
    };
  }

  /* the slot map of a sub-zone: one cell per slot — taken, free or out of use */
  function slotMap(z, s){
    var U = {}; inSub(z, s).forEach(function(u){ U[u.slot] = u; });
    return '<div class="slmap" role="list">' + M.slotsOf(s).map(function(n){
      var u = U[n], off = (s.off || []).indexOf(n) >= 0;
      return u ? '<a role="listitem" class="sl on" href="../uld-detail.html?id=' + u.id + '" title="' + R.esc(n) + ' · ' + R.uldId(u.id) + '"></a>' : '<i role="listitem" class="sl' + (off ? ' off' : '') + '" title="' + R.esc(n) + (off ? ' · out of use' : ' · free') + '"></i>';
    }).join('') + '</div>';
  }
  function subsHtml(z){
    var sum = slots(z);
    return (z.subs.length ? '<ul class="szl">' + z.subs.map(function(s){
        var n = inSub(z, s).length, g = M.fenceOf(z.id, s.id);
        return '<li><div class="szh"><b>' + R.esc(s.name) + '</b><span class="mute">' + R.esc(s.kind) + ' · <span class="mono">' + n + ' / ' + s.n + '</span>' + ((s.off || []).length ? ' · ' + s.off.length + ' out of use' : '') + '</span>' +
            (g ? '<span class="gfc' + (g.enter === 'alert' || g.leave === 'alert' ? ' al' : '') + '" title="Geofence · ' + gtxt(g) + '">◎ ' + R.esc(g.name) + '</span>' : '') + (s.cover === 'tags' ? '<span class="gfc tg" title="No camera covers it">tags only</span>' : '') +
            '<span class="sp"></span><button class="lnk" type="button" data-a="sub:' + R.esc(s.id) + '">Edit</button>' + (n ? '' : '<button class="lnk dng" type="button" data-a="subdel:' + R.esc(s.id) + '">Remove</button>') + '</div>' +
          slotMap(z, s) + '</li>';
      }).join('') + '</ul>' : '<p class="mute szn">No sub-zones yet — units here are placed at zone level.</p>') +
      (z.subs.length && sum !== z.cap ? '<p class="szn ' + (sum < z.cap ? 'p2' : 'mute') + '">Slots add up to ' + sum + ' — the zone’s capacity is ' + z.cap + '.</p>' : '') +
      (z.closed ? '' : '<div class="spadd"><button class="abtn" type="button" data-a="subnew">+ Add sub-zone</button></div>');
  }

  SETUP.make({
    key:'locations', title:'Locations & Zones', noun:'zone', reg:'streg', det:'st-det', keep:['zones'],
    href:function(z){ return 'admin/locations.html?id=' + z.id; },
    hint:function(A){ var open = A.filter(function(z){ return !z.closed; }); return (M.airport ? M.airport.code + ' · ' : '') + M.terminals.length + ' areas · ' + open.length + ' zones · ' + open.reduce(function(a, z){ return a + z.subs.length; }, 0) + ' sub-zones · capacity ' + R.num(open.reduce(function(a, z){ return a + (+z.cap || 0); }, 0)) + ' units'; },
    rows:rows,
    order:function(a, b){ return (a.closed ? 1 : 0) - (b.closed ? 1 : 0) || TORD[a.t] - TORD[b.t] || a.name.localeCompare(b.name); },
    tabs:[['all', 'All zones', function(z){ return !z.closed; }]].concat(M.terminals.map(function(t){ return [t.id, t.name, function(z){ return !z.closed && z.t === t.id; }]; }))
      .concat([['geo', 'With a geofence', function(z){ return !z.closed && fences(z).length > 0; }], ['full', 'Near or over capacity', function(z){ return !z.closed && fill(z).pct >= .9; }, 'p1'], ['closed', 'Closed', function(z){ return !!z.closed; }]]),
    filters:[{ id:'kind', label:'Used for', get:function(z){ return z.kind; }, name:function(k){ return KN[k] || k; } },
      { id:'accepts', label:'Accepts', get:function(z){ return z.accepts; } },
      { id:'fence', label:'Geofence', get:fenceKind }],
    search:function(z){ return z.id + ' ' + z.name + ' ' + z.short + ' ' + TN(z.t) + ' ' + KN[z.kind] + ' ' + z.subs.map(function(s){ return s.name; }).join(' ') + ' ' + fences(z).map(function(f){ return f[1].name; }).join(' '); },
    placeholder:'Search zone, sub-zone, code or area',
    dim:function(z){ return z.closed; },
    cols:[
      { h:'Zone', cell:function(z){ return '<span class="lo"><i class="dot c-' + (AREA_CK[z.t] || 'other') + '"></i><b>' + R.esc(z.name) + '</b></span><span class="sub mono">' + z.id + '</span>'; } },
      { h:'Area', cell:function(z){ return R.esc(TN(z.t)) + '<span class="sub">' + R.esc(KN[z.kind] || '') + '</span>'; } },
      { h:'Units now', cell:function(z){ var f = fill(z), s = state(z);
        return '<span class="zfill"><span class="subar"><i class="' + (s[1] === 'ok' ? 'ok' : s[1]) + '" style="width:' + Math.min(100, f.pct * 100) + '%"></i></span><b class="mono">' + f.n + '</b><span class="mute"> / ' + z.cap + '</span></span>' +
          '<span class="sub">' + (z.subs.length ? z.subs.length + ' sub-zone' + (z.subs.length === 1 ? '' : 's') + ' · ' + slots(z) + ' slots' : 'no sub-zones') + '</span>'; } },
      { h:'Accepts', cls:'hide-sm', cell:function(z){ return z.accepts.map(function(a){ return '<span class="vtag cchip c-' + (a === 'Pallet' ? 'loc' : 'review') + '">' + a + 's</span>'; }).join(' '); } },
      { h:'Cameras', cls:'r hide-md', cell:function(z){ var C = cams(z), on = C.filter(function(x){ return x === 'Online'; }).length, off = C.filter(function(x){ return x === 'Offline'; }).length;
        return '<span class="mono">' + on + ' / ' + C.length + '</span>' + (off ? '<span class="sub p1">' + off + ' offline · manual capture</span>' : C.length - on ? '<span class="sub p2">' + (C.length - on) + ' degraded</span>' : ''); } },
      { h:'Geofence', cls:'hide-md', cell:function(z){ var F = fences(z); if (!F.length) return '<span class="mute">—</span>';
        return R.esc(F[0][1].name) + (F.length > 1 ? ' <span class="mute">+' + (F.length - 1) + '</span>' : '') + '<span class="sub' + (fenceKind(z) === 'Raises alerts' ? ' p2' : '') + '">' + (F[0][2] ? R.esc(F[0][2].name) + ' · ' : '') + gtxt(F[0][1]) + '</span>'; } },
      { h:'Status', cell:function(z){ var s = state(z); return R.sb(s[0], s[1]); } }
    ],
    view:{
      title:function(z){ return R.esc(z.name); },
      sub:function(z){ return '<span class="mono">' + z.id + '</span> · ' + R.esc(TN(z.t)) + ' · ' + R.esc(KN[z.kind] || ''); },
      tone:function(z){ var s = state(z); return s[1] === 'p1' ? 'no' : s[1] === 'p2' ? 'warn' : s[1] === 'ok' ? 'ok' : 'busy'; },
      chips:function(z){ var s = state(z); return '<span class="vtag cchip c-' + (AREA_CK[z.t] || 'other') + '">' + R.esc(TN(z.t)) + '</span>' + R.sb(s[0], s[1]) + (fences(z).length ? R.sb(fenceKind(z) === 'Raises alerts' ? 'Geofence · alerts' : 'Geofence', fenceKind(z) === 'Raises alerts' ? 'p2' : 'info') : ''); },
      verdict:function(z){ var f = fill(z), s = state(z);
        if (z.closed) return ['Closed', 'Units can’t be moved here; it doesn’t count in reconciliation'];
        return [f.n + ' of ' + z.cap + ' places used · ' + Math.round(f.pct * 100) + '%', s[1] === 'p1' ? 'Over capacity — move units out or raise the capacity' : s[1] === 'p2' ? 'Nearly full' : (z.cap - f.n) + ' free']; },
      sections:function(z){
        var H = here(z), C = cams(z), by = function(k){ var o = {}; H.forEach(function(u){ o[u[k]] = (o[u[k]] || 0) + 1; }); return o; }, sv = by('serv'), ow = by('owner');
        var dw = H.filter(function(u){ return u.flags.indexOf('Dwell exceeded') >= 0; }).length, F = fences(z);
        return [
          ['Details', [['Code', '<b class="mono">' + z.id + '</b>'], ['Path', R.esc([M.airport.code, TN(z.t), z.name].join(' › '))], ['Short name', R.esc(z.short)], ['Used for', R.esc(KN[z.kind] || '')], ['Capacity', z.cap + ' units'], ['Accepts', z.accepts.map(function(a){ return a + 's'; }).join(', ')]]],
          ['Sub-zones and slots', subsHtml(z)],
          ['Geofences', F.length ? '<ul class="sulist gfl">' + F.map(function(f){ var g = f[1];
              return '<li><span><b>' + R.esc(g.name) + '</b> · ' + R.esc(f[2] ? f[2].name : 'whole zone') + '</span><span class="mono' + (g.enter === 'alert' || g.leave === 'alert' ? ' p2' : '') + '">' + gtxt(g) + '</span></li>'; }).join('') + '</ul>' +
              '<p class="szn mute">Seen by ' + C.length + ' camera' + (C.length === 1 ? '' : 's') + ' covering the zone. An alert is the Wrong location alert — who gets it is set in <a href="alert-rules.html?q=Wrong%20location">Alert Rules</a>.</p>'
            : '<p class="mute szn">No geofence. Edit the zone or a sub-zone to add one.</p>'],
          ['Cameras', [['Covering', C.length + ' camera' + (C.length === 1 ? '' : 's')], ['Online', C.filter(function(x){ return x === 'Online'; }).length + ''], C.some(function(x){ return x !== 'Online'; }) ? ['Not online', '<b class="p1">' + C.filter(function(x){ return x !== 'Online'; }).length + '</b>', 'zone may fall back to manual capture'] : null]],
          H.length ? ['Here now', '<ul class="sulist">' + Object.keys(sv).map(function(k){ return '<li><span>' + k + '</span><b class="mono">' + sv[k] + '</b></li>'; }).join('') + (dw ? '<li><span class="p2">Idle past the dwell limit</span><b class="mono">' + dw + '</b></li>' : '') + '</ul>'] : null,
          H.length ? ['By owner', '<ul class="sulist">' + Object.keys(ow).sort(function(a, b){ return ow[b] - ow[a]; }).slice(0, 5).map(function(k){ return '<li><span>' + k + ' · ' + R.esc((M.ownerById[k] || {}).name || k) + '</span><b class="mono">' + ow[k] + '</b></li>'; }).join('') + '</ul>'] : null
        ].filter(Boolean);
      }
    },
    actions:function(z){
      var n = here(z).length, A = [];
      if (n) A.push({ k:'units', label:'Open ' + n + ' units in the Registry →', prim:true, href:'../uld-list.html?zone=' + z.id });
      if (!z.closed) A.push({ k:'audit', label:'Count this zone', href:'../audit-session.html?new=1&zone=' + z.id });
      if (!z.closed) A.push({ k:'close', label:'Close zone', danger:true, run:n ? function(){ UI.toast('Can’t close ' + z.short, n + ' units are still here — move them first'); } : null,
        reason:{ title:'Close ' + z.name, from:'Open', to:'Closed', reasons:['Construction or works', 'Area handed back', 'Merged into another zone'], go:function(r){ r.closed = true; }, what:'Closed' } });
      else A.push({ k:'open', label:'Reopen', prim:true, reason:{ title:'Reopen ' + z.name, from:'Closed', to:'Open', reasons:['Works finished', 'Closed by mistake'], go:function(r){ r.closed = false; }, what:'Reopened' } });
      /* buttons inside the Sub-zones section */
      (z.subs || []).forEach(function(s){
        A.push({ k:'sub:' + s.id, label:'Edit', hidden:true, form:subForm(z, s) });
        A.push({ k:'subdel:' + s.id, label:'Remove ' + s.name, hidden:true, danger:true, run:inSub(z, s).length ? function(){ UI.toast('Can’t remove ' + s.name, 'Units are still in its slots — move them first'); } : null,
          reason:{ title:'Remove ' + s.name + ' from ' + z.short, from:s.name + ' · ' + s.n + ' slots', to:'Removed', reasons:['Layout changed', 'Merged into another sub-zone', 'Created by mistake'], go:function(r){ r.subs = r.subs.filter(function(x){ return x !== s; }); }, what:'Removed sub-zone ' + s.name, toast:'Removed' } });
      });
      A.push({ k:'subnew', label:'Add sub-zone', hidden:true, form:subForm(z, null) });
      return A;
    },
    fields:[
      { k:'id', label:'Zone code', req:true, fixed:true, ph:'e.g. CT-STG2', hint:'Capitals, digits and a dash — printed on the floor signs' },
      { k:'name', label:'Name', req:true, ph:'e.g. Cargo ULD Storage 2' },
      { k:'short', label:'Short name', req:true, ph:'e.g. Cargo Store 2', hint:'Used on tiles and in tight spaces' },
      { k:'t', label:'Area', type:'select', req:true, opts:function(){ return M.terminals.map(function(t){ return [t.id, t.name]; }); } },
      { k:'kind', label:'Used for', type:'select', req:true, opts:function(){ return KINDS; } },
      { k:'cap', label:'Capacity', type:'number', unit:'units', req:true, min:1, max:1000 },
      { k:'accepts', label:'Accepts', type:'chips', req:true, opts:function(){ return [['Container', 'Containers'], ['Pallet', 'Pallets']]; } }
    ].concat(GEOF),
    show:gShow,
    blank:function(){ return { id:'', name:'', short:'', t:'CARGO', kind:'storage', cap:'', accepts:['Container', 'Pallet'], geo:'off', gname:'', genter:'event', gleave:'event' }; },
    values:function(z){ return Object.assign({ id:z.id, name:z.name, short:z.short, t:z.t, kind:z.kind, cap:z.cap, accepts:z.accepts.slice() }, gVals(z)); },
    check:function(v, z){
      var e = {}, id = String(v.id || '').trim().toUpperCase();
      if (!z){ if (!/^[A-Z0-9]{1,4}(-[A-Z0-9]{1,6})?$/.test(id)) e.id = 'Like CT-STG2 — capitals, digits, one dash'; else if (M.zones.some(function(x){ return x.id === id; })) e.id = id + ' already exists'; }
      if (z && +v.cap && +v.cap < here(z).length) e.cap = here(z).length + ' units are here now — capacity can’t be lower';
      return gCheck(v, e);
    },
    apply:function(z, v){
      if (!z){ z = { id:String(v.id).trim().toUpperCase(), cams:0, subs:[] }; M.zones.push(z); }
      z.name = v.name.trim(); z.short = v.short.trim(); z.t = v.t; z.kind = v.kind; z.cap = +v.cap; z.accepts = v.accepts.slice();
      gApply(z, v);
      return z;
    },
    reasons:['Correction', 'Layout changed', 'Capacity re-measured', 'Agreed with operations'],
    csv:[['Code', function(z){ return z.id; }], ['Name', function(z){ return z.name; }], ['Area', function(z){ return TN(z.t); }], ['Used for', function(z){ return KN[z.kind]; }], ['Capacity', function(z){ return z.cap; }],
      ['Units now', function(z){ return here(z).length; }], ['Sub-zones', function(z){ return z.subs.map(function(s){ return s.name + ' (' + s.n + ')'; }).join(' / '); }], ['Slots', slots],
      ['Accepts', function(z){ return z.accepts.join(' / '); }], ['Cameras', function(z){ return cams(z).length; }],
      ['Geofences', function(z){ return fences(z).map(function(f){ return f[1].name + ' (' + (f[2] ? f[2].name : 'zone') + ': ' + gtxt(f[1]) + ')'; }).join(' / '); }], ['Status', function(z){ return state(z)[0]; }]]
  });
})();
