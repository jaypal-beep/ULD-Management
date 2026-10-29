/* People who sign in to the console and the mobile app, and what each may
   see and do. One role per person (the role decides the screens and actions),
   plus a scope: which terminals and which owners' units they work on.
     status · Active · Invited (sign-up link sent, not used yet) · Locked
              (too many failed sign-ins, or locked by an admin) · Deactivated
     sign   · the short name shown on every record they touch ("R. Menon")
   A person who hasn't signed in for 30 days is "dormant" and comes up for
   an access review (BR-014). Changes are kept in MOCK.userLog and show in the
   Audit Trail. Loaded after data/events.js and before js/persist.js. (MOCK.users) */
(function(){
  var M = window.MOCK, NOW = Date.now(), MIN = 60000, HR = 3600e3, DAY = 24 * HR;
  var ALL_T = M.terminals.map(function(t){ return t.id; });

  /* name · role · organisation · terminals · owners ('*' = all) · status · last sign-in (h ago) · MFA · device */
  var P = [
    ['Rahul Menon',      'ULD Controller',         'BOM', '*', '*', 'Active', .3,  true,  'Console · Chrome'],
    ['Aamir Khan',       'ULD Controller',         'BOM', '*', '*', 'Active', 1.2, true,  'Console · Edge'],
    ['Sneha Iyer',       'Ramp / Airside',         'SGS', ['T1', 'T2', 'APRON'], '*', 'Active', .6, true, 'Mobile · Android'],
    ['Mohan Rao',        'Cargo Operations',       'BCT', ['CARGO'], '*', 'Active', 2.5, true, 'Console · Chrome'],
    ['Farah Shaikh',     'Supervisor / Manager',   'BOM', '*', '*', 'Active', .1,  true,  'Console · Chrome'],
    ['Joseph Fernandes', 'Workshop / Maintenance', 'BOM', ['MRO'], '*', 'Active', .8, true, 'Console · Chrome'],
    ['Ravi Pillai',      'Ramp / Airside',         'ACH', ['APRON', 'T2'], '*', 'Active', .4, false, 'Mobile · Android'],
    ['Priya Nair',       'ULD Inspector',          'BOM', ['MRO', 'CARGO'], '*', 'Active', 3.1, true, 'Mobile · iOS'],
    ['Vikram Desai',     'CV Operations',          'BOM', '*', '*', 'Active', 1.7, true,  'Console · Chrome'],
    ['Kavita Joshi',     'APOC / AOCC',            'BOM', '*', '*', 'Active', 5.2, true,  'Console · Edge'],
    ['Arjun Kulkarni',   'Baggage Operations',     'SGS', ['T1', 'T2'], '*', 'Active', 6.5, true, 'Console · Chrome'],
    ['Meera Pillai',     'Auditor',                'BOM', '*', '*', 'Active', 50,  true,  'Console · Chrome'],
    ['Sanjay Patil',     'Ramp / Airside',         'SGS', ['T1', 'APRON'], '*', 'Active', 9, true, 'Mobile · Android'],
    ['Deepa Shetty',     'Cargo Operations',       'ACH', ['CARGO'], '*', 'Active', 11, true, 'Console · Chrome'],
    ['Nitin Gawde',      'Workshop / Maintenance', 'BOM', ['MRO'], '*', 'Active', 20, true, 'Mobile · Android'],
    ['Imran Qureshi',    'ULD Inspector',          'SGS', ['MRO', 'T2'], '*', 'Active', 26, false, 'Mobile · Android'],
    ['Anita D’Souza',    'Baggage Operations',     'ACH', ['T2'], '*', 'Active', 4.4, true, 'Console · Chrome'],
    ['Rohan Bhatt',      'Ramp / Airside',         'BCT', ['CARGO', 'APRON'], '*', 'Active', 14, true, 'Mobile · iOS'],
    ['Suresh Kumar',     'CV Operations',          'BOM', '*', '*', 'Active', 30, true,  'Console · Chrome'],
    ['Lata Chavan',      'Cargo Operations',       'BCT', ['CARGO'], '*', 'Active', 7.5, true, 'Console · Edge'],
    ['Captain R. Sethi', 'Airline / ULD Owner',    'AI',  '*', ['AI', 'IX'], 'Active', 18, true, 'Console · Safari'],
    ['Neha Kapoor',      'Airline / ULD Owner',    '6E',  '*', ['6E'], 'Active', 40, true, 'Console · Chrome'],
    ['Omar Al Hashimi',  'Airline / ULD Owner',    'EK',  '*', ['EK'], 'Active', 70, true, 'Console · Chrome'],
    ['Fatima Al Thani',  'Airline / ULD Owner',    'QR',  '*', ['QR'], 'Active', 8 * 24, true, 'Console · Edge'],
    ['Daniel Weber',     'Airline / ULD Owner',    'LH',  '*', ['LH'], 'Active', 36 * 24, true, 'Console · Chrome'],
    ['Tan Wei Ming',     'Airline / ULD Owner',    'SQ',  '*', ['SQ'], 'Active', 44 * 24, false, 'Console · Chrome'],
    ['Pooja Mehta',      'Supervisor / Manager',   'SGS', ['T1', 'T2', 'APRON'], '*', 'Active', 2.2, true, 'Console · Chrome'],
    ['Harish Naik',      'Supervisor / Manager',   'ACH', ['T2', 'CARGO'], '*', 'Active', 12, true, 'Console · Edge'],
    ['Ganesh More',      'Ramp / Airside',         'SGS', ['T1'], '*', 'Active', 33 * 24, false, 'Mobile · Android'],
    ['Kiran Salvi',      'Ramp / Airside',         'ACH', ['T2', 'APRON'], '*', 'Active', 52 * 24, true, 'Mobile · Android'],
    ['Ajay Thakur',      'Baggage Operations',     'SGS', ['T1'], '*', 'Active', 31 * 24, true, 'Console · Chrome'],
    ['Shweta Rane',      'ULD Inspector',          'BOM', ['MRO'], '*', 'Locked', 3, true, 'Mobile · iOS', { why:'5 wrong passwords in a row', fails:5 }],
    ['Manoj Yadav',      'Ramp / Airside',         'BCT', ['CARGO', 'APRON'], '*', 'Locked', 26, false, 'Mobile · Android', { why:'Locked by F. Shaikh · lost handheld reported', fails:0 }],
    ['Rekha Sawant',     'Cargo Operations',       'BCT', ['CARGO'], '*', 'Locked', 50, true, 'Console · Chrome', { why:'5 wrong passwords in a row', fails:5 }],
    ['Aditya Rao',       'CV Operations',          'BOM', '*', '*', 'Invited', null, false, '', { sent:5 }],
    ['Sunita Gupta',     'Workshop / Maintenance', 'BOM', ['MRO'], '*', 'Invited', null, false, '', { sent:30 }],
    ['Karan Malhotra',   'Airline / ULD Owner',    'EY',  '*', ['EY'], 'Invited', null, false, '', { sent:4 * 24 }],
    ['Emily Clarke',     'Airline / ULD Owner',    'BA',  '*', ['BA'], 'Invited', null, false, '', { sent:9 * 24, expired:true }],
    ['Vinod Jadhav',     'Ramp / Airside',         'SGS', ['T1', 'APRON'], '*', 'Invited', null, false, '', { sent:20 }],
    ['Prakash Shinde',   'Ramp / Airside',         'ACH', ['APRON'], '*', 'Deactivated', 70 * 24, false, 'Mobile · Android', { why:'Left the company', by:'P. Mehta', ago:60 * 24 }],
    ['Leena Fernandes',  'Cargo Operations',       'BCT', ['CARGO'], '*', 'Deactivated', 120 * 24, true, 'Console · Chrome', { why:'Moved to another station', by:'F. Shaikh', ago:100 * 24 }],
    ['Marc Tremblay',    'Airline / ULD Owner',    'AC',  '*', ['AC'], 'Deactivated', 95 * 24, true, 'Console · Chrome', { why:'Owner contact changed', by:'Master Admin', ago:80 * 24 }]
  ];
  var ORG = { BOM:'Airport operator' };
  M.orgName = function(c){ return ORG[c] || (M.partyName ? M.partyName(c) : ((M.handlers.filter(function(h){ return h.code === c; })[0] || M.ownerById[c] || {}).name || c)); };
  function sign(n){ var p = n.replace(/^Captain\s+/, '').split(' '); return p.length > 1 && p[0].length > 2 ? p[0][0] + '. ' + p.slice(1).join(' ') : n.replace(/^Captain\s+/, ''); }
  function mail(n, org){ var p = n.replace(/^Captain\s+/, '').replace(/[’'.]/g, '').toLowerCase().split(' ');
    var dom = { BOM:'bomairport.example', SGS:'skyline-gs.example', ACH:'aerocare.example', BCT:'bomcargo.example' }[org] || (org.toLowerCase() + '-uld.example');
    return p[0] + '.' + p[p.length - 1] + '@' + dom; }

  M.users = P.map(function(p, i){
    var x = p[9] || {};
    return {
      id:'U-' + (1001 + i), name:p[0], sign:sign(p[0]), email:mail(p[0], p[2]), phone:'+91 98' + String(20000000 + i * 734581).slice(0, 8),
      role:p[1], org:p[2], terminals:p[3] === '*' ? ALL_T.slice() : p[3], owners:p[4], status:p[5],
      last:p[6] == null ? null : NOW - p[6] * HR, mfa:p[7], device:p[8], fails:x.fails || 0,
      created:NOW - (p[5] === 'Invited' ? (x.sent || 1) * HR : (200 + i * 17) * DAY),
      lock:p[5] === 'Locked' ? { why:x.why, at:NOW - (p[6] || 1) * HR + 20 * MIN } : null,
      invite:p[5] === 'Invited' ? { at:NOW - (x.sent || 1) * HR, by:i % 2 ? 'F. Shaikh' : 'Master Admin', expired:!!x.expired } : null,
      off:p[5] === 'Deactivated' ? { why:x.why, by:x.by, at:NOW - x.ago * HR } : null,
      reviewed:null
    };
  });
  M.userById = {}; M.users.forEach(function(u){ M.userById[u.id] = u; });

  /* seeded history: the last few account changes, so the Audit Trail and the panel have something to show */
  var by = function(n){ return M.users.filter(function(u){ return u.name === n; })[0]; };
  M.userLog = [
    { at:NOW - 3 * HR + 20 * MIN, who:'System', user:by('Shweta Rane').id, what:'Locked', from:'Active', to:'Locked', reason:'5 wrong passwords in a row' },
    { at:NOW - 26 * HR + 20 * MIN, who:'F. Shaikh', user:by('Manoj Yadav').id, what:'Locked', from:'Active', to:'Locked', reason:'Lost handheld reported' },
    { at:NOW - 5 * HR, who:'Master Admin', user:by('Aditya Rao').id, what:'Invited', from:'—', to:'Invited · CV Operations', reason:'New joiner' },
    { at:NOW - 30 * HR, who:'F. Shaikh', user:by('Sunita Gupta').id, what:'Invited', from:'—', to:'Invited · Workshop / Maintenance', reason:'New joiner' },
    { at:NOW - 2 * DAY, who:'Master Admin', user:by('Pooja Mehta').id, what:'Role changed', from:'Ramp / Airside', to:'Supervisor / Manager', reason:'Promotion' },
    { at:NOW - 4 * DAY, who:'F. Shaikh', user:by('Ravi Pillai').id, what:'Scope changed', from:'Apron', to:'Apron, Terminal 2', reason:'Covers Terminal 2 stands' }
  ];
})();
