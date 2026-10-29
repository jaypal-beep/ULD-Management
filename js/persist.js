/* Session state — what people change in this browser tab survives moving
   between pages (confirm damage in Vision Review → see it on the Workshop
   board → inspect → release). Tab-only (sessionStorage), cleared when the tab
   closes or with "Reset prototype data" in the profile menu.
   Loaded right after data/events.js: the seeded data is built first, then the
   stored changes are laid over it, so seeded picks never shift. (MOCK.save) */
(function(){
  var M = window.MOCK, KEY = 'uld.state';
  var base = {}; M.ulds.forEach(function(u){ base[u.id] = JSON.stringify(u); });
  var baseAlerts = {}; M.alerts.forEach(function(a){ baseAlerts[a.id] = JSON.stringify(a); });
  var baseReviews = (M.reviews || []).map(function(r){ return r.uld; });
  var baseUnknown = (M.unknownReads || []).map(function(r){ return r.id; });
  M.visDecided = [];
  var seedWO = {}; (M.workOrders || []).forEach(function(w){ seedWO[w.id] = w; });

  var S = null; try { S = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e){}
  if (S){
    var byId = {}; M.ulds.forEach(function(u){ byId[u.id] = u; });
    Object.keys(S.units || {}).forEach(function(id){
      var u = byId[id], v = S.units[id]; if (!u) return;
      Object.keys(u).forEach(function(k){ delete u[k]; }); Object.assign(u, v);
    });
    var cur = {}; M.alerts.forEach(function(a){ cur[a.id] = a; });
    M.alerts = (S.alerts || []).map(function(x){ return typeof x === 'string' ? cur[x] : x; }).filter(Boolean);
    (S.flights || []).forEach(function(f){ var g = M.flightByNo[f.no]; if (g) g.ulds = f.ulds; });
    ['audit', 'approvals', 'workOrders', 'inspections', 'inspRecords', 'visDecided', 'alertsClosed', 'transfers', 'approvalsDone', 'reconWaived', 'reconClosed', 'auditSessions', 'camState', 'users', 'userLog', 'roleDefs', 'roleLog', 'thrVals', 'thrSigned', 'thrLog', 'menuVis', 'menuLog', 'setupLog', 'mobQueue'].forEach(function(k){ if (S[k]) M[k] = S[k]; });
    /* work orders nobody touched this session take today's seed again (29 Oct 2026). The tab saves them with fixed
       times on every page exit, so in a tab left open for hours every seeded order drifted past the repair SLA
       (45 of 45 "Over SLA"). Untouched = the same as its seed apart from the times; an order someone diagnosed,
       repaired or released keeps its saved, real times. */
    if (S.workOrders){
      var EP = function(v){ return typeof v === 'number' && v > 1.5e12 && v < 2.2e12; };
      var same = function(a, b){
        if (EP(a) && EP(b)) return true;
        if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return a === b;
        if (Array.isArray(a) !== Array.isArray(b)) return false;
        var ka = Object.keys(a), kb = Object.keys(b);
        return ka.length === kb.length && ka.every(function(k){ return same(a[k], b[k]); });
      };
      M.workOrders = M.workOrders.map(function(w){ var s = seedWO[w.id]; return s && same(w, s) ? s : w; });
    }
    /* setup lists edited in Administration (ULD types, owners, zones…) replace the seeded ones */
    Object.keys(S.setup || {}).forEach(function(k){ M[k] = S.setup[k]; });
    M.reviews = (M.reviews || []).filter(function(r){ return (S.reviews || baseReviews).indexOf(r.uld) >= 0; });
    M.unknownReads = (M.unknownReads || []).filter(function(r){ return (S.unknown || baseUnknown).indexOf(r.id) >= 0; }).concat(S.unknownAdded || []);   /* + IDs reported since (ramp app) */
  }

  /* thresholds changed in Thresholds Management apply to every page (alert clocks are applied in js/priority.js) */
  M.applyThr = function(){
    var T = M.thrVals || {}, K = M.kpiRules || {};
    if (T.autoAccept != null && M.models) M.models.autoAccept = T.autoAccept;
    if (M.maint){ if (T.repairSla != null) M.maint.slaH = T.repairSla; if (T.ownerCost != null) M.maint.threshold = T.ownerCost; }
    if (T.kServ != null && K.serviceable){ K.serviceable.amber = T.kServ / 100; K.serviceable.red = Math.min(K.serviceable.amber - .01, T.kServ / 100 - .04); K.serviceable.txt = 'target ≥ ' + T.kServ + '%'; }
    if (T.kAvail != null && K.available){ K.available.amber = T.kAvail / 100; K.available.red = Math.max(.01, T.kAvail / 100 - .08); K.available.txt = 'norm ≥ ' + T.kAvail + '% of ground stock'; }
    if (T.kUnserv != null && K.unserv){ K.unserv.amber = T.kUnserv / 100; K.unserv.red = T.kUnserv / 100 + .04; K.unserv.txt = 'norm ≤ ' + T.kUnserv + '% of fleet'; }
    if (T.kMissing != null && K.missing) K.missing.red = T.kMissing;
    if (T.repairSla != null && K.maint) K.maint.txt = 'repair SLA ' + T.repairSla + ' h';
  };
  M.applyThr();

  /* indexes over the setup lists — rebuilt after a restore or an edit */
  M.reindex = function(){
    M.typeById = {}; (M.types || []).forEach(function(t){ M.typeById[t.code] = t; });
    M.ownerById = {}; (M.owners || []).forEach(function(o){ M.ownerById[o.code] = o; });
    M.zoneById = {}; (M.zones || []).forEach(function(z){ M.zoneById[z.id] = z; });
  };
  if (S && S.setup) M.reindex();
  M.setupData = (S && S.setup) || {};
  M.setupKeep = function(k){ M.setupData[k] = M[k]; M.reindex(); M.saveSoon && M.saveSoon(); };

  M.save = function(){
    var units = {};
    M.ulds.forEach(function(u){ if (base[u.id] && JSON.stringify(u) !== base[u.id]) units[u.id] = u; });
    var out = {
      units:units,
      alerts:M.alerts.map(function(a){ return baseAlerts[a.id] === JSON.stringify(a) ? a.id : a; }),
      flights:M.flights.map(function(f){ return { no:f.no, ulds:f.ulds }; }),
      audit:M.audit, approvals:M.approvals, workOrders:M.workOrders, inspections:M.inspections, inspRecords:M.inspRecords, visDecided:M.visDecided, alertsClosed:M.alertsClosed || [], approvalsDone:M.approvalsDone || [], reconWaived:M.reconWaived, reconClosed:M.reconClosed || [], auditSessions:M.auditSessions || (S && S.auditSessions) || undefined, camState:M.camState || (S && S.camState) || undefined, transfers:M.transfers || (S && S.transfers) || undefined, users:M.users || (S && S.users) || undefined, userLog:M.userLog || (S && S.userLog) || undefined, roleDefs:M.roleDefs || (S && S.roleDefs) || undefined, roleLog:M.roleLog || (S && S.roleLog) || undefined, thrVals:M.thrVals || (S && S.thrVals) || undefined, thrSigned:M.thrSigned || (S && S.thrSigned) || undefined, thrLog:M.thrLog || (S && S.thrLog) || undefined, menuVis:M.menuVis || (S && S.menuVis) || undefined, menuLog:M.menuLog || (S && S.menuLog) || undefined, setupLog:M.setupLog || (S && S.setupLog) || undefined, mobQueue:M.mobQueue || (S && S.mobQueue) || undefined, setup:M.setupData,  /* pages without data/transfers.js keep what was saved */
      reviews:(M.reviews || []).map(function(r){ return r.uld; }), unknown:(M.unknownReads || []).map(function(r){ return r.id; }), unknownAdded:(M.unknownReads || []).filter(function(r){ return baseUnknown.indexOf(r.id) < 0; })
    };
    try { sessionStorage.setItem(KEY, JSON.stringify(out)); } catch (e){}
  };
  M.resetSession = function(){
    try { ['uld.state', 'uld.created', 'uld.handoff', 'uld.listq'].forEach(function(k){ sessionStorage.removeItem(k); }); } catch (e){}
  };
  /* every change ends in an audit entry; save once the change has finished */
  var t = null;
  M.saveSoon = function(){ clearTimeout(t); t = setTimeout(M.save, 0); };
  window.addEventListener('pagehide', function(){ M.save(); });
})();
