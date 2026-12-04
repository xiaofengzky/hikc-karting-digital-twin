/* ============================================================
   赛道几何 + 地形（已接入 CAD 施工图高程、-4%~+4% 横坡倾角、6cm 3D 锯齿路肩、5 处蓝白条纹缓冲区）
   ============================================================ */
const TRACK = { P: [], T: [], N: [], HW: [], CAM: [], KP: [], KN: [], AP: [], AN: [], N_: 0, L: 0, s: [] };

function buildTrack() {
  const D = TRACK_DATA;
  const n = D.pts.length;
  TRACK.N_ = n; TRACK.L = D.length;
  for (let i = 0; i < n; i++) {
    TRACK.P.push(new THREE.Vector3(D.pts[i][0], D.pts[i][1], D.pts[i][2]));
    TRACK.HW.push(D.hw[i]);
    TRACK.CAM.push(D.camber ? D.camber[i] : 0);
    TRACK.KP.push(D.kerbP ? D.kerbP[i] : 0);
    TRACK.KN.push(D.kerbN ? D.kerbN[i] : 0);
    TRACK.AP.push(D.apronP ? D.apronP[i] : 0);
    TRACK.AN.push(D.apronN ? D.apronN[i] : 0);
    TRACK.s.push(i * D.step);
  }
  for (let i = 0; i < n; i++) {
    const a = TRACK.P[(i - 1 + n) % n], b = TRACK.P[(i + 1) % n];
    const t = new THREE.Vector3().subVectors(b, a); t.y = 0; t.normalize();
    TRACK.T.push(t);
    TRACK.N.push(new THREE.Vector3(t.z, 0, -t.x));   // +N 指向北/P房侧（右弯外侧），与 CAD camber 符号完全一致
  }
}

/* 按弧长取赛道位置与倾角 */
function trackAt(s) {
  const L = TRACK.L, n = TRACK.N_;
  s = ((s % L) + L) % L;
  const ds = L / n;
  const f = s / ds;
  const i = Math.floor(f) % n, j = (i + 1) % n, t = f - Math.floor(f);
  const dy = (TRACK.P[j].y - TRACK.P[i].y) / ds;
  return {
    p: new THREE.Vector3().lerpVectors(TRACK.P[i], TRACK.P[j], t),
    t: TRACK.T[i].clone().lerp(TRACK.T[j], t).normalize(),
    nrm: TRACK.N[i].clone().lerp(TRACK.N[j], t).normalize(),
    hw: lerp(TRACK.HW[i], TRACK.HW[j], t),
    camber: lerp(TRACK.CAM[i], TRACK.CAM[j], t),
    kerbP: lerp(TRACK.KP[i], TRACK.KP[j], t),
    kerbN: lerp(TRACK.KN[i], TRACK.KN[j], t),
    apronP: lerp(TRACK.AP[i], TRACK.AP[j], t),
    apronN: lerp(TRACK.AN[i], TRACK.AN[j], t),
    dy,
    i
  };
}

function roadSurfaceY(t, lat, dz = 0.06) {
  return t.p.y + t.camber * lat + dz;
}

/* 让三角面朝上 */
function faceUp(geo) {
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal;
  if (nrm.getY(0) < 0) {
    const idx = geo.index;
    if (idx) {
      const a = idx.array;
      for (let i = 0; i < a.length; i += 3) { const tmp = a[i]; a[i] = a[i + 2]; a[i + 2] = tmp; }
      idx.needsUpdate = true;
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function stripGeometry(getVerts, closeLoop = true) {
  const n = TRACK.N_;
  const pos = [], uv = [], idx = [];
  let vi = 0;
  for (let i = 0; i <= (closeLoop ? n : n - 1); i++) {
    const k = i % n;
    const v = getVerts(k, i);
    pos.push(v[0].x, v[0].y, v[0].z, v[1].x, v[1].y, v[1].z);
    uv.push(v[0].u, v[0].v, v[1].u, v[1].v);
    if (i < (closeLoop ? n : n - 1)) {
      const a = vi, b = vi + 1, c = vi + 2, d = vi + 3;
      idx.push(a, c, b, b, c, d);
    }
    vi += 2;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return faceUp(g);
}

/* ---------- 地形高度场 ---------- */
let _lowPts = null;
function terrainHeight(x, z) {
  if (!_lowPts) {
    _lowPts = [];
    const stride = Math.max(1, Math.round(TRACK.N_ / 78));
    for (let i = 0; i < TRACK.N_; i += stride)
      _lowPts.push([TRACK.P[i].x, TRACK.P[i].y, TRACK.P[i].z]);
  }
  let sw = 0, sy = 0;
  for (let k = 0; k < _lowPts.length; k++) {
    const p = _lowPts[k];
    const dx = x - p[0], dz = z - p[2];
    const d2 = dx * dx + dz * dz;
    if (d2 > 260 * 260) continue;
    const w = 1 / (d2 + 240);
    sw += w; sy += w * p[1];
  }
  let h = sw > 0 ? sy / sw : 0;
  // 远处自然起伏
  const far = smoothstep(180, 620, Math.hypot(x * 0.9, z));
  h += far * (fbm(x * 0.0032 + 11, z * 0.0032 - 5, 3) - 0.5) * 15;
  // 东侧王母湖盆
  const shoreWob = (fbm(x * 0.0038 + 3.1, z * 0.0038 - 1.7, 3) - 0.5) * 150;
  const lakeMask = smoothstep(196, 276, -x + shoreWob)
                 * (1 - smoothstep(700, 800, -x + shoreWob))
                 * (1 - smoothstep(-60, 160, z + shoreWob * 0.5))
                 * (1 - smoothstep(520, 660, -z + shoreWob * 0.4));
  h = lerp(h, -6.0, lakeMask);
  if (lakeMask > 0.97) h = -6.0;
  // 西侧澴河
  const river = smoothstep(-212, -270, x) * (1 - smoothstep(-420, -540, x));
  h = lerp(h, -3.0, river * 0.9);
  // 南侧道路平台
  const road = smoothstep(138, 162, z) * (1 - smoothstep(210, 246, z));
  h = lerp(h, -0.9, road * 0.8);
  // 南侧城南大道走廊（z≈332）
  const southRd = (1 - smoothstep(34, 78, Math.abs(z - 332))) * (1 - smoothstep(400, 470, Math.abs(x + 160)));
  h = lerp(h, -0.95, southRd);
  // 东侧主干道走廊
  const corridor = (1 - smoothstep(22, 34, Math.abs(x - 168))) * (1 - smoothstep(300, 380, Math.abs(z - 10)));
  h = lerp(h, -0.95, corridor);
  // 入口支路走廊（自主干道向西接入场地）
  const spurCorr = (1 - smoothstep(18, 32, Math.abs(z - 180))) * (1 - smoothstep(90, 112, Math.abs(x - 138)));
  h = lerp(h, -0.95, spurCorr);
  // 维修区水泥广场 + 木质休息台 + 内部车道 + 三层白色综合休息楼区域统一平整（防草地穿模）
  const pudZ = smoothstep(70, 78, z) * (1 - smoothstep(148, 162, z));
  const pudX = smoothstep(-94, -82, x) * (1 - smoothstep(50, 62, x));
  h = lerp(h, 0.52, pudZ * pudX);
  // 停车场平台
  const parkCorr = (1 - smoothstep(30, 44, Math.abs(z - 180))) * (1 - smoothstep(50, 64, Math.abs(x - 52)));
  h = lerp(h, -0.98, parkCorr);
  return h;
}

/* 最终地表高度（含赛道与宽缓冲区下压，供地形网格与护栏/轮胎/裁判站/高杆灯共用） */
function groundY(x, z) {
  let y = terrainHeight(x, z);
  const tp = nearestTrackPoint(x, z);
  if (tp) {
    const k = tp.i;
    const p = TRACK.P[k], nn = TRACK.N[k], cam = TRACK.CAM[k];
    const lat = (x - p.x) * nn.x + (z - p.z) * nn.z;
    const maxEdge = tp.hw + Math.max(TRACK.KP[k] + TRACK.AP[k], TRACK.KN[k] + TRACK.AN[k]);
    const flatR = maxEdge + 6.5;   // 宽于一个地形网格单元，彻底杜绝宽缓冲区外沿被草坡吞没
    const blendR = flatR + 14.0;
    if (tp.d < blendR) {
      const planeY = p.y + cam * clamp(lat, -(maxEdge + 1.5), maxEdge + 1.5);
      // 无论周边原地形高低，在缓冲区范围内强制压到路面倾角平面下方 0.42m
      const target = planeY - 0.42;
      const w = smoothstep(blendR, flatR, tp.d);
      y = lerp(y, Math.min(y, target), w);
      if (tp.d <= flatR) y = target;
    }
  }
  return y;
}

function buildTerrain() {
  const SIZE = 1500, SEG = 380;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = [];
  const cGrass = new THREE.Color(0x4a6b39);
  const cGrass2 = new THREE.Color(0x5c7d45);
  const cDry = new THREE.Color(0x7a8654);
  const cMud = new THREE.Color(0x4a4a3c);
  const cWater = new THREE.Color(0x2a3a3a);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const y = groundY(x, z);
    pos.setY(i, y);

    const n1 = fbm(x * 0.011, z * 0.011, 2);
    const n2 = vnoise(x * 0.05, z * 0.05);
    let c = cGrass.clone().lerp(cGrass2, n1);
    c.lerp(cDry, smoothstep(0.62, 0.95, n1) * 0.55);
    c.offsetHSL(0, 0, (n2 - 0.5) * 0.045);
    if (y < -0.4) c.lerp(cMud, smoothstep(-0.4, -2.4, y));
    if (y < -2.95) c.lerp(cWater, smoothstep(-2.95, -4.6, y));

    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const gt = tex(grassTexture('#ffffff', 18), 90, 90, 4);
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true, map: gt, roughness: 0.97, metalness: 0.0
  });
  const m = new THREE.Mesh(geo, mat);
  m.receiveShadow = true;
  m.name = 'terrain';
  scene.add(m);
  return m;
}

/* 赛道点空间索引（网格哈希，O(1) 最近点查询） */
const TGRID = { cell: 28, map: null };
function buildTrackGrid() {
  TGRID.map = new Map();
  for (let i = 0; i < TRACK.N_; i++) {
    const p = TRACK.P[i];
    const gx = Math.floor(p.x / TGRID.cell), gz = Math.floor(p.z / TGRID.cell);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const k = (gx + a) + ',' + (gz + b);
      let arr = TGRID.map.get(k);
      if (!arr) { arr = []; TGRID.map.set(k, arr); }
      arr.push(i);
    }
  }
}

function nearestTrackPoint(x, z) {
  if (!TGRID.map) buildTrackGrid();
  const gx = Math.floor(x / TGRID.cell), gz = Math.floor(z / TGRID.cell);
  const arr = TGRID.map.get(gx + ',' + gz);
  let best = -1, bd = Infinity;
  if (arr) {
    for (let k = 0; k < arr.length; k++) {
      const i = arr[k], p = TRACK.P[i];
      const d = (x - p.x) ** 2 + (z - p.z) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
  }
  if (best < 0) {
    for (let i = 0; i < TRACK.N_; i += 3) {
      const p = TRACK.P[i];
      const d = (x - p.x) ** 2 + (z - p.z) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
  }
  if (best < 0) return null;
  return { y: TRACK.P[best].y, hw: TRACK.HW[best], i: best, d: Math.sqrt(bd) };
}
function distToTrack(x, z) {
  const t = nearestTrackPoint(x, z);
  return t ? t.d : 9999;
}

/* ============================================================
   赛道面层（含 CAD 真实横坡倾角 + 白边线 + 6cm 3D 锯齿路肩 + 5 处粗条纹缓冲区）
   ============================================================ */
let roadMat, wetLayer, kerbMesh, kerbMeshes = [];
let _roadTex = null;

function buildRoad() {
  const am = asphaltMaps();
  _roadTex = am;
  const map = tex(am.map, 1, 1, 16);
  const rough = new THREE.CanvasTexture(am.rough);
  rough.wrapS = rough.wrapT = THREE.RepeatWrapping;

  roadMat = new THREE.MeshStandardMaterial({
    map, roughnessMap: rough, roughness: 0.92, metalness: 0.0,
    color: 0xffffff, envMapIntensity: 0.36
  });
  roadMat.userData.baseMap = map;
  roadMat.userData.baseRough = rough;

  const ds = TRACK_DATA.step;
  const geo = stripGeometry((k, i) => {
    const p = TRACK.P[k], nn = TRACK.N[k], hw = TRACK.HW[k], cam = TRACK.CAM[k];
    const v = (i * ds) / 14.0;
    const L = p.clone().addScaledVector(nn, -hw);
    const R = p.clone().addScaledVector(nn, hw);
    return [
      { x: L.x, y: p.y - cam * hw + 0.06, z: L.z, u: 0, v },
      { x: R.x, y: p.y + cam * hw + 0.06, z: R.z, u: 1, v }
    ];
  });
  const road = new THREE.Mesh(geo, roadMat);
  road.receiveShadow = true;
  road.name = 'road';
  scene.add(road);

  // 赛道两侧白色边线（0.25m 宽，严格贴合横坡倾角）
  const edgeMat = new THREE.MeshStandardMaterial({
    color: 0xebeef2, roughness: 0.72, metalness: 0.0,
    polygonOffset: true, polygonOffsetFactor: -3
  });
  for (const sgn of [-1, 1]) {
    const eg = stripGeometry((k, i) => {
      const p = TRACK.P[k], nn = TRACK.N[k], hw = TRACK.HW[k], cam = TRACK.CAM[k];
      const latA = sgn * (hw - 0.25), latB = sgn * hw;
      const A = p.clone().addScaledVector(nn, latA);
      const B = p.clone().addScaledVector(nn, latB);
      return [
        { x: A.x, y: p.y + cam * latA + 0.068, z: A.z, u: 0, v: i * ds * 0.5 },
        { x: B.x, y: p.y + cam * latB + 0.068, z: B.z, u: 1, v: i * ds * 0.5 }
      ];
    });
    const em = new THREE.Mesh(eg, edgeMat);
    em.receiveShadow = true;
    scene.add(em);
  }

  // 水膜（湿滑反光层，跟随真实横坡）
  const wgeo = geo.clone();
  wetLayer = new THREE.Mesh(wgeo, new THREE.MeshStandardMaterial({
    color: 0x0d1418, roughness: 0.045, metalness: 0.85,
    transparent: true, opacity: 0, envMapIntensity: 1.35,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2
  }));
  wetLayer.position.y = 0.014;
  wetLayer.renderOrder = 2;
  scene.add(wetLayer);

  buildKerbs();
  buildRunoff();
  buildStartLine();
}

function buildSawtoothKerbTextures() {
  // 512x512: V=2.0m 周期 = 1m 蓝 + 1m 白 = 6 颗 0.333m 短锯齿 + 暗槽立体阴影
  const W = 256, H = 512;
  const { c: dc, x: dg } = cv(W, H);
  const { c: bc, x: bg } = cv(W, H);
  const dImg = dg.createImageData(W, H);
  const bImg = bg.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    const vFrac = 1.0 - (y + 0.5) / H;
    const phase = (vFrac * 6.0) % 1.0;
    const isBlue = vFrac < 0.5;
    const toothBase = phase < 0.68 ? phase / 0.68 : (1.0 - phase) / 0.32;
    const isDrop = phase >= 0.68;
    const isSeam = (phase > 0.90 || phase < 0.04);
    for (let x = 0; x < W; x++) {
      const uFrac = (x + 0.5) / W; // 0=内沿, 1=外沿
      const uMask = clamp((uFrac - 0.06) / 0.68, 0, 1);
      const hVal = toothBase * uMask;
      const sh = (isDrop ? -46 : 12 * phase) * clamp(uFrac * 1.45, 0, 1);
      const sm = isSeam ? -36 * clamp(uFrac * 1.3, 0.25, 1) : 0;
      const noise = (vnoise(x * 0.35, y * 0.35) - 0.5) * 9;
      const r0 = isBlue ? 24 : 234, g0 = isBlue ? 74 : 236, b0 = isBlue ? 198 : 240;
      const idx = (y * W + x) * 4;
      dImg.data[idx] = clamp(r0 + sh + sm + noise, 10, 250);
      dImg.data[idx + 1] = clamp(g0 + sh + sm + noise, 10, 250);
      dImg.data[idx + 2] = clamp(b0 + sh + sm + noise, 10, 250);
      dImg.data[idx + 3] = 255;
      const bv = clamp(Math.round(hVal * 255), 0, 255);
      bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bv;
      bImg.data[idx + 3] = 255;
    }
  }
  dg.putImageData(dImg, 0, 0);
  bg.putImageData(bImg, 0, 0);
  return { map: tex(dc, 1, 1, 8), bump: tex(bc, 1, 1, 4) };
}

function buildKerbs() {
  // 对照实拍与 CAD k_KERB_6CM_POSITIVE: 仅在弯道区段铺设 6cm 真实 3D 短锯齿蓝白路肩
  const kt = buildSawtoothKerbTextures();
  const kMat = new THREE.MeshStandardMaterial({
    map: kt.map, bumpMap: kt.bump, bumpScale: 0.035,
    roughness: 0.64, metalness: 0.0
  });
  kerbMeshes = [];
  const N = TRACK.N_, ds = TRACK.L / N;
  const TOOTH_LEN = 2.0 / 6.0;
  const SUB = 10; // 1.0m 段细分 10 份 (~0.10m 步距)，真实刻画每颗 0.333m 短锯齿

  for (const side of [-1, 1]) {
    const arrW = side > 0 ? TRACK.KP : TRACK.KN;
    const segs = [];
    let i = 0;
    while (i < N) {
      if (arrW[i] > 0.03) {
        let j = i;
        while (j < N && arrW[j] > 0.03) j++;
        segs.push([Math.max(0, i - 1), Math.min(N - 1, j)]);
        i = j;
      } else i++;
    }
    for (const [i0, i1] of segs) {
      if (i1 <= i0) continue;
      const steps = (i1 - i0) * SUB;
      const pos = [], uv = [], idx = [];
      let sArc = 0, prevX = 0, prevZ = 0, vi = 0;
      for (let k = 0; k <= steps; k++) {
        const s = (i0 + k / SUB) * ds;
        const t = trackAt(s);
        const kw = side > 0 ? t.kerbP : t.kerbN;
        const latIn = side * t.hw;
        const latOut = side * (t.hw + kw);
        const A = t.p.clone().addScaledVector(t.nrm, latIn);
        const B = t.p.clone().addScaledVector(t.nrm, latOut);
        if (k > 0) sArc += Math.hypot(A.x - prevX, A.z - prevZ);
        prevX = A.x; prevZ = A.z;
        const phase = (sArc / TOOTH_LEN) % 1.0;
        const tooth = phase < 0.68 ? phase / 0.68 : (1.0 - phase) / 0.32;
        const taper = clamp(kw / 0.55, 0, 1);
        const yIn = t.p.y + t.camber * latIn + 0.066;
        const yOut = t.p.y + t.camber * latOut + 0.065 + 0.054 * tooth * taper;
        pos.push(A.x, yIn, A.z, B.x, yOut, B.z);
        const v = sArc / 2.0;
        uv.push(0, v, 1, v);
        if (k < steps) idx.push(vi, vi + 2, vi + 1, vi + 1, vi + 2, vi + 3);
        vi += 2;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      faceUp(g);
      const m = new THREE.Mesh(g, kMat);
      m.receiveShadow = true;
      m.castShadow = false;
      scene.add(m);
      kerbMeshes.push(m);
    }
  }
  kerbMesh = kerbMeshes[0] || null;
}

function buildRunoff() {
  // 对照航拍图: 5 处大面积蓝白粗平行条纹缓冲区 (4条/周期 = 约 1.25m/条, 内到外 白-蓝-白-蓝)
  const { c: sc, x: sg } = cv(256, 128);
  const cols = ['#e8ecf0', '#1848bc', '#e8ecf0', '#1848bc'];
  for (let b = 0; b < 4; b++) {
    sg.fillStyle = cols[b];
    sg.fillRect(b * 64, 0, 64, 128);
  }
  const stex = tex(sc, 1, 1, 8);
  const sMat = new THREE.MeshStandardMaterial({
    map: stex, roughness: 0.86, metalness: 0.0,
    polygonOffset: true, polygonOffsetFactor: -1
  });

  const N = TRACK.N_, ds = TRACK.L / N;
  for (const side of [-1, 1]) {
    const arrA = side > 0 ? TRACK.AP : TRACK.AN;
    const segs = [];
    let i = 0;
    while (i < N) {
      if (arrA[i] > 0.05) {
        let j = i;
        while (j < N && arrA[j] > 0.05) j++;
        segs.push([Math.max(0, i - 1), Math.min(N - 1, j)]);
        i = j;
      } else i++;
    }
    for (const [i0, i1] of segs) {
      if (i1 <= i0) continue;
      const pos = [], uv = [], idx = [];
      let vi = 0;
      for (let k = i0; k <= i1; k++) {
        const s = k * ds;
        const t = trackAt(s);
        const kw = side > 0 ? t.kerbP : t.kerbN;
        const aw = side > 0 ? t.apronP : t.apronN;
        const latIn = side * (t.hw + kw);
        const latOut = side * (t.hw + kw + aw);
        const A = t.p.clone().addScaledVector(t.nrm, latIn);
        const B = t.p.clone().addScaledVector(t.nrm, latOut);
        const yIn = t.p.y + t.camber * latIn + 0.064;
        const yOut = t.p.y + t.camber * latOut + 0.058;
        pos.push(A.x, yIn, A.z, B.x, yOut, B.z);
        const uOut = clamp(aw / 5.0, 0.05, 1.05);
        uv.push(0, s / 6.0, uOut, s / 6.0);
        if (k < i1) idx.push(vi, vi + 2, vi + 1, vi + 1, vi + 2, vi + 3);
        vi += 2;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      faceUp(g);
      const m = new THREE.Mesh(g, sMat);
      m.receiveShadow = true;
      scene.add(m);
    }
  }
}

function buildStartLine() {
  // 对照实拍与航拍图: 贴合 +2% 横坡的棋盘格起跑线 + 宽双列错位 18 排卡丁车发车格
  function buildTiltedStrip(s0, s1, latCenter, width, zOff, mat, isCheckered = false) {
    const len = Math.abs(s1 - s0);
    const steps = Math.max(2, Math.ceil(len / 1.5));
    const latA = latCenter - width / 2, latB = latCenter + width / 2;
    const pos = [], uv = [], idx = [];
    let vi = 0;
    for (let k = 0; k <= steps; k++) {
      const ss = s0 + (s1 - s0) * (k / steps);
      const tt = trackAt(ss);
      const A = tt.p.clone().addScaledVector(tt.nrm, latA);
      const B = tt.p.clone().addScaledVector(tt.nrm, latB);
      pos.push(
        A.x, tt.p.y + tt.camber * latA + zOff, A.z,
        B.x, tt.p.y + tt.camber * latB + zOff, B.z
      );
      const v = isCheckered ? (k / steps) : (k * len / steps * 0.5);
      uv.push(0, v, 1, v);
      if (k < steps) idx.push(vi, vi + 2, vi + 1, vi + 1, vi + 2, vi + 3);
      vi += 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    faceUp(geo);
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    scene.add(m);
  }

  const t0 = trackAt(0);
  // 棋盘格起跑线
  const { c, x: g } = cv(320, 48);
  const cellW = 20, cellH = 24;
  for (let y = 0; y < 2; y++) for (let x = 0; x < 16; x++) {
    g.fillStyle = (x + y) % 2 ? '#141414' : '#f2f2f2';
    g.fillRect(x * cellW, y * cellH, cellW, cellH);
  }
  const sfMat = new THREE.MeshStandardMaterial({
    map: tex(c, 1, 1, 8), roughness: 0.6,
    polygonOffset: true, polygonOffsetFactor: -4
  });
  buildTiltedStrip(-0.95, 0.95, 0, t0.hw * 2, 0.074, sfMat, true);

  // 宽双列错位 18 排卡丁车发车格（与 AC Mod / 实拍图严格一致）
  const gridMat = new THREE.MeshStandardMaterial({
    color: 0xe8ebee, roughness: 0.76, transparent: true, opacity: 0.92,
    polygonOffset: true, polygonOffsetFactor: -4
  });
  const stepS = 4.5, nRows = 18;
  const groups = [
    { lat: -t0.hw * 0.48, half: t0.hw * 0.34, sStart: -5.0 },
    { lat:  t0.hw * 0.48, half: t0.hw * 0.34, sStart: -7.25 }
  ];
  for (const grp of groups) {
    const sEnd = grp.sStart - stepS * nRows;
    for (const edge of [-1, 1]) {
      buildTiltedStrip(sEnd, grp.sStart, grp.lat + edge * grp.half, 0.13, 0.072, gridMat, false);
    }
    const crossW = grp.half * 2 + 0.14;
    for (let k = 0; k <= nRows; k++) {
      const ss = grp.sStart - k * stepS;
      buildTiltedStrip(ss - 0.065, ss + 0.065, grp.lat, crossW, 0.072, gridMat, false);
    }
  }
}

/* 沿赛道的局部坐标系：p 为原点，lx 沿切线，lz 沿外侧法线 */
function trackFrame(s, off) {
  const t = trackAt(s);
  const p = t.p.clone().addScaledVector(t.nrm, off);
  const a = Math.atan2(t.t.z, t.t.x);
  return { p, a, ry: -a, ca: Math.cos(a), sa: Math.sin(a), hw: t.hw, t };
}
function localToWorld(f, lx, lz) {
  return new THREE.Vector3(
    f.p.x + lx * f.ca + lz * f.sa,
    f.p.y,
    f.p.z + lx * f.sa - lz * f.ca
  );
}
