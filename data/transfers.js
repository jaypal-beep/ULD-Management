/* Custody transfers (FR-003, FR-035, LUC) — who handed which units to whom,
   where, and the proof. A transfer has two sides: the giver sends it, the
   receiver accepts (custody changes only then) or disputes it.
     kind  · Handover (handler → handler) · Return to owner (handler → airline)
           · Receipt from airline (airline → handler) · Interline (airline → airline)
     status· Pending (waiting for the receiver) · Disputed · Completed · Cancelled
     cam   · the camera that saw the units at the handover point, or null
   Seeded from the units as they are: a completed transfer uses units its
   receiver holds now, a pending or disputed one units the giver still holds.
   Loaded after data/events.js and before js/persist.js. (MOCK.transfers) */
(function(){
  var M = window.MOCK, NOW = Date.now(), MIN = 60000;
  var HANDLERS = M.handlers.map(function(h){ return h.code; });
  M.partyName = function(code){
    var h = M.handlers.filter(function(x){ return x.code === code; })[0] || M.ownerById[code];
    return h ? h.name : code;
  };
  M.isHandler = function(code){ return HANDLERS.indexOf(code) >= 0; };
  M.transferKind = function(from, to){
    var fh = M.isHandler(from), th = M.isHandler(to);
    return fh && th ? 'Handover' : fh ? 'Return to owner' : th ? 'Receipt from airline' : 'Interline';
  };

  /* units that can change hands: on the ground, serviceable, no flags, not in the shop */
  var used = {};
  var pool = M.ulds.filter(function(u){
    return u.zone !== 'FLT' && u.zone !== 'WSH' && u.zone !== 'QRT' && u.serv === 'Serviceable' && !u.flags.length && u.ops === 'Available';
  });
  /* n units held by `cust`, all in one zone (matching zoneRe when possible) — never edits the units */
  function take(n, zoneRe, cust){
    var by = {};
    pool.forEach(function(u){ if (!used[u.id] && u.custodian === cust) (by[u.zone] = by[u.zone] || []).push(u); });
    var Z = Object.keys(by).sort(function(a, b){ return by[b].length - by[a].length; });
    var z = Z.filter(function(k){ return zoneRe.test(k) && by[k].length >= n; })[0] || Z.filter(function(k){ return by[k].length >= n; })[0] || Z[0];
    var out = z ? by[z].slice(0, n) : [];
    out.forEach(function(u){ used[u.id] = 1; });
    return out;
  }
  var seq = 5120;
  /* status, from, to, units, zone pattern, minutes ago, camera seen?, extra */
  var SEED = [
    ['Pending',   'SGS', 'ACH', 3, /T2-STG|T2-BMA/, 38,  true],
    ['Pending',   'ACH', 'BCT', 4, /CT-|CG-/,       150, false],
    ['Pending',   'SGS', 'EK',  2, /APR|T2/,        24,  true],
    ['Pending',   'BCT', 'SGS', 1, /CT-|CG-/,       9,   false],
    ['Disputed',  'ACH', 'SGS', 3, /T1-|T2-/,       95,  true,  { reason:'Count short — 2 received, 3 on the receipt', by:'S. Iyer' }],
    ['Disputed',  'SGS', 'BCT', 2, /CT-|CG-/,       210, false, { reason:'Unit damaged at handover — door will not latch', by:'A. Khan' }],
    ['Completed', 'EK',  'SGS', 4, /APR|T2/,        320, true],
    ['Completed', 'SGS', 'ACH', 2, /T2-/,           260, true],
    ['Completed', 'AI',  'ACH', 3, /T1-|CT-/,       480, true],
    ['Completed', 'QR',  'BCT', 2, /CT-|CG-/,       610, false],
    ['Completed', 'BCT', 'ACH', 1, /CT-/,           740, true],
    ['Completed', '6E',  'SGS', 2, /T1-|T2-/,       905, true],
    ['Completed', 'SGS', 'BCT', 3, /T2-|CT-/,       1120, true]
  ];
  var BY = ['R. Menon', 'A. Khan', 'S. Iyer', 'M. Rao', 'F. Shaikh'];
  M.transfers = SEED.map(function(s, i){
    var U = take(s[3], s[4], s[0] === 'Completed' ? s[2] : s[1]);
    var zone = U[0] ? U[0].zone : 'T2-STG', at = NOW - s[5] * MIN;
    var t = {
      id:'TR-' + (seq += 7), luc:'LUC-' + (88400 + i * 13), kind:M.transferKind(s[1], s[2]),
      from:s[1], to:s[2], zone:zone, ulds:U.map(function(u){ return u.id; }),
      created:{ by:BY[i % BY.length], at:at }, status:s[0],
      cam:s[6] ? { cam:'CAM-' + zone + '-0' + (2 + i % 6), at:at + 4 * MIN } : null,
      cond:U.map(function(){ return 'Serviceable'; }), log:[]
    };
    if (s[0] === 'Completed') t.accepted = { by:BY[(i + 2) % BY.length], at:at + (12 + i * 3) * MIN };
    if (s[0] === 'Disputed') t.dispute = { reason:s[7].reason, by:s[7].by, at:at + 20 * MIN };
    return t;
  });
})();
