/* Role Management — what each role may see and do. Laid out like the ULD
   Registry: tabs with counts (All roles · Operations · Inspection & repair ·
   Partners · Read-only · Duty conflicts), search + a "Can do" dropdown, and
   two views of the same thing: a list of roles, or the matrix (permissions ×
   roles) to compare them. Clicking a role docks it on the right, where its
   permissions are edited in place (None · View · Do); nothing changes until
   Save, which asks for a reason and says how many people it affects.
   Duty conflicts (the same role can raise and approve the same thing) are
   flagged on the role and in their own tab. Changes go to MOCK.roleLog. */
(function(){
  var M = window.MOCK, $ = function(id){ return document.getElementById(id); };
  var P = new URLSearchParams(location.search);
  var ST = { k:'all', perm:'', q:'', sel:null, view:P.get('view') === 'matrix' ? 'matrix' : 'list', mode:'view' };
  var NOW = Date.now(), MIN = 60000, ME = 'Master Admin';
  var DRAFT = null;   /* { id, grants } while editing */

  var CK = { 'master-admin':'damage', 'uld-controller':'review', 'cv-ops':'ai', 'cargo-ops':'loc', 'baggage-ops':'dir', 'ramp':'per', 'inspector':'insp',
    'workshop':'approval', 'owner':'custody', 'supervisor':'dup', 'apoc':'cam', 'auditor':'other' };
  var KIND = { admin:'Administration', ops:'Operations', maint:'Inspection & repair', partner:'Partner', read:'Read-only', custom:'Custom' };
  var TABS = [['all', 'All roles'], ['ops', 'Operations'], ['maint', 'Inspection & repair'], ['partner', 'Partners'], ['read', 'Read-only'], ['conflict', 'Duty conflicts', 'p1']];
  var LV = ['None', 'View', 'Do'];
  var PERM = {}; M.permList.forEach(function(p){ PERM[p.k] = p; });

  /* separation of duties: one role shouldn't both raise and approve the same thing */
  var SOD = [
    ['wo', 'aprepair', 'can open a repair and approve its cost'],
    ['audit', 'apadj', 'can count a zone and approve its own adjustment'],
    ['override', 'apover', 'can override damage and approve the override'],
    ['unserv', 'apwrite', 'can condemn a unit and approve its write-off']
  ];
  function grants(r){ return DRAFT && DRAFT.id === r.id ? DRAFT.grants : r.grants; }
  function lv(r, k){ return grants(r)[k] || 0; }
  function conflicts(r, g){ g = g || r.grants; if (r.locked) return [];
    var c = SOD.filter(function(s){ return g[s[0]] === 2 && g[s[1]] === 2; }).map(function(s){ return s[2]; });
    if (g.users === 2) c.push('can give people — themselves included — more access');
    return c; }
  function people(r){ return (M.users || []).filter(function(u){ return u.role === r.name && u.status !== 'Deactivated'; }); }
  function nDo(r, g){ g = g || r.grants; return M.permList.filter(function(p){ return g[p.k] === 2; }).length; }
  function nSee(r, g){ g = g || r.grants; return M.permList.filter(function(p){ return g[p.k] >= 1; }).length; }
  function inTab(r, k){ return k === 'all' || (k === 'conflict' ? conflicts(r).length > 0 : k === 'ops' ? r.kind === 'ops' || r.kind === 'admin' : r.kind === k); }
  /* search ignores case and spaces and also finds the kind ("partner", "read-only") */
  function pool(noPerm, noTab){
    var q = ST.q.replace(/\s+/g, '').toLowerCase();
    return M.roleDefs.filter(function(r){ return (noTab || inTab(r, ST.k)) && (noPerm || !ST.perm || r.grants[ST.perm] === 2) && (!q || (r.name + r.does + KIND[r.kind]).replace(/\s+/g, '').toLowerCase().indexOf(q) >= 0); });
  }
  function list(){ return pool(); }
  function roleBy(id){ return M.roleDefs.filter(function(r){ return r.id === id; })[0]; }

  /* ── render ─────────────────────────────────────────────────────── */
  function render(){
    if (!TABS.some(function(t){ return t[0] === ST.k; })) ST.k = 'all';
    if (ST.perm && !PERM[ST.perm]) ST.perm = '';
    var Rs = M.roleDefs, L = list(), B = pool(false, true), Pq = pool(true);   /* counts follow the other filters and the search, like the ULD Registry */
    /* a role that drops out of the list closes — unless it has unsaved changes */
    if (ST.sel && ST.mode === 'view' && !(DRAFT && DRAFT.id === ST.sel) && !L.some(function(r){ return r.id === ST.sel; })) ST.sel = null;
    var tab = function(t){ var on = ST.k === t[0], n = B.filter(function(r){ return inTab(r, t[0]); }).length;
      return '<button type="button" role="tab" class="rtab' + (on ? ' on' : '') + (t[2] && n ? ' ' + t[2] : '') + '" data-k="' + t[0] + '" aria-selected="' + on + '">' + t[1] + '<span class="n">' + n + '</span></button>'; };
    var pc = function(k){ return Pq.filter(function(r){ return r.grants[k] === 2; }).length; };
    var nc = Rs.filter(function(r){ return conflicts(r).length; }).length, np = (M.users || []).filter(function(u){ return u.status !== 'Deactivated'; }).length;
    $('ov').innerHTML = '<header><h2 id="h-ov">Role Management</h2><span class="hint">' + Rs.length + ' roles · ' + M.permList.length + ' permissions · ' + np + ' people' + (nc ? ' · <b class="p1">' + nc + ' with a duty conflict</b>' : '') + '</span><span class="sp"></span>' +
        '<span class="seg sm" role="group" aria-label="View">' + [['list', 'Roles'], ['matrix', 'Compare all']].map(function(v){ return '<button type="button" class="fbtn" data-v="' + v[0] + '" aria-pressed="' + (ST.view === v[0]) + '">' + v[1] + '</button>'; }).join('') + '</span>' +
        '<button type="button" class="abtn prim" data-x="new">+ New role</button></header>' +
      '<div class="pbody reg-body">' +
        '<div class="rtabs" role="tablist" aria-label="Kind of role">' + TABS.map(tab).join('') + '</div>' +
        '<div class="rbar">' +
          '<label class="bigsearch" title="Search roles by name or purpose"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>' +
            '<input id="ro-q" type="search" placeholder="Search roles by name or purpose" autocomplete="off" aria-label="Search roles" value="' + R.esc(ST.q) + '"></label>' +
          '<div class="rfil"><label class="rf' + (ST.perm ? ' on' : '') + '"><span class="sr">Can do</span><select id="ro-perm" aria-label="Can do"><option value="">Can do: anything</option>' +
            M.permGroups.map(function(g){ return '<optgroup label="' + g.label + '">' + g.perms.map(function(p){ return '<option value="' + p[0] + '"' + (ST.perm === p[0] ? ' selected' : '') + '>' + R.esc(p[1]) + ' (' + pc(p[0]) + ')</option>'; }).join('') + '</optgroup>'; }).join('') + '</select></label>' +
            (ST.perm || ST.q || ST.k !== 'all' ? '<button class="rclear" type="button" data-x="clear">Clear all</button>' : '') + '</div></div>' +
        '<div class="tblwrap" id="tblwrap">' + (ST.view === 'matrix' ? matrix(L) : table(L)) + '</div>' +
        '<div class="pager" id="ro-pager"><span>' + L.length + ' role' + (L.length === 1 ? '' : 's') + (ST.view === 'matrix' ? ' · ● can do · ◐ can see · click a role to edit it' : ' · click a role to see and edit its permissions') + '</span></div>' +
      '</div>';
    panel();
  }
  function bar(r){ var d = nDo(r), s = nSee(r) - d, n = M.permList.length;
    return '<span class="pbar" title="' + d + ' can do · ' + s + ' can see only · ' + (n - d - s) + ' hidden"><i class="d" style="width:' + (d / n * 100) + '%"></i><i class="s" style="width:' + (s / n * 100) + '%"></i></span>'; }
  function table(L){
    if (!L.length) return '<div class="nores"><h3>No role matches</h3><p>Try another word, or clear the filters.</p><button class="abtn" type="button" data-x="clear">Clear all filters</button></div>';
    return '<table class="tbl reg-tbl ro-tbl"><thead><tr><th>Role</th><th>What it’s for</th><th class="r">People</th><th>Permissions</th><th>Approves</th><th>Last changed</th></tr></thead><tbody>' +
      L.map(function(r){
        var c = conflicts(r), pp = people(r), ap = M.permList.filter(function(p){ return p.appr && r.grants[p.k] === 2; });
        return '<tr data-r="' + r.id + '"' + (r.id === ST.sel ? ' class="sel"' : '') + '>' +
          '<td><span class="vtag cchip c-' + (CK[r.id] || 'other') + '">' + R.esc(r.name) + '</span><span class="sub">' + KIND[r.kind] + (r.locked ? ' · fixed' : r.builtin ? '' : ' · custom') + '</span></td>' +
          '<td class="lr">' + R.esc(r.does) + (c.length ? '<span class="sub"><b class="p1">! Duty conflict</b> — ' + R.esc(c[0]) + '</span>' : '') + '</td>' +
          '<td class="r m">' + pp.length + '</td>' +
          '<td>' + bar(r) + '<span class="sub">' + nDo(r) + ' do · ' + (nSee(r) - nDo(r)) + ' see</span></td>' +
          '<td>' + (r.locked ? 'Everything' : ap.length ? ap.map(function(p){ return R.esc(p.label.replace(/^Approve\s+/, '').replace(/ over the cost limit/, '')); }).join(', ') : '<span class="mute">—</span>') + '</td>' +
          '<td>' + R.ago((NOW - r.changed.at) / MIN) + '<span class="sub">' + R.esc(r.changed.by) + '</span></td></tr>';
      }).join('') + '</tbody></table>';
  }
  function matrix(L){
    if (!L.length) return table(L);
    var dot = function(v){ return v === 2 ? '<i class="mx d" title="Can do">●</i>' : v === 1 ? '<i class="mx s" title="Can see">◐</i>' : '<i class="mx n" title="Hidden">·</i>'; };
    return '<table class="tbl ro-mx"><thead><tr><th class="pl">Permission</th>' + L.map(function(r){
        return '<th data-r="' + r.id + '" class="rh' + (r.id === ST.sel ? ' sel' : '') + '" title="' + R.esc(r.name) + '"><span class="vtag cchip c-' + (CK[r.id] || 'other') + '">' + R.esc(r.name.split(' /')[0]) + '</span></th>'; }).join('') + '</tr></thead><tbody>' +
      M.permGroups.map(function(g){
        return '<tr class="mg"><td colspan="' + (L.length + 1) + '">' + g.label + '</td></tr>' + g.perms.map(function(p){
          return '<tr' + (ST.perm === p[0] ? ' class="hl"' : '') + '><td class="pl">' + R.esc(p[1]) + '</td>' + L.map(function(r){ return '<td data-r="' + r.id + '" data-p="' + p[0] + '" class="mc' + (r.id === ST.sel ? ' sel' : '') + '">' + dot(lv(r, p[0])) + '</td>'; }).join('') + '</tr>'; }).join('');
      }).join('') + '</tbody></table>';
  }

  /* ── the docked role: permissions edited in place ──────────────── */
  var X = '<button class="xbtn" type="button" data-x="close" aria-label="Close" title="Close · Esc"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6L6 18M6 6l12 12"/></svg></button>';
  function changes(r){
    if (!DRAFT || DRAFT.id !== r.id) return [];
    return M.permList.filter(function(p){ return (r.grants[p.k] || 0) !== (DRAFT.grants[p.k] || 0); }).map(function(p){ return [p, r.grants[p.k] || 0, DRAFT.grants[p.k] || 0]; });
  }
  function lvName(p, v){ return p.appr ? (v ? 'Yes' : 'No') : LV[v]; }
  function panel(){
    var box = $('ro-det');
    var open = ST.mode === 'new' || !!(ST.sel && roleBy(ST.sel));
    $('roreg').classList.toggle('with-insp', open); box.hidden = !open;
    if (!open){ box.innerHTML = ''; return; }
    if (ST.mode === 'new') return newForm();
    var r = roleBy(ST.sel), g = grants(r), ch = changes(r), c = conflicts(r, g), pp = people(r);
    var st = c.length ? 'no' : ch.length ? 'busy' : 'ok';
    var sc = box.querySelector('.ibody') ? box.querySelector('.ibody').scrollTop : 0;
    box.innerHTML = '<header class="ih v-' + st + '"><div><div class="iid">' + R.esc(r.name) + '</div><div class="isub">' + KIND[r.kind] + ' · ' + pp.length + ' ' + (pp.length === 1 ? 'person' : 'people') + '</div></div>' + X + '</header>' +
      '<div class="ibody">' +
        '<p class="rdoes">' + R.esc(r.does) + '</p>' +
        (r.locked ? '<div class="iverdict ok"><i class="vi">✓</i><div><b>Everything — fixed</b><span>Master Admin can’t be edited, so there is always someone who can fix access.</span></div></div>' :
          '<div class="iverdict ' + st + '"><i class="vi">' + (c.length ? '!' : ch.length ? '…' : '✓') + '</i><div><b>' + (c.length ? 'Duty conflict' + (c.length > 1 ? 's · ' + c.length : '') : ch.length ? ch.length + ' unsaved change' + (ch.length > 1 ? 's' : '') : 'No duty conflicts') + '</b><span>' +
            (c.length ? R.esc('This role ' + c.join('; ')) + '. Give the approval to another role, or accept it with a reason.' : nDo(r, g) + ' can do · ' + (nSee(r, g) - nDo(r, g)) + ' see only · ' + (M.permList.length - nSee(r, g)) + ' hidden') + '</span></div></div>') +
        M.permGroups.map(function(gr){
          return '<section class="isec"><h4>' + gr.label + '</h4>' + gr.perms.map(function(p0){
            var p = PERM[p0[0]], v = g[p.k] || 0, was = r.grants[p.k] || 0, opts = p.appr ? [[0, 'No'], [2, 'Yes']] : [[0, 'None'], [1, 'View'], [2, 'Do']];
            return '<div class="prow' + (v !== was ? ' chg' : '') + (ST.focus === p.k ? ' focus' : '') + '" data-pk="' + p.k + '"><span class="pn">' + R.esc(p.label) + (v !== was ? '<i>was ' + lvName(p, was) + '</i>' : '') + '</span>' +
              '<span class="seg sm" role="group" aria-label="' + R.esc(p.label) + '">' + opts.map(function(o){ return '<button type="button" class="fbtn lv' + o[0] + '" data-lv="' + o[0] + '" aria-pressed="' + (v === o[0]) + '"' + (r.locked ? ' disabled' : '') + '>' + o[1] + '</button>'; }).join('') + '</span></div>'; }).join('') + '</section>';
        }).join('') +
        '<section class="isec"><h4>People with this role</h4>' + (pp.length ? '<ul class="rppl">' + pp.slice(0, 8).map(function(u){ return '<li><a href="users.html?id=' + u.id + '">' + R.esc(u.name) + '</a><span>' + R.esc(M.orgName ? M.orgName(u.org) : u.org) + '</span></li>'; }).join('') + '</ul>' + (pp.length > 8 ? '<p class="mute">+ ' + (pp.length - 8) + ' more</p>' : '') : '<p class="mute">Nobody has this role yet.</p>') + '</section>' +
      '</div>' +
      '<div class="iacts">' + (ch.length ?
          '<button class="abtn prim" type="button" data-a="save">Save ' + ch.length + ' change' + (ch.length > 1 ? 's' : '') + (pp.length ? ' · affects ' + pp.length + ' ' + (pp.length === 1 ? 'person' : 'people') : '') + '</button><div class="irow"><button class="abtn" type="button" data-a="discard">Discard</button></div>' :
          '<a class="abtn prim" href="users.html?role=' + encodeURIComponent(r.name) + '">People with this role →</a><div class="irow">' +
            '<button class="abtn" type="button" data-a="copy">Duplicate as a new role</button>' + (!r.builtin && !pp.length ? '<button class="abtn danger" type="button" data-a="del">Delete role</button>' : '') + '</div>') + '</div>';
    var b = box.querySelector('.ibody'); if (b) b.scrollTop = sc;
    if (ST.focus){ var f = box.querySelector('.prow.focus'); if (f) f.scrollIntoView({ block:'center' }); ST.focus = null; }
  }

  /* a new role starts as a copy of an existing one */
  var NF = null;
  function newForm(){
    var box = $('ro-det'), pr = NF.tried ? (NF.name.trim().length < 3 ? 'Give the role a name' : M.roleDefs.some(function(r){ return r.name.toLowerCase() === NF.name.trim().toLowerCase(); }) ? 'A role with this name already exists' : '') : '';
    box.innerHTML = '<header class="ih v-busy"><div><div class="iid">New role</div><div class="isub">Starts as a copy — then change what it can do</div></div>' + X + '</header>' +
      '<div class="ibody ufrm"><section class="isec">' +
        '<label class="fld"><span class="lbl">Name</span><input id="n-name" type="text" autocomplete="off" placeholder="e.g. Night shift lead" value="' + R.esc(NF.name) + '">' + (pr ? '<span class="ferr">' + pr + '</span>' : '') + '</label>' +
        '<label class="fld"><span class="lbl">What it’s for</span><input id="n-does" type="text" autocomplete="off" placeholder="One line people will see when they pick it" value="' + R.esc(NF.does) + '"></label>' +
        '<label class="fld"><span class="lbl">Start from</span><select id="n-from">' + M.roleDefs.filter(function(r){ return !r.locked; }).map(function(r){ return '<option value="' + r.id + '"' + (NF.from === r.id ? ' selected' : '') + '>' + R.esc(r.name) + ' · ' + nDo(r) + ' do</option>'; }).join('') + '</select></label>' +
        '<p class="fhint">You can change every permission on the next step. Nothing is given to anyone until you assign the role in User Management.</p>' +
      '</section></div>' +
      '<div class="iacts"><div class="irow"><button class="abtn" type="button" data-a="ncancel">Cancel</button><button class="abtn prim" type="button" data-a="ncreate">Create role</button></div></div>';
  }
  function create(){
    NF.tried = true; var nm = NF.name.trim();
    if (nm.length < 3 || M.roleDefs.some(function(r){ return r.name.toLowerCase() === nm.toLowerCase(); })) return newForm();
    var src = roleBy(NF.from), id = 'custom-' + Date.now().toString(36);
    var r = { id:id, name:nm, does:NF.does.trim() || 'Copy of ' + src.name, kind:'custom', grants:JSON.parse(JSON.stringify(src.grants)), locked:false, builtin:false, changed:{ at:Date.now(), by:ME } };
    M.roleDefs.push(r); CK[id] = 'other';
    log(r, 'Role created', '—', 'Copy of ' + src.name, 'New role');
    UI.toast('Role created', nm + ' · copied from ' + src.name);
    NF = null; ST.mode = 'view'; ST.sel = id; ST.k = 'all'; render();
  }
  function log(r, what, from, to, reason, note){
    (M.roleLog = M.roleLog || []).push({ at:Date.now(), who:ME, role:r.id, name:r.name, what:what, from:from, to:to, reason:reason, note:note || '' });
    r.changed = { at:Date.now(), by:ME };
    M.saveSoon && M.saveSoon();
  }
  function save(){
    var r = roleBy(ST.sel), ch = changes(r), pp = people(r), c = conflicts(r, DRAFT.grants), c0 = conflicts(r);
    var newC = c.filter(function(x){ return c0.indexOf(x) < 0; });
    UI.reason({ title:'Change what ' + r.name + ' can do', danger:newC.length > 0,
      sub:ch.length + ' permission' + (ch.length > 1 ? 's' : '') + ' · affects ' + pp.length + ' ' + (pp.length === 1 ? 'person' : 'people') + (newC.length ? ' · <b>adds a duty conflict</b>' : ''),
      from:ch.map(function(x){ return R.esc(x[0].label + ': ' + lvName(x[0], x[1])); }).join('<br>'), to:ch.map(function(x){ return R.esc(x[0].label + ': ' + lvName(x[0], x[2])); }).join('<br>'),
      reasons:newC.length ? ['Small team — no one else can approve', 'Temporary cover, to be reviewed', 'Agreed with the station manager'] : ['New duties', 'Least access needed', 'Correction', 'Agreed with the station manager'],
      confirm:'Save changes',
      onConfirm:function(reason, note){
        ch.forEach(function(x){ log(r, 'Permission changed', x[0].label + ': ' + lvName(x[0], x[1]).toLowerCase(), x[0].label + ': ' + lvName(x[0], x[2]).toLowerCase(), reason, note); });
        r.grants = DRAFT.grants; DRAFT = null;
        UI.toast('Role updated', r.name + ' · ' + ch.length + ' change' + (ch.length > 1 ? 's' : '') + ' · ' + pp.length + ' people see it at their next page load');
        render();
      } });
  }
  function select(id, focus){
    if (DRAFT && DRAFT.id !== id && changes(roleBy(DRAFT.id)).length){
      UI.toast('Unsaved changes', 'Save or discard the changes to ' + roleBy(DRAFT.id).name + ' first'); return;
    }
    if (!DRAFT || DRAFT.id !== id) DRAFT = null;
    ST.sel = id; ST.mode = 'view'; ST.focus = focus || null; NF = null;
    $('tblwrap').querySelectorAll('.sel').forEach(function(x){ x.classList.remove('sel'); });
    if (id) $('tblwrap').querySelectorAll('[data-r="' + id + '"]').forEach(function(x){ if (x.tagName === 'TR' || x.tagName === 'TH' || x.tagName === 'TD') x.classList.add('sel'); });
    var tr = id && $('tblwrap').querySelector('tr[data-r="' + id + '"]'); if (tr) tr.scrollIntoView({ block:'nearest' });
    panel();
  }

  /* ── events ─────────────────────────────────────────────────────── */
  $('roreg').addEventListener('click', function(e){
    var k = e.target.closest('button[data-k]'); if (k){ ST.k = k.dataset.k; return render(); }
    var v = e.target.closest('button[data-v]'); if (v){ ST.view = v.dataset.v; return render(); }
    var l = e.target.closest('button[data-lv]');
    if (l && !l.disabled){
      var r = roleBy(ST.sel), pk = l.closest('.prow').dataset.pk;
      if (!DRAFT || DRAFT.id !== r.id) DRAFT = { id:r.id, grants:JSON.parse(JSON.stringify(r.grants)) };
      DRAFT.grants[pk] = +l.dataset.lv;
      if (!changes(r).length) DRAFT = null;
      if (ST.view === 'matrix'){ $('tblwrap').innerHTML = matrix(list()); }
      return panel();
    }
    var cell = e.target.closest('[data-r]'); if (cell && $('tblwrap').contains(cell)) return select(cell.dataset.r, cell.dataset.p);
    var a = e.target.closest('[data-a]');
    if (a){
      var x = a.dataset.a, r2 = roleBy(ST.sel);
      if (x === 'save') return save();
      if (x === 'discard'){ DRAFT = null; if (ST.view === 'matrix') $('tblwrap').innerHTML = matrix(list()); return panel(); }
      if (x === 'copy'){ NF = { name:r2.name + ' (copy)', does:r2.does, from:r2.id, tried:false }; ST.mode = 'new'; return panel(); }
      if (x === 'del') return UI.reason({ title:'Delete ' + r2.name, danger:true, from:R.esc(r2.name), to:'<b>Deleted</b>', reasons:['Not needed', 'Created by mistake', 'Merged into another role'], confirm:'Delete role',
        onConfirm:function(reason, note){ log(r2, 'Role deleted', r2.name, 'Deleted', reason, note); M.roleDefs = M.roleDefs.filter(function(x){ return x.id !== r2.id; }); ST.sel = null; UI.toast('Role deleted', r2.name); render(); } });
      if (x === 'ncancel'){ NF = null; ST.mode = 'view'; return panel(); }
      if (x === 'ncreate') return create();
    }
    var b = e.target.closest('[data-x]'); if (!b) return;
    if (b.dataset.x === 'new'){
      if (DRAFT && changes(roleBy(DRAFT.id)).length) return UI.toast('Unsaved changes', 'Save or discard the changes to ' + roleBy(DRAFT.id).name + ' first');
      DRAFT = null; NF = { name:'', does:'', from:'ramp', tried:false }; ST.mode = 'new'; ST.sel = null; render(); var f = $('n-name'); if (f) f.focus(); return;
    }
    if (b.dataset.x === 'close'){
      if (DRAFT && changes(roleBy(DRAFT.id)).length) return UI.toast('Unsaved changes', 'Save or discard them first');
      NF = null; ST.mode = 'view'; return select(null);
    }
    if (b.dataset.x === 'clear'){ ST.k = 'all'; ST.perm = ''; ST.q = ''; return render(); }
  });
  $('roreg').addEventListener('change', function(e){
    if (e.target.id === 'ro-perm'){ ST.perm = e.target.value; return render(); }
    if (e.target.id === 'n-from' && NF){ NF.from = e.target.value; }
  });
  $('roreg').addEventListener('input', function(e){
    if (e.target.id === 'n-name' && NF){ NF.name = e.target.value; return; }
    if (e.target.id === 'n-does' && NF){ NF.does = e.target.value; return; }
    if (e.target.id !== 'ro-q') return;
    ST.q = e.target.value; $('tblwrap').innerHTML = ST.view === 'matrix' ? matrix(list()) : table(list());
    var pg = $('ro-pager').firstChild; if (pg) pg.textContent = pg.textContent.replace(/^\d+ roles?/, list().length + ' role' + (list().length === 1 ? '' : 's'));
    /* then the counts: redraw, keeping focus and the caret in the search box */
    clearTimeout(ST.qt); ST.qt = setTimeout(function(){ var f = $('ro-q'), pos = f.selectionStart; render(); var g = $('ro-q'); g.focus(); g.setSelectionRange(pos, pos); }, 450);
  });
  document.addEventListener('keydown', function(e){
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey || $('modal')) return;
    if (e.key === 'Escape' && (ST.sel || ST.mode === 'new')){ if (DRAFT && changes(roleBy(DRAFT.id)).length) return UI.toast('Unsaved changes', 'Save or discard them first'); NF = null; ST.mode = 'view'; return select(null); }
    if (ST.mode !== 'view' || (e.key !== 'j' && e.key !== 'k' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    var L = list(), i = L.findIndex(function(r){ return r.id === ST.sel; }), d = e.key === 'j' || e.key === 'ArrowDown' ? 1 : -1;
    var n = i < 0 ? L[0] : L[Math.max(0, Math.min(L.length - 1, i + d))]; if (n){ e.preventDefault(); select(n.id); }
  });
  window.addEventListener('beforeunload', function(e){ if (DRAFT && changes(roleBy(DRAFT.id)).length){ e.preventDefault(); e.returnValue = ''; } });

  /* deep links: ?id=supervisor · ?view=matrix · ?can=aprepair · ?tab=conflict · ?q= */
  if (P.get('tab')) ST.k = P.get('tab');
  if (P.get('q')) ST.q = P.get('q');
  if (P.get('can')) ST.perm = P.get('can');
  if (P.get('id') && roleBy(P.get('id'))) ST.sel = P.get('id');
  render();
})();
