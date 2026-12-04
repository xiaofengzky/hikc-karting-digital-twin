/* ============================================================
   建筑：看台 / 控制塔 / 维修区 / 围场 / 入口 / 停车
   ============================================================ */
const MAT = {};
function initMats() {
  const conc = tex(concreteTexture('#9a9b9d'), 4, 2, 4);
  MAT.concrete = new THREE.MeshStandardMaterial({ map: conc, roughness: 0.9, metalness: 0.02 });
  MAT.concreteDark = new THREE.MeshStandardMaterial({ color: 0x6b6d70, roughness: 0.92 });
  MAT.white = new THREE.MeshStandardMaterial({ color: 0xe9eaec, roughness: 0.72 });
  MAT.offwhite = new THREE.MeshStandardMaterial({ color: 0xd6d8da, roughness: 0.8 });
  MAT.metal = new THREE.MeshStandardMaterial({ color: 0x8f959c, roughness: 0.45, metalness: 0.72 });
  MAT.darkMetal = new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.55, metalness: 0.6 });
  MAT.red = new THREE.MeshStandardMaterial({ color: 0xc42a1b, roughness: 0.68 });
  MAT.seat = new THREE.MeshStandardMaterial({ color: 0xb02a20, roughness: 0.85 });
  MAT.glass = new THREE.MeshStandardMaterial({
    color: 0x2e4a63, roughness: 0.08, metalness: 0.55,
    transparent: true, opacity: 0.72, envMapIntensity: 1.4
  });
  MAT.roof = new THREE.MeshStandardMaterial({ color: 0xd2d6da, roughness: 0.55, metalness: 0.25 });
  MAT.roofDark = new THREE.MeshStandardMaterial({ color: 0x2b3038, roughness: 0.62, metalness: 0.3 });
  MAT.asphalt = new THREE.MeshStandardMaterial({ color: 0x5f636a, roughness: 0.96 });
  MAT.roll = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.7, metalness: 0.35 });
  MAT.canvasWhite = new THREE.MeshStandardMaterial({ color: 0xf0f1f2, roughness: 0.85, side: THREE.DoubleSide });
}

function addBox(g, w, h, d, mat, x, y, z, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y + h / 2, z);
  m.rotation.y = ry;
  m.castShadow = true; m.receiveShadow = true;
  g.add(m);
  return m;
}

/* ---- 主看台 ---- */
function buildGrandstand() {
  const s0 = 2;
  const t = trackAt(s0);
  const a = Math.atan2(t.t.z, t.t.x);
  const p = t.p.clone().addScaledVector(t.nrm, -(t.hw + 18));
  const gy = terrainHeight(p.x, p.z);
  const g = new THREE.Group();
  g.position.set(p.x, gy, p.z);
  g.rotation.y = -a;

  const LEN = 86, ROWS = 12, DEPTH = 1.6, RISE = 0.66;
  // 台阶
  for (let i = 0; i < ROWS; i++) {
    const z = 9.2 - i * DEPTH;
    const y = i * RISE;
    const step = addBox(g, LEN, RISE, DEPTH, MAT.concrete, 0, y, z);
    // 座椅面
    const seat = new THREE.Mesh(new THREE.BoxGeometry(LEN - 1.2, 0.14, DEPTH * 0.72), MAT.seat);
    seat.position.set(0, y + RISE + 0.04, z);
    seat.castShadow = true; seat.receiveShadow = true;
    g.add(seat);
  }
  // 后墙
  const backY = ROWS * RISE;
  addBox(g, LEN, 1.1, 0.5, MAT.concreteDark, 0, backY, 9.2 - ROWS * DEPTH - 0.2);

  // 顶棚
  const roofY = backY + 4.6;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(LEN + 4, 0.42, 15.5), MAT.roofDark);
  roof.position.set(0, roofY, 2.0);
  roof.rotation.x = -0.055;
  roof.castShadow = true; roof.receiveShadow = true;
  g.add(roof);
  // 檐口
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(LEN + 4, 0.75, 0.35), MAT.red);
  fascia.position.set(0, roofY - 0.3, 9.9);
  g.add(fascia);
  // 立柱
  for (let i = -2; i <= 2; i++) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, roofY, 8), MAT.metal);
    col.position.set(i * 20, roofY / 2, 9.6);
    col.castShadow = true;
    g.add(col);
    // 斜撑
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 4.4), MAT.metal);
    br.position.set(i * 20, roofY - 1.2, 7.6);
    br.rotation.x = 0.72;
    g.add(br);
  }
  // 顶部品牌条
  const { c, x: gg } = cv(1024, 128);
  gg.fillStyle = '#0d0f13'; gg.fillRect(0, 0, 1024, 128);
  gg.fillStyle = '#ff3b1f'; gg.fillRect(0, 0, 1024, 9);
  gg.fillStyle = '#ffffff'; gg.font = 'bold 62px sans-serif'; gg.textAlign = 'center';
  gg.fillText('HIKC 湖北国际卡丁车赛车场', 512, 88);
  const signMat = new THREE.MeshStandardMaterial({ map: tex(c, 1, 1, 8), roughness: 0.7, side: THREE.DoubleSide });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(LEN + 4, 2.1), signMat);
  sign.position.set(0, roofY - 1.9, 9.92);
  g.add(sign);

  scene.add(g);
  return g;
}

/* ---- 赛事控制塔 ---- */
function buildControlTower() {
  const s0 = 88;
  const t = trackAt(s0);
  const a = Math.atan2(t.t.z, t.t.x);
  const p = t.p.clone().addScaledVector(t.nrm, (t.hw + 58));
  const gy = terrainHeight(p.x, p.z);
  const g = new THREE.Group();
  g.position.set(p.x, gy, p.z);
  g.rotation.y = -a;

  addBox(g, 11, 8.5, 9, MAT.concrete, 0, 0, 0);
  // 玻璃层
  addBox(g, 11.6, 3.2, 9.6, MAT.glass, 0, 8.5, 0);
  // 挑檐
  const cap = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.5, 11.4), MAT.roof);
  cap.position.set(0, 12.1, 0); cap.castShadow = true;
  g.add(cap);
  // 栏杆
  addBox(g, 13.4, 0.7, 0.1, MAT.metal, 0, 11.7, 5.6);
  // 通讯天线
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 7, 6), MAT.metal);
  mast.position.set(3.4, 15.6, -2); mast.castShadow = true;
  g.add(mast);
  for (let i = 0; i < 3; i++) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.07, 10), MAT.metal);
    d.position.set(3.4, 13.6 + i * 1.5, -2);
    g.add(d);
  }
  scene.add(g);
  return g;
}

/* ---- 精细化 P 房 + 木质休息平台 + 3 层现代白色悬挑综合休息楼（同步 AC Mod 实拍版，无静态停放车） ---- */
function makeSlantedPrismGeo(x0, x1, zBotF, zBotB, yBot, zTopF, zTopB, yTop, xTopShift0 = 0, xTopShift1 = 0) {
  const V = [
    [x0, yBot, zBotF], [x1, yBot, zBotF], [x1, yBot, zBotB], [x0, yBot, zBotB],
    [x0 + xTopShift0, yTop, zTopF], [x1 + xTopShift1, yTop, zTopF],
    [x1 + xTopShift1, yTop, zTopB], [x0 + xTopShift0, yTop, zTopB],
  ];
  const quads = [
    [0, 1, 5, 4], [2, 3, 7, 6], [3, 0, 4, 7],
    [1, 2, 6, 5], [4, 5, 6, 7], [3, 2, 1, 0],
  ];
  const pos = [], uv = [], idx = [];
  let vi = 0;
  for (const q of quads) {
    for (const k of q) pos.push(V[k][0], V[k][1], V[k][2]);
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    idx.push(vi, vi + 1, vi + 2, vi, vi + 2, vi + 3);
    vi += 4;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function buildPitBuilding() {
  const s0 = 24;
  const t = trackAt(s0);
  const a = Math.atan2(t.t.z, t.t.x);
  const p = t.p.clone().addScaledVector(t.nrm, t.hw + 25.0);
  const gy = t.p.y + t.camber * t.hw + 0.064;
  const g = new THREE.Group();
  g.position.set(p.x, gy, p.z);
  g.rotation.y = -a; // local +X=东(+t), -X=西(-t), +Y=上, +Z=南(赛道侧), -Z=北(休息综合楼侧)

  // 专用实拍建筑材质（轻量程序化 Canvas 贴图，零额外下载负载）
  const mCharcoal = new THREE.MeshStandardMaterial({ color: 0x4b4e54, roughness: 0.88, metalness: 0.06 });
  const mFrameLt  = new THREE.MeshStandardMaterial({ color: 0xc8ccd0, roughness: 0.62, metalness: 0.16 });
  const mClubWht  = new THREE.MeshStandardMaterial({ color: 0xebede9, roughness: 0.72, metalness: 0.04 });
  const mConcPad  = new THREE.MeshStandardMaterial({ color: 0xc6c9cc, roughness: 0.90, metalness: 0.02 });
  const mScales   = new THREE.MeshStandardMaterial({ color: 0x6f7792, roughness: 0.86 });
  const mGrassTop = new THREE.MeshStandardMaterial({ color: 0x567740, roughness: 0.95 });

  // 浅米色石材铺装贴图
  const { c: ptc, x: ptg } = cv(128, 128);
  ptg.fillStyle = '#dad3c4'; ptg.fillRect(0, 0, 128, 128);
  ptg.strokeStyle = '#9c9588'; ptg.lineWidth = 2;
  for (let i = 0; i <= 128; i += 32) { ptg.beginPath(); ptg.moveTo(i, 0); ptg.lineTo(i, 128); ptg.moveTo(0, i); ptg.lineTo(128, i); ptg.stroke(); }
  const mPodium = new THREE.MeshStandardMaterial({ map: tex(ptc, 12, 6, 4), roughness: 0.84 });

  // 深棕色防腐木平台贴图
  const { c: wdc, x: wdg } = cv(128, 128);
  wdg.fillStyle = '#4a3325'; wdg.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) { wdg.fillStyle = '#261912'; wdg.fillRect(0, y, 128, 1.5); }
  const mWood = new THREE.MeshStandardMaterial({ map: tex(wdc, 6, 4, 4), roughness: 0.86 });

  // 石笼碎石贴图
  const { c: gbc, x: gbg } = cv(128, 128);
  gbg.fillStyle = '#8b8982'; gbg.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 120; i++) {
    const v = 115 + Math.floor(srnd() * 70);
    gbg.fillStyle = `rgb(${v},${v - 2},${v - 6})`;
    gbg.fillRect(srnd() * 124, srnd() * 124, 9, 7);
  }
  gbg.strokeStyle = 'rgba(210,216,220,0.65)'; gbg.lineWidth = 1;
  for (let i = 0; i <= 128; i += 16) { gbg.beginPath(); gbg.moveTo(i, 0); gbg.lineTo(i, 128); gbg.moveTo(0, i); gbg.lineTo(128, i); gbg.stroke(); }
  const mGabion = new THREE.MeshStandardMaterial({ map: tex(gbc, 4, 1, 4), roughness: 0.92 });

  // 压纹不锈钢水箱贴图
  const { c: tnc, x: tng } = cv(128, 128);
  tng.fillStyle = '#b9c0c6'; tng.fillRect(0, 0, 128, 128);
  tng.strokeStyle = '#626972'; tng.lineWidth = 2;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    tng.strokeRect(x * 32, y * 32, 32, 32);
    tng.strokeStyle = '#dde3e8'; tng.strokeRect(x * 32 + 5, y * 32 + 5, 22, 22); tng.strokeStyle = '#626972';
  }
  const mTank = new THREE.MeshStandardMaterial({ map: tex(tnc, 1, 1, 4), roughness: 0.38, metalness: 0.65 });

  // 暖色条纹彩绘卷帘门 & 灰波纹卷帘门 + OHVALE 门楣
  const { c: sgc, x: sgg } = cv(128, 128);
  sgg.fillStyle = '#d4d7dc'; sgg.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 6) { sgg.fillStyle = '#9ea3ab'; sgg.fillRect(0, y + 4, 128, 2); }
  const mShutGrey = new THREE.MeshStandardMaterial({ map: tex(sgc, 1, 1, 4), roughness: 0.62, metalness: 0.28 });

  const { c: ssc, x: ssg } = cv(128, 128);
  ssg.fillStyle = '#e2ded5'; ssg.fillRect(0, 0, 128, 128);
  for (let k = -2; k < 7; k++) {
    ssg.fillStyle = 'rgba(212,150,70,0.65)'; ssg.beginPath(); ssg.moveTo(k * 28, 128); ssg.lineTo(k * 28 + 10, 128); ssg.lineTo(k * 28 + 52, 0); ssg.lineTo(k * 28 + 42, 0); ssg.fill();
    ssg.fillStyle = 'rgba(196,70,66,0.55)'; ssg.beginPath(); ssg.moveTo(k * 28 + 12, 128); ssg.lineTo(k * 28 + 18, 128); ssg.lineTo(k * 28 + 60, 0); ssg.lineTo(k * 28 + 54, 0); ssg.fill();
  }
  for (let y = 0; y < 128; y += 6) { ssg.fillStyle = 'rgba(80,78,74,0.35)'; ssg.fillRect(0, y + 4, 128, 1.5); }
  const mShutStripe = new THREE.MeshStandardMaterial({ map: tex(ssc, 1, 1, 4), roughness: 0.65 });

  const { c: iwc, x: iwg } = cv(128, 128);
  iwg.fillStyle = '#c4c8cc'; iwg.fillRect(0, 0, 128, 66);
  iwg.fillStyle = '#d4a62a'; iwg.fillRect(0, 64, 128, 4);
  iwg.fillStyle = '#6e7278'; iwg.fillRect(0, 68, 128, 60);
  const mIntWall = new THREE.MeshStandardMaterial({ map: tex(iwc, 1, 1, 4), roughness: 0.85 });

  // 深蓝灰全景幕墙玻璃
  const { c: glc, x: glg } = cv(256, 128);
  const grd = glg.createLinearGradient(0, 0, 0, 128);
  grd.addColorStop(0, '#325270'); grd.addColorStop(1, '#182636');
  glg.fillStyle = grd; glg.fillRect(0, 0, 256, 128);
  glg.fillStyle = '#20242a';
  for (let i = 0; i <= 8; i++) glg.fillRect(i * 32 - 1.5, 0, 3, 128);
  glg.fillRect(0, 0, 256, 4); glg.fillRect(0, 124, 256, 4);
  const mCurtain = new THREE.MeshStandardMaterial({ map: tex(glc, 2, 1, 4), roughness: 0.14, metalness: 0.58 });

  // 半透明钢化玻璃栏杆 + 顶部不锈钢扶手
  const mGlassRail = new THREE.MeshStandardMaterial({
    color: 0x9ac6dc, roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.44, side: THREE.DoubleSide, depthWrite: false
  });
  function addGlassRail(x0, z0, x1, z1, yBase, h = 1.12) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 0.2) return;
    const ang = -Math.atan2(z1 - z0, x1 - x0);
    const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
    const pan = new THREE.Mesh(new THREE.PlaneGeometry(len, h - 0.12), mGlassRail);
    pan.position.set(mx, yBase + (h - 0.08) * 0.5, mz);
    pan.rotation.y = ang;
    g.add(pan);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, 0.07), mFrameLt);
    bar.position.set(mx, yBase + h, mz);
    bar.rotation.y = ang;
    g.add(bar);
  }
  function addSlant(x0, x1, zBF, zBB, yB, zTF, zTB, yT, s0x = 0, s1x = 0, mat = mFrameLt) {
    const m = new THREE.Mesh(makeSlantedPrismGeo(x0, x1, zBF, zBB, yB, zTF, zTB, yT, s0x, s1x), mat);
    m.castShadow = true; m.receiveShadow = true;
    g.add(m);
  }

  // ---------- PART 1: 精细化 P 房 (x=-12..+19 主楼, z=-4.5..+4.5, +Z 朝赛道) ----------
  // 前广场蓝灰车检称重垫板 + 连续排水暗沟 + 2 锥桶
  addBox(g, 10.5, 0.03, 4.4, mScales, 17.5, 0.01, 10.4);
  addBox(g, 46.0, 0.025, 0.24, MAT.darkMetal, -2.5, 0.01, 4.75);
  for (const cx of [11.5, 12.6]) {
    const cn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.52, 8), MAT.red);
    cn.position.set(cx, 0.26, 12.3); g.add(cn);
  }

  const M0 = -12.0, M1 = 19.0, ML = M1 - M0, MC = (M0 + M1) * 0.5, BAY = 5, BW = ML / BAY;
  // 主体山墙/后墙/屋顶/二层实心芯
  addBox(g, 0.60, 8.6, 9.0, mCharcoal, M1 - 0.30, -0.25, 0);
  addBox(g, 0.60, 8.6, 9.0, mCharcoal, M0 + 0.30, -0.25, 0);
  addBox(g, ML, 8.6, 0.50, mCharcoal, MC, -0.25, -4.25);
  addBox(g, ML, 0.68, 0.72, mCharcoal, MC, 3.50, 4.15);
  addBox(g, ML - 0.8, 3.6, 8.2, mCharcoal, MC, 4.35, -0.2);
  addBox(g, ML, 0.36, 9.0, mConcPad, MC, 7.90, 0);
  // 屋顶女儿墙 + 透明玻璃栏杆
  addBox(g, ML, 0.32, 0.32, mCharcoal, MC, 8.18, 4.34);
  addBox(g, ML, 0.32, 0.32, mCharcoal, MC, 8.18, -4.34);
  addGlassRail(M0, 4.35, M1, 4.35, 8.48, 1.15);
  addGlassRail(M0 + 0.15, 4.35, M0 + 0.15, -4.35, 8.48, 1.15);
  addGlassRail(M0, -4.35, M1, -4.35, 8.48, 1.15);
  addGlassRail(M1 - 0.15, 4.35, M1 - 0.15, -1.2, 8.48, 1.15);

  // 5 跨宽大车库（无车库内静态车）
  for (let k = 0; k <= BAY; k++) {
    const px = M0 + k * BW;
    addBox(g, 0.72, 4.2, 0.90, mCharcoal, px, -0.15, 4.05);
    if (k > 0 && k < BAY) addBox(g, 0.30, 3.7, 7.6, mIntWall, px, 0.0, 0.5);
  }
  for (let k = 0; k < BAY; k++) {
    const bc = M0 + (k + 0.5) * BW, ow = BW - 0.74;
    if (k === 1) {
      addBox(g, ow, 3.52, 0.14, mShutGrey, bc, 0.0, 4.18);
      // OHVALE 门楣标牌
      const { c: oc, x: og } = cv(256, 64);
      og.fillStyle = '#4a4e54'; og.fillRect(0, 0, 256, 64);
      og.fillStyle = '#eceff2'; og.font = 'bold 28px Arial,sans-serif'; og.textAlign = 'center'; og.textBaseline = 'middle';
      og.fillText('OHVALE', 128, 34);
      const os = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.52), new THREE.MeshStandardMaterial({ map: tex(oc, 1, 1, 4), roughness: 0.7 }));
      os.position.set(bc, 3.84, 4.54); g.add(os);
    } else if (k === 2) {
      addBox(g, ow, 3.52, 0.14, mShutStripe, bc, 0.0, 4.18);
    } else {
      addBox(g, ow + 0.1, 3.6, 0.18, mIntWall, bc, 0.05, -3.65);
      addBox(g, ow - 1.2, 0.06, 0.22, MAT.white, bc, 3.48, 1.6);
      addBox(g, ow, 0.28, 0.18, mShutGrey, bc, 3.24, 4.16);
    }
  }

  // 二层标志性外斜浅灰挑檐框 + 5 根前倾斜肋 + 全景幕墙玻璃
  addBox(g, ML + 0.50, 0.42, 1.18, mFrameLt, MC, 4.09, 4.75);
  addBox(g, ML + 1.15, 0.48, 1.92, mFrameLt, MC, 7.62, 5.12);
  addSlant(M0 - 0.25, M0 + 0.35, 5.18, 4.25, 4.10, 5.92, 4.25, 8.10, -0.32, -0.22);
  addSlant(M1 - 0.35, M1 + 0.25, 5.18, 4.25, 4.10, 5.92, 4.25, 8.10, +0.22, +0.32);
  for (let k = 1; k < BAY; k++) {
    const fx = M0 + k * BW;
    addSlant(fx - 0.16, fx + 0.16, 5.06, 4.45, 4.48, 5.80, 4.45, 7.66);
  }
  const win2f = new THREE.Mesh(new THREE.PlaneGeometry(ML - 0.6, 3.16), mCurtain);
  win2f.position.set(MC, 6.08, 4.54); g.add(win2f);

  // P 房北侧阶梯服务用房
  addBox(g, ML - 0.8, 4.2, 3.5, mCharcoal, MC, -0.20, -6.2);
  addBox(g, ML - 0.6, 0.22, 3.7, mConcPad, MC, 3.94, -6.2);
  addGlassRail(M0 + 0.4, -7.92, M1 - 0.4, -7.92, 4.18, 1.05);
  addBox(g, 1.85, 2.35, 0.10, mShutGrey, M0 + 3.8, 0.0, -7.98);
  addBox(g, 1.15, 1.45, 0.65, mFrameLt, M0 + 0.2, 0.10, -7.35);

  // 东侧外置 3 跑浅灰镀锌钢梯（直达三楼屋顶 8.15m）+ 底座制冷主机
  const STA0 = M1, STA1 = M1 + 4.6, STC0 = -3.8, STC1 = 3.8;
  for (const sx of [STA0 + 0.15, STA0 + 2.35, STA1 - 0.15])
    for (const sz of [STC0, STC1]) addBox(g, 0.18, 9.4, 0.18, mFrameLt, sx, -0.05, sz);
  const eastLands = [
    [STA0, STA1, -3.8, -1.4, 2.05], [STA0, STA1, 1.4, 3.8, 4.15],
    [STA0, STA1, -3.8, -1.4, 6.15], [STA0, STA1, -1.6, 3.8, 8.15],
  ];
  eastLands.forEach(([x0, x1, z0, z1, ly], li) => {
    addBox(g, x1 - x0, 0.16, z1 - z0, mFrameLt, (x0 + x1) * 0.5, ly - 0.08, (z0 + z1) * 0.5);
    for (const rh of [ly + 0.55, ly + 1.08]) {
      addBox(g, 0.06, 0.06, z1 - z0, mFrameLt, STA1 - 0.10, rh, (z0 + z1) * 0.5);
      addBox(g, x1 - x0, 0.06, 0.06, mFrameLt, (x0 + x1) * 0.5, rh, li % 2 === 0 ? -3.74 : 3.74);
    }
  });
  const eastFlights = [
    [STA0 + 0.3, STA0 + 2.2, 1.6, -1.4, 0.08, 2.05],
    [STA0 + 2.4, STA1 - 0.2, -1.4, 1.4, 2.05, 4.15],
    [STA0 + 0.3, STA0 + 2.2, 1.4, -1.4, 4.15, 6.15],
    [STA0 + 2.4, STA1 - 0.2, -1.4, 1.4, 6.15, 8.15],
  ];
  eastFlights.forEach(([x0, x1, z0, z1, y0, y1]) => {
    addSlant(x0, x1, z0 + 0.15, z0 - 0.15, y0, z1 + 0.15, z1 - 0.15, y1, 0, 0, mFrameLt);
    addSlant(x0 + 0.02, x0 + 0.08, z0, z0 - 0.08, y0 + 0.95, z1, z1 - 0.08, y1 + 0.95, 0, 0, mFrameLt);
    addSlant(x1 - 0.08, x1 - 0.02, z0, z0 - 0.08, y0 + 0.95, z1, z1 - 0.08, y1 + 0.95, 0, 0, mFrameLt);
  });
  addBox(g, 0.07, 0.07, STC1 - STC0, mFrameLt, STA1 - 0.10, 9.22, 0);
  addBox(g, 2.1, 2.1, 1.65, mFrameLt, STA0 + 1.25, 0.0, 2.55);
  addBox(g, 1.6, 1.4, 0.06, MAT.darkMetal, STA0 + 1.25, 0.45, 3.40);

  // 西侧 1 层绿顶附楼 + 西端外置 2 跑镀锌钢梯（上二楼 4.18m！）
  const W0 = -26.5, W1 = -12.0, WL = W1 - W0, WC = (W0 + W1) * 0.5;
  addBox(g, WL, 4.4, 8.4, mCharcoal, WC, -0.25, -0.2);
  addBox(g, WL + 0.2, 0.58, 0.45, mFrameLt, WC, 3.59, 4.55);
  addBox(g, WL, 0.24, 9.0, mConcPad, WC, 4.06, 0);
  addBox(g, WL - 1.2, 0.16, 5.2, mGrassTop, WC, 4.28, -1.4);
  addGlassRail(W0, 4.35, W1, 4.35, 4.30, 1.05);
  addGlassRail(W0, -4.35, W1, -4.35, 4.30, 1.05);
  for (let k = 0; k < 3; k++) {
    const wbc = W0 + (k + 0.5) * (WL / 3);
    addBox(g, WL / 3 - 0.65, 3.4, 0.14, k === 1 ? mShutGrey : mIntWall, wbc, 0.0, 4.18);
  }
  const WSA0 = W0 - 4.0, WSA1 = W0, WSC0 = -3.2, WSC1 = 3.6;
  for (const sx of [WSA0 + 0.15, WSA0 + 2.0, WSA1 - 0.15])
    for (const sz of [WSC0, WSC1]) addBox(g, 0.16, 5.45, 0.16, mFrameLt, sx, -0.05, sz);
  [
    [WSA0, WSA1, -3.2, -1.0, 2.08],
    [WSA0, WSA1, 1.0, 3.6, 4.18],
  ].forEach(([x0, x1, z0, z1, ly], li) => {
    addBox(g, x1 - x0, 0.16, z1 - z0, mFrameLt, (x0 + x1) * 0.5, ly - 0.08, (z0 + z1) * 0.5);
    for (const rh of [ly + 0.55, ly + 1.08]) {
      addBox(g, 0.06, 0.06, z1 - z0, mFrameLt, WSA0 + 0.10, rh, (z0 + z1) * 0.5);
      addBox(g, x1 - x0, 0.06, 0.06, mFrameLt, (x0 + x1) * 0.5, rh, li === 0 ? -3.14 : 3.54);
    }
  });
  [
    [WSA0 + 2.1, WSA1 - 0.2, 1.6, -1.0, 0.08, 2.08],
    [WSA0 + 0.2, WSA0 + 1.9, -1.0, 1.0, 2.08, 4.18],
  ].forEach(([x0, x1, z0, z1, y0, y1]) => {
    addSlant(x0, x1, z0 + 0.15, z0 - 0.15, y0, z1 + 0.15, z1 - 0.15, y1, 0, 0, mFrameLt);
    addSlant(x0 + 0.02, x0 + 0.08, z0, z0 - 0.08, y0 + 0.95, z1, z1 - 0.08, y1 + 0.95, 0, 0, mFrameLt);
    addSlant(x1 - 0.08, x1 - 0.02, z0, z0 - 0.08, y0 + 0.95, z1, z1 - 0.08, y1 + 0.95, 0, 0, mFrameLt);
  });
  addBox(g, 0.07, 0.07, WSC1 - WSC0, mFrameLt, WSA0 + 0.10, 5.23, 0.2);

  // ---------- PART 2: 深棕防腐木观景休息平台 + 石笼长凳 + 后方沥青路 + 太阳能路灯 ----------
  addBox(g, 20.5, 0.56, 8.0, mWood, -23.75, -0.18, -12.2);
  addBox(g, 8.5, 0.62, 0.58, mGabion, -28.0, 0.25, -15.85);
  addBox(g, 8.6, 0.09, 0.64, mWood, -28.0, 0.87, -15.85);
  addBox(g, 6.2, 0.62, 0.58, mGabion, -17.5, 0.25, -15.85);
  addBox(g, 6.3, 0.09, 0.64, mWood, -17.5, 0.87, -15.85);
  addBox(g, 0.58, 0.62, 7.4, mGabion, -13.85, 0.25, -12.2);
  addBox(g, 0.64, 0.09, 7.5, mWood, -13.85, 0.87, -12.2);
  addBox(g, 2.8, 0.52, 2.6, mGabion, -21.8, 0.26, -14.8);
  addGlassRail(-34.0, -8.3, -13.5, -8.3, 0.40, 1.05);
  // 后方水泥通道 + 9m 内部沥青路 + 太阳能路灯（无停放车）
  addBox(g, 46.0, 0.44, 8.4, mConcPad, 2.0, -0.38, -12.2);
  addBox(g, 86.0, 0.44, 9.0, MAT.asphalt, -2.0, -0.38, -20.9);
  addBox(g, 86.0, 0.40, 0.25, mConcPad, -2.0, -0.28, -16.35);
  addBox(g, 86.0, 0.40, 0.25, mConcPad, -2.0, -0.28, -25.45);
  const mLampBlue = new THREE.MeshStandardMaterial({ color: 0x1d428a, roughness: 0.55 });
  for (const slx of [-30, -16, -2, 12, 26]) {
    addBox(g, 0.22, 0.90, 0.22, mLampBlue, slx, 0.0, -16.65);
    addBox(g, 0.12, 4.70, 0.12, mClubWht, slx, 0.40, -16.65);
    addBox(g, 0.10, 0.08, 0.95, mClubWht, slx, 4.70, -17.05);
    addBox(g, 0.72, 0.06, 0.56, mCurtain, slx, 5.20, -16.65);
  }

  // ---------- PART 3: 3 层白色现代悬挑休息综合楼（z=-42.5..-28.5, x=-21..+15） ----------
  const CA0 = -21.0, CA1 = 15.0, CL = CA1 - CA0, CCX = (CA0 + CA1) * 0.5;
  const CZ0 = -28.5, CZ1 = -42.5, CD = 14.0, CCZ = -35.5;
  // 浅米色石材地砖大基座
  addBox(g, CL + 7.5, 0.56, CD + 6.4, mPodium, CCX, -0.44, CCZ);
  // 3 层标志性纯白粗壮悬挑楼板（2F/3F 全跨，屋顶东端退台 6.6m + 西端镂空白色格栅架！）
  addBox(g, CL, 0.86, CD, mClubWht, CCX, 3.85, CCZ);
  addBox(g, CL, 0.86, CD, mClubWht, CCX, 7.45, CCZ);
  addBox(g, 21.0, 0.86, CD, mClubWht, -2.1, 11.05, CCZ);
  addBox(g, 20.4, 0.06, CD - 0.6, mConcPad, -2.1, 11.91, CCZ);
  // 西端屋顶白色镂空框架 + 井字格栅梁 + 3F 西侧立柱
  addBox(g, 8.4, 0.86, 0.84, mClubWht, -16.8, 11.05, CZ0 - 0.42);
  addBox(g, 8.4, 0.86, 0.84, mClubWht, -16.8, 11.05, CZ1 + 0.42);
  addBox(g, 0.84, 0.86, CD, mClubWht, CA0 + 0.42, 11.05, CCZ);
  for (const tbx of [-18.9, -16.8, -14.7]) addBox(g, 0.34, 0.58, CD - 1.4, mClubWht, tbx, 11.29, CCZ);
  for (const tbz of [CZ0 - 4.6, CZ0 - 9.2]) addBox(g, 7.6, 0.58, 0.34, mClubWht, -16.8, 11.29, tbz);
  for (const wcz of [CZ0 - 0.42, CCZ, CZ1 + 0.42]) addBox(g, 0.84, 2.76, 0.84, mClubWht, CA0 + 0.42, 8.31, wcz);

  // 1F 中央退进落地玻璃大厅 + 东西架空白色方柱廊
  addBox(g, 23.6, 3.74, 10.6, mCurtain, -1.8, 0.12, CCZ - 0.7);
  for (const pcz of [CZ0 - 0.65, CCZ, CZ1 + 0.65]) addBox(g, 0.56, 3.80, 0.56, mClubWht, CA0 + 0.65, 0.08, pcz);
  addBox(g, 0.58, 0.42, 1.85, mClubWht, CA0 + 0.65, 0.11, CZ0 - 2.4);
  addBox(g, 0.58, 0.42, 1.85, mClubWht, CA0 + 0.65, 0.11, CCZ - 2.6);
  for (const pcz of [CZ0 - 0.65, CZ1 + 0.65]) addBox(g, 0.56, 3.80, 0.56, mClubWht, CA1 - 0.65, 0.08, pcz);

  // 2F 南/东全景幕墙 + 西端纯白实墙体块 (4 扇深色方窗) + 环绕透明玻璃阳台
  addBox(g, 26.8, 2.76, 10.6, mCurtain, -0.9, 4.71, CCZ - 0.6);
  addBox(g, 6.8, 2.76, CD, mClubWht, -17.6, 4.71, CCZ);
  for (const wcz of [CZ0 - 2.1, CZ0 - 5.2, CZ0 - 8.6, CZ0 - 11.7])
    addBox(g, 0.12, 1.45, 1.15, mCurtain, CA0 - 0.04, 5.45, wcz);
  addGlassRail(CA0 + 0.15, CZ0 - 0.15, CA1 - 0.15, CZ0 - 0.15, 4.72, 1.12);
  addGlassRail(CA1 - 0.15, CZ0 - 0.15, CA1 - 0.15, CZ1 + 0.15, 4.72, 1.12);
  addGlassRail(CA0 + 0.15, CZ1 + 0.15, CA1 - 0.15, CZ1 + 0.15, 4.72, 1.12);

  // 3F 中央玻璃贵宾厅 + 东侧大露台 + 西侧格栅天台
  addBox(g, 19.2, 2.76, 10.2, mCurtain, -3.0, 8.31, CCZ - 0.4);
  addBox(g, 0.65, 2.76, 9.2, mCharcoal, 6.75, 8.31, CCZ - 1.0);
  addBox(g, 0.65, 2.76, 9.2, mCharcoal, -12.75, 8.31, CCZ - 1.0);
  addGlassRail(6.8, CZ0 - 0.15, CA1 - 0.15, CZ0 - 0.15, 8.34, 1.12);
  addGlassRail(CA1 - 0.15, CZ0 - 0.15, CA1 - 0.15, CZ1 + 0.15, 8.34, 1.12);
  addGlassRail(6.8, CZ1 + 0.15, CA1 - 0.15, CZ1 + 0.15, 8.34, 1.12);
  addGlassRail(CA0 + 0.85, CZ0 - 0.15, -12.6, CZ0 - 0.15, 8.34, 1.12);
  addGlassRail(CA0 + 0.25, CZ0 - 0.85, CA0 + 0.25, CZ1 + 0.85, 8.34, 1.12);
  addGlassRail(CA0 + 0.85, CZ1 + 0.15, -12.6, CZ1 + 0.15, 8.34, 1.12);

  // 屋顶组合式不锈钢水箱 + 红色消防气压罐
  addBox(g, 4.3, 2.05, 2.5, mTank, -2.6, 12.02, CCZ + 1.2);
  const rt = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.65, 14), MAT.red);
  rt.position.set(-5.7, 12.78, CCZ + 1.2); rt.castShadow = true; g.add(rt);
  addBox(g, 1.4, 0.22, 0.22, MAT.red, -4.9, 12.20, CCZ + 1.2);

  // 东侧空置混凝土小停车场（保留干净白线，不放静态车）
  addBox(g, 16.3, 0.48, 18.5, mConcPad, 27.35, -0.40, -35.25);
  for (let i = 0; i < 5; i++) addBox(g, 0.10, 0.02, 5.2, MAT.white, 21.2 + i * 3.1, 0.09, -32.5);

  scene.add(g);
  return g;
}

/* ---- 围场 / 切缝浅灰水泥广场（清理旧版占位帐篷与集装箱，保持开阔广场） ---- */
function buildPaddock() {
  const S0 = -30, S1 = 72, STEP = 2;
  const pos = [], uv = [], idx = [];
  const nrmOut = 44;
  let vi = 0;
  for (let s = S0; s <= S1; s += STEP) {
    const t = trackAt(s);
    const A = t.p.clone().addScaledVector(t.nrm, t.hw + 0.12);
    const B = t.p.clone().addScaledVector(t.nrm, nrmOut);
    const yEdge = t.p.y + t.camber * t.hw + 0.064;
    pos.push(A.x, yEdge, A.z, B.x, yEdge, B.z);
    uv.push(0, (s - S0) / 4.0, (nrmOut - t.hw) / 4.0, (s - S0) / 4.0);
    if (vi > 0) idx.push(vi - 2, vi, vi - 1, vi - 1, vi, vi + 1);
    vi += 2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  faceUp(geo);
  // 实拍浅灰切缝水泥地贴图
  const { c: pc, x: pg } = cv(256, 256);
  pg.fillStyle = '#c2c6ca'; pg.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const v = 180 + Math.floor(srnd() * 26);
    pg.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
    pg.fillRect(srnd() * 256, srnd() * 256, 4, 4);
  }
  pg.fillStyle = '#8b9096';
  pg.fillRect(0, 0, 256, 3); pg.fillRect(0, 0, 3, 256);
  const padMat = new THREE.MeshStandardMaterial({
    map: tex(pc, 1, 1, 8), roughness: 0.88, metalness: 0.02, side: THREE.DoubleSide
  });
  const pad = new THREE.Mesh(geo, padMat);
  pad.receiveShadow = true;
  scene.add(pad);
  return pad;
}

/* ---- 入口大门 ---- */
function buildEntrance() {
  // 主入口设在主干道西侧，一条支路接入场地
  const g = new THREE.Group();
  g.position.set(147, -0.45, 180);
  g.rotation.y = Math.PI / 2;               // 门架横跨东西向支路

  for (const dx of [-11, 11]) {
    addBox(g, 2.2, 9.5, 2.2, MAT.concrete, dx, 0, 0);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(25, 3.0, 2.6), MAT.darkMetal);
  beam.position.set(0, 9.5, 0);
  beam.castShadow = true;
  g.add(beam);

  const { c, x: gg } = cv(1024, 160);
  gg.fillStyle = '#0d1015'; gg.fillRect(0, 0, 1024, 160);
  gg.fillStyle = '#ff3b1f'; gg.fillRect(0, 0, 1024, 12);
  gg.fillStyle = '#ffffff'; gg.font = 'bold 78px sans-serif'; gg.textAlign = 'center';
  gg.fillText('HIKC', 512, 92);
  gg.fillStyle = '#ffb300'; gg.font = 'bold 30px sans-serif';
  gg.fillText('HUBEI INTERNATIONAL KARTING CIRCUIT', 512, 136);
  const s1 = new THREE.Mesh(new THREE.PlaneGeometry(24, 3.7),
    new THREE.MeshStandardMaterial({ map: tex(c, 1, 1, 8), roughness: .7, side: THREE.DoubleSide }));
  s1.position.set(0, 9.5, 1.35); g.add(s1);
  const s2 = s1.clone(); s2.position.z = -1.35; s2.rotation.y = Math.PI; g.add(s2);

  // 售票亭（绝对坐标，紧贴支路两侧，不继承门架旋转）
  for (const zz of [172.2, 187.8]) {
    const tg = new THREE.Group();
    tg.position.set(150, -0.45, zz);
    addBox(tg, 3.2, 2.8, 3.0, MAT.offwhite, 0, 0, 0);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.1), MAT.glass);
    w.position.set(-1.53, 1.7, 0);
    w.rotation.y = -Math.PI / 2;
    tg.add(w);
    scene.add(tg);
  }
  scene.add(g);
  return g;
}

/* ---- 停车场 ---- */
function buildParking() {
  const g = new THREE.Group();
  g.position.set(52, -0.5, 180);
  g.rotation.y = 0;

  const W = 96, D = 54;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(W, D), MAT.asphalt);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  g.add(ground);

  const rimMat = new THREE.MeshStandardMaterial({ color: 0x6d6a60, roughness: 0.96 });
  for (const [w, d, x, z] of [[W + 6, 4, 0, -D / 2 - 1], [W + 6, 4, 0, D / 2 + 1],
                              [4, D + 4, -W / 2 - 1, 0], [4, D + 4, W / 2 + 1, 0]]) {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), rimMat);
    rim.position.set(x, 0.02, z);
    rim.receiveShadow = true;
    g.add(rim);
  }

  const BAY_W = 3.0, BAY_D = 5.4, COLS = 14, ROWS = 3;
  const x0 = -(COLS - 1) * BAY_W / 2;
  const z0 = -(ROWS - 1) * 11;

  const lineMat = new THREE.MeshBasicMaterial({
    color: 0xe6eaee, transparent: true, opacity: 0.72, depthWrite: false
  });
  const vLine = new THREE.PlaneGeometry(0.13, BAY_D);
  const hLine = new THREE.PlaneGeometry(BAY_W * (COLS - 1) + 0.2, 0.1);
  for (let r = 0; r < ROWS; r++) {
    const cz = z0 + r * 11;
    for (let c = 0; c <= COLS; c++) {
      const v = new THREE.Mesh(vLine, lineMat);
      v.rotation.x = -Math.PI / 2;
      v.position.set(x0 + (c - 0.5) * BAY_W, 0.035, cz);
      g.add(v);
    }
    for (const dz of [-BAY_D / 2, BAY_D / 2]) {
      const h = new THREE.Mesh(hLine, lineMat);
      h.rotation.x = -Math.PI / 2;
      h.position.set(0, 0.035, cz + dz);
      g.add(h);
    }
  }

  // 不放置静态停放车，降低网页端绘制负载
  scene.add(g);
}

/* ---- 旧占位车间与小卖部已由新版 3 层白色综合休息楼取代 ---- */
function buildServiceBuildings() {
  return null;
}

/* ---- 卡丁车：使用真模（OBJ 量化内联，Z-up 已转 Y-up，车长 1.8m） ---- */
function decodeKartMesh(d) {
  const pbin = atob(d.p);
  const n = pbin.length >> 1;
  const pos = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let v = pbin.charCodeAt(i * 2) | (pbin.charCodeAt(i * 2 + 1) << 8);
    if (v & 0x8000) v -= 0x10000;
    pos[i] = v / 10000;
  }
  const ibin = atob(d.i);
  const m = ibin.length >> 1;
  const idx = new Uint16Array(m);
  for (let i = 0; i < m; i++) idx[i] = ibin.charCodeAt(i * 2) | (ibin.charCodeAt(i * 2 + 1) << 8);
  // 转成非索引几何：每个三角形独立顶点，法线按面重算，避免共享顶点法线导致的穿透观感
  const g0 = new THREE.BufferGeometry();
  g0.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g0.setIndex(new THREE.BufferAttribute(idx, 1));
  const g = g0.toNonIndexed();
  g0.dispose();
  g.computeVertexNormals();
  g.computeBoundingBox();
  return g;
}

/* 几何合并（无 BufferGeometryUtils） */
function mergeGeoList(list) {
  const pos = [], nor = [], idx = [];
  let off = 0;
  for (const it of list) {
    const g = it.g.clone();
    if (it.m) g.applyMatrix4(it.m);
    if (!g.attributes.normal) g.computeVertexNormals();
    const pa = g.attributes.position.array, na = g.attributes.normal.array;
    for (let i = 0; i < pa.length; i++) { pos.push(pa[i]); nor.push(na[i]); }
    const ia = g.index ? g.index.array : null;
    if (ia) for (let i = 0; i < ia.length; i++) idx.push(ia[i] + off);
    else for (let i = 0; i < pa.length / 3; i++) idx.push(i + off);
    off += pa.length / 3;
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setIndex(idx);
  return geo;
}

function buildKarts() {
  // 已删除原地面停放的 18 台静态卡丁车以显著降低网页/手机端 GPU 负载；仅保留赛道上 1 台 #33 动态巡游车供 FPV 视角使用
  const gBody = decodeKartMesh(KART_MESH.body);
  const gWheel = decodeKartMesh(KART_MESH.wheels);
  buildRunnerKart(gBody, gWheel);
}

/* ---- 涂装件：车身条纹 + 车头号码牌 ---- */
function makeKartLivery() {
  const g = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: 0xd0202f, roughness: 0.36, metalness: 0.28 });
  const blk = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.55, metalness: 0.25 });

  // 车头号码牌
  const { c, x: gg } = cv(128, 128);
  gg.fillStyle = '#f2f5f8'; gg.fillRect(0, 0, 128, 128);
  gg.strokeStyle = '#d0202f'; gg.lineWidth = 8; gg.strokeRect(4, 4, 120, 120);
  gg.fillStyle = '#12294f'; gg.font = 'bold 86px sans-serif';
  gg.textAlign = 'center'; gg.textBaseline = 'middle';
  gg.fillText('33', 64, 70);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34),
    new THREE.MeshStandardMaterial({ map: tex(c, 1, 1, 8), roughness: 0.5 }));
  plate.position.set(0.895, 0.235, 0);
  plate.rotation.y = Math.PI / 2;
  g.add(plate);
  return g;
}

/* ---- 赛道上行驶的卡丁车 ---- */
let runnerKart = null, runnerS = 0;
const RUNNER = {
  pos: new THREE.Vector3(),
  dir: new THREE.Vector3(1, 0, 0),
  prevDir: new THREE.Vector3(1, 0, 0),
  speed: 17,
  roll: 0,
  camber: 0,
  s: 0,
  y: 0,
  ready: false
};
function buildRunnerKart(gBody, gWheel) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(gBody, new THREE.MeshLambertMaterial({
    color: 0xb4bac2, side: THREE.DoubleSide
  }));
  const wheel = new THREE.Mesh(gWheel, new THREE.MeshStandardMaterial({
    color: 0x1c1e22, roughness: 0.85, metalness: 0.05, side: THREE.DoubleSide
  }));
  g.add(body, wheel, makeKartLivery());
  g.rotation.order = 'YXZ';
  g.position.y = 0.08;
  scene.add(g);
  runnerKart = g;

  let last = performance.now();
  (function step(now) {
    const dt = Math.min((now - last) / 1000, 0.06);
    last = now;
    runnerS = (runnerS + dt * RUNNER.speed) % TRACK.L;
    const t = trackAt(runnerS);
    runnerKart.position.set(t.p.x, t.p.y + 0.08, t.p.z);
    // 跟随真实 CAD 纵坡俯仰与 -4%~+4% 横坡侧倾
    runnerKart.rotation.y = -Math.atan2(t.t.z, t.t.x) + Math.PI;
    runnerKart.rotation.z = Math.atan(t.dy);
    runnerKart.rotation.x = Math.atan(t.camber);

    RUNNER.prevDir.copy(RUNNER.dir);
    RUNNER.dir.set(t.t.x, t.dy, t.t.z).normalize();
    RUNNER.pos.copy(runnerKart.position);
    RUNNER.camber = t.camber;
    RUNNER.s = runnerS;
    RUNNER.y = t.p.y;
    const crossY = RUNNER.prevDir.x * RUNNER.dir.z - RUNNER.prevDir.z * RUNNER.dir.x;
    RUNNER.roll += ((-crossY * 22) - RUNNER.roll) * Math.min(dt * 6, 1);
    RUNNER.roll = clamp(RUNNER.roll, -0.26, 0.26);
    RUNNER.ready = true;

    requestAnimationFrame(step);
  })(last);
}

/* ---- 实拍风 P 区黑胶防撞软墙 + 蓝白水马隔离墩（全贴地无浮空） ---- */
function buildBarriers() {
  const geo = new THREE.BoxGeometry(1.25, 0.68, 0.48);
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.78 });
  const blue = new THREE.MeshStandardMaterial({ color: 0x1b46c4, roughness: 0.62 });
  const white = new THREE.MeshStandardMaterial({ color: 0xe9ecef, roughness: 0.62 });
  const blackList = [], bwList = [];
  for (let s = -42; s < 96; s += 1.30) {
    if (s > 10 && s < 44) continue;    // 维修区出口留口
    const t = trackAt(s);
    const p = t.p.clone().addScaledVector(t.nrm, t.hw + 2.2);
    const yBase = t.p.y + t.camber * t.hw + 0.04;
    const ry = -Math.atan2(t.t.z, t.t.x);
    if (s >= -36 && s <= 6) {
      blackList.push([p.x, yBase, p.z, ry]);  // P 区主直道黑色软防撞墙
    } else {
      bwList.push([p.x, yBase, p.z, ry]);     // 蓝白水马过渡段
    }
  }
  if (blackList.length) {
    const mk = instanced(new THREE.BoxGeometry(1.30, 0.92, 0.56), blackMat, blackList.length);
    blackList.forEach((p, i) => setInst(mk, i, p[0], p[1] + 0.40, p[2], p[3]));
    mk.instanceMatrix.needsUpdate = true;
    scene.add(mk);
  }
  const nb = Math.ceil(bwList.length / 2), nw = Math.floor(bwList.length / 2);
  const mb = instanced(geo, blue, Math.max(1, nb)), mw = instanced(geo, white, Math.max(1, nw));
  let a = 0, b = 0;
  bwList.forEach((p, i) => {
    if (i % 2 === 0) setInst(mb, a++, p[0], p[1] + 0.30, p[2], p[3]);
    else setInst(mw, b++, p[0], p[1] + 0.30, p[2], p[3]);
  });
  mb.count = a; mw.count = b;
  mb.instanceMatrix.needsUpdate = true; mw.instanceMatrix.needsUpdate = true;
  scene.add(mb, mw);
}

/* ---- 计时塔（蓝色，照片左侧） ---- */
function buildTimingTower() {
  const s0 = -54;
  const t = trackAt(s0);
  const a = Math.atan2(t.t.z, t.t.x);
  const p = t.p.clone().addScaledVector(t.nrm, (t.hw + 34));
  const gy = terrainHeight(p.x, p.z);
  const g = new THREE.Group();
  g.position.set(p.x, gy, p.z);
  g.rotation.y = -a;
  const blue = new THREE.MeshStandardMaterial({ color: 0x16307a, roughness: 0.5, metalness: 0.35 });

  addBox(g, 4.2, 9.5, 3.4, blue, 0, 0, 0);
  // 顶部斜面屏
  const scr = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.0, 0.25), MAT.darkMetal);
  scr.position.set(0, 7.4, -1.9);
  scr.rotation.x = 0.22;
  g.add(scr);
  const { c, x: gg } = cv(512, 256);
  gg.fillStyle = '#0a0c10'; gg.fillRect(0, 0, 512, 256);
  gg.fillStyle = '#ff3b1f'; gg.font = 'bold 96px monospace'; gg.textAlign = 'center';
  gg.fillText('00:00.000', 256, 118);
  gg.fillStyle = '#3ddc84'; gg.font = 'bold 44px monospace';
  gg.fillText('LAP  1 / 20', 256, 190);
  const sm = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.75),
    new THREE.MeshBasicMaterial({ map: tex(c, 1, 1, 4) }));
  sm.position.set(0, 7.45, -2.04);
  sm.rotation.x = 0.22;
  g.add(sm);
  scene.add(g);
}
