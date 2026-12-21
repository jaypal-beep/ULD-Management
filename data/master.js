/* Master/reference data — ULD types, owners, handlers, locations, cameras.
   Fictional but realistic BOM context. */
(function(){
  var M = window.MOCK = window.MOCK || {};

  M.airport = { code:'BOM', name:'Chhatrapati Shivaji Maharaj Intl' };

  /* w = share of fleet */
  M.types = [
    { code:'AKE', name:'LD3 container',              cat:'Container', w:38 },
    { code:'AKH', name:'LD3-45 container',           cat:'Container', w:8 },
    { code:'AKN', name:'LD3 forkliftable container', cat:'Container', w:5 },
    { code:'AMJ', name:'M6 96" container',           cat:'Container', w:4 },
    { code:'RKN', name:'Active temp. container',     cat:'Container', w:3 },
    { code:'PMC', name:'96×125" pallet',             cat:'Pallet',    w:21 },
    { code:'PAG', name:'88×125" pallet',             cat:'Pallet',    w:14 },
    { code:'PLA', name:'60×125" pallet',             cat:'Pallet',    w:4 },
    { code:'PGA', name:'96×238" pallet',             cat:'Pallet',    w:3 }
  ];

  /* type specifications (ULD master, FRD §10): contour, base, height, tare, max gross weight */
  M.typeSpec = {
    AKE:{ contour:'LD3',    base:'156 × 153 cm', h:'163 cm', tare:72,  mgw:1588 },
    AKH:{ contour:'LD3-45', base:'156 × 153 cm', h:'114 cm', tare:80,  mgw:1135 },
    AKN:{ contour:'LD3 (forkliftable)', base:'156 × 153 cm', h:'163 cm', tare:95, mgw:1588 },
    AMJ:{ contour:'M6 main deck', base:'318 × 244 cm', h:'244 cm', tare:380, mgw:6804 },
    RKN:{ contour:'LD3 active temperature', base:'156 × 153 cm', h:'163 cm', tare:250, mgw:1588 },
    PMC:{ contour:'Pallet 96 × 125 in', base:'318 × 244 cm', h:'—', tare:105, mgw:6804 },
    PAG:{ contour:'Pallet 88 × 125 in', base:'318 × 224 cm', h:'—', tare:95,  mgw:6033 },
    PLA:{ contour:'Pallet 60 × 125 in', base:'318 × 153 cm', h:'—', tare:70,  mgw:3175 },
    PGA:{ contour:'Pallet 96 × 238 in', base:'606 × 244 cm', h:'—', tare:400, mgw:13608 }
  };
  /* compatibility (FRD §6.1 type attributes): which deck, which aircraft, which
     positions on board and which load contours the type may be built to.
     deck: Lower / Main · ac: aircraft families · pos: position kinds (M.POS) ·
     lc: load contours (M.LC) · note: any other handling limit */
  M.AC = [['A320', 'A320 / A321'], ['A330', 'A330'], ['A350', 'A350'], ['A380', 'A380'], ['B767', 'B767'], ['B777', 'B777'], ['B787', 'B787'], ['B747', 'B747'], ['B777F', 'B777 Freighter'], ['B747F', 'B747 Freighter']];
  M.POS = [['LDC', 'Lower-deck container positions'], ['LDP', 'Lower-deck pallet positions'], ['MDP', 'Main-deck pallet positions'], ['MDC', 'Main-deck container positions']];
  M.LC = [['LD', 'Lower-deck contour (64 in)'], ['Q6', 'Main deck Q6 (96 in)'], ['Q7', 'Main deck Q7 (118 in)'], ['M', 'Main deck M (freighter, 96 in)'], ['NB', 'Narrow-body lower deck (45 in)']];
  var FIT = {
    AKE:{ deck:['Lower'], ac:['A330', 'A350', 'A380', 'B767', 'B777', 'B787', 'B747'], pos:['LDC'], lc:['LD'] },
    AKH:{ deck:['Lower'], ac:['A320'], pos:['LDC'], lc:['NB'], note:'Only container that fits the A320 family hold' },
    AKN:{ deck:['Lower'], ac:['A330', 'A350', 'A380', 'B767', 'B777', 'B787', 'B747'], pos:['LDC'], lc:['LD'], note:'Forklift pockets — can be moved without a dolly' },
    AMJ:{ deck:['Main'], ac:['B777F', 'B747F'], pos:['MDC'], lc:['M'] },
    RKN:{ deck:['Lower'], ac:['A330', 'A350', 'B777', 'B787', 'B747'], pos:['LDC'], lc:['LD'], note:'Active cooling — needs a charged battery before loading' },
    PMC:{ deck:['Lower', 'Main'], ac:['A330', 'A350', 'A380', 'B767', 'B777', 'B787', 'B747', 'B777F', 'B747F'], pos:['LDP', 'MDP'], lc:['LD', 'Q6', 'Q7'] },
    PAG:{ deck:['Lower', 'Main'], ac:['A330', 'A350', 'A380', 'B767', 'B777', 'B787', 'B747', 'B777F', 'B747F'], pos:['LDP', 'MDP'], lc:['LD', 'Q6', 'Q7'] },
    PLA:{ deck:['Lower'], ac:['A330', 'B777', 'B747'], pos:['LDP'], lc:['LD'], note:'Half-width — takes one lower-deck container position' },
    PGA:{ deck:['Main'], ac:['B777F', 'B747F'], pos:['MDP'], lc:['Q6', 'Q7'], note:'20 ft — main deck of freighters only' }
  };
  Object.keys(FIT).forEach(function(k){ Object.assign(M.typeSpec[k], FIT[k]); });
  M.typeById = {};

  M.owners = [
    { code:'AI', name:'Air India',         w:26 },
    { code:'6E', name:'IndiGo',            w:18 },
    { code:'EK', name:'Emirates',          w:13 },
    { code:'QR', name:'Qatar Airways',     w:9 },
    { code:'IX', name:'Air India Express', w:8 },
    { code:'SQ', name:'Singapore Airlines',w:6 },
    { code:'LH', name:'Lufthansa',         w:6 },
    { code:'EY', name:'Etihad Airways',    w:5 },
    { code:'BA', name:'British Airways',   w:5 },
    { code:'AC', name:'Air Canada',        w:4 }
  ];

  M.handlers = [
    { code:'SGS', name:'Skyline Ground Services', w:45 },
    { code:'ACH', name:'Aerocare Handling',       w:35 },
    { code:'BCT', name:'BOM Cargo Terminal',      w:20 }
  ];

  /* terminal = top-level filter group on the dashboard */
  M.terminals = [
    { id:'T1',    name:'Terminal 1' },
    { id:'T2',    name:'Terminal 2' },
    { id:'CARGO', name:'Cargo Complex' },
    { id:'APRON', name:'Apron' },
    { id:'MRO',   name:'Workshop & Quarantine' }
  ];

  M.zones = [
    { id:'T1-BMA', t:'T1',    name:'T1 Baggage Make-up',   short:'T1 BMA',      cap:36,  cams:8 },
    { id:'T1-BBA', t:'T1',    name:'T1 Baggage Breakdown', short:'T1 BBA',      cap:24,  cams:6 },
    { id:'T2-BMA', t:'T2',    name:'T2 Baggage Make-up',   short:'T2 BMA',      cap:40, cams:22 },
    { id:'T2-BBA', t:'T2',    name:'T2 Baggage Breakdown', short:'T2 BBA',      cap:40,  cams:14 },
    { id:'T2-STG', t:'T2',    name:'T2 ULD Staging',       short:'T2 Staging',  cap:52, cams:12 },
    { id:'CG-IN',  t:'CARGO', name:'Cargo Gate Inbound',   short:'Gate In',     cap:11,  cams:6 },
    { id:'CG-OUT', t:'CARGO', name:'Cargo Gate Outbound',  short:'Gate Out',    cap:14,  cams:6 },
    { id:'CT-BU',  t:'CARGO', name:'Cargo Build-up',       short:'Build-up',    cap:32, cams:18 },
    { id:'CT-BD',  t:'CARGO', name:'Cargo Breakdown',      short:'Breakdown',   cap:28,  cams:14 },
    { id:'CT-STG', t:'CARGO', name:'Cargo ULD Storage',    short:'Cargo Store', cap:170, cams:24 },
    { id:'APR-E',  t:'APRON', name:'Apron East · Stands 51–67', short:'Apron East', cap:72, cams:26 },
    { id:'APR-W',  t:'APRON', name:'Apron West · Stands 21–37', short:'Apron West', cap:54, cams:20 },
    { id:'WSH',    t:'MRO',   name:'ULD Workshop',         short:'Workshop',    cap:24,  cams:8 },
    { id:'QUA',    t:'MRO',   name:'Quarantine Area',      short:'Quarantine',  cap:33,  cams:6 }
  ];

  M.types.forEach(function(t){ M.typeById[t.code] = t; });
  M.ownerById = {};
  M.owners.forEach(function(o){ M.ownerById[o.code] = o; });

  /* ── sub-zones and positions / slots (FRD §6.2: airport › area › zone ›
     sub-zone › position) ────────────────────────────────────────────────
     [code, name, kind, slots, prefix] — slot names are prefix + 01, 02…; on
     the apron a sub-zone is a run of stands: [code, name, 'Stands', slots, '', first stand, positions per stand]
     ("Stand 53 · 2"). cover:'tags' = no camera sees it, tags and mobile scans
     place units there. geo = a geofence: { name, enter, leave } with each of
     enter / leave 'none' · 'event' (an entry in the unit's history) · 'alert'
     (the event plus a Wrong location alert). */
  var SUB = {
    'T1-BMA':[['A', 'Row A', 'Row', 12, 'A-'], ['B', 'Row B', 'Row', 12, 'B-'], ['C', 'Row C', 'Row', 12, 'C-']],
    'T1-BBA':[['B1', 'Belt 1', 'Belt', 12, 'B1-'], ['B2', 'Belt 2', 'Belt', 12, 'B2-']],
    'T2-BMA':[['A', 'Row A', 'Row', 10, 'A-'], ['B', 'Row B', 'Row', 10, 'B-'], ['C', 'Row C', 'Row', 10, 'C-'], ['D', 'Row D', 'Row', 10, 'D-']],
    'T2-BBA':[['B1', 'Belt 1', 'Belt', 10, 'B1-'], ['B2', 'Belt 2', 'Belt', 10, 'B2-'], ['B3', 'Belt 3', 'Belt', 10, 'B3-'], ['B4', 'Belt 4', 'Belt', 10, 'B4-']],
    'T2-STG':[['S1', 'Bay 1', 'Bay', 13, 'S1-'], ['S2', 'Bay 2', 'Bay', 13, 'S2-'], ['S3', 'Bay 3', 'Bay', 13, 'S3-'], ['S4', 'Bay 4', 'Bay', 13, 'S4-']],
    'CG-IN':[['L1', 'Lane 1', 'Lane', 6, 'L1-'], ['L2', 'Lane 2', 'Lane', 5, 'L2-']],
    'CG-OUT':[['L1', 'Lane 1', 'Lane', 7, 'L1-'], ['L2', 'Lane 2', 'Lane', 7, 'L2-']],
    'CT-BU':[['D1', 'Dock 1', 'Dock', 8, 'D1-'], ['D2', 'Dock 2', 'Dock', 8, 'D2-'], ['D3', 'Dock 3', 'Dock', 8, 'D3-'], ['D4', 'Dock 4', 'Dock', 8, 'D4-']],
    'CT-BD':[['D5', 'Dock 5', 'Dock', 7, 'D5-'], ['D6', 'Dock 6', 'Dock', 7, 'D6-'], ['D7', 'Dock 7', 'Dock', 7, 'D7-'], ['D8', 'Dock 8', 'Dock', 7, 'D8-']],
    'CT-STG':[['A', 'Rack A', 'Rack', 36, 'A-'], ['B', 'Rack B', 'Rack', 36, 'B-'], ['C', 'Rack C', 'Rack', 36, 'C-'], ['D', 'Rack D', 'Rack', 36, 'D-'], ['DG', 'Dangerous-goods hold', 'Restricted area', 26, 'DG-']],
    'APR-E':[['S51', 'Stands 51–59', 'Stands', 36, '', 51, 4], ['S60', 'Stands 60–67', 'Stands', 32, '', 60, 4], ['DP', 'Dolly park East', 'Dolly park', 4, 'DP-']],
    'APR-W':[['S21', 'Stands 21–29', 'Stands', 27, '', 21, 3], ['S30', 'Stands 30–37', 'Stands', 24, '', 30, 3], ['DP', 'Dolly park West', 'Dolly park', 3, 'DP-']],
    'WSH':[['WB', 'Repair benches', 'Bench', 16, 'WB-'], ['RT', 'Awaiting RTS', 'Bay', 8, 'RT-']],
    'QUA':[['Q1', 'Cage 1', 'Cage', 17, 'Q1-'], ['Q2', 'Cage 2', 'Cage', 16, 'Q2-']]
  };
  M.zones.forEach(function(z){
    z.subs = (SUB[z.id] || []).map(function(s){ var o = { id:s[0], name:s[1], kind:s[2], n:s[3], pre:s[4] }; if (s[5]){ o.st = s[5]; o.per = s[6]; } return o; });
  });
  /* geofences: the apron is airside (crossing in or out is recorded); a unit
     leaving quarantine before release raises an alert; nothing may enter the
     dangerous-goods hold unless cleared; the dolly parks have no camera */
  var GEO = {
    'APR-E':{ name:'Airside apron', enter:'event', leave:'event' }, 'APR-W':{ name:'Airside apron', enter:'event', leave:'event' },
    'QUA':{ name:'Quarantine area', enter:'event', leave:'alert' }, 'CG-OUT':{ name:'Cargo dispatch gate', enter:'none', leave:'event' }
  };
  Object.keys(GEO).forEach(function(k){ (M.zones.filter(function(z){ return z.id === k; })[0] || {}).geo = GEO[k]; });
  M.zones.forEach(function(z){ z.subs.forEach(function(s){
    if (z.id === 'CT-STG' && s.id === 'DG') s.geo = { name:'Dangerous-goods hold', enter:'alert', leave:'event' };
    if (s.id === 'DP') s.cover = 'tags';
  }); });

  /* slot names of a sub-zone, in order */
  M.slotsOf = function(s){
    var L = [], n = +s.n || 0;
    for (var i = 0; i < n; i++) L.push(s.st ? 'Stand ' + (s.st + Math.floor(i / (s.per || 1))) + ' · ' + (i % (s.per || 1) + 1) : (s.pre || '') + String(i + 1).padStart(2, '0'));
    return L;
  };
  M.subOf = function(zone, sub){ var z = M.zoneById[zone]; return z && sub ? (z.subs || []).filter(function(s){ return s.id === sub; })[0] || null : null; };
  /* where exactly a unit is: { zone, sub, slot } — only what still exists (a
     move to another zone, or a sub-zone made smaller, drops the finer levels) */
  M.placeOf = function(u){
    var s = u && u.zone !== 'FLT' && (!u.subZ || u.subZ === u.zone) && M.subOf(u.zone, u.sub), ok = s && u.slot && M.slotsOf(s).indexOf(u.slot) >= 0;
    return { zone:u ? u.zone : null, sub:s || null, slot:ok ? u.slot : null };
  };
  /* "BOM › Terminal 2 › T2 Baggage Make-up › Row C › Slot C-07" */
  M.locPath = function(u){
    if (!u || u.zone === 'FLT') return ['In flight'];
    var p = M.placeOf(u), z = M.zoneById[u.zone]; if (!z) return [u.zone];
    var t = (M.terminals.filter(function(x){ return x.id === z.t; })[0] || {}).name || z.t;
    return [M.airport.code, t, z.name].concat(p.sub ? [p.sub.name] : []).concat(p.slot ? [(/^Stand/.test(p.slot) ? '' : 'Slot ') + p.slot] : []);
  };
  /* the geofence a zone or sub-zone draws, if any (enter / leave not both 'none') */
  M.fenceOf = function(zone, sub){
    var o = sub ? M.subOf(zone, sub) : M.zoneById[zone], g = o && o.geo;
    return g && g.on !== false && (g.enter !== 'none' || g.leave !== 'none') ? g : null;
  };

  /* ── statuses (FRD §8 state model): one value per dimension, never one
     overloaded status. cls = colour (ok green · p1 red · p2 amber · p3 blue ·
     gap purple · idle grey). Edited in Administration › Statuses; colours and
     names are applied on every page by js/priority.js. sys = the product's
     rules depend on it (can't be retired). */
  M.STATUS_DIMS = [['serv', 'Serviceability', 'Can it be used — decided only by an inspector'], ['ops', 'Operational', 'What it is doing now'], ['maint', 'Maintenance', 'Where it is in repair'],
    ['recon', 'Reconciliation', 'Expected against observed at the last count'], ['flag', 'Exception flags', 'Problems shown next to the state — never a state']];
  M.statuses = [
    ['serv', 'Serviceable', 'sc-forest', 'Fit to fly — can be allocated'], ['serv', 'Unserviceable', 'sc-crimson', 'Damage confirmed beyond limits — in the workshop until the RTS inspection passes'], ['serv', 'Quarantine', 'sc-crimson', 'Locked out of allocation — kept apart until a work order is completed'],
    ['ops', 'Available', 'sc-forest', 'Free on the ground'], ['ops', 'Assigned', 'sc-teal', 'Planned for a flight, not built up yet'], ['ops', 'Built-up', 'sc-teal', 'Loaded with cargo or baggage for its flight'], ['ops', 'Loaded', 'sc-teal', 'On board the aircraft, before departure'],
    ['ops', 'In-flight', 'sc-ocean', 'Away from BOM on a flight'], ['ops', 'In-transit', 'sc-ocean', 'Moving between zones'], ['ops', 'Empty', 'sc-slate', 'Not in use — in the workshop or quarantine'], ['ops', 'Unknown', 'sc-slate', 'Nobody can say — not seen past the missing rule'],
    ['maint', 'None', 'sc-slate', 'No open maintenance'], ['maint', 'Awaiting inspection', 'sc-amber', 'An inspection is requested'], ['maint', 'WO open', 'sc-violet', 'Work order open, awaiting diagnosis or parts'], ['maint', 'Under repair', 'sc-crimson', 'Being repaired'], ['maint', 'Awaiting RTS', 'sc-violet', 'Repaired — waiting for the return-to-service inspection'],
    ['recon', 'Matched', 'sc-forest', 'Expected and seen where the record says'], ['recon', 'Not seen', 'sc-slate', 'Expected by messages but not observed since the count'], ['recon', 'Unexpected', 'sc-orange', 'Observed but not expected — no message or transfer'],
    ['flag', 'Missing', 'sc-orange', 'Not seen anywhere past the missing rule'], ['flag', 'Duplicate identity', 'sc-crimson', 'The same ID seen in two places at once — blocks allocation'], ['flag', 'Custody mismatch', 'sc-amber', 'Owner not agreed for the operator or holder'],
    ['flag', 'Damage suspected', 'sc-amber', 'The vision engine suggests damage — serviceability unchanged until an inspector decides'], ['flag', 'Misplaced', 'sc-orange', 'Seen outside the zones authorised for it'], ['flag', 'Dwell exceeded', 'sc-orange', 'Idle past the dwell limit']
  ].map(function(s){ return { id:s[0] + ':' + s[1], dim:s[0], v:s[1], label:s[1], cls:s[2], desc:s[3], sys:true }; });

  M.zoneById = {};
  M.zones.forEach(function(z){ M.zoneById[z.id] = z; });

  /* vision models in production and the auto-accept band (PRD A7) */
  M.models = { ocr:'CV-OCR 4.2', dmg:'CV-DMG 2.7', autoAccept:90, deployed:'02 Oct 2026' };

  M.cameras = { total:218, online:212, degraded:4, offline:2, ocrAcc:98.4, dmgPrecision:91.2, avgConf:93 };
})();
