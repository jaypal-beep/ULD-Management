/* Flights (canonical flight records, BR-013) and ULD ↔ flight links (FR-033).
   Times are minutes from "now". Departures carry the ULDs that are assigned,
   built up or loaded for them; arrivals carry the in-flight ULDs inbound to BOM.
   Loaded after data/ulds.js, before data/ops.js. */
(function(){
  var M = window.MOCK, U = M.ulds;

  M.flights = [
    /* departures — dir:'D', t = minutes to STD */
    { no:'EY 205',  al:'EY', dir:'D', t:45,  port:'AUH', ac:'B789', reg:'A6-BLK', bay:'52' },
    { no:'QR 557',  al:'QR', dir:'D', t:60,  port:'DOH', ac:'A359', reg:'A7-ALD', bay:'61' },
    { no:'EK 501',  al:'EK', dir:'D', t:95,  port:'DXB', ac:'B77W', reg:'A6-EGT', bay:'54' },
    { no:'AI 131',  al:'AI', dir:'D', t:140, port:'LHR', ac:'B77W', reg:'VT-ALJ', bay:'58' },
    { no:'6E 1715', al:'6E', dir:'D', t:200, port:'DEL', ac:'A21N', reg:'VT-IUX', bay:'27' },
    { no:'SQ 423',  al:'SQ', dir:'D', t:230, port:'SIN', ac:'A359', reg:'9V-SMF', bay:'63' },
    { no:'6E 1301', al:'6E', dir:'D', t:260, port:'IST', ac:'A21N', reg:'VT-IMV', bay:'31' },
    { no:'BA 138',  al:'BA', dir:'D', t:300, port:'LHR', ac:'B77W', reg:'G-STBK', bay:'56' },
    { no:'LH 765',  al:'LH', dir:'D', t:320, port:'MUC', ac:'A359', reg:'D-AIXA', bay:'60' },
    { no:'AC 47',   al:'AC', dir:'D', t:345, port:'YYZ', ac:'B789', reg:'C-FGDZ', bay:'65' },
    { no:'AI 191',  al:'AI', dir:'D', t:390, port:'EWR', ac:'B77W', reg:'VT-ALQ', bay:'57' },
    /* arrivals — dir:'A', t = minutes to STA */
    { no:'EY 204',  al:'EY', dir:'A', t:25,  port:'AUH', ac:'B789', reg:'A6-BLM', bay:'53' },
    { no:'QR 556',  al:'QR', dir:'A', t:35,  port:'DOH', ac:'A359', reg:'A7-ALE', bay:'62' },
    { no:'EK 500',  al:'EK', dir:'A', t:50,  port:'DXB', ac:'B77W', reg:'A6-EGU', bay:'55' },
    { no:'6E 1714', al:'6E', dir:'A', t:80,  port:'DEL', ac:'A21N', reg:'VT-IUY', bay:'29' },
    { no:'AI 130',  al:'AI', dir:'A', t:120, port:'LHR', ac:'B77W', reg:'VT-ALK', bay:'58' },
    { no:'SQ 422',  al:'SQ', dir:'A', t:170, port:'SIN', ac:'A359', reg:'9V-SMG', bay:'64' },
    { no:'LH 764',  al:'LH', dir:'A', t:210, port:'MUC', ac:'A359', reg:'D-AIXB', bay:'60' },
    { no:'BA 139',  al:'BA', dir:'A', t:280, port:'LHR', ac:'B77W', reg:'G-STBL', bay:'56' }
  ];
  M.flightByNo = {};
  M.flights.forEach(function(f){ M.flightByNo[f.no] = f; f.ulds = []; });

  /* interline agreements: whose ULDs an airline may fly without an alert */
  M.agreements = { AI:['IX'], IX:['AI'] };
  M.mayFly = function(al, owner){ return al === owner || (M.agreements[al] || []).indexOf(owner) >= 0; };

  function flightsOf(al, dir){
    var own = M.flights.filter(function(f){ return f.dir === dir && M.mayFly(f.al, al); });
    return own.sort(function(a, b){ return a.t - b.t; });
  }
  /* lower-deck ULD positions by aircraft type (A321neo takes LD3-45s only) */
  var CAP = { B77W:32, A359:36, B789:28, A21N:10 };
  function room(f){ return f.ulds.length < CAP[f.ac]; }
  /* the airline flying the unit is its operator; in the air the operator also holds it */
  function link(u, f){ u.flight = f.no; f.ulds.push(u.id); u.operator = f.al; if (f.dir === 'A') u.custodian = f.al; }

  /* departures. Realistic ramp timing: a unit is LOADED only on a flight due
     out within 2 h, and then it sits at that flight's apron (bays 51–67 = Apron
     East, 21–37 = Apron West). Built-up units wait for the next flights;
     assigned (not yet built) ones for the later ones. A unit with an open AI
     damage suspicion is not planned onto a flight (one planted case below). */
  M.apronOf = function(bay){ return +bay >= 51 ? 'APR-E' : 'APR-W'; };
  var n = 0;
  U.forEach(function(u){
    if (!/Assigned|Built-up|Loaded/.test(u.ops)) return;
    if (u.flags.indexOf('Damage suspected') >= 0){ if (u.ops === 'Loaded') u.ops = 'Built-up'; return; }
    var F = flightsOf(u.operator, 'D').filter(room);
    if (u.ops === 'Loaded' && !(F.length && F[0].t <= 120)) u.ops = 'Built-up';   /* too early to be on board */
    if (!F.length) return;                                                     /* built for a later flight */
    var f = u.ops === 'Loaded' ? F[0] : u.ops === 'Built-up' ? F[(n++) % Math.min(2, F.length)] : F[F.length - 1 - (n++ % F.length)];
    link(u, f);
    if (u.ops === 'Loaded') u.zone = M.apronOf(f.bay);
  });
  /* arrivals: about a third of the airborne fleet is inbound to BOM right now;
     the rest is flying elsewhere in the network */
  var k = 0;
  U.forEach(function(u){
    if (u.ops !== 'In-flight') return;
    var F = flightsOf(u.operator, 'A').filter(room); if (!F.length || (k++ % 3)) return;
    link(u, F[k % F.length]); u.inbound = true;
  });

  /* the cases the alert feed talks about (data/ops.js) */
  function move(u, no, ops){
    if (!u) return;
    if (u.flight){ var o = M.flightByNo[u.flight]; o.ulds = o.ulds.filter(function(id){ return id !== u.id; }); u.operator = u.owner; }
    u.ops = ops; link(u, M.flightByNo[no]);
  }
  var quar = U.filter(function(u){ return u.serv === 'Quarantine'; })[0];
  move(quar, 'AI 131', 'Assigned');                         /* FR-62: unserviceable allocation */
  var foreign = U.filter(function(u){ return u.flags.indexOf('Custody mismatch') >= 0; })[0];
  move(foreign, 'EK 501', 'Loaded');                        /* §13: custodian / operator mismatch */
  if (foreign){ foreign.zone = 'APR-E'; foreign.lastSeenMin = 3; foreign.src = 'CAM'; foreign.conf = 97.2; foreign.custodian = 'SGS'; foreign.dwellH = .3; }
  var sus = U.filter(function(u){ return u.flags.indexOf('Damage suspected') >= 0; })[0];
  if (sus && sus.ops === 'Available') move(sus, 'EK 501', 'Assigned');   /* AI damage on a unit due out */
})();
