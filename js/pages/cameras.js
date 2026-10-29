/* Cameras & Coverage — the camera register: which zone each camera covers,
   where it hangs, what it's used for (reading IDs, spotting damage, counting
   in/out) and whether it's switched on. Built on the setup-list engine.
   Health and fixes (manual capture, tickets, recalibration) stay in Camera &
   Model Health; this screen links there. A zone left with no working camera
   is called out, because it falls back to manual capture. */
(function(){
  var M = window.MOCK;
  var USE = [['ocr', 'Reads IDs'], ['dmg', 'Spots damage'], ['flow', 'Counts in / out']], UN = { ocr:'Reads IDs', dmg:'Spots damage', flow:'Counts in / out' };
  var CS = M.camState || { restored:{} };
  function rows(){ return M.cams.map(function(c){ if (!c.use) c.use = /entry/.test(c.pos) ? ['ocr', 'flow'] : ['ocr', 'dmg']; return c; }); }
  function st(c){ return c.off ? 'Switched off' : CS.restored && CS.restored[c.id] ? 'Online' : c.status; }
  var SB = { 'Online':'ok', 'Degraded':'p2', 'Offline':'p1', 'Switched off':'idle' };
  var zn = function(id){ return (M.zoneById[id] || {}).name || id; };
  function zoneLeft(z){ return M.cams.filter(function(c){ return c.zone === z && st(c) === 'Online'; }).length; }

  SETUP.make({
    key:'cameras', title:'Cameras & Coverage', noun:'camera', reg:'streg', det:'st-det', keep:['cams'],
    href:function(c){ return 'admin/cameras.html?id=' + c.id; },
    hint:function(A){ var on = A.filter(function(c){ return st(c) === 'Online'; }).length, zs = M.zones.filter(function(z){ return !z.closed; }), bare = zs.filter(function(z){ return !zoneLeft(z.id); }).length;
      return A.length + ' cameras · ' + on + ' online · ' + zs.length + ' zones covered' + (bare ? ' · <b class="p1">' + bare + ' zone' + (bare > 1 ? 's' : '') + ' with no working camera</b>' : ''); },
    rows:rows,
    order:function(a, b){ var o = { Offline:0, Degraded:1, 'Switched off':3, Online:2 }; return o[st(a)] - o[st(b)] || a.id.localeCompare(b.id); },
    tabs:[['all', 'All cameras'], ['Online', 'Online', function(c){ return st(c) === 'Online'; }], ['Degraded', 'Degraded', function(c){ return st(c) === 'Degraded'; }, 'p2'],
      ['Offline', 'Offline', function(c){ return st(c) === 'Offline'; }, 'p1'], ['cal', 'Calibration due', function(c){ return !c.off && c.calDays > 60; }, 'p2'], ['off', 'Switched off', function(c){ return !!c.off; }]],
    filters:[{ id:'zone', label:'Zone', get:function(c){ return c.zone; }, name:zn }, { id:'use', label:'Used for', get:function(c){ return c.use; }, name:function(k){ return UN[k] || k; } }],
    search:function(c){ return c.id + ' ' + zn(c.zone) + ' ' + c.pos + ' ' + (c.why || ''); },
    placeholder:'Search camera ID, zone or position',
    dim:function(c){ return c.off; },
    cols:[
      { h:'Camera', cell:function(c){ return '<b class="mono">' + c.id + '</b><span class="sub">' + R.esc(c.pos) + '</span>'; } },
      { h:'Zone', cell:function(c){ return R.esc(zn(c.zone)) + '<span class="sub mono">' + c.zone + '</span>'; } },
      { h:'Used for', cls:'hide-sm', cell:function(c){ return c.use.map(function(u){ return '<span class="vtag cchip c-' + ({ ocr:'review', dmg:'damage', flow:'dir' })[u] + '">' + UN[u] + '</span>'; }).join(' '); } },
      { h:'Calibrated', cls:'r hide-md', cell:function(c){ return '<span class="mono' + (c.calDays > 60 ? ' p2' : '') + '">' + c.calDays + ' d ago</span>'; } },
      { h:'Reads / h', cls:'r hide-md', cell:function(c){ return st(c) === 'Online' || st(c) === 'Degraded' ? '<span class="mono">' + c.readsH + '</span>' : '<span class="mute">—</span>'; } },
      { h:'Status', cell:function(c){ var s = st(c); return R.sb(s, SB[s]) + (c.why && s !== 'Online' && s !== 'Switched off' ? '<span class="sub">' + R.esc(c.why) + '</span>' : ''); } }
    ],
    view:{
      title:function(c){ return '<span class="mono">' + c.id + '</span>'; },
      sub:function(c){ return R.esc(zn(c.zone)) + ' · ' + R.esc(c.pos); },
      tone:function(c){ var s = st(c); return s === 'Offline' ? 'no' : s === 'Online' ? 'ok' : 'busy'; },
      chips:function(c){ var s = st(c); return c.use.map(function(u){ return '<span class="vtag cchip c-' + ({ ocr:'review', dmg:'damage', flow:'dir' })[u] + '">' + UN[u] + '</span>'; }).join('') + R.sb(s, SB[s]); },
      verdict:function(c){ var s = st(c), left = zoneLeft(c.zone);
        if (c.off) return ['Switched off', left ? left + ' other camera' + (left > 1 ? 's' : '') + ' still cover ' + R.esc(zn(c.zone)) : R.esc(zn(c.zone)) + ' has no working camera — manual capture'];
        if (s === 'Offline') return ['Offline · no frames', R.esc(c.why || '') + (left ? ' · ' + left + ' others cover the zone' : ' · the zone is on manual capture')];
        if (s === 'Degraded') return ['Degraded', R.esc(c.why || 'reads below target')];
        return ['Online', c.readsH + ' reads an hour · ' + (c.acc || 0).toFixed(1) + '% read correctly']; },
      sections:function(c){
        var same = M.cams.filter(function(x){ return x.zone === c.zone && x.id !== c.id; });
        return [
          ['Setup', [['Camera', '<b class="mono">' + c.id + '</b>'], ['Zone', R.esc(zn(c.zone)), c.zone], ['Position', R.esc(c.pos)], ['Used for', c.use.map(function(u){ return UN[u]; }).join(', ')]]],
          ['Health', [['Uptime 7 days', c.uptime.toFixed(2) + '%'], ['Read accuracy', (c.acc || 0).toFixed(1) + '%'], ['Average confidence', c.conf + '%'], ['Calibrated', c.calDays + ' days ago', c.calDays > 60 ? 'due — every 60 days' : '']]],
          ['Same zone', '<ul class="sulist">' + same.slice(0, 8).map(function(x){ var s = st(x); return '<li><a href="cameras.html?id=' + x.id + '">' + x.id + '</a><span class="' + (s === 'Offline' ? 'p1' : s === 'Degraded' ? 'p2' : '') + '">' + s + '</span></li>'; }).join('') + '</ul>' + (same.length > 8 ? '<p class="mute">+ ' + (same.length - 8) + ' more</p>' : '')]
        ];
      }
    },
    actions:function(c){
      var A = [{ k:'health', label:'Health and fixes →', prim:!c.off, href:'../cv-health.html?id=' + c.id }];
      if (!c.off) A.push({ k:'off', label:'Switch off', danger:true, reason:{ title:'Switch off ' + c.id, sub:zoneLeft(c.zone) <= 1 && st(c) === 'Online' ? '<b>It is the last working camera in ' + R.esc(zn(c.zone)) + ' — the zone goes to manual capture</b>' : '',
        from:st(c), to:'Switched off', reasons:['Removed for works', 'Duplicate view', 'Being replaced', 'Privacy request'], go:function(r){ r.off = true; }, what:'Switched off' } });
      else A.push({ k:'on', label:'Switch on', prim:true, reason:{ title:'Switch on ' + c.id, from:'Switched off', to:'On', reasons:['Works finished', 'Replaced', 'Switched off by mistake'], go:function(r){ r.off = false; }, what:'Switched on' } });
      return A;
    },
    fields:[
      { k:'id', label:'Camera ID', req:true, fixed:true, ph:'e.g. CAM-CT-STG-25' },
      { k:'zone', label:'Zone', type:'select', req:true, opts:function(){ return M.zones.filter(function(z){ return !z.closed; }).map(function(z){ return [z.id, z.name]; }); } },
      { k:'pos', label:'Position', req:true, ph:'e.g. entry 3 or aisle 12' },
      { k:'use', label:'Used for', type:'chips', req:true, opts:function(){ return USE; }, hint:'Damage spotting needs a close view of the panels; counting needs the doorway' }
    ],
    blank:function(){ return { id:'CAM-', zone:'', pos:'', use:['ocr'] }; },
    values:function(c){ return { id:c.id, zone:c.zone, pos:c.pos, use:c.use.slice() }; },
    onField:function(k, v){ if (k === 'zone' && (v.id === 'CAM-' || /^CAM-[A-Z0-9-]*-$/.test(v.id))) v.id = 'CAM-' + v.zone + '-'; },
    check:function(v, c){
      var e = {}, id = String(v.id || '').trim().toUpperCase();
      if (!c){ if (!/^CAM-[A-Z0-9]+(-[A-Z0-9]+)*$/.test(id) || /-$/.test(id)) e.id = 'Like CAM-CT-STG-25'; else if (M.cams.some(function(x){ return x.id === id; })) e.id = id + ' already exists'; }
      return e;
    },
    apply:function(c, v){
      if (!c){ c = { id:String(v.id).trim().toUpperCase(), status:'Online', why:'', silentMin:0, alert:null, uptime:100, acc:98.5, conf:93, readsH:0, calDays:0, lastMin:0 }; M.cams.push(c); }
      c.zone = v.zone; c.pos = v.pos.trim(); c.use = v.use.slice();
      return c;
    },
    reasons:['Correction', 'Camera moved', 'New camera installed', 'Coverage review'],
    csv:[['Camera', function(c){ return c.id; }], ['Zone', function(c){ return c.zone; }], ['Position', function(c){ return c.pos; }], ['Used for', function(c){ return c.use.map(function(u){ return UN[u]; }).join(' / '); }],
      ['Status', st], ['Calibrated days ago', function(c){ return c.calDays; }], ['Uptime %', function(c){ return c.uptime; }]]
  });
})();
