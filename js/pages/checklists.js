/* Inspection Checklists — the items an inspector answers for each kind of
   unit (containers, pallets): what to look at, what is acceptable, the
   largest defect allowed, the evidence needed, and whether a failure is
   structural (raises a Major work order). Built on the setup-list engine;
   the lists live in MOCK.checklists (js/workshop.js), so a change here is
   what the Inspections screen asks next time. */
(function(){
  var M = window.MOCK;
  var TPL = [['Container', 'Containers'], ['Pallet', 'Pallets']];
  var EV = [['photo', 'Photo'], ['size', 'Measurement'], ['sign', 'Second signature']], EVN = { photo:'Photo', size:'Measurement', sign:'Second signature' };
  var COMPS = Object.keys(M.repairKit || {}).concat(['Markings / placards', 'Net / straps']).filter(function(x, i, a){ return a.indexOf(x) === i; });
  function rows(){
    var L = [];
    TPL.forEach(function(t){ (M.checklists[t[0]] || []).forEach(function(i, n){ i.id = t[0] + ':' + i.k; i.t = t[0]; i.n0 = n; L.push(i); }); });
    return L;
  }
  var types = function(t){ return M.types.filter(function(x){ return x.cat === t && !x.retired; }).map(function(x){ return x.code; }); };
  var units = function(t){ return M.ulds.filter(function(u){ return u.cat === t; }).length; };
  var live = function(t){ return (M.checklists[t] || []).filter(function(i){ return !i.off; }); };
  var lim = function(i){ return i.lim ? '≤ ' + i.lim + ' mm' : 'none allowed'; };

  var api = SETUP.make({
    key:'checklists', title:'Inspection Checklists', noun:'item', reg:'streg', det:'st-det', keep:['checklists'], addLabel:'+ Add item',
    href:function(i){ return 'admin/checklists.html?id=' + encodeURIComponent(i.id); },
    hint:function(){ return TPL.map(function(t){ return live(t[0]).length + ' items for ' + t[1].toLowerCase(); }).join(' · ') + ' · used on every inspection'; },
    rows:rows,
    order:function(a, b){ return (a.off ? 1 : 0) - (b.off ? 1 : 0) || a.t.localeCompare(b.t) || a.n0 - b.n0; },
    tabs:[['all', 'All items', function(i){ return !i.off; }]].concat(TPL.map(function(t){ return [t[0], t[1], function(i){ return !i.off && i.t === t[0]; }]; }))
      .concat([['struct', 'Structural', function(i){ return !i.off && i.struct; }], ['off', 'Removed', function(i){ return !!i.off; }]]),
    filters:[{ id:'comp', label:'Part', get:function(i){ return i.comp; } }, { id:'ev', label:'Evidence', get:function(i){ return i.ev; }, name:function(k){ return EVN[k] || k; } }],
    search:function(i){ return i.n + ' ' + i.a + ' ' + i.comp + ' ' + i.t; },
    placeholder:'Search item, rule or part',
    dim:function(i){ return i.off; },
    cols:[
      { h:'#', cls:'r', cell:function(i){ return '<span class="mono mute">' + (i.off ? '—' : live(i.t).indexOf(i) + 1) + '</span>'; } },
      { h:'Item', cell:function(i){ return '<b>' + R.esc(i.n) + '</b><span class="sub">' + R.esc(i.a) + '</span>'; } },
      { h:'For', cell:function(i){ return '<span class="vtag cchip c-' + (i.t === 'Pallet' ? 'loc' : 'review') + '">' + i.t + 's</span>'; } },
      { h:'Largest defect', cls:'r', cell:function(i){ return '<span class="mono">' + lim(i) + '</span>'; } },
      { h:'Evidence', cls:'hide-sm', cell:function(i){ return i.ev.map(function(e){ return EVN[e]; }).join(', '); } },
      { h:'If it fails', cls:'hide-md', cell:function(i){ return i.struct ? '<b class="p1">Major</b><span class="sub">structural</span>' : 'Moderate'; } },
      { h:'Part', cls:'hide-md', cell:function(i){ return R.esc(i.comp); } }
    ],
    view:{
      title:function(i){ return R.esc(i.n); },
      sub:function(i){ return i.t + 's · item ' + (i.off ? '—' : live(i.t).indexOf(i) + 1) + ' of ' + live(i.t).length; },
      tone:function(i){ return i.off ? 'busy' : 'ok'; },
      chips:function(i){ return '<span class="vtag cchip c-' + (i.t === 'Pallet' ? 'loc' : 'review') + '">' + i.t + 's</span>' + (i.struct ? '<span class="vtag cchip c-damage">Structural</span>' : '') + (i.off ? R.sb('Removed', 'idle') : ''); },
      verdict:function(i){ return i.off ? ['Removed', 'Inspectors don’t see this item'] : ['Asked on every ' + i.t.toLowerCase() + ' inspection', types(i.t).join(', ') + ' · ' + R.num(units(i.t)) + ' units']; },
      sections:function(i){
        return [
          ['The rule', [['Look at', R.esc(i.n)], ['Acceptable', R.esc(i.a)], ['Largest defect', lim(i), i.lim ? 'measured — bigger fails the item' : 'any defect fails the item'], ['Always fails', 'Crack · missing part · illegible']]],
          ['When it fails', [['Work order', i.struct ? '<b class="p1">Major</b>' : 'Moderate', i.struct ? 'structural — the unit can’t fly until repaired' : ''], ['Part', R.esc(i.comp), 'picks the repair kit'], ['Evidence', i.ev.map(function(e){ return EVN[e]; }).join(', ')]]],
          ['Order on the screen', '<ol class="clord">' + live(i.t).map(function(x){ return '<li' + (x === i ? ' class="on"' : '') + '>' + R.esc(x.n) + '</li>'; }).join('') + '</ol>']
        ];
      }
    },
    actions:function(i){
      var L = live(i.t), n = L.indexOf(i), A = [];
      if (!i.off){
        A.push({ k:'up', label:'Move up', run:n > 0 ? function(){ move(i, -1); } : function(){ UI.toast('Already first', ''); } });
        A.push({ k:'down', label:'Move down', run:n < L.length - 1 ? function(){ move(i, 1); } : function(){ UI.toast('Already last', ''); } });
        A.push({ k:'off', label:'Remove', danger:true, run:L.length <= 2 ? function(){ UI.toast('Keep at least 2 items', 'A ' + i.t.toLowerCase() + ' checklist can’t be shorter') ; } : null,
          reason:{ title:'Remove “' + i.n + '”', sub:'Inspectors stop seeing it from the next inspection', from:'Asked', to:'Removed', reasons:['Covered by another item', 'Not required by the owner', 'Added by mistake'], go:function(x){ x.off = true; }, what:'Removed' } });
      } else A.push({ k:'on', label:'Put back', prim:true, reason:{ title:'Put “' + i.n + '” back', from:'Removed', to:'Asked', reasons:['Needed again', 'Removed by mistake'], go:function(x){ x.off = false; }, what:'Put back' } });
      return A;
    },
    fields:[
      { k:'t', label:'Checklist', type:'select', req:true, fixed:true, opts:function(){ return TPL; } },
      { k:'n', label:'Item', req:true, ph:'e.g. Floor drainage holes' },
      { k:'a', label:'Acceptable when', req:true, ph:'e.g. Holes clear · no crack around them' },
      { k:'lim', label:'Largest defect allowed', type:'number', unit:'mm', min:0, max:500, req:true, hint:'0 = any defect fails the item' },
      { k:'comp', label:'Part', type:'select', req:true, opts:function(){ return COMPS.map(function(c){ return [c, c]; }); }, hint:'Decides the repair kit when it fails' },
      { k:'ev', label:'Evidence', type:'chips', req:true, opts:function(){ return EV; } },
      { k:'struct', label:'If it fails', type:'select', req:true, opts:function(){ return [['no', 'Moderate work order'], ['yes', 'Major — structural']]; } }
    ],
    blank:function(){ return { t:'Container', n:'', a:'', lim:0, comp:COMPS[0], ev:['photo'], struct:'no' }; },
    values:function(i){ return { t:i.t, n:i.n, a:i.a, lim:i.lim, comp:i.comp, ev:i.ev.slice(), struct:i.struct ? 'yes' : 'no' }; },
    check:function(v){ var e = {}; if ((+v.lim > 0) && v.ev.indexOf('size') < 0) e.ev = 'A size limit needs a measurement'; return e; },
    apply:function(i, v){
      if (!i){ var k = v.n.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 20) + '-' + Date.now().toString(36).slice(-3); i = { k:k }; M.checklists[v.t].push(i); i.t = v.t; i.id = v.t + ':' + k; }
      i.n = v.n.trim(); i.a = v.a.trim(); i.lim = +v.lim || 0; i.comp = v.comp; i.ev = v.ev.slice(); i.struct = v.struct === 'yes';
      return i;
    },
    reasons:['Owner’s requirement', 'Manufacturer manual', 'Regulator finding', 'Correction'],
    csv:[['Checklist', function(i){ return i.t; }], ['#', function(i){ return live(i.t).indexOf(i) + 1; }], ['Item', function(i){ return i.n; }], ['Acceptable', function(i){ return i.a; }], ['Limit mm', function(i){ return i.lim; }],
      ['Evidence', function(i){ return i.ev.map(function(e){ return EVN[e]; }).join(' / '); }], ['Structural', function(i){ return i.struct ? 'yes' : 'no'; }], ['Part', function(i){ return i.comp; }], ['Removed', function(i){ return i.off ? 'yes' : ''; }]]
  });
  /* re-order: no reason needed (nothing about the rule changes), but it's logged */
  function move(i, d){
    var L = M.checklists[i.t], a = L.indexOf(i), live0 = L.filter(function(x){ return !x.off; }), n = live0.indexOf(i), other = live0[n + d], b = L.indexOf(other);
    L[a] = other; L[b] = i;
    api.log(i, 'Moved ' + (d < 0 ? 'up' : 'down'), 'position ' + (n + 1), 'position ' + (n + 1 + d), 'Order on the screen', '');
    api.keep(); api.render();
  }
})();
