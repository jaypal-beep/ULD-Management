/* ULD history — tracking events, master attributes and the audit trail.
   Generated on demand from each unit's CURRENT state, so the 360° timeline
   always agrees with the dashboard: the newest location event is the unit's
   last sighting, and older events walk back through how it got there.
   Every location event carries where it came from and where it went, the
   direction, the source, the confidence and an evidence reference (camera
   still or clip). Deterministic from the ULD ID (no randomness between reloads).
   Loaded after data/ops.js. */
(function(){
  var M = window.MOCK;
  function h(s, n){ var x = 11; for (var i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) % 100003; return x % n; }
  var HANDLER = {}; M.handlers.forEach(function(x){ HANDLER[x.code] = x.name; });
  var CAMS = function(zone, salt){ return 'CAM-' + zone + '-' + String(1 + h(zone + salt, Math.max(1, (M.zoneById[zone] || {}).cams || 12))).padStart(2, '0'); };
  var FLT_IN = { AI:'AI 130', '6E':'6E 1714', EK:'EK 500', QR:'QR 556', IX:'IX 252', SQ:'SQ 422', LH:'LH 764', EY:'EY 204', BA:'BA 139', AC:'AC 46' };
  var PORT = { AI:'LHR', '6E':'DEL', EK:'DXB', QR:'DOH', IX:'SHJ', SQ:'SIN', LH:'MUC', EY:'AUH', BA:'LHR', AC:'YYZ' };

  /* ── source precedence: when two sources disagree about a unit, which one
     wins, per attribute. Edited in Administration › Source Precedence (kept
     for the session as setup.srcPrec, read here so the ULD history resolves a
     disagreement the same way on every page). ──────────────────────────── */
  M.SRCN = { CAM:'Camera (vision)', RFID:'RFID tag', BLE:'BLE beacon', UWB:'UWB tag', GPS:'GPS tracker', MOB:'Mobile scan', MAN:'Manual entry', MSG:'Messages (UCM / CPM)' };
  M.srcPrec = [
    { id:'identity', n:'Identity', what:'Which ULD this is — the ID read from the plate', order:['CAM', 'RFID', 'MOB', 'MAN', 'MSG'], why:'Vision reads the plate; a tag can be swapped' },
    { id:'location', n:'Location', what:'Which zone the unit is in now', order:['CAM', 'UWB', 'BLE', 'RFID', 'GPS', 'MOB', 'MAN', 'MSG'], why:'Vision first where covered; tags fill camera gaps' },
    { id:'flight', n:'Flight association', what:'Which flight the unit is built up for or loaded on', order:['MSG', 'MOB', 'CAM', 'MAN'], why:'Load messages are the airline’s statement' },
    { id:'serv', n:'Serviceability', what:'Serviceable, damage suspected, unserviceable, quarantine', order:['MAN', 'MOB', 'CAM'], why:'Only an inspector decides; vision can only suggest' },
    { id:'maint', n:'Maintenance status', what:'Work order and repair stage', order:['MAN', 'MSG'], why:'The workshop record is the truth' }
  ];
  try { var S0 = JSON.parse(sessionStorage.getItem('uld.state') || 'null'); if (S0 && S0.setup && S0.setup.srcPrec) M.srcPrec = S0.setup.srcPrec; } catch (e){}
  /* a camera only counts where cameras cover the zone (sub-zones without one fall back to tags):
     z is a zone id, or 'zone/sub' for one sub-zone (a sub-zone marked tags-only has no camera) */
  M.covered = function(z, sub){ var p = String(z || '').split('/'); sub = sub || p[1];
    return ((M.zoneById[p[0]] || {}).cams || 0) > 0 && !((M.subOf(p[0], sub) || {}).cover === 'tags'); };
  /* a, b: { src, zone } → { win, lose, why } by the attribute's order */
  M.precede = function(attr, a, b){
    var r = (M.srcPrec || []).filter(function(x){ return x.id === attr; })[0], o = r ? r.order : [];
    var rank = function(x){ var i = o.indexOf(x.src); return i < 0 || (x.src === 'CAM' && !M.covered(x.zone)) ? 99 : i; };
    var w = rank(a) <= rank(b) ? a : b, l = w === a ? b : a, N = M.SRCN, nm = (r ? r.n : attr).toLowerCase();
    var why = rank(l) === 99 ? (l.src === 'CAM' && o.indexOf('CAM') >= 0 ? 'no camera covers ' + zn(l.zone) + ', so the ' + N[w.src].toLowerCase() + ' decides' : N[l.src] + ' is left out of the ' + nm + ' order')
      : w.src === 'CAM' ? 'Camera wins in a covered zone' : N[w.src] + ' ranks above ' + N[l.src].toLowerCase() + ' for ' + nm;
    return { win:w, lose:l, why:why, order:o };
  };

  /* ── sources that disagree: a camera and an RFID portal reader read the same
     unit in neighbouring zones a minute apart (the tag read is the newer one).
     The Location order decides which sets the location; the other stays in the
     history, marked superseded. A person's move or confirmed read since wins. ── */
  var NEXT = { 'CT-STG':'CT-BD', 'CT-BD':'CT-STG', 'T2-STG':'T2-BMA', 'T2-BBA':'T2-STG', 'T1-BBA':'T1-BMA', 'APR-E':'APR-W', 'APR-W':'APR-E' };
  var busy = {}; (M.alerts || []).concat(M.reviews || []).forEach(function(a){ if (a.uld) busy[a.uld] = 1; });
  M.ulds.filter(function(u){ return NEXT[u.zone] && u.src === 'CAM' && u.serv === 'Serviceable' && u.ops === 'Available' && !u.flags.length && !u.flight && !busy[u.id] && !u.created && u.lastSeenMin < 90; })
    .filter(function(u){ return h(u.id + 'px', 7) === 0; }).slice(0, 8)
    .forEach(function(u){ u.px = { cam:u.zone, tag:NEXT[u.zone], conf:u.conf, at:Math.max(2, u.lastSeenMin), rdr:'RFID-' + NEXT[u.zone] + '-P' + (1 + h(u.id, 4)) }; });
  M.pxOf = function(u){ var p = u.px; return p && M.precede('location', { src:'CAM', zone:p.cam }, { src:'RFID', zone:p.tag }); };
  /* apply the order to every disagreement; with a reason (the order was just
     changed) each unit that moves gets its audit entry */
  M.applyPrec = function(reason, who){
    var moved = 0;
    M.ulds.forEach(function(u){
      var p = u.px; if (!p || u.zone0) return;
      var r = M.pxOf(u), cam = r.win.src === 'CAM', was = u.zone;
      u.zone = r.win.zone; u.src = r.win.src; u.conf = cam ? p.conf : null; u.lastSeenMin = cam ? p.at + 1 : p.at;
      if (reason && was !== u.zone){
        moved++;
        M.audit.push({ uld:u.id, at:Date.now(), who:who || 'Master Admin', field:'Location', from:R_z(was), to:R_z(u.zone), reason:'Source precedence changed — ' + reason, note:r.why, tl:0 });
      }
    });
    return moved;
  };
  function R_z(id){ return ((M.zoneById[id] || {}).short) || id; }

  /* what a camera event at a zone is called, per direction ('in' entering ·
     'out' leaving · 'pass' through a gate · null seen in place) */
  M.camKind = function(z, dir){
    if (z === 'CG-IN') return ['Gate in', 'Received at the cargo inbound gate'];
    if (z === 'CG-OUT') return ['Gate out', 'Dispatched through the cargo outbound gate'];
    if (/BMA/.test(z)) return dir === 'out' ? ['Make-up out', 'Left ' + zn(z) + ' — dispatched from baggage build-up'] : dir ? ['Make-up in', 'Received at ' + zn(z) + ' for baggage build-up'] : ['Sighting', 'Seen in ' + zn(z)];
    if (/BBA/.test(z)) return dir === 'out' ? ['Breakdown out', 'Left ' + zn(z) + ' — dispatched from baggage breakdown'] : dir ? ['Breakdown in', 'Received at ' + zn(z) + ' for baggage breakdown'] : ['Sighting', 'Seen in ' + zn(z)];
    return dir === 'out' ? ['Sighting', 'Left ' + zn(z)] : dir ? ['Moved', 'Moved into ' + zn(z)] : ['Sighting', 'Seen in ' + zn(z)];
  };

  /* ── master attributes (FRD §10 ULD Master) ───────────────────────── */
  M.uldMaster = function(u){
    var m = master(u);
    if (u.inspAt){ m.lastInspDays = 0; m.nextInspDays = 365; }       /* inspected in this session */
    return m;
  };
  function master(u){
    var spec = M.typeSpec[u.type] || {};
    if (u.master) return Object.assign({ serial:u.id.slice(3, -2), spec:spec, lastInspDays:0, nextInspDays:365 }, u.master);
    var mk = ['Aerolite', 'NordPak', 'Skycase', 'ULD Works'][h(u.id + 'mk', 4)];
    var year = 2014 + h(u.id + 'y', 11);
    var lastInsp = 20 + h(u.id + 'li', 300);                     /* days ago */
    return {
      serial:u.id.slice(3, -2), maker:mk, made:year, cert:(u.cat === 'Pallet' ? 'ETSO-C90d' : 'TSO-C90c') + ' · ' + mk.toUpperCase().slice(0, 3) + '-' + (1000 + h(u.id + 'c', 8999)),
      spec:spec, lastInspDays:lastInsp, nextInspDays:Math.max(1, 365 - lastInsp)
    };
  };

  /* ── tracking events, newest first ───────────────────────────────────
     { min (minutes ago), type, text, zone, src, conf, cam, by, lagMin (received later), confirmed,
       loc (a location event) · from → to (zone ids; 'FLT' = the aircraft) · dir ('in' | 'out' | 'pass' | null) ·
       ev (evidence: camera still IMG-… or clip CLIP-…) · rdr (tag reader) · flight · prec { why } · sup (superseded) } */
  M.eventsFor = function(u){
    if (u.created){                               /* registered in this session: its history starts now */
      var C = M.audit.filter(function(a){ return a.uld === u.id; }).map(function(a){
        var reg = a.field === 'Registered';
        return { min:Math.max(0, (Date.now() - a.at) / 60000), type:a.field, text:a.from + ' → ' + a.to + ' — ' + a.reason, zone:u.zone, src:reg ? u.src : 'MAN', by:a.who, conf:reg ? u.conf : null, cam:reg ? u.cam : null, loc:reg ? 1 : 0, from:reg ? null : undefined };
      });
      if (!C.length) C.push({ min:Math.max(0, (Date.now() - u.createdAt) / 60000), type:'Registered', text:'Registered in ' + zn(u.zone) + ' — ' + (u.idSource || 'manual entry'), zone:u.zone, src:u.src, conf:u.conf, cam:u.cam, by:'Master Admin', loc:1, from:null });
      return trace(u, C);
    }
    var E = [], z0 = u.zone0 || (u.px ? u.px.cam : u.zone);     /* z0: where it was before any change made in this session */
    var cam = function(zone, salt){ return CAMS(zone, salt); };
    function add(o){ E.push(Object.assign({ src:'CAM', conf:null, by:null, lagMin:0 }, o)); }
    function camConf(salt){ return 90 + h(u.id + salt, 9); }
    /* a camera movement event at a zone: type and wording from M.camKind */
    function camEv(min, zone, dir, salt, o){
      var k = M.camKind(zone, dir);
      add(Object.assign({ min:min, type:k[0], text:k[1], zone:zone, src:'CAM', cam:cam(zone, salt), conf:camConf(salt), loc:1, dir:dir, hold:dir === 'out' }, o || {}));   /* hold: the camera at the exit saw it leave; the next zone's camera places it */
    }
    function sight(zone, min, text, salt, o){
      var c = 88 + h(u.id + salt, 12);
      add(Object.assign({ min:min, type:'Sighting', text:text, zone:zone, src:'CAM', cam:cam(zone, salt), conf:c, loc:1,
        lagMin:h(u.id + salt + 'l', 9) === 0 ? 9 + h(u.id, 6) : 0, confirmed:c < 90 }, o || {}));
    }
    var inF = FLT_IN[u.owner] || 'AI 130', port = PORT[u.owner] || 'DXB';

    /* what people did to it in this session (confirmed camera reads, manual moves, corrections, transfers…) */
    var S = [];
    M.audit.filter(function(a){ return a.uld === u.id && a.tl !== 0; }).forEach(function(a){
      var c = a.cam;                              /* a camera read a person confirmed in Vision Review (js/vision.js) */
      if (c) return S.push({ min:Math.max(0, (Date.now() - c.at) / 60000), type:c.type, text:c.text + ' — ' + a.reason, zone:c.zone, from:c.from, to:c.to, dir:c.dir, src:'CAM', cam:c.cam, conf:c.conf,
        loc:1, ev:c.ev, flight:c.flight, by:'confirmed by ' + a.who, confirmed:true, lagMin:0, sess:1 });
      var mv = a.field === 'Location';
      S.push({ min:Math.max(0, (Date.now() - a.at) / 60000), type:a.field, text:a.from + ' → ' + a.to + ' — ' + a.reason, zone:mv ? zid(a.to) : u.zone, src:'MAN', by:a.who, conf:null, lagMin:0,
        loc:mv ? 1 : 0, from:mv ? zid(a.from) : undefined, dir:mv ? 'in' : undefined, sess:1 });
    });
    var sMax = S.reduce(function(m, e){ return Math.max(m, e.min); }, -1);
    /* seeded history ends at the last sighting before this session; always older than what happened since */
    var t = u.px ? u.px.at : u.seen0 ? u.seen0.min : u.lastSeenMin || 0;
    if (sMax >= 0 && t <= sMax) t = Math.ceil(sMax) + 2;
    var legacy = u.zone0 && !u.seen0;            /* moved by hand this session (old time not kept): the move is the current sighting */

    /* now */
    var bagOut = /BMA/.test(z0) || (/APR|FLT/.test(z0) && u.cat === 'Container' && h(u.id + 'bg', 3) === 0);
    var bu = bagOut ? (/BMA/.test(z0) ? z0 : (h(u.id + 'tm', 2) ? 'T2-BMA' : 'T1-BMA')) : 'CT-BU';     /* where it was (or will be) built up */
    if (z0 === 'FLT'){
      var f = u.flight && M.flightByNo[u.flight];
      if (u.inbound && f){
        add({ min:Math.max(20, t - 30), type:'Departed', text:'Departed ' + f.port + ' on ' + f.no + ' — inbound to BOM, STA in ' + R_m(f.t), zone:'FLT', src:'MSG', loc:1, from:f.port, to:'FLT', dir:'out', flight:f.no });
        add({ min:t + 20, type:'Loaded', text:'Loaded on ' + f.no + ' at ' + f.port + ' (CPM from the origin station)', zone:'FLT', src:'MSG', flight:f.no });
      } else {
        add({ min:Math.max(20, t - 30), type:'Departed', text:'Departed BOM on a network flight — away from BOM', zone:'FLT', src:'MSG', loc:1, to:'FLT', dir:'out' });
        add({ min:t + 20, type:'Loaded', text:'Loaded on board at the apron', zone:'APR-E', src:'CAM', cam:cam('APR-E', 'ld'), conf:94 });
        camEv(t + 40, 'APR-E', 'in', 'ap', { from:bagOut ? bu : 'CG-OUT', text:'Moved onto ' + zn('APR-E') + ' for loading' });
        if (bagOut) camEv(t + 55, bu, 'out', 'bo', { to:'APR-E' });
        else camEv(t + 55, 'CG-OUT', 'pass', 'go', { from:'CT-BU', text:'Dispatched through the cargo outbound gate to the apron' });
      }
      t += 80;
    } else if (u.flags.indexOf('Missing') >= 0){
      add({ min:Math.max(1, (M.recon && M.recon.sinceMin) || 10), type:'Flagged missing', text:'Not observed since the last sighting — flagged by the ' + (M.recon ? M.recon.at : '') + ' reconciliation', zone:z0, src:'SYS' });
      sight(z0, t, 'Last sighting in ' + zn(z0), 'm1');
    } else if (u.px){
      /* two sources a minute apart: the Location order decides */
      var p = u.px, r = M.pxOf(u), camWon = r.win.src === 'CAM', ord = 'Location order: ' + r.order.join(' › ');
      sight(p.cam, t + 1, 'Seen in ' + zn(p.cam), 'now', { conf:p.conf, confirmed:false, lagMin:0, prec:{ why:r.why, order:ord }, sup:!camWon });
      add({ min:t, type:'Tag read', text:'RFID portal reader placed it in ' + zn(p.tag) + ' — 1 min after the camera', zone:p.tag, src:'RFID', rdr:p.rdr, loc:1,
        prec:{ why:r.why, order:ord }, sup:camWon });
    } else if (!legacy){
      var g = M.camKind(z0, z0 === 'CG-IN' ? 'in' : z0 === 'CG-OUT' ? 'pass' : null), was = u.seen0 || u;
      var pl = M.placeOf(u);                    /* the exact place goes in the sighting's words */
      if (was.src === 'CAM') sight(z0, t, g[1] + (pl.sub ? ' — ' + pl.sub.name + (pl.slot ? ', ' + (/^Stand/.test(pl.slot) ? '' : 'slot ') + pl.slot : '') : ''), 'now', { type:g[0], dir:/CG-/.test(z0) ? (z0 === 'CG-IN' ? 'in' : 'pass') : undefined, flight:/CG-OUT/.test(z0) && u.flight || undefined });
      else add({ min:t, type:'Sighting', text:(was.src === 'RFID' ? 'Tag read in ' : 'Scanned in ') + zn(z0), zone:z0, src:was.src, loc:1, rdr:was.src === 'RFID' ? 'RFID-' + z0 + '-P' + (1 + h(u.id, 4)) : null, by:was.src === 'MOB' ? 'R. Pillai (mobile)' : was.src === 'MAN' ? 'S. Iyer' : null });
    }
    t = Math.max(t, 5);

    /* how it got here: built up for its flight, then out to the gate or the apron */
    var za = z0;                                  /* where the arrival brought it */
    if (u.flight && z0 !== 'FLT'){
      var fl = M.flightByNo[u.flight], ap = M.apronOf(fl.bay), built = /Built-up|Loaded/.test(u.ops);
      if (built) za = bu;
      if (u.ops === 'Loaded') add({ min:t + 15, type:'Loaded', text:'Loaded on ' + u.flight + ' at Bay ' + fl.bay, zone:ap, src:'CAM', cam:cam(ap, 'lo'), conf:95, flight:u.flight });
      if (built && z0 !== bu){
        if (/APR/.test(z0)) camEv(t + 25, z0, 'in', 'ap', { from:bagOut ? bu : 'CG-OUT', text:'Moved onto ' + zn(z0) + ' for ' + u.flight, flight:u.flight });
        if (bagOut) camEv(t + 40, bu, 'out', 'bo', { to:z0, text:'Left ' + zn(bu) + ' for ' + u.flight + ' — dispatched from baggage build-up', flight:u.flight });
        else if (z0 !== 'CG-OUT') camEv(t + 40, 'CG-OUT', 'pass', 'go', { from:bu, text:'Dispatched through the cargo outbound gate for ' + u.flight, flight:u.flight });
      }
      if (built) add({ min:t + 70, type:'Build-up', text:'Built up for ' + u.flight + ' (' + (bagOut ? 'baggage' : 'cargo') + ')', zone:bu, src:'WMS', flight:u.flight });
      add({ min:t + 130, type:'Assigned', text:'Assigned to ' + u.flight + ' → ' + fl.port + (u.operator !== u.owner ? ' · operated by ' + u.operator : ''), zone:'—', src:'MSG', flight:u.flight });
      t += 140;
    }
    if (u.serv !== 'Serviceable'){
      var dmgAgo = (u.woAgeH || 6) * 60;
      if (u.maint === 'Awaiting RTS') add({ min:Math.max(t + 30, 90), type:'Repaired', text:'Repair completed — awaiting the RTS inspection', zone:'WSH', src:'MAN', by:'J. Fernandes' });
      if (u.maint === 'Under repair') add({ min:Math.max(t + 20, 60), type:'Repair started', text:'Repair started · ' + (u.defect || 'damage').toLowerCase(), zone:'WSH', src:'MAN', by:'J. Fernandes' });
      add({ min:dmgAgo - 10, type:'Work order', text:'Work order ' + (u.wo || 'WO-' + (24000 + h(u.id, 900))) + ' opened', zone:z0, src:'SYS' });
      add({ min:dmgAgo, type:'Damage confirmed', text:'Inspector confirmed ' + (u.defect || 'damage').toLowerCase() + ' beyond allowable limits → ' + (u.serv === 'Quarantine' ? 'quarantine' : 'unserviceable'), zone:z0, src:'MAN', by:'F. Shaikh' });
      if (u.found === 'Vision') add({ min:dmgAgo + 25, type:'AI detection', text:'Vision flagged ' + (u.defect || 'damage').toLowerCase() + ' — suggestion, serviceability unchanged', zone:z0, src:'CAM', cam:cam(z0, 'ai'), conf:78 + h(u.id + 'ac', 15), confirmed:true });
      t = dmgAgo + 40;
    }
    if (u.flags.indexOf('Damage suspected') >= 0)
      add({ min:Math.max(1, t - 3), type:'AI detection', text:'Vision flagged possible damage — awaiting an inspector (serviceability unchanged)', zone:z0, src:'CAM', cam:cam(z0, 'ai'), conf:72 + h(u.id + 'c', 20) });
    if (u.releasedH != null) add({ min:u.releasedH * 60, type:'Returned to service', text:'RTS inspection passed — back to Serviceable after ' + u.tatH + ' h in the workshop', zone:'WSH', src:'MAN', by:'F. Shaikh' });

    /* the arrival that brought it to BOM: off the aircraft, through breakdown
       (baggage) or the cargo inbound gate (cargo), into where it is now */
    if (z0 !== 'FLT'){
      var dw = Math.max(t + 60, (u.dwellH || 2) * 60), bag = /T1|T2/.test(za), bba = bag ? za.slice(0, 2) + '-BBA' : 'CT-BD';
      var into = function(min, from, o){ var k = M.camKind(za, 'in'); camEv(min, za, 'in', 'mv', Object.assign({ from:from, text:k[1] + (u.flight && /BMA/.test(za) ? ' — ' + u.flight : ''), flight:/BMA/.test(za) && u.flight || undefined }, o || {})); };
      if (/APR/.test(za)){ if (za !== 'APR-W') into(dw, 'APR-W'); }
      else if (bag){
        if (za !== bba){ into(dw, bba); camEv(dw + 30, bba, 'out', 'bx', { to:za }); }
        add({ min:dw + 80, type:'Breakdown', text:'Broken down after arrival on ' + inF, zone:bba, src:'WMS', flight:inF });
        camEv(dw + 110, bba, 'in', 'bi', { from:'APR-W', text:'Received at ' + zn(bba) + ' from ' + inF + ' for baggage breakdown', flight:inF });
      } else {
        if (za !== 'CG-IN'){
          if (za !== 'CT-BD') into(dw, 'CT-BD');
          add({ min:dw + 80, type:'Breakdown', text:'Broken down after arrival on ' + inF, zone:'CT-BD', src:'WMS', flight:inF });
          camEv(dw + 100, 'CT-BD', 'in', 'cb', { from:'CG-IN', text:'Moved into ' + zn('CT-BD') + ' for breakdown', flight:inF });
        }
        var gi = za === 'CG-IN' && E.filter(function(e){ return e.type === 'Gate in'; })[0];      /* at the gate now: that read is the receipt */
        if (gi) Object.assign(gi, { from:'APR-W', text:gi.text + ' from ' + inF + ' (' + port + ')', flight:inF });
        else camEv(dw + 115, 'CG-IN', 'in', 'gi', { from:'APR-W', text:'Received at the cargo inbound gate from ' + inF + ' (' + port + ')', flight:inF });
      }
      camEv(dw + 140, 'APR-W', 'in', 'ul', { from:'FLT', type:'Unloaded', text:'Unloaded from ' + inF + ' at the apron', flight:inF });
      add({ min:dw + 150, type:'Arrived', text:'Arrived on ' + inF + ' from ' + port + ' — UCM received', zone:'—', src:'MSG', flight:inF });
      if (h(u.id + 'tr', 3) === 0) add({ min:dw + 400, type:'Custody', text:'Custody handed from ' + u.owner + ' to ' + u.custodian + ' (' + (HANDLER[u.custodian] || u.custodian) + ')', zone:'APR-W', src:'MAN', by:'A. Khan' });
    }
    return trace(u, E.concat(S));
  };
  /* newest first · previous → new location and direction, walking forward in
     time (a superseded reading or a unit leaving a zone does not move it) ·
     an evidence reference on every camera event */
  function trace(u, E){
    E.sort(function(a, b){ return a.min - b.min; });
    var loc = null, cur = null;
    for (var i = E.length - 1; i >= 0; i--){
      var e = E[i];
      if (e.src === 'CAM' && e.cam && !e.ev) e.ev = (e.dir ? 'CLIP-' : 'IMG-') + e.cam.slice(4) + '-' + (1000 + h(u.id + e.type + Math.round(e.min), 9000));
      if (!e.loc) continue;
      if (e.to == null) e.to = e.dir === 'out' ? null : e.zone;
      if (e.from === undefined) e.from = loc;
      if (e.dir === undefined) e.dir = e.from && e.from !== e.to ? 'in' : null;
      if (e.dir === 'out' && e.from == null) e.from = e.zone;
      if (!e.sup && !e.hold){ loc = e.to; cur = e; }
    }
    if (cur) cur.now = true;                      /* the event that sets the current location */
    return fence(u, E);
  }
  /* geofences (Locations & Zones): a move that crosses the edge of a fenced
     zone or sub-zone adds "Left geofence" / "Entered geofence" next to it, with
     the same source and evidence. A crossing set to alert names the Wrong
     location alert; a move a person recorded (with a reason) never alerts. */
  function fence(u, E){
    var G = [], out = {};
    function add(e, zone, sub, dir, from, to){
      var g = M.fenceOf(zone, sub), act = g && g[dir === 'in' ? 'enter' : 'leave'];
      if (!act || act === 'none') return;
      var hit = u.geoHit && e.now && u.geoHit.sub === sub && u.geoHit.dir === dir ? u.geoHit.alert : null, man = e.src === 'MAN' || !!e.sess;
      var where = zn(zone) + (sub ? ' › ' + ((M.subOf(zone, sub) || {}).name || sub) : '');
      G.push({ min:e.min + (dir === 'in' ? -0.001 : 0.001), type:dir === 'in' ? 'Entered geofence' : 'Left geofence', zone:zone, from:from, to:to, dir:dir, src:e.src, conf:e.conf, by:e.by, ev:e.ev, flight:e.flight, lagMin:e.lagMin, confirmed:e.confirmed, sess:e.sess,
        text:(dir === 'in' ? 'Entered' : 'Left') + ' the “' + g.name + '” geofence — ' + where + (e.cam || e.rdr ? ' · seen by ' + (e.cam || e.rdr) : '') +
          (act !== 'alert' ? '' : hit ? ' — Wrong location alert ' + hit + ' raised' : man ? ' — recorded by a person with a reason, so no alert' : ' — this crossing raises a Wrong location alert'),
        geo:{ name:g.name, act:act, alert:hit, sub:sub || null } });
    }
    for (var i = E.length - 1; i >= 0; i--){
      var e = E[i]; if (!e.loc || e.sup) continue;
      if (e.dir === 'out'){ if (M.zoneById[e.zone]){ add(e, e.zone, null, 'out', e.zone, e.to); out[e.zone] = 1; } continue; }
      if (e.from && e.to && e.from !== e.to){
        if (M.zoneById[e.from] && !out[e.from]) add(e, e.from, null, 'out', e.from, e.to);
        if (M.zoneById[e.to]) add(e, e.to, null, 'in', e.from, e.to);
        out = {};
      }
      if (e.now && u.sub && e.to === u.zone){ var p = M.placeOf(u); if (p.sub) add(e, u.zone, p.sub.id, 'in', u.zone, u.zone); }
    }
    return G.length ? E.concat(G).sort(function(a, b){ return a.min - b.min; }) : E;
  }
  function zn(id){ return id === 'FLT' ? 'flight' : ((M.zoneById[id] || {}).name || id); }
  function zid(name){ if (name === 'In flight') return 'FLT'; var z = M.zones.filter(function(x){ return x.short === name || x.name === name || x.id === name; })[0]; return z ? z.id : name; }
  function R_m(m){ return m >= 60 ? Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') + ' min' : m + ' min'; }

  /* ── audit trail (FR-82, BR-012): seeded history + what users do in this session ── */
  M.audit = [];                                   /* appended by js/uldactions.js; never edited */
  M.auditFor = function(u){
    var A = M.audit.filter(function(a){ return a.uld === u.id; }).slice().reverse();
    if (u.created) return A.concat(u.regAudit ? [Object.assign({ at:u.createdAt }, u.regAudit)] : []);
    var seed = [];
    if (u.serv !== 'Serviceable') seed.push({ min:(u.woAgeH || 6) * 60, who:'F. Shaikh', field:'Serviceability', from:'Serviceable', to:u.serv, reason:'Defect beyond allowable limits' });
    if (u.releasedH != null) seed.push({ min:u.releasedH * 60, who:'F. Shaikh', field:'Serviceability', from:'Unserviceable', to:'Serviceable', reason:'RTS inspection passed' });
    if (u.flight) seed.push({ min:200, who:'WMS interface', field:'Flight link', from:'—', to:u.flight, reason:'Allocation from the build-up plan' });
    if (u.flags.indexOf('Missing') >= 0) seed.push({ min:(M.recon && M.recon.sinceMin) || 10, who:'Reconciliation', field:'Flag', from:'—', to:'Missing', reason:'Not observed past the missing rule' });
    if (u.px){ var r = M.pxOf(u); seed.push({ min:u.px.at, who:'Source precedence', field:'Location', from:R_z(r.lose.zone) + ' (' + r.lose.src + ')', to:R_z(r.win.zone) + ' (' + r.win.src + ')', reason:r.why }); }
    if (h(u.id + 'tr', 3) === 0 && u.zone !== 'FLT') seed.push({ min:(u.dwellH || 2) * 60 + 400, who:'A. Khan', field:'Custodian', from:u.owner, to:u.custodian, reason:'Handover after arrival' });
    seed.push({ min:(M.uldMaster(u).lastInspDays) * 1440, who:'F. Shaikh', field:'Inspection', from:'—', to:'Passed', reason:'Periodic serviceability check' });
    return A.concat(seed.sort(function(a, b){ return a.min - b.min; }));
  };
  M.applyPrec();
})();
