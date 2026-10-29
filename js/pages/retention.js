/* Data Retention — how long each kind of data is kept and what happens at
   the end (delete, archive, anonymise), including camera video and damage
   evidence. Each class has a minimum it can't go below (legal or contract)
   and can be put on legal hold, which stops any purge. Built on the
   setup-list engine; policies kept in MOCK.retention for the session. */
(function(){
  var M = window.MOCK, DAY = 864e5;
  var U = { d:['day', 1], m:['month', 30], y:['year', 365] };
  var days = function(n, u){ return n * U[u][1]; };
  var span = function(n, u){ return n + ' ' + U[u][0] + (n === 1 ? '' : 's'); };
  var END = [['delete', 'Delete'], ['archive', 'Move to archive'], ['anon', 'Anonymise']], EN = { delete:'Delete', archive:'Move to archive', anon:'Anonymise' };
  var GRP = { ev:'Evidence & video', rec:'Records', ppl:'People' };
  if (!M.retention) M.retention = [
    ['audit', 'Audit trail', 'rec', 'Every change, who made it and why — append-only', 7, 'y', 'archive', 7, 'y', 'Aviation records rule', 2.1],
    ['wo', 'Work orders and repairs', 'rec', 'Diagnosis, parts, costs, release to service', 7, 'y', 'archive', 5, 'y', 'MRO contract', 0.8],
    ['insp', 'Inspection records', 'rec', 'Checklist answers and sign-offs per unit', 5, 'y', 'archive', 3, 'y', 'Owner requirement', 0.4],
    ['custody', 'Custody receipts', 'rec', 'Handover receipts with both signatures', 7, 'y', 'archive', 7, 'y', 'LUC / billing disputes', 0.2],
    ['loc', 'Location history', 'rec', 'Every sighting and move of every unit', 2, 'y', 'delete', 1, 'y', 'Operations', 46],
    ['alerts', 'Alerts', 'rec', 'Raised, acknowledged and closed alerts', 2, 'y', 'delete', 1, 'y', 'Operations', 1.3],
    ['reads', 'Camera read events', 'ev', 'Each ID read with confidence and frame link', 90, 'd', 'delete', 30, 'd', 'Model retraining', 310],
    ['video', 'Camera video', 'ev', 'Continuous footage from every camera', 30, 'd', 'delete', 14, 'd', 'Security / privacy policy', 9400],
    ['dmg', 'Damage evidence images', 'ev', 'Photos and AI crops behind damage findings', 2, 'y', 'archive', 2, 'y', 'Owner claims', 620],
    ['exports', 'Report exports', 'rec', 'CSV / XLSX / PDF files people downloaded or scheduled', 90, 'd', 'delete', 0, 'd', 'Housekeeping', 3.2],
    ['accounts', 'Deactivated accounts', 'ppl', 'Name and e-mail of people who left; their records keep the short name', 1, 'y', 'anon', 0, 'd', 'Privacy policy', 0.01],
    ['mobile', 'Mobile offline cache', 'ppl', 'Scans waiting on handhelds without signal', 7, 'd', 'delete', 1, 'd', 'Device policy', 0.05]
  ].map(function(r){ return { id:r[0], n:r[1], g:r[2], what:r[3], keep:r[4], unit:r[5], end:r[6], minK:r[7], minU:r[8], basis:r[9], gb:r[10], hold:null }; });
  var fmtGb = function(g){ return g >= 1000 ? (g / 1000).toFixed(1) + ' TB' : g >= 1 ? g.toFixed(g >= 10 ? 0 : 1) + ' GB' : Math.round(g * 1000) + ' MB'; };
  var next = function(r){ var d = new Date(Date.now() + DAY); return d.getUTCDate() + ' ' + ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getUTCMonth()] + ' · 02:00'; };
  var atMin = function(r){ return days(r.keep, r.unit) === days(r.minK, r.minU) && r.minK > 0; };

  SETUP.make({
    key:'retention', title:'Data Retention', noun:'data class', nouns:'data classes', reg:'streg', det:'st-det', keep:['retention'], noAdd:true,
    href:function(r){ return 'admin/retention.html?id=' + r.id; },
    hint:function(A){ return A.length + ' data classes · ' + fmtGb(A.reduce(function(a, r){ return a + r.gb; }, 0)) + ' stored · ' + A.filter(function(r){ return r.hold; }).length + ' on legal hold · purge runs nightly at 02:00'; },
    rows:function(){ return M.retention; },
    order:function(a, b){ return (b.hold ? 1 : 0) - (a.hold ? 1 : 0) || Object.keys(GRP).indexOf(a.g) - Object.keys(GRP).indexOf(b.g) || b.gb - a.gb; },
    tabs:[['all', 'All data'], ['ev', 'Evidence & video', function(r){ return r.g === 'ev'; }], ['rec', 'Records', function(r){ return r.g === 'rec'; }], ['ppl', 'People', function(r){ return r.g === 'ppl'; }],
      ['hold', 'On legal hold', function(r){ return !!r.hold; }, 'p2'], ['min', 'At the minimum', function(r){ return atMin(r); }]],
    filters:[{ id:'end', label:'At the end', get:function(r){ return r.end; }, name:function(k){ return EN[k]; } }],
    search:function(r){ return r.n + ' ' + r.what + ' ' + r.basis; },
    placeholder:'Search data, purpose or basis',
    cols:[
      { h:'Data', cell:function(r){ return '<b>' + R.esc(r.n) + '</b><span class="sub">' + R.esc(r.what) + '</span>'; } },
      { h:'Kept for', cls:'r', cell:function(r){ return '<b class="mono">' + span(r.keep, r.unit) + '</b><span class="sub">min ' + (r.minK ? span(r.minK, r.minU) : 'none') + '</span>'; } },
      { h:'Then', cell:function(r){ return EN[r.end]; } },
      { h:'Stored', cls:'r hide-sm', cell:function(r){ return '<span class="mono">' + fmtGb(r.gb) + '</span>'; } },
      { h:'Basis', cls:'hide-md', cell:function(r){ return R.esc(r.basis); } },
      { h:'Status', cell:function(r){ return r.hold ? R.sb('Legal hold', 'p2') : R.sb('Purging on schedule', 'ok'); } }
    ],
    view:{
      title:function(r){ return R.esc(r.n); },
      sub:function(r){ return GRP[r.g] + ' · ' + fmtGb(r.gb) + ' stored'; },
      tone:function(r){ return r.hold ? 'busy' : 'ok'; },
      chips:function(r){ return '<span class="vtag cchip c-' + ({ ev:'ai', rec:'review', ppl:'custody' })[r.g] + '">' + GRP[r.g] + '</span>' + (r.hold ? R.sb('Legal hold', 'p2') : ''); },
      verdict:function(r){ return r.hold ? ['On legal hold — nothing is purged', R.esc(r.hold.why) + ' · since ' + R.ago((Date.now() - r.hold.at) / 60000) + ' · by ' + R.esc(r.hold.by)] :
        ['Kept for ' + span(r.keep, r.unit) + ', then ' + EN[r.end].toLowerCase(), 'Next purge ' + next(r)]; },
      sections:function(r){
        return [
          ['Policy', [['Kept for', '<b>' + span(r.keep, r.unit) + '</b>'], ['Then', EN[r.end]], ['Minimum', r.minK ? span(r.minK, r.minU) : 'none', 'can’t be set lower · ' + R.esc(r.basis)], ['Append-only', r.id === 'audit' ? 'Yes — entries are never edited' : 'No']]],
          ['Storage', [['Stored now', fmtGb(r.gb)], ['Next purge', r.hold ? '<b class="p2">held</b>' : next(r)]]]
        ];
      }
    },
    actions:function(r){
      return [r.hold ? { k:'release', label:'Release the hold', prim:false, reason:{ title:'Release the hold on ' + r.n, sub:'Purging restarts at the next nightly run', from:'Legal hold', to:'Purging on schedule', reasons:['Case closed', 'Claim settled', 'Hold placed by mistake'], go:function(x){ x.hold = null; }, what:'Hold released' } } :
        { k:'hold', label:'Put on legal hold', reason:{ title:'Put ' + r.n + ' on legal hold', sub:'Nothing in this class is deleted or archived until released', from:'Purging on schedule', to:'Legal hold', reasons:['Insurance claim', 'Owner dispute', 'Investigation', 'Regulator request'],
          go:function(x, why){ x.hold = { why:why, by:'Master Admin', at:Date.now() }; }, what:'Put on legal hold' } }];
    },
    fields:[
      { k:'keep', label:'Keep for', type:'number', req:true, min:1, max:120 },
      { k:'unit', label:'Unit', type:'select', req:true, opts:function(){ return [['d', 'days'], ['m', 'months'], ['y', 'years']]; } },
      { k:'end', label:'Then', type:'select', req:true, opts:function(){ return END; } }
    ],
    values:function(r){ return { keep:r.keep, unit:r.unit, end:r.end }; },
    blank:function(){ return {}; },
    check:function(v, r){ var e = {}; if (r && r.minK && days(+v.keep, v.unit) < days(r.minK, r.minU)) e.keep = 'Can’t be less than ' + span(r.minK, r.minU) + ' (' + r.basis + ')';
      if (r && r.id === 'audit' && v.end === 'delete') e.end = 'The audit trail is archived, never deleted'; return e; },
    apply:function(r, v){ r.keep = +v.keep; r.unit = v.unit; r.end = v.end; return r; },
    reasons:['Policy changed', 'Storage cost', 'Owner or contract requirement', 'Legal advice'],
    csv:[['Data', function(r){ return r.n; }], ['Kept for', function(r){ return span(r.keep, r.unit); }], ['Then', function(r){ return EN[r.end]; }], ['Minimum', function(r){ return r.minK ? span(r.minK, r.minU) : ''; }],
      ['Basis', function(r){ return r.basis; }], ['Stored', function(r){ return fmtGb(r.gb); }], ['Legal hold', function(r){ return r.hold ? r.hold.why : ''; }]]
  });
})();
