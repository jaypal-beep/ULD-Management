/* Menu Assignment — which menu items each role sees. ULD Registry frame:
   tabs by menu section (+ "Mismatches"), search + Role dropdown, the grid of
   menu items × roles, and the selected role docked on the right as a preview
   of its own sidebar with a switch per item. Nothing changes until Save
   (reason). Mismatches compare the menu with Role Management: an item shown
   to a role that has no permission there leads to an empty screen, an item
   hidden from a role that can work there hides real work. "View as role"
   uses these menus (js/shell.js · menuFor). Saved in MOCK.menuVis / menuLog. */
(function(){
  var M = window.MOCK, $ = function(id){ return document.getElementById(id); };
  var P = new URLSearchParams(location.search);
  var ST = { k:'all', role:'', q:'', sel:null };
  var NOW = Date.now(), MIN = 60000, ME = 'Master Admin';
  var DRAFT = null;   /* { role, keys:[] } */

  var SECS = NAV.map(function(s){ return s.sec; });
  var ITEMS = []; NAV.forEach(function(s){ s.items.forEach(function(it){ ITEMS.push({ k:it.k, label:it.label, ic:it.ic, sec:s.sec, built:!!it.built }); }); });
  /* the permissions a screen needs (Role Management) */
  var NEED = { dashboard:['dash'], flights:['flights'], alerts:['alerts'], 'uld-list':['dash'], transfers:['transfer', 'accept'], reconciliation:['audit', 'waive'],
    'audit-session':['audit'], 'vision-review':['vreview'], inspection:['inspect'], workshop:['wo', 'rts'], 'cv-health':['cvhealth'], reports:['reports'], 'audit-log':['trail'],
    approvals:['aprepair', 'apwrite', 'apadj', 'apover'], admin:['users', 'settings'], users:['users'], roles:['users'], menus:['users'] };
  ['uld-types', 'owners', 'locations', 'cameras', 'thresholds', 'alert-rules', 'checklists', 'integrations', 'retention', 'source-precedence'].forEach(function(k){ NEED[k] = ['settings']; });
  var CK = { 'ULD Controller':'review', 'CV Operations':'ai', 'Cargo Operations':'loc', 'Baggage Operations':'dir', 'Ramp / Airside':'per', 'ULD Inspector':'insp',
    'Workshop / Maintenance':'approval', 'Airline / ULD Owner':'custody', 'Supervisor / Manager':'dup', 'APOC / AOCC':'cam', 'Auditor':'other' };
  var RD = (M.roleDefs || []).filter(function(r){ return !r.locked; });
  var ROLE_N = RD.length ? RD.map(function(r){ return r.name; }) : ROLES;
  var defBy = {}; RD.forEach(function(r){ defBy[r.name] = r; });

  /* a custom role's default menu follows its permissions */
  function defaults(role){
    if (MENU_DEFAULT[role]) return MENU_DEFAULT[role].slice();
    var r = defBy[role]; if (!r) return ['dashboard'];
    return ITEMS.filter(function(it){ return (NEED[it.k] || []).some(function(p){ return (r.grants[p] || 0) >= 1; }); }).map(function(it){ return it.k; });
  }
  function saved(role){ return (M.menuVis && M.menuVis[role]) || defaults(role); }
  function keys(role){ return DRAFT && DRAFT.role === role ? DRAFT.keys : saved(role); }
  function sees(role, k){ return keys(role).indexOf(k) >= 0; }
  function custom(role){ return !!(M.menuVis && M.menuVis[role]); }
  /* shown with nothing to do there, or hidden with work there */
  function mism(role, k, ks){
    var r = defBy[role]; if (!r || !NEED[k]) return null;
    var can = NEED[k].some(function(p){ return (r.grants[p] || 0) >= 1; }), on = (ks || keys(role)).indexOf(k) >= 0;
    return on && !can ? 'empty' : !on && can ? 'hidden' : null;
  }
  function mismCount(role, ks){ return ITEMS.filter(function(it){ return mism(role, it.k, ks); }).length; }
  function inTab(it, k){ return k === 'all' || (k === 'mism' ? roles().some(function(r){ return mism(r, it.k); }) : it.sec === k); }
  function roles(){ return ST.role ? [ST.role] : ROLE_N; }
  /* search ignores case and spaces */
  function hitQ(it){ var q = ST.q.replace(/\s+/g, '').toLowerCase(); return !q || (it.label + it.sec).replace(/\s+/g, '').toLowerCase().indexOf(q) >= 0; }
  function list(){ return ITEMS.filter(function(it){ return inTab(it, ST.k) && hitQ(it); }); }

  /* ── render ─────────────────────────────────────────────────────── */
  function render(){
    if (ST.k !== 'all' && ST.k !== 'mism' && SECS.indexOf(ST.k) < 0) ST.k = 'all';
    /* a role column hidden by the Role filter closes — unless it has unsaved changes */
    if (ST.sel && ST.role && ST.sel !== ST.role && !DRAFT) ST.sel = null;
    var L = list(), nm = ROLE_N.reduce(function(a, r){ return a + mismCount(r); }, 0), nc = ROLE_N.filter(custom).length;
    var tab = function(k, lab, cls){ var on = ST.k === k, n = ITEMS.filter(function(it){ return inTab(it, k) && hitQ(it); }).length;   /* counts follow the search */
      return '<button type="button" role="tab" class="rtab' + (on ? ' on' : '') + (cls && n ? ' ' + cls : '') + '" data-k="' + k + '" aria-selected="' + on + '">' + lab + '<span class="n">' + n + '</span></button>'; };
    $('ov').innerHTML = '<header><h2 id="h-ov">Menu Assignment</h2><span class="hint">' + ITEMS.length + ' menu items · ' + ROLE_N.length + ' roles · ' + nc + ' changed from default' + (nm ? ' · <b class="p2">' + nm + ' mismatch' + (nm > 1 ? 'es' : '') + ' with Role Management</b>' : '') + '</span><span class="sp"></span>' +
        '<a class="abtn" href="roles.html">Role Management →</a></header>' +
      '<div class="pbody reg-body">' +
        '<div class="rtabs" role="tablist" aria-label="Menu section">' + tab('all', 'All items') + SECS.map(function(s){ return tab(s, s); }).join('') + tab('mism', 'Mismatches', 'p2') + '</div>' +
        '<div class="rbar"><label class="bigsearch" title="Search menu items"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>' +
            '<input id="mn-q" type="search" placeholder="Search menu items" autocomplete="off" aria-label="Search menu items" value="' + R.esc(ST.q) + '"></label>' +
          '<div class="rfil"><label class="rf' + (ST.role ? ' on' : '') + '"><span class="sr">Role</span><select id="mn-role" aria-label="Role"><option value="">Role: all</option>' +
            ROLE_N.map(function(r){ return '<option value="' + R.esc(r) + '"' + (ST.role === r ? ' selected' : '') + '>' + R.esc(r) + ' · sees ' + saved(r).length + ' of ' + ITEMS.length + '</option>'; }).join('') + '</select></label>' +
            (ST.role || ST.q || ST.k !== 'all' ? '<button class="rclear" type="button" data-x="clear">Clear all</button>' : '') + '</div></div>' +
        '<div class="tblwrap" id="tblwrap">' + grid(L) + '</div>' +
        '<div class="pager"><span>● shown · · hidden · <b class="p2">!</b> doesn’t match the role’s permissions · Master Admin always sees everything · click a role to change its menu</span></div>' +
      '</div>';
    panel();
  }
  function grid(L){
    if (!L.length) return '<div class="nores"><h3>Nothing matches</h3><p>Try another word, or clear the filters.</p><button class="abtn" type="button" data-x="clear">Clear all filters</button></div>';
    var RS = roles(), sec = null;
    return '<table class="tbl ro-mx mn-mx"><thead><tr><th class="pl">Menu item</th>' + RS.map(function(r){
        return '<th data-r="' + R.esc(r) + '" class="rh' + (r === ST.sel ? ' sel' : '') + '" title="' + R.esc(r) + '"><span class="vtag cchip c-' + (CK[r] || 'other') + '">' + R.esc(r.split(' /')[0]) + '</span><span class="rn">' + keys(r).length + (custom(r) ? ' · changed' : '') + '</span></th>'; }).join('') + '</tr></thead><tbody>' +
      L.map(function(it){
        var head = it.sec !== sec ? '<tr class="mg"><td colspan="' + (RS.length + 1) + '">' + it.sec + '</td></tr>' : ''; sec = it.sec;
        return head + '<tr><td class="pl"><span class="mni">' + icon(ICONS[it.ic], 15) + R.esc(it.label) + (it.built ? '' : '<i class="mute"> · screen coming</i>') + '</span></td>' + RS.map(function(r){
          var on = sees(r, it.k), mm = mism(r, it.k);
          return '<td data-r="' + R.esc(r) + '" data-p="' + it.k + '" class="mc' + (r === ST.sel ? ' sel' : '') + '"' + (mm ? ' title="' + (mm === 'empty' ? 'Shown, but this role has no permission there — an empty screen' : 'Hidden, but this role can work there') + '"' : '') + '>' +
            (on ? '<i class="mx d">●</i>' : '<i class="mx n">·</i>') + (mm ? '<b class="mmk">!</b>' : '') + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table>';
  }

  /* ── the docked role: its sidebar as they'll see it ─────────────── */
  var X = '<button class="xbtn" type="button" data-x="close" aria-label="Close" title="Close · Esc"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6L6 18M6 6l12 12"/></svg></button>';
  function changes(role){
    if (!DRAFT || DRAFT.role !== role) return [];
    var a = saved(role), b = DRAFT.keys;
    return ITEMS.filter(function(it){ return (a.indexOf(it.k) >= 0) !== (b.indexOf(it.k) >= 0); }).map(function(it){ return [it, b.indexOf(it.k) >= 0]; });
  }
  function panel(){
    var box = $('mn-det'), role = ST.sel;
    $('mnreg').classList.toggle('with-insp', !!role); box.hidden = !role;
    if (!role){ box.innerHTML = ''; return; }
    var ks = keys(role), ch = changes(role), nm = mismCount(role, ks), pp = (M.users || []).filter(function(u){ return u.role === role && u.status !== 'Deactivated'; }).length;
    var st = nm ? 'no' : ch.length ? 'busy' : 'ok', sc = box.querySelector('.ibody') ? box.querySelector('.ibody').scrollTop : 0;
    box.innerHTML = '<header class="ih v-' + st + '"><div><div class="iid">' + R.esc(role) + '</div><div class="isub">' + ks.length + ' of ' + ITEMS.length + ' menu items · ' + pp + ' ' + (pp === 1 ? 'person' : 'people') + '</div></div>' + X + '</header>' +
      '<div class="ibody">' +
        '<div class="iverdict ' + st + '"><i class="vi">' + (nm ? '!' : ch.length ? '…' : '✓') + '</i><div><b>' + (nm ? nm + ' item' + (nm > 1 ? 's don’t' : ' doesn’t') + ' match the role’s permissions' : ch.length ? ch.length + ' unsaved change' + (ch.length > 1 ? 's' : '') : 'Menu matches the role’s permissions') + '</b><span>' +
          (nm ? 'Shown with nothing to do there, or hidden where they have work — fix it here or in Role Management' : custom(role) ? 'Changed from the default menu' : 'Default menu for this role') + '</span></div></div>' +
        '<p class="mnote">Their sidebar — switch an item off to hide it. Hiding a screen doesn’t remove the permission; it only keeps the menu short.</p>' +
        '<div class="mnav">' + SECS.map(function(s){
          var its = ITEMS.filter(function(it){ return it.sec === s; });
          return '<div class="mnsec"><span class="mnh">' + s + '</span>' + its.map(function(it){
            var on = ks.indexOf(it.k) >= 0, mm = mism(role, it.k, ks), was = saved(role).indexOf(it.k) >= 0;
            return '<label class="mnr' + (on ? ' on' : '') + (on !== was ? ' chg' : '') + (ST.focus === it.k ? ' focus' : '') + '" data-mk="' + it.k + '"><span class="mni">' + icon(ICONS[it.ic], 15) + '<span>' + R.esc(it.label) +
              (mm ? '<i class="p2">' + (mm === 'empty' ? 'no permission there — empty screen' : 'can work there — hidden') + '</i>' : on !== was ? '<i>was ' + (was ? 'shown' : 'hidden') + '</i>' : '') + '</span></span>' +
              '<input type="checkbox" class="tsw" data-mk="' + it.k + '"' + (on ? ' checked' : '') + ' aria-label="Show ' + R.esc(it.label) + '"></label>'; }).join('') + '</div>';
        }).join('') + '</div>' +
      '</div>' +
      '<div class="iacts">' + (ch.length ? '<button class="abtn prim" type="button" data-a="save">Save ' + ch.length + ' change' + (ch.length > 1 ? 's' : '') + (pp ? ' · ' + pp + ' ' + (pp === 1 ? 'person' : 'people') : '') + '</button><div class="irow"><button class="abtn" type="button" data-a="discard">Discard</button></div>' :
        '<button class="abtn prim" type="button" data-a="preview">Preview as ' + R.esc(role) + '</button><div class="irow">' +
          (nm ? '<button class="abtn" type="button" data-a="match">Match the permissions</button>' : '') + (custom(role) ? '<button class="abtn" type="button" data-a="reset">Back to default</button>' : '') + '<a class="abtn" href="roles.html?id=' + ((defBy[role] || {}).id || '') + '">Permissions →</a></div>') + '</div>';
    var b = box.querySelector('.ibody'); if (b) b.scrollTop = sc;
    if (ST.focus){ var f = box.querySelector('.mnr.focus'); if (f) f.scrollIntoView({ block:'center' }); ST.focus = null; }
  }
  function draft(role, ks){ DRAFT = { role:role, keys:ks }; if (!changes(role).length) DRAFT = null; $('tblwrap').innerHTML = grid(list()); panel(); }
  function store(role, ks, what, reason, note, ch){
    M.menuVis = M.menuVis || {};
    var def = defaults(role), same = def.length === ks.length && def.every(function(k){ return ks.indexOf(k) >= 0; });
    if (same) delete M.menuVis[role]; else M.menuVis[role] = ks.slice();
    (M.menuLog = M.menuLog || []).push({ at:Date.now(), who:ME, role:role, what:what,
      from:ch.map(function(c){ return c[0].label + ': ' + (c[1] ? 'hidden' : 'shown'); }).join('; '), to:ch.map(function(c){ return c[0].label + ': ' + (c[1] ? 'shown' : 'hidden'); }).join('; '), reason:reason, note:note || '' });
    M.saveSoon && M.saveSoon(); DRAFT = null; render();
  }
  function action(x){
    var role = ST.sel;
    if (x === 'discard'){ DRAFT = null; $('tblwrap').innerHTML = grid(list()); return panel(); }
    if (x === 'preview'){ SESSION.setViewAs(role); location.href = '../dashboard.html'; return; }
    if (x === 'match') return draft(role, ITEMS.filter(function(it){ var m = mism(role, it.k, saved(role)), on = saved(role).indexOf(it.k) >= 0; return m === 'hidden' ? true : m === 'empty' ? false : on; }).map(function(it){ return it.k; }));
    var ch = x === 'reset' ? (function(){ var a = saved(role), d = defaults(role); return ITEMS.filter(function(it){ return (a.indexOf(it.k) >= 0) !== (d.indexOf(it.k) >= 0); }).map(function(it){ return [it, d.indexOf(it.k) >= 0]; }); })() : changes(role);
    if (!ch.length) return;
    var to = x === 'reset' ? defaults(role) : DRAFT.keys;
    var pp = (M.users || []).filter(function(u){ return u.role === role && u.status !== 'Deactivated'; }).length;
    UI.reason({ title:(x === 'reset' ? 'Put the default menu back for ' : 'Change the menu for ') + role, sub:ch.length + ' item' + (ch.length > 1 ? 's' : '') + ' · ' + pp + ' ' + (pp === 1 ? 'person' : 'people') + ' see it at their next page load',
      from:ch.map(function(c){ return R.esc(c[0].label) + ': ' + (c[1] ? 'hidden' : 'shown'); }).join('<br>'), to:ch.map(function(c){ return R.esc(c[0].label) + ': <b>' + (c[1] ? 'shown' : 'hidden') + '</b>'; }).join('<br>'),
      reasons:['Keep the menu short for this team', 'Match the permissions', 'New duties', 'Correction'], confirm:x === 'reset' ? 'Back to default' : 'Save menu',
      onConfirm:function(r, n){ store(role, to, x === 'reset' ? 'Menu back to default' : 'Menu changed', r, n, ch); UI.toast('Menu saved', role + ' · ' + to.length + ' items'); } });
  }
  function select(role, focus){
    if (DRAFT && DRAFT.role !== role){ UI.toast('Unsaved changes', 'Save or discard the menu for ' + DRAFT.role + ' first'); return; }
    ST.sel = role; ST.focus = focus || null;
    $('tblwrap').querySelectorAll('.sel').forEach(function(x){ x.classList.remove('sel'); });
    if (role) $('tblwrap').querySelectorAll('[data-r]').forEach(function(x){ if (x.dataset.r === role) x.classList.add('sel'); });
    panel();
  }

  $('mnreg').addEventListener('change', function(e){
    if (e.target.id === 'mn-role'){ ST.role = e.target.value; return render(); }
    if (e.target.classList.contains('tsw')){ var k = e.target.dataset.mk, ks = keys(ST.sel).slice();
      ks = e.target.checked ? ks.concat(k) : ks.filter(function(x){ return x !== k; }); draft(ST.sel, ITEMS.map(function(it){ return it.k; }).filter(function(x){ return ks.indexOf(x) >= 0; })); }
  });
  $('mnreg').addEventListener('input', function(e){ if (e.target.id !== 'mn-q') return;
    ST.q = e.target.value; $('tblwrap').innerHTML = grid(list());
    clearTimeout(ST.qt); ST.qt = setTimeout(function(){ var f = $('mn-q'), pos = f.selectionStart; render(); var g = $('mn-q'); g.focus(); g.setSelectionRange(pos, pos); }, 450);   /* then the tab counts */
  });
  $('mnreg').addEventListener('click', function(e){
    var k = e.target.closest('button[data-k]'); if (k){ ST.k = k.dataset.k; return render(); }
    var c = e.target.closest('[data-r]'); if (c && $('tblwrap').contains(c)) return select(c.dataset.r, c.dataset.p);
    var a = e.target.closest('[data-a]'); if (a) return action(a.dataset.a);
    var x = e.target.closest('[data-x]'); if (!x) return;
    if (x.dataset.x === 'close'){ if (DRAFT) return UI.toast('Unsaved changes', 'Save or discard them first'); return select(null); }
    if (x.dataset.x === 'clear'){ ST.k = 'all'; ST.role = ''; ST.q = ''; render(); }
  });
  document.addEventListener('keydown', function(e){
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || $('modal')) return;
    if (e.key === 'Escape' && ST.sel){ if (DRAFT) return UI.toast('Unsaved changes', 'Save or discard them first'); select(null); }
  });
  window.addEventListener('beforeunload', function(e){ if (DRAFT){ e.preventDefault(); e.returnValue = ''; } });

  /* deep links: ?role=Auditor · ?tab=mism · ?q= */
  if (P.get('tab')) ST.k = P.get('tab');
  if (P.get('q')) ST.q = P.get('q');
  if (P.get('role') && ROLE_N.indexOf(P.get('role')) >= 0) ST.sel = P.get('role');
  render();
})();
