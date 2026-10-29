/* ULD fleet — generated deterministically (seeded) so every page shows the
   same numbers. Each ULD carries the 5 separated state dimensions (IA §4).
   AI "damage suspected" is a FLAG, never a serviceability value: the vision
   engine may not change the authoritative status (BR-005, FR-054).
   A mid-size hub holds a few hundred units on the ground; every zone is held
   to its physical capacity (positions on the plan), so the map never shows
   more ULDs than a zone can take. */
(function(){
  var M = window.MOCK;
  var seed = 20261014;
  function rnd(){
    seed = seed + 0x6D2B79F5 | 0;
    var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  function pickW(arr){
    var sum = arr.reduce(function(a, x){ return a + x.w; }, 0), r = rnd() * sum;
    for (var i = 0; i < arr.length; i++){ r -= arr[i].w; if (r <= 0) return arr[i]; }
    return arr[arr.length - 1];
  }
  function pick(arr){ return arr[Math.floor(rnd() * arr.length)]; }
  function expo(mean){ return -Math.log(1 - rnd()) * mean; }

  var OPS = [
    { v:'Available',  w:38 }, { v:'Assigned',   w:6 },  { v:'Built-up',  w:10 },
    { v:'Loaded',     w:6 },  { v:'In-flight',  w:30 }, { v:'In-transit', w:5 }
  ];
  var SRC = [ { v:'CAM', w:87 }, { v:'MOB', w:6 }, { v:'RFID', w:5 }, { v:'MAN', w:2 } ];
  var ZONES_BY_OPS = {
    'Available':  ['CT-STG','CT-STG','CT-STG','CT-STG','T2-STG','T2-STG','T1-BBA','APR-E','APR-W','CT-BD','T2-BBA'],
    'Assigned':   ['T2-BMA','T1-BMA','CT-BU','T2-STG','T2-STG'],
    'Built-up':   ['T2-BMA','T1-BMA','CT-BU','CT-BU','CG-OUT','APR-E','APR-W'],
    'Loaded':     ['APR-E','APR-W','APR-E'],
    'In-transit': ['CG-IN','CG-OUT','APR-E','APR-W','T2-BBA','CT-BD','T1-BBA']
  };

  /* capacity: never put more units in a zone than it has positions */
  var CAP = {}, USED = {};
  M.zones.forEach(function(z){ CAP[z.id] = z.cap; USED[z.id] = 0; });
  var OVERFLOW = ['CT-STG', 'T2-STG', 'CT-BD', 'T2-BBA', 'APR-E', 'APR-W', 'T1-BBA', 'QUA'];
  function room(list){
    var tries = list.slice().sort(function(){ return rnd() - .5; }).concat(OVERFLOW);
    for (var i = 0; i < tries.length; i++) if (USED[tries[i]] < CAP[tries[i]]) return tries[i];
    return null;
  }

  var N = 620, seen = {}, list = [];
  while (list.length < N){
    var type = pickW(M.types), own = pickW(M.owners);
    var serial = String(10000 + Math.floor(rnd() * 89999));
    var id = type.code + serial + own.code;
    if (seen[id]) continue; seen[id] = 1;

    var r = rnd(), serv, ops, zone, maint = 'None', flags = [], ai = false;
    if (r < .013)      { serv = 'Serviceable'; ai = true; }
    else if (r < .063) serv = 'Unserviceable';
    else if (r < .083) serv = 'Quarantine';
    else               serv = 'Serviceable';

    if (serv === 'Serviceable'){
      ops = pickW(OPS).v;
      /* a camera here just saw it, so it is on the ground */
      if (ai && ops === 'In-flight') ops = 'Available';
      zone = ops === 'In-flight' ? 'FLT' : room(ZONES_BY_OPS[ops]);
    } else {
      ops = 'Empty';
      if (serv === 'Quarantine'){ zone = room(rnd() < .8 ? ['QUA'] : ['WSH']); rnd(); maint = 'WO open'; }   /* quarantined only after an inspection confirmed the defect (BR-004), so a work order is open, awaiting diagnosis. rnd() keeps the seeded sequence */
      else { zone = room(rnd() < .75 ? ['WSH'] : ['QUA']); var m = rnd(); maint = m < .35 ? 'WO open' : m < .75 ? 'Under repair' : 'Awaiting RTS'; }
    }
    if (!zone){ zone = 'FLT'; ops = 'In-flight'; }       /* airport full: it is still flying */
    if (zone !== 'FLT') USED[zone]++;

    var src = pickW(SRC).v;
    var lastSeen = zone === 'FLT' ? 60 + rnd() * 540 : Math.min(600, expo(38) + 1);
    var dwell;
    if (ops === 'Available') dwell = expo(22);
    else if (ops === 'Built-up' || ops === 'Assigned') dwell = rnd() * 9;
    else if (ops === 'Loaded' || ops === 'In-transit') dwell = rnd() * 2;
    else if (ops === 'In-flight') dwell = 0;
    else dwell = 20 + expo(120);

    if (serv === 'Serviceable' && !ai && ops === 'Available' && rnd() < .012){
      flags.push('Missing'); lastSeen = 2880 + rnd() * 5000; dwell = lastSeen / 60;
      ops = 'Unknown';                                      /* nobody can say what it is doing */
    }
    if (zone !== 'FLT' && serv === 'Serviceable' && !ai && rnd() < .006) flags.push('Misplaced');
    if (own.code === 'AC' && rnd() < .05) flags.push('Custody mismatch');
    if (ai) flags.push('Damage suspected');

    list.push({
      id:id, type:type.code, cat:type.cat, owner:own.code, operator:own.code,
      custodian: zone === 'FLT' ? own.code : pickW(M.handlers).code,
      serv:serv, ops:ops, maint:maint, zone:zone,
      lastSeenMin:Math.round(lastSeen), src:src,
      conf: src === 'CAM' ? Math.round((84 + rnd() * 15.9) * 10) / 10 : null,
      dwellH:Math.round(dwell * 10) / 10, flags:flags
    });
  }
  M.ulds = list;

  /* sub-zone and slot for every unit on the ground: free slots of its zone in
     a fixed shuffled order (hashed from the slot name, so the seeded sequence
     above is untouched). Restricted sub-zones (a fence that alerts on entry)
     and slots out of use are never handed out. */
  function hs(s){ var x = 17; for (var i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) % 1000003; return x; }
  M.zones.forEach(function(z){
    var free = [];
    (z.subs || []).forEach(function(s){ if (!(s.geo && s.geo.enter === 'alert')) M.slotsOf(s).forEach(function(n){ if ((s.off || []).indexOf(n) < 0) free.push([s.id, n]); }); });
    free.sort(function(a, b){ return hs(z.id + a[1]) - hs(z.id + b[1]); });
    list.filter(function(u){ return u.zone === z.id; }).forEach(function(u, i){ if (free[i]){ u.sub = free[i][0]; u.slot = free[i][1]; u.subZ = z.id; } });
  });

  /* ULDs registered in this browser tab (Register ULD) are kept for the session,
     so the new record can be opened on its ULD 360°. Reload-safe, tab-only. */
  try {
    (JSON.parse(sessionStorage.getItem('uld.created') || '[]')).forEach(function(u){
      if (!list.some(function(x){ return x.id === u.id; })) list.push(u);
    });
  } catch (e){}
})();
