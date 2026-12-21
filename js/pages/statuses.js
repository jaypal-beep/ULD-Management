/* Statuses — the state values the product uses, one list per dimension
   (serviceability, operational, maintenance, reconciliation, exception
   flags; FRD §8: separate dimensions, never one overloaded status). Each
   value has the name people see, a colour, a plain meaning and how many
   units carry it now. Names, colours and meanings can be changed; new
   values can be added (with a reason) and retired again while unused. The
   values the product's rules depend on can't be retired. Colours and names
   apply on every page (js/priority.js). Built on the setup-list engine;
   kept in MOCK.statuses for the session. */
(function(){
  var M = window.MOCK;
  var DN = {}, DW = {}, DORD = {}; M.STATUS_DIMS.forEach(function(d, i){ DN[d[0]] = d[1]; DW[d[0]] = d[2]; DORD[d[0]] = i; });
  var COL = [['sc-forest', 'Forest green — serviceable, available, done'], ['sc-teal', 'Teal blue — in use, assigned, in progress'], ['sc-ocean', 'Ocean blue — in transit, in flight, info'], ['sc-violet', 'Violet — under maintenance'],
    ['sc-amber', 'Amber brown — damage pending inspection, a warning'], ['sc-orange', 'Burnt orange — missing, wrong location'], ['sc-crimson', 'Crimson red — unserviceable, quarantine, critical'], ['sc-slate', 'Slate grey — unverified, no detection, neutral'], ['sc-charcoal', 'Charcoal grey — retired, written off']];   /* the nine status colour families (css/tokens.css "status colours v4") */
  var CN = {}; COL.forEach(function(c){ CN[c[0]] = c[1].split(' — ')[0]; });
  /* units carrying the value now */
  function units(s){
    return M.ulds.filter(function(u){
      if (s.dim === 'flag') return u.flags.indexOf(s.v) >= 0;
      if (s.dim === 'recon') return s.v === 'Matched' ? u.zone !== 'FLT' && !u.recon : u.recon === s.v;
      return u[s.dim] === s.v;
    });
  }
  var sample = function(s){ return '<span class="sb ' + s.cls + '"><i></i>' + R.esc(R.opsName(s.label)) + '</span>'; };
  /* the Registry shows these as filters or views */
  var REG = { serv:'serv', ops:'ops', maint:'maint' }, VIEW = { Missing:'missing', 'Dwell exceeded':'dwell' };
  function regHref(s){ return REG[s.dim] ? '../uld-list.html?' + REG[s.dim] + '=' + encodeURIComponent(s.v) : VIEW[s.v] ? '../uld-list.html?v=' + VIEW[s.v] : s.dim === 'recon' && s.v !== 'Matched' ? '../reconciliation.html' : null; }
  var RULE = {
    'serv:Serviceable':'Only serviceable units can be allocated', 'serv:Unserviceable':'Blocks allocation; leaves only through the RTS inspection', 'serv:Quarantine':'Blocks allocation; counts against the quarantine capacity',
    'ops:Unknown':'Set by the missing rule', 'ops:In-flight':'Counted as away from BOM, not in ground stock', 'ops:Available':'Counted as free ground stock',
    'maint:Awaiting RTS':'Release needs a passed RTS inspection', 'maint:WO open':'Repair SLA clock runs from here',
    'recon:Not seen':'Becomes Missing past the missing rule', 'flag:Duplicate identity':'Blocks allocation until resolved', 'flag:Damage suspected':'Never changes serviceability on its own'
  };

  SETUP.make({
    key:'statuses', title:'Statuses', noun:'value', nouns:'values', reg:'streg', det:'st-det', keep:['statuses'],
    href:function(s){ return 'admin/statuses.html?id=' + encodeURIComponent(s.id); },
    hint:function(A){ var live = A.filter(function(s){ return !s.off; }); return M.STATUS_DIMS.length + ' dimensions · ' + live.length + ' values · ' + live.filter(function(s){ return units(s).length; }).length + ' in use now'; },
    rows:function(){ return M.statuses; },
    order:function(a, b){ return (a.off ? 1 : 0) - (b.off ? 1 : 0) || DORD[a.dim] - DORD[b.dim] || M.statuses.indexOf(a) - M.statuses.indexOf(b); },
    tabs:[['all', 'All values', function(s){ return !s.off; }]].concat(M.STATUS_DIMS.map(function(d){ return [d[0], d[1], function(s){ return !s.off && s.dim === d[0]; }]; }))
      .concat([['unused', 'Not in use', function(s){ return !s.off && !units(s).length; }, 'p2'], ['off', 'Retired', function(s){ return !!s.off; }]]),
    filters:[{ id:'colour', label:'Colour', get:function(s){ return s.cls; }, name:function(c){ return CN[c] || c; } },
      { id:'kind', label:'Set by', get:function(s){ return s.sys ? 'Product rules' : 'Added here'; } }],
    search:function(s){ return s.v + ' ' + s.label + ' ' + DN[s.dim] + ' ' + s.desc; },
    placeholder:'Search value, name or meaning',
    dim:function(s){ return s.off; },
    cols:[
      { h:'Value', cell:function(s){ return sample(s) + (s.label !== s.v ? '<span class="sub">stored as <span class="mono">' + R.esc(s.v) + '</span></span>' : ''); } },
      { h:'Dimension', cell:function(s){ return R.esc(DN[s.dim]) + '<span class="sub">' + R.esc(CN[s.cls] || '') + '</span>'; } },
      { h:'Meaning', cls:'hide-sm', cell:function(s){ return '<span class="lr">' + R.esc(s.desc) + '</span>'; } },
      { h:'Units now', cls:'r', cell:function(s){ var n = units(s).length; return n ? '<b class="mono">' + R.num(n) + '</b>' : '<span class="mute">—</span>'; } },
      { h:'Status', cell:function(s){ return s.off ? R.sb('Retired', 'idle') : s.sys ? R.sb('Used by the rules', 'info') : R.sb('Added here', 'ok'); } }
    ],
    view:{
      title:function(s){ return R.esc(s.label); },
      sub:function(s){ return R.esc(DN[s.dim]) + ' · stored as ' + R.esc(s.v); },
      tone:function(s){ return s.off ? 'busy' : 'ok'; },
      chips:function(s){ return sample(s) + (s.off ? R.sb('Retired', 'idle') : s.sys ? R.sb('Used by the rules', 'info') : R.sb('Added here', 'ok')); },
      verdict:function(s){ var n = units(s).length;
        return s.off ? ['Retired', 'Not offered any more — no unit carries it'] : [n ? R.num(n) + ' unit' + (n === 1 ? '' : 's') + ' now' : 'No unit has it now', s.sys ? 'The product’s rules depend on it — rename or recolour it, it can’t be retired' : 'Added here — the product’s rules don’t depend on it']; },
      sections:function(s){
        var U = units(s), zs = {}; U.forEach(function(u){ zs[u.zone] = (zs[u.zone] || 0) + 1; });
        return [
          ['Details', [['Dimension', R.esc(DN[s.dim]), R.esc(DW[s.dim])], ['Shown as', sample(s)], ['Stored as', '<span class="mono">' + R.esc(s.v) + '</span>', 'never changes, so history and rules stay valid'], ['Colour', '<span class="sb ' + s.cls + '"><i></i>' + R.esc(CN[s.cls] || s.cls) + '</span>'], ['Meaning', R.esc(s.desc)],
            RULE[s.id] ? ['Rule', R.esc(RULE[s.id])] : null]],
          ['Other values in ' + DN[s.dim], '<ul class="sulist">' + M.statuses.filter(function(x){ return x.dim === s.dim && x !== s && !x.off; }).map(function(x){ return '<li><a href="?id=' + encodeURIComponent(x.id) + '">' + R.esc(x.label) + '</a><b class="mono">' + R.num(units(x).length) + '</b></li>'; }).join('') + '</ul>'],
          U.length ? ['Where they are', '<ul class="sulist">' + Object.keys(zs).sort(function(a, b){ return zs[b] - zs[a]; }).slice(0, 5).map(function(z){ return '<li><span>' + R.esc(R.zoneName(z)) + '</span><b class="mono">' + zs[z] + '</b></li>'; }).join('') + '</ul>'] : null
        ].filter(Boolean);
      }
    },
    actions:function(s){
      var A = [], n = units(s).length, h = regHref(s);
      if (n && h) A.push({ k:'units', label:'Open ' + R.num(n) + ' units →', href:h, prim:true });
      if (!s.sys && !s.off) A.push({ k:'retire', label:'Retire value', danger:true, run:n ? function(){ UI.toast('Can’t retire ' + s.label, n + ' units carry it now'); } : null,
        reason:{ title:'Retire ' + s.label, from:'Offered', to:'Retired', reasons:['No longer used', 'Merged into another value', 'Added by mistake'], go:function(r){ r.off = true; }, what:'Retired' } });
      if (s.off) A.push({ k:'back', label:'Bring back', prim:true, reason:{ title:'Bring back ' + s.label, from:'Retired', to:'Offered', reasons:['Needed again', 'Retired by mistake'], go:function(r){ r.off = false; }, what:'Brought back' } });
      return A;
    },
    fields:[
      { k:'dim', label:'Dimension', type:'select', req:true, fixed:true, opts:function(){ return M.STATUS_DIMS.map(function(d){ return [d[0], d[1]]; }); } },
      { k:'v', label:'Value', req:true, fixed:true, ph:'e.g. Awaiting parts', hint:'Stored on the unit and in its history — can’t be changed later' },
      { k:'label', label:'Shown as', req:true, ph:'e.g. Awaiting parts', hint:'The name people see on every screen' },
      { k:'cls', label:'Colour', type:'select', req:true, opts:function(){ return COL; }, hint:'Crimson, orange and amber are for states that need someone to act' },
      { k:'desc', label:'Meaning', req:true, ph:'One line, in plain words' }
    ],
    blank:function(){ return { dim:'maint', v:'', label:'', cls:'sc-orange', desc:'' }; },
    values:function(s){ return { dim:s.dim, v:s.v, label:s.label, cls:s.cls, desc:s.desc }; },
    check:function(v, s){
      var e = {}, val = String(v.v || '').trim(), lab = String(v.label || '').trim().toLowerCase();
      if (!s && val && M.statuses.some(function(x){ return x.dim === v.dim && x.v.toLowerCase() === val.toLowerCase(); })) e.v = val + ' already exists in ' + DN[v.dim];
      if (lab && M.statuses.some(function(x){ return x !== s && x.dim === v.dim && !x.off && x.label.toLowerCase() === lab; })) e.label = 'Another ' + DN[v.dim].toLowerCase() + ' value is shown as that';
      return e;
    },
    apply:function(s, v){
      if (!s){ s = { id:v.dim + ':' + v.v.trim(), dim:v.dim, v:v.v.trim(), sys:false }; M.statuses.push(s); }
      s.label = v.label.trim(); s.cls = v.cls; s.desc = v.desc.trim();
      if (window.PRI && PRI.applyStatuses) PRI.applyStatuses();
      return s;
    },
    addLabel:'+ Add value', addTitle:'New status value', addSub:'Pick the dimension, then name it', addAsk:['New process step', 'Agreed with operations', 'Asked for by an airline or owner'],
    reasons:['Clearer wording', 'Agreed with operations', 'Colour didn’t match the urgency', 'Correction'],
    csv:[['Dimension', function(s){ return DN[s.dim]; }], ['Value', function(s){ return s.v; }], ['Shown as', function(s){ return s.label; }], ['Colour', function(s){ return CN[s.cls]; }],
      ['Meaning', function(s){ return s.desc; }], ['Units now', function(s){ return units(s).length; }], ['Set by', function(s){ return s.sys ? 'Product rules' : 'Added here'; }], ['Retired', function(s){ return s.off ? 'yes' : ''; }]]
  });
})();
