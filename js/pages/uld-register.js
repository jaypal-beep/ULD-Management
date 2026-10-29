/* Register / Edit ULD — create one master record, once, without duplicates.
   Left: the form in five short sections. Right: the ID being built, a live
   checklist and the record that will be created; Register enables only
   when every check passes (a near-miss warning must be acknowledged).
   The form is rendered once; only the live parts update while typing.
   ?id=AKE21082EK pre-fills the ID · ?read=<id> starts from a camera read ·
   ?edit=<id> edits make & certification of an existing record. */
(function(){
  var M = window.MOCK, U = M.ulds;
  var $ = function(id){ return document.getElementById(id); };
  var P = new URLSearchParams(location.search);
  var LOCK = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>';
  var backQ = ''; try { backQ = sessionStorage.getItem('uld.listq') || ''; } catch (e){}
  var FROM = SHELL.from('uld-list.html' + (backQ ? '?' + backQ : ''), 'ULD Registry'), BACK = FROM.href;   /* where you came from */
  var ID_RE = /^([A-Z]{3})(\d{4,5})([A-Z0-9]{2})$/;
  function norm(s){ return String(s || '').toUpperCase().replace(/\s+/g, ''); }
  function esc(s){ return R.esc(s); }

  var editId = norm(P.get('edit'));
  if (editId) return editMode(U.filter(function(u){ return u.id === editId; })[0]);

  /* ── register mode ─────────────────────────────────────────────── */
  SHELL.crumb([{ t:FROM.label, k:'reg' }, 'Register ULD'], function(){ location.href = BACK; });
  var F = { type:'', serial:'', owner:'', src:'CAM', read:'', manReason:'', custodian:'', zone:'', init:'inspected', maker:'', made:'', cert:'', nearOk:false };
  (function prefill(){
    var m = ID_RE.exec(norm(P.get('id')));
    if (m){ F.type = m[1]; F.serial = m[2]; F.owner = m[3]; F.src = 'MAN'; }
    var r = norm(P.get('read')) && M.unknownReads.filter(function(x){ return x.id === norm(P.get('read')); })[0];
    if (r) useRead(r);
    else if (m && M.unknownReads.some(function(x){ return x.id === m[0]; })) useRead(M.unknownReads.filter(function(x){ return x.id === m[0]; })[0]);
  })();
  function useRead(r){
    var m = ID_RE.exec(r.id); F.src = 'CAM'; F.read = r.id; F.type = m[1]; F.serial = m[2]; F.owner = m[3]; F.zone = r.zone;
  }

  function opt(list, v, ph){ return '<option value="">' + (ph || 'Choose…') + '</option>' + list.map(function(o){ return '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); }
  function readCard(r){
    var n = String(r.note || '');
    return '<label class="rcard"><span class="rc1"><input type="radio" name="read" value="' + r.id + '"' + (F.read === r.id ? ' checked' : '') + '>' +
      '<b>' + R.uldId(r.id) + '</b><span class="chip ' + (r.conf >= 90 ? 'ok' : r.conf >= 70 ? 'p2' : 'gap') + '" title="How sure the camera is of this read">' + r.conf + '% confidence</span></span>' +
      '<span class="rc3">' + esc(n.charAt(0).toUpperCase() + n.slice(1)) + '</span>' +
      '<span class="rc2"><span class="cam">' + r.cam + '</span><span class="at">' + R.zoneName(r.zone) + ' · ' + R.ago(r.min) + '</span></span></label>';
  }


  /* one section = number · title · status; content sits on a 12-column grid */
  function step(n, title, desc, body, opt){
    return '<section class="rsec" id="st-' + n + '"><header><span class="snum" id="sn-' + n + '">' + n + '</span>' +
      '<div class="stt"><h3>' + title + '</h3>' + (desc ? '<p>' + desc + '</p>' : '') + '</div><span class="sst" id="ss-' + n + '">' + (opt ? 'Optional' : 'Required') + '</span></header>' +
      '<div class="sbody">' + body + '</div></section>';
  }
  function field(span, label, ctl, help, hid){
    return '<div class="fld s' + span + '"><span class="lbl">' + label + '</span>' + ctl + '<span class="help"' + (hid ? ' id="' + hid + '"' : '') + '>' + (help || '') + '</span></div>';
  }
  function tile(group, k, title, desc, on){
    return '<button type="button" class="otile" data-' + group + '="' + k + '" aria-pressed="' + on + '"><b>' + title + '</b><span>' + desc + '</span></button>';
  }

  $('rgf').innerHTML =
    '<div class="rg-main panel">' +
      /* the shared page header (worklist.css .ihd): back · title · one line */
      '<header class="ihd rg-ihd"><a class="iback" href="' + BACK + '" aria-label="Back to ' + esc(FROM.label) + '" title="Back to ' + esc(FROM.label) + '"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></a>' +
        '<div class="ihd-m"><div class="ihd-1"><h1 class="ihd-id">Register ULD</h1></div></div></header>' +
      step(1, 'How was the ID read?', 'Camera first — a scan or manual entry is the fallback.',
        '<div class="srcseg" role="group" aria-label="ID source">' +
          tile('src', 'CAM', 'Camera read', 'pick a read below', F.src === 'CAM') +
          tile('src', 'SCAN', 'Barcode / QR scan', 'from the mobile app', F.src === 'SCAN') +
          tile('src', 'MAN', 'Manual entry', 'reason required', F.src === 'MAN') +
        '</div><div class="srcbox" id="f-srcbox"></div>') +
      step(2, 'ULD ID', 'Type · serial · owner code. Picking a camera read fills these in.',
        '<div class="idb">' +
          '<label class="idp idp-t"><span class="lbl">Type</span><select id="f-type">' + opt(M.types.map(function(t){ return [t.code, t.code + ' · ' + t.name]; }), F.type, 'Type') + '</select></label>' +
          '<label class="idp idp-s"><span class="lbl">Serial</span><input id="f-serial" inputmode="numeric" maxlength="5" placeholder="12345" value="' + esc(F.serial) + '" autocomplete="off"></label>' +
          '<label class="idp idp-o"><span class="lbl">Owner code</span><select id="f-owner">' + opt(M.owners.map(function(o){ return [o.code, o.code + ' · ' + o.name]; }), F.owner, 'Owner') + '</select></label>' +
          '<div class="idout"><span class="lbl">The ID will be</span><div class="idprev" id="p-id2"></div><span class="help" id="h-serial">4–5 digits</span></div>' +
        '</div>' +
        '<div class="ref spec" id="f-spec" hidden></div><div id="f-dup"></div>' +
        '<p class="ownline" id="f-ownline"></p>') +
      step(3, 'Where is it now?', 'Only a unit inspected on receipt enters service as allocatable.',
        '<div class="grid">' +
          field(6, 'Zone', '<select id="f-zone">' + opt(M.zones.map(function(z){ return [z.id, z.name]; }), F.zone) + '</select>', 'where it is right now') +
          field(6, 'Held by', '<select id="f-cust">' + opt(M.handlers.map(function(h){ return [h.code, h.code + ' · ' + h.name]; }), F.custodian) + '</select>', 'the handler that has it now') +
          '<div class="fld s12"><span class="lbl">Initial state</span><div class="otiles two" role="group" aria-label="Initial state">' +
            tile('init', 'inspected', 'Inspected on receipt', 'Serviceable · Available — can be allocated', F.init === 'inspected') +
            tile('init', 'await', 'Awaiting inspection', 'Out of allocation until an inspector checks it', F.init === 'await') +
          '</div></div>' +
        '</div>') +
      '<section class="rsec opt" id="st-4"><details id="f-more"><summary><span class="snum" id="sn-4">4</span><div class="stt"><h3>Make &amp; certification</h3><p>Can be added now or later from the ULD 360°.</p></div><span class="sst" id="ss-4">Optional</span><span class="tog">+ Add</span></summary>' +
        '<div class="sbody"><div class="grid">' +
          field(4, 'Manufacturer', '<input id="f-maker" placeholder="e.g. Aerolite">', '') +
          field(4, 'Year', '<input id="f-made" inputmode="numeric" maxlength="4" placeholder="2024">', '') +
          field(4, 'Certification', '<input id="f-cert" placeholder="TSO-C90c · AER-1234">', '') +
        '</div></div></details></section>' +
    '</div>' +
    '<aside class="panel rg-side"><div class="pbody">' +
      '<span class="lbl">The new ULD</span><div class="idprev" id="p-id">— — —</div><div class="psub" id="p-sub">choose type, serial and owner</div>' +
      '<ul class="checks2" id="p-checks"></ul>' +
      '<div class="precord" id="p-rec"></div>' +
      '<div class="pacts"><button class="abtn prim big" type="button" id="b-reg" disabled>Register ULD</button><a class="abtn" href="' + BACK + '">Cancel</a></div>' +
      '<p class="pnote">Registering creates an audit entry with your name, the time and how the ID was read.</p>' +
    '</div></aside>';

  /* ── live checks ──────────────────────────────────────────────────── */
  function id(){ return F.type + F.serial + F.owner; }
  function similar(x){
    var t = x.slice(0, 3), o = x.slice(-2), s = x.slice(3, -2);
    return U.filter(function(u){
      if (u.type !== t || u.owner !== o) return false;
      var us = u.id.slice(3, -2); if (us.length !== s.length || u.id === x) return false;
      var d = 0; for (var i = 0; i < s.length; i++) if (us[i] !== s[i]) d++;
      return d === 1;
    });
  }
  function checks(){
    var x = id(), full = !!(F.type && F.owner && /^\d{4,5}$/.test(F.serial));
    var dup = full && U.filter(function(u){ return u.id === x; })[0];
    var near = full && !dup ? similar(x) : [];
    var C = [
      { k:'type', ok:!!F.type, t:F.type ? 'Type ' + F.type + ' is in the master data' : 'Choose the type' },
      { k:'serial', ok:/^\d{4,5}$/.test(F.serial), bad:!!F.serial && !/^\d{0,5}$/.test(F.serial), t:/^\d{4,5}$/.test(F.serial) ? 'Serial has 4–5 digits' : F.serial && !/^\d+$/.test(F.serial) ? 'Serial must be digits only' : 'Enter a 4–5 digit serial' },
      { k:'owner', ok:!!F.owner, t:F.owner ? 'Owner ' + F.owner + ' is known' : 'Choose the owner code' },
      { k:'dup', ok:full && !dup, bad:!!dup, t:dup ? R.uldId(x) + ' is already registered' : full ? 'Not registered yet — no duplicate' : 'Duplicate check runs once the ID is complete' },
      { k:'near', ok:!near.length || F.nearOk, warn:near.length && !F.nearOk, t:near.length ? (F.nearOk ? 'Near miss checked: a different unit' : 'Similar ID exists — confirm it is a different unit') : 'No similar ID in the registry' },
      { k:'src', ok:F.src === 'CAM' ? !!F.read : F.src === 'MAN' ? !!F.manReason : true, t:F.src === 'CAM' ? (F.read ? 'ID taken from a camera read' : 'Pick the camera read') : F.src === 'MAN' ? (F.manReason ? 'Manual entry, reason given' : 'Give a reason for manual entry') : 'ID scanned from the barcode / QR label' },
      { k:'where', ok:!!F.custodian && !!F.zone, t:F.custodian && F.zone ? 'Held by ' + F.custodian + ' in ' + R.zoneName(F.zone) : 'Choose who holds it and where' }
    ];
    return { C:C, x:x, full:full, dup:dup, near:near, ok:C.every(function(c){ return c.ok; }) };
  }

  function update(){
    var K = checks(), t = M.typeById[F.type], spec = M.typeSpec[F.type] || {}, own = M.ownerById[F.owner];
    /* preview */
    $('p-id').innerHTML = (F.type || '<i>TTT</i>') + ' ' + (F.serial || '<i>NNNNN</i>') + ' ' + (F.owner || '<i>OO</i>');
    $('p-id').className = 'idprev' + (K.dup ? ' bad' : K.full ? ' ok' : '');
    $('p-id2').innerHTML = $('p-id').innerHTML; $('p-id2').className = $('p-id').className;
    $('p-sub').textContent = t ? t.name + ' · ' + t.cat + (own ? ' · ' + own.name : '') : 'choose type, serial and owner';
    $('p-checks').innerHTML = K.C.map(function(c){
      var st = c.bad ? 'bad' : c.warn ? 'warn' : c.ok ? 'ok' : 'todo';
      return '<li class="' + st + '"><i>' + ({ ok:'✓', bad:'✕', warn:'!', todo:'' })[st] + '</i>' + esc(c.t) + '</li>';
    }).join('');
    /* auto-filled specs from the type */
    $('f-spec').innerHTML = t ? [['Category', t.cat], ['Contour', spec.contour], ['Base', spec.base], ['Height', spec.h], ['Tare', spec.tare + ' kg'], ['Max gross', R.num(spec.mgw) + ' kg']]
      .map(function(x){ return '<div class="c"><span class="k">' + x[0] + '</span><span class="v">' + esc(x[1]) + '</span></div>'; }).join('') : '';
    $('f-spec').hidden = !t;
    /* inline messages */
    var sOk = !F.serial || /^\d{4,5}$/.test(F.serial);
    $('h-serial').textContent = !F.serial ? '4–5 digits' : !/^\d+$/.test(F.serial) ? 'Digits only — check for O/0, I/1, B/8, S/5' : sOk ? 'Valid serial' : '4–5 digits';
    $('h-serial').className = 'help' + (F.serial && !/^\d+$/.test(F.serial) ? ' err' : /^\d{4,5}$/.test(F.serial) ? ' good' : '');
    $('f-serial').classList.toggle('err', !!F.serial && !/^\d+$/.test(F.serial));
    /* duplicate (blocking) or near miss (acknowledge) */
    var dupBox = '';
    if (K.dup) dupBox = '<div class="dupcard bad"><b>' + R.uldId(K.x) + ' is already registered</b><span>A ULD can have only one active record. Open it instead of creating a second one.</span>' +
      '<a class="abtn prim" href="uld-detail.html?id=' + K.x + '">Open its ULD 360° →</a></div>';
    else if (K.near.length) dupBox = '<div class="dupcard warn"><b>Similar ID already registered</b><span>' + K.near.map(function(u){ return R.uldLink(u.id) + ' · ' + R.zoneName(u.zone); }).join('<br>') +
      '<br>Cameras and people often mix up one character. Check the label before registering.</span>' +
      '<label class="ack"><input type="checkbox" id="f-nearok"' + (F.nearOk ? ' checked' : '') + '> I checked the label: this is a different unit</label></div>';
    /* rebuild only when the content changes, so a tick on the checkbox is never lost */
    var dupKey = (K.dup ? 'D' : '') + K.near.map(function(u){ return u.id; }).join(',') + '|' + K.x;
    if ($('f-dup').dataset.k !== dupKey){ $('f-dup').innerHTML = dupBox; $('f-dup').dataset.k = dupKey; }
    /* evidence */
    var box = '';
    if (F.src === 'CAM') box = M.unknownReads.length ? '<p class="note">Cameras read these IDs, but they are not in the registry. Pick the one for this unit:</p><div class="reads">' + M.unknownReads.map(readCard).join('') + '</div>'
      : '<p class="note">No unregistered camera reads right now. Use a scan or manual entry.</p>';
    else if (F.src === 'SCAN') box = '<p class="note">The ID comes from the barcode / QR label scanned with the mobile app. A photo of the markings can be added on the ULD 360° later.</p>';
    else box = '<label class="fld"><span class="lbl">Reason for manual entry <i>required</i></span><select id="f-manr">' +
      opt([['Label damaged — not machine-readable', 'Label damaged — not machine-readable'], ['No camera coverage at receipt', 'No camera coverage at receipt'], ['Scanner unavailable', 'Scanner unavailable'], ['Registering from owner documents', 'Registering from owner documents']], F.manReason) + '</select></label>';
    if ($('f-srcbox').dataset.src !== F.src + F.read){ $('f-srcbox').innerHTML = box; $('f-srcbox').dataset.src = F.src + F.read; }
    /* owner / operator */
    $('f-ownline').innerHTML = own ? '<b>Owner and operator:</b> ' + own.code + ' · ' + esc(own.name) + ' <span>— from the owner code in the ID; the operator changes when a flight assigns it</span>' : '';
    /* each step shows where it stands: done · needs a fix · required · optional */
    var C = {}; K.C.forEach(function(c){ C[c.k] = c; });
    var serialBad = F.serial && !/^\d+$/.test(F.serial);
    [
      [1, C.src.ok ? 'ok' : ''],
      [2, K.dup || serialBad ? 'bad' : C.type.ok && C.serial.ok && C.owner.ok && C.dup.ok && C.near.ok ? 'ok' : C.near.warn ? 'warn' : ''],
      [3, F.custodian && F.zone ? 'ok' : ''],
      [4, F.maker || F.made || F.cert ? 'ok' : 'opt']
    ].forEach(function(x){
      var n = x[0], st = x[1];
      $('sn-' + n).className = 'snum ' + st; $('sn-' + n).textContent = st === 'ok' ? '✓' : st === 'bad' ? '!' : n;
      $('ss-' + n).className = 'sst ' + st;
      $('ss-' + n).textContent = ({ ok:'Done', bad:'Needs a fix', warn:'Check the warning', opt:'Optional', '':'Required' })[st];
      $('st-' + n).className = 'rsec ' + st + (n === 4 ? ' opt' : '');
    });
    /* the record that will be created */
    $('p-rec').innerHTML = K.full ? '<span class="lbl">Will be created as</span><div class="prs">' +
      R.serv('Serviceable') + R.sb(F.init === 'inspected' ? 'Available' : 'Empty', F.init === 'inspected' ? 'ok' : 'idle') +
      (F.init === 'await' ? R.sb('Awaiting inspection', 'p2') : '') + '</div>' +
      '<div class="pmeta">' + (F.zone ? R.zoneName(F.zone) : 'zone —') + ' · held by ' + (F.custodian || '—') + ' · source ' + ({ CAM:'camera', SCAN:'label scan', MAN:'manual' })[F.src] + '</div>' : '';
    $('b-reg').disabled = !K.ok;
    $('b-reg').textContent = K.full ? 'Register ' + R.uldId(K.x) : 'Register ULD';
  }

  /* ── events ──────────────────────────────────────────────────────── */
  var form = $('rgf');
  form.addEventListener('input', function(e){
    var el = e.target;
    if (el.id === 'f-serial'){ F.serial = el.value.toUpperCase().replace(/\s+/g, ''); F.nearOk = false; }
    if (el.id === 'f-maker') F.maker = el.value; if (el.id === 'f-made') F.made = el.value; if (el.id === 'f-cert') F.cert = el.value;
    update();
  });
  form.addEventListener('change', function(e){
    var el = e.target;
    if (el.id === 'f-type'){ F.type = el.value; F.nearOk = false; }
    if (el.id === 'f-owner'){ F.owner = el.value; F.nearOk = false; }
    if (el.id === 'f-cust') F.custodian = el.value;
    if (el.id === 'f-zone') F.zone = el.value;
    if (el.id === 'f-manr') F.manReason = el.value;
    if (el.id === 'f-nearok') F.nearOk = el.checked;
    if (el.name === 'read'){
      useRead(M.unknownReads.filter(function(r){ return r.id === el.value; })[0]);
      $('f-type').value = F.type; $('f-serial').value = F.serial; $('f-owner').value = F.owner; $('f-zone').value = F.zone; F.nearOk = false;
    }
    update();
  });
  form.addEventListener('click', function(e){
    var b = e.target.closest('[data-src],[data-init]'); if (!b) return;
    if (b.dataset.src){ F.src = b.dataset.src; if (F.src !== 'CAM') F.read = ''; }
    if (b.dataset.init) F.init = b.dataset.init;
    Array.prototype.forEach.call(b.parentNode.children, function(x){ x.setAttribute('aria-pressed', String(x === b)); });
    update();
  });
  $('b-reg').addEventListener('click', function(){
    var K = checks(); if (!K.ok) return;
    var t = M.typeById[F.type], r = F.read && M.unknownReads.filter(function(x){ return x.id === F.read; })[0];
    var srcTxt = F.src === 'CAM' ? 'camera read ' + (r ? r.cam + ' · ' + r.conf + '%' : '') : F.src === 'SCAN' ? 'barcode / QR label scan' : 'manual entry — ' + F.manReason;
    var u = { id:K.x, type:F.type, cat:t.cat, owner:F.owner, operator:F.owner, custodian:F.custodian,
      serv:'Serviceable', ops:F.init === 'inspected' ? 'Available' : 'Empty', maint:F.init === 'inspected' ? 'None' : 'Awaiting inspection', zone:F.zone,
      lastSeenMin:0, src:F.src === 'CAM' ? 'CAM' : F.src === 'SCAN' ? 'MOB' : 'MAN', conf:r ? r.conf : null, cam:r ? r.cam : null, dwellH:0, flags:[],
      created:true, createdAt:Date.now(), idSource:srcTxt,
      master:{ maker:F.maker || '—', made:F.made || '—', cert:F.cert || '—', lastInspDays:F.init === 'inspected' ? 0 : null, nextInspDays:365 },
      regAudit:{ who:SESSION.user, field:'Registered', from:'—', to:'ULD record', reason:'New registration · ' + srcTxt, note:F.init === 'inspected' ? 'inspected on receipt' : 'awaiting inspection' } };
    U.push(u);
    try { var C = JSON.parse(sessionStorage.getItem('uld.created') || '[]'); C.push(u); sessionStorage.setItem('uld.created', JSON.stringify(C)); } catch (e){}
    if (r) M.unknownReads = M.unknownReads.filter(function(x){ return x !== r; });
    UI.toast('ULD registered', R.uldId(u.id) + ' · audit entry created · opening its ULD 360°…');
    setTimeout(function(){ location.href = 'uld-detail.html?id=' + u.id; }, 900);
  });
  update();
  $(F.type ? 'f-zone' : 'f-type').focus();

  /* ── edit mode: make & certification only; identity is locked ───── */
  function editMode(u){
    SHELL.crumb([{ t:'ULD Registry', k:'reg' }, u ? { t:R.uldId(u.id), k:'360' } : 'Not found', 'Edit master details'], function(k){ location.href = k === '360' ? 'uld-detail.html?id=' + u.id : BACK; });
    if (!u){ $('rgf').innerHTML = '<section class="panel rg-form"><div class="pbody"><p class="note">This ULD is not in the registry.</p><a class="abtn" href="' + BACK + '">← Registry</a></div></section>'; return; }
    var m = M.uldMaster(u), spec = m.spec || {};
    $('rgf').className = 'rgf edit'; $('rgf').innerHTML = '<section class="panel rg-form"><header class="ihd rg-ihd"><a class="iback" href="uld-detail.html?id=' + u.id + '" aria-label="Back to ' + R.uldId(u.id) + '" title="Back to ' + R.uldId(u.id) + '"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></a>' +
        '<div class="ihd-m"><div class="ihd-1"><h1 class="ihd-id">Edit master details</h1><span class="vtag mono">' + R.uldId(u.id) + '</span></div><div class="ihd-2">Make, serial, certification and owner details — the ID itself can’t change</div></div></header><div class="pbody">' +
      '<h3 class="sec">Identity</h3><div class="lockedid">' + LOCK + '<b>' + R.uldId(u.id) + '</b><span>The ID is the identity and can’t be edited. If it was registered wrong, register the correct ID and request retirement of this record.</span></div>' +
      '<div class="ref spec">' + [['Type', u.type + ' · ' + u.cat], ['Contour', spec.contour], ['Base', spec.base], ['Tare', spec.tare + ' kg'], ['Max gross', R.num(spec.mgw) + ' kg']]
        .map(function(x){ return '<div class="c"><span class="k">' + x[0] + '</span><span class="v">' + esc(x[1]) + '</span></div>'; }).join('') + '</div>' +
      '<h3 class="sec">Make &amp; certification</h3><div class="grid">' +
        '<label class="fld s4"><span class="lbl">Manufacturer</span><input id="e-maker" value="' + esc(m.maker) + '"></label>' +
        '<label class="fld s4"><span class="lbl">Year</span><input id="e-made" inputmode="numeric" maxlength="4" value="' + esc(m.made) + '"></label>' +
        '<label class="fld s4"><span class="lbl">Certification</span><input id="e-cert" value="' + esc(m.cert) + '"></label></div>' +
      '<h3 class="sec">Changed elsewhere</h3><p class="note">Owner, custody, location and serviceability change through audited actions on the ULD 360° (Transfer custody, Record manual move, inspections) — not on this form.</p>' +
      '<div class="acts"><button class="abtn prim" type="button" id="e-save">Save changes…</button><a class="abtn" href="uld-detail.html?id=' + u.id + '">Cancel</a></div>' +
      '</div></section>';
    $('e-save').onclick = function(){
      var nv = { maker:$('e-maker').value.trim(), made:$('e-made').value.trim(), cert:$('e-cert').value.trim() };
      var ch = ['maker', 'made', 'cert'].filter(function(k){ return String(nv[k]) !== String(m[k]); });
      if (!ch.length) return UI.toast('Nothing changed', 'Edit a field first.');
      UI.reason({ title:'Save master details · ' + R.uldId(u.id), sub:ch.length + ' field' + (ch.length > 1 ? 's' : '') + ' changed',
        from:ch.map(function(k){ return m[k]; }).join(' · '), to:ch.map(function(k){ return nv[k]; }).join(' · '),
        reasons:['Correct a data-entry error', 'Certificate renewed', 'Manufacturer record received'], confirm:'Save changes',
        onConfirm:function(reason, note){
          u.master = Object.assign({}, m, nv);
          M.audit.push({ uld:u.id, at:Date.now(), who:SESSION.user, field:'Master details', from:ch.map(function(k){ return m[k]; }).join(' · '), to:ch.map(function(k){ return nv[k]; }).join(' · '), reason:reason, note:note });
          m = M.uldMaster(u);
          UI.toast('Master details saved', R.uldId(u.id) + ' · ' + reason + ' · audit entry created.');
        } });
    };
  }
})();
