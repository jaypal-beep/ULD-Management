/* Severity, urgency and due times — one rule set for every screen. (window.PRI)
   · SEVERITY is the FRD §13 level for the alert type: Critical · High · Medium.
     It is fixed per type and never raised by a rule (the FRD has no P-scale and
     no "Low"). Only Repair SLA breach moves, because the FRD gives it two levels
     (Medium/High).
   · URGENCY is separate: a short note when time or a flight makes an alert more
     pressing ("Needed for EK 501 in 1 h 35 min"). Urgent alerts sort first
     within their severity; the label never changes.
   · Reviews, approvals and due inspections are TASKS, not FRD alerts: no
     severity, just a due time.
   Internal keys p1/p2/p3 = Critical/High/Medium are only CSS colour classes. */
(function(){
  var M = window.MOCK;
  var PRI = {};

  PRI.SEV = { p1:'Critical', p2:'High', p3:'Medium' };
  PRI.RANK = { p1:0, p2:1, p3:2 };

  /* response targets per severity, minutes — not in the FRD, pending sign-off */
  PRI.SLA = {
    p1:{ ack:5,  res:30,  notify:'push + sound to the recipient role and the Duty Manager' },
    p2:{ ack:15, res:120, notify:'push to the recipient role' },
    p3:{ ack:60, res:480, notify:'in-app' }
  };

  /* changed in Thresholds Management (MOCK.thrVals) */
  PRI.applyThr = function(){ var T = M.thrVals || {};
    [['p1', 'crit'], ['p2', 'high'], ['p3', 'med']].forEach(function(x){ if (T[x[1] + 'Ack'] != null) PRI.SLA[x[0]].ack = T[x[1] + 'Ack']; if (T[x[1] + 'Res'] != null) PRI.SLA[x[0]].res = T[x[1] + 'Res']; }); };
  PRI.applyThr();

  /* FRD §13 severity per alert type (lens = the pillar it belongs to) */
  PRI.TYPES = {
    'Unserviceable allocation':      { sev:'p1', lens:'maintenance' },
    'Duplicate identity':            { sev:'p1', lens:'tracking' },
    'Custodian / operator mismatch': { sev:'p1', lens:'tracking' },
    'Missing ULD':                   { sev:'p2', lens:'tracking' },
    'Wrong location':                { sev:'p2', lens:'tracking' },
    'Damage detected':               { sev:'p2', lens:'maintenance' },
    'Inventory mismatch':            { sev:'p2', lens:'inventory' },
    'Repair SLA breach':             { sev:'p3', lens:'maintenance', high:function(c){ return c.slaRatio > 2; } },
    'Camera / sensor outage':        { sev:'p3', lens:'tracking' },
    'Vision model drift':            { sev:'p3', lens:'tracking' },
    'Inbound vs outbound operator':  { sev:'p3', lens:'tracking' }
  };
  PRI.TYPES['Misplaced ULD'] = PRI.TYPES['Wrong location'];

  function hm(min){ return min >= 60 ? Math.floor(min / 60) + ' h ' + String(Math.round(min % 60)).padStart(2, '0') + ' min' : Math.round(min) + ' min'; }
  /* urgency: what makes this alert more pressing right now, or null */
  function urgency(type, c){
    if (c.flightMin != null && c.flightMin < 120) return (type === 'Damage detected' ? 'On ' : 'Needed for ') + (c.flight || 'a flight') + ' departing in ' + hm(c.flightMin);
    if (type === 'Missing ULD' && c.missingH > 72) return 'Not seen for ' + Math.round(c.missingH / 24) + ' days';
    if (type === 'Inventory mismatch' && c.diffPct > 5) return 'Gap is ' + c.diffPct + '% of the zone';
    if (type === 'Inventory mismatch' && c.openShifts > 1) return 'Unresolved for more than one shift';
    if (type === 'Camera / sensor outage' && c.noCoverageMin > 15) return 'No other camera covers the zone';
    if (type === 'Vision model drift' && c.acc < 95) return 'Accuracy below 95%';
    if (type === 'Repair SLA breach' && c.slaRatio > 2) return 'More than twice the repair SLA';
    return null;
  }
  PRI.timeLabel = function(min, toward){
    var t = Math.abs(Math.round(min)), s = t < 60 ? t + ' min' : t < 1440 ? Math.round(t / 60) + ' h' : Math.round(t / 1440) + ' d';
    if (min < 0) return 'Overdue ' + s;
    return (toward === 'ack' ? 'Acknowledge in ' : toward === 'res' ? 'Resolve in ' : 'Due in ') + s;
  };

  /* an FRD alert → { p, sev, urgent, urgency, lens, sla, breachIn, toward, breach, why, base } */
  PRI.evaluate = function(type, ctx, ageMin, acked){
    var r = PRI.TYPES[type] || { sev:'p3', lens:'tracking' }, c = ctx || {};
    var p = r.high && r.high(c) ? 'p2' : r.sev;
    var u = urgency(type, c);
    var sla = PRI.SLA[p], toward = acked ? 'res' : 'ack';
    var breachIn = (toward === 'ack' ? sla.ack : sla.res) - (ageMin || 0);
    return { p:p, base:p, sev:PRI.SEV[p], urgent:!!u, urgency:u, lens:r.lens, sla:sla, breachIn:breachIn, toward:toward,
      breach:PRI.timeLabel(breachIn, toward), why:PRI.SEV[p] + ' for every “' + type + '” alert' + (u ? ' · urgent: ' + u : '') };
  };
  /* sort: severity, then urgent first, then nearest deadline */
  PRI.compare = function(x, y){
    return PRI.RANK[x.p] - PRI.RANK[y.p] || (y.urgent ? 1 : 0) - (x.urgent ? 1 : 0) || x.breachIn - y.breachIn;
  };

  /* a task (review, approval, due inspection) → { due, label, urgent, overdue } */
  PRI.TASK_DUE = { 'Review':function(c){ return c.conf < 70 ? 30 : 60; }, 'Approval':function(){ return 120; }, 'Inspection':function(c){ return c.dueMin; } };
  PRI.task = function(kind, ctx, ageMin){
    var due = (PRI.TASK_DUE[kind] || function(){ return 60; })(ctx || {}) - (ageMin || 0);
    return { due:due, label:PRI.timeLabel(due, 'due'), urgent:due < 15, overdue:due < 0 };
  };

  /* annotate the alert feed */
  (M.alerts || []).forEach(function(a){ var ev = PRI.evaluate(a.type, a.ctx, a.min, a.acked); a.sev = ev.p; a.ev = ev; });

  /* compatibility for pages outside the dashboard (map, queue strip) */
  PRI.exceptions = function(){
    return M.alerts.map(function(a){
      var ev = PRI.evaluate(a.type, a.ctx, a.min, a.acked);
      return { type:a.type, p:ev.p, base:ev.p, why:ev.why, lens:ev.lens, breachIn:ev.breachIn, breach:ev.breach, key:'al:' + a.id,
        alert:a, acked:a.acked, zone:a.zone, uld:a.uld, title:a.type, detail:a.to, ref:a.uld ? R.uldId(a.uld) : R.zoneName(a.zone) };
    });
  };
  PRI.short = function(min){
    var t = Math.abs(Math.round(min)), s = t < 60 ? t + 'm' : t < 1440 ? Math.round(t / 60) + 'h' : Math.round(t / 1440) + 'd';
    return (min < 0 ? '−' : '') + s;
  };
  PRI.card = function(x){
    var b = x.breachIn;
    return Object.assign({}, x, { t:x.lens, edge:'r-' + x.p, id:x.ref, cd:PRI.short(b), cdc:b < 0 ? 'p1' : b < 15 ? 'p2' : '',
      q2:x.title, q3:'<span class="tag">' + R.esc(x.breach) + '</span>' + (x.detail ? '<span class="qd">' + R.esc(x.detail) + '</span>' : ''), why:x.why });
  };

  /* statuses (Administration › Statuses): the colour of each state value is
     its severity colour class; a renamed value shows its new name wherever
     the shared renderers draw it. The stored value never changes, so every
     rule keyed on it keeps working. */
  var LBL = {}, LBL2 = {};
  PRI.applyStatuses = function(){
    if (!window.R || !M.statuses) return;
    var MAP = { serv:R.servCls, ops:R.opsCls, maint:R.maintCls, flag:R.flagCls }; LBL = {}; LBL2 = {};
    M.statuses.forEach(function(s){
      if (MAP[s.dim] && s.cls) MAP[s.dim][s.v] = s.cls;
      if (s.label && s.label !== s.v){ if (s.dim === 'serv' || s.dim === 'flag') LBL[s.v] = s.label; if (s.dim === 'ops' || s.dim === 'maint') LBL2[s.v] = s.label; }
    });
  };
  if (window.R && !R.stWrapped){
    R.stWrapped = 1;
    var last = function(h, t){ return h.replace(/>([^<>]*)<\/span>$/, function(m, x){ return '>' + (/^✦ /.test(x) ? '✦ ' : '') + R.esc(t) + '</span>'; }); };
    var sv = R.serv, fl = R.flag, sb = R.sb;
    R.serv = function(v){ return LBL[v] ? last(sv(v), LBL[v]) : sv(v); };
    R.flag = function(f){ return LBL[f] ? last(fl(f), LBL[f]) : fl(f); };
    R.sb = function(t, c){ return LBL2[t] ? sb(LBL2[t], c) : sb(t, c); };
  }
  PRI.applyStatuses();

  window.PRI = PRI;
})();
