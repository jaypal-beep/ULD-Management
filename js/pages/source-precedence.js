/* Source Precedence — when two sources disagree about a unit, which one
   wins, per attribute (identity, location, flight link, serviceability,
   maintenance). Vision comes first wherever a camera covers the zone; a
   person's manual entry can only win where the rule says so. Built on the
   setup-list engine: each attribute is a row, its order is edited in the
   panel (move a source up or down, or leave it out), every change takes a
   reason. Kept in MOCK.srcPrec for the session. */
(function(){
  var M = window.MOCK;
  /* the seeded order and the resolver live in data/events.js (M.srcPrec, M.precede), so the
     ULD history on every page settles a disagreement by this same order */
  var SRC = M.SRCN;
  var CK = { CAM:'ai', RFID:'review', BLE:'cam', UWB:'dir', GPS:'loc', MOB:'per', MAN:'approval', MSG:'other' };
  var chip = function(k, n){ return '<span class="vtag cchip c-' + CK[k] + '" title="' + SRC[k] + '">' + (n ? n + ' · ' : '') + k + '</span>'; };
  var nowFrom = function(){ var c = {}; M.ulds.forEach(function(u){ c[u.src] = (c[u.src] || 0) + 1; }); return c; };
  var api;
  function move(r, k, d){
    var i = r.order.indexOf(k), from = r.order.join(' › ');
    if (d === 0){ if (r.order.length <= 1) return UI.toast('Keep at least one source', r.n); }
    UI.reason({ title:(d === 0 ? 'Leave ' + k + ' out of ' : d < 0 ? 'Move ' + k + ' up in ' : 'Move ' + k + ' down in ') + r.n,
      sub:d === 0 ? SRC[k] + ' will no longer change ' + r.n.toLowerCase() : 'Decides which source wins when they disagree',
      from:R.esc(from), to:'<b>' + R.esc((function(){ var o = r.order.slice(); if (d === 0) o.splice(i, 1); else { o.splice(i, 1); o.splice(i + d, 0, k); } return o.join(' › '); })()) + '</b>',
      reasons:['Source is more accurate here', 'Source is unreliable here', 'Agreed with operations', 'Correction'], confirm:'Save order', danger:r.id === 'serv' && k === 'CAM' && d < 0,
      onConfirm:function(reason, note){
        if (d === 0) r.order.splice(i, 1); else { r.order.splice(i, 1); r.order.splice(i + d, 0, k); }
        api.log(r, d === 0 ? 'Left out ' + k : 'Moved ' + k + (d < 0 ? ' up' : ' down'), from, r.order.join(' › '), reason, note); settle(r, reason); api.keep(); api.render();
      } });
  }
  function add(r, k){
    var from = r.order.join(' › ');
    UI.reason({ title:'Add ' + k + ' to ' + r.n, sub:'Added last — move it up if it should win more often', from:R.esc(from), to:'<b>' + R.esc(from + ' › ' + k) + '</b>', reasons:['New source installed', 'Needed to fill a gap', 'Correction'], confirm:'Add source',
      onConfirm:function(reason, note){ r.order.push(k); api.log(r, 'Added ' + k, from, r.order.join(' › '), reason, note); settle(r, reason); api.keep(); api.render(); } });
  }

  /* a new Location order settles today's camera–tag disagreements again: units move, each with its audit entry */
  function settle(r, reason){
    if (r.id !== 'location') return;
    var n = M.applyPrec(reason, (window.ULDACT && ULDACT.actor) || 'Master Admin');
    if (n) setTimeout(function(){ UI.toast('Locations updated', n + ' unit' + (n > 1 ? 's' : '') + ' moved to where the new order puts them · audit entries created.'); }, 1200);
    M.saveSoon && M.saveSoon();
  }
  /* "What this decides": the disagreements in the fleet right now, settled by this order */
  function decides(r){
    var X = M.ulds.filter(function(u){ return u.px; }), zn = function(z){ return R.esc(R.zoneName(z)); };
    if (!X.length) return '';
    var cam = X.filter(function(u){ return M.pxOf(u).win.src === 'CAM'; }).length, held = X.filter(function(u){ return u.zone0; }).length;
    return '<p class="spx-p">A camera and an RFID portal reader saw the same unit in neighbouring zones a minute apart — the tag read is the newer one. With the order above:</p>' +
      '<ul class="spx">' + X.slice(0, 4).map(function(u){
        var x = M.pxOf(u), p = u.px;
        return '<li><span class="spx-u">' + R.uldLink(u.id) + '</span>' +
          '<span class="spx-r' + (x.win.src === 'CAM' ? ' w' : ' l') + '">' + chip('CAM') + zn(p.cam) + '</span><span class="spx-r' + (x.win.src === 'RFID' ? ' w' : ' l') + '">' + chip('RFID') + zn(p.tag) + '</span>' +
          '<span class="spx-o"><b>' + (x.win.src === 'CAM' ? 'Camera' : 'Tag') + ' wins → ' + zn(x.win.zone) + '</b><i>' + R.esc(x.why) + (u.zone0 ? ' · a person has moved it since' : '') + '</i></span></li>';
      }).join('') + '</ul>' +
      '<p class="spx-n"><b>' + X.length + '</b> units disagree right now · <b>' + cam + '</b> follow the camera, <b>' + (X.length - cam) + '</b> the tag' + (held ? ' · ' + held + ' moved by a person since (that wins)' : '') + '. The losing reading stays in each unit’s history, marked superseded.</p>';
  }

  api = SETUP.make({
    key:'source-precedence', title:'Source Precedence', noun:'attribute', reg:'streg', det:'st-det', keep:['srcPrec'], noAdd:true, readOnly:true,
    href:function(r){ return 'admin/source-precedence.html?id=' + r.id; },
    hint:function(A){ return A.length + ' attributes · ' + Object.keys(SRC).length + ' sources · when sources disagree, the first one listed wins'; },
    rows:function(){ return M.srcPrec; },
    tabs:[['all', 'All attributes'], ['vision', 'Vision first', function(r){ return r.order[0] === 'CAM'; }], ['person', 'A person decides', function(r){ return r.order[0] === 'MAN' || r.order[0] === 'MOB'; }]],
    filters:[{ id:'src', label:'Uses', get:function(r){ return r.order; }, name:function(k){ return k + ' · ' + SRC[k]; } }],
    search:function(r){ return r.n + ' ' + r.what + ' ' + r.order.join(' '); },
    placeholder:'Search attribute or source',
    cols:[
      { h:'Attribute', cell:function(r){ return '<b>' + R.esc(r.n) + '</b><span class="sub">' + R.esc(r.what) + '</span>'; } },
      { h:'Order — first wins', cell:function(r){ return '<span class="sporder">' + r.order.map(function(k, i){ return chip(k, i + 1); }).join('<i>›</i>') + '</span>'; } },
      { h:'Why', cls:'hide-md', cell:function(r){ return '<span class="mute">' + R.esc(r.why) + '</span>'; } }
    ],
    view:{
      title:function(r){ return R.esc(r.n); },
      sub:function(r){ return R.esc(r.what); },
      tone:function(r){ return r.id === 'serv' && r.order[0] === 'CAM' ? 'no' : 'ok'; },
      chips:function(r){ return chip(r.order[0]) + '<span class="vtag cchip c-other">wins first</span>'; },
      verdict:function(r){ return r.id === 'serv' && r.order[0] === 'CAM' ? ['Vision decides serviceability', 'Cameras can only suggest damage — an inspector should decide'] : [SRC[r.order[0]] + ' wins first', R.esc(r.why)]; },
      sections:function(r){
        var c = nowFrom(), out = Object.keys(SRC).filter(function(k){ return r.order.indexOf(k) < 0; });
        return [
          ['Order — first wins', '<ol class="spl">' + r.order.map(function(k, i){ return '<li>' + chip(k, i + 1) + '<span>' + SRC[k] + '</span>' +
            '<button class="abtn" type="button" data-a="up:' + k + '"' + (i ? '' : ' disabled') + ' aria-label="Move ' + k + ' up">↑</button><button class="abtn" type="button" data-a="dn:' + k + '"' + (i < r.order.length - 1 ? '' : ' disabled') + ' aria-label="Move ' + k + ' down">↓</button>' +
            '<button class="abtn" type="button" data-a="rm:' + k + '" aria-label="Leave ' + k + ' out">×</button></li>'; }).join('') + '</ol>'],
          out.length ? ['Not used', '<div class="spadd">' + out.map(function(k){ return '<button class="abtn" type="button" data-a="ad:' + k + '">+ ' + k + '</button>'; }).join('') + '</div>'] : null,
          r.id === 'location' ? ['What this decides', decides(r)] : null,
          r.id === 'location' ? ['Where locations come from right now', '<ul class="sulist">' + Object.keys(c).sort(function(a, b){ return c[b] - c[a]; }).map(function(k){ return '<li><span>' + k + ' · ' + (SRC[k] || k) + '</span><b class="mono">' + c[k] + '</b></li>'; }).join('') + '</ul>'] : null
        ].filter(Boolean);
      }
    },
    actions:function(r){
      var A = [];
      Object.keys(SRC).forEach(function(k){
        A.push({ k:'up:' + k, hidden:true, run:function(x){ move(x, k, -1); } }, { k:'dn:' + k, hidden:true, run:function(x){ move(x, k, 1); } },
          { k:'rm:' + k, hidden:true, run:function(x){ move(x, k, 0); } }, { k:'ad:' + k, hidden:true, run:function(x){ add(x, k); } });
      });
      A.push({ k:'trail', label:'History in Audit Trail →', href:'../audit-log.html?type=setup&period=all&q=' + encodeURIComponent(r.n) });
      return A;
    },
    csv:[['Attribute', function(r){ return r.n; }], ['Order', function(r){ return r.order.join(' > '); }], ['Why', function(r){ return r.why; }]]
  });
})();
