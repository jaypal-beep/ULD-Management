/* Transfers & Custody — hand ULDs between parties with proof.
   Same two steps as the other worklists, plus a guided "New transfer":
     1. Overview — + New transfer, tiles (waiting · disputed · no camera proof ·
        completed 24 h · custody mismatch), then transfers as cards, or
        "Who holds what" (units per party, transfers in and out).
     2. One transfer — the handover (giver ✓ → receiver), the units with their
        condition and camera sighting, evidence and timeline (left); the
        question and Accept · Dispute · Cancel (right). Custody changes only
        when the receiver accepts; the owner never changes (BR-015).
     New — who (type worked out, interline checked against agreements) ·
        where · which units (only units the giver holds; blocked ones say why) ·
        condition check · send for acceptance.
   FR-003 · FR-035 · FR-046 · BR-006 · BR-015 · LUC */
(function(){
  var M = window.MOCK, $ = function(id){ return document.getElementById(id); };
  var P = new URLSearchParams(location.search);
  var ME = (window.SESSION && SESSION.user) || 'Master Admin';
  var ST = { mode:'list', view:'cards', f:'open', q:'', party:'', id:null, nw:null };
  var MIN = 60000, SLOW = 120;                 /* waiting longer than 2 h = late (to be agreed) */

  var SCK = { Pending:'missing', Disputed:'damage', Completed:'insp', Cancelled:'other' };
  var SLABEL = { Pending:'Waiting for acceptance', Disputed:'Disputed', Completed:'Completed', Cancelled:'Cancelled' };
  function byId(id){ return M.ulds.filter(function(u){ return u.id === id; })[0]; }
  function T(id){ return M.transfers.filter(function(t){ return t.id === id; })[0]; }
  function ago(at){ return R.ago((Date.now() - at) / MIN); }
  function waitMin(t){ return (Date.now() - t.created.at) / MIN; }
  function recent(t){ return t.status === 'Pending' || t.status === 'Disputed' || Date.now() - ((t.accepted || t.cancelled || t.created).at) < 24 * 60 * MIN; }
  function party(code){ return '<b class="mono">' + code + '</b> <span>' + R.esc(M.partyName(code)) + '</span>'; }
  function log(t, what){ t.log.push({ at:Date.now(), what:what, who:ME }); }
  var FILTERS = {
    open:     { label:'All open', fn:function(t){ return t.status === 'Pending' || t.status === 'Disputed'; } },
    pending:  { label:'Waiting for acceptance', fn:function(t){ return t.status === 'Pending'; } },
    disputed: { label:'Disputed', fn:function(t){ return t.status === 'Disputed'; } },
    nocam:    { label:'No camera proof', fn:function(t){ return !t.cam && t.status !== 'Cancelled' && recent(t); } },
    done:     { label:'Completed 24 h', fn:function(t){ return t.status === 'Completed' && recent(t); } }
  };
  function order(a, b){
    var r = { Disputed:0, Pending:1, Completed:2, Cancelled:3 };
    if (r[a.status] !== r[b.status]) return r[a.status] - r[b.status];
    if (a.status === 'Pending' || a.status === 'Disputed') return a.created.at - b.created.at;          /* oldest waiting first */
    return ((b.accepted || b.cancelled || b.created).at) - ((a.accepted || a.cancelled || a.created).at);
  }
  function matchQ(t){
    var q = ST.q.replace(/\s+/g, '').toUpperCase(); if (!q) return true;
    return (t.id + t.luc + t.from + t.to + M.partyName(t.from) + M.partyName(t.to) + t.ulds.join('')).replace(/\s+/g, '').toUpperCase().indexOf(q) >= 0;
  }
  function inParty(t){ return !ST.party || t.from === ST.party || t.to === ST.party; }
  /* transfers left by the search and the party — the tiles count inside these */
  function scoped(){ return M.transfers.filter(function(t){ return inParty(t) && matchQ(t); }); }
  function list(){ return scoped().filter(FILTERS[ST.f].fn).sort(order); }
  /* the list view lives in the URL (?f= ?view= ?q= ?party=), so Back and reload return to it */
  function listURL(){
    var p = new URLSearchParams();
    if (ST.f !== 'open') p.set('f', ST.f); if (ST.view !== 'cards') p.set('view', ST.view); if (ST.party) p.set('party', ST.party); if (ST.q) p.set('q', ST.q);
    var qs = p.toString(); return location.pathname + (qs ? '?' + qs : '');
  }
  function readQ(Q){
    ST.f = FILTERS[Q.get('f')] ? Q.get('f') : 'open'; ST.view = Q.get('view') === 'parties' ? 'parties' : 'cards';
    ST.party = (Q.get('party') || '').toUpperCase(); ST.q = Q.get('q') || '';
  }

  /* ── step 1 · overview ──────────────────────────────────────────── */
  function renderOverview(){
    $('ov').innerHTML = '<header class="iov-h"><div><h2 id="h-ov">Transfers & Custody</h2><p class="vq-sub">Hand ULDs between parties with proof — custody changes only when the receiver accepts</p></div>' +
        '<button type="button" class="abtn prim istart" data-new="1" title="Hand units to another party"><span>+ New transfer</span></button></header>' +
      '<div class="iov-k" id="tr-k">' + tiles() + '</div>' +
      '<div class="iov-bar"><span class="seg sm" role="group" aria-label="View">' + [['cards', 'Transfers'], ['parties', 'Who holds what']].map(function(v){
          return '<button type="button" class="fbtn" data-view="' + v[0] + '" aria-pressed="' + (ST.view === v[0]) + '">' + v[1] + '</button>'; }).join('') + '</span>' +
        '<span class="tr-hint" id="tr-hint">' + hint() + '</span><span class="sp"></span>' +
        '<label class="wsrch"><input id="tr-q" type="search" placeholder="Transfer, LUC, ULD or party" aria-label="Find a transfer" autocomplete="off" value="' + R.esc(ST.q) + '"></label></div>' +
      '<div class="iov-t" id="tr-body">' + (ST.view === 'parties' ? parties() : cards(list())) + '</div>';
  }
  function hint(){
    return (ST.party && ST.view === 'cards' ? '<span class="rchip">' + party(ST.party) + ' <button type="button" data-party="" aria-label="Show every party">×</button></span>' : '') +
      (ST.view === 'cards' ? '<span class="ihint"><b>' + list().length + '</b> ' + FILTERS[ST.f].label.toLowerCase() + (ST.f === 'open' ? ' · disputed first, then oldest waiting' : '') + '</span>' : '<span class="ihint">units each party holds on the ground now</span>') +
      (ST.f !== 'open' && ST.view === 'cards' ? '<button type="button" class="lnk" data-f="open">Show all open</button>' : '');
  }
  function tiles(){
    var A = scoped(), open = A.filter(FILTERS.open.fn), pend = A.filter(FILTERS.pending.fn), disp = A.filter(FILTERS.disputed.fn);
    var late = pend.filter(function(t){ return waitMin(t) > SLOW; }), nocam = A.filter(FILTERS.nocam.fn), done = A.filter(FILTERS.done.fn);
    var mism = M.ulds.filter(function(u){ return u.flags.indexOf('Custody mismatch') >= 0; });
    var units = done.reduce(function(n, t){ return n + t.ulds.length; }, 0);
    var oldest = pend.slice().sort(function(a, b){ return a.created.at - b.created.at; })[0];
    var tile = function(k, label, n, s, ck, red){
      return '<button type="button" class="itile' + (ck ? ' c-' + ck : ' all') + (ST.f === k ? ' on' : '') + '" data-f="' + k + '" aria-pressed="' + (ST.f === k) + '">' +
        '<span class="tl">' + label + '</span><b>' + n + '</b><span class="ts' + (red ? ' p1' : '') + '">' + s + '</span></button>';
    };
    return tile('open', 'Open transfers', open.length, open.length ? (late.length ? late.length + ' waiting over 2 h' : 'all on time') : 'nothing open', null, late.length) +
        tile('pending', 'Waiting for acceptance', pend.length, oldest ? 'oldest ' + R.ago(waitMin(oldest)).replace(' ago', '') : 'none', 'missing', late.length) +
        tile('disputed', 'Disputed', disp.length, disp.length ? 'needs a decision' : 'none', 'damage', disp.length) +
        tile('nocam', 'No camera proof', nocam.length, 'receiver’s acceptance is the proof', 'cam') +
        tile('done', 'Completed 24 h', done.length, units + ' units changed hands', 'insp') +
        '<a class="itile c-custody" href="alerts.html?cat=custody"><span class="tl">Custody mismatch</span><b>' + mism.length + '</b><span class="ts' + (mism.length ? ' p1' : '') + '">units with an owner not agreed →</span></a>';
  }
  function cards(L){
    if (!L.length){
      var why = [ST.q ? '“' + R.esc(ST.q) + '”' : '', ST.party ? R.esc(M.partyName(ST.party)) : '', ST.f !== 'open' ? FILTERS[ST.f].label.toLowerCase() : ''].filter(Boolean).join(' · ');
      return '<div class="iq-empty big"><b>' + (why ? 'No transfers match' : 'Nothing open') + '</b><span>' + (why ? 'Nothing for ' + why + '.' : 'Every transfer is settled. Start one with + New transfer.') + '</span>' +
        (why ? '<span><button type="button" class="lnk" data-clear="1">Clear filters</button></span>' : '') + '</div>';
    }
    return '<div class="icards trcards" role="list">' + L.map(card).join('') + '</div>';
  }
  /* transfer card (redesigned 27 Oct 2026, the flight card's family — a handover reads like a route):
     icon tile · transfer ID + kind · status chip  →  giver ━ box ━ receiver, their names under  →  the units in a soft
     panel  →  number-first columns (waiting / accepted · where · camera proof)  →  footer: the dispute (light red) or
     who has to act · Open → */
  var TIC = {
    hand:'<path d="M7 7h11l-3-3M17 17H6l3 3"/>',
    back:'<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/>'
  };
  var BOX = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/></svg>';
  var CHIP = { Pending:'p2', Disputed:'p1', Completed:'ok', Cancelled:'' };
  function tic(kind){ return '<span class="tc-ic" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' + (/owner/i.test(kind || '') ? TIC.back : TIC.hand) + '</svg></span>'; }
  function card(t){
    var w = waitMin(t), open = t.status === 'Pending' || t.status === 'Disputed', late = open && w > SLOW;
    var col = function(v, k, cls){ return '<span' + (cls ? ' class="' + cls + '"' : '') + '><b>' + v + '</b><em>' + k + '</em></span>'; };
    var time = t.status === 'Completed' ? col(R.ago((Date.now() - t.accepted.at) / MIN).replace(' ago', ''), 'Accepted') : t.status === 'Cancelled' ? col(R.ago((Date.now() - t.cancelled.at) / MIN).replace(' ago', ''), 'Cancelled') :
      col(R.ago(w).replace(' ago', ''), 'Waiting', late ? 'p1' : t.status === 'Pending' && w > 60 ? 'p2' : '');
    var foot = t.status === 'Disputed' && t.dispute ? '<span class="tf-n p1" title="' + R.esc(t.dispute.reason) + '">⚑ ' + R.esc(t.dispute.reason) + '</span>' :
      t.status === 'Pending' ? '<span class="tf-n' + (late ? ' p1' : '') + '">Waiting for ' + t.to + ' to accept</span>' :
      t.status === 'Completed' ? '<span class="tf-n ok">✓ Custody with ' + t.to + '</span>' : '<span class="tf-n">Cancelled · custody stays with ' + t.from + '</span>';
    return '<button type="button" class="iqc trc s-' + t.status.toLowerCase() + '" role="listitem" data-open="' + t.id + '">' +
      '<span class="tc-top">' + tic(t.kind) +
        '<span class="tc-id"><b>' + t.id + '</b><span>' + R.esc(t.kind) + '</span></span>' +
        '<span class="sb ' + CHIP[t.status] + '" title="' + SLABEL[t.status] + '">' + (t.status === 'Pending' ? 'Waiting' : SLABEL[t.status]) + '</span></span>' +
      '<span class="tc-route"><b>' + t.from + '</b><span class="tc-path">' + BOX + '</span><b>' + t.to + '</b></span>' +
      '<span class="tc-sub"><span>' + R.esc(M.partyName(t.from)) + '</span><span>' + R.esc(M.partyName(t.to)) + '</span></span>' +
      '<span class="tc-u" title="' + R.esc(t.ulds.map(R.uldId).join(', ').replace(/<[^>]+>/g, '')) + '"><b>' + t.ulds.length + ' unit' + (t.ulds.length > 1 ? 's' : '') + '</b><span>' + t.ulds.slice(0, 3).map(R.uldId).join(', ') + (t.ulds.length > 3 ? ' +' + (t.ulds.length - 3) : '') + '</span></span>' +
      '<span class="tc-st">' + time + col(R.esc(R.zoneName(t.zone)), 'Where') + col(t.cam ? '<span title="Seen at handover · ' + t.cam.cam + '">✓ Seen</span>' : 'None', 'Camera proof', t.cam ? 'ok' : 'z') + '</span>' +
      '<span class="tc-foot">' + foot + '<span class="go">Open <i>→</i></span></span></button>';
  }
  /* who holds what: every party holding units on the ground, with what is moving in and out */
  function parties(){
    var hold = {}, owners = {};
    M.ulds.forEach(function(u){
      if (u.zone === 'FLT' || u.ops === 'Retired') return;
      hold[u.custodian] = (hold[u.custodian] || 0) + 1;
      (owners[u.custodian] = owners[u.custodian] || {})[u.owner] = (owners[u.custodian][u.owner] || 0) + 1;
    });
    var codes = Object.keys(hold).concat(M.transfers.map(function(t){ return t.to; })).filter(function(c, i, a){ return a.indexOf(c) === i; })
      .filter(function(c){ var q = ST.q.replace(/\s+/g, '').toUpperCase(); return !q || (c + M.partyName(c)).replace(/\s+/g, '').toUpperCase().indexOf(q) >= 0; })
      .sort(function(a, b){ return (hold[b] || 0) - (hold[a] || 0); });
    var cnt = function(c, fn){ return M.transfers.filter(function(t){ return fn(t, c); }).length; };
    if (!codes.length) return '<div class="iq-empty big"><b>No party matches “' + R.esc(ST.q) + '”</b><span>Search by party code or name.</span><span><button type="button" class="lnk" data-clear="1">Clear search</button></span></div>';
    /* one card per party (redesigned 27 Oct 2026, the transfer card's family): party tile · name · kind  →  units held
       now (the hero)  →  whose units, in a soft panel  →  coming in · going out · disputed  →  Open transfers → */
    return '<div class="icards trcards" role="list">' + codes.map(function(c){
        var O = owners[c] || {}, top = Object.keys(O).sort(function(a, b){ return O[b] - O[a]; });
        var inn = cnt(c, function(t, c){ return t.to === c && t.status === 'Pending'; }), out = cnt(c, function(t, c){ return t.from === c && t.status === 'Pending'; });
        var dsp = cnt(c, function(t, c){ return (t.to === c || t.from === c) && t.status === 'Disputed'; });
        var col = function(v, k, cls){ return '<span' + (cls ? ' class="' + cls + '"' : '') + '><b>' + v + '</b><em>' + k + '</em></span>'; };
        return '<button type="button" class="iqc trc tpc" role="listitem" data-pick="' + c + '">' +
          '<span class="tc-top">' + pmark(c) + '<span class="tc-id"><b class="pn">' + R.esc(M.partyName(c)) + '</b><span>' + c + ' · ' + (M.isHandler(c) ? 'Ground handler' : 'Airline') + '</span></span></span>' +
          '<span class="tp-n"><b>' + (hold[c] || 0) + '</b> unit' + ((hold[c] || 0) === 1 ? '' : 's') + ' held now</span>' +
          '<span class="tc-u tp-own">' + (top.length ? top.slice(0, 4).map(function(o){ return '<i>' + o + ' <b>' + O[o] + '</b></i>'; }).join('') + (top.length > 4 ? '<i title="' + R.esc(top.slice(4).map(function(o){ return o + ' ' + O[o]; }).join(' · ')) + '">+' + (top.length - 4) + '</i>' : '') : '<span class="mute">Holds no units on the ground</span>') + '</span>' +
          '<span class="tc-st">' + col(inn, 'Coming in', inn ? '' : 'z') + col(out, 'Going out', out ? '' : 'z') + col(dsp, 'Disputed', dsp ? 'p1' : 'z') + '</span>' +
          '<span class="tc-foot"><span class="tf-n">' + (inn + out + dsp ? (inn + out + dsp) + ' open transfer' + (inn + out + dsp > 1 ? 's' : '') : 'No open transfers') + '</span><span class="go">Transfers <i>→</i></span></span></button>';
      }).join('') + '</div>';
  }
  /* a party's tile: the airline's own mark when we have it (as on Flights), else its code on the theme colour */
  var LOGO = { '6E':1, 'AI':1, 'QP':1, 'SG':1, 'EK':1, 'EY':1, 'QR':1, 'SQ':1, 'BA':1, 'LH':1, 'AC':1 };
  function pmark(c){
    return LOGO[c] ? '<span class="tc-ic logo" aria-hidden="true"><img src="../assets/airlines/' + c + '.png" alt=""></span>' : '<span class="tc-ic tp-cd" aria-hidden="true">' + R.esc(c) + '</span>';
  }

  /* ── step 2 · one transfer ──────────────────────────────────────── */
  function open(id){
    if (!T(id)) return back();
    ST.id = id; ST.mode = 'one';
    UI.hist('?id=' + id, 1);
    render(); window.scrollTo(0, 0);
  }
  function back(){
    if (UI.histBack()) return;   /* opened from the list: Back returns to it through history */
    ST.mode = 'list'; ST.id = null; ST.nw = null;
    UI.hist(listURL());
    render();
  }
  function step(d){
    var L = list(), i = L.findIndex(function(t){ return t.id === ST.id; }), n = L[Math.max(0, Math.min(L.length - 1, i + d))];
    if (n && n.id !== ST.id) open(n.id);
  }
  function header(t){
    var L = list(), pos = L.findIndex(function(x){ return x.id === t.id; });
    /* one line (27 Oct 2026): back · icon tile · transfer ID · kind · status · camera proof · pager — the rest is in the strip */
    return '<header class="ihd tdh">' + backBtn('All transfers') + tic(t.kind) +
      '<div class="ihd-m"><div class="ihd-1"><h2 id="h-t" class="ihd-id">' + t.id + '</h2><span class="tdh-k">' + R.esc(t.kind) + '</span>' +
          '<span class="sb ' + CHIP[t.status] + '">' + SLABEL[t.status] + '</span>' +
          (t.cam ? '<span class="sb ok">✓ Camera proof</span>' : '<span class="sb">No camera proof</span>') + '</div></div>' +
      '<div class="ihd-a">' + (pos >= 0 ? '<span class="ipager"><button type="button" data-nav="prev" aria-label="Previous transfer" title="Previous · K"' + (pos > 0 ? '' : ' disabled') + '>‹</button>' +
          '<span>' + (pos + 1) + ' <i>of</i> ' + L.length + '</span>' +
          '<button type="button" data-nav="next" aria-label="Next transfer" title="Next · J"' + (pos < L.length - 1 ? '' : ' disabled') + '>›</button></span>' : '') + '</div></header>';
  }
  function backBtn(t){ return '<button type="button" class="iback" data-nav="back" aria-label="' + t + '" title="' + t + ' · Esc"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>'; }
  function renderOne(){
    var t = T(ST.id), U = t.ulds.map(byId).filter(Boolean);
    var recv = t.status === 'Completed' ? '<span class="hs ok">✓ Accepted by ' + R.esc(t.accepted.by) + ' · ' + ago(t.accepted.at) + '</span>' :
      t.status === 'Disputed' ? '<span class="hs no">⚑ Disputed by ' + R.esc(t.dispute.by) + ' · ' + ago(t.dispute.at) + '</span>' :
      t.status === 'Cancelled' ? '<span class="hs mute">Cancelled · ' + ago(t.cancelled.at) + '</span>' :
      '<span class="hs wait">Waiting for acceptance · ' + R.ago(waitMin(t)).replace(' ago', '') + '</span>';
    var agree = t.kind === 'Interline' || !M.isHandler(t.to) ? U.filter(function(u){ return !M.isHandler(t.to) && t.to !== u.owner && !M.mayFly(t.to, u.owner); }) : [];
    $('tmain').innerHTML = header(t) +
      '<div class="tm-b">' +
        /* the handover as a route, on a soft strip: giver ━ box ━ receiver (each with its step), then where · receipt · units */
        '<section class="td-strip" aria-label="Handover"><div class="td-route">' +
            '<span class="td-pt"><em class="k">From · gives</em><b>' + t.from + '</b><em>' + R.esc(M.partyName(t.from)) + '</em><span class="hs ok">✓ Sent by ' + R.esc(t.created.by) + ' · ' + ago(t.created.at) + '</span></span>' +
            '<span class="tc-path">' + BOX + '</span>' +
            '<span class="td-pt r"><em class="k">To · receives</em><b>' + t.to + '</b><em>' + R.esc(M.partyName(t.to)) + '</em>' + recv + '</span></div>' +
          '<span class="td-z"><b>' + R.esc(R.zoneName(t.zone)) + '</b><em>Where</em></span>' +
          '<span class="td-z"><b>' + t.luc + '</b><em>Receipt</em></span>' +
          '<span class="td-z"><b>' + t.ulds.length + '</b><em>Unit' + (t.ulds.length > 1 ? 's' : '') + '</em></span></section>' +
        (t.status === 'Disputed' ? '<div class="td-alert"><span class="ci" aria-hidden="true">⚑</span><div><b>' + R.esc(t.dispute.reason) + '</b><span>Raised by ' + R.esc(t.dispute.by) + ' for ' + R.esc(M.partyName(t.to)) + ' · custody stays with ' + R.esc(M.partyName(t.from)) + ' until it is settled</span></div></div>' : '') +
        '<section class="asec">' +
          (agree.length ? '<div class="warnbox">⚠ ' + R.esc(M.partyName(t.to)) + ' has no interline agreement for ' + agree.map(function(u){ return u.owner; }).filter(function(o, i, a){ return a.indexOf(o) === i; }).join(', ') + ' units — accepting raises a custody mismatch.</div>' : '') + '</section>' +
        '<section class="asec"><h4>Units · ' + U.length + '</h4><div class="td-tw"><table class="tbl tunits"><thead><tr><th>ULD</th><th>Type · owner</th><th>Condition at handover</th><th>Now</th><th>Held by</th><th>Camera</th></tr></thead><tbody>' +
          U.map(function(u, i){
            return '<tr><td>' + R.uldLink(u.id) + '</td><td>' + u.type + ' · ' + u.owner + '</td><td>' + R.sb(t.cond[i] || 'Serviceable', (t.cond[i] || 'Serviceable') === 'Serviceable' ? 'ok' : 'p1') + '</td>' +
              '<td>' + R.serv(u.serv) + '</td><td class="m">' + u.custodian + '</td>' +
              '<td class="m">' + (t.cam ? '<span class="ok">✓ ' + clock(t.cam.at + i * 9000) + '</span>' : '<span class="mute">—</span>') + '</td></tr>';
          }).join('') + '</tbody></table></div></section>' +
        '<section class="asec"><h4>Evidence</h4>' + (t.cam && U[0] ?
          '<div class="aev"><figure>' + R.still({ id:U[0].id, pallet:U[0].cat === 'Pallet', conf:94, cam:t.cam.cam, caption:ago(t.cam.at) }) + '<figcaption>' + t.cam.cam + ' · ' + R.esc(R.zoneName(t.zone)) + ' · ' + U.length + ' unit' + (U.length > 1 ? 's' : '') + ' read at the handover point</figcaption></figure></div>' :
          '<p class="anote">No camera covers this handover point, so the receiver’s acceptance and the signed ' + t.luc + ' are the proof.</p>') + '</section>' +
        timeline(t) +
      '</div>';
    $('tside').innerHTML = side(t);
  }
  function clock(at){ var d = new Date(at + (SHELL.tz() === 'IST' ? 330 * MIN : 0)); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); }
  function timeline(t){
    var H = [{ at:t.created.at, what:'Sent for acceptance · ' + t.luc + ' issued', who:t.created.by }];
    if (t.cam) H.push({ at:t.cam.at, what:'Seen at the handover point · ' + t.cam.cam, who:'Vision' });
    if (t.dispute) H.push({ at:t.dispute.at, what:'Disputed · ' + t.dispute.reason, who:t.dispute.by });
    if (t.accepted) H.push({ at:t.accepted.at, what:'Accepted · custody moved to ' + t.to, who:t.accepted.by });
    if (t.cancelled) H.push({ at:t.cancelled.at, what:'Cancelled · ' + t.cancelled.reason, who:t.cancelled.by });
    H = H.concat(t.log).sort(function(a, b){ return b.at - a.at; });
    /* the shared unit timeline (render.js R.timeline): day groups, time, source icon, step as the eyebrow, detail, who */
    var E = H.map(function(h){
      var i = h.what.indexOf(' · '), cam = h.who === 'Vision';
      return { min:Math.max(0, (Date.now() - h.at) / 60000), type:i > 0 ? h.what.slice(0, i) : h.what, text:i > 0 ? h.what.slice(i + 3) : '',
        src:cam ? 'CAM' : h.who === 'System' ? 'SYS' : 'MAN', by:cam ? '' : h.who, cam:cam && t.cam ? t.cam.cam : '' };
    });
    return '<section class="asec"><h4>Timeline</h4>' + R.timeline(E, { evBtn:false }) + '</section>';
  }
  function side(t){
    var n = t.ulds.length, s = t.status;
    if (s === 'Completed' || s === 'Cancelled') return '<header><h2>Next step</h2></header><div class="pbody td-b">' +
      '<div class="vq-q">' + (s === 'Completed' ? 'Handover complete' : 'Transfer cancelled') + '</div>' +
      '<p class="wd-d">' + (s === 'Completed' ? R.esc(M.partyName(t.to)) + ' has held ' + (n > 1 ? 'these ' + n + ' units' : 'this unit') + ' since ' + ago(t.accepted.at) + '. The owner did not change.' : 'Custody stayed with ' + R.esc(M.partyName(t.from)) + '. ' + R.esc(t.cancelled.reason) + '.') + '</p>' +
      (s === 'Completed' ? '<button type="button" class="abtn wgo2" data-x="luc">Download ' + t.luc + '</button>' : '') +
      '<button type="button" class="abtn wgo2" data-new="1">+ New transfer</button></div>';
    var q = s === 'Disputed' ? 'How is the dispute settled?' : 'Did ' + R.esc(M.partyName(t.to)) + ' take every unit in good condition?';
    var F = s === 'Disputed' ? [
        ['accept', 'Accept as handed over…', 'the receiver agrees after checking — custody moves to ' + t.to],
        ['inspect', 'Raise an inspection…', 'a unit may be damaged — the inspector decides'],
        ['cancel', 'Cancel the transfer…', 'units stay with ' + t.from, 'danger']
      ] : [
        ['accept', 'Accept handover', n + ' unit' + (n > 1 ? 's' : '') + ' move to ' + t.to + ' · the owner does not change'],
        ['dispute', 'Dispute…', 'count short, damaged or wrong unit — custody stays with ' + t.from, 'danger']
      ];
    return '<header><h2>Next step</h2></header><div class="pbody td-b">' +
      '<div class="vq-q">' + q + '</div>' +
      R.steps(s === 'Disputed' ? 'Talk to both sides, recount at ' + R.esc(R.zoneName(t.zone)) + ' and settle it here so the receipt and the custody chain agree.' :
        t.cam ? 'The camera saw ' + (n > 1 ? 'the units' : 'the unit') + ' at the handover point. Check the count and condition, then accept.' : 'No camera proof — count the units and check their condition before accepting.') +
      '<section class="isec"><h4>' + (s === 'Disputed' ? 'Settle' : 'Receiver’s answer') + '</h4><div class="afix">' + F.map(function(f, i){
        return R.prow(f[0], f[1], R.esc(f[2]), { rec:i === 0, danger:f[3] }); }).join('') + '</div></section>' +
      '<section class="isec"><h4>Other actions</h4><div class="aoth two">' +
        '<button type="button" class="abtn" data-x="remind">Remind ' + t.to + '</button>' +
        (s === 'Pending' ? '<button type="button" class="abtn danger" data-x="cancel">Cancel…</button>' : '<button type="button" class="abtn" data-x="luc">Download ' + t.luc + '</button>') + '</div></section>' +
      '<p class="anote">Custody changes only when the receiver accepts. Every step is recorded with your name and the time.</p></div>';
  }

  /* ── new transfer ───────────────────────────────────────────────── */
  var PARTIES = M.handlers.map(function(h){ return h.code; }).concat(M.owners.map(function(o){ return o.code; }));
  function startNew(){
    ST.mode = 'new'; ST.nw = { from:'SGS', to:'', zone:'', sel:{}, checked:false, q:'' };
    UI.hist('?new=1', 1);
    render(); window.scrollTo(0, 0);
  }
  function held(N){ return M.ulds.filter(function(u){ return u.custodian === N.from && u.zone !== 'FLT' && u.ops !== 'Retired' && (!N.zone || u.zone === N.zone); }); }
  function blocked(u, N){
    if (u.serv !== 'Serviceable') return u.serv === 'Quarantine' ? 'In quarantine' : 'Unserviceable';
    if (u.flags.indexOf('Missing') >= 0) return 'Missing';
    if (u.flags.indexOf('Duplicate identity') >= 0) return 'Identity not confirmed';
    if (u.ops !== 'Available') return u.ops + (u.flight ? ' · ' + u.flight : '');
    if (M.transfers.some(function(t){ return t.status === 'Pending' && t.ulds.indexOf(u.id) >= 0; })) return 'Already in a pending transfer';
    return null;
  }
  function renderNew(){
    var N = ST.nw, kind = N.to ? M.transferKind(N.from, N.to) : null;
    var zones = {}; M.ulds.forEach(function(u){ if (u.custodian === N.from && u.zone !== 'FLT') zones[u.zone] = (zones[u.zone] || 0) + 1; });
    var H = held(N), q = N.q.replace(/\s+/g, '').toUpperCase();
    var shown = H.filter(function(u){ return !q || u.id.indexOf(q) >= 0; }).sort(function(a, b){ return (blocked(a, N) ? 1 : 0) - (blocked(b, N) ? 1 : 0); });
    var sel = Object.keys(N.sel).filter(function(k){ return N.sel[k]; }).map(byId);
    var noAgree = N.to && !M.isHandler(N.to) ? sel.filter(function(u){ return N.to !== u.owner && !M.mayFly(N.to, u.owner); }) : [];
    var opt = function(c){ return '<option value="' + c + '">' + c + ' · ' + R.esc(M.partyName(c)) + '</option>'; };
    $('tmain').innerHTML = '<header class="ihd">' + backBtn('Cancel and go back') +
        tic(kind) + '<div class="ihd-m"><div class="ihd-1"><h2 id="h-t" class="ihd-id txt">New transfer</h2>' + (kind ? '<span class="tdh-k">' + kind + '</span>' : '') + '</div></div></header>' +
      '<div class="tm-b nform">' +
        '<div class="nrow"><section class="nsec"><h4><i>1</i>Who</h4><div class="ngrid nwho">' +
          '<label class="fld"><span class="lbl">From · gives</span><select id="n-from">' + PARTIES.map(opt).join('') + '</select></label>' +
          '<span class="narr" aria-hidden="true">' + BOX + '</span>' +
          '<label class="fld"><span class="lbl">To · receives</span><select id="n-to"><option value="">Choose…</option>' + PARTIES.filter(function(c){ return c !== N.from; }).map(opt).join('') + '</select></label></div>' +
          (kind ? '<p class="anote">' + ({ Handover:'Handover between ground handlers.', 'Return to owner':'The units go back to the owner airline.', 'Receipt from airline':'The handler takes the units over from the airline.', Interline:'Interline — checked against the airlines’ agreements.' })[kind] + '</p>' : '') + '</section>' +
        '<section class="nsec"><h4><i>2</i>Where</h4><label class="fld"><span class="lbl">Handover point</span><select id="n-zone"><option value="">Any zone (' + Object.keys(zones).reduce(function(n, z){ return n + zones[z]; }, 0) + ' units)</option>' +
          Object.keys(zones).sort().map(function(z){ return '<option value="' + z + '"' + (N.zone === z ? ' selected' : '') + '>' + R.esc(R.zoneName(z)) + ' (' + zones[z] + ')</option>'; }).join('') + '</select></label>' +
          (N.zone ? '<p class="anote">' + ((M.zoneById[N.zone] || {}).cams ? '✓ Cameras cover this zone — the handover will be seen and recorded as proof.' : 'No camera here — the receiver’s acceptance is the proof.') + '</p>' : '') + '</section></div>' +
        '<section class="nsec"><h4><i>3</i>Units held by ' + N.from + (N.zone ? ' in ' + R.esc(R.zoneName(N.zone)) : '') + '</h4>' +
          '<div class="nbar"><label class="wsrch"><input id="n-q" type="search" placeholder="Filter by ULD ID" value="' + R.esc(N.q) + '" autocomplete="off"></label><span class="anote"><b>' + sel.length + '</b> selected · ' + H.length + ' held</span></div>' +
          (shown.length ? '<div class="nunits">' + shown.slice(0, 60).map(function(u){
            var b = blocked(u, N);
            return '<label class="nu' + (b ? ' off' : '') + (N.sel[u.id] ? ' on' : '') + '"><input type="checkbox" data-u="' + u.id + '"' + (N.sel[u.id] ? ' checked' : '') + (b ? ' disabled' : '') + '>' +
              '<span class="mono">' + R.uldId(u.id) + '</span><span class="nt">' + u.type + ' · ' + u.owner + '</span>' + (b ? '<span class="nb">' + R.esc(b) + '</span>' : '<span class="nz">' + R.esc(R.zoneName(u.zone)) + '</span>') + '</label>';
          }).join('') + '</div>' + (shown.length > 60 ? '<p class="anote">Showing 60 of ' + shown.length + ' — pick a zone or filter by ID.</p>' : '') : '<p class="anote">' + (H.length ? 'No unit held by ' + N.from + ' matches “' + R.esc(N.q) + '” — clear the filter to see all ' + H.length + '.' : N.from + ' holds no units' + (N.zone ? ' here — pick another zone.' : ' on the ground.')) + '</p>') + '</section>' +
        '<section class="nsec"><h4><i>4</i>Condition check</h4><label class="isign' + (N.checked ? ' on' : '') + '"><input type="checkbox" id="n-chk"' + (N.checked ? ' checked' : '') + '><span>I checked every unit at handover — serviceable, nothing missing<i>Signed as ' + R.esc(ME) + ' for ' + R.esc(M.partyName(N.from)) + '</i></span></label></section>' +
      '</div>';
    $('n-from').value = N.from; $('n-to').value = N.to;
    var miss = !N.to ? 'Choose who receives' : !sel.length ? 'Pick at least one unit' : !N.checked ? 'Tick the condition check' : null;
    $('tside').innerHTML = '<header><h2>Summary</h2></header><div class="pbody td-b">' +
      '<div class="td-route nprev"><span class="td-pt"><b>' + N.from + '</b><em>' + R.esc(M.partyName(N.from)) + '</em></span><span class="tc-path">' + BOX + '</span>' +
        '<span class="td-pt r"><b' + (N.to ? '' : ' class="q"') + '>' + (N.to || '?') + '</b><em>' + (N.to ? R.esc(M.partyName(N.to)) : 'choose who receives') + '</em></span></div>' +
      '<div class="nsum">' + [['Type', kind || '—'], ['Units', sel.length ? sel.length + ' · ' + sel.slice(0, 3).map(function(u){ return R.uldId(u.id); }).join(', ') + (sel.length > 3 ? ' +' + (sel.length - 3) : '') : '—'],
        ['Where', N.zone ? R.zoneName(N.zone) : sel.length ? R.zoneName(sel[0].zone) : '—'], ['Receipt', 'LUC issued on send'], ['Owner', 'does not change']].map(function(r){
          return '<div><span>' + r[0] + '</span><b>' + R.esc(r[1]) + '</b></div>'; }).join('') + '</div>' +
      (noAgree.length ? '<div class="warnbox">⚠ ' + R.esc(M.partyName(N.to)) + ' has no interline agreement for ' + noAgree.map(function(u){ return u.owner; }).filter(function(o, i, a){ return a.indexOf(o) === i; }).join(', ') + ' units. You can send it, but accepting raises a custody mismatch.</div>' : '') +
      '<button type="button" class="abtn prim wgo" data-x="send"' + (miss ? ' disabled' : '') + '>Send for acceptance</button>' +
      '<p class="anote c ' + (miss ? 'warn' : 'ok') + '">' + (miss || 'Ready — ' + N.to + ' gets it to accept') + '</p></div>';
  }

  /* ── actions ────────────────────────────────────────────────────── */
  function act(x){
    if (ST.mode === 'new' && x === 'send') return send();
    var t = T(ST.id); if (!t) return;
    var U = t.ulds.map(byId).filter(Boolean);
    var done = function(title, msg){ M.save(); UI.toast(title, msg); render(); };
    if (x === 'accept'){
      var go = function(reason, note){
        U.forEach(function(u){ var was = u.custodian; u.custodian = t.to; ULDACT.audit(u, 'Custodian', was, t.to, 'Transfer ' + t.id + (reason ? ' · ' + reason : ''), note); });
        t.status = 'Completed'; t.accepted = { by:ME, at:Date.now() }; if (reason) log(t, 'Dispute settled · ' + reason + (note ? ' · “' + note + '”' : ''));
        done('Handover accepted', t.id + ' · ' + U.length + ' unit' + (U.length > 1 ? 's' : '') + ' now held by ' + t.to + ' · audit entries created.');
      };
      if (t.status === 'Disputed') return UI.reason({ title:'Settle ' + t.id, sub:t.dispute.reason, from:'Disputed', to:'Accepted · held by ' + t.to,
        reasons:['Recounted — all units there', 'Damage was there before — noted on the LUC', 'Wrong unit swapped for the right one'], confirm:'Accept handover', onConfirm:go });
      return go();
    }
    if (x === 'dispute') return UI.reason({ title:'Dispute ' + t.id, sub:t.from + ' → ' + t.to + ' · custody stays with ' + t.from, from:'Waiting for acceptance', to:'Disputed',
      reasons:['Count short', 'Unit damaged at handover', 'Wrong unit handed over', 'Not at the agreed handover point'], confirm:'Dispute', danger:true,
      onConfirm:function(reason, note){ t.status = 'Disputed'; t.dispute = { reason:reason + (note ? ' — ' + note : ''), by:ME, at:Date.now() }; done('Transfer disputed', t.id + ' · ' + reason + ' · ' + t.from + ' is notified.'); } });
    if (x === 'cancel') return UI.reason({ title:'Cancel ' + t.id, sub:'Units stay with ' + t.from, from:t.status === 'Disputed' ? 'Disputed' : 'Waiting for acceptance', to:'Cancelled',
      reasons:['Sent by mistake', 'Receiver refused the units', 'Units needed elsewhere'], confirm:'Cancel transfer', danger:true,
      onConfirm:function(reason){ t.status = 'Cancelled'; t.cancelled = { reason:reason, by:ME, at:Date.now() }; done('Transfer cancelled', t.id + ' · custody stays with ' + t.from + '.'); } });
    if (x === 'inspect' && U[0]) return ULDACT.raiseInspection(U[0], function(a, b){ log(t, 'Inspection raised on ' + R.uldId(U[0].id)); done(a, b); });
    if (x === 'remind'){ log(t, 'Reminder sent to ' + t.to); return done('Reminder sent', M.partyName(t.to) + ' · push to the duty supervisor'); }
    if (x === 'luc') return UI.toast(t.luc + ' downloaded', 'Transfer receipt (PDF) · ' + t.from + ' → ' + t.to + ' · ' + U.length + ' unit' + (U.length > 1 ? 's' : '') + ' (prototype)');
  }
  function send(){
    var N = ST.nw, sel = Object.keys(N.sel).filter(function(k){ return N.sel[k]; }).map(byId);
    var zone = N.zone || sel[0].zone, z = M.zoneById[zone] || {};
    var t = { id:'TR-' + (5300 + M.transfers.length * 7), luc:'LUC-' + (89000 + M.transfers.length * 13), kind:M.transferKind(N.from, N.to),
      from:N.from, to:N.to, zone:zone, ulds:sel.map(function(u){ return u.id; }), created:{ by:ME, at:Date.now() }, status:'Pending',
      cam:z.cams ? { cam:'CAM-' + zone + '-02', at:Date.now() } : null, cond:sel.map(function(){ return 'Serviceable'; }), log:[] };
    M.transfers.push(t); M.save();
    UI.toast('Sent for acceptance', t.id + ' · ' + t.luc + ' · ' + sel.length + ' unit' + (sel.length > 1 ? 's' : '') + ' · ' + N.to + ' is notified');
    ST.nw = null; ST.f = 'open'; open(t.id);
  }

  /* ── wiring ─────────────────────────────────────────────────────── */
  function render(){
    var one = ST.mode === 'one' && T(ST.id), nw = ST.mode === 'new';
    if (ST.mode === 'one' && !one) ST.mode = 'list';
    $('ov').hidden = !!(one || nw); $('tv').hidden = !(one || nw);
    if (nw) renderNew(); else if (one) renderOne(); else renderOverview();
  }
  $('ov').addEventListener('click', function(e){
    if (e.target.closest('[data-new]')) return startNew();
    var f = e.target.closest('button[data-f]'); if (f){ ST.f = ST.f === f.dataset.f && f.dataset.f !== 'open' ? 'open' : f.dataset.f; ST.view = 'cards'; return relist(); }
    var v = e.target.closest('button[data-view]'); if (v){ ST.view = v.dataset.view; return relist(); }
    if (e.target.closest('[data-clear]')){ ST.f = 'open'; ST.q = ''; ST.party = ''; return relist(); }
    if (e.target.closest('button[data-party]')){ ST.party = ''; return relist(); }
    var p = e.target.closest('tr[data-party],[data-pick]'); if (p){ ST.view = 'cards'; ST.f = 'open'; ST.q = ''; ST.party = p.dataset.party || p.dataset.pick; if (!list().length) ST.f = 'done'; return relist(); }
    var o = e.target.closest('[data-open]'); if (o) open(o.dataset.open);
  });
  /* typing redraws tiles, count and list — not the search box, so it keeps focus */
  $('ov').addEventListener('input', function(e){ if (e.target.id === 'tr-q'){ ST.q = e.target.value; UI.hist(listURL()); $('tr-k').innerHTML = tiles(); $('tr-hint').innerHTML = hint(); $('tr-body').innerHTML = ST.view === 'parties' ? parties() : cards(list()); } });
  function relist(){ UI.hist(listURL()); renderOverview(); }
  $('tv').addEventListener('click', function(e){
    if (e.target.closest('[data-new]')) return startNew();
    var nv = e.target.closest('[data-nav]'); if (nv) return nv.dataset.nav === 'back' ? back() : step(nv.dataset.nav === 'next' ? 1 : -1);
    var b = e.target.closest('[data-x]'); if (b && !b.disabled) act(b.dataset.x);
  });
  $('tv').addEventListener('change', function(e){
    if (ST.mode !== 'new') return;
    var N = ST.nw, id = e.target.id;
    if (id === 'n-from'){ N.from = e.target.value; if (N.to === N.from) N.to = ''; N.zone = ''; N.sel = {}; }
    else if (id === 'n-to') N.to = e.target.value;
    else if (id === 'n-zone'){ N.zone = e.target.value; N.sel = {}; }
    else if (id === 'n-chk') N.checked = e.target.checked;
    else if (e.target.dataset.u) N.sel[e.target.dataset.u] = e.target.checked;
    else return;
    var y = $('tmain').querySelector('.tm-b').scrollTop; renderNew(); $('tmain').querySelector('.tm-b').scrollTop = y;
  });
  $('tv').addEventListener('input', function(e){
    if (e.target.id !== 'n-q') return;
    ST.nw.q = e.target.value; var pos = e.target.selectionStart; renderNew();
    var f = $('n-q'); f.focus(); f.setSelectionRange(pos, pos);
  });
  document.addEventListener('keydown', function(e){
    if (ST.mode === 'list' || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey || $('modal')) return;
    if (e.key === 'Escape') return back();
    if (ST.mode === 'one' && (e.key === 'j' || e.key === 'k')) step(e.key === 'j' ? 1 : -1);
  });

  /* deep links: ?id=TR-… · ?new=1 · ?party=SGS · ?uld=… (its open transfer) */
  readQ(P);
  var want = P.get('id') || (P.get('uld') && (M.transfers.filter(function(t){ return t.ulds.indexOf(P.get('uld')) >= 0; }).sort(order)[0] || {}).id);
  if (P.get('new')) startNew(); else if (want && T(want)) open(want); else { if (P.toString()) UI.hist(listURL()); render(); }
  /* browser Back / Forward inside the module */
  UI.onPop(function(Q){ if (Q.get('new')) return startNew(); if (Q.get('id') && T(Q.get('id'))) return open(Q.get('id')); readQ(Q); back(); });
})();
