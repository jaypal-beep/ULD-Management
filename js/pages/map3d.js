/* Live Map — 3D view (three.js r128).
   2D and 3D are two views onto one model: the same zones, ULD tokens,
   cameras and flows, the same selection and brushing. This file only knows
   how to draw them in perspective and how to pick them back. map.js owns
   state and calls in here. Palette follows the reference FIELD (day/night). */
(function(){
  var api = window.Map3D = { ok:false };
  var T = window.THREE, M = window.MOCK;
  if (!T) return;

  var CX = 800, CZ = 500;                      /* plan centre → world origin */
  function X(x){ return x - CX; } function Z(y){ return y - CZ; }
  function css(n){ return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
  function col(n){ var v = css(n); try { return new T.Color(v.indexOf('rgb') === 0 ? v.replace(/,\s*[\d.]+\)$/, ')').replace('rgba', 'rgb') : v); } catch (e){ return new T.Color(0x888888); } }

  /* reference FIELD palette, plus the 3D lighting it uses */
  var FIELD = {
    night:{ ground:0x33443A, ground2:0x2E3E35, apron:0x24394F, taxi:0x1C3044, shoulder:0x1B2D3E, road:0x1B2D3E,
      line:0xC9A94E, bldg:0x2B4E6E, bldg2:0x24405C, roof:0x3E6186, edge:0x5B7FA0, clear:0x0C1724, fog:0x0E1B29,
      amb:.5, sun:.75, sunC:0xCFE4F7, hemiS:0x9FC3E6, hemiG:0x1B2D3E, hemiI:.2, wallOp:.5 },
    day:{ ground:0xA3B772, ground2:0x9CB16B, apron:0xD6DBE1, taxi:0xA9B1BA, shoulder:0xC2C9D0, road:0xC9D0D7,
      line:0xF0BE2C, bldg:0xFFFFFF, bldg2:0xF2F5F8, roof:0x5FB0E6, edge:0xA9B4C0, clear:0xDDEFF7, fog:0xDDEFF7,
      amb:.42, sun:.58, sunC:0xFFF4E6, hemiS:0xFFFFFF, hemiG:0xB7C9A4, hemiI:.18, wallOp:.42 }
  };
  var HEIGHT = { 'Terminal 1':26, 'Terminal 2':30, 'T2 Pier A':16, 'T2 Pier B':16, 'T2 Pier C':16, 'Cargo Terminal':22, 'MRO / ULD Workshop':20 };

  var canvas, host, renderer, scene, cam, cb, P;
  var TOKMESH = [], zonePlanes = [], zoneMat = {}, zoneEdge = {};
  var camInst, camHead, camList = [], flowDots = [], ring, beacon, raf = 0, visible = false;
  var orb = { az:0, el:.72, dist:1500, tx:0, tz:0 }, tween = null;
  var FOV = 38;

  /* ── textures, after the reference: mown grass, poured concrete ───── */
  function texGrass(F){
    var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d');
    g.fillStyle = '#' + new T.Color(F.ground).getHexString(); g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#' + new T.Color(F.ground2).getHexString(); g.fillRect(0, 0, 32, 64);
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(100, 75); t.anisotropy = 4; return t;
  }

  function flat(r, y, color, thick, opts){
    var m = new T.Mesh(new T.BoxGeometry(r[2], thick || .6, r[3]),
      new T.MeshLambertMaterial(Object.assign({ color:color }, opts || {})));
    m.position.set(X(r[0] + r[2] / 2), y, Z(r[1] + r[3] / 2)); m.receiveShadow = true;
    scene.add(m); return m;
  }

  function build(){
    var day = document.documentElement.getAttribute('data-view') === 'day', F = FIELD[day ? 'day' : 'night'];
    scene = new T.Scene();
    scene.background = new T.Color(F.clear);
    scene.fog = new T.Fog(F.fog, 2600, 6200);

    scene.add(new T.AmbientLight(0xffffff, F.amb));
    scene.add(new T.HemisphereLight(F.hemiS, F.hemiG, F.hemiI));
    var sun = new T.DirectionalLight(F.sunC, F.sun);
    sun.position.set(-520, 900, 640); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    var sc = sun.shadow.camera; sc.left = -900; sc.right = 900; sc.top = 650; sc.bottom = -650; sc.near = 10; sc.far = 2600;
    sun.shadow.bias = -.0006;
    scene.add(sun);

    /* ground + paved surfaces */
    var g = new T.Mesh(new T.PlaneGeometry(8000, 6000), new T.MeshLambertMaterial({ map:texGrass(F) }));
    g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g);
    var PL = M.plan;
    flat(PL.runway, .3, F.taxi, .6);
    var rl = new T.Mesh(new T.PlaneGeometry(PL.runway[2] - 180, 2), new T.MeshBasicMaterial({ color:0xffffff, transparent:true, opacity:.75 }));
    rl.rotation.x = -Math.PI / 2; rl.position.set(X(PL.runway[0] + PL.runway[2] / 2), .65, Z(PL.runway[1] + PL.runway[3] / 2)); scene.add(rl);
    flat(PL.taxiway, .3, F.taxi, .6);
    var tl = new T.Mesh(new T.PlaneGeometry(PL.taxiway[2], 1.4), new T.MeshBasicMaterial({ color:F.line }));
    tl.rotation.x = -Math.PI / 2; tl.position.set(X(PL.taxiway[0] + PL.taxiway[2] / 2), .65, Z(PL.taxiway[1] + 11)); scene.add(tl);
    PL.links.forEach(function(l){ flat(l, .3, F.taxi, .6); });
    flat(PL.apron, .2, F.apron, .4);
    PL.yards.forEach(function(y){ flat(y, .35, F.apron, .5); });
    PL.roads.forEach(function(y){ flat(y, .25, F.road, .5); });

    /* stands: lead-in lines in the stand colour */
    var sg = [], sm = new T.LineBasicMaterial({ color:F.line });
    PL.stands.forEach(function(s){
      sg.push(X(s.x - 16), .8, Z(s.y), X(s.x + 16), .8, Z(s.y), X(s.x + 16), .8, Z(s.y), X(s.x + 16), .8, Z(s.y + 54),
        X(s.x + 16), .8, Z(s.y + 54), X(s.x - 16), .8, Z(s.y + 54), X(s.x - 16), .8, Z(s.y + 54), X(s.x - 16), .8, Z(s.y),
        X(s.x), .8, Z(s.y + 54), X(s.x), .8, Z(s.y + 84));
    });
    var sgeo = new T.BufferGeometry(); sgeo.setAttribute('position', new T.Float32BufferAttribute(sg, 3));
    scene.add(new T.LineSegments(sgeo, sm));

    /* buildings: piers solid; buildings that hold ULD zones are cut away
       (no roof, see-through walls) so the units inside stay visible */
    PL.bldgs.forEach(function(b){
      var H = HEIGHT[b.n] || 20, r = b.r, geo = new T.BoxGeometry(r[2], H, r[3]);
      var mesh;
      if (b.pier){
        mesh = new T.Mesh(geo, new T.MeshLambertMaterial({ color:F.bldg2 }));
        mesh.castShadow = true;
      } else {
        var wall = new T.MeshLambertMaterial({ color:F.bldg, transparent:true, opacity:F.wallOp, depthWrite:false, side:T.DoubleSide });
        var none = new T.MeshBasicMaterial({ visible:false });
        mesh = new T.Mesh(geo, [wall, wall, none, none, wall, wall]);
        var ed = new T.LineSegments(new T.EdgesGeometry(geo), new T.LineBasicMaterial({ color:F.edge, transparent:true, opacity:.8 }));
        ed.position.set(X(r[0] + r[2] / 2), H / 2, Z(r[1] + r[3] / 2)); scene.add(ed);
        if (b.roof){
          var rf = new T.Mesh(new T.BoxGeometry(b.roof[2], 2, b.roof[3]), new T.MeshLambertMaterial({ color:F.roof }));
          rf.position.set(X(b.roof[0] + b.roof[2] / 2), H + 1, Z(b.roof[1] + b.roof[3] / 2)); rf.castShadow = true; scene.add(rf);
        }
      }
      mesh.position.set(X(r[0] + r[2] / 2), H / 2, Z(r[1] + r[3] / 2));
      scene.add(mesh);
    });

    /* zones: a tinted floor and a dashed edge */
    zonePlanes = []; zoneMat = {}; zoneEdge = {};
    M.zones.forEach(function(z){
      var r = M.zoneGeo[z.id];
      var mat = new T.MeshBasicMaterial({ color:0x2E7D26, transparent:true, opacity:.15, depthWrite:false });
      var pl = new T.Mesh(new T.PlaneGeometry(r[2], r[3]), mat);
      pl.rotation.x = -Math.PI / 2; pl.position.set(X(r[0] + r[2] / 2), 1.1, Z(r[1] + r[3] / 2));
      pl.userData.z = z.id; scene.add(pl); zonePlanes.push(pl); zoneMat[z.id] = mat;
      var pts = [[r[0], r[1]], [r[0] + r[2], r[1]], [r[0] + r[2], r[1] + r[3]], [r[0], r[1] + r[3]], [r[0], r[1]]]
        .map(function(p){ return new T.Vector3(X(p[0]), 1.4, Z(p[1])); });
      var lg = new T.BufferGeometry().setFromPoints(pts);
      var ln = new T.Line(lg, new T.LineDashedMaterial({ color:col('--edge-2'), dashSize:6, gapSize:4 }));
      ln.computeLineDistances(); scene.add(ln); zoneEdge[z.id] = ln;
    });

    /* ── ULDs as real shapes ─────────────────────────────────────────
       Plan units are ~4.2 per metre on ULDs. An LD3 is an extruded
       contour: 1.56 m base, 2.01 m roof, 1.63 m tall, with the overhang on
       one side; the LD3-45 is the 1.14 m variant; the M6 (AMJ) is a box;
       pallets are 0.1 m plates and, once built up, carry a netted, contoured
       load. Same colours as 2D: the active colour dimension. */
    var FPT = M.footprint, LOADED = /Assigned|Built-up|Loaded/;
    var m4 = new T.Matrix4(), q = new T.Quaternion(), s3 = new T.Vector3(), p3 = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
    function contourGeo(w, d, h, hs){
      var base = w * .776, sh = new T.Shape();          /* 1.56 / 2.01 */
      sh.moveTo(w / 2 - base, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, h); sh.lineTo(-w / 2, h);
      sh.lineTo(-w / 2, hs); sh.lineTo(w / 2 - base, 0);
      var g = new T.ExtrudeGeometry(sh, { depth:d, bevelEnabled:false }); g.translate(0, 0, -d / 2); return g;
    }
    function moundGeo(){
      var sh = new T.Shape();
      sh.moveTo(-4.35, 0); sh.lineTo(4.35, 0); sh.lineTo(4.35, 3.4); sh.lineTo(3.3, 6.2); sh.lineTo(-3.3, 6.2); sh.lineTo(-4.35, 3.4); sh.lineTo(-4.35, 0);
      var g = new T.ExtrudeGeometry(sh, { depth:11.6, bevelEnabled:false }); g.translate(0, 0, -5.8); return g;
    }
    function boxUp(w, h, d){ var g = new T.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); return g; }
    var HEIGHT_OF = { ld3:6.9, rkn:6.9, ld345:4.8, amj:9.5, plate:.5, cargo:6.7 };

    var ON = M.ulds.filter(function(u){ return u._x != null && u.zone !== 'FLT'; });
    var groups = { ld3:[], ld345:[], rkn:[], amj:[], plate:[], cargo:[] };
    /* a missing ULD is not there: it becomes a dashed ghost at its last-seen spot */
    var ghostMat = new T.LineDashedMaterial({ color:col('--ink-2'), dashSize:1.2, gapSize:.9 });
    ON = ON.filter(function(u){
      if (u.flags.indexOf('Missing') < 0) return true;
      var f = FPT[u.type] || FPT.AKE, gb = new T.BoxGeometry(f.w, 6.9, f.d); gb.translate(0, 3.45, 0);
      var gl = new T.LineSegments(new T.EdgesGeometry(gb), ghostMat);
      gl.computeLineDistances(); gl.position.set(X(u._x), 1.2, Z(u._y)); scene.add(gl);
      u._lift = 1.2; u._h3 = 6.9;
      return false;
    });
    ON.forEach(function(u){
      var f = FPT[u.type] || FPT.AKE;
      if (f.kind === 'pallet'){ groups.plate.push(u); if (LOADED.test(u.ops)) groups.cargo.push(u); }
      else groups[f.kind].push(u);
      u._lift = 1.2 + (u._dolly ? 1.8 : 0);
      u._h3 = f.kind === 'pallet' ? (LOADED.test(u.ops) ? 7.2 : .5) : HEIGHT_OF[f.kind];
    });
    var GEO = { ld3:contourGeo(8.5, 8.2, 6.9, 2.7), ld345:contourGeo(8.5, 8.2, 4.8, 2.1), rkn:contourGeo(8.5, 8.2, 6.9, 2.7),
      amj:boxUp(10, 9.5, 12.4), plate:boxUp(1, .5, 1), cargo:moundGeo() };
    TOKMESH = [];
    Object.keys(groups).forEach(function(k){
      var L = groups[k]; if (!L.length) return;
      var mesh = new T.InstancedMesh(GEO[k], new T.MeshLambertMaterial({ color:0xffffff }), L.length);
      mesh.castShadow = true; mesh.receiveShadow = true;
      L.forEach(function(u, i){
        var f = FPT[u.type] || FPT.AKE, y = u._lift;
        if (k === 'plate') s3.set(f.w, 1, f.d);
        else if (k === 'cargo'){ y += .5; s3.set((f.w - .8) / 8.7, 1, (f.d - .8) / 11.6); }
        else s3.set(1, 1, 1);
        q.setFromAxisAngle(UP, -(u._r || 0) * Math.PI / 180);
        p3.set(X(u._x), y, Z(u._y)); m4.compose(p3, q, s3);
        mesh.setMatrixAt(i, m4); mesh.setColorAt(i, new T.Color(0xffffff));
      });
      mesh.userData.list = L; mesh.userData.kind = k;
      scene.add(mesh); TOKMESH.push(mesh);
    });
    /* reefer units sit on the front top of an RKN */
    if (groups.rkn.length){
      var rf = new T.InstancedMesh(new T.BoxGeometry(4, 1.6, 2.4), new T.MeshLambertMaterial({ color:0x2B3440 }), groups.rkn.length);
      groups.rkn.forEach(function(u, i){
        m4.makeTranslation(X(u._x) + .8, u._lift + 6.9 + .8, Z(u._y) - 2.6); rf.setMatrixAt(i, m4);
      });
      scene.add(rf);
    }

    /* ── operational furniture, from the same layouts as 2D ─────────── */
    var FUR = {
      belt:{ h:1.6, c:0x5E6B78 }, pad:{ h:.25, c:day ? 0xE9EDF2 : 0x2E4862 }, dock:{ h:6, c:0x3A4553 },
      tug:{ h:4.2, c:0xF0BE2C }, dolly:{ h:1.2, c:0x3A4553 }
    };
    var furnBox = {}, furnN = {};
    M.zones.forEach(function(z){ M.layout[z.id].furn.forEach(function(f){ furnN[f.k] = (furnN[f.k] || 0) + 1; }); });
    Object.keys(FUR).forEach(function(k){
      if (!furnN[k]) return;
      furnBox[k] = new T.InstancedMesh(boxUp(1, FUR[k].h, 1), new T.MeshLambertMaterial({ color:FUR[k].c }), furnN[k]);
      furnBox[k].castShadow = k !== 'pad'; furnBox[k].receiveShadow = true; furnBox[k].userData.i = 0;
      scene.add(furnBox[k]);
    });
    var lineMat = new T.LineBasicMaterial({ color:F.edge }), fenceMat = new T.MeshBasicMaterial({ color:col('--ink-2'), transparent:true, opacity:.22, side:T.DoubleSide, depthWrite:false });
    var trlMat = new T.MeshLambertMaterial({ color:F.bldg }), cabMat = new T.MeshLambertMaterial({ color:0x3A4553 });
    M.zones.forEach(function(z){
      M.layout[z.id].furn.forEach(function(f){
        var r = f.r, cx = X(r[0] + r[2] / 2), cz = Z(r[1] + r[3] / 2);
        if (furnBox[f.k]){
          var mb = furnBox[f.k], y0 = f.k === 'dolly' ? .6 : f.k === 'pad' ? .4 : .3;
          s3.set(r[2], 1, r[3]); p3.set(cx, y0, cz); q.identity(); m4.compose(p3, q, s3);
          mb.setMatrixAt(mb.userData.i++, m4);
        } else if (f.k === 'bay'){
          var pts = [[r[0], r[1]], [r[0] + r[2], r[1]], [r[0] + r[2], r[1] + r[3]], [r[0], r[1] + r[3]], [r[0], r[1]]]
            .map(function(p){ return new T.Vector3(X(p[0]), .9, Z(p[1])); });
          scene.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), lineMat));
        } else if (f.k === 'truck'){
          var tr = new T.Mesh(boxUp(r[2], 9, r[3]), trlMat); tr.position.set(cx, .3, cz); tr.castShadow = true; scene.add(tr);
          var cb2 = new T.Mesh(boxUp(r[2], 7, 6), cabMat); cb2.position.set(cx, .3, Z(r[1] + r[3] + 4)); cb2.castShadow = true; scene.add(cb2);
        } else if (f.k === 'fence'){
          [[r[0], r[1], r[2], .4], [r[0], r[1] + r[3], r[2], .4], [r[0], r[1], .4, r[3]], [r[0] + r[2], r[1], .4, r[3]]].forEach(function(e){
            var wall = new T.Mesh(boxUp(Math.max(e[2], .4), 5, Math.max(e[3], .4)), fenceMat);
            wall.position.set(X(e[0] + e[2] / 2), .3, Z(e[1] + e[3] / 2)); scene.add(wall);
          });
        }
      });
    });
    Object.keys(furnBox).forEach(function(k){ furnBox[k].instanceMatrix.needsUpdate = true; });

    /* cameras: poles, heads and ground cones, all instanced */
    camList = M.camList;
    var n = camList.length;
    var pole = new T.InstancedMesh(new T.CylinderGeometry(.45, .45, 10, 6), new T.MeshLambertMaterial({ color:F.edge }), n);
    camHead = new T.InstancedMesh(new T.BoxGeometry(2.6, 1.8, 1.8), new T.MeshLambertMaterial({ color:0xffffff }), n);
    var shape = new T.Shape(), R0 = 22, a = 35 * Math.PI / 180;
    shape.moveTo(0, 0); shape.lineTo(R0 * Math.cos(-a), R0 * Math.sin(-a)); shape.absarc(0, 0, R0, -a, a, false); shape.lineTo(0, 0);
    var coneGeo = new T.ShapeGeometry(shape); coneGeo.rotateX(Math.PI / 2);
    camInst = new T.InstancedMesh(coneGeo, new T.MeshBasicMaterial({ color:0xffffff, transparent:true, opacity:.22, depthWrite:false, side:T.DoubleSide }), n);
    /* cameras are information, not warnings: neutral; a dead one reads darker */
    var glow = col('--ink-3'), amber = col('--ink-2'), red = new T.Color(day ? 0x3A4553 : 0x0E151C);
    camList.forEach(function(c, i){
      var cc = c.s === 'offline' ? red : c.s === 'degraded' ? amber : glow;
      m4.makeTranslation(X(c.x), 5, Z(c.y)); pole.setMatrixAt(i, m4);
      m4.makeTranslation(X(c.x), 11, Z(c.y)); camHead.setMatrixAt(i, m4); camHead.setColorAt(i, cc);
      var rot = new T.Matrix4().makeRotationY(-c.a);
      m4.makeTranslation(X(c.x), 1.6, Z(c.y)).multiply(rot); camInst.setMatrixAt(i, m4); camInst.setColorAt(i, cc);
    });
    camInst.userData.cams = true; camHead.userData.cams = true;
    var cg = new T.Group(); cg.add(pole); cg.add(camHead); cg.add(camInst); cg.name = 'cams'; scene.add(cg);

    /* flows: raised arcs with dots running along them */
    var fg = new T.Group(); fg.name = 'flows'; flowDots = [];
    var arcMat = new T.MeshBasicMaterial({ color:col('--ink-3'), transparent:true, opacity:.35 });
    var dotMat = new T.MeshBasicMaterial({ color:col('--ink-2') });
    var dotGeo = new T.SphereGeometry(1.4, 10, 8);
    M.flows.forEach(function(f, i){
      var a0 = M.zoneGeo[f[0]], b0 = M.zoneGeo[f[1]];
      var A = new T.Vector3(X(a0[0] + a0[2] / 2), 4, Z(a0[1] + a0[3] / 2)), B = new T.Vector3(X(b0[0] + b0[2] / 2), 4, Z(b0[1] + b0[3] / 2));
      var mid = A.clone().add(B).multiplyScalar(.5); mid.y = 20 + A.distanceTo(B) * .22;
      var curve = new T.QuadraticBezierCurve3(A, mid, B);
      var tube = new T.Mesh(new T.TubeGeometry(curve, 40, .35 + f[2] / 60, 6, false), arcMat);
      tube.userData.flow = i; fg.add(tube);
      var k = Math.max(2, Math.ceil(f[2] / 4));
      for (var j = 0; j < k; j++){
        var dot = new T.Mesh(dotGeo, dotMat); fg.add(dot);
        flowDots.push({ m:dot, c:curve, o:j / k, sp:.00012 + f[2] * .000004 });
      }
    });
    scene.add(fg);

    /* selection: a ring at the base and a beacon above */
    ring = new T.Mesh(new T.RingGeometry(1, 1.25, 40), new T.MeshBasicMaterial({ color:col('--accent'), side:T.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);
    beacon = new T.Mesh(new T.CylinderGeometry(.8, .8, 40, 8), new T.MeshBasicMaterial({ color:col('--accent'), transparent:true, opacity:.7 }));
    beacon.visible = false; scene.add(beacon);

    cam = new T.PerspectiveCamera(FOV, 1, 4, 9000);
    api.ok = true;
  }

  /* ── colour, selection, brushing (driven from map.js) ──────────── */
  api.paint = function(state){
    if (!TOKMESH.length) return;
    var grey = new T.Color(css('--edge-2') || '#888'), metal = new T.Color(0x9AA5B1), LOADED = /Assigned|Built-up|Loaded/;
    TOKMESH.forEach(function(mesh){
      mesh.userData.list.forEach(function(u, i){
        /* a built-up pallet shows its status on the load; the plate stays aluminium */
        var c = mesh.userData.kind === 'plate' && LOADED.test(u.ops) ? metal.clone() : col(P.tokColorVar(u));
        if (state.brush && !state.brush[u.zone]) c.lerp(grey, .78);
        mesh.setColorAt(i, c);
      });
      mesh.instanceColor.needsUpdate = true;
    });
    M.zones.forEach(function(z){
      var w = P.zoneWash(z.id), mat = zoneMat[z.id];
      mat.color = col(w.c);
      var dim = state.brush && !state.brush[z.id];
      mat.opacity = w.o ? (dim ? .04 : Math.min(.5, w.o * 1.6)) : 0;
      var e = zoneEdge[z.id].material;
      var on = state.zone === z.id || state.hl === z.id;
      e.color = on ? col('--accent') : col('--edge-2'); e.dashSize = on ? 100 : 6; e.gapSize = on ? 0 : 4;
    });
    var u = state.uld && P.uld(state.uld);
    if (u && u._x != null && u._h3 != null){
      ring.scale.set(10, 10, 10); ring.position.set(X(u._x), u._lift + .2, Z(u._y)); ring.visible = true;
      beacon.position.set(X(u._x), u._lift + u._h3 + 22, Z(u._y)); beacon.visible = true;
    } else { ring.visible = beacon.visible = false; }
    request();
  };
  api.layers = function(L){
    if (!scene) return;
    scene.getObjectByName('cams').visible = L.cams;
    scene.getObjectByName('flows').visible = L.flows;
    request();
  };

  /* ── camera: orbit around a target, eased fits ─────────────────── */
  function size(){ var r = host.getBoundingClientRect(); return [Math.max(1, r.width), Math.max(1, r.height)]; }
  function place(){
    var ce = Math.cos(orb.el);
    cam.position.set(orb.tx + orb.dist * ce * Math.sin(orb.az), orb.dist * Math.sin(orb.el), orb.tz + orb.dist * ce * Math.cos(orb.az));
    cam.lookAt(orb.tx, 0, orb.tz);
  }
  function fitDist(box){
    var s = size(), asp = s[0] / s[1], tn = Math.tan(FOV * Math.PI / 360);
    var quarter = Math.round(orb.az / (Math.PI / 2)) % 2 !== 0;
    var w = quarter ? box[3] : box[2], h = quarter ? box[2] : box[3];
    var d1 = w / (2 * tn * asp), d2 = h * Math.sin(orb.el) / (2 * tn) + h * Math.cos(orb.el) * .35;
    return Math.max(d1, d2, 140) * 1.12;
  }
  api.fit = function(box, instant){
    if (!cam) return;
    var to = { tx:X(box[0] + box[2] / 2), tz:Z(box[1] + box[3] / 2), dist:fitDist(box) };
    if (instant){ orb.tx = to.tx; orb.tz = to.tz; orb.dist = to.dist; tween = null; request(); return; }
    tween = { t0:performance.now(), D:420, from:{ tx:orb.tx, tz:orb.tz, dist:orb.dist }, to:to };
    request();
  };
  api.rotate = function(toAz, box){
    tween = { t0:performance.now(), D:380, from:{ az:orb.az }, to:{ az:toAz }, box:box };
    request();
  };
  api.az = function(){ return orb.az; };

  /* ── render loop: runs only while visible ───────────────────────── */
  var dirty = true;
  function request(){ dirty = true; }
  function frame(t){
    raf = 0; if (!visible) return;
    var s = size();
    if (renderer.domElement.width !== Math.round(s[0] * renderer.getPixelRatio()) || renderer.domElement.height !== Math.round(s[1] * renderer.getPixelRatio())){
      renderer.setSize(s[0], s[1], false); cam.aspect = s[0] / s[1]; cam.updateProjectionMatrix(); dirty = true;
    }
    if (tween){
      var k = Math.min(1, (t - tween.t0) / tween.D), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      Object.keys(tween.to).forEach(function(key){ orb[key] = tween.from[key] + (tween.to[key] - tween.from[key]) * e; });
      if (tween.box) orb.dist = fitDist(tween.box);
      if (k >= 1) tween = null;
      dirty = true;
    }
    var flowsOn = scene.getObjectByName('flows').visible;
    if (flowsOn && !reduced){
      flowDots.forEach(function(d){ var p = (d.o + t * d.sp) % 1; d.m.position.copy(d.c.getPoint(p)); });
      dirty = true;
    }
    if (beacon.visible){ beacon.material.opacity = .45 + .3 * Math.sin(t / 300); dirty = true; }
    if (dirty){
      place(); renderer.render(scene, cam); dirty = false;
      if (cb.frame) cb.frame();
    }
    raf = requestAnimationFrame(frame);
  }
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* project a plan point (x, y, height) to pixels inside the viewer */
  api.project = function(x, y, h){
    var v = new T.Vector3(X(x), h || 0, Z(y)).project(cam), s = size();
    return { x:(v.x + 1) / 2 * s[0], y:(1 - v.y) / 2 * s[1], ok:v.z < 1 && v.z > -1 };
  };

  /* ── picking + orbit ────────────────────────────────────────────── */
  var ray = new T.Raycaster(), ndc = new T.Vector2();
  function pick(e){
    var r = canvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    var targets = TOKMESH.concat(scene.getObjectByName('cams').visible ? [camHead, camInst] : [])
      .concat(scene.getObjectByName('flows').visible ? scene.getObjectByName('flows').children.filter(function(o){ return o.userData.flow != null; }) : [])
      .concat(zonePlanes);
    var hit = ray.intersectObjects(targets, false)[0];
    if (!hit) return null;
    if (hit.object.userData.list) return { uld:hit.object.userData.list[hit.instanceId].id };
    if (hit.object === camHead || hit.object === camInst) return { cam:camList[hit.instanceId].id };
    if (hit.object.userData.flow != null) return { flow:hit.object.userData.flow };
    if (hit.object.userData.z) return { zone:hit.object.userData.z };
    return null;
  }
  function bindPointer(){
    var down = null, moved = false;
    canvas.addEventListener('pointerdown', function(e){ down = { x:e.clientX, y:e.clientY, az:orb.az, el:orb.el }; moved = false; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', function(e){
      if (down){
        var dx = e.clientX - down.x, dy = e.clientY - down.y;
        if (!moved && Math.abs(dx) + Math.abs(dy) > 4){ moved = true; canvas.style.cursor = 'grabbing'; cb.hover(null, e); }
        if (moved){
          tween = null;
          orb.az = down.az - dx * .006;
          orb.el = Math.max(.22, Math.min(1.42, down.el + dy * .005));
          request(); cb.rotate();
          return;
        }
      }
      cb.hover(pick(e), e);
    });
    canvas.addEventListener('pointerup', function(e){
      canvas.style.cursor = '';
      if (down && !moved) cb.click(pick(e));
      down = null;
    });
    canvas.addEventListener('pointerleave', function(e){ if (!down) cb.hover(null, e); });
    canvas.addEventListener('wheel', function(e){
      e.preventDefault(); tween = null;
      orb.dist = Math.max(120, Math.min(3800, orb.dist * (1 + e.deltaY * .0012)));
      request();
    }, { passive:false });
  }

  /* ── lifecycle ──────────────────────────────────────────────────── */
  /* opts: { canvas, host, provider:{tokColorVar, zoneWash, uld}, on:{click, hover, frame, rotate} } */
  api.init = function(opts){
    canvas = opts.canvas; host = opts.host; P = opts.provider; cb = opts.on;
    try {
      renderer = new T.WebGLRenderer({ canvas:canvas, antialias:true });
    } catch (e){ api.ok = false; return false; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    build(); bindPointer();
    return true;
  };
  api.rebuild = function(state, layers){
    if (!renderer) return;
    var keep = { az:orb.az, el:orb.el, dist:orb.dist, tx:orb.tx, tz:orb.tz };
    scene.traverse(function(o){
      if (o.geometry) o.geometry.dispose();
      if (o.material){ [].concat(o.material).forEach(function(m){ if (m.map) m.map.dispose(); m.dispose(); }); }
    });
    build(); Object.assign(orb, keep);
    var s = size(); cam.aspect = s[0] / s[1]; cam.updateProjectionMatrix();   /* the new camera starts square */
    api.paint(state); api.layers(layers);
  };
  api.show = function(){ visible = true; canvas.style.display = 'block'; request(); if (!raf) raf = requestAnimationFrame(frame); };
  api.hide = function(){ visible = false; canvas.style.display = 'none'; if (raf){ cancelAnimationFrame(raf); raf = 0; } };
  api.reset = function(){ orb.az = 0; orb.el = .72; };
})();
