/* Owners & Operators — the airlines that own units and the ground handlers
   that hold them. Built on the setup-list engine. For each party: units
   owned and held, people who sign in for them, open custody transfers, the
   owner's repair-cost approval limit (Workshop uses it) and who they may
   interline with. A party can be suspended only when it owns and holds
   nothing. */
(function(){
  var M = window.MOCK, MIN = 60000;
  function rows(){
    return M.owners.map(function(o){ o.id = o.code; o.kind = 'Airline'; return o; })
      .concat(M.handlers.map(function(h){ h.id = h.code; h.kind = 'Ground handler'; return h; }));
  }
  var owned = function(p){ return M.ulds.filter(function(u){ return u.owner === p.code; }); };
  var held = function(p){ return M.ulds.filter(function(u){ return u.custodian === p.code && u.zone !== 'FLT'; }); };
  var people = function(p){ return (M.users || []).filter(function(u){ return u.org === p.code && u.status !== 'Deactivated'; }); };
  var openT = function(p){ return (M.transfers || []).filter(function(t){ return (t.from === p.code || t.to === p.code) && (t.status === 'Pending' || t.status === 'Disputed'); }); };
  var contact = function(p){ return p.contact || (p.code.toLowerCase() + '.uld-control@' + (p.kind === 'Airline' ? p.code.toLowerCase() + '-uld' : 'handling') + '.example'); };
  var limit = function(p){ return p.costLimit || M.maint.threshold; };
  var inr = function(v){ return '₹' + Number(v).toLocaleString('en-IN'); };
  var KIND = { 'Airline':'custody', 'Ground handler':'per' };
  var mism = function(p){ return (M.alerts || []).filter(function(a){ return /Custodian|operator/.test(a.type) && a.uld && M.ulds.some(function(u){ return u.id === a.uld && (u.owner === p.code || u.custodian === p.code); }); }).length; };

  SETUP.make({
    key:'owners', title:'Owners & Operators', noun:'party', nouns:'parties', reg:'streg', det:'st-det', keep:['owners', 'handlers'],
    href:function(p){ return 'admin/owners.html?id=' + p.code; },
    hint:function(A){ return M.owners.length + ' airlines · ' + M.handlers.length + ' ground handlers · ' + A.filter(function(p){ return p.suspended; }).length + ' suspended'; },
    rows:rows,
    order:function(a, b){ return (a.suspended ? 1 : 0) - (b.suspended ? 1 : 0) || a.kind.localeCompare(b.kind) || owned(b).length + held(b).length - owned(a).length - held(a).length; },
    tabs:[['all', 'All parties', function(p){ return !p.suspended; }], ['Airline', 'Airlines', function(p){ return !p.suspended && p.kind === 'Airline'; }], ['Ground handler', 'Ground handlers', function(p){ return !p.suspended && p.kind === 'Ground handler'; }],
      ['issues', 'Custody issues', function(p){ return !p.suspended && (mism(p) > 0 || openT(p).some(function(t){ return t.status === 'Disputed'; })); }, 'p1'], ['suspended', 'Suspended', function(p){ return !!p.suspended; }]],
    filters:[{ id:'interline', label:'Interlines with', get:function(p){ return p.interline || []; }, name:function(c){ return c + ' · ' + ((M.ownerById[c] || {}).name || c); } }],
    search:function(p){ return p.code + ' ' + p.name + ' ' + p.kind + ' ' + contact(p); },
    placeholder:'Search code, name or contact',
    dim:function(p){ return p.suspended; },
    cols:[
      { h:'Party', cell:function(p){ return '<span class="lo"><b class="mono">' + p.code + '</b></span><span class="sub">' + R.esc(p.name) + '</span>'; } },
      { h:'Kind', cell:function(p){ return '<span class="vtag cchip c-' + KIND[p.kind] + '">' + p.kind + '</span>'; } },
      { h:'Owns', cls:'r', cell:function(p){ var n = owned(p).length; return n ? '<b class="mono">' + n + '</b>' : '<span class="mute">—</span>'; } },
      { h:'Holds now', cls:'r', cell:function(p){ var n = held(p).length; return n ? '<b class="mono">' + n + '</b>' : '<span class="mute">—</span>'; } },
      { h:'People', cls:'r hide-sm', cell:function(p){ return '<span class="mono">' + people(p).length + '</span>'; } },
      { h:'Repair approval above', cls:'r hide-md', cell:function(p){ return p.kind === 'Airline' ? '<span class="mono">' + inr(limit(p)) + '</span>' + (p.costLimit ? '' : '<span class="sub">default</span>') : '<span class="mute">—</span>'; } },
      { h:'Status', cell:function(p){ var m = mism(p), d = openT(p).filter(function(t){ return t.status === 'Disputed'; }).length;
        return p.suspended ? R.sb('Suspended', 'idle') : m ? R.sb(m + ' custody alert' + (m > 1 ? 's' : ''), 'p1') : d ? R.sb(d + ' disputed', 'p2') : R.sb('Active', 'ok'); } }
    ],
    view:{
      title:function(p){ return p.code + ' · ' + R.esc(p.name); },
      sub:function(p){ return p.kind + ' · ' + R.esc(contact(p)); },
      tone:function(p){ return p.suspended ? 'busy' : mism(p) ? 'no' : 'ok'; },
      chips:function(p){ return '<span class="vtag cchip c-' + KIND[p.kind] + '">' + p.kind + '</span>' + (p.suspended ? R.sb('Suspended', 'idle') : ''); },
      verdict:function(p){
        var o = owned(p).length, h = held(p).length, m = mism(p);
        if (p.suspended) return ['Suspended', 'Can’t receive transfers or be chosen as owner'];
        if (m) return [m + ' custody alert' + (m > 1 ? 's' : '') + ' on their units', 'The holder on record doesn’t match what was seen'];
        return [(p.kind === 'Airline' ? o + ' units owned' : h + ' units held'), p.kind === 'Airline' ? h + ' held by them right now · the rest with handlers or in flight' : 'for ' + Object.keys(held(p).reduce(function(x, u){ x[u.owner] = 1; return x; }, {})).length + ' airlines'];
      },
      sections:function(p){
        var H = held(p), byOwner = H.reduce(function(x, u){ x[u.owner] = (x[u.owner] || 0) + 1; return x; }, {}), PP = people(p), T = openT(p);
        return [
          ['Details', [['Code', '<b class="mono">' + p.code + '</b>'], ['Kind', p.kind], ['Contact', R.esc(contact(p))],
            p.kind === 'Airline' ? ['Repair approval above', inr(limit(p)), p.costLimit ? 'their own limit' : 'the default limit (Thresholds)'] : null,
            p.kind === 'Airline' ? ['Interlines with', (p.interline || []).length ? (p.interline || []).map(function(c){ return c; }).join(', ') : '<span class="mute">no one</span>'] : null]],
          H.length && p.kind !== 'Airline' ? ['Holding for', '<ul class="sulist">' + Object.keys(byOwner).sort(function(a, b){ return byOwner[b] - byOwner[a]; }).slice(0, 6).map(function(c){ return '<li><span>' + c + ' · ' + R.esc((M.ownerById[c] || {}).name || c) + '</span><b class="mono">' + byOwner[c] + '</b></li>'; }).join('') + '</ul>'] : null,
          ['People who sign in for them', PP.length ? '<ul class="sulist">' + PP.slice(0, 6).map(function(u){ return '<li><a href="users.html?id=' + u.id + '">' + R.esc(u.name) + '</a><span>' + R.esc(u.role) + '</span></li>'; }).join('') + '</ul>' + (PP.length > 6 ? '<p class="mute">+ ' + (PP.length - 6) + ' more</p>' : '') : '<p class="mute">Nobody yet.</p>'],
          T.length ? ['Open handovers', '<ul class="sulist">' + T.slice(0, 5).map(function(t){ return '<li><a href="../transfers.html?id=' + t.id + '">' + t.id + ' · ' + t.from + ' → ' + t.to + '</a><span class="' + (t.status === 'Disputed' ? 'p1' : '') + '">' + t.status + '</span></li>'; }).join('') + '</ul>'] : null
        ].filter(Boolean);
      }
    },
    actions:function(p){
      var A = [], busy = owned(p).length + held(p).length;
      A.push({ k:'units', label:'Open their units in the Registry →', prim:true, href:'../uld-list.html?' + (p.kind === 'Airline' ? 'owner=' : 'custodian=') + p.code });
      A.push({ k:'people', label:'People →', href:'users.html?org=' + p.code });
      if (!p.suspended) A.push({ k:'suspend', label:'Suspend', danger:true, run:busy ? function(){ UI.toast('Can’t suspend ' + p.code, busy + ' units are still owned or held by them — transfer them first'); } : null,
        reason:{ title:'Suspend ' + p.name, from:'Active', to:'Suspended', reasons:['Contract ended', 'No longer at this station', 'Created by mistake'], go:function(r){ r.suspended = true; }, what:'Suspended' } });
      else A.push({ k:'react', label:'Reactivate', prim:true, reason:{ title:'Reactivate ' + p.name, from:'Suspended', to:'Active', reasons:['New contract', 'Suspended by mistake'], go:function(r){ r.suspended = false; }, what:'Reactivated' } });
      return A;
    },
    fields:[
      { k:'kind', label:'Kind', type:'select', req:true, fixed:true, opts:function(){ return [['Airline', 'Airline (owns units)'], ['Ground handler', 'Ground handler (holds units)']]; } },
      { k:'code', label:'Code', req:true, fixed:true, ph:'e.g. TK', hint:'Airline: the 2-character IATA code · handler: 3 letters' },
      { k:'name', label:'Name', req:true, ph:'e.g. Turkish Airlines' },
      { k:'contact', label:'ULD control e-mail', ph:'name@company.example' },
      { k:'costLimit', label:'Repair approval above', type:'number', unit:'₹', min:0, max:1000000, hint:'Leave empty to use the default limit from Thresholds' },
      { k:'interline', label:'Interlines with', type:'chips', opts:function(v){ return M.owners.filter(function(o){ return o.code !== v.code; }).map(function(o){ return [o.code, o.code + ' · ' + o.name]; }); }, hint:'Units may move between these airlines without a return first' }
    ],
    show:function(k, v){ return v.kind === 'Airline' || (k !== 'costLimit' && k !== 'interline'); },
    blank:function(){ return { kind:'Airline', code:'', name:'', contact:'', costLimit:'', interline:[] }; },
    values:function(p){ return { kind:p.kind, code:p.code, name:p.name, contact:p.contact || '', costLimit:p.costLimit || '', interline:(p.interline || []).slice() }; },
    check:function(v, p){
      var e = {}, c = String(v.code || '').trim().toUpperCase();
      if (!p){ if (v.kind === 'Airline' ? !/^[A-Z0-9]{2}$/.test(c) : !/^[A-Z]{3}$/.test(c)) e.code = v.kind === 'Airline' ? 'Two characters, e.g. TK' : 'Three letters, e.g. GHS';
        else if (rows().some(function(x){ return x.code === c; })) e.code = c + ' already exists'; }
      if (v.contact && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(v.contact)) e.contact = 'Enter an e-mail address';
      return e;
    },
    apply:function(p, v){
      if (!p){ p = { code:String(v.code).trim().toUpperCase(), name:v.name.trim(), w:0 }; (v.kind === 'Airline' ? M.owners : M.handlers).push(p); p.id = p.code; p.kind = v.kind; }
      p.name = v.name.trim(); p.contact = v.contact.trim() || undefined;
      if (p.kind === 'Airline'){ p.costLimit = v.costLimit === '' || v.costLimit == null ? undefined : +v.costLimit; p.interline = (v.interline || []).slice(); }
      return p;
    },
    reasons:['Correction', 'New contract', 'Changed by the airline', 'Agreed with operations'],
    csv:[['Code', function(p){ return p.code; }], ['Name', function(p){ return p.name; }], ['Kind', function(p){ return p.kind; }], ['Owns', function(p){ return owned(p).length; }], ['Holds', function(p){ return held(p).length; }],
      ['Repair approval above', function(p){ return p.kind === 'Airline' ? limit(p) : ''; }], ['Contact', contact], ['Status', function(p){ return p.suspended ? 'Suspended' : 'Active'; }]]
  });
})();
