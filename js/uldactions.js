/* ULD actions — one implementation for every screen that changes a ULD
   (Dashboard, Registry inspector, ULD 360°). Each action:
     1. opens the reason dialog with old → new (no silent changes),
     2. changes the unit in the mock data,
     3. appends an audit entry (MOCK.audit, read-only afterwards),
     4. calls done(message) so the page re-renders and toasts.
   (window.ULDACT) */
(function(){
  var M = window.MOCK;
  var A = {};
  var ME = 'Master Admin';

  function audit(u, field, from, to, reason, note){
    M.audit.push({ uld:u.id, at:Date.now(), who:A.actor || ME, field:field, from:from, to:to, reason:reason, note:note || '' });
    if (M.saveSoon) M.saveSoon();
  }
  function alertOf(u, type){ return M.alerts.filter(function(a){ return a.uld === u.id && a.type === type; })[0]; }
  function dropAlert(a){ if (a) M.alerts = M.alerts.filter(function(x){ return x !== a; }); }
  var PART = [['base rail', 'Base / rails'], ['door', 'Door / curtain'], ['side panel', 'Side panel'], ['roof', 'Roof'], ['net', 'Net / straps']];
  function zoneOpts(){ return M.zones.map(function(z){ return [z.id, z.name]; }); }

  /* can this unit be allocated right now? (allocation rule, IA §4) */
  A.verdict = function(u){
    if (u.ops === 'Retired') return { ok:false, why:'Retired' };
    if (u.serv !== 'Serviceable') return { ok:false, why:u.serv === 'Quarantine' ? 'In quarantine' : 'Unserviceable' };
    if (u.flags.indexOf('Missing') >= 0) return { ok:false, why:'Missing — not seen for ' + Math.round(u.lastSeenMin / 60) + ' h' };
    if (u.flags.indexOf('Duplicate identity') >= 0) return { ok:false, why:'Identity not confirmed (duplicate sighting)' };
    if (u.flags.indexOf('Custody mismatch') >= 0) return { ok:false, why:'Owner not agreed for the operator' };
    if (u.ops !== 'Available') return { ok:false, why:'Already ' + R.opsName(u.ops).toLowerCase() + (u.flight ? ' (' + u.flight + ')' : ''), busy:true };
    if (u.flags.indexOf('Damage suspected') >= 0) return { ok:true, warn:'AI damage suspected — confirm before loading' };
    return { ok:true };
  };

  /* the AI said "damage": a person confirms (→ quarantine + work order) ... */
  A.confirmDamage = function(u, done){
    var a = alertOf(u, 'Damage detected');
    UI.reason({
      title:'Confirm damage · ' + R.uldId(u.id), sub:'AI candidate ' + (a && a.conf ? a.conf + '% · ' : '') + u.type + ' · owner ' + u.owner,
      from:'Serviceable · ✦ AI suspected', to:'Quarantine · WO open',
      reasons:['Beyond allowable limits (CMM / ODLN)', 'Structural — unsafe to load', 'Repeat damage on the same component'],
      confirm:'Confirm and quarantine', danger:true,
      onConfirm:function(reason, note){
        u.flags = u.flags.filter(function(f){ return f !== 'Damage suspected'; });
        u.serv = 'Quarantine'; u.maint = 'WO open'; u.found = 'Vision'; u.woAgeH = 0;
        var m = a && /<b>([^<]+)<\/b>/.exec(a.body), part = m ? m[1] : 'damage';
        u.defect = (PART.filter(function(p){ return part.indexOf(p[0]) >= 0; })[0] || [0, u.defect || 'Base / rails'])[1];
        dropAlert(a);
        var wo = window.WSH ? WSH.create(u, { comp:u.defect, what:part, found:'Vision', from:'AI detection confirmed', evidence:{ ai:a && a.conf } }) : null;
        audit(u, 'Serviceability', 'Serviceable', 'Quarantine', reason, note);
        var extra = '';
        var f = u.flight && M.flightByNo[u.flight];
        if (f && f.dir === 'D'){
          M.alerts.unshift({ id:'AL-' + (90500 + M.alerts.length), type:'Unserviceable allocation', min:0, uld:u.id, zone:u.zone, to:'Ops + ULD Control',
            body:'Just quarantined, still assigned to <b>' + f.no + '</b> (STD in ' + R.mins(f.t) + '). Remove it from the flight.', ctx:{} });
          extra = ' · still on ' + f.no + ' → Critical alert raised: Unserviceable allocation';
        }
        done('Damage confirmed', R.uldId(u.id) + ' · quarantined, work order ' + (wo ? wo.id + ' ' : '') + 'opened · ' + reason + extra + ' · audit entry created.');
      }
    });
  };
  /* ... or rejects it (flag cleared, the override is recorded) */
  A.rejectDamage = function(u, done){
    var a = alertOf(u, 'Damage detected');
    UI.reason({
      title:'Reject AI detection · ' + R.uldId(u.id), sub:'The unit stays serviceable; the model gets this as feedback',
      from:'✦ AI damage suspected', to:'No damage · flag cleared',
      reasons:['False positive — no damage', 'Within allowable limits', 'Old, already repaired damage', 'Camera artefact (glare, rain, shadow)'],
      confirm:'Reject detection',
      onConfirm:function(reason, note){
        u.flags = u.flags.filter(function(f){ return f !== 'Damage suspected'; });
        dropAlert(a);
        audit(u, 'AI detection', 'Damage suspected', 'Rejected', reason, note);
        done('AI detection rejected', R.uldId(u.id) + ' · ' + reason + ' · override recorded.');
      }
    });
  };

  A.raiseInspection = function(u, done){
    UI.reason({
      title:'Raise inspection · ' + R.uldId(u.id), sub:u.type + ' · ' + R.zoneName(u.zone),
      from:'Maintenance: ' + u.maint, to:'Awaiting inspection',
      reasons:['Visible damage reported', 'Periodic check due', 'Before allocation to a flight', 'Owner request'],
      confirm:'Raise inspection',
      onConfirm:function(reason, note){
        var was = u.maint; u.maint = 'Awaiting inspection'; u.inspReq = { why:reason, by:ME, at:Date.now() };
        audit(u, 'Maintenance', was, 'Awaiting inspection', reason, note);
        done('Inspection raised', R.uldId(u.id) + ' · added to the inspector worklist · ' + reason + '.');
      }
    });
  };

  /* manual capture when cameras can't see it (mobile / manual fallback) */
  A.manualMove = function(u, done){
    UI.reason({
      title:'Record manual move · ' + R.uldId(u.id), sub:'Use when no camera covers the unit or it was not detected',
      from:R.zoneName(u.zone), to:'the zone you choose',
      field:{ label:'Moved to', options:zoneOpts(), value:u.zone === 'FLT' ? '' : u.zone },
      reasons:['Camera blind spot', 'Camera offline · zone on manual capture', 'Found during a search', 'Detection missed the unit'],
      confirm:'Record move',
      onConfirm:function(reason, note, zone){
        var was = R.zoneName(u.zone), wasMissing = u.flags.indexOf('Missing') >= 0;
        if (!u.zone0) u.zone0 = u.zone;          /* history before this session keeps the old zone */
        u.zone = zone; u.src = 'MAN'; u.conf = null; u.lastSeenMin = 0; u.dwellH = 0;
        if (wasMissing){
          u.flags = u.flags.filter(function(f){ return f !== 'Missing'; });
          if (u.ops === 'Unknown') u.ops = 'Available';
          delete u.recon;
          dropAlert(alertOf(u, 'Missing ULD'));
        }
        audit(u, 'Location', was, R.zoneName(zone), reason, note);
        done(wasMissing ? 'Missing ULD found' : 'Move recorded', R.uldId(u.id) + ' · now in ' + R.zoneName(zone) + ' (manual)' + (wasMissing ? ' · Missing alert resolved (Found)' : '') + ' · audit entry created.');
      }
    });
  };

  /* adjustment without a physical move (FR-047): the record was wrong */
  A.correctLocation = function(u, done){
    UI.reason({
      title:'Correct location · ' + R.uldId(u.id), sub:'An inventory adjustment — the unit did not move, the record was wrong',
      from:R.zoneName(u.zone), to:'the corrected zone',
      field:{ label:'Correct zone', options:zoneOpts(), value:'' },
      reasons:['Wrong zone recorded by a scan', 'OCR attached the read to the wrong unit', 'Audit count found it elsewhere'],
      confirm:'Correct location', danger:true,
      onConfirm:function(reason, note, zone){
        var was = R.zoneName(u.zone);
        if (!u.zone0) u.zone0 = u.zone;
        u.zone = zone; u.flags = u.flags.filter(function(f){ return f !== 'Misplaced'; });
        dropAlert(alertOf(u, 'Wrong location'));
        audit(u, 'Location (adjustment)', was, R.zoneName(zone), reason, note);
        done('Location corrected', R.uldId(u.id) + ' · ' + was + ' → ' + R.zoneName(zone) + ' · adjustment recorded.');
      }
    });
  };

  A.transferCustody = function(u, done){
    UI.reason({
      title:'Transfer custody · ' + R.uldId(u.id), sub:'Owner stays ' + u.owner + ' · only the party holding the unit changes',
      from:'Held by ' + u.custodian, to:'the new custodian',
      field:{ label:'New custodian', options:M.handlers.filter(function(x){ return x.code !== u.custodian; }).map(function(x){ return [x.code, x.code + ' · ' + x.name]; }), value:'' },
      reasons:['Handover between handlers', 'Interline transfer', 'Return to the owner airline'],
      confirm:'Transfer custody',
      onConfirm:function(reason, note, to){
        var was = u.custodian; u.custodian = to;
        /* the handover is also a transfer record, so Transfers & Custody shows it (recorded directly — already accepted) */
        var tr = null;
        if (M.transfers && M.transferKind){
          tr = { id:'TR-' + (5300 + M.transfers.length * 7), luc:'LUC-' + (89000 + M.transfers.length * 13), kind:M.transferKind(was, to),
            from:was, to:to, zone:u.zone === 'FLT' ? 'APR-E' : u.zone, ulds:[u.id], created:{ by:ME, at:Date.now() }, status:'Completed',
            accepted:{ by:ME, at:Date.now() }, cam:null, cond:[u.serv], log:[{ at:Date.now(), what:'Recorded directly from the ULD 360° · ' + reason + (note ? ' — ' + note : ''), who:ME }] };
          M.transfers.push(tr);
        }
        audit(u, 'Custodian', was, to, reason + (tr ? ' · ' + tr.id : ''), note);
        done('Custody transferred', R.uldId(u.id) + ' · ' + was + ' → ' + to + (tr ? ' · recorded as ' + tr.id + ' (' + tr.luc + ')' : '') + ' · audit entry created.');
      }
    });
  };

  A.quarantine = function(u, done){
    UI.reason({
      title:'Move to quarantine · ' + R.uldId(u.id), sub:'Blocks allocation until an RTS inspection releases it',
      from:u.serv, to:'Quarantine · WO open',
      reasons:['Defect confirmed beyond limits', 'Safety concern pending inspection', 'Contamination / spill'],
      confirm:'Quarantine', danger:true,
      onConfirm:function(reason, note){
        var was = u.serv, f = u.flight && M.flightByNo[u.flight];
        u.serv = 'Quarantine'; u.maint = 'WO open'; u.woAgeH = 0; u.found = u.found || 'Manual'; u.defect = u.defect || 'Side panel';
        if (f){ f.ulds = f.ulds.filter(function(id){ return id !== u.id; }); delete u.flight; u.operator = u.owner; }
        if (u.ops !== 'In-flight') u.ops = 'Empty';
        var wo = window.WSH && !WSH.ofUld(u.id) ? WSH.create(u, { comp:u.defect, what:reason.toLowerCase(), found:'Manual', from:'moved to quarantine' }) : null;
        audit(u, 'Serviceability', was, 'Quarantine', reason, note);
        done('Moved to quarantine', R.uldId(u.id) + (f ? ' · removed from ' + f.no : '') + ' · work order ' + (wo ? wo.id + ' ' : '') + 'opened · audit entry created.');
      }
    });
  };

  /* pull a unit that may not fly off its flight; clears the allocation alert */
  A.removeFromFlight = function(u, done){
    var f = u.flight && M.flightByNo[u.flight]; if (!f) return;
    var unserv = u.serv !== 'Serviceable';
    UI.reason({
      title:'Remove ' + R.uldId(u.id) + ' from ' + f.no, sub:u.type + ' · owner ' + u.owner + ' · ' + u.serv,
      from:f.no + ' · ' + u.ops, to:'No flight · ' + (unserv ? 'Empty' : 'Available'),
      reasons:['Unserviceable — allocation not allowed', 'Owner not agreed for this airline', 'Missing or identity not confirmed', 'Wrong unit allocated'],
      confirm:'Remove from flight', danger:true,
      onConfirm:function(reason, note){
        f.ulds = f.ulds.filter(function(x){ return x !== u.id; });
        var was = u.ops;
        delete u.flight; u.ops = unserv ? 'Empty' : 'Available'; u.operator = u.owner;
        if (u.zone === 'APR-E' || u.zone === 'APR-W') u.lastSeenMin = 0;
        var al = M.alerts.filter(function(a){ return a.uld === u.id && /Unserviceable allocation|Custodian/.test(a.type); })[0];
        dropAlert(al);
        audit(u, 'Flight link', f.no + ' · ' + was, 'none', reason, note);
        done('Removed from ' + f.no, R.uldId(u.id) + ' · ' + reason + (al ? ' · ' + al.id + ' resolved (Corrected)' : '') + ' · audit entry created.', f);
      }
    });
  };

  /* retirement goes through an approval (PRD A3) */
  A.requestRetirement = function(u, done){
    UI.reason({
      title:'Request retirement · ' + R.uldId(u.id), sub:'Sent to the Approvals inbox (Supervisor, and the owner for its own fleet)',
      from:u.serv + ' · ' + u.ops, to:'Retirement requested',
      reasons:['Beyond economical repair', 'Destroyed', 'Lost — written off', 'Lease return to owner'],
      confirm:'Request retirement', danger:true,
      onConfirm:function(reason, note){
        M.approvals.unshift({ id:'AP-' + (3400 + M.approvals.length), kind:'Retirement', uld:u.id, by:ME, min:0, note:reason + (note ? ' — ' + note : '') });
        audit(u, 'Retirement', '—', 'Requested', reason, note);
        done('Retirement requested', R.uldId(u.id) + ' · waiting in Approvals · audit entry created.');
      }
    });
  };

  A.audit = audit;
  window.ULDACT = A;
})();
