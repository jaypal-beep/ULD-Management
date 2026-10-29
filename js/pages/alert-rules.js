/* Alert Rules — one rule per alert type: what triggers it, who gets it,
   how (in-app, push, push + sound, e-mail), and who it escalates to when
   nobody acknowledges in time. Severity is fixed per type (FRD §13) and
   shown, not edited; the clocks come from Thresholds Management. Built on
   the setup-list engine; rules are kept in MOCK.alertRules for the session.
   Critical rules can't be switched off. */
(function(){
  var M = window.MOCK, T = M.thrVals || {};
  var tv = function(k, d){ return T[k] != null ? T[k] : d; };
  var TRIG = {
    'Unserviceable allocation':'A unit marked unserviceable is assigned to a flight or built up',
    'Duplicate identity':'The same ULD ID is seen in two places at once',
    'Custodian / operator mismatch':'The holder seen at a handover differs from the holder on record',
    'Missing ULD':'Not seen anywhere for longer than ' + tv('missing', 72) + ' h (Missing after)',
    'Wrong location':'Seen in a zone other than the one on record, or crossing a geofence that is set to alert',
    'Damage detected':'The damage model sees likely damage at ' + tv('dmgInspect', 80) + '% confidence or more',
    'Inventory mismatch':'A zone count differs from the record',
    'Repair SLA breach':'A work order is open longer than ' + tv('repairSla', 48) + ' h; High at twice that',
    'Camera / sensor outage':'No frames for longer than ' + tv('camSilence', 5) + ' min (Camera silent after)',
    'Vision model drift':'Read accuracy falls below its baseline for a day',
    'Inbound vs outbound operator':'A unit leaves on a different operator than it arrived with'
  };
  var TO = {
    'Unserviceable allocation':['ULD Controller', 'Cargo Operations'], 'Duplicate identity':['ULD Controller'], 'Custodian / operator mismatch':['ULD Controller', 'Airline / ULD Owner'],
    'Missing ULD':['ULD Controller'], 'Wrong location':['ULD Controller', 'Ramp / Airside'], 'Damage detected':['ULD Inspector'], 'Inventory mismatch':['ULD Controller'],
    'Repair SLA breach':['Workshop / Maintenance'], 'Camera / sensor outage':['CV Operations'], 'Vision model drift':['CV Operations'], 'Inbound vs outbound operator':['ULD Controller', 'Airline / ULD Owner']
  };
  var CH = [['app', 'In-app'], ['push', 'Push'], ['sound', 'Push + sound'], ['mail', 'E-mail']], CHN = { app:'In-app', push:'Push', sound:'Push + sound', mail:'E-mail' };
  var LENS = { tracking:'Tracking', maintenance:'Serviceability', inventory:'Inventory' };
  var SEVCK = { p1:'damage', p2:'missing', p3:'review' }, SEVSB = { p1:'p1', p2:'p2', p3:'p3' };
  var ROLE_N = (M.roleDefs || []).filter(function(r){ return !r.locked; }).map(function(r){ return r.name; }); if (!ROLE_N.length) ROLE_N = ROLES;

  if (!M.alertRules){
    M.alertRules = Object.keys(PRI.TYPES).filter(function(k){ return k !== 'Misplaced ULD'; }).map(function(k, i){
      var p = PRI.TYPES[k].sev;
      return { id:'AR-' + (101 + i), type:k, sev:p, lens:PRI.TYPES[k].lens, to:TO[k] || ['ULD Controller'], esc:'Supervisor / Manager', escMin:PRI.SLA[p].ack, ch:p === 'p1' ? ['sound'] : p === 'p2' ? ['push'] : ['app'], on:true };
    });
  }
  var open = function(r){ return (M.alerts || []).filter(function(a){ return a.type === r.type || (r.type === 'Wrong location' && a.type === 'Misplaced ULD'); }); };
  var closed = function(r){ return (M.alertsClosed || []).filter(function(c){ return c.a && c.a.type === r.type; }).length; };
  /* geofences whose entering or leaving raises the Wrong location alert (set in Locations & Zones) */
  var geoAlerts = function(){ var L = []; (M.zones || []).forEach(function(z){ [null].concat(z.subs || []).forEach(function(s){ var g = M.fenceOf && M.fenceOf(z.id, s && s.id);
    if (g && (g.enter === 'alert' || g.leave === 'alert')) L.push({ z:z, s:s, g:g }); }); }); return L; };
  var sevName = function(r){ return PRI.SEV[r.sev] + (r.type === 'Repair SLA breach' ? ' → High' : ''); };

  SETUP.make({
    key:'alert-rules', title:'Alert Rules', noun:'rule', reg:'streg', det:'st-det', keep:['alertRules'], noAdd:true,
    href:function(r){ return 'admin/alert-rules.html?id=' + r.id; },
    hint:function(A){ var on = A.filter(function(r){ return r.on; }); return on.length + ' of ' + A.length + ' rules on · ' + R.num((M.alerts || []).length) + ' alerts open now'; },
    rows:function(){ return M.alertRules; },
    order:function(a, b){ return (a.on ? 0 : 1) - (b.on ? 0 : 1) || PRI.RANK[a.sev] - PRI.RANK[b.sev] || open(b).length - open(a).length; },
    tabs:[['all', 'All rules', function(r){ return r.on; }], ['p1', 'Critical', function(r){ return r.on && r.sev === 'p1'; }], ['p2', 'High', function(r){ return r.on && r.sev === 'p2'; }], ['p3', 'Medium', function(r){ return r.on && r.sev === 'p3'; }],
      ['noone', 'Nobody to escalate to', function(r){ return r.on && !r.esc; }, 'p1'], ['off', 'Switched off', function(r){ return !r.on; }]],
    filters:[{ id:'to', label:'Goes to', get:function(r){ return r.to; } }, { id:'lens', label:'Area', get:function(r){ return r.lens; }, name:function(k){ return LENS[k] || k; } }],
    search:function(r){ return r.type + ' ' + TRIG[r.type] + ' ' + r.to.join(' ') + ' ' + r.id; },
    placeholder:'Search alert type, trigger or role',
    dim:function(r){ return !r.on; },
    cols:[
      { h:'Alert', cell:function(r){ return '<b>' + R.esc(r.type) + '</b><span class="sub">' + R.esc(TRIG[r.type] || '') + '</span>'; } },
      { h:'Severity', cell:function(r){ return '<span class="vtag cchip c-' + SEVCK[r.sev] + '">' + sevName(r) + '</span>'; } },
      { h:'Goes to', cell:function(r){ return R.esc(r.to.join(', ')) + '<span class="sub">' + r.ch.map(function(c){ return CHN[c]; }).join(' · ') + '</span>'; } },
      { h:'Escalates', cls:'hide-sm', cell:function(r){ return r.esc ? R.esc(r.esc) + '<span class="sub">after ' + r.escMin + ' min without acknowledgement</span>' : '<b class="p1">Nobody</b>'; } },
      { h:'Open now', cls:'r', cell:function(r){ var n = open(r).length; return n ? '<b class="mono">' + n + '</b>' : '<span class="mute">—</span>'; } },
      { h:'Status', cell:function(r){ return r.on ? R.sb('On', 'ok') : R.sb('Switched off', 'idle'); } }
    ],
    view:{
      title:function(r){ return R.esc(r.type); },
      sub:function(r){ return r.id + ' · ' + (LENS[r.lens] || '') + ' · ' + PRI.SEV[r.sev]; },
      tone:function(r){ return !r.on ? 'busy' : !r.esc ? 'no' : 'ok'; },
      chips:function(r){ return '<span class="vtag cchip c-' + SEVCK[r.sev] + '">' + sevName(r) + '</span>' + (r.on ? R.sb('On', 'ok') : R.sb('Switched off', 'idle')); },
      verdict:function(r){ var n = open(r).length;
        return !r.on ? ['Switched off', 'This alert isn’t raised — the problem still shows on the unit'] : !r.esc ? ['Nobody to escalate to', 'If nobody acknowledges, it waits forever'] :
          [n ? n + ' open now' : 'None open now', 'To ' + r.to.join(', ') + ' · escalates to ' + r.esc + ' after ' + r.escMin + ' min']; },
      sections:function(r){
        var S = PRI.SLA[r.sev], O = open(r);
        return [
          ['Trigger', '<p class="tdoes">' + R.esc(TRIG[r.type] || '') + '.</p>'],
          r.type === 'Wrong location' ? ['Geofences that raise it', geoAlerts().length ? '<ul class="sulist">' + geoAlerts().map(function(x){
              return '<li><span><a href="locations.html?id=' + x.z.id + '">' + R.esc(x.g.name) + '</a> · ' + R.esc(x.z.short) + '</span><b>' + [x.g.enter === 'alert' ? 'entering' : '', x.g.leave === 'alert' ? 'leaving' : ''].filter(Boolean).join(' and ') + '</b></li>'; }).join('') + '</ul>'
            : '<p class="tdoes">None — set a geofence to alert in <a href="locations.html?tab=geo">Locations &amp; Zones</a>.</p>'] : null,
          ['Who and how', [['Goes to', R.esc(r.to.join(', '))], ['Channel', r.ch.map(function(c){ return CHN[c]; }).join(', ')], ['Escalates to', r.esc ? R.esc(r.esc) : '<b class="p1">Nobody</b>', r.esc ? 'after ' + r.escMin + ' min without acknowledgement' : '']]],
          ['Severity and clocks', [['Severity', sevName(r), 'fixed per alert type — not set here'], ['Acknowledge within', S.ack + ' min'], ['Resolve within', S.res >= 120 ? R.dur(S.res / 60) : S.res + ' min', 'change in Thresholds']]],
          O.length ? ['Open now', '<ul class="sulist">' + O.slice(0, 6).map(function(a){ return '<li><a href="../alerts.html?id=' + a.id + '">' + a.id + (a.uld ? ' · ' + R.uldId(a.uld) : '') + '</a><span>' + R.ago(a.min) + '</span></li>'; }).join('') + '</ul>'] : null,
          ['Last 24 h', [['Closed', closed(r) + '']]]
        ].filter(Boolean);
      }
    },
    actions:function(r){
      var A = [];
      if (open(r).length) A.push({ k:'alerts', label:'Open these alerts →', href:'../alerts.html?q=' + encodeURIComponent(r.type), prim:false });
      A.push({ k:'clocks', label:'Clocks in Thresholds →', href:'thresholds.html?tab=alerts' });
      if (r.on) A.push({ k:'off', label:'Switch off', danger:true, run:r.sev === 'p1' ? function(){ UI.toast('Critical alerts stay on', r.type + ' can’t be switched off — change who gets it instead'); } : null,
        reason:{ title:'Switch off ' + r.type, sub:'No new ' + r.type + ' alerts will be raised', from:'On', to:'Switched off', reasons:['Too many false alerts while tuning', 'Covered by another rule', 'Not used at this station'], go:function(x){ x.on = false; }, what:'Switched off' } });
      else A.push({ k:'on', label:'Switch on', prim:true, reason:{ title:'Switch on ' + r.type, from:'Switched off', to:'On', reasons:['Tuning finished', 'Needed again', 'Switched off by mistake'], go:function(x){ x.on = true; }, what:'Switched on' } });
      return A;
    },
    fields:[
      { k:'to', label:'Goes to', type:'chips', req:true, opts:function(){ return ROLE_N.map(function(n){ return [n, n]; }); } },
      { k:'ch', label:'Channel', type:'chips', req:true, opts:function(){ return CH; }, hint:'Push + sound wakes a phone; keep it for Critical' },
      { k:'esc', label:'Escalates to', type:'select', opts:function(){ return [['', 'Nobody']].concat(ROLE_N.map(function(n){ return [n, n]; })); } },
      { k:'escMin', label:'Escalate after', type:'number', unit:'min', min:1, max:1440, hint:'Minutes without an acknowledgement' }
    ],
    show:function(k, v){ return k !== 'escMin' || !!v.esc; },
    values:function(r){ return { to:r.to.slice(), ch:r.ch.slice(), esc:r.esc || '', escMin:r.escMin }; },
    blank:function(){ return {}; },
    check:function(v, r){ var e = {}; if (v.esc && !(+v.escMin > 0)) e.escMin = 'Enter the minutes'; if (r && r.sev === 'p1' && v.ch.indexOf('sound') < 0 && v.ch.indexOf('push') < 0) e.ch = 'Critical alerts need Push or Push + sound'; return e; },
    apply:function(r, v){ r.to = v.to.slice(); r.ch = v.ch.slice(); r.esc = v.esc || ''; r.escMin = v.esc ? +v.escMin : r.escMin; return r; },
    reasons:['Team changed', 'Too many people were getting it', 'Nobody was picking it up', 'Agreed with operations'],
    csv:[['Rule', function(r){ return r.id; }], ['Alert', function(r){ return r.type; }], ['Severity', sevName], ['Goes to', function(r){ return r.to.join(' / '); }], ['Channel', function(r){ return r.ch.map(function(c){ return CHN[c]; }).join(' / '); }],
      ['Escalates to', function(r){ return r.esc; }], ['After min', function(r){ return r.escMin; }], ['On', function(r){ return r.on ? 'yes' : 'no'; }], ['Open now', function(r){ return open(r).length; }]]
  });
})();
