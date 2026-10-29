/* Workshop + inspections — one implementation for the Workshop board, the
   Inspections screen, the ULD 360°, the Dashboard and Vision Review.
   Work order lifecycle (A2): New → Diagnosed → Awaiting parts / approval →
   In repair → Awaiting RTS → Released. Release stays locked until the RTS
   inspection has passed (BR-010, AC-013). Every step: state change →
   audit entry → done(title, message). (window.WSH) */
(function(){
  var M = window.MOCK, W = {}, ME = 'Master Admin', HR = 3600e3;
  /* who signs: the mobile app sets ULDACT.actor to the person using it */
  function me(){ return (window.ULDACT && ULDACT.actor) || ME; }
  function uld(id){ return M.ulds.filter(function(u){ return u.id === id; })[0]; }
  function audit(u, field, from, to, reason, note){ ULDACT.audit(u, field, from, to, reason, note); }
  function hist(w, what, who){ w.hist.push({ at:Date.now(), who:who || me(), what:what }); }
  W.inr = function(n){ return '₹' + Math.round(n).toLocaleString('en-IN'); };

  /* ── board columns ────────────────────────────────────────────────── */
  W.COLS = [
    { k:'New', stages:['New'], t:'Defect confirmed — waiting for the workshop to diagnose' },
    { k:'Diagnosed', stages:['Diagnosed'], t:'Repair decided — ready to order parts, ask the owner or start' },
    { k:'Waiting', label:'Parts / approval', stages:['Awaiting parts', 'Awaiting approval'], t:'Blocked on parts or on the owner airline' },
    { k:'In repair', stages:['In repair'], t:'Work in progress' },
    { k:'Awaiting RTS', stages:['Awaiting RTS'], t:'Repaired — needs the return-to-service inspection' },
    { k:'Released', label:'Released 24 h', stages:['Released'], t:'Back in service after a passed RTS inspection' }
  ];
  W.STEPS = ['New', 'Diagnosed', 'Parts / approval', 'In repair', 'Awaiting RTS', 'Released'];
  W.stepOf = function(w){ return { 'New':0, 'Diagnosed':1, 'Awaiting parts':2, 'Awaiting approval':2, 'In repair':3, 'Awaiting RTS':4, 'Released':5 }[w.stage]; };

  W.all = function(){ return M.workOrders; };
  W.byId = function(id){ return M.workOrders.filter(function(w){ return w.id === id; })[0]; };
  W.ofUld = function(id){ return M.workOrders.filter(function(w){ return w.uld === id && w.stage !== 'Released'; })[0]; };
  W.lastOf = function(id){ return M.workOrders.filter(function(w){ return w.uld === id; }).sort(function(a, b){ return b.openedAt - a.openedAt; })[0]; };
  W.open = function(){ return M.workOrders.filter(function(w){ return w.stage !== 'Released'; }); };
  W.releasedToday = function(){ return M.workOrders.filter(function(w){ return w.stage === 'Released' && !w.writtenOff && Date.now() - w.releasedAt < 24 * HR; }); };   /* written-off jobs close too, but are not back in service */

  /* ── time and money ───────────────────────────────────────────────── */
  W.ageH = function(w){ return ((w.releasedAt || Date.now()) - w.openedAt) / HR; };
  W.sla = function(w){
    var a = W.ageH(w), s = M.maint.slaH, left = s - a;
    return { age:a, left:left, over:left < 0, cls:left < 0 ? 'p1' : left < 12 ? 'p2' : '',
      label:left < 0 ? R.dur(-left) + ' over SLA' : R.dur(left) + ' left', pct:Math.min(1, a / s) };
  };
  W.cost = function(w){
    var parts = w.parts.reduce(function(a, p){ return a + p.qty * p.cost; }, 0), lab = w.labourH * M.maint.rate;
    return { parts:parts, labour:lab, total:parts + lab };
  };
  W.threshold = function(w){ var u = uld(w.uld), o = u && M.ownerById[u.owner]; return (o && o.costLimit) || M.maint.threshold; };   /* per-owner limit from Owners & Operators, else the default */
  W.value = function(w){ var u = uld(w.uld); return M.maint.value[u && u.cat === 'Pallet' ? 'Pallet' : 'Container']; };
  W.needsApproval = function(w){ return W.cost(w).total > W.threshold(w); };
  W.overBer = function(w){ return W.cost(w).total > W.value(w) * M.maint.berPct; };
  W.missingParts = function(w){ return w.parts.filter(function(p){ return !p.stock; }); };

  /* ── the one next step, and why the others are locked ──────────── */
  W.next = function(w){
    var ap = w.approval;
    switch (w.stage){
      case 'New': return { k:'diagnose', label:'Diagnose…', t:'Record the repair, the parts and who does it' };
      case 'Diagnosed':
        if (w.ber) return w.retire ? { k:null, label:'Waiting for the write-off decision', t:'Retirement ' + w.retire + ' is in the Approvals inbox' } :
          { k:'ber', label:'Request retirement…', t:'Beyond economical repair — the unit is written off after approval', danger:true };
        if (W.needsApproval(w) && !(ap && ap.state === 'Approved')) return { k:'approval', label:'Request owner approval…', t:'Repair cost ' + W.inr(W.cost(w).total) + ' is above the ' + W.inr(W.threshold(w)) + ' owner threshold' };
        if (W.missingParts(w).filter(function(p){ return !p.ordered; }).length) return { k:'parts', label:'Order parts', t:W.missingParts(w).map(function(p){ return p.n; }).join(', ') + ' not in stock' };
        return { k:'start', label:'Start repair', t:'Parts in stock' + (ap && ap.state === 'Approved' ? ' · owner approved' : '') };
      case 'Awaiting parts': return { k:'received', label:'Parts received · start repair', t:'Expected ' + (w.partsEta || 'soon') };
      case 'Awaiting approval': return { k:'decide', label:'Record the owner decision…', t:'Request ' + (ap ? ap.ap : '') + ' is with the owner airline' };
      case 'In repair': return { k:'complete', label:'Repair complete…', t:'Sends the unit for its return-to-service inspection' };
      case 'Awaiting RTS':
        return w.rts && w.rts.result === 'Passed' ? { k:'release', label:'Release to service…', t:'RTS inspection passed · ' + w.rts.by } :
          { k:'rts', label:'Do the RTS inspection →', t:'Release to service stays locked until it passes', link:'inspection.html?wo=' + w.id };
      default: return { k:null, label:'Released', t:'Back in service' };
    }
  };
  /* why "Release to service" is not available yet (BR-010) */
  W.releaseLock = function(w){
    if (!w) return 'No open work order';
    if (w.stage === 'Released') return 'Already released';
    if (w.stage !== 'Awaiting RTS') return 'Repair not finished (' + w.stage.toLowerCase() + ')';
    if (!w.rts || w.rts.result !== 'Passed') return 'Needs a passed RTS inspection first';
    return null;
  };

  /* ── open a work order (from an inspection, a confirmed AI detection or a quarantine) ── */
  W.create = function(u, o){
    var n = M.workOrders.reduce(function(a, w){ return Math.max(a, +w.id.slice(3)); }, 24000) + 1;
    var comp = o.comp || u.defect || 'Side panel';
    var w = { id:'WO-' + n, uld:u.id, stage:'New', comp:comp, defect:comp + ' · ' + (o.what || 'damage'), found:o.found || 'Manual', sev:o.sev || (/Base|Door/.test(comp) ? 'Major' : 'Moderate'),
      shop:'In-house', openedAt:Date.now(), tech:'J. Fernandes', diag:null, parts:[], labourH:0, approval:null, rts:null, ber:false, hist:[], evidence:o.evidence || null };
    hist(w, 'Work order opened · ' + w.defect.toLowerCase() + (o.from ? ' (' + o.from + ')' : ''));
    M.workOrders.push(w);
    u.wo = w.id; u.defect = comp; u.found = w.found; u.woAgeH = 0;
    return w;
  };

  /* ── workshop steps ───────────────────────────────────────────────── */
  W.diagnose = function(w, done){
    var u = uld(w.uld);
    UI.reason({
      title:'Diagnose ' + w.id, sub:R.uldId(u.id) + ' · ' + w.defect, from:'New', to:'Diagnosed',
      field:{ label:'Repair by', options:[['In-house', 'In-house workshop'], ['External MRO', 'External repair shop (MRO)']], value:'In-house' },
      reasons:['Repair: replace the damaged part', 'Repair: in place (patch, straighten, re-rivet)', 'Beyond economical repair'],
      confirm:'Save diagnosis',
      onConfirm:function(reason, note, shop){
        var k = M.kit(w.comp);
        w.shop = shop; if (shop === 'External MRO') w.extRef = w.extRef || 'MRO-' + (5200 + M.workOrders.length); else delete w.extRef;
        w.diag = { text:reason, note:note, by:me(), at:Date.now() };
        if (/in place/.test(reason)){ w.parts = k.parts.slice(-1); w.labourH = k.h + 2; }
        else if (/Beyond/.test(reason)){ w.ber = true; w.parts = [{ n:'Rebuild (quote)', qty:1, cost:Math.round(W.value(w) * .85), stock:false }]; w.labourH = 4; }
        else { w.parts = k.parts; w.labourH = k.h; }
        w.stage = 'Diagnosed';
        if (u.serv === 'Quarantine') u.serv = 'Unserviceable';            /* taken into the workshop */
        hist(w, 'Diagnosed · ' + reason.toLowerCase() + ' · ' + shop.toLowerCase());
        audit(u, 'Work order', w.id + ' · New', 'Diagnosed', reason, note);
        var c = W.cost(w);
        done('Diagnosis saved', w.id + ' · ' + reason + ' · estimate ' + W.inr(c.total) + (w.ber ? ' · beyond economical repair → request retirement' : W.needsApproval(w) ? ' · above the owner threshold, needs approval' : '') + '.');
      }
    });
  };
  W.requestApproval = function(w, done){
    var u = uld(w.uld), c = W.cost(w);
    UI.reason({
      title:'Request owner approval · ' + w.id, sub:R.uldId(u.id) + ' · owner ' + u.owner + ' · threshold ' + W.inr(W.threshold(w)),
      from:'Estimate ' + W.inr(c.total), to:'Waiting for ' + u.owner,
      reasons:['Repair cost above the owner threshold', 'Owner asked to approve every repair on this type'],
      confirm:'Send to the owner',
      onConfirm:function(reason, note){
        var id = 'AP-' + (3400 + M.approvals.length + M.workOrders.length);
        M.approvals.unshift({ id:id, kind:'Repair approval', uld:u.id, wo:w.id, by:me(), min:0, note:'Repair cost ' + W.inr(c.total) + ' is above the ' + u.owner + ' approval threshold' });
        w.approval = { state:'Pending', ap:id }; w.stage = 'Awaiting approval';
        hist(w, 'Owner approval requested · ' + id + ' · ' + W.inr(c.total));
        audit(u, 'Work order', w.id + ' · Diagnosed', 'Awaiting approval', reason, note);
        done('Approval requested', w.id + ' · ' + id + ' is with ' + u.owner + ' and in the Approvals inbox.');
      }
    });
  };
  /* approved → back to Diagnosed so parts / start follow; declined → retirement or re-quote */
  W.decide = function(w, done, ok){
    var u = uld(w.uld), ap = w.approval || {};
    var go = function(ok, reason, note){
      M.approvals = M.approvals.filter(function(a){ return a.id !== ap.ap; });
      w.approval = { state:ok ? 'Approved' : 'Declined', ap:ap.ap, by:u.owner + ' (recorded by ' + me() + ')', at:Date.now() };
      w.stage = 'Diagnosed'; if (!ok) w.ber = true;
      hist(w, 'Owner ' + (ok ? 'approved' : 'declined') + ' the repair · ' + ap.ap + (reason ? ' · ' + reason.toLowerCase() : ''));
      audit(u, 'Repair approval', 'Pending', ok ? 'Approved' : 'Declined', reason, note);
      done(ok ? 'Repair approved' : 'Repair declined', w.id + ' · ' + (ok ? 'next: ' + W.next(w).label.replace('…', '') : 'next: request retirement, or re-quote the repair') + '.');
    };
    UI.reason({
      title:'Owner decision · ' + w.id, sub:ap.ap + ' · ' + R.uldId(u.id) + ' · ' + W.inr(W.cost(w).total),
      from:'Waiting for ' + u.owner, to:'the owner’s decision',
      field:{ label:'Decision', options:[['yes', 'Approved'], ['no', 'Declined']], value:ok === false ? 'no' : 'yes' },
      reasons:['Owner approved by e-mail', 'Owner approved in their portal', 'Owner declined — too expensive', 'Owner declined — send the unit back'],
      confirm:'Record decision',
      onConfirm:function(reason, note, v){ go(v === 'yes', reason, note); }
    });
  };
  W.orderParts = function(w, done){
    var u = uld(w.uld), miss = W.missingParts(w);
    miss.forEach(function(p){ p.ordered = true; });
    w.partsEta = 'tomorrow 10:00'; w.stage = 'Awaiting parts';
    hist(w, 'Parts ordered · ' + miss.map(function(p){ return p.n.toLowerCase(); }).join(', ') + ' · expected ' + w.partsEta);
    audit(u, 'Work order', w.id + ' · Diagnosed', 'Awaiting parts', 'Parts not in stock', miss.map(function(p){ return p.n; }).join(', '));
    done('Parts ordered', w.id + ' · ' + miss.length + ' part' + (miss.length > 1 ? 's' : '') + ' · expected ' + w.partsEta + '.');
  };
  W.startRepair = function(w, done, fromParts){
    var u = uld(w.uld), was = w.stage;
    if (fromParts){ w.parts.forEach(function(p){ p.stock = true; delete p.ordered; }); delete w.partsEta; hist(w, 'Parts received', 'Stores'); }
    w.stage = 'In repair'; u.maint = 'Under repair'; if (u.serv === 'Quarantine') u.serv = 'Unserviceable';
    hist(w, 'Repair started · ' + w.tech);
    audit(u, 'Maintenance', 'WO open', 'Under repair', fromParts ? 'Parts received' : 'Repair started', w.id);
    done('Repair started', w.id + ' · ' + R.uldId(u.id) + ' is under repair (' + was.toLowerCase() + ' → in repair).');
  };
  W.complete = function(w, done){
    var u = uld(w.uld);
    UI.reason({
      title:'Repair complete · ' + w.id, sub:R.uldId(u.id) + ' · ' + w.defect, from:'Under repair', to:'Awaiting RTS inspection',
      reasons:['Repair done as diagnosed', 'Repair done with extra work (see note)'],
      confirm:'Send for RTS inspection',
      onConfirm:function(reason, note){
        w.stage = 'Awaiting RTS'; w.repairedAt = Date.now(); w.rts = null; u.maint = 'Awaiting RTS';
        hist(w, 'Repair complete · sent for the RTS inspection');
        audit(u, 'Maintenance', 'Under repair', 'Awaiting RTS', reason, note);
        done('Sent for RTS inspection', w.id + ' · ' + R.uldId(u.id) + ' is on the inspector’s worklist. Release stays locked until it passes.');
      }
    });
  };
  W.release = function(w, done){
    var u = uld(w.uld), lock = W.releaseLock(w);
    if (lock) return done('Can’t release yet', w.id + ' · ' + lock + '.');
    UI.reason({
      title:'Release to service · ' + R.uldId(u.id), sub:w.id + ' · RTS inspection passed by ' + w.rts.by + ' ' + R.ago((Date.now() - w.rts.at) / 60000),
      from:u.serv + ' · ' + u.maint, to:'Serviceable · Available',
      reasons:['RTS inspection passed'], confirm:'Release to service',
      onConfirm:function(reason, note){
        var age = W.ageH(w);
        w.stage = 'Released'; w.releasedAt = Date.now();
        u.serv = 'Serviceable'; if (u.ops !== 'In-flight') u.ops = 'Available'; u.maint = 'None'; u.releasedH = 0; u.tatH = Math.round(age); u.inspAt = w.rts.at;
        M.alerts = M.alerts.filter(function(a){ return !(a.uld === u.id && a.type === 'Repair SLA breach'); });
        hist(w, 'Released to service · turnaround ' + Math.round(age) + ' h');
        audit(u, 'Serviceability', 'Unserviceable · Awaiting RTS', 'Serviceable · Available', reason, note);
        done('Released to service', R.uldId(u.id) + ' · serviceable and available for allocation · ' + w.id + ' closed after ' + R.dur(age) + '.');
      }
    });
  };
  W.retire = function(w, done){
    var u = uld(w.uld);
    ULDACT.requestRetirement(u, function(t, m){ w.retire = M.approvals[0].id; w.ber = true; hist(w, 'Write-off requested · ' + w.retire); done(t, m); });
  };
  /* one entry point for the primary button */
  W.run = function(w, k, done){
    if (k === 'diagnose') return W.diagnose(w, done);
    if (k === 'approval') return W.requestApproval(w, done);
    if (k === 'decide') return W.decide(w, done);
    if (k === 'parts') return W.orderParts(w, done);
    if (k === 'received') return W.startRepair(w, done, true);
    if (k === 'start') return W.startRepair(w, done);
    if (k === 'complete') return W.complete(w, done);
    if (k === 'release') return W.release(w, done);
    if (k === 'ber') return W.retire(w, done);
    if (k === 'rts') return location.href = 'inspection.html?wo=' + w.id;
  };

  /* ── inspection checklists by ULD type (FR-050–053) ───────────────
     lim = allowable size in mm; 0 = no defect is allowed */
  var CHK = {
    Container:[
      { k:'base', n:'Base & edge rails', a:'Dent ≤ 15 mm deep · no crack in a rail', lim:15, comp:'Base / rails' },
      { k:'panel', n:'Side & rear panels', a:'Hole ≤ 25 mm · no loose rivets', lim:25, comp:'Side panel' },
      { k:'roof', n:'Roof', a:'Dent ≤ 20 mm · no hole', lim:20, comp:'Roof' },
      { k:'door', n:'Door / curtain', a:'Tear ≤ 50 mm · closes fully', lim:50, comp:'Door / curtain' },
      { k:'locks', n:'Door latches & locks', a:'Every latch engages', lim:0, comp:'Door / curtain' },
      { k:'frame', n:'Corner posts & frame', a:'No bend · no cracked joint', lim:0, comp:'Base / rails' },
      { k:'marks', n:'ID plate & markings', a:'ID legible · TSO / ETSO label present', lim:0, comp:'Markings / placards' }
    ],
    Pallet:[
      { k:'base', n:'Base sheet', a:'Dent ≤ 15 mm · no crack', lim:15, comp:'Base / rails' },
      { k:'rails', n:'Edge rails & corners', a:'Bend ≤ 5 mm over 1 m · seat track clear', lim:5, comp:'Base / rails' },
      { k:'net', n:'Net & straps', a:'No cut mesh · every fitting present', lim:0, comp:'Net / straps' },
      { k:'marks', n:'ID plate & markings', a:'ID legible · ETSO label present', lim:0, comp:'Markings / placards' }
    ]
  };
  W.DEFECTS = ['Dent', 'Crack', 'Hole / puncture', 'Tear', 'Bent', 'Corrosion', 'Missing part', 'Illegible'];
  W.STRUCT = { base:1, frame:1, locks:1, rails:1 };
  /* edited in Inspection Checklists (kept in the session as MOCK.checklists) */
  Object.keys(CHK).forEach(function(t){ CHK[t].forEach(function(i){ if (i.struct == null) i.struct = !!W.STRUCT[i.k]; if (!i.ev) i.ev = i.lim ? ['photo', 'size'] : ['photo']; }); });
  M.checklists = M.checklists || CHK;
  W.checklist = function(u){ var L = M.checklists[u.cat === 'Pallet' ? 'Pallet' : 'Container']; return L.filter(function(i){ return !i.off; }); };
  W.isStruct = function(u, k){ var i = W.checklist(u).filter(function(x){ return x.k === k; })[0]; return i ? !!i.struct : !!W.STRUCT[k]; };
  /* the checklist item a damaged component belongs to */
  /* a damaged area recorded in the other unit family's words still lands on the right part
     (a container's "net" is its door net; a pallet has no door, roof or side panel) */
  var ALIAS = { Container:{ 'Net / straps':'Door / curtain' }, Pallet:{ 'Door / curtain':'Net / straps', 'Side panel':'Base / rails', 'Roof':'Net / straps' } };
  W.itemFor = function(u, comp){
    var L = W.checklist(u), c = (ALIAS[u.cat] || {})[comp] || comp;
    return (L.filter(function(i){ return i.comp === c; })[0] || L[0]).k;
  };
  /* a defect is within limits only when its size is measured and allowed */
  W.within = function(item, d){
    if (!d || !d.type) return null;
    if (/Crack|Missing|Illegible/.test(d.type) || !item.lim) return false;
    if (d.size === '' || d.size == null || isNaN(+d.size)) return null;
    return +d.size <= item.lim;
  };

  /* ── the inspector's worklist ─────────────────────────────────────
     Return-to-service first (it holds a repaired unit out of service), then
     requested and AI candidates, then periodic checks by due time. */
  W.GROUPS = [{ k:'rts', label:'Return to service' }, { k:'req', label:'Requested' }, { k:'periodic', label:'Periodic checks' }];
  W.worklist = function(){
    var out = [];
    W.open().filter(function(w){ return w.stage === 'Awaiting RTS' && !(w.rts && w.rts.result === 'Passed'); }).forEach(function(w){
      var u = uld(w.uld), s = W.sla(w); if (!u) return;
      out.push({ key:'rts:' + w.id, g:'rts', kind:'rts', uld:u.id, wo:w.id, tag:'RTS', why:'Repaired: ' + w.defect.toLowerCase(), due:s.left * 60,
        dueLabel:s.label, cls:s.cls, urgent:s.over, since:(Date.now() - (w.repairedAt || w.openedAt)) / 60000 });
    });
    M.alerts.filter(function(a){ return a.type === 'Damage detected'; }).forEach(function(a){
      var u = uld(a.uld); if (!u || u.flags.indexOf('Damage suspected') < 0) return;
      var ev = PRI.evaluate(a.type, a.ctx, a.min, a.acked), m = /<b>([^<]+)<\/b>/.exec(a.body), part = m ? m[1] : 'possible damage';
      out.push({ key:'ai:' + u.id, g:'req', kind:'ai', uld:u.id, alert:a, tag:'✦ AI', why:'Vision flagged ' + part + ' · ' + (a.conf || 80) + '%', part:part, conf:a.conf || 80,
        due:ev.breachIn, dueLabel:ev.breach, cls:ev.urgent ? 'p2' : '', urgent:ev.urgent, urgency:ev.urgency, since:a.min });
    });
    M.ulds.filter(function(u){ return u.maint === 'Awaiting inspection'; }).forEach(function(u){
      var r = u.inspReq || { why:'Inspection requested', by:'—', at:Date.now() }, since = (Date.now() - r.at) / 60000;
      out.push({ key:'rq:' + u.id, g:'req', kind:'req', uld:u.id, tag:'Requested', why:r.why + ' · ' + r.by, due:240 - since, dueLabel:since > 240 ? 'overdue' : 'due in ' + R.mins(Math.round(240 - since)), cls:since > 180 ? 'p2' : '', since:since });
    });
    (M.inspections || []).forEach(function(x){
      var u = uld(x.uld); if (!u) return;
      out.push({ key:'pc:' + u.id, g:'periodic', kind:'periodic', uld:u.id, src:x, tag:'Periodic', why:x.note, due:x.dueMin, dueLabel:'due in ' + R.mins(x.dueMin), cls:x.dueMin < 240 ? 'p2' : '' });
    });
    var G = { rts:0, req:1, periodic:2 };
    return out.sort(function(a, b){ return G[a.g] - G[b.g] || (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0) || a.due - b.due; });
  };
  W.inspCount = function(){ return W.worklist().length; };

  /* ── record an inspection ─────────────────────────────────────────
     it = worklist item · ans = { itemKey:{ res:'pass'|'def'|'na', type, size, photo } }
     outcome: 'serviceable' | 'quarantine' (normal, BR-004) · 'pass' | 'fail' (RTS) */
  W.record = function(it, ans, outcome, reason, note){
    var u = uld(it.uld), L = W.checklist(u), now = Date.now();
    var defs = L.filter(function(i){ return ans[i.k] && ans[i.k].res === 'def'; }).map(function(i){
      var d = ans[i.k]; return { k:i.k, n:i.n, comp:i.comp, type:d.type, size:d.size, within:W.within(i, d), photo:!!d.photo };
    });
    var beyond = defs.filter(function(d){ return !d.within; });
    var rec = { id:'IN-' + (7700 + M.inspRecords.length), uld:u.id, kind:it.kind, wo:it.wo || null, at:now, by:me(), outcome:outcome, defects:defs,
      items:L.map(function(i){ return { k:i.k, n:i.n, res:(ans[i.k] || {}).res || '—' }; }), reason:reason || '', note:note || '' };
    M.inspRecords.push(rec);
    u.inspAt = now;
    var dtxt = function(d){ return d.n + ': ' + d.type.toLowerCase() + (d.size ? ' ' + d.size + ' mm' : ''); };
    var aiAlert = M.alerts.filter(function(a){ return a.uld === u.id && a.type === 'Damage detected'; })[0];

    if (it.kind === 'rts'){
      var w = W.byId(it.wo);
      if (outcome === 'pass'){
        w.rts = { result:'Passed', by:me(), at:now, rec:rec.id };
        hist(w, 'RTS inspection passed · ' + rec.id + (defs.length ? ' · ' + defs.length + ' defect(s) within limits' : ''));
        audit(u, 'RTS inspection', 'Awaiting RTS', 'Passed', reason || 'All checks passed', note);
        return { t:'RTS inspection passed', m:R.uldId(u.id) + ' · ' + w.id + ' is ready to release — the workshop releases it to service.', w:w };
      }
      w.stage = 'In repair'; w.rts = { result:'Failed', by:me(), at:now, rec:rec.id }; u.maint = 'Under repair';
      hist(w, 'RTS inspection failed · ' + (beyond.map(dtxt).join(', ') || reason) + ' · back to repair');
      audit(u, 'RTS inspection', 'Awaiting RTS', 'Failed · back to repair', reason || 'Defect still beyond limits', note);
      return { t:'RTS inspection failed', m:R.uldId(u.id) + ' · ' + w.id + ' back to In repair · ' + (beyond.map(dtxt).join(', ') || reason) + '.', w:w };
    }

    M.inspections = (M.inspections || []).filter(function(x){ return x.uld !== u.id; });
    if (u.maint === 'Awaiting inspection') u.maint = 'None';
    delete u.inspReq;
    if (it.kind === 'ai'){
      u.flags = u.flags.filter(function(f){ return f !== 'Damage suspected'; });
      M.alerts = M.alerts.filter(function(a){ return a !== aiAlert; });
      M.visDecided.push({ key:'dm:' + u.id, kind:'damage', id:u.id, what:outcome === 'quarantine' ? 'Damage confirmed (inspection)' : 'AI rejected (inspection)', at:now });
    }
    if (outcome === 'serviceable'){
      audit(u, it.kind === 'ai' ? 'AI detection' : 'Inspection', it.kind === 'ai' ? 'Damage suspected' : '—',
        it.kind === 'ai' ? (defs.length ? 'Within limits' : 'Rejected — no damage') : 'Passed' + (defs.length ? ' · ' + defs.length + ' within limits' : ''),
        reason || (defs.length ? 'Defects within allowable limits' : 'All checks passed'), note || defs.map(dtxt).join(', '));
      return { t:'Inspection recorded · serviceable', m:R.uldId(u.id) + ' stays serviceable' + (defs.length ? ' · ' + defs.length + ' defect(s) within limits recorded' : '') + (it.kind === 'ai' ? ' · AI detection closed, sent to the model as feedback' : '') + '.' };
    }
    /* beyond limits → quarantine + work order (BR-004, AC-010, AC-011) */
    var first = beyond[0] || defs[0], f = u.flight && M.flightByNo[u.flight], wasServ = u.serv;
    u.serv = 'Quarantine'; u.maint = 'WO open';
    if (f){ f.ulds = f.ulds.filter(function(x){ return x !== u.id; }); delete u.flight; u.operator = u.owner;
      M.alerts = M.alerts.filter(function(a){ return !(a.uld === u.id && a.type === 'Unserviceable allocation'); }); }
    if (u.ops !== 'In-flight') u.ops = 'Empty';
    var nw = W.create(u, { comp:first ? first.comp : 'Side panel', what:first ? first.type.toLowerCase() + (first.size ? ' ' + first.size + ' mm' : '') : 'damage',
      found:it.kind === 'ai' ? 'Vision' : 'Manual', sev:first && W.isStruct(u, first.k) ? 'Major' : 'Moderate', from:it.kind === 'ai' ? 'AI detection confirmed at inspection ' + rec.id : 'inspection ' + rec.id,
      evidence:{ rec:rec.id, defects:defs, ai:it.kind === 'ai' ? it.conf : null } });
    rec.wo = nw.id;
    audit(u, 'Serviceability', wasServ, 'Quarantine · ' + nw.id, reason || 'Defect beyond allowable limits', note || beyond.map(dtxt).join(', '));
    return { t:'Quarantined · work order opened', m:R.uldId(u.id) + ' · ' + nw.id + ' opened for ' + nw.defect.toLowerCase() + (f ? ' · removed from ' + f.no : '') + ' · locked out of allocation.', w:nw };
  };

  /* ── component diagram (damage map) ───────────────────────────────
     marks: { itemKey:'pass'|'within'|'beyond'|'na'|'sugg' } · on = item in focus */
  W.diagram = function(u, marks, on){
    var cls = function(k){ return 'dm-r ' + (marks[k] || '') + (on === k ? ' on' : ''); };
    var r = function(k, el){ return el.replace('<path ', '<path data-k="' + k + '" class="' + cls(k) + '" ').replace('<rect ', '<rect data-k="' + k + '" class="' + cls(k) + '" '); };
    var lbl = function(x, y, t){ return '<text class="dm-t" x="' + x + '" y="' + y + '">' + t + '</text>'; };
    if (u.cat === 'Pallet') return '<svg class="dmap" viewBox="0 0 260 200" role="img" aria-label="Pallet component diagram">' +
      r('rails', '<path d="M20 30 H240 V170 H20 Z M32 42 V158 H228 V42 Z" fill-rule="evenodd"/>') +
      r('base', '<rect x="32" y="42" width="196" height="116"/>') +
      r('net', '<path d="M52 58 L208 142 M52 142 L208 58 M52 100 H208 M130 58 V142 M52 58 H208 V142 H52 Z"/>') +
      r('marks', '<rect x="186" y="148" width="34" height="14" rx="2"/>') +
      lbl(130, 20, 'Edge rails') + lbl(80, 100, '') + lbl(130, 190, 'Base sheet · net over the load') + '</svg>';
    return '<svg class="dmap" viewBox="0 0 260 200" role="img" aria-label="Container component diagram">' +
      r('roof', '<path d="M40 40 L200 40 L230 60 L70 60 Z"/>') +
      r('panel', '<path d="M200 40 L230 60 L230 150 L200 170 Z"/>') +
      r('frame', '<path d="M40 40 V170 M70 60 V150 M200 40 V170 M230 60 V150" />') +
      r('door', '<rect x="52" y="66" width="136" height="88" rx="2"/>') +
      r('locks', '<path d="M186 80 h8 v10 h-8 Z M186 120 h8 v10 h-8 Z"/>') +
      r('base', '<path d="M30 170 H210 L240 150 V160 L212 182 H30 Z"/>') +
      r('marks', '<rect x="62" y="74" width="54" height="13" rx="2"/>') +
      lbl(120, 32, 'Roof') + lbl(120, 196, 'Base & rails') + lbl(246, 108, '') + '</svg>';
  };

  window.WSH = W;
})();
