/* Integrations — every system the console exchanges data with: what comes
   in or goes out, how, how fresh it is, and the interfaces the FRD still
   lists as gaps (shown as "Not connected yet", not hidden). Built on the
   setup-list engine; MOCK.integrations is kept for the session, so a fix here
   (retry the queue, resume) also clears the Admin Overview row. */
(function(){
  var M = window.MOCK, MIN = 60000;
  var EXTRA = {
    'Vision / CV platform':{ dir:'in', how:'Event stream', ep:'cv-events.bom.example:443', today:84210, contact:'CV Operations' },
    'AODB / TAM / APOC':{ dir:'in', how:'REST API', ep:'aodb.bom.example/api/v2', today:4120, contact:'APOC IT' },
    'Cargo WMS':{ dir:'both', how:'REST API', ep:'wms.bomcargo.example/uld', today:2380, contact:'BOM Cargo IT' },
    'CPM / UCM messages':{ dir:'both', how:'Type B messages', ep:'SITA · BOMUDXH', today:2411, contact:'Message desk' },
    'Airline DCS':{ dir:'in', how:'REST API', ep:'dcs-gateway.example/bags', today:1890, contact:'Airline IT' },
    'SSO / Identity':{ dir:'in', how:'SAML sign-in', ep:'login.bomairport.example', today:312, contact:'Airport IT' }
  };
  var PLANNED = [
    { n:'RFID / BLE gateway', s:'none', d:'Planned — tag reads from the cargo gates', r:'—', dir:'in', how:'MQTT', ep:'', today:0, contact:'Airport IT', gap:true },
    { n:'Airline ULD system (owner feed)', s:'none', d:'Planned — owners’ own stock and repair records', r:'—', dir:'both', how:'REST API', ep:'', today:0, contact:'Airline IT', gap:true },
    { n:'MRO / repair vendor', s:'none', d:'Planned — external repair quotes and returns', r:'—', dir:'both', how:'E-mail + PDF', ep:'', today:0, contact:'Workshop Manager', gap:true },
    { n:'Finance / ERP', s:'none', d:'Planned — repair costs and write-offs for billing', r:'—', dir:'out', how:'SFTP file', ep:'', today:0, contact:'Finance', gap:true }
  ];
  if (!M.integrations.some(function(i){ return i.gap; })) M.integrations = M.integrations.concat(PLANNED);
  M.integrations.forEach(function(i){ var x = EXTRA[i.n]; if (x) Object.keys(x).forEach(function(k){ if (i[k] == null) i[k] = x[k]; }); if (!i.id) i.id = i.n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); });

  var ST = { ok:['Connected', 'ok'], p2:['Lagging', 'p2'], p1:['Down', 'p1'], none:['Not connected yet', 'idle'], paused:['Paused', 'idle'] };
  var stOf = function(i){ return i.paused ? ST.paused : ST[i.s] || ST.ok; };
  var DIR = { in:'Into the console', out:'Out of the console', both:'Both ways' }, DIRS = { in:'In', out:'Out', both:'In and out' };
  var HOW = ['REST API', 'Event stream', 'Type B messages', 'SAML sign-in', 'MQTT', 'SFTP file', 'E-mail + PDF'];

  SETUP.make({
    key:'integrations', title:'Integrations', noun:'connection', reg:'streg', det:'st-det', keep:['integrations'],
    href:function(i){ return 'admin/integrations.html?id=' + i.id; },
    hint:function(A){ var live = A.filter(function(i){ return i.s !== 'none'; }); return live.length + ' connected · ' + A.filter(function(i){ return i.s === 'p2' || i.s === 'p1'; }).length + ' with problems · ' + A.filter(function(i){ return i.s === 'none'; }).length + ' not connected yet'; },
    rows:function(){ return M.integrations; },
    order:function(a, b){ var o = { p1:0, p2:1, ok:2, none:3 }; return (a.paused ? 2.5 : o[a.s]) - (b.paused ? 2.5 : o[b.s]) || a.n.localeCompare(b.n); },
    tabs:[['all', 'All'], ['live', 'Connected', function(i){ return i.s !== 'none'; }], ['bad', 'Problems', function(i){ return !i.paused && (i.s === 'p2' || i.s === 'p1'); }, 'p1'],
      ['gap', 'Not connected yet', function(i){ return i.s === 'none'; }], ['paused', 'Paused', function(i){ return !!i.paused; }]],
    filters:[{ id:'dir', label:'Direction', get:function(i){ return i.dir; }, name:function(k){ return DIRS[k] || k; } }, { id:'how', label:'Method', get:function(i){ return i.how; } }],
    search:function(i){ return i.n + ' ' + i.d + ' ' + (i.how || '') + ' ' + (i.ep || '') + ' ' + (i.contact || ''); },
    placeholder:'Search system, method or endpoint',
    dim:function(i){ return i.s === 'none' || i.paused; },
    cols:[
      { h:'System', cell:function(i){ return '<b>' + R.esc(i.n) + '</b><span class="sub">' + R.esc(i.d) + '</span>'; } },
      { h:'Direction', cls:'hide-sm', cell:function(i){ return DIRS[i.dir] + '<span class="sub">' + R.esc(i.how || '') + '</span>'; } },
      { h:'Last message', cls:'r', cell:function(i){ return i.s === 'none' ? '<span class="mute">—</span>' : '<span class="mono' + (i.s !== 'ok' ? ' p2' : '') + '">' + R.esc(i.r === '—' ? 'live' : i.r + ' ago') + '</span>'; } },
      { h:'Today', cls:'r hide-md', cell:function(i){ return i.today ? '<span class="mono">' + R.num(i.today) + '</span>' : '<span class="mute">—</span>'; } },
      { h:'Status', cell:function(i){ var s = stOf(i); return R.sb(s[0], s[1]); } }
    ],
    view:{
      title:function(i){ return R.esc(i.n); },
      sub:function(i){ return DIR[i.dir] + ' · ' + R.esc(i.how || ''); },
      tone:function(i){ return i.s === 'p1' ? 'no' : i.s === 'p2' && !i.paused ? 'warn' : i.s === 'ok' && !i.paused ? 'ok' : 'busy'; },   /* lagging = amber warning, not neutral */
      chips:function(i){ var s = stOf(i); return R.sb(s[0], s[1]) + (i.gap ? '<span class="vtag cchip c-other">Gap in the FRD</span>' : ''); },
      verdict:function(i){
        if (i.s === 'none') return ['Not connected yet', 'Listed as an interface gap — until it’s built this data is entered by hand'];
        if (i.paused) return ['Paused', 'Nothing is exchanged; messages wait at the other end'];
        if (i.s === 'p2') return ['Lagging', R.esc(i.d) + ' · last message ' + i.r + ' ago — the record may be behind what happened'];
        if (i.s === 'p1') return ['Down', R.esc(i.d)];
        return ['Connected', R.esc(i.d) + ' · last message ' + (i.r === '—' ? 'live' : i.r + ' ago')]; },
      sections:function(i){
        return [
          ['Connection', [['Direction', DIR[i.dir]], ['Method', R.esc(i.how || '—')], ['Endpoint', i.ep ? '<span class="mono">' + R.esc(i.ep) + '</span>' : '<span class="mute">not set</span>'], ['Contact', R.esc(i.contact || '—')]]],
          i.s !== 'none' ? ['Traffic', [['Messages today', i.today ? R.num(i.today) : '—'], ['Last message', i.r === '—' ? 'live' : i.r + ' ago'], i.queue ? ['Waiting', '<b class="p2">' + i.queue + ' messages</b>'] : null]] : null
        ].filter(Boolean);
      }
    },
    actions:function(i){
      var A = [];
      if (i.s === 'p2' && !i.paused) A.push({ k:'retry', label:'Send the queued messages', prim:true, reason:{ title:'Send the queue for ' + i.n, sub:'Messages waiting at our end are sent again in order', from:'Lagging', to:'Connected', reasons:['Other side is back', 'Network fixed', 'Checked with the message desk'],
        go:function(x){ x.s = 'ok'; x.r = '1 s'; x.d = 'Queue sent · in sync'; x.queue = 0; }, what:'Queue sent', toast:'Queue sent' } });
      if (i.s !== 'none') A.push({ k:'test', label:'Test connection', run:function(x, api){ var ok = x.s === 'ok' && !x.paused; api.log(x, 'Connection tested · ' + (ok ? 'passed' : 'failed'), '—', ok ? 'passed' : 'failed', 'Test', ''); UI.toast(ok ? 'Test passed' : 'Test failed', x.n + (ok ? ' answered in 120 ms' : ' · ' + x.d)); api.render(); } });
      if (i.s !== 'none' && !i.paused) A.push({ k:'pause', label:'Pause', danger:true, reason:{ title:'Pause ' + i.n, sub:'Nothing is exchanged until you resume', from:stOf(i)[0], to:'Paused', reasons:['Planned maintenance', 'Bad data coming in', 'Credentials being renewed'], go:function(x){ x.paused = true; }, what:'Paused' } });
      if (i.paused) A.push({ k:'resume', label:'Resume', prim:true, reason:{ title:'Resume ' + i.n, from:'Paused', to:'Connected', reasons:['Maintenance finished', 'Data checked', 'Credentials renewed'], go:function(x){ x.paused = false; }, what:'Resumed' } });
      return A;
    },
    fields:[
      { k:'n', label:'System', req:true, ph:'e.g. Ground handler stock feed' },
      { k:'dir', label:'Direction', type:'select', req:true, opts:function(){ return [['in', 'Into the console'], ['out', 'Out of the console'], ['both', 'Both ways']]; } },
      { k:'how', label:'Method', type:'select', req:true, opts:function(){ return HOW.map(function(h){ return [h, h]; }); } },
      { k:'ep', label:'Endpoint', ph:'host, address or mailbox' },
      { k:'contact', label:'Contact', ph:'team that looks after it' },
      { k:'d', label:'What it carries', req:true, ph:'e.g. Stock counts from the handler, every 15 min' }
    ],
    blank:function(){ return { n:'', dir:'in', how:'REST API', ep:'', contact:'', d:'' }; },
    values:function(i){ return { n:i.n, dir:i.dir, how:i.how, ep:i.ep || '', contact:i.contact || '', d:i.d }; },
    check:function(v, i){ var e = {}; if (!i && M.integrations.some(function(x){ return x.n.toLowerCase() === String(v.n).trim().toLowerCase(); })) e.n = 'Already listed'; return e; },
    apply:function(i, v){
      if (!i){ i = { id:String(v.n).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), s:'none', r:'—', today:0 }; M.integrations.push(i); }
      i.n = v.n.trim(); i.dir = v.dir; i.how = v.how; i.ep = v.ep.trim(); i.contact = v.contact.trim(); i.d = v.d.trim();
      return i;
    },
    addLabel:'+ Add connection', addSub:'Listed as not connected until the interface is built',
    reasons:['Correction', 'Endpoint moved', 'New contact', 'Agreed with IT'],
    csv:[['System', function(i){ return i.n; }], ['Direction', function(i){ return DIRS[i.dir]; }], ['Method', function(i){ return i.how; }], ['Endpoint', function(i){ return i.ep; }], ['Status', function(i){ return stOf(i)[0]; }], ['Last message', function(i){ return i.r; }], ['Today', function(i){ return i.today; }]]
  });
})();
