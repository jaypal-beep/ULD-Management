/* Vision Review queue — everything the vision engine is not sure about, in
   one list, for a person to decide (FR-027, FR-054, FR-006, FR-007, BR-005).
   Five kinds: low-confidence ID reads · AI damage candidates · unknown IDs ·
   duplicate sightings · unclear direction. The nav badge, the dashboard and
   the Vision Review page all count the same items. (window.VIS) */
(function(){
  var M = window.MOCK;
  var V = {};
  function byId(id){ return M.ulds.filter(function(u){ return u.id === id; })[0]; }
  function h(s, n){ var x = 13; for (var i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) % 100003; return x % n; }

  V.KINDS = [
    { k:'damage', label:'AI damage', who:'Inspector' },
    { k:'read', label:'ID reads', who:'CV Operations' },
    { k:'unknown', label:'Unknown IDs', who:'CV Operations' },
    { k:'dup', label:'Duplicates', who:'CV Operations' },
    { k:'dir', label:'Direction', who:'CV Operations' }
  ];
  var CONFUSE = { '8':'3', '3':'8', '0':'6', '6':'0', '1':'7', '7':'1', '5':'6', '2':'7', '4':'9', '9':'4' };
  /* the engine's other candidates for an ID read: one confusable digit swapped */
  function alternates(id, conf){
    var s = id.slice(3, -2), out = [], rest = 100 - conf;
    for (var i = 0; i < s.length && out.length < 2; i++){
      var c = CONFUSE[s[i]]; if (!c) continue;
      var alt = id.slice(0, 3) + s.slice(0, i) + c + s.slice(i + 1) + id.slice(-2);
      out.push({ id:alt, conf:Math.round(rest * (out.length ? .3 : .6)), known:!!byId(alt) });
    }
    return out;
  }
  function similar(id){
    var t = id.slice(0, 3), o = id.slice(-2), s = id.slice(3, -2);
    return M.ulds.filter(function(u){
      if (u.type !== t || u.owner !== o || u.id === id) return false;
      var us = u.id.slice(3, -2); if (us.length !== s.length) return false;
      var d = 0; for (var i = 0; i < s.length; i++) if (us[i] !== s[i]) d++;
      return d === 1;
    });
  }
  /* a detection happened where its camera is: the zone comes from the camera ID */
  function camZone(cam, z){ var m = /^CAM-(.+)-\d+$/.exec(cam || ''); return m && M.zoneById[m[1]] ? m[1] : z; }
  var PART = [['base rail', 'Base / rails'], ['door', 'Door / curtain'], ['side panel', 'Side panel'], ['roof', 'Roof'], ['net', 'Net / straps']];

  /* every pending item, sorted: urgent first, then nearest due, then lowest confidence */
  V.items = function(){
    var out = [];
    (M.reviews || []).forEach(function(r){
      var u = byId(r.uld), t = PRI.task('Review', { conf:r.conf }, r.min);
      out.push({ key:'rv:' + r.uld, kind:r.kind === 'Direction unclear' ? 'dir' : 'read', src:r, uld:r.uld, id:r.uld, conf:r.conf, cam:r.cam, zone:camZone(r.cam, r.zone), min:r.min,
        note:r.alt, due:t.due, dueLabel:t.label, urgent:false, pallet:u && u.cat === 'Pallet', alts:r.kind === 'Direction unclear' ? [] : alternates(r.uld, r.conf) });
    });
    M.alerts.filter(function(a){ return a.type === 'Damage detected'; }).forEach(function(a){
      var u = byId(a.uld); if (!u || u.flags.indexOf('Damage suspected') < 0) return;
      var ev = PRI.evaluate(a.type, a.ctx, a.min, a.acked), m = /<b>([^<]+)<\/b>/.exec(a.body), part = m ? m[1] : 'possible damage';
      var comp = (PART.filter(function(p){ return part.indexOf(p[0]) >= 0; })[0] || [0, 'Side panel'])[1];
      out.push({ key:'dm:' + a.uld, kind:'damage', alert:a, uld:a.uld, id:a.uld, conf:a.conf || 80, cam:'CAM-' + u.zone + '-' + String(1 + h(u.id, 12)).padStart(2, '0'), zone:u.zone, min:a.min,
        note:'Vision flagged ' + part, part:part, comp:comp, sev:(a.conf || 80) >= 85 ? 'Moderate' : 'Minor',
        due:ev.breachIn, dueLabel:ev.breach, urgent:ev.urgent, urgency:ev.urgency, pallet:u.cat === 'Pallet', flight:u.flight });
    });
    (M.unknownReads || []).forEach(function(r){
      var t = PRI.task('Review', { conf:r.conf }, r.min);
      out.push({ key:'uk:' + r.id, kind:'unknown', src:r, uld:null, id:r.id, conf:r.conf, cam:r.cam, zone:camZone(r.cam, r.zone), min:r.min, note:r.note,
        due:t.due, dueLabel:t.label, urgent:false, pallet:/^P/.test(r.id), near:similar(r.id) });
    });
    M.alerts.filter(function(a){ return a.type === 'Duplicate identity'; }).forEach(function(a){
      var u = byId(a.uld); if (!u) return;
      var cams = (a.body.match(/CAM-[A-Z0-9-]+/g) || ['CAM-CT-STG-07', 'CAM-APR-E-12']);
      var ev = PRI.evaluate(a.type, a.ctx, a.min, a.acked);
      out.push({ key:'dp:' + a.uld, kind:'dup', alert:a, uld:a.uld, id:a.uld, conf:91, cam:cams[0], cam2:cams[1], zone:camZone(cams[0], u.zone), zone2:camZone(cams[1], 'APR-E'), min:a.min,
        note:'Read at two places 1.6 km apart within 40 s', due:ev.breachIn, dueLabel:ev.breach, urgent:true, urgency:'Blocks allocation until resolved', pallet:u.cat === 'Pallet' });
    });
    return out.sort(function(a, b){ return (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0) || a.due - b.due || a.conf - b.conf; });
  };
  V.count = function(){ return V.items().length; };
  /* registered IDs a read could be corrected to (AI alternatives + one-character neighbours) */
  V.correctOptions = function(it){
    return it.alts.filter(function(a){ return a.known; }).map(function(a){ return [a.id, R.uldId(a.id) + ' · AI alternative ' + a.conf + '%']; })
      .concat(similar(it.id).filter(function(s){ return !it.alts.some(function(a){ return a.id === s.id; }); }).map(function(s){ return [s.id, R.uldId(s.id) + ' · similar registered ID']; }));
  };

  /* ── decisions ──────────────────────────────────────────────────────
     done(title, message) is called after the change. Plain confirmations
     need no reason; corrections, rejections and "not a ULD" do (BR-006). */
  V.decided = M.visDecided || [];     /* kept for the tab session (js/persist.js) */
  function drop(list, fn){ return (list || []).filter(function(x){ return !fn(x); }); }
  /* a confirmed read is a camera event: the unit's record moves (zone, last seen,
     source, direction) and its ULD 360° timeline shows the event, with who
     confirmed it (data/events.js reads it from the audit entry). The engine
     alone never does this — only the person's decision here.
     o: { zone, dir ('in' | 'out' | null), cam, conf, min, field, from, to, reason, note } */
  function place(u, o){
    if (!u) return '';
    var was = u.zone, dir = o.dir !== undefined ? o.dir : o.zone === 'CG-IN' ? 'in' : o.zone === 'CG-OUT' ? 'pass' : was !== o.zone ? 'in' : null;
    var k = M.camKind(o.zone, dir), at = Date.now() - (o.min || 0) * 60000;
    ULDACT.audit(u, o.field, o.from, o.to, o.reason, o.note);
    M.audit[M.audit.length - 1].cam = { at:at, cam:o.cam, conf:o.conf, zone:o.zone, from:dir === 'out' ? o.zone : was, to:dir === 'out' ? null : o.zone, dir:dir,
      type:k[0], text:k[1], flight:u.flight || null, ev:(dir ? 'CLIP-' : 'IMG-') + o.cam.slice(4) + '-' + (1000 + h(u.id + at, 9000)) };
    if (!u.zone0){ u.zone0 = was; u.seen0 = { min:u.lastSeenMin, src:u.src, conf:u.conf }; }
    if (o.zone !== was){
      u.zone = o.zone; u.dwellH = 0;
      ULDACT.audit(u, 'Location', R.zoneName(was), R.zoneName(o.zone), 'Camera read confirmed in Vision Review', o.cam + ' · ' + o.conf + '%');
      M.audit[M.audit.length - 1].tl = 0;          /* the camera event above is the timeline entry */
    }
    u.src = 'CAM'; u.conf = o.conf; u.lastSeenMin = Math.round(o.min || 0); u.lastDir = dir;
    if (u.flags.indexOf('Missing') >= 0){
      u.flags = u.flags.filter(function(f){ return f !== 'Missing'; }); if (u.ops === 'Unknown') u.ops = 'Available'; delete u.recon;
      M.alerts = drop(M.alerts, function(a){ return a.uld === u.id && a.type === 'Missing ULD'; });
    }
    M.saveSoon && M.saveSoon();
    return o.zone !== was ? ' · moved ' + R.zoneName(was) + ' → ' + R.zoneName(o.zone) : ' · location confirmed in ' + R.zoneName(o.zone);
  }
  function finish(it, what, done, t, m){ V.decided.push({ key:it.key, kind:it.kind, id:it.id, what:what, at:Date.now() }); done(t, m + ' · sent to the model as feedback.'); }
  V.decide = function(it, action, done){
    var u = it.uld ? byId(it.uld) : null, A = ULDACT;
    var removeReview = function(){ M.reviews = drop(M.reviews, function(r){ return r.uld === it.uld; }); };
    if (it.kind === 'read'){
      if (action === 'confirm'){ removeReview();
        var mv = place(u, { zone:it.zone, cam:it.cam, conf:it.conf, min:it.min, field:'Vision read', from:'AI read ' + it.conf + '%', to:'Confirmed by a person', reason:'Low-confidence read checked against the image' });
        return finish(it, 'Confirmed', done, 'Read confirmed', R.uldId(it.id) + ' · the sighting is attached to this unit as CAM ✓' + mv); }
      if (action === 'correct'){
        var opts = V.correctOptions(it);
        if (!opts.length) return;
        return UI.reason({ title:'Correct the read · ' + R.uldId(it.id), sub:'Attach this sighting to the unit that is really in the image', from:R.uldId(it.id), to:'the correct ID',
          field:{ label:'Correct ID', options:opts, value:'' }, reasons:['Character misread (O/0, I/1, 8/3…)', 'Label partly hidden', 'Two units in the frame'], confirm:'Correct read',
          onConfirm:function(reason, note, to){ removeReview(); var w = byId(to);
            var cmv = place(w, { zone:it.zone, cam:it.cam, conf:it.conf, min:it.min, field:'Vision read', from:'read as ' + R.uldId(it.id), to:'attached to ' + R.uldId(to), reason:reason, note:note });
            finish(it, 'Corrected → ' + R.uldId(to), done, 'Read corrected', R.uldId(it.id) + ' → ' + R.uldId(to) + ' · ' + reason + cmv); } });
      }
      if (action === 'scan'){ removeReview(); A.audit(u, 'Vision read', 'unreadable', 'mobile scan requested', 'Image not good enough to decide');
        return finish(it, 'Mobile scan requested', done, 'Mobile scan requested', 'A ramp agent near ' + R.zoneName(it.zone) + ' gets a scan task for this unit'); }
    }
    if ((it.kind === 'read' || it.kind === 'unknown') && action === 'notuld'){
      return UI.reason({ title:'Not a ULD · ' + R.uldId(it.id), sub:'Removes the detection; nothing is attached to any unit', from:'detection', to:'discarded',
        reasons:['Vehicle or equipment, not a ULD', 'Reflection or poster', 'Duplicate frame'], confirm:'Discard detection', danger:true,
        onConfirm:function(reason){
          if (it.kind === 'read') removeReview(); else M.unknownReads = drop(M.unknownReads, function(r){ return r.id === it.id; });
          finish(it, 'Not a ULD', done, 'Detection discarded', R.uldId(it.id) + ' · ' + reason); } });
    }
    if (it.kind === 'damage'){
      var after = function(t, m){ finish(it, action === 'confirm' ? 'Damage confirmed' : 'AI rejected', done, t, m.replace(/ · audit entry created\.| · override recorded\./, '')); };
      return action === 'confirm' ? A.confirmDamage(u, after) : A.rejectDamage(u, after);
    }
    if (it.kind === 'unknown'){
      if (action === 'register') return location.href = 'uld-register.html?read=' + it.id;
      if (action === 'existing'){
        if (!it.near.length) return done('No similar registered ID', 'Register it as a new unit, or discard it.');
        return UI.reason({ title:'It is an existing unit · ' + R.uldId(it.id), sub:'The camera misread a registered ID', from:'unknown ' + R.uldId(it.id), to:'the registered unit',
          field:{ label:'Registered unit', options:it.near.map(function(s){ return [s.id, R.uldId(s.id) + ' · ' + R.zoneName(s.zone)]; }), value:it.near[0].id },
          reasons:['One character misread', 'Label damaged'], confirm:'Attach to this unit',
          onConfirm:function(reason, note, to){ M.unknownReads = drop(M.unknownReads, function(r){ return r.id === it.id; });
            var umv = place(byId(to), { zone:it.zone, cam:it.cam, conf:it.conf, min:it.min, field:'Vision read', from:'unknown read ' + R.uldId(it.id), to:'attached to ' + R.uldId(to), reason:reason, note:note });
            finish(it, 'Attached → ' + R.uldId(to), done, 'Attached to ' + R.uldId(to), 'Unknown read ' + R.uldId(it.id) + ' · ' + reason + umv); } });
      }
    }
    if (it.kind === 'dup'){
      if (action === 'clone') return A.raiseInspection(u, function(t, m){ done(t, m + ' Duplicate stays open until the label is checked.'); });
      var right = action === 'a' ? it.cam : it.cam2, rz = action === 'a' ? it.zone : it.zone2;
      return UI.reason({ title:'Resolve duplicate · ' + R.uldId(it.id), sub:'Keep the sighting that shows this unit', from:'two sightings', to:'kept: ' + right,
        reasons:['The other sighting was an OCR misread', 'The other camera’s clock is offset', 'The other frame shows a different unit'], confirm:'Resolve',
        onConfirm:function(reason, note){
          u.flags = u.flags.filter(function(f){ return f !== 'Duplicate identity'; });
          M.alerts = drop(M.alerts, function(a){ return a === it.alert; });
          var pmv = place(u, { zone:rz, cam:right, conf:action === 'a' ? it.conf : 88, min:action === 'a' ? it.min : Math.max(0, it.min - .7), field:'Identity', from:'duplicate sighting', to:'resolved · kept ' + right, reason:reason, note:note });
          finish(it, 'Kept ' + right, done, 'Duplicate resolved', R.uldId(it.id) + ' · allocatable again · ' + reason + pmv); } });
    }
    if (it.kind === 'dir'){
      if (action === 'unknown') return A.manualMove(u, function(t, m){ removeReview(); finish(it, 'Manual move', done, t, m); });
      removeReview();
      var dmv = place(u, { zone:it.zone, dir:action, cam:it.cam, conf:it.conf, min:it.min, field:'Direction', from:'unclear', to:action === 'in' ? 'entering ' + R.zoneName(it.zone) : 'leaving ' + R.zoneName(it.zone), reason:'Checked against the frames' });
      return finish(it, action === 'in' ? 'Entering' : 'Leaving', done, 'Direction set', R.uldId(it.id) + ' · ' + (action === 'in' ? 'entering ' : 'leaving ') + R.zoneName(it.zone) + dmv);
    }
  };
  window.VIS = V;
})();
