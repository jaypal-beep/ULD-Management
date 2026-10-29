/* Roles and what each may do. A permission has a level per role:
     0 none · 1 view (sees it) · 2 do (can act, which includes seeing it)
   Approve-type permissions only take 0 or 2. Master Admin has everything
   and can't be edited. Changes are kept in MOCK.roleLog (Audit Trail).
   Loaded after data/events.js and before js/persist.js. (MOCK.roleDefs) */
(function(){
  var M = window.MOCK, NOW = Date.now(), DAY = 864e5;

  /* area · key · label · approve-type? */
  M.permGroups = [
    { k:'live', label:'Live picture', perms:[
      ['dash', 'Dashboard and ULD Registry'], ['move', 'Move a unit or change its location'], ['override', 'Override a status (with a reason)'], ['register', 'Register or edit a unit'] ] },
    { k:'vision', label:'Cameras', perms:[
      ['vreview', 'Vision Review — confirm or correct reads'], ['cvhealth', 'Camera & Model Health'] ] },
    { k:'maint', label:'Inspection and repair', perms:[
      ['inspect', 'Record an inspection'], ['unserv', 'Mark a unit unserviceable'], ['wo', 'Work orders and repairs'], ['rts', 'Return to service'] ] },
    { k:'custody', label:'Custody and flights', perms:[
      ['transfer', 'Hand over units (transfers)'], ['accept', 'Accept or dispute a handover'], ['flights', 'Flight checks and swaps'] ] },
    { k:'inv', label:'Inventory', perms:[
      ['alerts', 'Handle alerts'], ['audit', 'Run an inventory audit'], ['waive', 'Waive a difference'] ] },
    { k:'appr', label:'Approvals', perms:[
      ['aprepair', 'Approve repairs over the cost limit', 1], ['apwrite', 'Approve write-off or retirement', 1], ['apadj', 'Approve inventory adjustments', 1], ['apover', 'Approve damage overrides', 1] ] },
    { k:'rec', label:'Records', perms:[
      ['trail', 'Audit Trail'], ['reports', 'Reports and exports'] ] },
    { k:'admin', label:'Administration', perms:[
      ['users', 'Users and roles'], ['settings', 'Thresholds, rules and setup lists'] ] }
  ];
  M.permList = []; M.permGroups.forEach(function(g){ g.perms.forEach(function(p){ M.permList.push({ k:p[0], label:p[1], appr:!!p[2], g:g.k }); }); });

  /* compact grants: key → level; anything missing is 0 */
  var V = function(keys, lv){ var o = {}; keys.split(' ').forEach(function(k){ if (k) o[k] = lv; }); return o; };
  var J = function(){ return Object.assign.apply(null, [{}].concat([].slice.call(arguments))); };
  var READ = 'dash trail reports';
  var D = [
    ['master-admin', 'Master Admin', 'Everything, including users, roles and settings', 'admin', J(V(M.permList.map(function(p){ return p.k; }).join(' '), 2)), true],
    ['uld-controller', 'ULD Controller', 'Runs the live picture — moves, holds and overrides, each with a reason', 'ops',
      J(V('cvhealth flights accept', 1), V('dash move override register vreview transfer alerts audit trail reports', 2))],
    ['cv-ops', 'CV Operations', 'Vision Review and Camera & Model Health — confirms or corrects what the cameras read', 'ops',
      J(V('dash alerts trail', 1), V('vreview cvhealth reports', 2))],
    ['cargo-ops', 'Cargo Operations', 'Build-up and flight checks in the cargo complex', 'ops',
      J(V('dash wo', 1), V('move flights transfer accept alerts audit reports', 2))],
    ['baggage-ops', 'Baggage Operations', 'Baggage units in the terminals and their flight checks', 'ops',
      J(V('dash alerts', 1), V('move flights transfer accept reports', 2))],
    ['ramp', 'Ramp / Airside', 'Mobile app — scans, sightings and handovers on the apron', 'ops',
      J(V('dash flights', 1), V('move transfer accept audit inspect', 2))],
    ['inspector', 'ULD Inspector', 'Inspections and damage findings; can mark a unit unserviceable', 'maint',
      J(V('dash vreview wo trail', 1), V('inspect unserv rts reports', 2))],
    ['workshop', 'Workshop / Maintenance', 'Work orders, repairs and return to service', 'maint',
      J(V('dash inspect trail', 1), V('wo rts unserv reports', 2))],
    ['owner', 'Airline / ULD Owner', 'Sees only their own units; approves repairs above their cost limit', 'partner',
      J(V('dash wo transfer trail', 1), V('aprepair accept reports', 2))],
    ['supervisor', 'Supervisor / Manager', 'Approvals, waivers and write-offs for everything in their scope', 'ops',
      J(V('vreview cvhealth wo flights', 1), V('dash move override transfer accept alerts audit waive apwrite apadj apover aprepair trail reports', 2))],
    ['apoc', 'APOC / AOCC', 'Read-only operations picture and alerts', 'read',
      J(V('dash flights alerts cvhealth reports', 1))],
    ['auditor', 'Auditor', 'Read-only — Audit Trail and Reports', 'read',
      J(V('dash', 1), V('trail reports', 2))]
  ];
  M.roleDefs = D.map(function(d, i){
    return { id:d[0], name:d[1], does:d[2], kind:d[3], grants:d[4], locked:!!d[5], builtin:true,
      changed:{ at:NOW - (12 + i * 9) * DAY, by:i % 3 ? 'Master Admin' : 'F. Shaikh' } };
  });
  M.roleLog = [
    { at:NOW - 2 * DAY, who:'Master Admin', role:'supervisor', what:'Permission changed', from:'Approve write-off or retirement: none', to:'Approve write-off or retirement: do', reason:'Station manager delegated write-offs' },
    { at:NOW - 9 * DAY, who:'F. Shaikh', role:'ramp', what:'Permission changed', from:'Run an inventory audit: none', to:'Run an inventory audit: do', reason:'Ramp teams count the apron stands' }
  ];
})();
