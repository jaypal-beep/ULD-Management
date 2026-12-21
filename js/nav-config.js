/* Menu tree + icon set. href is relative to /pages. `built:false` items show a
   "not built yet" note instead of navigating, as the reference does for admin. */
(function(){
  var P = 'fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  function svg(d, s){ s = s || 18; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" ' + P + '>' + d + '</svg>'; }

  var I = {
    dashboard:'<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    map:'<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0116 0z"/><circle cx="12" cy="10" r="3"/>',
    plane:'<path d="M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
    alert:'<path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    box:'<path d="M21 16V8a2 2 0 00-1-1.7l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.7l7 4a2 2 0 002 0l7-4a2 2 0 001-1.7z"/><path d="M3.3 7L12 12l8.7-5M12 22V12"/>',
    transfer:'<path d="M17 3l4 4-4 4"/><path d="M3 7h18"/><path d="M7 21l-4-4 4-4"/><path d="M21 17H3"/>',
    scale:'<path d="M12 3v18M5 21h14"/><path d="M5 7h14"/><path d="M5 7l-3 7a3 3 0 006 0z"/><path d="M19 7l-3 7a3 3 0 006 0z"/>',
    audit:'<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2"/><path d="M9 14l2 2 4-4"/>',
    eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M19 2l.6 1.4L21 4l-1.4.6L19 6l-.6-1.4L17 4l1.4-.6z"/>',
    shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
    wrench:'<path d="M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>',
    camera:'<path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/>',
    chart:'<path d="M3 3v18h18"/><path d="M8 17v-5M13 17V8M18 17v-9"/>',
    history:'<path d="M3 12a9 9 0 109-9 9.7 9.7 0 00-6.7 2.7L3 8"/><path d="M3 3v5h5M12 7v5l4 2"/>',
    home:'<path d="M3 10l9-7 9 7v10a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><path d="M9 22V12h6v10"/>',
    types:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
    owner:'<path d="M3 21h18M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/>',
    pin:'<path d="M12 2l3 7h7l-5.5 4.5L18 21l-6-4-6 4 1.5-7.5L2 9h7z"/>',
    sliders:'<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3"/><path d="M1 14h6M9 8h6M17 16h6"/>',
    bell:'<path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 01-3.4 0"/>',
    list:'<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/>',
    users:'<path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8"/>',
    role:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
    menu:'<path d="M3 5h.01M3 12h.01M3 19h.01M8 5h13M8 12h13M8 19h13"/>',
    plug:'<path d="M12 22v-5M9 8V2M15 8V2"/><path d="M18 8v4a6 6 0 01-12 0V8z"/>',
    stamp:'<path d="M5 22h14M19 18H5v-3a2 2 0 012-2h3V9a2 2 0 112 0v4h3a2 2 0 012 2z"/>',
    archive:'<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 002 2h12a2 2 0 002-2V8M10 12h4"/>',
    search:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>'
  };

  window.ICONS = I;
  window.icon = svg;

  window.NAV = [
    { sec:'Operations', items:[
      /* the fixed dashboard before customisation is kept only as a backup: pages/dashboard_old.html, not in the menu (29 Oct 2026) */
      { k:'dashboard', label:'Dashboard', ic:'dashboard', href:'dashboard.html', built:true },
      { k:'flights', label:'Flights', ic:'plane', href:'flights.html', built:true },
      { k:'alerts', label:'Alerts & Exceptions', ic:'alert', href:'alerts.html', badge:'alerts', built:true }
    ]},
    { sec:'ULD', items:[
      { k:'uld-list', label:'ULD Registry', ic:'box', href:'uld-list.html', built:true },
      { k:'transfers', label:'Transfers & Custody', ic:'transfer', href:'transfers.html', built:true }
    ]},
    { sec:'Inventory', items:[
      { k:'reconciliation', label:'Reconciliation', ic:'scale', href:'reconciliation.html', built:true },
      { k:'audit-session', label:'Inventory Audit', ic:'audit', href:'audit-session.html', built:true }
    ]},
    { sec:'Serviceability', items:[
      { k:'vision-review', label:'Vision Review', ic:'eye', href:'vision-review.html', badge:'reviews', bcls:'gap', built:true },
      { k:'inspection', label:'Inspections', ic:'shield', href:'inspection.html', badge:'insp', built:true },
      { k:'workshop', label:'Workshop', ic:'wrench', href:'workshop.html', badge:'wsh', bcls:'p1', built:true }
    ]},
    { sec:'Vision', items:[
      { k:'cv-health', label:'Camera & Model Health', ic:'camera', href:'cv-health.html', built:true }
    ]},
    /* off:true = section inactive — hidden from the side menu for now (pages still open by URL) */
    { sec:'Insights', items:[
      { k:'reports', label:'Reports', ic:'chart', href:'reports.html', built:true },
      { k:'audit-log', label:'Audit Trail', ic:'history', href:'audit-log.html', built:true }
    ]},
    { sec:'Administration', items:[
      { k:'admin', label:'Admin Overview', ic:'home', href:'admin/index.html', built:true },
      { k:'approvals', label:'Approvals', ic:'stamp', href:'admin/approvals.html', badge:'approvals', built:true },
      { k:'uld-types', label:'ULD Types', ic:'types', href:'admin/uld-types.html', built:true },
      { k:'owners', label:'Owners & Operators', ic:'owner', href:'admin/owners.html', built:true },
      { k:'locations', label:'Locations & Zones', ic:'pin', href:'admin/locations.html', built:true },
      { k:'cameras', label:'Cameras & Coverage', ic:'camera', href:'admin/cameras.html', built:true },
      { k:'statuses', label:'Statuses', ic:'types', href:'admin/statuses.html', built:true },
      { k:'thresholds', label:'Thresholds Management', ic:'sliders', href:'admin/thresholds.html', built:true },
      { k:'source-precedence', label:'Source Precedence', ic:'types', href:'admin/source-precedence.html', built:true },
      { k:'alert-rules', label:'Alert Rules', ic:'bell', href:'admin/alert-rules.html', built:true },
      { k:'checklists', label:'Inspection Checklists', ic:'list', href:'admin/checklists.html', built:true },
      { k:'users', label:'User Management', ic:'users', href:'admin/users.html', built:true },
      { k:'roles', label:'Role Management', ic:'role', href:'admin/roles.html', built:true },
      { k:'menus', label:'Menu Assignment', ic:'menu', href:'admin/menu-assignment.html', built:true },
      { k:'integrations', label:'Integrations', ic:'plug', href:'admin/integrations.html', built:true },
      { k:'retention', label:'Data Retention', ic:'archive', href:'admin/retention.html', built:true }
    ]}
  ];

  /* 21 Dec 2026: every item stays in the side menu, but only these pages open for now; the rest are built:false —
     dimmed, and a click shows "not built yet" instead of opening. ULD 360° and Register / Edit open from the Registry.
     Add a key to open it again. */
  var MENU_ON = 'dashboard flights alerts uld-list'.split(' ');
  window.NAV.forEach(function(s){ s.items.forEach(function(it){ if (MENU_ON.indexOf(it.k) < 0) it.built = false; }); });
  /* a page that does not open from the menu (by its href, relative to /pages) — the header search leaves out records that open one */
  window.navOff = function(href){
    var f = String(href).split('?')[0], off = false;
    window.NAV.forEach(function(s){ s.items.forEach(function(it){ if (it.href === f && (!it.built || it.off || s.off)) off = true; }); });
    return off;
  };

  /* the menu each role sees by default (Menu Assignment can change it per role; saved
     changes are in MOCK.menuVis). Master Admin always sees everything. */
  var OPS = 'dashboard flights alerts uld-list transfers reconciliation audit-session vision-review inspection workshop cv-health reports audit-log';
  window.MENU_DEFAULT = {
    'ULD Controller':'dashboard flights alerts uld-list transfers reconciliation audit-session vision-review cv-health reports audit-log',
    'CV Operations':'dashboard alerts uld-list vision-review cv-health reports audit-log',
    'Cargo Operations':'dashboard flights alerts uld-list transfers reconciliation audit-session workshop reports',
    'Baggage Operations':'dashboard flights alerts uld-list transfers reports',
    'Ramp / Airside':'dashboard flights uld-list transfers audit-session inspection',
    'ULD Inspector':'dashboard uld-list vision-review inspection workshop reports audit-log',
    'Workshop / Maintenance':'dashboard uld-list inspection workshop reports audit-log',
    'Airline / ULD Owner':'dashboard uld-list transfers workshop approvals reports audit-log',
    'Supervisor / Manager':OPS + ' approvals',
    'APOC / AOCC':'dashboard flights alerts uld-list cv-health reports',
    'Auditor':'dashboard uld-list reports audit-log'
  };
  Object.keys(window.MENU_DEFAULT).forEach(function(r){ window.MENU_DEFAULT[r] = window.MENU_DEFAULT[r].split(' '); });
  /* the menu keys a role sees: saved assignment, else the default, else everything */
  window.menuFor = function(role){
    var V = window.MOCK && MOCK.menuVis;
    return (V && V[role]) || window.MENU_DEFAULT[role] || null;
  };

  /* roles available for "View as role" — the Master Admin sees everything */
  window.ROLES = ['ULD Controller','CV Operations','Cargo Operations','Baggage Operations','Ramp / Airside',
    'ULD Inspector','Workshop / Maintenance','Airline / ULD Owner','Supervisor / Manager','APOC / AOCC','Auditor'];
})();
