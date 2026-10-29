/* Admin Overview — the landing page of Administration. Not a worklist and
   not a list: it answers "does anything in setup or access need me?" first,
   then shows every setup area as a card with its one key figure, then the
   latest admin changes. Everything links to the screen that fixes it; areas
   whose screen isn't built yet say so instead of linking. */
(function(){
  var M = window.MOCK, $ = function(id){ return document.getElementById(id); };
  var NOW = Date.now(), MIN = 60000, DAY = 864e5;
  var BUILT = {}; (window.NAV || []).forEach(function(s){ (s.items || []).forEach(function(i){ BUILT[i.href] = !!i.built; }); });
  var href = function(h){ return BUILT['admin/' + h.split('?')[0]] || BUILT[h.split('?')[0].replace(/^\.\.\//, '')] ? h : null; };

  var U = M.users || [], RL = M.roleDefs || [];
  var dormant = function(u){ return u.status === 'Active' && u.last && u.last < NOW - 30 * DAY && !(u.reviewed && u.reviewed.at > NOW - 30 * DAY); };
  var SOD = [['wo', 'aprepair'], ['audit', 'apadj'], ['override', 'apover'], ['unserv', 'apwrite']];
  var conflict = function(r){ return !r.locked && (SOD.some(function(s){ return r.grants[s[0]] === 2 && r.grants[s[1]] === 2; }) || r.grants.users === 2); };
  /* settings not signed off yet — same rule as Thresholds Management */
  var pend = (M.thrDefs || []).filter(function(d){ var v = (M.thrVals || {})[d.k] != null ? M.thrVals[d.k] : d.def, s = (M.thrSigned || {})[d.k];
    return !(s && (s.v === undefined ? v === d.def : s.v === v)); }).length;
  var lag = (M.integrations || []).filter(function(i){ return (i.s === 'p2' || i.s === 'p1') && !i.paused; });   /* planned ('none') and paused aren't problems */
  /* the same camera list as Camera & Model Health (restored ones count as online) */
  var cam = (function(){ var CS = M.camState || { restored:{} }, C = (M.cams || []).map(function(c){ return CS.restored && CS.restored[c.id] ? 'Online' : c.status; });
    return C.length ? { total:C.length, offline:C.filter(function(x){ return x === 'Offline'; }).length, degraded:C.filter(function(x){ return x === 'Degraded'; }).length } : { total:(M.cameras || {}).total, offline:(M.cameras || {}).offline, degraded:(M.cameras || {}).degraded }; })();

  /* ── what needs an admin now — most serious first ─────────────── */
  function attention(){
    var A = [];
    var n = function(f){ return U.filter(f).length; };
    var ap = (M.approvals || []).length;
    if (ap) A.push(['p2', 'stamp', ap + ' approval' + (ap > 1 ? 's' : '') + ' waiting for a decision', 'Repairs, write-offs and inventory adjustments held until someone decides', 'approvals.html', 'Decide']);
    var lk = n(function(u){ return u.status === 'Locked'; });
    if (lk) A.push(['p1', 'lock', lk + ' locked account' + (lk > 1 ? 's' : ''), 'They can’t sign in until someone checks who they are and unlocks them', 'users.html?tab=Locked', 'Review']);
    var dc = RL.filter(conflict).length;
    if (dc) A.push(['p1', 'role', dc + ' role' + (dc > 1 ? 's' : '') + ' with a duty conflict', 'The same people can raise and approve the same thing', 'roles.html?tab=conflict', 'Review']);
    var dm = n(dormant);
    if (dm) A.push(['p2', 'users', dm + ' account' + (dm > 1 ? 's' : '') + ' with no sign-in for 30 days', 'Access review — keep each one with a reason, or deactivate it', 'users.html?tab=review', 'Review']);
    var ex = n(function(u){ return u.status === 'Invited' && u.invite && u.invite.expired; });
    if (ex) A.push(['p3', 'mail', ex + ' invite' + (ex > 1 ? 's' : '') + ' expired', 'Never used — send a new link or cancel the invite', 'users.html?tab=Invited', 'Resend']);
    var mf = n(function(u){ return u.status === 'Active' && !u.mfa; });
    if (mf) A.push(['p3', 'shield', mf + ' active ' + (mf > 1 ? 'people' : 'person') + ' without two-step sign-in', 'Turn it on from Edit access for each of them', 'users.html', 'Open']);
    lag.forEach(function(i){ A.push(['p2', 'plug', i.n + ' · ' + i.d.toLowerCase(), 'Last message ' + i.r + ' ago — the record may lag behind what happened', 'integrations.html', 'Check']); });
    if (cam.offline || cam.degraded) A.push(['p2', 'camera', cam.offline + ' camera' + (cam.offline > 1 ? 's' : '') + ' offline · ' + cam.degraded + ' degraded', 'Zones they cover fall back to manual capture', '../cv-health.html', 'Open']);
    if (pend) A.push(['p3', 'sliders', pend + ' setting' + (pend > 1 ? 's' : '') + ' waiting for sign-off', 'Confidence bands, alert clocks, SLAs and KPI norms nobody has signed off yet', 'thresholds.html?tab=pending', 'Review']);
    var RK = { p1:0, p2:1, p3:2 };
    return A.map(function(a, i){ return [a, i]; }).sort(function(x, y){ return RK[x[0][0]] - RK[y[0][0]] || x[1] - y[1]; }).map(function(x){ return x[0]; });
  }

  /* ── setup areas, grouped ──────────────────────────────────────── */
  function areas(){
    var act = U.filter(function(u){ return u.status === 'Active'; }).length;
    var zones = (M.zones || []).length, types = (M.types || []).length;
    return [
      ['Access', [
        ['users', 'User Management', 'users.html', act + ' active', U.length + ' accounts · ' + U.filter(function(u){ return u.status === 'Invited'; }).length + ' invites waiting', 'custody'],
        ['role', 'Role Management', 'roles.html', RL.length + ' roles', (M.permList || []).length + ' permissions · ' + RL.filter(function(r){ return !r.builtin; }).length + ' custom', 'custody'],
        ['menu', 'Menu Assignment', 'menu-assignment.html', RL.length + ' roles', Object.keys(M.menuVis || {}).length + ' changed from the default menu', 'custody']
      ]],
      ['Rules', [
        ['sliders', 'Thresholds Management', 'thresholds.html', (M.thrDefs || []).length + ' settings', pend + ' waiting for sign-off · bands, dwell, SLAs, KPI norms', 'review'],
        ['types', 'Source Precedence', 'source-precedence.html', (M.srcPrec || []).length ? M.srcPrec.length + ' attributes' : '5 attributes', 'which source wins when they disagree', 'review'],
        ['bell', 'Alert Rules', 'alert-rules.html', Object.keys((window.PRI || {}).TYPES || {}).filter(function(k){ return k !== 'Misplaced ULD'; }).length + ' alert types', 'trigger, severity, who gets it, escalation', 'review'],
        ['list', 'Inspection Checklists', 'checklists.html', types + ' ULD types', 'items and evidence per type', 'review'],
        ['stamp', 'Approvals', 'approvals.html', (M.approvals || []).length + ' waiting', 'repairs, write-offs, adjustments, overrides', 'approval']
      ]],
      ['Master data', [
        ['types', 'ULD Types', 'uld-types.html', types + ' types', 'contour, base, weights and which aircraft, deck and positions they fit', 'insp'],
        ['owner', 'Owners & Operators', 'owners.html', (M.owners || []).length + ' owners', (M.handlers || []).length + ' ground handlers', 'insp'],
        ['pin', 'Locations & Zones', 'locations.html', zones + ' zones', (M.terminals || []).length + ' areas · ' + (M.zones || []).reduce(function(a, z){ return a + (z.subs || []).length; }, 0) + ' sub-zones · ' + (M.zones || []).reduce(function(a, z){ return a + (M.fenceOf && M.fenceOf(z.id) ? 1 : 0) + (z.subs || []).filter(function(x){ return M.fenceOf && M.fenceOf(z.id, x.id); }).length; }, 0) + ' geofences', 'insp'],
        ['types', 'Statuses', 'statuses.html', (M.statuses || []).filter(function(x){ return !x.off; }).length + ' values', (M.STATUS_DIMS || []).length + ' dimensions · serviceability, operational, maintenance, reconciliation, flags', 'insp'],
        ['camera', 'Cameras & Coverage', 'cameras.html', cam.total + ' cameras', (cam.total - cam.offline - cam.degraded) + ' online · ' + cam.offline + ' offline · ' + cam.degraded + ' degraded', 'insp']
      ]],
      ['System', [
        ['plug', 'Integrations', 'integrations.html', (M.integrations || []).filter(function(i){ return i.s !== 'none'; }).length + ' connections', lag.length ? lag.length + ' lagging' : 'all in sync', 'cam'],
        ['archive', 'Data Retention', 'retention.html', (M.retention || []).length ? M.retention.length + ' data classes' : '12 data classes', ((M.retention || []).filter(function(r){ return r.hold; }).length || 'none') + ' on legal hold · audit trail append-only', 'cam']
      ]]
    ];
  }
  function recent(){
    var L = [];
    (M.userLog || []).forEach(function(l){ var u = U.filter(function(x){ return x.id === l.user; })[0]; L.push({ at:l.at, who:l.who, what:l.what + (l.to && l.what !== 'Invited' ? ' · ' + l.to : ''), obj:u ? u.name : l.user, link:'users.html?id=' + l.user }); });
    (M.menuLog || []).forEach(function(l){ L.push({ at:l.at, who:l.who, what:l.what + ' · ' + l.to, obj:l.role + ' · menu', link:'menu-assignment.html?role=' + encodeURIComponent(l.role) }); });
    (M.roleLog || []).forEach(function(l){ L.push({ at:l.at, who:l.who, what:l.what + (l.to ? ' · ' + l.to : ''), obj:l.name || l.role, link:'roles.html?id=' + l.role }); });
    (M.setupLog || []).forEach(function(l){ L.push({ at:l.at, who:l.who, what:l.what, obj:l.title + ' · ' + l.name, link:l.href ? l.href.replace(/^admin\//, '') : 'index.html' }); });   /* setup lists: types, zones, statuses… */
    return L.sort(function(a, b){ return b.at - a.at; }).slice(0, 6);
  }

  var ic = function(k){ k = { lock:'shield', mail:'users' }[k] || k; return window.icon && ICONS[k] ? icon(ICONS[k], 17) : ''; };
  function render(){
    var A = attention(), red = A.filter(function(a){ return a[0] === 'p1'; }).length;
    $('ov').innerHTML = '<header><h2 id="h-ov">Admin Overview</h2><span class="hint">' + (M.airport ? M.airport.code + ' · ' : '') + A.length + ' thing' + (A.length === 1 ? '' : 's') + ' to look at' + (red ? ' · <b class="p1">' + red + ' urgent</b>' : '') + '</span><span class="sp"></span>' +
        (href('users.html?new=1') ? '<a class="abtn" href="users.html?new=1">+ Invite person</a>' : '') + '<a class="abtn" href="../audit-log.html?type=user&amp;period=7d">Admin changes →</a></header>' +
      '<div class="pbody ad-body">' +
        '<section class="rsec"><h4>Needs your attention · ' + A.length + '</h4><div class="adl">' + A.map(function(a){
          var h = href(a[4]);
          return (h ? '<a class="adr t-' + a[0] + '" href="' + h + '">' : '<div class="adr t-' + a[0] + ' off">') +
            '<i class="adi">' + ic(a[1]) + '</i><span class="adt"><b>' + R.esc(a[2]) + '</b><span>' + R.esc(a[3]) + '</span></span>' +
            (h ? '<span class="go">' + a[5] + ' →</span></a>' : '<span class="soon">Screen coming</span></div>');
        }).join('') + '</div></section>' +
        areas().map(function(g){
          return '<section class="rsec"><h4>' + g[0] + '</h4><div class="adg">' + g[1].map(function(c){
            var h = href(c[2]);
            return (h ? '<a class="adc c-' + c[5] + '" href="' + h + '">' : '<div class="adc c-' + c[5] + ' off">') +
              '<span class="adh"><i class="adi">' + ic(c[0]) + '</i><b>' + c[1] + '</b></span><span class="adv">' + R.esc(c[3]) + '</span><span class="ads">' + R.esc(c[4]) + '</span>' +
              '<span class="adf">' + (h ? '<span class="go">Open →</span>' : '<span class="soon">Screen coming</span>') + '</span>' + (h ? '</a>' : '</div>');
          }).join('') + '</div></section>';
        }).join('') +
        (function(){ var L = recent(); return L.length ? '<section class="rsec"><h4>Latest admin changes</h4><ol class="adlog">' + L.map(function(l){
          return '<li><span class="t">' + R.ago((NOW - l.at) / MIN) + '</span><a href="' + l.link + '">' + R.esc(l.obj) + '</a><span class="x">' + R.esc(l.what) + '</span><span class="w">' + R.esc(l.who) + '</span></li>'; }).join('') + '</ol></section>' : ''; })() +
      '</div>';
  }
  render();
})();
