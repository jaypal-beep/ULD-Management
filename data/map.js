/* Airport plan for the Live Map — schematic BOM layout in a 1600 × 1000
   user space. Zones are the ULD control zones from master.js; everything
   else is static massing drawn under them. */
(function(){
  var M = window.MOCK;

  /* ULD zones: [x, y, w, h] */
  M.zoneGeo = {
    'APR-W':  [110, 178, 460, 232],
    'APR-E':  [1040, 178, 460, 232],
    'T2-BMA': [622, 338, 168, 116],
    'T2-BBA': [810, 338, 168, 116],
    'T2-STG': [620, 506, 360, 70],
    'T1-BMA': [142, 562, 150, 118],
    'T1-BBA': [310, 562, 132, 118],
    'CT-BU':  [582, 640, 196, 136],
    'CT-BD':  [800, 640, 176, 136],
    'CT-STG': [1006, 640, 270, 240],
    'CG-IN':  [582, 806, 178, 72],
    'CG-OUT': [784, 806, 192, 72],
    'WSH':    [1336, 640, 168, 124],
    'QUA':    [1336, 790, 168, 90]
  };

  /* areas for semantic zoom: [x, y, w, h] */
  M.areaGeo = {
    ALL:   [0, 0, 1600, 1000],
    T1:    [100, 500, 370, 220],
    T2:    [590, 180, 420, 420],
    CARGO: [560, 610, 740, 300],
    APRON: [90, 150, 1430, 290],
    MRO:   [1320, 610, 200, 300]
  };

  /* static massing */
  M.plan = {
    runway:  [60, 34, 1480, 48],
    taxiway: [60, 112, 1480, 22],
    links:   [[300, 82, 22, 30], [790, 82, 22, 30], [1278, 82, 22, 30], [300, 134, 22, 20], [1278, 134, 22, 20], [790, 134, 22, 20]],
    apron:   [96, 152, 1428, 268],
    roads:   [[96, 476, 1428, 16], [534, 492, 16, 440], [1300, 492, 16, 440], [40, 932, 1520, 26]],
    yards:   [[600, 494, 400, 92], [570, 796, 420, 92], [996, 630, 290, 260]],
    bldgs: [
      { n:'Terminal 1', r:[120, 522, 342, 186], roof:[120, 522, 342, 12] },
      { n:'Terminal 2', r:[600, 296, 400, 174], roof:[600, 296, 400, 14] },
      { n:'T2 Pier A', r:[642, 190, 40, 106], pier:true },
      { n:'T2 Pier B', r:[780, 190, 40, 106], pier:true },
      { n:'T2 Pier C', r:[918, 190, 40, 106], pier:true },
      { n:'Cargo Terminal', r:[566, 622, 424, 168], roof:[566, 622, 424, 12] },
      { n:'MRO / ULD Workshop', r:[1322, 622, 196, 270], roof:[1322, 622, 196, 12] }
    ],
    /* aircraft stands along the apron head — bay numbers */
    stands: (function(){
      var s = [], i;
      for (i = 0; i < 9; i++) s.push({ n:String(21 + i * 2), x:140 + i * 48, y:186 });
      for (i = 0; i < 9; i++) s.push({ n:String(51 + i * 2), x:1070 + i * 48, y:186 });
      return s;
    })()
  };

  /* cameras placed round each zone, looking inward */
  var OFF = { 'CAM-T2-BBA-04':1, 'CAM-APR-E-17':1 };
  var DEG = { 'CAM-APR-E-03':1, 'CAM-APR-E-09':1, 'CAM-CT-STG-14':1, 'CAM-T1-BBA-02':1 };
  M.camList = [];
  M.zones.forEach(function(z){
    var g = M.zoneGeo[z.id]; if (!g) return;
    var x = g[0], y = g[1], w = g[2], h = g[3], per = 2 * (w + h), n = z.cams;
    var cx = x + w / 2, cy = y + h / 2;
    for (var i = 0; i < n; i++){
      var d = (i + .5) / n * per, px, py;
      if (d < w){ px = x + d; py = y; }
      else if (d < w + h){ px = x + w; py = y + d - w; }
      else if (d < 2 * w + h){ px = x + w - (d - w - h); py = y + h; }
      else { px = x; py = y + h - (d - 2 * w - h); }
      var id = 'CAM-' + z.id + '-' + String(i + 1).padStart(2, '0');
      M.camList.push({
        id:id, zone:z.id, x:px, y:py, a:Math.atan2(cy - py, cx - px),
        s: OFF[id] ? 'offline' : DEG[id] ? 'degraded' : 'online',
        acc: OFF[id] ? null : DEG[id] ? 93 + (i % 4) : 97.5 + (i % 5) * .4
      });
    }
  });

  /* ULD movements in the last hour, zone → zone */
  M.flows = [
    ['APR-E', 'T2-BBA', 18], ['APR-W', 'T2-BBA', 9], ['T2-BBA', 'T2-STG', 14], ['T2-STG', 'T2-BMA', 16],
    ['T2-BMA', 'APR-E', 12], ['T2-BMA', 'APR-W', 7], ['CG-IN', 'CT-BD', 11], ['CT-BD', 'CT-STG', 9],
    ['CT-STG', 'CT-BU', 13], ['CT-BU', 'CG-OUT', 10], ['CG-OUT', 'APR-E', 8], ['T2-BBA', 'WSH', 2],
    ['CT-STG', 'QUA', 1], ['T1-BBA', 'T1-BMA', 6], ['APR-W', 'T1-BBA', 5], ['T1-BMA', 'APR-W', 5]
  ];

  /* ── zone layouts: where a ULD can physically stand ────────────────
     Every zone gets real positions laid out the way the operation works:
     dolly trains beside aircraft stands, positions both sides of make-up /
     breakdown belts, one unit per build-up workstation, one per dock door,
     storage rows back-to-back with forklift aisles, repair bays, and a fenced
     quarantine. Units are drawn ~6× life size so they read on the plan
     (an LD3 base is 1.56 m); relative sizes between types are true.
     slot = { x, y, r } (r: 0 = long side north–south, 90 = east–west)
     furn = { k:'belt'|'pad'|'bay'|'dock'|'truck'|'fence'|'tug'|'dolly', r:[x,y,w,h] } */
  var PITCH_X = 13, PITCH_Y = 15, AISLE = 14;
  function pad2(n){ return String(n).padStart(2, '0'); }
  function rows(g, opt){
    opt = opt || {};
    var pad = opt.pad || 10, x0 = g[0] + pad, y0 = g[1] + pad, W = g[2] - pad * 2, H = g[3] - pad * 2;
    var px = opt.px || PITCH_X, py = opt.py || PITCH_Y, cols = Math.floor(W / px);
    var ox = x0 + (W - cols * px) / 2 + px / 2, out = [], y = y0 + py / 2, row = 0;
    while (y + py / 2 <= y0 + H + .1){
      for (var c = 0; c < cols; c++) out.push({ x:ox + c * px, y:y, r:0, name:String.fromCharCode(65 + row) + '-' + pad2(c + 1) });
      row++; y += py + (row % 2 === 0 ? AISLE : 0);       /* back-to-back pairs, then an aisle */
    }
    return { slots:out, furn:[] };
  }
  function laterals(g, n){
    var pad = 10, x0 = g[0] + pad, W = g[2] - pad * 2, H = g[3] - pad * 2, out = [], furn = [];
    var cols = Math.floor((W - 6) / PITCH_X), ox = x0 + (W - cols * PITCH_X) / 2 + PITCH_X / 2;
    for (var i = 0; i < n; i++){
      var yc = g[1] + pad + H / n * (i + .5);
      furn.push({ k:'belt', r:[x0 + 2, yc - 3, W - 4, 6] });
      [-1, 1].forEach(function(side){
        for (var c = 0; c < cols; c++) out.push({ x:ox + c * PITCH_X, y:yc + side * 12.5, r:0, side:side, name:'Lateral ' + (i + 1) + (side < 0 ? 'A' : 'B') + '-' + pad2(c + 1) });
      });
    }
    return { slots:out, furn:furn };
  }
  function grid(g, px, py, kind, padv){
    var pad = padv || 6, W = g[2] - pad * 2, H = g[3] - pad * 2, cols = Math.floor(W / px), nr = Math.floor(H / py);
    var ox = g[0] + pad + (W - cols * px) / 2, oy = g[1] + pad + (H - nr * py) / 2, out = [], furn = [];
    for (var r0 = 0; r0 < nr; r0++) for (var c = 0; c < cols; c++){
      var x = ox + c * px, y = oy + r0 * py;
      furn.push({ k:kind, r:[x + 2, y + 2, px - 4, py - 4] });
      out.push({ x:x + px / 2, y:y + py / 2, r:0, name:(kind === 'bay' ? 'Bay ' : 'WS-') + pad2(out.length + 1) });
    }
    return { slots:out, furn:furn };
  }
  function docks(g, px){
    var pad = 8, W = g[2] - pad * 2, cols = Math.floor(W / px), ox = g[0] + pad + (W - cols * px) / 2 + px / 2;
    var yb = g[1] + g[3], out = [], furn = [];
    for (var c = 0; c < cols; c++){
      out.push({ x:ox + c * px, y:yb - 14, r:0, name:'Door ' + pad2(c + 1) });
      furn.push({ k:'dock', r:[ox + c * px - 5, yb - 3, 10, 3] });
      if (c % 2 === 0) furn.push({ k:'truck', r:[ox + c * px - 5, yb + 6, 10, 26] });   /* trucks at every other door */
    }
    return { slots:out, furn:furn };
  }
  function trains(g, perStand){
    var out = [], furn = [];
    M.plan.stands.forEach(function(s){
      if (s.x < g[0] || s.x > g[0] + g[2]) return;
      var x = s.x + 24;
      furn.push({ k:'tug', r:[x - 4, s.y + 2, 8, 9] });
      for (var i = 0; i < perStand; i++){
        out.push({ x:x, y:s.y + 20 + i * 14, r:0, dolly:true, stand:s.n, name:'Stand ' + s.n + ' · dolly ' + (i + 1) });
        furn.push({ k:'dolly', r:[x - 5.5, s.y + 20 + i * 14 - 6.5, 11, 13] });
      }
    });
    return { slots:out, furn:furn };
  }

  var L = {
    'APR-W':  trains(M.zoneGeo['APR-W'], 6),
    'APR-E':  trains(M.zoneGeo['APR-E'], 8),
    'T2-BMA': laterals(M.zoneGeo['T2-BMA'], 2),
    'T2-BBA': laterals(M.zoneGeo['T2-BBA'], 2),
    'T1-BMA': laterals(M.zoneGeo['T1-BMA'], 2),
    'T1-BBA': laterals(M.zoneGeo['T1-BBA'], 2),
    'T2-STG': rows(M.zoneGeo['T2-STG']),
    'CT-STG': rows(M.zoneGeo['CT-STG']),
    'QUA':    rows(M.zoneGeo['QUA'], { pad:12 }),
    'CT-BU':  grid(M.zoneGeo['CT-BU'], 22, 26, 'pad'),
    'CT-BD':  grid(M.zoneGeo['CT-BD'], 22, 26, 'pad'),
    'WSH':    grid(M.zoneGeo['WSH'], 26, 28, 'bay'),
    'CG-IN':  docks(M.zoneGeo['CG-IN'], 14),
    'CG-OUT': docks(M.zoneGeo['CG-OUT'], 12)
  };
  var qg = M.zoneGeo.QUA;
  L.QUA.furn.push({ k:'fence', r:[qg[0] + 4, qg[1] + 4, qg[2] - 8, qg[3] - 8] });
  /* a zone offers exactly its rated capacity — extra positions are not drawn */
  M.zones.forEach(function(z){
    var l = L[z.id];
    if (l.slots.length < z.cap) z.cap = l.slots.length;
    l.slots = l.slots.slice(0, z.cap);
  });
  M.layout = L;

  /* true-ratio footprints per ULD type, in plan units (≈6× life size) */
  M.footprint = {
    AKE:{ w:8.5, d:8.2, kind:'ld3' },  AKN:{ w:8.5, d:8.2, kind:'ld3' }, RKN:{ w:8.5, d:8.2, kind:'rkn' },
    AKH:{ w:8.5, d:8.2, kind:'ld345' }, AMJ:{ w:10, d:12.4, kind:'amj' },
    PMC:{ w:9.5, d:12.4, kind:'pallet' }, PAG:{ w:8.8, d:12.4, kind:'pallet' },
    PLA:{ w:6.2, d:12.4, kind:'pallet' }, PGA:{ w:9.5, d:12.4, kind:'pallet' }
  };
})();
