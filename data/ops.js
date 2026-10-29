/* Operational mock data: alerts, work queue, reconciliation, sources,
   integrations, approvals. Built on top of MOCK.ulds so IDs line up. */
(function(){
  var M = window.MOCK, U = M.ulds;
  function R_id(id){ var m = /^([A-Z]{3})(\d{4,5})([A-Z0-9]{2})$/.exec(id); return m ? m[1] + ' ' + m[2] + ' ' + m[3] : id; }
  function find(fn){ for (var i = 0; i < U.length; i++) if (fn(U[i])) return U[i]; return U[0]; }
  function all(fn){ return U.filter(fn); }

  var missing = all(function(u){ return u.flags.indexOf('Missing') >= 0; });
  var misplaced = all(function(u){ return u.flags.indexOf('Misplaced') >= 0; });
  var custody = all(function(u){ return u.flags.indexOf('Custody mismatch') >= 0; });
  var suspected = all(function(u){ return u.flags.indexOf('Damage suspected') >= 0; });
  var quarantined = find(function(u){ return u.serv === 'Quarantine'; });
  var repair = all(function(u){ return u.maint === 'Under repair'; });

  var used = {};
  function pick(fn){ var u = find(function(x){ return !used[x.id] && fn(x); }); used[u.id] = 1; return u; }
  function free(u){ return u.serv === 'Serviceable' && u.ops === 'Available' && !u.flags.length && !u.flight; }
  var dueCheck = pick(function(u){ return free(u) && u.zone === 'T2-STG'; });
  /* A2: a duplicate sighting is of a unit on the ground, and it carries the flag
     that blocks allocation (BR-003) */
  var dupe = pick(function(u){ return free(u) && u.zone === 'CT-STG'; });
  dupe.flags.push('Duplicate identity');
  /* A3: a QR unit that arrived earlier today and is now planned out on IndiGo */
  var opChange = pick(function(u){ return free(u) && u.owner === 'QR' && /BBA|CT-BD/.test(u.zone); });
  /* A4–A6: approvals point at units in the state their request describes */
  var wsh = all(function(u){ return u.serv === 'Unserviceable' && u.zone === 'WSH' && u.maint === 'WO open'; });
  var berUnit = wsh[0] || U[51], repUnit = wsh[1] || U[61];
  used[berUnit.id] = used[repUnit.id] = 1;
  var overUnit = suspected[suspected.length - 1] || U[57];
  /* A12: idle beyond the 48 h dwell limit is a flag on the unit (Rules §3.4) */
  U.forEach(function(u){ if (u.serv === 'Serviceable' && u.ops === 'Available' && u.dwellH >= 48 && u.flags.indexOf('Missing') < 0) u.flags.push('Dwell exceeded'); });
  /* 1: the reconciliation snapshot is the last full hour at BOM (IST); the
     daily run is at 00:00. Everything that quotes a time follows the clock. */
  var nowIST = new Date(Date.now() + 330 * 60000), HH = nowIST.getUTCHours(), MM = nowIST.getUTCMinutes();
  var pad = function(n){ return String(n).padStart(2, '0'); };
  var SNAP = pad(HH) + ':00';
  /* 2: every reconciliation count is a set of real units, so each number opens
     the matching list (FR-041–047, FR-074).
     · Not seen   = expected by messages but not observed since the snapshot
                    (Missing units are the ones past the missing rule, FR-044)
     · Unexpected = observed but not expected (arrived without a UCM / transfer)
     · Misplaced  = Misplaced flag (FR-045) · Custody = Custody mismatch flag (FR-046) */
  /* a free unit in zone z — or, if that zone has none left, any free unit on the ground (never one in flight) */
  function pickZ(z){ var has = U.some(function(x){ return !used[x.id] && free(x) && x.zone === z; }); return pick(function(u){ return free(u) && (has ? u.zone === z : u.zone !== 'FLT'); }); }
  var notSeen = [pickZ('CT-STG'), pickZ('CT-STG')];
  notSeen.forEach(function(u, i){ u.recon = 'Not seen'; u.lastSeenMin = 380 + i * 270; u.src = 'CAM'; });
  var unexpected = [pickZ('CT-BD'), pickZ('T2-BBA'), pickZ('CG-IN')];
  unexpected.forEach(function(u, i){ u.recon = 'Unexpected'; u.reconAgeH = [3, 7, 26][i]; u.reconNote = ['no UCM from the inbound flight', 'transfer from GHA not recorded', 'delivered by truck without a WMS record'][i]; });
  U.forEach(function(u){ if (u.flags.indexOf('Missing') >= 0) u.recon = 'Not seen'; });
  /* the zone with the largest expected-vs-observed gap raises the FR-63 exception */
  var zoneGap = M.zones.map(function(z){
    var inZ = U.filter(function(u){ return u.zone === z.id; });
    var ns = inZ.filter(function(u){ return u.recon === 'Not seen'; }).length, ux = inZ.filter(function(u){ return u.recon === 'Unexpected'; }).length;
    var obs = inZ.length - ns;
    return { z:z, obs:obs, exp:obs - ux + ns, gap:ns - ux, n:ns + ux };
  }).sort(function(a, b){ return Math.abs(b.gap) - Math.abs(a.gap) || b.n - a.n; })[0];      /* ties: the zone with more differences */

  /* sev = priority, aligned to FRD §13: p1 Critical · p2 High · p3 Medium · p4 Low.
     min = minutes ago */
  M.alerts = [
    { id:'AL-90412', sev:'p1', type:'Unserviceable allocation', min:3, uld:quarantined.id, zone:'T2-BMA',
      body:'Quarantined unit assigned to the <b>AI 131</b> build-up plan (LHR, STD in 2 h 20 min). Allocation must be reversed.', to:'Ops + ULD Control' },
    { id:'AL-90409', sev:'p1', type:'Duplicate identity', min:9, uld:dupe.id, zone:'CT-STG',
      body:'Seen at <b>CAM-CT-STG-07</b> and <b>CAM-APR-E-12</b> within 40 s — 1.6 km apart.', to:'ULD Control' },
    { id:'AL-90401', sev:'p1', type:'Custodian / operator mismatch', min:16, uld:(custody[0] || U[7]).id, zone:'APR-E',
      body:'Air Canada unit loading onto <b>EK 501</b> at Bay 54 — no interline agreement on file.', to:'Airline / GHA Manager' },
    { id:'AL-90398', sev:'p1', type:'Missing ULD', min:22, uld:(missing[0] || U[3]).id, zone:'CT-STG',
      body:'Not observed for <b>' + Math.round((missing[0] || {lastSeenMin:3100}).lastSeenMin / 60) + ' h</b>. Last seen CAM-CT-STG-11, Cargo Store row C.', to:'ULD Control' },
    { id:'AL-90395', sev:'p2', type:'Damage detected', min:27, uld:(suspected[0] || U[5]).id, zone:'T2-BBA',
      body:'Vision flagged <b>base rail dent</b> at BBA exit, confidence <b>84%</b>. Inspection required.', to:'Inspector + Workshop' },
    { id:'AL-90391', sev:'p2', type:'Wrong location', min:34, uld:(misplaced[0] || U[9]).id, zone:'APR-W',
      body:'Observed at <b>Apron West Bay 27</b>; assigned to Cargo Build-up.', to:'ULD Control / Ops' },
    { id:'AL-90388', sev:'p2', type:'Inventory mismatch', min:MM + 1, uld:null, zone:zoneGap.z.id,
      body:zoneGap.z.short + ': expected <b>' + zoneGap.exp + '</b>, observed <b>' + zoneGap.obs + '</b> after the ' + SNAP + ' reconciliation.', to:'Inventory Controller' },
    { id:'AL-90380', sev:'p2', type:'Damage detected', min:58, uld:(suspected[1] || U[11]).id, zone:'CG-IN',
      body:'Vision flagged <b>torn curtain / door</b> at Cargo Gate In, confidence <b>79%</b>.', to:'Inspector + Workshop' },
    { id:'AL-90377', sev:'p2', type:'Repair SLA breach', min:66, uld:(repair[0] || U[13]).id, zone:'WSH',
      body:'<b>WO-24117</b> in repair for 52 h — repair SLA 48 h. Defect: base rail, bent.', to:'Workshop Manager' },
    { id:'AL-90370', sev:'p3', type:'Camera / sensor outage', min:74, uld:null, zone:'T2-BBA',
      body:'<b>CAM-T2-BBA-04</b> silent for 11 min. Sub-zone BBA-B switched to manual capture.', to:'System Support / CV Ops' },
    { id:'AL-90368', sev:'p3', type:'Camera / sensor outage', min:38, uld:null, zone:'APR-W',
      body:'<b>CAM-APR-W-07</b> silent for 9 min. Stands 31–33 covered by CAM-APR-W-06 at a wider angle.', to:'System Support / CV Ops' },
    { id:'AL-90366', sev:'p3', type:'Vision model drift', min:95, uld:null, zone:'APR-E',
      body:'OCR accuracy on <b>Apron East</b> night cameras 95.1% vs baseline 98.0%.', to:'CV Operations' },
    { id:'AL-90359', sev:'p3', type:'Inbound vs outbound operator', min:120, uld:opChange.id, zone:opChange.zone,
      body:'Arrived on <b>QR 554</b> (landed about 3 h ago). The outbound plan lists it for <b>6E 1715</b>, so the operator changes from QR to 6E. Confirm the agreement or correct the CPM.', to:'Airline / GHA Manager' },
  ];

  /* an alert about a ULD lives where that ULD is on the plan */
  var byId = {}; U.forEach(function(u){ byId[u.id] = u; });
  function locate(x){ var u = x.uld && byId[x.uld]; if (u && u.zone !== 'FLT') x.zone = u.zone; }
  M.alerts.forEach(locate);
  /* sentences that name a place follow the ULD's real location */
  function zn(id){ return (M.zoneById[id] || {}).name || id; }
  M.alerts.forEach(function(x){
    if (x.type === 'Missing ULD') x.body = 'Not observed for <b>' + Math.round((byId[x.uld] || { lastSeenMin:3100 }).lastSeenMin / 60) + ' h</b>. Last seen by <b>CAM-' + x.zone + '-03</b>, ' + zn(x.zone) + '.';
    if (x.type === 'Damage detected') x.body = x.body.replace(/ at [A-Za-z ]+?, confidence/, ' on a camera in ' + (M.zoneById[x.zone] || {}).short + ', confidence');
    if (x.type === 'Damage detected' && (byId[x.uld] || {}).cat === 'Pallet') x.body = x.body.replace(/<b>[^<]*(door|curtain|panel|roof)[^<]*<\/b>/, '<b>net damage</b>');
    if (x.type === 'Wrong location') x.body = 'Observed in <b>' + zn(x.zone) + '</b>, outside the zones authorised for its owner and custodian.';
  });

  /* a unit due out on a flight soon makes its alert more urgent */
  function flightCtx(u, x){
    var f = u && u.flight && M.flightByNo && M.flightByNo[u.flight];
    if (!f || f.dir !== 'D') return {};
    if (x && x.body.indexOf(f.no) < 0) x.body += ' Assigned to <b>' + f.no + '</b>, departing in ' + Math.floor(f.t / 60) + ' h ' + (f.t % 60) + ' min.';
    return { flightMin:f.t, flight:f.no };
  }

  /* vision review items */
  /* vision reviews (FR-027): low-confidence OCR reads and unclear direction.
     AI damage candidates are not here — each one is a "Damage detected" alert
     (FRD §13) that the inspector confirms or rejects (FR-054). */
  var taken = {}; M.alerts.forEach(function(a){ if (a.uld) taken[a.uld] = 1; });
  function clean(i){
    for (var j = i; j < U.length; j++){
      var u = U[j];
      if (!taken[u.id] && !u.flags.length && u.zone !== 'FLT' && u.serv === 'Serviceable'){ taken[u.id] = 1; return u.id; }
    }
    return U[i].id;
  }
  M.reviews = [
    { kind:'OCR read', uld:clean(21), conf:82, cam:'CAM-CG-IN-02', zone:'CG-IN', min:2, alt:'1 digit unclear (8/3)' },
    { kind:'OCR read', uld:clean(29), conf:61, cam:'CAM-APR-W-03', zone:'APR-W', min:7, alt:'owner code partly hidden by a strap' },
    { kind:'Direction unclear', uld:clean(33), conf:74, cam:'CAM-CT-BU-09', zone:'CT-BU', min:11, alt:'entered and left the frame on the same side' },
    { kind:'OCR read', uld:clean(45), conf:69, cam:'CAM-T2-STG-02', zone:'T2-STG', min:19, alt:'O/0 confusion in the serial' }
  ];

  M.reviews.forEach(locate);

  /* escalation context: what the priority engine (js/priority.js) needs to
     decide impact × urgency for each alert */
  M.alerts.forEach(function(x){
    var u = x.uld && byId[x.uld];
    if (x.type === 'Missing ULD') x.ctx = { missingH:u ? u.lastSeenMin / 60 : 0 };
    if (x.type === 'Damage detected') x.ctx = flightCtx(u, x);
    if (x.type === 'Inventory mismatch') x.ctx = { diffPct:Math.round(Math.abs(zoneGap.gap) / Math.max(1, zoneGap.exp) * 1000) / 10, openShifts:0 };
    if (x.type === 'Repair SLA breach') x.ctx = { slaRatio:52 / 48 };
    if (x.type === 'Camera / sensor outage') x.ctx = { noCoverageMin:0 };
    if (x.type === 'Vision model drift') x.ctx = { acc:95.1 };
    if (x.type === 'Inbound vs outbound operator') x.ctx = { flightMin:((M.flightByNo || {})['6E 1715'] || { t:300 }).t };   /* pages without data/flights.js (Map) use the fallback, like line 105 */
  });
  /* who already owns what: acknowledged alerts run against the resolve SLA */
  var ACK = { 'Duplicate identity':'R. Menon', 'Custodian / operator mismatch':'A. Khan', 'Missing ULD':'R. Menon',
    'Wrong location':'S. Iyer', 'Inventory mismatch':'R. Menon', 'Repair SLA breach':'J. Fernandes',
    'Camera / sensor outage':'M. Rao', 'Vision model drift':'M. Rao', 'Inbound vs outbound operator':'A. Khan' };
  var dmgSeen = 0;
  M.alerts.forEach(function(x){
    if (x.type === 'Damage detected'){ if (dmgSeen++ === 0){ x.acked = true; x.ackBy = 'F. Shaikh'; } return; }
    if (ACK[x.type]){ x.acked = true; x.ackBy = ACK[x.type]; }
  });

  /* periodic serviceability checks coming due (FRD §3.1 "maintenance due"):
     tasks for the inspector, not FRD alerts */
  var due2 = pick(function(u){ return free(u) && u.zone === 'CT-STG'; }), due3 = pick(function(u){ return free(u) && u.zone === 'T1-BBA'; });
  M.inspections = [
    { uld:due2.id, zone:due2.zone, dueMin:180, note:'Owner-manual check interval ends today' },
    { uld:dueCheck.id, zone:dueCheck.zone, dueMin:1440, note:'Owner-manual check interval ends tomorrow' },
    { uld:due3.id, zone:due3.zone, dueMin:4320, note:'Owner-manual check interval ends in 3 days' }
  ];

  M.workOrders = [
    { id:'WO-24117', uld:(repair[0] || U[13]).id, pri:'p2', stage:'In repair', defect:'Base rail · bent', sla:-4 * 60 },
    { id:'WO-24121', uld:(repair[1] || U[15]).id, pri:'p1', stage:'Awaiting parts', defect:'Door panel · cracked', sla:2 * 60 + 10 },
    { id:'WO-24126', uld:(repair[2] || U[19]).id, pri:'p2', stage:'Awaiting RTS', defect:'Side panel · puncture', sla:5 * 60 + 40 },
    { id:'WO-24130', uld:(repair[3] || U[25]).id, pri:'p3', stage:'Diagnosed', defect:'Net · torn mesh', sla:21 * 60 }
  ];

  /* every unit in the workshop carries its defect, how it was found and how
     long the work order has been open (FR-073). Deterministic from the ID so
     numbers never move between reloads. */
  function h(id, n){ var x = 7; for (var i = 0; i < id.length; i++) x = (x * 31 + id.charCodeAt(i)) % 100003; return x % n; }
  var COMP = ['Base / rails', 'Door / curtain', 'Side panel', 'Roof', 'Net / straps', 'Markings / placards'];
  var COMP_W = [0, 0, 0, 1, 1, 1, 2, 2, 3, 4, 4, 5];
  /* pallets have no door, panels or roof: their damage is on the base, rails or net */
  var PAL = { 'Door / curtain':'Net / straps', 'Side panel':'Base / rails', 'Roof':'Net / straps' };
  /* containers have no net: strap damage on a container is the door curtain and its straps */
  var CON = { 'Net / straps':'Door / curtain' };
  var STAGE_MAINT = { 'Diagnosed':'WO open', 'Awaiting parts':'WO open', 'In repair':'Under repair', 'Awaiting RTS':'Awaiting RTS' };
  U.forEach(function(u){
    if (u.serv !== 'Unserviceable' && u.serv !== 'Quarantine') return;
    u.defect = COMP[COMP_W[h(u.id, COMP_W.length)]];
    u.defect = u.cat === 'Pallet' ? PAL[u.defect] || u.defect : CON[u.defect] || u.defect;
    u.found = h(u.id + 'v', 100) < 62 ? 'Vision' : 'Manual';           /* share confirmed from camera detections */
    if (/WO open|Under repair|Awaiting RTS/.test(u.maint)) u.woAgeH = 2 + h(u.id + 'a', 56);
  });
  M.workOrders.forEach(function(w){
    var u = byId[w.uld]; if (!u) return;
    u.maint = STAGE_MAINT[w.stage] || u.maint;
    u.defect = w.defect.split(' · ')[0] === 'Net' ? 'Net / straps' : w.defect.split(' · ')[0] === 'Base rail' ? 'Base / rails' :
      w.defect.split(' · ')[0] === 'Door panel' ? 'Door / curtain' : 'Side panel';
    if (u.cat === 'Pallet'){ u.defect = PAL[u.defect] || u.defect; w.defect = (u.defect === 'Net / straps' ? 'Net' : 'Base rail') + ' · ' + w.defect.split(' · ')[1]; }
    else if (CON[u.defect]){ u.defect = CON[u.defect]; w.defect = 'Door panel · ' + w.defect.split(' · ')[1]; }
    u.woAgeH = w.id === 'WO-24117' ? 52 : u.woAgeH; u.wo = w.id;
  });
  /* A8 / A23: repair SLA, labour rate, owner approval threshold, BER rule */
  M.maint = { slaH:48, rate:1500, threshold:50000, berPct:.7, value:{ Container:160000, Pallet:90000 } };
  /* units released to service after their RTS inspection (BR-010) — the
     maintenance tiles count these, so the area filter applies to them too */
  var REL_H = [2, 5, 7, 11, 14, 19, 22, 30, 38], REL_TAT = [26, 31, 22, 40, 35, 28, 44, 33, 29];
  REL_H.forEach(function(hrs, i){
    var u = pick(function(x){ return free(x) && x.zone !== 'FLT' && !x.recon; });
    u.releasedH = hrs; u.tatH = REL_TAT[i];
  });

  /* ── work orders (FR-073, A2): one per unit in the repair pipeline, and
     one per unit released in the last day. Stage drives the maintenance
     state: New / Diagnosed / Awaiting parts / Awaiting approval → WO open,
     In repair → Under repair, Awaiting RTS → Awaiting RTS. ───────────── */
  var DMG = { 'Base / rails':'bent edge rail', 'Door / curtain':'torn curtain', 'Side panel':'puncture', 'Roof':'dent and crease', 'Net / straps':'cut mesh', 'Markings / placards':'ID plate illegible' };
  /* parts kit per damaged component: [part, qty, unit cost ₹, in stock], labour hours */
  M.repairKit = {
    'Base / rails':{ parts:[['Base edge rail section', 1, 14500, true], ['Rivet and sealant kit', 1, 1200, true]], h:6 },
    'Door / curtain':{ parts:[['Door curtain', 1, 18000, false], ['Curtain strap set', 1, 2400, true]], h:3 },
    'Side panel':{ parts:[['Side panel (polycarbonate)', 1, 9800, true], ['Panel rivet kit', 1, 900, true]], h:4 },
    'Roof':{ parts:[['Roof sheet', 1, 11200, false], ['Rivet and sealant kit', 1, 1200, true]], h:5 },
    'Net / straps':{ parts:[['Pallet net', 1, 22000, false]], h:1 },
    'Markings / placards':{ parts:[['ID plate and placard set', 1, 900, true]], h:.5 }
  };
  var T = Date.now(), HR = 3600e3, TECH = ['J. Fernandes', 'P. Kulkarni', 'V. Nair'];
  function kit(comp){ var k = M.repairKit[comp] || M.repairKit['Side panel']; return { parts:k.parts.map(function(p){ return { n:p[0], qty:p[1], cost:p[2], stock:p[3] }; }), h:k.h }; }
  M.kit = kit;
  var NAMED = {}; M.workOrders.forEach(function(w){ NAMED[w.uld] = w; });
  var pipe = U.filter(function(u){ return (u.serv === 'Unserviceable' || u.serv === 'Quarantine') && /WO open|Under repair|Awaiting RTS/.test(u.maint); })
    .concat(U.filter(function(u){ return u.releasedH != null; }));
  var openedH = function(u){ return u.releasedH != null ? u.releasedH + u.tatH : u.woAgeH; };
  pipe.sort(function(a, b){ return openedH(b) - openedH(a); });
  var woNo = 24060, readyDone = false, taken = {};
  M.workOrders.forEach(function(w){ taken[w.id] = 1; });
  M.workOrders = pipe.map(function(u){
    var nw = NAMED[u.id], age = openedH(u), comp = u.defect || ['Side panel', 'Door / curtain', 'Base / rails'][h(u.id + 'cp', 3)], stage;
    comp = u.cat === 'Pallet' ? PAL[comp] || comp : CON[comp] || comp;
    var k = kit(comp);
    if (nw) stage = nw.stage;
    else if (u.releasedH != null) stage = 'Released';
    else if (u.maint === 'Awaiting RTS') stage = h(u.id + 'rt', 10) < 5 ? 'Awaiting RTS' : 'In repair';
    else if (u.maint === 'Under repair') stage = 'In repair';
    else if (u === repUnit) stage = 'Awaiting approval';
    else if (u === berUnit) stage = 'Diagnosed';
    else if (u.serv === 'Quarantine') stage = age < 18 ? 'New' : 'Diagnosed';
    else stage = ['Diagnosed', 'Awaiting parts', 'In repair', 'In repair', 'Diagnosed', 'New'][h(u.id + 'st', 6)];
    if (!nw){ while (taken['WO-' + woNo]) woNo++; taken['WO-' + woNo] = 1; }
    var w = { id:nw ? nw.id : 'WO-' + (woNo++), uld:u.id, stage:stage, comp:comp, defect:comp + ' · ' + (nw ? nw.defect.split(' · ')[1] : DMG[comp]),
      found:u.found || 'Manual', sev:/Base|Door/.test(comp) ? 'Major' : 'Moderate', shop:h(u.id + 'sh', 10) < 8 ? 'In-house' : 'External MRO',
      openedAt:T - age * HR, tech:TECH[h(u.id + 'tc', 3)], diag:null, parts:[], labourH:0, approval:null, rts:null, ber:false, hist:[] };
    if (w.shop === 'External MRO') w.extRef = 'MRO-' + (5200 + h(u.id, 700));
    /* steps that would fall after "now" are eased into the last 10 minutes, in order (not all piled on one minute) */
    var at = function(hh){ var t = w.openedAt + hh * HR, lim = T - 10 * 60000; return t <= lim ? t : T - 10 * 60000 * Math.exp(-(t - lim) / HR) - 30000; };
    w.hist.push({ at:w.openedAt, who:'F. Shaikh', what:'Work order opened · ' + w.defect.toLowerCase() + (w.found === 'Vision' ? ' (AI detection confirmed by the inspector)' : ' (found at inspection)') });
    if (stage !== 'New'){
      w.diag = { text:'Repair: replace the damaged part', by:w.tech, at:at(2) };
      w.parts = k.parts; w.labourH = k.h;
      w.hist.push({ at:w.diag.at, who:w.tech, what:'Diagnosed · ' + w.diag.text.toLowerCase() + ' · ' + w.shop.toLowerCase() });
    }
    if (u === repUnit){ w.diag.text = 'Repair: rebuild the damaged area'; w.parts = [{ n:k.parts[0].n + ' and frame section (full rebuild)', qty:1, cost:52500, stock:false }, { n:'Fittings and sealant', qty:1, cost:6000, stock:true }]; w.labourH = 4; }
    if (u === berUnit){ w.ber = true; w.diag.text = 'Beyond economical repair'; w.parts = [{ n:'Base and frame rebuild (external quote)', qty:1, cost:184000, stock:false }]; w.labourH = 4; }
    if (u === repUnit || u === berUnit) w.hist[1].what = 'Diagnosed · ' + w.diag.text.toLowerCase() + ' · ' + w.shop.toLowerCase();
    if (stage === 'Awaiting parts' && w.parts.every(function(p){ return p.stock; })) w.parts[0].stock = false;
    var later = /Awaiting parts|In repair|Awaiting RTS|Released/.test(stage);
    if (later && w.parts.some(function(p){ return !p.stock; })){
      w.hist.push({ at:at(3), who:w.tech, what:'Parts ordered · ' + w.parts.filter(function(p){ return !p.stock; }).map(function(p){ return p.n.toLowerCase(); }).join(', ') });
      if (stage === 'Awaiting parts'){ w.partsEta = 'tomorrow 10:00'; w.parts.forEach(function(p){ if (!p.stock) p.ordered = true; }); }
      else { w.parts.forEach(function(p){ p.stock = true; }); w.hist.push({ at:at(9), who:'Stores', what:'Parts received' }); }
    }
    if (/In repair|Awaiting RTS|Released/.test(stage)) w.hist.push({ at:at(10), who:w.tech, what:'Repair started' });
    if (/Awaiting RTS|Released/.test(stage)){
      w.repairedAt = u.releasedH != null ? T - (u.releasedH + 1) * HR : at(Math.max(11, age - 1));
      w.hist.push({ at:w.repairedAt, who:w.tech, what:'Repair complete · sent for the RTS inspection' });
    }
    if (stage === 'Released'){
      w.rts = { result:'Passed', by:'F. Shaikh', at:T - u.releasedH * HR - 20 * 60000 };
      w.releasedAt = T - u.releasedH * HR;
      w.hist.push({ at:w.rts.at, who:'F. Shaikh', what:'RTS inspection passed' }, { at:w.releasedAt, who:'F. Shaikh', what:'Released to service · turnaround ' + u.tatH + ' h' });
    }
    /* one repaired unit has already passed its RTS inspection: ready to release */
    if (stage === 'Awaiting RTS' && !nw && !readyDone){ readyDone = true; w.rts = { result:'Passed', by:'F. Shaikh', at:T - 25 * 60000 }; w.hist.push({ at:w.rts.at, who:'F. Shaikh', what:'RTS inspection passed · ready to release' }); }
    if (stage !== 'Released') u.maint = stage === 'In repair' ? 'Under repair' : stage === 'Awaiting RTS' ? 'Awaiting RTS' : 'WO open';
    u.wo = w.id;
    w.hist.sort(function(a, b){ return a.at - b.at; });
    return w;
  });

  /* inspections people asked for (FR-050 manual trigger) */
  [['Visible damage reported by the ramp team', 'S. Iyer', 40, /STG/], ['Door would not latch at build-up', 'A. Khan', 95, /T1-STG|T2-STG|BBA/]].forEach(function(r){
    var u = pick(function(x){ return free(x) && r[3].test(x.zone) && x.cat === 'Container'; });
    u.maint = 'Awaiting inspection'; u.inspReq = { why:r[0], by:r[1], at:T - r[2] * 60000 };
  });
  M.inspRecords = [];

  var seq = 90340, has = {};
  M.alerts.forEach(function(a){ if (a.uld) has[a.type + a.uld] = 1; });
  function raise(type, u, o){
    if (has[type + u.id]) return; has[type + u.id] = 1;
    M.alerts.push(Object.assign({ id:'AL-' + (seq -= 3), type:type, uld:u.id, zone:u.zone === 'FLT' ? 'APR-E' : u.zone }, o));
  }
  U.forEach(function(u){
    var z = (M.zoneById[u.zone] || {}).name || u.zone;
    if (u.flags.indexOf('Missing') >= 0)
      raise('Missing ULD', u, { min:MM + 1, to:'ULD Control', ctx:{ missingH:u.lastSeenMin / 60 },
        body:'Not observed for <b>' + Math.round(u.lastSeenMin / 60) + ' h</b> — flagged by the ' + SNAP + ' reconciliation. Last seen in ' + z + '.' });
    if (u.flags.indexOf('Misplaced') >= 0)
      raise('Wrong location', u, { min:6, to:'ULD Control / Ops', ctx:{},
        body:'Observed in <b>' + z + '</b>, outside the zones authorised for its current assignment.' });
    if (u.flags.indexOf('Damage suspected') >= 0){
      var conf = 72 + h(u.id + 'c', 20), part = u.cat === 'Pallet' ? ['base rail dent', 'net damage'][h(u.id + 'd', 2)] : ['base rail dent', 'door curtain tear', 'side panel puncture', 'roof crease'][h(u.id + 'd', 4)];
      var x = { min:2 + h(u.id + 'm', 25), to:'Inspector + Workshop', conf:conf,
        body:'Vision flagged <b>' + part + '</b> on a camera in ' + (M.zoneById[u.zone] || {}).short + ', confidence <b>' + conf + '%</b>. Serviceability unchanged until an inspector confirms.' };
      x.ctx = flightCtx(u, x); raise('Damage detected', u, x);
    }
    if (u.woAgeH >= M.maint.slaH)
      raise('Repair SLA breach', u, { min:Math.round((u.woAgeH - M.maint.slaH) * 60), to:'Workshop Manager',
        ctx:{ slaRatio:u.woAgeH / M.maint.slaH },
        body:'<b>' + (u.wo || 'WO-' + (24000 + h(u.id, 900))) + '</b> open for ' + Math.round(u.woAgeH) + ' h — repair SLA ' + M.maint.slaH + ' h. Defect: ' + (u.defect || '—').toLowerCase() + '.' });
  });

  M.approvals = [
    { id:'AP-3381', kind:'Write-off', uld:berUnit.id, by:'J. Fernandes', min:35, note:'Beyond economical repair: quoted ₹1.9 L exceeds the unit value · ' + (berUnit.defect || 'base / rails').toLowerCase() },
    { id:'AP-3379', kind:'Inventory adjustment', uld:null, by:'R. Menon', min:52, note:zoneGap.z.short + ' −' + Math.abs(zoneGap.gap) + ' after the zone audit (' + notSeen.map(function(u){ return R_id(u.id); }).join(', ') + ' not found)' },
    { id:'AP-3376', kind:'Damage override', uld:overUnit.id, by:'F. Shaikh', min:80, note:'Reject AI damage: dent measured 12 mm, within the allowable limit' },
    { id:'AP-3372', kind:'Repair approval', uld:repUnit.id, by:'J. Fernandes', min:140, note:'Repair cost ₹64,500 is above the ' + repUnit.owner + ' approval threshold' }
  ];
  M.workOrders.forEach(function(w){
    if (w.uld === repUnit.id){ w.approval = { state:'Pending', ap:'AP-3372' }; w.hist.push({ at:T - 140 * 60000, who:'J. Fernandes', what:'Owner approval requested · AP-3372' }); }
    if (w.uld === berUnit.id){ w.retire = 'AP-3381'; w.hist.push({ at:T - 35 * 60000, who:'J. Fernandes', what:'Write-off requested · AP-3381' }); }
  });
  M.approvals.forEach(function(a){ var w = a.uld && M.workOrders.filter(function(x){ return x.uld === a.uld; })[0]; if (w) a.wo = w.id; });

  /* reconciliation: last 24 h, hourly — expected (messages) vs observed (vision + scans) */
  var ground = U.filter(function(u){ return u.zone !== 'FLT'; }).length;
  var notSeenAll = U.filter(function(u){ return u.recon === 'Not seen'; });
  var observed = ground - notSeenAll.length, expected = ground - unexpected.length;
  function wave(i){ return Math.round(26 * Math.sin((i + 3) / 24 * Math.PI * 2)) + (i % 5); }
  var exp = [], obs = [], hrs = [], s = 7;
  for (var i = 0; i < 24; i++){
    var e = expected + wave(i) - wave(23);
    s = (s * 13 + 7) % 11;
    exp.push(e); obs.push(i === 23 ? observed : e - 2 - (s % 6));
    hrs.push(pad((HH + 1 + i) % 24) + ':00');                     /* the 24 hourly snapshots up to now */
  }
  /* discrepancies waived by a supervisor in the last day (BR-011) */
  M.reconWaived = [
    { zone:'T2-STG', h:5,  why:'Duplicate UCM for the same unit' },
    { zone:'CG-IN',  h:19, why:'Transfer recorded after the snapshot' },
    { zone:'CT-STG', h:31, why:'Audit count error, recounted' }
  ];
  var ages = notSeenAll.map(function(u){ return u.lastSeenMin / 60; })
    .concat(unexpected.map(function(u){ return u.reconAgeH; }))
    .concat(misplaced.concat(custody).map(function(u){ return u.lastSeenMin / 60; }));
  M.recon = {
    at:SNAP, sinceMin:MM, daily:'00:00', expected:expected, observed:observed, trendHrs:hrs, trendExp:exp, trendObs:obs,
    notSeen:notSeenAll.length, pastRule:missing.length, unexpected:unexpected.length, misplaced:misplaced.length, custody:custody.length,
    unresolved:notSeenAll.length + unexpected.length + misplaced.length + custody.length,
    oldestH:Math.round(Math.max.apply(null, ages)), zone:zoneGap
  };

  /* tracking events by source, last 24 h */
  M.sources = [
    { k:'CAM',  n:'Camera · vision', v:18342, c:'ok' },
    { k:'MOB',  n:'Mobile scan',     v:1206,  c:'p3' },
    { k:'RFID', n:'RFID / BLE',      v:884,   c:'idle' },
    { k:'MSG',  n:'Messages (UCM/CPM)', v:2411, c:'idle' },
    { k:'MAN',  n:'Manual entry',    v:214,   c:'p2' }
  ];

  M.integrations = [
    { n:'Vision / CV platform', s:'ok', d:'Events streaming', r:'2 s' },
    { n:'AODB / TAM / APOC',    s:'ok', d:'Flight schedule synced', r:'40 s' },
    { n:'Cargo WMS',            s:'ok', d:'Assignments in sync', r:'1 m' },
    { n:'CPM / UCM messages',   s:'p2', d:'Lagging · 14 msgs queued', r:'14 m' },
    { n:'Airline DCS',          s:'ok', d:'Baggage links OK', r:'3 m' },
    { n:'SSO / Identity',       s:'ok', d:'48 users online', r:'—' }
  ];

  /* ── unknown IDs read by cameras (FR-006): flagged, waiting to be registered
     or corrected. One is a near miss of an existing unit (an OCR slip), the
     others are genuinely new units. ───────────────────────────────────── */
  var near = U.filter(function(u){ return u.zone === 'T2-STG' && u.type === 'AKE' && u.owner === 'EK'; })[0] || U[0];
  var nearId = near.id.slice(0, -3) + String((+near.id.charAt(near.id.length - 3) + 1) % 10) + near.id.slice(-2);
  M.unknownReads = [
    { id:'AKE31406AI', cam:'CAM-CG-IN-02', zone:'CG-IN', conf:96, min:14, note:'new unit delivered by truck' },
    { id:'PMC70215QR', cam:'CAM-CT-BD-04', zone:'CT-BD', conf:93, min:38, note:'arrived on QR 554, not in the master data' },
    { id:nearId, cam:'CAM-T2-STG-05', zone:'T2-STG', conf:71, min:52, note:'one digit away from ' + R_id(near.id) + ' — possible OCR slip' }
  ].filter(function(r){ return !U.some(function(u){ return u.id === r.id; }); });

  /* ── the shift: what changed since it started ─────────────────────
     Shifts start 06:00, 14:00 and 22:00 IST. A unit that changed state during
     this shift keeps its state at shift start in u.was, so "since shift
     start" deltas are counted from units and follow the area filter. */
  var SHIFT = HH >= 22 ? 22 : HH >= 14 ? 14 : HH >= 6 ? 6 : 22;
  var sinceShift = ((HH - SHIFT + 24) % 24) * 60 + MM;
  M.shift = { start:pad(SHIFT) + ':00', sinceMin:sinceShift };
  var shiftPart = Math.min(1, sinceShift / 480);          /* allocations and arrivals build up over the 8 h shift */
  U.forEach(function(u){
    if (u.releasedH != null && u.releasedH * 60 < sinceShift)                       /* released to service this shift */
      u.was = { serv:'Unserviceable', ops:'Empty', maint:'Awaiting RTS' };
    else if ((u.serv === 'Unserviceable' || u.serv === 'Quarantine') && u.woAgeH * 60 < sinceShift)
      u.was = { serv:'Serviceable', ops:'Available', maint:'None' };                /* found damaged this shift */
    else if (/Assigned|Built-up|Loaded/.test(u.ops) && h(u.id + 's', 1000) < 400 * shiftPart)
      u.was = { ops:'Available' };                                                  /* allocated this shift */
    else if (u.ops === 'Available' && !u.flags.length && h(u.id + 'r', 1200) < 100 * shiftPart)
      u.was = { ops:'In-flight' };                                                  /* arrived this shift */
  });

  /* ── KPI norms (pending sign-off, PRD A8): a tile is coloured only when
     it breaches its norm — normal reads neutral ──────────────────────── */
  M.kpiRules = {
    serviceable:{ ratio:'scope', amber:.92, red:.88, dir:'min', txt:'target ≥ 92%' },
    available:{ ratio:'ground', amber:.20, red:.12, dir:'min', txt:'norm ≥ 20% of ground stock' },
    unserv:{ ratio:'scope', amber:.08, red:.12, dir:'max', txt:'norm ≤ 8% of fleet' },
    quar:{ cap:'QUA', amber:.8, red:1, dir:'max', txt:'quarantine area capacity' },
    missing:{ abs:true, amber:1, red:5, dir:'max', txt:'norm 0' },
    maint:{ overSla:true, amber:1, red:.25, dir:'max', txt:'repair SLA 48 h' }
  };
  /* geofence breach (Locations & Zones › geofences): a camera placed a unit
     inside the dangerous-goods hold of Cargo ULD Storage, which alerts on
     entry. It raises the existing Wrong location alert. Picked last so no
     earlier pick moves; never one the source-precedence demo uses. */
  var h11 = function(s, n){ var x = 11; for (var i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) % 100003; return x % n; };
  var dgS = M.subOf('CT-STG', 'DG'), geoU = dgS && pick(function(u){ return free(u) && u.zone === 'CT-STG' && u.src === 'CAM' && u.lastSeenMin < 60 && h11(u.id + 'px', 7) !== 0; });
  if (geoU && geoU.zone === 'CT-STG'){
    geoU.sub = 'DG'; geoU.slot = M.slotsOf(dgS)[3]; geoU.geoHit = { sub:'DG', dir:'in', alert:'AL-90406' };
    M.alerts.push({ id:'AL-90406', sev:'p2', type:'Wrong location', min:Math.max(1, Math.round(geoU.lastSeenMin)), uld:geoU.id, zone:'CT-STG', geo:{ sub:'DG', dir:'in' },
      body:'Entered the <b>Dangerous-goods hold</b> geofence (' + zn('CT-STG') + ', slot ' + geoU.slot + ') — not cleared for that area. Move it back to a storage rack.', to:'ULD Control / Ops', ctx:{} });
  }
})();
