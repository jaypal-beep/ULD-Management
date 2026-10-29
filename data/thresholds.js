/* Thresholds — the numbers the rules run on. Each one has a default (most
   are still waiting for sign-off, PRD A7/A8), a safe range, and the screens
   that use it. Saved values live in MOCK.thrVals (session) and are applied on
   every page by js/persist.js and js/priority.js, so a change here really
   moves the Dashboard tiles, the alert clocks, the Workshop SLA and the
   Vision auto-accept band. Sign-offs in MOCK.thrSigned, history in MOCK.thrLog.
   Loaded by Thresholds Management only, before js/persist.js. (MOCK.thrDefs) */
(function(){
  var M = window.MOCK, NOW = Date.now(), DAY = 864e5;
  /* key · area · label · what it does · default · unit · min · max · step · used by */
  M.thrDefs = [
    ['autoAccept', 'vision', 'Auto-accept a camera read from', 'Reads at or above this confidence update the record without a person', 90, '%', 80, 99, 1, ['Vision Review', 'Dashboard']],
    ['reviewFrom', 'vision', 'Send to review from', 'Reads between this and the auto-accept band wait in Vision Review; below it they are dropped as noise', 70, '%', 50, 89, 1, ['Vision Review']],
    ['dmgInspect', 'vision', 'Raise an inspection on damage from', 'AI damage at or above this confidence raises an inspection (damage is never accepted on its own)', 80, '%', 50, 95, 1, ['Vision Review', 'Inspections']],
    ['dwell', 'location', 'Dwell limit', 'An available unit idle longer than this is flagged "Dwell exceeded"', 48, 'h', 12, 168, 1, ['ULD Registry', 'Dashboard', 'Reports']],
    ['missing', 'location', 'Missing after', 'A unit not seen anywhere for this long becomes Missing and raises an alert', 72, 'h', 24, 168, 1, ['Alerts', 'Reconciliation', 'Dashboard']],
    ['camSilence', 'location', 'Camera silent after', 'No frames for this long raises a camera outage alert and switches the zone to manual capture', 5, 'min', 1, 30, 1, ['Camera & Model Health', 'Alerts']],
    ['critAck', 'alerts', 'Critical · acknowledge within', 'Clock on every Critical alert until someone acknowledges it', 5, 'min', 1, 30, 1, ['Alerts', 'Dashboard']],
    ['critRes', 'alerts', 'Critical · resolve within', 'Clock on every Critical alert until it is closed', 30, 'min', 10, 240, 5, ['Alerts', 'Dashboard']],
    ['highAck', 'alerts', 'High · acknowledge within', 'Clock on every High alert until someone acknowledges it', 15, 'min', 5, 120, 5, ['Alerts', 'Dashboard']],
    ['highRes', 'alerts', 'High · resolve within', 'Clock on every High alert until it is closed', 120, 'min', 30, 720, 15, ['Alerts', 'Dashboard']],
    ['medAck', 'alerts', 'Medium · acknowledge within', 'Clock on every Medium alert until someone acknowledges it', 60, 'min', 15, 480, 15, ['Alerts']],
    ['medRes', 'alerts', 'Medium · resolve within', 'Clock on every Medium alert until it is closed', 480, 'min', 60, 2880, 60, ['Alerts']],
    ['repairSla', 'repair', 'Repair SLA', 'A work order open longer than this breaches its SLA and raises an alert', 48, 'h', 12, 240, 4, ['Workshop', 'Alerts', 'Reports']],
    ['ownerCost', 'repair', 'Owner approval above', 'Repairs costing more than this need the owner’s approval before work starts', 50000, '₹', 10000, 200000, 5000, ['Workshop', 'Approvals']],
    ['kServ', 'kpi', 'Serviceable target', 'Dashboard tile turns amber below this share of the fleet', 92, '%', 80, 99, 1, ['Dashboard', 'Reports']],
    ['kAvail', 'kpi', 'Available stock norm', 'Dashboard tile turns amber when available units fall below this share of ground stock', 20, '%', 5, 40, 1, ['Dashboard']],
    ['kUnserv', 'kpi', 'Unserviceable ceiling', 'Dashboard tile turns amber above this share of the fleet', 8, '%', 2, 20, 1, ['Dashboard', 'Reports']],
    ['kMissing', 'kpi', 'Missing units before red', 'Dashboard tile turns red at this many missing units (amber from 1)', 5, 'units', 1, 20, 1, ['Dashboard']],
    ['dashRefresh', 'kpi', 'Dashboard refresh interval', 'How often the Dashboard re-reads the live figures and moves its “Updated” time (the target is 10 seconds)', 10, 's', 5, 120, 5, ['Dashboard']]
  ].map(function(d){ return { k:d[0], area:d[1], label:d[2], what:d[3], def:d[4], unit:d[5], min:d[6], max:d[7], step:d[8], used:d[9] }; });

  M.thrVals = M.thrVals || {};
  /* two already signed off, so all three states show */
  M.thrSigned = M.thrSigned || {
    repairSla:{ by:'F. Shaikh', at:NOW - 20 * DAY, why:'Matches the MRO contract' },
    camSilence:{ by:'Master Admin', at:NOW - 12 * DAY, why:'Tested on the floor' }
  };
  M.thrLog = M.thrLog || [
    { at:NOW - 20 * DAY, who:'F. Shaikh', key:'repairSla', what:'Signed off', from:'48 h · default', to:'48 h · signed off', reason:'Matches the MRO contract' },
    { at:NOW - 12 * DAY, who:'Master Admin', key:'camSilence', what:'Signed off', from:'5 min · default', to:'5 min · signed off', reason:'Tested on the floor' }
  ];
})();
