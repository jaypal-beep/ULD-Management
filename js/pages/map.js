/* Live Map — seen through one of three lenses, the three pillars of the
   product: Tracking (where is it?), Inventory (is stock right?), Maintenance
   (what can't be used?). Normal is neutral grey; each lens spends colour on
   one question only. Priority (P1–P4, js/priority.js) belongs to exceptions
   and rides on markers and pins — never on a token's colour.
   See UX_Research_Live_Map.md. */
(function(){
  var M = window.MOCK, U = M.ulds;
  var $ = function(id){ return document.getElementById(id); };
  var svg = $('map'), pins = $('pins'), stage = $('stage'), maps = $('maps');

  var AREA_NAME = { ALL:'Airport', T1:'Terminal 1', T2:'Terminal 2', CARGO:'Cargo Complex', APRON:'Apron', MRO:'Workshop & Quarantine' };
  var AREA_SHORT = { ALL:'Airport', T1:'T1', T2:'T2', CARGO:'Cargo', APRON:'Apron', MRO:'MRO' };
  var ST = { area:'ALL', zone:null, uld:null, lens:store.get('uld.lens') || 'tracking', brush:null, hl:null,
    layers:{ cams:true, flows:true, alerts:true, labels:true } };
  var VB = M.areaGeo.ALL.slice(), BOX = M.areaGeo.ALL.slice();

  /* ── indexes ────────────────────────────────────────────────────── */
  var byZone = {}, uldById = {}, camsByZone = {};
  M.zones.forEach(function(z){ byZone[z.id] = []; camsByZone[z.id] = []; });
  U.forEach(function(u){ uldById[u.id] = u; if (byZone[u.zone]) byZone[u.zone].push(u); });
  M.camList.forEach(function(c){ camsByZone[c.zone].push(c); });

  /* every exception, prioritised by the shared engine (js/priority.js) */
  var EXC = PRI.exceptions().filter(function(x){ return x.lens !== 'admin' && x.zone && x.zone !== 'FLT'; });
  var excByZone = {}, excByUld = {};
  EXC.forEach(function(x){
    (excByZone[x.zone] = excByZone[x.zone] || []).push(x);
    if (x.uld) (excByUld[x.uld] = excByUld[x.uld] || []).push(x);
  });
  var P_ORDER = { p1:0, p2:1, p3:2, p4:3 };
  function byPri(a, b){ return P_ORDER[a.p] - P_ORDER[b.p] || a.breachIn - b.breachIn; }

  var IS = {
    missing:function(u){ return u.flags.indexOf('Missing') >= 0; },
    misplaced:function(u){ return u.flags.indexOf('Misplaced') >= 0; },
    bad:function(u){ return u.serv === 'Unserviceable' || u.serv === 'Quarantine'; },
    repair:function(u){ return u.serv === 'Unserviceable' && (u.maint === 'Under repair' || u.maint === 'Awaiting RTS'); },
    breach:function(u){ return u.serv === 'Serviceable' && u.ops === 'Available' && u.dwellH >= 48 && !IS.missing(u); }
  };
  function count(list, fn){ var n = 0; for (var i = 0; i < list.length; i++) if (fn(list[i])) n++; return n; }

  /* ── lenses: one question, one colour channel (UX_Research_Live_Map.md §3–4)
     Normal is neutral grey; colour is spent only on what the lens is about.
     Priority (P1–P4) is never a token colour — it rides on markers and pins. */
  var LENS = {
    tracking:{ label:'Tracking', q:'Where is every ULD — is anything lost or out of place?',
      items:[['Located · normal', '--tk-neutral'], ['Misplaced', '--tk-neutral', 'arrow'], ['Missing · ghost at last-seen spot', 'ghost'], ['Camera blind spot', 'gap']],
      zoneNote:'No zone shading — hatched where no camera can see',
      color:function(){ return '--tk-neutral'; },
      glyph:function(u){ return IS.misplaced(u) ? 'arrow' : null; },
      /* zone label: the number this lens is about (short at airport zoom) */
      zlabel:function(s, full){ return full && s.exc ? s.n + ' · ' + s.exc + ' to check' : String(s.n); },
      layers:{ cams:true, flows:true } },
    inventory:{ label:'Inventory', q:'Is stock right, and where is free capacity?',
      items:[['Available to allocate', '--tk-avail'], ['In use · assigned, built-up, loaded', '--tk-inuse'], ['Out of service', '--tk-oos', 'x']],
      zoneNote:'Zone shade = how full (light → dark teal)',
      color:function(u){ return IS.bad(u) ? '--tk-oos' : u.ops === 'Available' ? '--tk-avail' : '--tk-inuse'; },
      glyph:function(u){ return IS.bad(u) ? 'x' : null; },
      zlabel:function(s, full){ return (full ? s.n + '/' + s.cap + ' · ' : '') + Math.round(s.occ * 100) + '%'; },
      layers:{ cams:false, flows:false } },
    maintenance:{ label:'Maintenance', q:'What can’t be used, and is repair on time?',
      items:[['Serviceable · normal', '--tk-neutral'], ['AI damage suspected', '--gap', 'star'], ['Unserviceable', '--p1', 'x'], ['Quarantine', '--p1', 'lock'], ['In repair / awaiting RTS', '--p3', 'wrench']],
      zoneNote:'No zone shading — counts out of service per zone',
      color:function(u){
        if (u.serv === 'Damage suspected') return '--gap';
        if (u.serv === 'Quarantine') return '--p1';
        if (IS.repair(u)) return '--p3';
        if (u.serv === 'Unserviceable') return '--p1';
        return '--tk-neutral'; },
      glyph:function(u){
        if (u.serv === 'Damage suspected') return 'star';
        if (u.serv === 'Quarantine') return 'lock';
        if (IS.repair(u)) return 'wrench';
        if (u.serv === 'Unserviceable') return 'x';
        return null; },
      zlabel:function(s, full){ return s.bad ? s.bad + (full ? ' out of service' : ' U/S') : (full ? 'all serviceable' : '—'); },
      layers:{ cams:false, flows:false } }
  };
  function tokColorVar(u){ return LENS[ST.lens].color(u); }
  function tokColor(u){ return 'var(' + tokColorVar(u) + ')'; }
  /* glyphs, drawn about the token centre (never colour alone — WCAG 1.4.1) */
  var GLYPH = {
    x:'M-1.7-1.7L1.7 1.7M1.7-1.7L-1.7 1.7',
    lock:'M-1.6-.1h3.2v2.3h-3.2zM-1-.1v-.9a1 1 0 0 1 2 0v.9',
    star:'M0-2.4L.6-.6L2.4 0L.6.6L0 2.4L-.6.6L-2.4 0L-.6-.6Z',
    wrench:'M-1.9 1.9L.3-.3M.3-.3A1.3 1.3 0 1 0 1.9-1.9',
    arrow:'M-1.9 0H1.6M.4-1.3L1.8 0L.4 1.3'
  };
  var LIGHT_FILL = { '--tk-neutral':1, '--tk-oos':1 };

  function zoneStats(id){
    var L = byZone[id], z = M.zoneById[id], cams = camsByZone[id];
    var avail = L.filter(function(u){ return u.serv === 'Serviceable' && u.ops === 'Available'; });
    var ex = (excByZone[id] || []).filter(function(x){ return x.lens === ST.lens && x.p !== 'p4'; });
    return {
      n:L.length, cap:z.cap, occ:L.length / z.cap,
      bad:count(L, IS.bad), susp:count(L, function(u){ return u.serv === 'Damage suspected'; }),
      breach:count(L, IS.breach), missing:count(L, IS.missing), misplaced:count(L, IS.misplaced),
      avail:avail.length, serviceable:count(L, function(u){ return u.serv === 'Serviceable'; }),
      camOn:count(cams, function(c){ return c.s === 'online'; }), camDeg:count(cams, function(c){ return c.s === 'degraded'; }),
      camOff:count(cams, function(c){ return c.s === 'offline'; }), cams:cams.length,
      exc:ex.length, allExc:(excByZone[id] || []).length
    };
  }
  /* zone shade: only the Inventory lens shades zones (a sequential teal ramp) */
  function zoneWash(id){
    if (ST.lens !== 'inventory') return { c:'--tk-neutral', o:0 };
    var s = zoneStats(id);
    return { c:'--tk-avail', o:.05 + Math.min(s.occ, 1) * .4, s:s };
  }

  /* ── build the plan once ────────────────────────────────────────── */
  function r(a, cls, extra){ return '<rect class="' + cls + '" x="' + a[0] + '" y="' + a[1] + '" width="' + a[2] + '" height="' + a[3] + '"' + (extra || '') + '/>'; }
  function buildBase(){
    var P = M.plan, h = [];
    h.push('<defs>' +
      '<pattern id="mown" width="80" height="80" patternUnits="userSpaceOnUse"><rect width="80" height="80" style="fill:var(--m-grass)"/><rect width="40" height="80" style="fill:var(--m-grass-2)"/></pattern>' +
      '<pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" style="fill:var(--ink-3)" fill-opacity=".06"/><rect width="2.2" height="8" style="fill:var(--ink-3)" fill-opacity=".45"/></pattern>' +
      '<marker id="arw" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:var(--ink-2)"/></marker>' +
      '</defs>');
    h.push('<rect class="grass" x="-3000" y="-3000" width="7600" height="7000"/>');
    /* runway with centreline, piano keys and designators */
    var R0 = P.runway;
    h.push(r(R0, 'rwy', ' rx="3"'));
    h.push('<line class="rwy-cl" x1="' + (R0[0] + 90) + '" y1="' + (R0[1] + R0[3] / 2) + '" x2="' + (R0[0] + R0[2] - 90) + '" y2="' + (R0[1] + R0[3] / 2) + '"/>');
    for (var k = 0; k < 6; k++){
      h.push(r([R0[0] + 10, R0[1] + 5 + k * 6.6, 34, 3.4], 'rwy-th'));
      h.push(r([R0[0] + R0[2] - 44, R0[1] + 5 + k * 6.6, 34, 3.4], 'rwy-th'));
    }
    h.push('<text class="stand-n" x="' + (R0[0] + 60) + '" y="' + (R0[1] + 31) + '" font-size="18">09</text>');
    h.push('<text class="stand-n" x="' + (R0[0] + R0[2] - 84) + '" y="' + (R0[1] + 31) + '" font-size="18">27</text>');
    /* taxiway + links */
    h.push(r(P.taxiway, 'twy'));
    h.push('<line class="twy-cl" x1="' + P.taxiway[0] + '" y1="' + (P.taxiway[1] + 11) + '" x2="' + (P.taxiway[0] + P.taxiway[2]) + '" y2="' + (P.taxiway[1] + 11) + '"/>');
    P.links.forEach(function(l){ h.push(r(l, 'twy')); });
    /* paved surfaces */
    h.push(r(P.apron, 'apron', ' rx="10"'));
    P.yards.forEach(function(y){ h.push(r(y, 'yard', ' rx="6"')); });
    P.roads.forEach(function(y){ h.push(r(y, 'road', ' rx="3"')); });
    /* stands */
    P.stands.forEach(function(s){
      h.push('<rect class="stand" x="' + (s.x - 16) + '" y="' + s.y + '" width="32" height="54" rx="3"/>' +
        '<line class="stand" x1="' + s.x + '" y1="' + (s.y + 54) + '" x2="' + s.x + '" y2="' + (s.y + 84) + '"/>' +
        '<text class="stand-n" x="' + s.x + '" y="' + (s.y + 15) + '" font-size="10" text-anchor="middle">' + s.n + '</text>');
    });
    /* buildings */
    P.bldgs.forEach(function(b){
      h.push(r(b.r, 'bldg' + (b.pier ? ' pier' : ''), ' rx="4"'));
      if (b.roof) h.push(r(b.roof, 'roof', ' rx="3"'));
      if (!b.pier) h.push('<text class="bname" x="' + (b.r[0] + 10) + '" y="' + (b.r[1] + b.r[3] - 8) + '" font-size="11">' + b.n + '</text>');
    });
    return h.join('');
  }
  function buildZones(){
    return '<g class="zones">' + M.zones.map(function(z){
      var g = M.zoneGeo[z.id];
      return '<g class="zn" data-z="' + z.id + '">' + r(g, 'zfill', ' rx="7"') +
        (zoneStats(z.id).camOff ? r(g, 'gapr', ' rx="7"') : '') + r(g, 'zedge', ' rx="7"') + '</g>';
    }).join('') + '</g>';
  }
  /* ── ULDs on their real positions ─────────────────────────────────
     Each zone's units take the zone's physical positions (data/map.js).
     Storage-like zones fill in a scattered order, as stock really sits;
     dolly trains fill stand by stand. */
  var FP = M.footprint, LOADED = /Assigned|Built-up|Loaded/;
  function hash(s){ var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
  var SLOT_OF = {};                       /* zone → [{slot, uld|null}] */
  M.zones.forEach(function(z){
    var lay = M.layout[z.id], slots = lay.slots.map(function(s, i){ return { s:s, i:i }; });
    if (z.id.indexOf('APR') === 0){
      var stands = {}; slots.forEach(function(o){ (stands[o.s.stand] = stands[o.s.stand] || []).push(o); });
      slots = Object.keys(stands).sort(function(a, b){ return hash(z.id + a) - hash(z.id + b); })
        .reduce(function(acc, k){ return acc.concat(stands[k]); }, []);
    } else if (z.id.indexOf('CG-') !== 0){
      slots.sort(function(a, b){ return hash(z.id + a.i) - hash(z.id + b.i); });
    }
    var L = byZone[z.id].slice().sort(function(a, b){ return a.id < b.id ? -1 : 1; });
    SLOT_OF[z.id] = slots.map(function(o, k){
      var u = L[k] || null;
      if (u){ u._x = o.s.x; u._y = o.s.y; u._r = o.s.r; u._cell = 12; u._slot = o.s.name; u._dolly = !!o.s.dolly; }
      return { s:o.s, u:u };
    });
  });

  /* top view of each ULD type, drawn about its centre */
  function shape(u){
    var f = FP[u.type] || FP.AKE, w = f.w, d = f.d, x0 = -w / 2, y0 = -d / 2, k = f.kind, h;
    function rc(cls, x, y, ww, hh, rx){ return '<rect class="' + cls + '" x="' + x.toFixed(2) + '" y="' + y.toFixed(2) + '" width="' + ww.toFixed(2) + '" height="' + hh.toFixed(2) + '"' + (rx ? ' rx="' + rx + '"' : '') + '/>'; }
    if (k === 'pallet'){
      h = rc('bd', x0, y0, w, d, .5);
      if (LOADED.test(u.ops)){
        var i = 1.1;
        h += rc('cargo', x0 + i, y0 + i, w - i * 2, d - i * 2, 1.6) +
          '<path class="net" d="M' + (x0 + i) + ' ' + (y0 + i) + 'L' + (-x0 - i) + ' ' + (-y0 - i) + 'M' + (-x0 - i) + ' ' + (y0 + i) + 'L' + (x0 + i) + ' ' + (-y0 - i) +
          'M0 ' + (y0 + i) + 'V' + (-y0 - i) + 'M' + (x0 + i) + ' 0H' + (-x0 - i) + '"/>';
      } else h += rc('rail', x0 + .8, y0 + .8, w - 1.6, d - 1.6, .3);
    } else {
      h = rc('bd', x0, y0, w, d, .9);
      if (k !== 'amj') h += rc('contour', x0, y0, w * .28, d, .9) +
        '<line class="door" x1="' + (x0 + w * .34) + '" y1="' + (-y0 - .8) + '" x2="' + (-x0 - .8) + '" y2="' + (-y0 - .8) + '"/>';
      if (k === 'rkn') h += rc('reefer', x0 + w * .4, y0 + .8, w * .48, 2.6, .4);
      if (k === 'amj') h += '<path class="rib" d="M' + x0 + ' ' + (y0 + d / 3) + 'H' + (-x0) + 'M' + x0 + ' ' + (y0 + d * 2 / 3) + 'H' + (-x0) + '"/>';
    }
    return h;
  }
  function f2(a){ return a.map(function(v){ return v.toFixed(1); }); }
  function buildFurniture(){
    var h = ['<g class="furn">'];
    M.zones.forEach(function(z){
      M.layout[z.id].furn.forEach(function(f){
        var q = f2(f.r), at = ' x="' + q[0] + '" y="' + q[1] + '" width="' + q[2] + '" height="' + q[3] + '"';
        if (f.k === 'truck'){
          h.push('<g class="truck"><rect class="trl"' + at + ' rx="1.2"/><rect class="cab" x="' + q[0] + '" y="' + (f.r[1] + f.r[3] + 1).toFixed(1) + '" width="' + q[2] + '" height="6" rx="1.2"/></g>');
        } else h.push('<rect class="fu ' + f.k + '"' + at + (f.k === 'belt' ? ' rx="3"' : f.k === 'fence' ? ' rx="4"' : ' rx="1.5"') + '/>');
      });
      /* empty positions stay marked, so free capacity reads at a glance */
      SLOT_OF[z.id].forEach(function(o){
        if (o.u || o.s.dolly || /CT-BU|CT-BD|WSH/.test(z.id)) return;
        h.push('<rect class="slotm" x="' + (o.s.x - 4.75).toFixed(1) + '" y="' + (o.s.y - 6.2).toFixed(1) + '" width="9.5" height="12.4" rx="1"/>');
      });
    });
    h.push('</g>');
    return h.join('');
  }
  function buildTokens(){
    var h = [buildFurniture(), '<g class="tokens">'];
    M.zones.forEach(function(z){
      SLOT_OF[z.id].forEach(function(o){
        var u = o.u; if (!u) return;
        /* a missing ULD is not there: draw a ghost at its last-seen position */
        h.push('<g class="tk' + (IS.missing(u) ? ' ghost' : '') + '" data-id="' + u.id + '" transform="translate(' + u._x.toFixed(1) + ' ' + u._y.toFixed(1) + ')' + (u._r ? ' rotate(' + u._r + ')' : '') + '">' + shape(u) + '<path class="gl"/></g>');
      });
    });
    h.push('<circle class="tkring" id="tkring" r="0" cx="0" cy="0"/></g>');
    return h.join('');
  }
  function buildCams(){
    var R0 = 22, a = 35 * Math.PI / 180;
    var cone = 'M0 0L' + (R0 * Math.cos(-a)).toFixed(1) + ' ' + (R0 * Math.sin(-a)).toFixed(1) +
      'A' + R0 + ' ' + R0 + ' 0 0 1 ' + (R0 * Math.cos(a)).toFixed(1) + ' ' + (R0 * Math.sin(a)).toFixed(1) + 'Z';
    return '<g class="cams">' + M.camList.map(function(c){
      return '<g class="cam ' + c.s + '" data-cam="' + c.id + '" transform="translate(' + c.x.toFixed(1) + ' ' + c.y.toFixed(1) + ') rotate(' + (c.a * 180 / Math.PI).toFixed(0) + ')">' +
        '<g class="cs"><path class="cone" d="' + cone + '"/><circle class="cdot" r="2.4"/></g></g>';
    }).join('') + '</g>';
  }
  function centre(id){ var g = M.zoneGeo[id]; return [g[0] + g[2] / 2, g[1] + g[3] / 2]; }
  function buildFlows(){
    return '<g class="flows">' + M.flows.map(function(f, i){
      var a = centre(f[0]), b = centre(f[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy) || 1, k = .18 * len;
      var cx = mx - dy / len * k, cy = my + dx / len * k;
      return '<path class="flow" data-f="' + i + '" marker-end="url(#arw)" style="stroke-width:' + (1.2 + f[2] / 5).toFixed(1) + 'px" d="M' + a[0] + ' ' + a[1] + 'Q' + cx.toFixed(0) + ' ' + cy.toFixed(0) + ' ' + b[0] + ' ' + b[1] + '"/>';
    }).join('') + '</g>';
  }
  /* defs stay outside the world group; everything else turns with the plan */
  var BASE = buildBase(), DEFS_END = BASE.indexOf('</defs>') + 7;
  svg.innerHTML = BASE.slice(0, DEFS_END) + '<g id="world">' + BASE.slice(DEFS_END) +
    buildZones() + buildCams() + buildTokens() + buildFlows() + '</g>';
  var world = $('world');

  /* zone labels live in HTML so they stay readable at any zoom; priority
     markers and exception pins are rebuilt whenever the lens changes */
  pins.innerHTML = M.zones.map(function(z){
    return '<span class="zlab" data-z="' + z.id + '">' + z.short + ' <b></b></span>';
  }).join('');

  /* ── paint: colours, selection, brushing ────────────────────────── */
  var TOK = {}; Array.prototype.forEach.call(svg.querySelectorAll('.tk'), function(el){ TOK[el.dataset.id] = el; });
  var ZN = {}; Array.prototype.forEach.call(svg.querySelectorAll('.zn'), function(el){ ZN[el.dataset.z] = el; });
  var LAB = {}, MARK = {}, XPINS = [];
  Array.prototype.forEach.call(pins.querySelectorAll('.zlab'), function(el){ LAB[el.dataset.z] = el; });

  /* P-markers: the highest-priority exception in a zone for this lens (P1–P3;
     P4 lives in the queue only). Exception pins sit on the ULD itself. */
  function renderPins(){
    Array.prototype.forEach.call(pins.querySelectorAll('.pmark,.xpin'), function(el){ el.remove(); });
    MARK = {}; XPINS = [];
    M.zones.forEach(function(z){
      var ex = (excByZone[z.id] || []).filter(function(x){ return x.lens === ST.lens && x.p !== 'p4'; }).sort(byPri);
      if (!ex.length) return;
      var top = ex[0], el = document.createElement('button');
      el.type = 'button'; el.className = 'pmark ' + top.p + (top.p === 'p1' && !top.acked ? ' pulse' : '');
      el.dataset.z = z.id;
      el.title = ex.map(function(x){ return R.PRI[x.p].n + ' ' + x.type + ' — ' + x.why; }).join('\n');
      el.innerHTML = R.PRI[top.p].n + (ex.length > 1 ? '<b>+' + (ex.length - 1) + '</b>' : '');
      pins.appendChild(el); MARK[z.id] = el;
      ex.forEach(function(x){
        var u = x.uld && uldById[x.uld]; if (!u || u._x == null) return;
        var p = document.createElement('button');
        p.type = 'button'; p.className = 'xpin ' + x.p; p.dataset.u = u.id;
        p.title = R.uldId(u.id) + ' · ' + R.PRI[x.p].label + ' — ' + x.type + ': ' + x.why + ' · ' + x.breach;
        p.textContent = R.PRI[x.p].n;
        pins.appendChild(p); XPINS.push({ el:p, u:u, z:z.id });
      });
    });
    place();
  }

  function paint(){
    var L = LENS[ST.lens];
    U.forEach(function(u){
      var el = TOK[u.id]; if (!el) return;
      var cv = L.color(u), g = L.glyph(u), gl = el.querySelector('.gl');
      el.style.fill = 'var(' + cv + ')';
      gl.setAttribute('d', g ? GLYPH[g] : '');
      gl.setAttribute('class', 'gl' + (g === 'star' ? ' f' : '') + (LIGHT_FILL[cv] ? ' dk' : ''));
    });
    M.zones.forEach(function(z){
      var w = zoneWash(z.id), f = ZN[z.id].querySelector('.zfill');
      f.style.fill = 'var(' + w.c + ')'; f.style.fillOpacity = w.o;
      LAB[z.id].querySelector('b').textContent = L.zlabel(zoneStats(z.id), level() !== 'airport');
    });
    svg.setAttribute('data-lens', ST.lens);
    renderPins();
    paintSel();
  }
  function paintSel(){
    M.zones.forEach(function(z){
      var dim = ST.brush && !ST.brush[z.id];
      ZN[z.id].classList.toggle('sel', ST.zone === z.id);
      ZN[z.id].classList.toggle('hl', ST.hl === z.id);
      ZN[z.id].classList.toggle('dim', !!dim);
      LAB[z.id].classList.toggle('sel', ST.zone === z.id);
      LAB[z.id].hidden = ST.zone === z.id;            /* the inspector already names it */
      LAB[z.id].classList.toggle('dim', !!dim);
      if (MARK[z.id]) MARK[z.id].classList.toggle('dim', !!dim);
      byZone[z.id].forEach(function(u){ TOK[u.id].classList.toggle('dim', !!dim); });
    });
    XPINS.forEach(function(x){ x.el.classList.toggle('dim', !!(ST.brush && !ST.brush[x.z])); x.el.classList.toggle('sel', ST.uld === x.u.id); });
    Array.prototype.forEach.call(svg.querySelectorAll('.tk.sel'), function(el){ el.classList.remove('sel'); });
    var ring = $('tkring');
    if (ST.uld && TOK[ST.uld]){
      var u = uldById[ST.uld]; TOK[ST.uld].classList.add('sel');
      ring.setAttribute('cx', u._x); ring.setAttribute('cy', u._y); ring.setAttribute('r', 10);
    } else ring.setAttribute('r', 0);
    if (MODE === '3d' && Map3D.ok) Map3D.paint(ST);
  }

  /* ── semantic zoom + rotation ─────────────────────────────────────
     2D and 3D are two views of one model, after the reference: 2D is the
     orthographic plan (it turns in quarter steps), 3D is a perspective orbit. */
  var MODE = store.get('uld.mapview') || '2d', ROT = 0;   /* 2D for work, 3D for context */
  function rotBox(box, deg){
    var a = deg * Math.PI / 180, cx = box[0] + box[2] / 2 - 800, cy = box[1] + box[3] / 2 - 500;
    var nx = cx * Math.cos(a) - cy * Math.sin(a) + 800, ny = cx * Math.sin(a) + cy * Math.cos(a) + 500;
    var w = Math.abs(box[2] * Math.cos(a)) + Math.abs(box[3] * Math.sin(a)), h = Math.abs(box[2] * Math.sin(a)) + Math.abs(box[3] * Math.cos(a));
    return [nx - w / 2, ny - h / 2, w, h];
  }
  function fit(box){
    box = rotBox(box, ROT);
    var rc = maps.getBoundingClientRect(), asp = rc.width / Math.max(rc.height, 1);
    var x = box[0], y = box[1], w = box[2], h = box[3], p = Math.max(w, h) * .05;
    x -= p; y -= p; w += p * 2; h += p * 2;
    if (w / h < asp){ var nw = h * asp; x -= (nw - w) / 2; w = nw; } else { var nh = w / asp; y -= (nh - h) / 2; h = nh; }
    return [x, y, w, h];
  }
  function setVB(v){
    VB = v; svg.setAttribute('viewBox', VB.join(' '));
    /* labels and camera marks keep their on-screen size as the plan zooms */
    svg.style.setProperty('--k', (VB[2] / 1600).toFixed(3));
    svg.style.setProperty('--ck', Math.max(.3, VB[2] / 1600).toFixed(3));
    place();
  }
  var anim = 0;
  function zoomTo(box, instant){
    BOX = box.slice();
    if (MODE === '3d' && Map3D.ok){ Map3D.fit(box, instant); return; }
    var to = fit(box), from = VB.slice(), t0 = performance.now(), D = instant ? 0 : 380;
    cancelAnimationFrame(anim);
    function step(t){
      var k = D ? Math.min(1, (t - t0) / D) : 1, e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      setVB(from.map(function(v, i){ return v + (to[i] - v) * e; }));
      if (k < 1) anim = requestAnimationFrame(step);
    }
    anim = requestAnimationFrame(step);
  }
  function pinAt(el, a, ty){
    el.style.transform = 'translate(' + a[0].toFixed(0) + 'px,' + a[1].toFixed(0) + 'px) translate(-50%,' + ty + ')';
  }
  /* labels sit on each zone's on-screen top edge, whichever way the view is turned */
  function place(){
    var three = MODE === '3d' && Map3D.ok, proj;
    if (three) proj = function(x, y){ var q = Map3D.project(x, y, 6); return [q.x, q.y, q.ok]; };
    else {
      var ctm = world.getScreenCTM(), rc = maps.getBoundingClientRect(); if (!ctm) return;
      var pt = svg.createSVGPoint();
      proj = function(x, y){ pt.x = x; pt.y = y; var q = pt.matrixTransform(ctm); return [q.x - rc.left, q.y - rc.top, true]; };
    }
    M.zones.forEach(function(z){
      var g = M.zoneGeo[z.id];
      var c = [proj(g[0], g[1]), proj(g[0] + g[2], g[1]), proj(g[0] + g[2], g[1] + g[3]), proj(g[0], g[1] + g[3])];
      var ok = c.every(function(k){ return k[2]; });
      var top = Math.min.apply(null, c.map(function(k){ return k[1]; }));
      var mid = c.reduce(function(acc, k){ return acc + k[0]; }, 0) / 4;
      var W = maps.clientWidth;
      if (top < 46 || (top < 92 && mid > W - 480) || (top < 92 && mid < 330)) ok = false;   /* under the map controls */
      pinAt(LAB[z.id], [mid, top], '-50%'); LAB[z.id].style.visibility = ok ? '' : 'hidden';
      if (MARK[z.id]){ MARK[z.id]._at = [mid, top]; MARK[z.id].style.visibility = ok ? '' : 'hidden'; }
    });
    /* the priority marker rides just right of its zone label; if that would cover another
       label it drops under its own label instead, so names and markers never overlap */
    M.zones.forEach(function(z){
      var el = MARK[z.id]; if (!el || !el._at) return;
      var lab = LAB[z.id], lw = lab.offsetWidth, lh = lab.offsetHeight, mw = el.offsetWidth, mh = el.offsetHeight;
      var x = el._at[0] + lw / 2 + 4, y = el._at[1] - mh / 2;
      var hit = M.zones.some(function(o){
        if (o.id === z.id || LAB[o.id].hidden || LAB[o.id].style.visibility === 'hidden') return false;
        var r = LAB[o.id].getBoundingClientRect(), b = maps.getBoundingClientRect(), ox = r.left - b.left, oy = r.top - b.top;
        return x < ox + r.width + 2 && x + mw + 2 > ox && y < oy + r.height && y + mh > oy;
      });
      if (hit){ x = el._at[0] - mw / 2; y = el._at[1] + lh / 2 + 3; }
      el.style.transform = 'translate(' + x.toFixed(0) + 'px,' + y.toFixed(0) + 'px)';
    });
    /* pins on ULDs appear once you are zoomed into an area or zone */
    var showX = level() !== 'airport';
    XPINS.forEach(function(x){
      var q = three ? (function(){ var t = Map3D.project(x.u._x, x.u._y, (x.u._lift || 1) + (x.u._h3 || 6) + 3); return [t.x, t.y, t.ok]; })() : proj(x.u._x, x.u._y - 6.5);
      pinAt(x.el, q, '-100%'); x.el.style.visibility = showX && q[2] ? '' : 'hidden';
    });
  }

  /* rotate view: a quarter turn per press, eased; the compass shows where
     north went and clicking it faces north again */
  var rotAnim = 0;
  function compass(deg){ $('compass-n').style.transform = 'rotate(' + deg.toFixed(1) + 'deg)'; }
  function rotate(dir, toNorth){
    if (MODE === '3d' && Map3D.ok){
      var cur = Map3D.az(), TAU = Math.PI * 2;
      var to = toNorth ? Math.round(cur / TAU) * TAU : cur + dir * Math.PI / 2;
      Map3D.rotate(to, BOX);
      var t0 = performance.now();
      (function spin(t){ var k = Math.min(1, (t - t0) / 380); compass((cur + (to - cur) * k) * 180 / Math.PI); if (k < 1) requestAnimationFrame(spin); })(t0);
      return;
    }
    var from = ROT, end = toNorth ? Math.round(ROT / 360) * 360 : ROT + dir * 90, s0 = performance.now();
    cancelAnimationFrame(rotAnim);
    (function step(t){
      var k = Math.min(1, (t - s0) / 380), e = 1 - Math.pow(1 - k, 3);
      ROT = from + (end - from) * e;
      world.setAttribute('transform', 'rotate(' + ROT.toFixed(2) + ' 800 500)');
      compass(ROT); setVB(fit(BOX));
      if (k < 1) rotAnim = requestAnimationFrame(step);
    })(s0);
  }
  new ResizeObserver(function(){ zoomTo(BOX, true); }).observe(maps);

  /* ── scope changes ──────────────────────────────────────────────── */
  function level(){ return ST.zone ? 'zone' : ST.area === 'ALL' ? 'airport' : 'area'; }
  function setArea(k){
    ST.area = k; ST.zone = null; ST.uld = null;
    zoomTo(M.areaGeo[k]); refresh();
  }
  function closeSide(){ if ($('side').classList.contains('open')) setKpi(false); }
  function selectZone(id, keepUld){
    closeSide();
    ST.zone = id; ST.area = M.zoneById[id].t; if (!keepUld) ST.uld = null;
    var g = M.zoneGeo[id]; zoomTo(g); refresh();
  }
  function selectUld(id){
    var u = uldById[id]; if (!u) return;
    if (u.zone === 'FLT'){ UI.toast(R.uldId(id) + ' is airborne', 'In-flight ULDs are not on the airport plan.'); return; }
    closeSide(); ST.uld = id;
    if (ST.zone !== u.zone) selectZone(u.zone, true); else refresh();
  }
  function back(){
    if (ST.uld){ ST.uld = null; refresh(); }
    else if (ST.zone) setArea(ST.area);
    else if (ST.area !== 'ALL') setArea('ALL');
  }
  function refresh(){
    if (!ST.zone && !ST.uld) QUEUE.state.sel = null;
    paint(); renderAreaSeg(); renderCrumb(); renderNote(); renderInspector(); renderKpis(); QUEUE.render(true);
  }

  /* ── top bar: area selector + breadcrumb ────────────────────────── */
  function renderAreaSeg(){
    var z = SHELL.zones; z.hidden = false;
    var keys = ['ALL', 'T1', 'T2', 'CARGO', 'APRON', 'MRO'];
    var items = keys.map(function(k){
      var n = k === 'ALL' ? U.filter(function(u){ return u.zone !== 'FLT'; }).length
        : M.zones.filter(function(zz){ return zz.t === k; }).reduce(function(a, zz){ return a + byZone[zz.id].length; }, 0);
      return { k:k, label:AREA_SHORT[k], n:n };
    });
    z.innerHTML = '<span class="zlvl">Area</span><span id="zseg" style="display:contents"></span>';
    UI.seg($('zseg'), items, ST.area, setArea);
  }
  function renderCrumb(){
    var c = [{ t:'Live Map', k:'ALL' }];
    if (ST.area !== 'ALL') c.push({ t:AREA_NAME[ST.area], k:ST.area });
    if (ST.zone) c.push({ t:M.zoneById[ST.zone].short, k:'Z:' + ST.zone });
    if (ST.uld) c.push(R.uldId(ST.uld));
    if (c.length === 1) c = ['Live Map'];
    SHELL.crumb(c, function(k){ if (k.indexOf('Z:') === 0) selectZone(k.slice(2)); else setArea(k); });
  }
  function renderNote(){
    var lv = level(), t;
    if (lv === 'airport') t = '<b>Airport</b> · click a zone to zoom in · ' + U.filter(function(u){ return u.zone !== 'FLT'; }).length + ' ULDs on the ground';
    else if (lv === 'area') t = '<b>' + AREA_NAME[ST.area] + '</b> · click a zone for its ULDs · Esc for the whole airport';
    else t = '<b>' + M.zoneById[ST.zone].name + '</b> · click a ULD for its record · Esc to go back';
    if (MODE === '3d') t += ' · drag to orbit · scroll to zoom';
    $('mapnote').innerHTML = '<span class="live"><i></i>LIVE</span>' + t;
  }

  /* ── legend: the current lens only, plus the fixed priority key ──── */
  function swatch(it){
    if (it[1] === 'ghost') return '<i class="ghost"></i>';
    if (it[1] === 'gap') return '<i class="hatch"></i>';
    return '<i style="background:var(' + it[1] + ')">' + (it[2] ? '<svg viewBox="-3 -3 6 6" width="9" height="9"><path d="' + GLYPH[it[2]] + '" class="gl' + (it[2] === 'star' ? ' f' : '') + (LIGHT_FILL[it[1]] ? ' dk' : '') + '"/></svg>' : '') + '</i>';
  }
  function renderLegend(){
    var L = LENS[ST.lens];
    $('legend').innerHTML = '<div class="lgh">' + L.label + ' lens</div><div class="lq">' + L.q + '</div>' +
      '<div class="lrow one">' + L.items.map(function(it){ return '<span class="lg">' + swatch(it) + '<span>' + it[0] + '</span></span>'; }).join('') + '</div>' +
      '<div class="lq">' + L.zoneNote + '</div>' +
      '<div class="lgh">Priority · exceptions only</div><div class="lrow pk">' +
        ['p1', 'p2', 'p3', 'p4'].map(function(p){
          return '<span class="lg"><span class="pkey ' + p + '">' + R.PRI[p].label + '</span>' + (p === 'p4' ? '<span>queue only</span>' : '') + '</span>';
        }).join('') + '</div>' +
      '<div class="lq">Markers show the highest open priority in a zone; pins sit on the ULD. Grey means nothing needs you.</div>' +
      '<div class="lgh">Overlays</div><div class="lrow one">' +
        '<span class="lg"><i class="cone"></i><span>Camera field of view</span></span>' +
        '<span class="lg"><i class="arc"></i><span>ULD moves · last hour</span></span>' +
        '<span class="lg"><i class="ring"></i><span>Selected</span></span></div>';
    var moves = M.flows.reduce(function(a, f){ return a + f[2]; }, 0);
    var T = [
      { k:'cams', t:'Camera coverage', n:M.camList.length },
      { k:'flows', t:'Movement flows', n:moves + '/h' },
      { k:'alerts', t:'Priority markers', n:EXC.filter(function(x){ return x.lens === ST.lens && x.p !== 'p4'; }).length },
      { k:'labels', t:'Zone labels', n:M.zones.length }
    ];
    $('ml-toggles').innerHTML = T.map(function(x){
      return '<button class="mlt" type="button" data-l="' + x.k + '" aria-pressed="' + ST.layers[x.k] + '"><span class="sw"></span>' + x.t + '<small>' + x.n + '</small></button>';
    }).join('');
  }
  function applyLayers(){
    svg.classList.toggle('lyr-nocams', !ST.layers.cams);
    svg.classList.toggle('lyr-noflows', !ST.layers.flows);
    pins.classList.toggle('noalerts', !ST.layers.alerts);
    pins.classList.toggle('nolabels', !ST.layers.labels);
    if (Map3D.ok) Map3D.layers(ST.layers);
  }
  $('ml-toggles').addEventListener('click', function(e){
    var b = e.target.closest('[data-l]'); if (!b) return;
    var k = b.dataset.l; ST.layers[k] = !ST.layers[k]; b.setAttribute('aria-pressed', String(ST.layers[k]));
    applyLayers();
  });
  $('ml-toggle').addEventListener('click', function(){
    var lg = $('maplegend'), open = lg.classList.toggle('closed') === false;
    this.setAttribute('aria-expanded', String(open));
  });

  /* lens switch: Tracking · Inventory · Maintenance — one question at a time */
  function setLens(k, fromQueue){
    ST.lens = k; store.set('uld.lens', k);
    ST.layers.cams = LENS[k].layers.cams; ST.layers.flows = LENS[k].layers.flows;
    renderLensSeg(); applyLayers(); paint(); renderLegend(); renderKpis(); renderNote();
    if (!fromQueue && typeof QUEUE !== 'undefined') QUEUE.setTab(k);
  }
  function renderLensSeg(){
    UI.seg($('dims'), Object.keys(LENS).map(function(k){ return { k:k, label:LENS[k].label }; }), ST.lens, function(k){ setLens(k); });
    Array.prototype.forEach.call($('dims').children, function(b){ b.title = LENS[b.dataset.k].q; });
  }
  renderLensSeg();

  /* ── inspector ──────────────────────────────────────────────────── */
  function hhmm(minAgo){
    var off = SHELL.tz() === 'IST' ? 330 : 0, d = new Date(Date.now() + off * 60000 - minAgo * 60000);
    return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0');
  }
  function camFor(u){ var c = camsByZone[u.zone] || []; return c.length ? c[hash(u.id) % c.length] : null; }
  var X = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M18 6L6 18M6 6l12 12"/></svg>';

  function evidence(u){
    var cam = camFor(u), pal = u.cat === 'Pallet';
    var body = pal
      ? '<rect x="96" y="104" width="128" height="10" fill="#6E7F93"/><rect x="104" y="66" width="112" height="38" rx="3" fill="#8A6D4B"/><path d="M104 66h112M120 66v38M160 66v38M200 66v38" stroke="#5B4630" stroke-width="1.5"/>'
      : '<path d="M108 56h96v58H96V76z" fill="#5A6B7C" stroke="#8193A5" stroke-width="1.5"/><rect x="150" y="66" width="36" height="12" rx="1.5" fill="#E8EEF4"/><path d="M118 62v48M188 62v48" stroke="#3E4C59" stroke-width="1.2"/>';
    var conf = u.conf != null ? Math.round(u.conf) + '%' : 'manual';
    return '<div class="evid"><svg viewBox="0 0 320 180" aria-hidden="true">' +
      '<rect width="320" height="180" fill="#0E1620"/><path d="M0 132L320 120V180H0z" fill="#1A2633"/>' +
      '<path d="M40 180L120 122M160 180L170 121M280 180L240 120" stroke="#2C3B4B" stroke-width="1"/>' + body +
      '<rect x="88" y="48" width="144" height="74" fill="none" stroke="var(--accent)" stroke-width="2"/>' +
      '<rect x="88" y="34" width="' + (u.id.length * 7.4 + 44) + '" height="14" style="fill:var(--accent)"/>' +
      '<text x="93" y="44.5" font-family="Roboto Mono, monospace" font-size="9.5" font-weight="700" fill="#fff">' + R.uldId(u.id) + ' · ' + conf + '</text></svg>' +
      '<b>' + (cam ? cam.id : 'MOBILE SCAN') + ' · ' + hhmm(u.lastSeenMin) + '</b><em>' + (u.src === 'CAM' ? 'OCR read · bounding box from the vision engine' : 'Captured by ' + u.src + ' — no camera frame') + '</em></div>';
  }
  function events(u){
    var cam = camFor(u), inflow = M.flows.filter(function(f){ return f[1] === u.zone; })[0];
    var prev = inflow ? inflow[0] : 'CG-IN', t = u.lastSeenMin;
    var ev = [
      { t:t, s:u.src + (u.conf != null ? ' ' + Math.round(u.conf) + '%' : ''), m:'Seen in ' + R.zoneName(u.zone) + ' · slot ' + u._slot },
      { t:t + 6 + hash(u.id) % 20, s:'CAM 9' + (hash(u.id) % 9) + '%', m:'Entered ' + R.zoneName(u.zone) + ' from ' + R.zoneName(prev) },
      { t:t + 31 + hash(u.id) % 40, s:'CAM', m:'Left ' + R.zoneName(prev) },
      { t:t + 120 + hash(u.id) % 200, s:'MSG', m:'UCM received · custody ' + u.custodian }
    ];
    if (IS.missing(u)) ev[0].m = 'Last sighting before going missing';
    return '<div class="sv-log">' + ev.map(function(e){
      return '<div><span class="c">' + hhmm(e.t) + '</span><span>' + e.s + '</span><span class="m">' + e.m + '</span></div>';
    }).join('') + '</div>';
  }
  /* every exception that touches a zone or ULD, with the reason behind its priority */
  function excSection(list, title){
    if (!list || !list.length) return '';
    return '<div class="insp-sec"><span class="lbl">' + title + '<span>' + list.length + '</span></span><div class="xlist">' +
      list.slice().sort(byPri).map(function(x){
        return '<div class="xrow ' + x.p + '"><span class="pri ' + x.p + '">' + R.PRI[x.p].label + '</span>' +
          '<b>' + x.type + '</b><span class="lz">' + ((LENS[x.lens] || {}).label || x.lens) + '</span>' +
          '<span class="why">' + x.why + '</span><span class="br' + (x.breachIn < 0 ? ' late' : '') + '">' + x.breach + (x.acked ? ' · acknowledged' : '') + '</span></div>';
      }).join('') + '</div></div>';
  }
  function zoneInspector(id){
    var z = M.zoneById[id], s = zoneStats(id), occCls = s.occ > 1 ? 'p1' : s.occ > .9 ? 'p2' : 'ok';
    var L = byZone[id].slice().sort(function(a, b){
      var sa = (IS.missing(a) ? 4 : 0) + (IS.bad(a) ? 3 : 0) + (a.serv === 'Damage suspected' ? 2 : 0) + (IS.breach(a) ? 1 : 0);
      var sb = (IS.missing(b) ? 4 : 0) + (IS.bad(b) ? 3 : 0) + (b.serv === 'Damage suspected' ? 2 : 0) + (IS.breach(b) ? 1 : 0);
      return sb - sa || b.dwellH - a.dwellH;
    });
    var types = {}; L.forEach(function(u){ types[u.type] = (types[u.type] || 0) + 1; });
    var tE = Object.keys(types).map(function(k){ return [k, types[k]]; }).sort(function(a, b){ return b[1] - a[1]; }).slice(0, 5);
    var tMax = tE.length ? tE[0][1] : 1;
    var off = camsByZone[id].filter(function(c){ return c.s !== 'online'; });
    var SHOW = 30;
    return '<div class="insp-head"><div class="r1"><span class="fid zt">' + z.short + '</span>' +
        '<button class="xx" type="button" data-a="close" aria-label="Close" title="Back · Esc">' + X + '</button></div>' +
        '<div class="ifacts"><div><span>Zone</span><b>' + z.name + '</b></div><div><span>Area</span><b>' + AREA_NAME[z.t] + '</b></div></div>' +
        '<div class="chips">' + R.chip(Math.round(s.occ * 100) + '% occupied', occCls) +
          (s.allExc ? R.chip(s.allExc + ' exception' + (s.allExc > 1 ? 's' : ''), 'ghost') : '') +
          R.chip(s.camOn + '/' + s.cams + ' cameras', s.camOff ? 'p1' : s.camDeg ? 'p2' : 'ok') + '</div></div>' +
      '<div class="insp-body">' +
        '<div class="msgrid">' +
          '<div class="ms"><span class="k">ULDs in zone</span><span class="t">' + s.n + '<span class="mute">/' + s.cap + '</span></span><span class="s">capacity ' + s.cap + '</span></div>' +
          '<div class="ms"><span class="k">Serviceable</span><span class="t ok">' + s.serviceable + '</span><span class="s">' + s.avail + ' available</span></div>' +
          '<div class="ms"><span class="k">U/S · quarantine</span><span class="t ' + (s.bad ? 'p1' : 'mute') + '">' + s.bad + '</span><span class="s">' + s.susp + ' AI-suspected</span></div>' +
          '<div class="ms"><span class="k">Idle > 48 h</span><span class="t ' + (s.breach ? 'p2' : 'mute') + '">' + s.breach + '</span><span class="s">' + s.missing + ' missing · ' + s.misplaced + ' misplaced</span></div>' +
        '</div>' +
        excSection(excByZone[id], 'Exceptions · why this priority') +
        '<div class="insp-sec"><span class="lbl">By type</span>' + tE.map(function(t){
          return '<div class="brow" style="grid-template-columns:44px minmax(0,1fr) 34px"><span class="bl mono">' + t[0] + '</span><span class="tk"><i style="width:' + (t[1] / tMax * 100) + '%"></i></span><span class="vv">' + t[1] + '</span></div>';
        }).join('') + '</div>' +
        (off.length ? '<div class="insp-sec"><span class="lbl">Camera issues</span><div class="mini">' + off.map(function(c){
          return '<div class="' + (c.s === 'offline' ? 'p1' : 'p2') + '"><span class="dot ' + (c.s === 'offline' ? 'p1' : 'p2') + '"></span><b class="mono">' + c.id + '</b><span class="r">' + c.s + '</span></div>';
        }).join('') + '</div></div>' : '') +
        '<div class="insp-sec"><span class="lbl">ULDs · issues first<span>' + s.n + '</span></span><div class="kr">' +
          L.slice(0, SHOW).map(function(u){
            return '<button type="button" data-u="' + u.id + '"><span class="st">' + R.uldId(u.id) + '</span><span class="mn">' + u._slot + ' · ' + u.owner + ' · ' + R.dur(u.dwellH) + '</span><span class="rt">' +
              (IS.missing(u) ? R.sb('Missing', 'p1') : R.serv(u.serv)) + '</span></button>';
          }).join('') + (L.length > SHOW ? '<div class="more">+ ' + (L.length - SHOW) + ' more — full list in ULD Registry</div>' : '') +
        '</div></div>' +
      '</div>' +
      '<div class="insp-act"><button class="abtn prim" type="button" data-a="audit">Start zone audit</button><button class="abtn" type="button" data-a="move">Record manual move</button>' +
        '<button class="abtn" type="button" data-a="cam">Request camera check</button><button class="abtn" type="button" data-a="export">Export list</button></div>';
  }
  function uldInspector(id){
    var u = uldById[id], ty = M.types.filter(function(t){ return t.code === u.type; })[0], ow = M.owners.filter(function(o){ return o.code === u.owner; })[0];
    var flags = u.flags.map(function(f){ return R.chip(f, 'p1'); }).join('');
    return '<div class="insp-head"><div class="r1"><span class="fid">' + R.uldId(u.id) + '</span>' +
        '<button class="xx" type="button" data-a="close" aria-label="Close" title="Back to zone · Esc">' + X + '</button></div>' +
        '<div class="ifacts"><div><span>Type</span><b>' + u.type + ' · ' + ty.name + '</b></div><div><span>Owner</span><b>' + ow.name + '</b></div></div>' +
        '<div class="chips">' + R.serv(u.serv) + R.sb(u.ops, R.opsCls[u.ops]) + (u.maint !== 'None' ? R.sb(u.maint, R.maintCls[u.maint]) : '') + flags + '</div></div>' +
      '<div class="insp-body">' +
        '<div class="msgrid">' +
          '<div class="ms"><span class="k">Last seen</span><span class="t ' + (IS.missing(u) ? 'p1' : '') + '">' + R.ago(u.lastSeenMin).replace(' ago', '') + '</span><span class="s">' + R.src(u.src, u.conf) + '</span></div>' +
          '<div class="ms"><span class="k">Position</span><span class="t" style="font-size:12px">' + u._slot + '</span><span class="s">' + R.zoneName(u.zone) + (u._dolly ? ' · on dolly' : '') + '</span></div>' +
          '<div class="ms"><span class="k">Dwell here</span><span class="t ' + (IS.breach(u) ? 'p2' : '') + '">' + R.dur(u.dwellH) + '</span><span class="s">limit 48 h</span></div>' +
          '<div class="ms"><span class="k">Custodian</span><span class="t" style="font-size:13px">' + u.custodian + '</span><span class="s">operator ' + u.operator + '</span></div>' +
        '</div>' +
        excSection(excByUld[id], 'Exceptions · why this priority') +
        '<div class="insp-sec"><span class="lbl">Latest evidence</span>' + evidence(u) + '</div>' +
        '<div class="insp-sec"><span class="lbl">Custody</span><div class="acts">' + R.chip('Owner ' + u.owner) + '<span class="mute mono">→</span>' +
          R.chip('Operator ' + u.operator) + '<span class="mute mono">→</span>' + R.chip('Custodian ' + u.custodian, 'p3') + '</div></div>' +
        '<div class="insp-sec"><span class="lbl">Recent events</span>' + events(u) + '</div>' +
      '</div>' +
      '<div class="insp-act"><button class="abtn prim wide" type="button" data-a="360">Open ULD 360°</button>' +
        '<button class="abtn" type="button" data-a="move">Record manual move</button><button class="abtn" type="button" data-a="insp">Raise inspection</button>' +
        '<button class="abtn" type="button" data-a="loc">Correct location</button><button class="abtn danger" type="button" data-a="quar">Move to quarantine</button></div>';
  }
  function renderInspector(){
    var on = !!(ST.zone || ST.uld);
    stage.classList.toggle('inspect', on);
    if (!on){ $('inspector').innerHTML = ''; return; }
    $('inspector').innerHTML = ST.uld ? uldInspector(ST.uld) : zoneInspector(ST.zone);
  }
  var ACT_MSG = {
    audit:['Zone audit', 'Starts a camera-assisted count — Inventory Audit screen not built yet.'],
    move:['Manual move', 'Fallback capture for when cameras cannot see — form arrives with the mobile module.'],
    cam:['Camera check requested', 'CV Operations notified · recorded in the audit trail.'],
    export:['Export', 'CSV export is mocked in the prototype.'],
    '360':['ULD 360°', 'Opens once the ULD Registry screen is built.'],
    insp:['Inspection raised', 'Inspector queue updated · audit entry created.'],
    loc:['Correct location', 'Needs a reason — the reason dialog arrives with the Registry screen.'],
    quar:['Move to quarantine', 'Needs a reason and blocks allocation — reason dialog coming next.']
  };
  $('inspector').addEventListener('click', function(e){
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.u) return selectUld(b.dataset.u);
    var a = b.dataset.a; if (!a) return;
    if (a === 'close') return back();
    UI.toast(ACT_MSG[a][0], ACT_MSG[a][1]);
  });

  /* ── Core KPIs drawer — the Dashboard's Live inventory, scoped to the map ── */
  function scopeZones(){
    if (ST.zone) return [ST.zone];
    return M.zones.filter(function(z){ return ST.area === 'ALL' || z.t === ST.area; }).map(function(z){ return z.id; });
  }
  function scopeName(){ return ST.zone ? M.zoneById[ST.zone].name : AREA_NAME[ST.area]; }
  function renderKpis(){
    var side = $('side'); if (!side.classList.contains('open')) return;
    /* the whole airport also counts what is airborne, as the Dashboard does */
    var S = ST.area === 'ALL' && !ST.zone ? U.slice() : [];
    if (!S.length) scopeZones().forEach(function(id){ S = S.concat(byZone[id]); });
    $('khint').textContent = LENS[ST.lens].label + ' lens · ' + scopeName() + (ST.lens === 'inventory' ? ' · same Live inventory as the Dashboard' : '') + ' · click a KPI for its ULDs';
    INV.render($('kgrid'), S, { set:ST.lens, scope:scopeName(), idp:'mg', heroTitle:ST.area === 'ALL' && !ST.zone ? 'ULDs under management' : 'ULDs in ' + scopeName() });
  }
  function setKpi(on){
    $('side').classList.toggle('open', on); $('b-kpi').setAttribute('aria-expanded', String(on));
    $('maplegend').style.visibility = on ? 'hidden' : '';
    if (on) renderKpis();
  }
  $('b-kpi').addEventListener('click', function(){ setKpi(!$('side').classList.contains('open')); });
  $('kpi-x').addEventListener('click', function(){ setKpi(false); });

  /* ── map interaction ────────────────────────────────────────────── */
  svg.addEventListener('click', function(e){
    var tk = e.target.closest('.tk'), zn = e.target.closest('.zn');
    if (tk) return selectUld(tk.dataset.id);
    if (zn) return selectZone(zn.dataset.z);
    if (!e.target.closest('.cam, .flow')) back();
  });
  pins.addEventListener('click', function(e){
    var el = e.target.closest('[data-z]'); if (el) selectZone(el.dataset.z);
  });

  /* hover card */
  var tip = $('tip');
  function showTip(html, e){
    tip.innerHTML = html; tip.classList.add('on');
    var w = tip.offsetWidth, h = tip.offsetHeight, x = e.clientX + 16, y = e.clientY + 16;
    if (x + w > innerWidth - 8) x = e.clientX - w - 16;
    if (y + h > innerHeight - 8) y = e.clientY - h - 16;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  function cell(k, v, cls){ return '<span><i>' + k + '</i><b class="' + (cls || '') + '">' + v + '</b></span>'; }
  function tipUld(u){
    return '<div class="t-head"><span class="cs">' + R.uldId(u.id) + '</span><span class="sd">' + u.type + '</span></div>' +
      '<div class="t-sub">' + R.zoneName(u.zone) + ' · ' + u._slot + ' · ' + u.owner + ' → ' + u.custodian + '</div>' +
      '<div class="t-ms">' + cell('Last seen', R.ago(u.lastSeenMin).replace(' ago', ''), IS.missing(u) ? 'p1' : '') + cell('Source', u.src + (u.conf != null ? ' ' + Math.round(u.conf) + '%' : '')) +
        cell('Dwell', R.dur(u.dwellH), IS.breach(u) ? 'p2' : '') + cell('State', u.ops) + '</div>' +
      '<div class="t-chips">' + R.serv(u.serv) + (u.maint !== 'None' ? R.sb(u.maint, R.maintCls[u.maint]) : '') + u.flags.map(function(f){ return R.sb(f, 'p1'); }).join('') + '</div>';
  }
  function tipZone(id){
    var z = M.zoneById[id], s = zoneStats(id);
    return '<div class="t-head"><span class="cs">' + z.short + '</span><span class="sd">' + z.id + '</span></div>' +
      '<div class="t-sub">' + z.name + ' · click to zoom in</div>' +
      '<div class="t-ms">' + cell('ULDs', s.n + '/' + s.cap) + cell('Occupied', Math.round(s.occ * 100) + '%', s.occ > 1 ? 'p1' : s.occ > .9 ? 'p2' : 'ok') +
        cell('U/S · Q', s.bad, s.bad ? 'p1' : '') + cell('Idle > 48h', s.breach, s.breach ? 'p2' : '') + '</div>' +
      '<div class="t-chips">' + R.sb(s.camOn + '/' + s.cams + ' cameras', s.camOff ? 'p1' : s.camDeg ? 'p2' : 'ok') +
        (s.allExc ? R.sb(s.allExc + ' exceptions', 'idle') : '') + (s.missing ? R.sb(s.missing + ' missing', 'idle') : '') + '</div>';
  }
  function tipCam(id){
    var c = M.camList.filter(function(x){ return x.id === id; })[0];
    var cls = c.s === 'offline' ? 'p1' : c.s === 'degraded' ? 'p2' : 'ok';
    return '<div class="t-head"><span class="cs">' + c.id + '</span></div><div class="t-sub">' + R.zoneName(c.zone) + ' · ULD OCR + damage</div>' +
      '<div class="t-ms" style="grid-template-columns:repeat(3,minmax(0,1fr))">' + cell('Status', c.s, cls) + cell('OCR acc.', c.acc ? c.acc.toFixed(1) + '%' : '—', cls) +
        cell('Last event', c.s === 'offline' ? '11 min' : (hash(c.id) % 50 + 2) + ' s', c.s === 'offline' ? 'p1' : '') + '</div>';
  }
  function tipFlow(i){
    var f = M.flows[i];
    return '<div class="t-head"><span class="cs" style="font-size:13px">' + R.zoneName(f[0]) + ' → ' + R.zoneName(f[1]) + '</span></div>' +
      '<div class="t-sub">ULD movements detected in the last hour</div>' +
      '<div class="t-ms" style="grid-template-columns:repeat(3,minmax(0,1fr))">' + cell('Moves', f[2]) + cell('Per 10 min', (f[2] / 6).toFixed(1)) + cell('Vision', '94%', 'ok') + '</div>';
  }
  svg.addEventListener('mousemove', function(e){
    var t = e.target, el;
    if ((el = t.closest('.tk'))) showTip(tipUld(uldById[el.dataset.id]), e);
    else if ((el = t.closest('.cam'))) showTip(tipCam(el.dataset.cam), e);
    else if ((el = t.closest('.flow'))) showTip(tipFlow(+el.dataset.f), e);
    else if ((el = t.closest('.zn'))) showTip(tipZone(el.dataset.z), e);
    else tip.classList.remove('on');
  });
  svg.addEventListener('mouseleave', function(){ tip.classList.remove('on'); });
  pins.addEventListener('mousemove', function(e){
    var el = e.target.closest('[data-z]'); if (el) showTip(tipZone(el.dataset.z), e); else tip.classList.remove('on');
  });
  pins.addEventListener('mouseleave', function(){ tip.classList.remove('on'); });

  /* ── controls ───────────────────────────────────────────────────── */
  $('b-reset').addEventListener('click', function(){
    ST.brush = null; ROT = 0; world.removeAttribute('transform'); compass(0);
    if (Map3D.ok) Map3D.reset();
    setArea('ALL');
  });
  $('b-rotl').addEventListener('click', function(){ rotate(-1); });
  $('b-rotr').addEventListener('click', function(){ rotate(1); });
  $('compass').addEventListener('click', function(){ rotate(0, true); });

  /* 2D / 3D: swap the view, keep everything else */
  var DIM_VIEW = [{ k:'2d', label:'2D', t:'Orthographic plan — the whole airport, true to scale' },
                  { k:'3d', label:'3D', t:'Perspective — terminal massing, ULD stacks and shadows' }];
  function setMode(m){
    if (m === '3d' && !Map3D.ok){ UI.toast('3D view unavailable', 'WebGL could not start in this browser — showing the 2D plan.'); m = '2d'; }
    MODE = m; store.set('uld.mapview', m);
    UI.seg($('viewdim'), DIM_VIEW, MODE, setMode);
    Array.prototype.forEach.call($('viewdim').children, function(b, i){ b.title = DIM_VIEW[i].t; });
    svg.style.display = m === '3d' ? 'none' : '';
    if (m === '3d'){ Map3D.show(); Map3D.paint(ST); Map3D.layers(ST.layers); compass(Map3D.az() * 180 / Math.PI); }
    else { if (Map3D.hide) Map3D.hide(); compass(ROT); }
    tip.classList.remove('on');
    zoomTo(BOX, true); renderNote();
  }
  function setFull(on){
    $('app').classList.toggle('mapfull', on);
    $('mapfs-l').textContent = on ? 'Exit full view' : 'Expand map';
    setTimeout(function(){ zoomTo(BOX, true); }, 30);
  }
  $('b-mapfs').addEventListener('click', function(){ setFull(!$('app').classList.contains('mapfull')); });
  document.addEventListener('keydown', function(e){
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (document.querySelector('.drill.on')) return;
    var k = e.key.toLowerCase();
    if (k === 'escape'){
      if ($('side').classList.contains('open')) setKpi(false);
      else if ($('app').classList.contains('mapfull')) setFull(false);
      else back();
    }
    if (k === 'r') $('b-reset').click();
    if (k === '[') rotate(-1);
    if (k === ']') rotate(1);
    if (k === 'e') $('b-mapfs').click();
    if (k === 'i') $('b-kpi').click();
  });

  /* ── exceptions queue — tabs are the lenses, and brush the map ──────
     Same engine as the Dashboard: priority, then time to breach. */
  function items(){ return EXC.map(PRI.card); }
  var QUEUE = Queue({
    items:items,
    tabs:[{ k:'tracking', label:'Tracking' }, { k:'inventory', label:'Inventory' }, { k:'maintenance', label:'Maintenance' }],
    onHover:function(it){ ST.hl = it ? it.zone : null; paintSel(); },
    /* a card opens exactly one thing: the inspector for its ULD (or zone) */
    onOpen:function(it){
      if (it.lens !== ST.lens) setLens(it.lens, true);
      if (it.uld && uldById[it.uld] && uldById[it.uld].zone !== 'FLT') selectUld(it.uld);
      else selectZone(it.zone);
    },
    onChange:function(q){
      if (LENS[q.tab] && q.tab !== ST.lens) setLens(q.tab, true);
      if (q.prio === 'all' && q.tab === 'all'){ ST.brush = null; }
      else {
        ST.brush = {};
        EXC.forEach(function(i){
          if ((q.tab === 'all' || i.lens === q.tab) && (q.prio === 'all' || i.p === q.prio)) ST.brush[i.zone] = 1;
        });
      }
      paintSel();
    },
    onToggle:function(){ setTimeout(function(){ zoomTo(BOX, true); }, 30); }
  });
  QUEUE.setTab(ST.lens);

  /* ── go ─────────────────────────────────────────────────────────── */
  if (Map3D.init) Map3D.init({
    canvas:$('gl'), host:maps,
    provider:{ tokColorVar:tokColorVar, zoneWash:zoneWash, uld:function(id){ return uldById[id]; } },
    on:{
      click:function(h){ if (!h) return back(); if (h.uld) selectUld(h.uld); else if (h.zone) selectZone(h.zone); },
      hover:function(h, e){
        if (!h) return tip.classList.remove('on');
        if (h.uld) showTip(tipUld(uldById[h.uld]), e); else if (h.cam) showTip(tipCam(h.cam), e);
        else if (h.flow != null) showTip(tipFlow(h.flow), e); else if (h.zone) showTip(tipZone(h.zone), e);
      },
      frame:place,
      rotate:function(){ compass(Map3D.az() * 180 / Math.PI); }
    }
  });
  SHELL.onSkin.push(function(){ if (Map3D.ok) Map3D.rebuild(ST, ST.layers); });

  ST.layers.cams = LENS[ST.lens].layers.cams; ST.layers.flows = LENS[ST.lens].layers.flows;
  applyLayers(); paint(); renderLegend(); refresh(); setMode(MODE);
})();
