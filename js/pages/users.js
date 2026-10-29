/* User Management — who can sign in, with which role, over which terminals
   and owners. Laid out like the ULD Registry: tabs with counts (All · Active ·
   Invited · Locked · Needs review · Deactivated), search + Role / Organisation /
   Terminal dropdowns with counts, a table, and the person in the docked
   inspector only while a row is selected. The inspector is also where a person
   is invited or their access is edited — same place, no separate page.
   Every change asks for a reason and is kept in MOCK.userLog, which the Audit
   Trail reads (BR-006, FR-082). */
(function(){
  var M = window.MOCK, $ = function(id){ return document.getElementById(id); };
  var P = new URLSearchParams(location.search);
  var ST = { k:'all', role:'', org:'', term:'', q:'', sel:null, mode:'view', page:0 };
  var NOW = Date.now(), MIN = 60000, HR = 3600e3, DAY = 24 * HR, ME = 'Master Admin';
  M.userById = {}; M.users.forEach(function(u){ M.userById[u.id] = u; });

  /* one colour per role, used on the chip and the row */
  var ROLE = {
    'ULD Controller':{ ck:'review', does:'Runs the live picture — moves, holds and overrides, each with a reason' },
    'CV Operations':{ ck:'ai', does:'Vision Review and Camera & Model Health — confirms or corrects what the cameras read' },
    'Cargo Operations':{ ck:'loc', does:'Build-up and flight checks in the cargo complex' },
    'Baggage Operations':{ ck:'dir', does:'Baggage units in the terminals and their flight checks' },
    'Ramp / Airside':{ ck:'per', does:'Mobile app — scans, sightings and handovers on the apron' },
    'ULD Inspector':{ ck:'insp', does:'Inspections and damage findings; can mark a unit unserviceable' },
    'Workshop / Maintenance':{ ck:'approval', does:'Work orders, repairs and return to service' },
    'Airline / ULD Owner':{ ck:'custody', does:'Sees only their own units; approves repairs above their cost limit' },
    'Supervisor / Manager':{ ck:'dup', does:'Approvals, waivers and write-offs for everything in their scope' },
    'APOC / AOCC':{ ck:'cam', does:'Read-only operations picture and alerts' },
    'Auditor':{ ck:'other', does:'Read-only — Audit Trail and Reports' }
  };
  /* roles come from Role Management when it has been loaded (custom roles included) */
  var ROLE_NAMES = M.roleDefs ? M.roleDefs.filter(function(r){ return !r.locked; }).map(function(r){ return r.name; }) : ROLES;
  (M.roleDefs || []).forEach(function(r){ if (!ROLE[r.name]) ROLE[r.name] = { ck:'other', does:r.does }; else ROLE[r.name].does = r.does; });
  var ORGS = ['BOM'].concat(M.handlers.map(function(h){ return h.code; }), M.owners.map(function(o){ return o.code; }));
  var isAirline = function(c){ return !!M.ownerById[c]; };
  var TERM = {}; M.terminals.forEach(function(t){ TERM[t.id] = t.name; });

  /* ── state of one person ───────────────────────────────────────── */
  function dormant(u){ return u.status === 'Active' && u.last && u.last < NOW - 30 * DAY && !(u.reviewed && u.reviewed.at > NOW - 30 * DAY); }
  function state(u){ return u.status === 'Active' && dormant(u) ? 'Needs review' : u.status === 'Invited' && u.invite && u.invite.expired ? 'Invite expired' : u.status; }
  var SB = { 'Active':'ok', 'Needs review':'p2', 'Invited':'p3', 'Invite expired':'p2', 'Locked':'p1', 'Deactivated':'idle' };
  var TABS = [['all', 'All people'], ['Active', 'Active'], ['Invited', 'Invited'], ['Locked', 'Locked', 'p1'], ['review', 'Needs review', 'p2'], ['Deactivated', 'Deactivated']];
  function inTab(u, k){ return k === 'all' ? u.status !== 'Deactivated' : k === 'review' ? dormant(u) : k === 'Active' ? u.status === 'Active' : u.status === k; }
  function termText(u){ return u.terminals.length === M.terminals.length ? 'All terminals' : u.terminals.map(function(t){ return TERM[t] || t; }).join(', '); }
  function ownText(u){ return u.owners === '*' ? 'All owners' : u.owners.map(function(o){ return o + ' · ' + ((M.ownerById[o] || {}).name || o); }).join(', '); }
  function initials(n){ return n.replace(/^Captain\s+/, '').split(/\s+/).map(function(x){ return x[0]; }).join('').slice(0, 2).toUpperCase(); }
  function lastText(u){ return u.last ? R.ago((NOW - u.last) / MIN) : u.status === 'Invited' ? 'never — invite not used' : 'never'; }
  function hay(u){ return (u.name + u.sign + u.email + u.id + u.role + u.org + M.orgName(u.org)).replace(/\s+/g, '').toUpperCase(); }

  /* ── filters ───────────────────────────────────────────────────── */
  function pool(skip, noTab){
    var q = ST.q.replace(/\s+/g, '').toUpperCase();
    return M.users.filter(function(u){
      return (noTab || inTab(u, ST.k)) && (skip === 'role' || !ST.role || u.role === ST.role) && (skip === 'org' || !ST.org || u.org === ST.org) &&
        (skip === 'term' || !ST.term || u.terminals.indexOf(ST.term) >= 0) && (!q || hay(u).indexOf(q) >= 0);
    });
  }
  function list(){
    var order = { 'Locked':0, 'Invite expired':1, 'Needs review':2, 'Invited':3, 'Active':4, 'Deactivated':5 };
    return pool().sort(function(a, b){ return order[state(a)] - order[state(b)] || (b.last || 0) - (a.last || 0) || a.name.localeCompare(b.name); });
  }

  /* ── render: the Registry layout ───────────────────────────────── */
  var PAGE_N = 50;
  function render(){
    if (!TABS.some(function(t){ return t[0] === ST.k; })) ST.k = 'all';
    var U = M.users, L = list(), B = pool(null, true);   /* tab counts follow the search and dropdowns, like the ULD Registry */
    if (ST.sel && ST.mode === 'view' && !L.some(function(u){ return u.id === ST.sel; })) ST.sel = null;
    var tab = function(t){ var on = ST.k === t[0], n = B.filter(function(u){ return inTab(u, t[0]); }).length;
      return '<button type="button" role="tab" class="rtab' + (on ? ' on' : '') + (t[2] && n ? ' ' + t[2] : '') + '" data-k="' + t[0] + '" aria-selected="' + on + '">' + t[1] + '<span class="n">' + n + '</span></button>'; };
    var cnt = function(skip, f){ var c = {}; pool(skip).forEach(function(u){ [].concat(f(u)).forEach(function(v){ c[v] = (c[v] || 0) + 1; }); }); return c; };
    var rc = cnt('role', function(u){ return u.role; }), oc = cnt('org', function(u){ return u.org; }), tc = cnt('term', function(u){ return u.terminals; });
    var sel = function(id, label, val, opts, c){ return '<label class="rf' + (val ? ' on' : '') + '"><span class="sr">' + label + '</span><select id="' + id + '" aria-label="' + label + '"><option value="">' + label + ': all</option>' +
      opts.filter(function(o){ return c[o[0]] || val === o[0]; }).map(function(o){ return '<option value="' + R.esc(o[0]) + '"' + (val === o[0] ? ' selected' : '') + '>' + R.esc(o[1]) + ' (' + (c[o[0]] || 0) + ')</option>'; }).join('') + '</select></label>'; };
    var act = U.filter(function(u){ return u.status === 'Active'; }).length, inv = U.filter(function(u){ return u.status === 'Invited'; }).length, rev = U.filter(dormant).length;
    var nf = (ST.role ? 1 : 0) + (ST.org ? 1 : 0) + (ST.term ? 1 : 0);
    $('ov').innerHTML = '<header><h2 id="h-ov">User Management</h2><span class="hint">' + act + ' active · ' + inv + ' invite' + (inv === 1 ? '' : 's') + ' waiting · ' + rev + ' to review</span><span class="sp"></span>' +
        '<button type="button" class="abtn" data-x="csv">Export CSV</button><button type="button" class="abtn prim" data-x="new">+ Invite person</button></header>' +
      '<div class="pbody reg-body">' +
        '<div class="rtabs" role="tablist" aria-label="Account status">' + TABS.map(tab).join('') + '</div>' +
        '<div class="rbar">' +
          '<label class="bigsearch" title="Search by name, e-mail, user ID or organisation"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>' +
            '<input id="us-q" type="search" placeholder="Search name, e-mail, user ID or organisation" autocomplete="off" aria-label="Search people" value="' + R.esc(ST.q) + '"></label>' +
          '<div class="rfil">' +
            sel('us-role', 'Role', ST.role, ROLE_NAMES.map(function(r){ return [r, r]; }), rc) +
            sel('us-org', 'Organisation', ST.org, ORGS.map(function(o){ return [o, o + ' · ' + M.orgName(o)]; }), oc) +
            sel('us-term', 'Terminal', ST.term, M.terminals.map(function(t){ return [t.id, t.name]; }), tc) +
            (nf || ST.q || ST.k !== 'all' ? '<button class="rclear" type="button" data-x="clear">Clear all</button>' : '') +
          '</div></div>' +
        '<div class="tblwrap" id="tblwrap">' + table(L) + '</div>' +
        '<div class="pager" id="pager">' + pager(L.length) + '</div>' +
      '</div>';
    panel();
  }
  function table(L){
    if (!L.length) return '<div class="nores"><h3>Nobody matches</h3><p>Try another name, or clear the filters.</p><button class="abtn" type="button" data-x="clear">Clear all filters</button></div>';
    var pages = Math.max(1, Math.ceil(L.length / PAGE_N)); if (ST.page >= pages) ST.page = pages - 1;
    return '<table class="tbl reg-tbl us-tbl"><thead><tr><th>Person</th><th>Role</th><th>Organisation</th><th>Scope</th><th>Last sign-in</th><th>Status</th></tr></thead><tbody>' +
      L.slice(ST.page * PAGE_N, ST.page * PAGE_N + PAGE_N).map(function(u){
        var s = state(u), r = ROLE[u.role] || { ck:'other' };
        return '<tr data-u="' + u.id + '"' + (u.id === ST.sel ? ' class="sel"' : '') + (u.status === 'Deactivated' ? ' data-off="1"' : '') + (SB[s] === 'p1' || SB[s] === 'p2' ? ' data-st="' + SB[s] + '"' : '') + '>' +
          '<td><span class="uwho"><i class="uav c-' + r.ck + '">' + initials(u.name) + '</i><span><b>' + R.esc(u.name) + '</b><span class="sub">' + R.esc(u.email) + '</span></span></span></td>' +
          '<td><span class="vtag cchip c-' + r.ck + '">' + R.esc(u.role) + '</span></td>' +
          '<td>' + R.esc(M.orgName(u.org)) + '<span class="sub">' + u.org + '</span></td>' +
          '<td>' + R.esc(termText(u)) + '<span class="sub">' + R.esc(u.owners === '*' ? 'All owners' : u.owners.join(', ') + ' units only') + '</span></td>' +
          '<td><span class="' + (s === 'Needs review' ? 'p2' : '') + '">' + lastText(u) + '</span><span class="sub">' + (u.device ? R.esc(u.device) : '—') + (u.mfa || u.status !== 'Active' ? '' : ' · <b class="p1">no two-step</b>') + '</span></td>' +
          '<td>' + R.sb(s, SB[s]) + '</td></tr>';
      }).join('') + '</tbody></table>';
  }
  function pager(n){
    if (n <= PAGE_N) return '<span>' + n + ' ' + (n === 1 ? 'person' : 'people') + ' · problems first</span>';
    var pages = Math.ceil(n / PAGE_N), a = ST.page * PAGE_N + 1, b = Math.min(n, a + PAGE_N - 1);
    return '<span>' + a + '–' + b + ' of ' + n + '</span><span class="sp"></span><button class="qnav" type="button" data-pg="-1"' + (ST.page ? '' : ' disabled') + '>‹</button><span class="mono">' + (ST.page + 1) + ' / ' + pages + '</span><button class="qnav" type="button" data-pg="1"' + (ST.page < pages - 1 ? '' : ' disabled') + '>›</button>';
  }

  /* ── the inspector: one person, or the invite / edit form ──────── */
  var X = '<button class="xbtn" type="button" data-x="close" aria-label="Close" title="Close · Esc"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6L6 18M6 6l12 12"/></svg></button>';
  function row(k, v, sub){ return '<div class="ir"><span class="ik">' + k + '</span><span class="iv">' + v + (sub ? '<i>' + sub + '</i>' : '') + '</span></div>'; }
  function panel(){
    var box = $('us-det'), u = ST.sel && M.userById[ST.sel];
    var open = ST.mode === 'new' || !!u;
    $('usreg').classList.toggle('with-insp', open); box.hidden = !open;
    if (!open){ box.innerHTML = ''; return; }
    if (ST.mode !== 'view') return form(u);
    var s = state(u), r = ROLE[u.role] || { ck:'other', does:'' }, v = { 'Active':'ok', 'Invited':'busy', 'Needs review':'busy', 'Invite expired':'no', 'Locked':'no', 'Deactivated':'busy' }[s];
    var verdict = ({
      'Active':function(){ return ['Can sign in', 'Last sign-in ' + lastText(u) + (u.device ? ' · ' + u.device : '')]; },
      'Needs review':function(){ return ['No sign-in for ' + Math.floor((NOW - u.last) / DAY) + ' days', 'Access review — keep their access, or deactivate the account']; },
      'Invited':function(){ return ['Invite sent ' + R.ago((NOW - u.invite.at) / MIN), 'Waiting for them to set a password · link valid for 7 days']; },
      'Invite expired':function(){ return ['Invite expired', 'Sent ' + R.ago((NOW - u.invite.at) / MIN) + ' and never used — send a new link']; },
      'Locked':function(){ return ['Locked · can’t sign in', u.lock ? u.lock.why + ' · ' + R.ago((NOW - u.lock.at) / MIN) : '']; },
      'Deactivated':function(){ return ['Deactivated', u.off ? u.off.why + ' · by ' + u.off.by + ' · ' + R.ago((NOW - u.off.at) / MIN) : '']; }
    })[s]();
    var hist = (M.userLog || []).filter(function(l){ return l.user === u.id; }).sort(function(a, b){ return b.at - a.at; }).slice(0, 6);
    var acts = {
      'Active':['edit', 'Edit access', [['reset', 'Reset password'], ['lock', 'Lock'], ['off', 'Deactivate']]],
      'Needs review':['keep', 'Keep access', [['off', 'Deactivate'], ['edit', 'Edit access']]],
      'Invited':['resend', 'Resend invite', [['edit', 'Edit access'], ['cancel', 'Cancel invite']]],
      'Invite expired':['resend', 'Send a new invite', [['edit', 'Edit access'], ['cancel', 'Cancel invite']]],
      'Locked':['unlock', 'Unlock', [['reset', 'Reset password'], ['off', 'Deactivate']]],
      'Deactivated':['react', 'Reactivate', []]
    }[s];
    box.innerHTML = '<header class="ih v-' + v + '"><div class="ihp"><i class="uav lg c-' + r.ck + '">' + initials(u.name) + '</i><div><div class="iid">' + R.esc(u.name) + '</div><div class="isub">' + R.esc(u.role) + ' · ' + R.esc(M.orgName(u.org)) + '</div></div></div>' + X + '</header>' +
      '<div class="ibody">' +
        '<div class="ichips"><span class="vtag cchip c-' + r.ck + '">' + R.esc(u.role) + '</span>' + R.sb(s, SB[s]) + (!u.mfa && u.status !== 'Deactivated' ? '<span class="vtag cchip c-damage">No two-step sign-in</span>' : '') + '</div>' +
        '<div class="iverdict ' + v + '"><i class="vi">' + (v === 'no' ? '!' : v === 'busy' ? '…' : '✓') + '</i><div><b>' + verdict[0] + '</b><span>' + R.esc(verdict[1]) + '</span></div></div>' +
        '<section class="isec"><h4>Access</h4>' + row('Role', '<b>' + R.esc(u.role) + '</b>', R.esc(r.does)) + row('Terminals', R.esc(termText(u))) + row('Owners', R.esc(ownText(u))) + '</section>' +
        '<section class="isec"><h4>Account</h4>' + row('Signs as', '<b>' + R.esc(u.sign) + '</b>') + row('E-mail', R.esc(u.email)) + row('Phone', '<span class="mono">' + u.phone + '</span>') +
          row('Organisation', R.esc(M.orgName(u.org)), u.org) + row('User ID', '<span class="mono">' + u.id + '</span>') + '</section>' +
        '<section class="isec"><h4>Sign-in</h4>' + row('Two-step', u.mfa ? 'On' : '<b class="p1">Off</b>', u.mfa ? '' : 'turn it on from Edit access') + row('Last sign-in', lastText(u), u.device || '') +
          (u.fails ? row('Failed tries', '<b class="p1">' + u.fails + ' in a row</b>') : '') + (u.reviewed ? row('Last reviewed', R.ago((NOW - u.reviewed.at) / MIN), 'by ' + R.esc(u.reviewed.by)) : '') + '</section>' +
        (hist.length ? '<section class="isec"><h4>Account history</h4><ol class="iev">' + hist.map(function(l){ return '<li><span class="t">' + R.ago((NOW - l.at) / MIN) + '</span><span class="x">' + R.esc(l.what) + (l.to && l.what !== 'Invited' ? ' · ' + R.esc(l.to) : '') + ' · ' + R.esc(l.who) + '</span></li>'; }).join('') + '</ol></section>' : '') +
      '</div>' +
      '<div class="iacts"><button class="abtn prim" type="button" data-a="' + acts[0] + '">' + acts[1] + '</button>' +
        (acts[2].length ? '<div class="irow">' + acts[2].map(function(a){ return '<button class="abtn' + (a[0] === 'off' || a[0] === 'cancel' ? ' danger' : '') + '" type="button" data-a="' + a[0] + '">' + a[1] + '</button>'; }).join('') + '</div>' : '') +
        '<div class="irow"><a class="abtn" href="../audit-log.html?who=' + encodeURIComponent(u.sign) + '&period=7d">Their changes →</a>' + (u.status !== 'Deactivated' ? '<button class="abtn" type="button" data-a="preview">Preview as ' + R.esc(u.role.split(' /')[0]) + '</button>' : '') + '</div></div>';
  }

  /* invite (new) or edit access — the same form, in the panel */
  var F = null;
  function startForm(u){
    F = u ? { name:u.name, email:u.email, org:u.org, role:u.role, terms:u.terminals.slice(), owners:u.owners === '*' ? '*' : u.owners.slice(), mfa:u.mfa }
          : { name:'', email:'', org:'BOM', role:'', terms:[], owners:'*', mfa:true };
    ST.mode = u ? 'edit' : 'new'; ST.sel = u ? u.id : null; F.tried = false;
    $('tblwrap').querySelectorAll('tr.sel').forEach(function(x){ if (!u || x.dataset.u !== u.id) x.classList.remove('sel'); });
    panel();
    var f = $(u ? 'f-role' : 'f-name'); if (f) f.focus();
  }
  function problems(){
    var p = {};
    if (ST.mode === 'new'){
      if (F.name.trim().length < 3) p.name = 'Enter their full name';
      if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(F.email.trim())) p.email = 'Enter a work e-mail address';
      else if (M.users.some(function(u){ return u.email.toLowerCase() === F.email.trim().toLowerCase() && u.status !== 'Deactivated'; })) p.email = 'Someone already uses this e-mail';
    }
    if (!F.role) p.role = 'Choose a role';
    if (!F.terms.length) p.terms = 'Choose at least one terminal';
    if (F.owners !== '*' && !F.owners.length) p.owners = 'Choose at least one owner';
    return p;
  }
  function form(u){
    var box = $('us-det'), pr = problems(), err = function(k){ return F.tried && pr[k] ? '<span class="ferr">' + pr[k] + '</span>' : ''; };
    var owned = F.role === 'Airline / ULD Owner', r = ROLE[F.role];
    var chk = function(name, val, on, label){ return '<label class="tchk' + (on ? ' on' : '') + '"><input type="checkbox" name="' + name + '" value="' + val + '"' + (on ? ' checked' : '') + '><span>' + label + '</span></label>'; };
    var title = u ? 'Edit access' : 'Invite a person';
    box.innerHTML = '<header class="ih v-busy"><div><div class="iid">' + title + '</div><div class="isub">' + (u ? R.esc(u.name) + ' · ' + u.id : 'They get an e-mail link to set a password') + '</div></div>' + X + '</header>' +
      '<div class="ibody ufrm">' +
        (u ? '' : '<section class="isec"><h4>Who</h4>' +
          '<label class="fld"><span class="lbl">Full name</span><input id="f-name" type="text" autocomplete="off" value="' + R.esc(F.name) + '" placeholder="e.g. Asha Kamat">' + err('name') + '</label>' +
          '<label class="fld"><span class="lbl">Work e-mail</span><input id="f-email" type="email" autocomplete="off" value="' + R.esc(F.email) + '" placeholder="name@company.example">' + err('email') + '</label>' +
          '<label class="fld"><span class="lbl">Organisation</span><select id="f-org">' + ORGS.map(function(o){ return '<option value="' + o + '"' + (F.org === o ? ' selected' : '') + '>' + o + ' · ' + R.esc(M.orgName(o)) + '</option>'; }).join('') + '</select></label></section>') +
        '<section class="isec"><h4>Role</h4><label class="fld"><span class="lbl">Role</span><select id="f-role"><option value="">Choose…</option>' +
          ROLE_NAMES.map(function(x){ return '<option' + (F.role === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>' + err('role') + '</label>' +
          (r ? '<p class="fhint">' + R.esc(r.does) + '</p>' : '') + '</section>' +
        '<section class="isec"><h4>Scope</h4><div class="fld"><span class="lbl">Terminals <button type="button" class="flink" data-f="allt">' + (F.terms.length === M.terminals.length ? 'Clear' : 'All') + '</button></span><div class="tchks">' +
          M.terminals.map(function(t){ return chk('f-t', t.id, F.terms.indexOf(t.id) >= 0, t.name); }).join('') + '</div>' + err('terms') + '</div>' +
          '<div class="fld"><span class="lbl">Owners</span>' +
            (owned ? '<p class="fhint">An airline person sees only their own airline’s units.</p>' : '<div class="seg sm" role="group" aria-label="Owners"><button type="button" class="fbtn" aria-pressed="' + (F.owners === '*') + '" data-f="own-all">All owners</button><button type="button" class="fbtn" aria-pressed="' + (F.owners !== '*') + '" data-f="own-some">Only some</button></div>') +
            (F.owners !== '*' ? '<div class="tchks">' + M.owners.map(function(o){ return chk('f-o', o.code, F.owners.indexOf(o.code) >= 0, o.code + ' · ' + o.name); }).join('') + '</div>' : '') + err('owners') + '</div></section>' +
        '<section class="isec"><h4>Sign-in</h4><label class="isign' + (F.mfa ? ' on' : '') + '"><input type="checkbox" id="f-mfa"' + (F.mfa ? ' checked' : '') + '><span>Require two-step sign-in<i>A code from their phone on every new device</i></span></label></section>' +
      '</div>' +
      '<div class="iacts"><span class="fwhy">' + (F.tried && Object.keys(pr).length ? pr[Object.keys(pr)[0]] : '') + '</span><div class="irow"><button class="abtn" type="button" data-a="fcancel">Cancel</button>' +
        '<button class="abtn prim" type="button" data-a="fsave">' + (u ? 'Save changes' : 'Send invite') + '</button></div></div>';
  }
  /* airline people see only their own airline's units */
  function syncOwners(){ if (F.role === 'Airline / ULD Owner'){ var o = ST.mode === 'edit' ? M.userById[ST.sel].org : F.org; F.owners = isAirline(o) ? [o] : (F.owners === '*' ? [] : F.owners); } }

  function log(u, what, from, to, reason, note){
    (M.userLog = M.userLog || []).push({ at:Date.now(), who:ME, user:u.id, what:what, from:from, to:to, reason:reason, note:note || '' });
    M.saveSoon && M.saveSoon();
  }
  function save(){
    F.tried = true; var pr = problems();
    if (Object.keys(pr).length) return form(ST.mode === 'edit' && M.userById[ST.sel]);
    if (ST.mode === 'new'){
      var n = { id:'U-' + (1001 + M.users.length), name:F.name.trim(), email:F.email.trim(), org:F.org, role:F.role, terminals:F.terms.slice(), owners:F.owners, mfa:F.mfa,
        status:'Invited', last:null, device:'', fails:0, created:Date.now(), lock:null, off:null, reviewed:null, invite:{ at:Date.now(), by:ME, expired:false },
        phone:'—', sign:(function(p){ return p.length > 1 ? p[0][0] + '. ' + p.slice(1).join(' ') : p[0]; })(F.name.trim().split(/\s+/)) };
      M.users.push(n); M.userById[n.id] = n;
      log(n, 'Invited', '—', 'Invited · ' + n.role, 'New person');
      UI.toast('Invite sent', n.name + ' · ' + n.email);
      ST.mode = 'view'; ST.sel = n.id; ST.k = 'all'; return render();
    }
    var u = M.userById[ST.sel], before = { role:u.role, t:termText(u), o:ownText(u), mfa:u.mfa };
    var after = { role:F.role, t:termText({ terminals:F.terms }), o:ownText({ owners:F.owners }), mfa:F.mfa };
    var ch = []; if (before.role !== after.role) ch.push(['Role', before.role, after.role]); if (before.t !== after.t) ch.push(['Terminals', before.t, after.t]);
    if (before.o !== after.o) ch.push(['Owners', before.o, after.o]); if (before.mfa !== after.mfa) ch.push(['Two-step sign-in', before.mfa ? 'On' : 'Off', after.mfa ? 'On' : 'Off']);
    if (!ch.length){ ST.mode = 'view'; UI.toast('Nothing changed', u.name); return panel(); }
    UI.reason({ title:'Change access for ' + u.name, sub:ch.map(function(c){ return c[0]; }).join(' · '),
      from:ch.map(function(c){ return R.esc(c[0] + ': ' + c[1]); }).join('<br>'), to:ch.map(function(c){ return R.esc(c[0] + ': ' + c[2]); }).join('<br>'),
      reasons:['New duties', 'Promotion or move', 'Covering for a colleague', 'Correction', 'Least access needed'], confirm:'Save changes',
      onConfirm:function(reason, note){
        u.role = F.role; u.terminals = F.terms.slice(); u.owners = F.owners; u.mfa = F.mfa;
        ch.forEach(function(c){ log(u, c[0] === 'Role' ? 'Role changed' : c[0] === 'Two-step sign-in' ? 'Two-step sign-in ' + (F.mfa ? 'on' : 'off') : 'Scope changed', c[1], c[2], reason, note); });
        UI.toast('Access changed', u.name + ' · ' + ch.map(function(c){ return c[0].toLowerCase(); }).join(', '));
        ST.mode = 'view'; render();
      } });
  }

  /* account actions — each asks why, and lands in the history */
  function action(a){
    var u = M.userById[ST.sel]; if (!u) return;
    if (a === 'edit') return startForm(u);
    if (a === 'preview'){ SESSION.setViewAs(u.role); UI.toast('Previewing as ' + u.role, 'What they see · nothing you do is stored as them'); return setTimeout(function(){ location.href = '../dashboard.html'; }, 600); }
    if (a === 'resend'){ var was = u.invite.expired; u.invite = { at:Date.now(), by:ME, expired:false }; log(u, 'Invite sent again', was ? 'Expired' : 'Waiting', 'Invited', was ? 'Link expired' : 'Reminder');
      UI.toast('Invite sent', u.email + ' · valid for 7 days'); return render(); }
    if (a === 'reset'){ log(u, 'Password reset link sent', '—', 'Link sent', 'Requested'); u.fails = 0; UI.toast('Reset link sent', u.email + ' · valid for 30 minutes'); return panel(); }
    var D = {
      lock:{ title:'Lock ' + u.name, from:'Active', to:'Locked', danger:true, confirm:'Lock account', reasons:['Lost or stolen device', 'Suspicious sign-in', 'On leave', 'Under investigation'],
        go:function(r){ u.status = 'Locked'; u.lock = { why:'Locked by ' + ME + ' · ' + r.toLowerCase(), at:Date.now() }; } },
      unlock:{ title:'Unlock ' + u.name, from:'Locked', to:'Active', confirm:'Unlock', reasons:['Identity checked', 'Device found', 'Back from leave', 'Locked by mistake'],
        go:function(){ u.status = 'Active'; u.lock = null; u.fails = 0; } },
      off:{ title:'Deactivate ' + u.name, from:state(u), to:'Deactivated', danger:true, confirm:'Deactivate', reasons:['Left the company', 'Moved to another station', 'No longer needs access', 'Access review'],
        go:function(r){ u.status = 'Deactivated'; u.off = { why:r, by:ME, at:Date.now() }; u.lock = null; } },
      react:{ title:'Reactivate ' + u.name, from:'Deactivated', to:'Invited', confirm:'Reactivate', reasons:['Rejoined', 'Deactivated by mistake', 'Back at this station'],
        go:function(){ u.status = 'Invited'; u.off = null; u.invite = { at:Date.now(), by:ME, expired:false }; } },
      keep:{ title:'Keep access for ' + u.name, from:'No sign-in for ' + Math.floor((NOW - (u.last || NOW)) / DAY) + ' days', to:'Reviewed · kept', confirm:'Keep access', reasons:['Seasonal or shift worker', 'On leave, returning', 'Needed for audits', 'Owner contact, signs in rarely'],
        go:function(r){ u.reviewed = { at:Date.now(), by:ME, why:r }; } },
      cancel:{ title:'Cancel the invite for ' + u.name, from:'Invited', to:'Deactivated', danger:true, confirm:'Cancel invite', reasons:['Sent by mistake', 'Wrong e-mail', 'No longer joining'],
        go:function(r){ u.status = 'Deactivated'; u.off = { why:'Invite cancelled · ' + r.toLowerCase(), by:ME, at:Date.now() }; u.invite = null; } }
    }[a];
    if (!D) return;
    UI.reason({ title:D.title, sub:R.esc(u.role + ' · ' + M.orgName(u.org)), from:R.esc(D.from), to:'<b>' + R.esc(D.to) + '</b>', reasons:D.reasons, confirm:D.confirm, danger:D.danger,
      onConfirm:function(reason, note){
        var from = D.from; D.go(reason);
        log(u, { lock:'Locked', unlock:'Unlocked', off:'Deactivated', react:'Reactivated', keep:'Access review · kept', cancel:'Invite cancelled' }[a], from, D.to, reason, note);
        UI.toast(D.confirm.replace(/ account$/, '') + ' · done', u.name);
        render();
      } });
  }

  function select(id){
    ST.sel = id; ST.mode = 'view';
    $('tblwrap').querySelectorAll('tr.sel').forEach(function(x){ x.classList.remove('sel'); });
    var r = id && $('tblwrap').querySelector('tr[data-u="' + id + '"]'); if (r){ r.classList.add('sel'); r.scrollIntoView({ block:'nearest' }); }
    panel();
  }
  function csv(){
    var L = list(), q = function(v){ v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var H = ['User ID', 'Name', 'E-mail', 'Role', 'Organisation', 'Terminals', 'Owners', 'Status', 'Two-step sign-in', 'Last sign-in (UTC)'];
    var body = L.map(function(u){ return [u.id, u.name, u.email, u.role, M.orgName(u.org), termText(u), u.owners === '*' ? 'All' : u.owners.join(' '), state(u), u.mfa ? 'On' : 'Off', u.last ? new Date(u.last).toISOString() : ''].map(q).join(','); });
    var blob = new Blob(['﻿' + H.join(',') + '\n' + body.join('\n')], { type:'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'users-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 500);
    UI.toast('Exported', L.length + ' people · ' + a.download);
  }

  /* ── events ────────────────────────────────────────────────────── */
  $('usreg').addEventListener('click', function(e){
    var k = e.target.closest('button[data-k]'); if (k){ ST.k = k.dataset.k; ST.page = 0; return render(); }
    var pg = e.target.closest('[data-pg]'); if (pg && !pg.disabled){ ST.page += +pg.dataset.pg; $('tblwrap').innerHTML = table(list()); $('pager').innerHTML = pager(list().length); return; }
    var tr = e.target.closest('tr[data-u]'); if (tr) return select(tr.dataset.u);
    var f = e.target.closest('button[data-f]');
    if (f && F){
      if (f.dataset.f === 'allt') F.terms = F.terms.length === M.terminals.length ? [] : M.terminals.map(function(t){ return t.id; });
      if (f.dataset.f === 'own-all') F.owners = '*';
      if (f.dataset.f === 'own-some' && F.owners === '*') F.owners = [];
      return form(ST.mode === 'edit' && M.userById[ST.sel]);
    }
    var a = e.target.closest('[data-a]');
    if (a){
      if (a.dataset.a === 'fsave') return save();
      if (a.dataset.a === 'fcancel'){ ST.mode = 'view'; F = null; if (!ST.sel) return render(); return panel(); }
      return action(a.dataset.a);
    }
    var x = e.target.closest('[data-x]'); if (!x) return;
    if (x.dataset.x === 'csv') return csv();
    if (x.dataset.x === 'new') return startForm(null);
    if (x.dataset.x === 'close'){ ST.mode = 'view'; F = null; return select(null); }
    if (x.dataset.x === 'clear'){ ST.k = 'all'; ST.role = ''; ST.org = ''; ST.term = ''; ST.q = ''; ST.page = 0; return render(); }
  });
  $('usreg').addEventListener('change', function(e){
    var id = e.target.id;
    if (id === 'us-role'){ ST.role = e.target.value; ST.page = 0; return render(); }
    if (id === 'us-org'){ ST.org = e.target.value; ST.page = 0; return render(); }
    if (id === 'us-term'){ ST.term = e.target.value; ST.page = 0; return render(); }
    if (!F) return;
    var u = ST.mode === 'edit' && M.userById[ST.sel];
    if (id === 'f-org'){ F.org = e.target.value; syncOwners(); return form(u); }
    if (id === 'f-role'){ var was = F.role; F.role = e.target.value; if (was === 'Airline / ULD Owner' && F.role !== was) F.owners = '*'; syncOwners();
      if (/Supervisor|Auditor|Controller/.test(F.role)) F.mfa = true; return form(u); }
    if (id === 'f-mfa'){ F.mfa = e.target.checked; return form(u); }
    if (e.target.name === 'f-t'){ var v = e.target.value; F.terms = e.target.checked ? F.terms.concat(v) : F.terms.filter(function(t){ return t !== v; }); return form(u); }
    if (e.target.name === 'f-o'){ var o = e.target.value; F.owners = e.target.checked ? F.owners.concat(o) : F.owners.filter(function(t){ return t !== o; }); return form(u); }
  });
  $('usreg').addEventListener('input', function(e){
    if (e.target.id === 'f-name'){ F.name = e.target.value; return; }
    if (e.target.id === 'f-email'){ F.email = e.target.value; return; }
    if (e.target.id !== 'us-q') return;
    ST.q = e.target.value; ST.page = 0;
    $('tblwrap').innerHTML = table(list()); $('pager').innerHTML = pager(list().length);
    clearTimeout(ST.qt); ST.qt = setTimeout(function(){ var f = $('us-q'), pos = f.selectionStart; render(); var g = $('us-q'); g.focus(); g.setSelectionRange(pos, pos); }, 450);
  });
  document.addEventListener('keydown', function(e){
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey || $('modal')) return;
    if (e.key === 'Escape' && (ST.sel || ST.mode !== 'view')){ ST.mode = 'view'; F = null; return select(null); }
    if (ST.mode !== 'view' || (e.key !== 'j' && e.key !== 'k' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    var L = list(), i = L.findIndex(function(u){ return u.id === ST.sel; }), d = e.key === 'j' || e.key === 'ArrowDown' ? 1 : -1;
    var n = i < 0 ? L[0] : L[Math.max(0, Math.min(L.length - 1, i + d))];
    if (n){ e.preventDefault(); select(n.id); }
  });

  /* deep links: ?id=U-1004 · ?tab=Locked|review|Invited · ?role=ULD Controller · ?org= · ?term= · ?q= · ?new=1 (unknown values are ignored) */
  if (P.get('tab')) ST.k = P.get('tab');
  if (ROLE_NAMES.indexOf(P.get('role')) >= 0) ST.role = P.get('role');
  if (ORGS.indexOf(P.get('org')) >= 0) ST.org = P.get('org');
  if (TERM[P.get('term')]) ST.term = P.get('term');
  if (P.get('q')) ST.q = P.get('q');
  if (P.get('id') && M.userById[P.get('id')]){ ST.sel = P.get('id'); if (!inTab(M.userById[ST.sel], ST.k)) ST.k = M.userById[ST.sel].status === 'Deactivated' ? 'Deactivated' : 'all'; }
  render();
  if (P.get('new')) startForm(null);
})();
