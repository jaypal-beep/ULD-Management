/* Cameras and models (FR-65, NFR camera uptime ≥ 99 %, accuracy ≥ 98 %).
   One camera per position, from each zone's camera count (data/master.js).
   The two silent cameras are the ones the Camera / sensor outage alerts name;
   the degraded ones explain the Vision model drift alert (Apron East at night)
   and a dirty lens / glare elsewhere. Deterministic — no random numbers.
   Loaded on the Camera & Model Health page, after data/events.js and before
   js/persist.js; what people change is kept in M.camState. (MOCK.cams) */
(function(){
  var M = window.MOCK, NOW = Date.now(), MIN = 60000;
  function h(s, n){ var x = 11; for (var i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) % 100003; return x % n; }
  var pad = function(n){ return String(n).padStart(2, '0'); };
  /* silent cameras come from the outage alerts so the two screens agree */
  var OFF = {};
  (M.alerts || []).forEach(function(a){
    if (a.type !== 'Camera / sensor outage') return;
    var m = /CAM-[A-Z0-9-]+/.exec(a.body.replace(/<[^>]+>/g, '')), s = /silent for (\d+) min/.exec(a.body);
    if (m) OFF[m[0]] = { min:s ? +s[1] : a.min, alert:a.id, zone:a.zone };
  });
  var DEG = {
    'CAM-APR-E-03':{ why:'Low light at night — reads below 95 %', acc:94.6 },
    'CAM-APR-E-11':{ why:'Low light at night — reads below 95 %', acc:95.0 },
    'CAM-CT-STG-09':{ why:'Lens dirty — confidence dropping', acc:96.1 },
    'CAM-CG-IN-02':{ why:'Sun glare 14:00–16:00 — washed-out frames', acc:96.4 }
  };
  var VOL = { 'APR-E':38, 'APR-W':30, 'CT-STG':22, 'CT-BU':26, 'CT-BD':24, 'CG-IN':18, 'CG-OUT':16, 'T2-BMA':20, 'T2-BBA':18, 'T2-STG':14, 'T1-BMA':12, 'T1-BBA':10, 'WSH':4, 'QUA':3 };
  M.cams = [];
  M.zones.forEach(function(z){
    for (var i = 1; i <= z.cams; i++){
      var id = 'CAM-' + z.id + '-' + pad(i), off = OFF[id], deg = DEG[id], k = h(id, 1000);
      M.cams.push({
        id:id, zone:z.id, pos:(i % 2 ? 'entry' : 'aisle') + ' ' + Math.ceil(i / 2),
        status:off ? 'Offline' : deg ? 'Degraded' : 'Online',
        why:off ? 'No frames — power or network' : deg ? deg.why : '',
        silentMin:off ? off.min : 0, alert:off ? off.alert : null,
        uptime:off ? 97.6 + (k % 9) / 10 : deg ? 98.4 + (k % 6) / 10 : 99.4 + (k % 7) / 10,
        acc:deg ? deg.acc : (z.id === 'APR-E' ? 97.4 : 98.1) + (k % 15) / 10,
        conf:deg ? 81 + k % 6 : 91 + k % 7,
        readsH:Math.max(1, Math.round((VOL[z.id] || 8) * (0.6 + (k % 9) / 10))),
        calDays:3 + k % 80, lastMin:off ? off.min : k % 4
      });
    }
  });
  /* hourly OCR accuracy for 7 days, per model — the drift line (baseline 98 %) */
  var days = [], ocr = [], dmg = [];
  for (var d = 6; d >= 0; d--){
    var dt = new Date(NOW - d * 24 * 3600e3);
    days.push(pad(dt.getDate()) + ' ' + ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][dt.getMonth()]);
    ocr.push(+(98.7 - (6 - d) * 0.12 - (d < 2 ? 0.25 : 0)).toFixed(1));
    dmg.push(+(91.8 - (6 - d) * 0.05).toFixed(1));
  }
  M.modelTrend = { days:days, ocr:ocr, dmg:dmg, ocrBase:98, dmgBase:90 };
  M.camState = M.camState || { manual:{}, tickets:[], restored:{}, cal:{} };
})();
