/* ULD Types — the type master (code, contour, base, height, tare, maximum
   gross weight), its compatibility (deck, aircraft, positions on board, load
   contours, handling limits) and how many units of each are in the fleet. Built on the
   shared setup-list engine (js/setuplist.js). A type can only be retired
   when no unit uses it. */
(function(){
  var M = window.MOCK;
  var spec = function(t){ return M.typeSpec[t.code] || {}; };
  function units(t){ return M.ulds.filter(function(u){ return u.type === t.code; }); }
  function rows(){ return M.types.map(function(t){ t.id = t.code; return t; }); }
  var CAT = { Container:'review', Pallet:'loc' };
  var kg = function(v){ return v == null || v === '' ? '—' : R.num(v) + ' kg'; };
  var nm = function(L, k){ return (L.filter(function(x){ return x[0] === k; })[0] || [k, k])[1]; };
  var names = function(L, ks){ return (ks || []).map(function(k){ return nm(L, k); }); };
  var deck = function(t){ return (spec(t).deck || []).join(' + ') || '—'; };
  function stats(t){
    var U = units(t), sv = U.filter(function(u){ return u.serv === 'Serviceable'; }).length;
    return { n:U.length, sv:sv, pct:U.length ? Math.round(sv / U.length * 100) : 0, rep:U.filter(function(u){ return u.serv === 'Unserviceable' || u.serv === 'Quarantine'; }).length,
      flt:U.filter(function(u){ return u.zone === 'FLT'; }).length, own:U.reduce(function(o, u){ o[u.owner] = (o[u.owner] || 0) + 1; return o; }, {}) };
  }

  SETUP.make({
    key:'uld-types', title:'ULD Types', noun:'type', reg:'streg', det:'st-det', keep:['types', 'typeSpec'],
    href:function(t){ return 'admin/uld-types.html?id=' + t.code; },
    hint:function(A){ var live = A.filter(function(t){ return !t.retired; }); return live.length + ' types in use · ' + R.num(M.ulds.length) + ' units · ' + A.filter(function(t){ return t.retired; }).length + ' retired'; },
    rows:rows,
    order:function(a, b){ return (a.retired ? 1 : 0) - (b.retired ? 1 : 0) || a.cat.localeCompare(b.cat) || units(b).length - units(a).length; },
    tabs:[['all', 'All types', function(t){ return !t.retired; }], ['Container', 'Containers', function(t){ return !t.retired && t.cat === 'Container'; }], ['Pallet', 'Pallets', function(t){ return !t.retired && t.cat === 'Pallet'; }],
      ['none', 'No units yet', function(t){ return !t.retired && !units(t).length; }, 'p2'], ['retired', 'Retired', function(t){ return !!t.retired; }]],
    filters:[{ id:'owner', label:'Owner', get:function(t){ return Object.keys(stats(t).own); }, name:function(c){ return c + ' · ' + ((M.ownerById[c] || {}).name || c); } },
      { id:'deck', label:'Deck', get:function(t){ return spec(t).deck || []; } },
      { id:'ac', label:'Aircraft', get:function(t){ return spec(t).ac || []; }, name:function(k){ return nm(M.AC, k); } }],
    search:function(t){ var s = spec(t); return t.code + ' ' + t.name + ' ' + t.cat + ' ' + (s.contour || '') + ' ' + names(M.AC, s.ac).join(' ') + ' ' + (s.deck || []).join(' ') + ' deck'; },
    placeholder:'Search type code, name, contour or aircraft',
    dim:function(t){ return t.retired; },
    cols:[
      { h:'Type', cell:function(t){ return '<span class="lo"><b class="mono">' + t.code + '</b></span><span class="sub">' + R.esc(t.name) + '</span>'; } },
      { h:'Category', cell:function(t){ return '<span class="vtag cchip c-' + CAT[t.cat] + '">' + t.cat + '</span>'; } },
      { h:'Contour', cell:function(t){ return R.esc(spec(t).contour || '—') + '<span class="sub">base ' + R.esc(spec(t).base || '—') + (spec(t).h && spec(t).h !== '—' ? ' · h ' + R.esc(spec(t).h) : '') + '</span>'; } },
      { h:'Fits', cls:'hide-md', cell:function(t){ var s = spec(t); return deck(t) + ' deck<span class="sub">' + (s.ac || []).length + ' aircraft · ' + R.esc(names(M.LC, s.lc).map(function(x){ return x.replace(/ \(.*$/, ''); }).join(', ') || '—') + '</span>'; } },
      { h:'Tare', cls:'r', cell:function(t){ return '<span class="mono">' + kg(spec(t).tare) + '</span>'; } },
      { h:'Max gross', cls:'r', cell:function(t){ return '<span class="mono">' + kg(spec(t).mgw) + '</span>'; } },
      { h:'Units', cls:'r', cell:function(t){ var s = stats(t); return '<b class="mono">' + R.num(s.n) + '</b><span class="sub">' + (s.n ? s.pct + '% serviceable' : '—') + '</span>'; } },
      { h:'Status', cell:function(t){ var n = units(t).length; return t.retired ? R.sb('Retired', 'idle') : n ? R.sb('In use', 'ok') : R.sb('No units yet', 'p2'); } }
    ],
    view:{
      title:function(t){ return t.code + ' · ' + R.esc(t.name); },
      sub:function(t){ return t.cat + ' · ' + R.esc(spec(t).contour || ''); },
      tone:function(t){ return t.retired ? 'busy' : units(t).length ? 'ok' : 'busy'; },
      chips:function(t){ return '<span class="vtag cchip c-' + CAT[t.cat] + '">' + t.cat + '</span>' + (t.retired ? R.sb('Retired', 'idle') : ''); },
      verdict:function(t){ var s = stats(t); return t.retired ? ['Retired', 'No new units can be registered with this type'] : s.n ? [R.num(s.n) + ' units in the fleet', s.pct + '% serviceable · ' + s.rep + ' in repair or quarantine · ' + s.flt + ' in flight'] : ['No units yet', 'Ready for the first registration']; },
      sections:function(t){
        var s = spec(t), st = stats(t), own = Object.keys(st.own).sort(function(a, b){ return st.own[b] - st.own[a]; });
        return [
          ['Specification', [['Code', '<b class="mono">' + t.code + '</b>'], ['Contour', R.esc(s.contour || '—')], ['Base', R.esc(s.base || '—')], ['Height', R.esc(s.h || '—')],
            ['Tare', kg(s.tare)], ['Max gross', kg(s.mgw)], s.mgw && s.tare ? ['Payload', kg(s.mgw - s.tare), 'max gross − tare'] : null]],
          ['Compatibility', [['Deck', R.esc(deck(t))], ['Aircraft', R.esc(names(M.AC, s.ac).join(', ') || '—')], ['Positions', R.esc(names(M.POS, s.pos).join(', ') || '—')],
            ['Load contours', R.esc(names(M.LC, s.lc).join(', ') || '—')], s.note ? ['Handling', R.esc(s.note)] : null]],
          st.n ? ['Who owns them', '<ul class="sulist">' + own.slice(0, 6).map(function(o){ return '<li><span>' + o + ' · ' + R.esc((M.ownerById[o] || {}).name || o) + '</span><b class="mono">' + st.own[o] + '</b></li>'; }).join('') + '</ul>'] : null
        ].filter(Boolean);
      }
    },
    actions:function(t){
      var n = units(t).length, A = [];
      if (n) A.push({ k:'units', label:'Open ' + R.num(n) + ' units in the Registry →', href:'../uld-list.html?type=' + t.code, prim:true });
      if (!t.retired) A.push({ k:'retire', label:'Retire type', danger:true, run:n ? function(){ UI.toast('Can’t retire ' + t.code, n + ' units still use it — retire or re-type them first'); } : null,
        reason:{ title:'Retire ' + t.code, from:'In use', to:'Retired', reasons:['Superseded by a new type', 'Never used here', 'Created by mistake'], go:function(r){ r.retired = true; }, what:'Retired' } });
      else A.push({ k:'react', label:'Bring back', prim:true, reason:{ title:'Bring back ' + t.code, from:'Retired', to:'In use', reasons:['Needed again', 'Retired by mistake'], go:function(r){ r.retired = false; }, what:'Brought back' } });
      return A;
    },
    fields:[
      { k:'code', label:'Type code', req:true, fixed:true, ph:'e.g. AAP', hint:'Three letters, as on the ULD (IATA)' },
      { k:'name', label:'Name', req:true, ph:'e.g. LD9 container' },
      { k:'cat', label:'Category', type:'select', req:true, opts:function(){ return [['Container', 'Container'], ['Pallet', 'Pallet']]; } },
      { k:'contour', label:'Contour', ph:'e.g. LD3' },
      { k:'base', label:'Base', ph:'e.g. 156 × 153 cm' },
      { k:'h', label:'Height', ph:'e.g. 163 cm, or — for pallets' },
      { k:'tare', label:'Tare', type:'number', unit:'kg', req:true, min:10, max:2000 },
      { k:'mgw', label:'Max gross weight', type:'number', unit:'kg', req:true, min:100, max:20000 },
      { k:'deck', label:'Deck', type:'chips', req:true, opts:function(){ return [['Lower', 'Lower deck'], ['Main', 'Main deck']]; } },
      { k:'ac', label:'Aircraft', type:'chips', req:true, opts:function(){ return M.AC; }, hint:'Aircraft families whose holds or decks it fits' },
      { k:'pos', label:'Positions on board', type:'chips', req:true, opts:function(){ return M.POS; } },
      { k:'lc', label:'Load contours', type:'chips', req:true, opts:function(){ return M.LC; }, hint:'The shapes it may be built up to' },
      { k:'note', label:'Handling limit', ph:'e.g. Needs a charged battery before loading', hint:'Anything else the load planner must know — optional' }
    ],
    blank:function(){ return { code:'', name:'', cat:'Container', contour:'', base:'', h:'', tare:'', mgw:'', deck:['Lower'], ac:[], pos:[], lc:[], note:'' }; },
    values:function(t){ var s = spec(t); return { code:t.code, name:t.name, cat:t.cat, contour:s.contour || '', base:s.base || '', h:s.h || '', tare:s.tare, mgw:s.mgw, deck:(s.deck || []).slice(), ac:(s.ac || []).slice(), pos:(s.pos || []).slice(), lc:(s.lc || []).slice(), note:s.note || '' }; },
    check:function(v, t){
      var e = {}, code = String(v.code || '').trim().toUpperCase();
      if (!t){ if (!/^[A-Z]{3}$/.test(code)) e.code = 'Three letters, e.g. AAP'; else if (M.types.some(function(x){ return x.code === code; })) e.code = code + ' already exists'; }
      if (+v.mgw && +v.tare && +v.mgw <= +v.tare) e.mgw = 'Max gross must be more than the tare';
      /* positions and contours must sit on a chosen deck */
      var lo = (v.deck || []).indexOf('Lower') >= 0, mn = (v.deck || []).indexOf('Main') >= 0;
      if ((v.pos || []).some(function(p){ return (/^LD/.test(p) && !lo) || (/^MD/.test(p) && !mn); })) e.pos = 'A position is on a deck not chosen above';
      else if ((v.lc || []).some(function(c){ return ((c === 'LD' || c === 'NB') && !lo) || (/^(Q6|Q7|M)$/.test(c) && !mn); })) e.lc = 'A contour is on a deck not chosen above';
      if ((v.pos || []).some(function(p){ return /C$/.test(p); }) && v.cat === 'Pallet' && (v.pos || []).every(function(p){ return /C$/.test(p); })) e.pos = 'A pallet needs a pallet position';
      return e;
    },
    apply:function(t, v){
      if (!t){ t = { code:String(v.code).trim().toUpperCase(), name:v.name.trim(), cat:v.cat, w:0 }; M.types.push(t); t.id = t.code; }
      else { t.name = v.name.trim(); t.cat = v.cat; }
      M.typeSpec[t.code] = { contour:v.contour, base:v.base, h:v.h || '—', tare:+v.tare, mgw:+v.mgw, deck:v.deck.slice(), ac:v.ac.slice(), pos:v.pos.slice(), lc:v.lc.slice() };
      if (String(v.note || '').trim()) M.typeSpec[t.code].note = String(v.note).trim();
      return t;
    },
    reasons:['Correction', 'Manufacturer data', 'Owner’s specification', 'New type in the fleet'],
    csv:[['Code', function(t){ return t.code; }], ['Name', function(t){ return t.name; }], ['Category', function(t){ return t.cat; }], ['Contour', function(t){ return spec(t).contour; }],
      ['Base', function(t){ return spec(t).base; }], ['Height', function(t){ return spec(t).h; }], ['Tare kg', function(t){ return spec(t).tare; }], ['Max gross kg', function(t){ return spec(t).mgw; }],
      ['Deck', function(t){ return (spec(t).deck || []).join(' / '); }], ['Aircraft', function(t){ return names(M.AC, spec(t).ac).join(' / '); }], ['Positions', function(t){ return names(M.POS, spec(t).pos).join(' / '); }], ['Load contours', function(t){ return names(M.LC, spec(t).lc).join(' / '); }], ['Handling', function(t){ return spec(t).note || ''; }], ['Units', function(t){ return units(t).length; }]]
  });
})();
