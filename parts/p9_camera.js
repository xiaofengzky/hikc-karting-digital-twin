/* ============================================================
   相机控制
   ============================================================ */
const CAM = {
  mode: 'orbit',
  center: new THREE.Vector3(0, 2, 0),
  theta: 0.95, phi: 0.80, radius: 252,
  pos: new THREE.Vector3(168, 152, 178),
  look: new THREE.Vector3(0, 0, 0),
  dPos: new THREE.Vector3(168, 152, 178),
  dLook: new THREE.Vector3(0, 0, 0),
  yaw: -0.8, pitch: -0.35,
  keys: {},
  dragging: false,
  lastX: 0, lastY: 0,
  lapS: 0,
  trans: 0,
  speedMul: 1
};

function initCamera() {
  const dom = renderer.domElement;
  const activePtrs = new Map();
  let pinchDist = 0, pinchMid = null;

  const down = (e) => {
    activePtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePtrs.size === 1) {
      CAM.dragging = true;
      CAM.lastX = e.clientX; CAM.lastY = e.clientY;
      dom.style.cursor = 'grabbing';
    } else if (activePtrs.size === 2) {
      CAM.dragging = false;
      const pts = [...activePtrs.values()];
      pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchMid = { x: (pts[0].x + pts[1].x) * 0.5, y: (pts[0].y + pts[1].y) * 0.5 };
    }
  };
  const move = (e) => {
    if (!activePtrs.has(e.pointerId)) return;
    activePtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // 双指捏合缩放 + 双指平移（手机端不误触发单指旋转）
    if (activePtrs.size === 2) {
      const pts = [...activePtrs.values()];
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const mid = { x: (pts[0].x + pts[1].x) * 0.5, y: (pts[0].y + pts[1].y) * 0.5 };
      if (CAM.mode !== 'orbit' && CAM.mode !== 'fly') setCamMode('orbit', false);
      if (pinchDist > 4) {
        const scale = pinchDist / Math.max(d, 4);
        if (CAM.mode === 'fly') {
          const f = camera.getWorldDirection(new THREE.Vector3());
          CAM.pos.addScaledVector(f, (d - pinchDist) * 0.35);
        } else {
          CAM.radius = clamp(CAM.radius * scale, 40, 1400);
        }
      }
      if (pinchMid && CAM.mode === 'orbit') {
        const mx = mid.x - pinchMid.x, my = mid.y - pinchMid.y;
        const panK = CAM.radius * 0.0014;
        const fwd = new THREE.Vector3(-Math.sin(CAM.theta), 0, -Math.cos(CAM.theta));
        const right = new THREE.Vector3(Math.cos(CAM.theta), 0, -Math.sin(CAM.theta));
        CAM.center.addScaledVector(right, -mx * panK);
        CAM.center.addScaledVector(fwd, my * panK);
        CAM.center.x = clamp(CAM.center.x, -260, 260);
        CAM.center.z = clamp(CAM.center.z, -240, 260);
      }
      pinchDist = d;
      pinchMid = mid;
      return;
    }

    if (!CAM.dragging) return;
    const dx = e.clientX - CAM.lastX, dy = e.clientY - CAM.lastY;
    CAM.lastX = e.clientX; CAM.lastY = e.clientY;
    if (CAM.mode === 'fly') {
      CAM.yaw -= dx * 0.0036;
      CAM.pitch = clamp(CAM.pitch - dy * 0.0032, -1.35, 1.25);
    } else if (CAM.mode === 'orbit') {
      CAM.theta -= dx * 0.0058;
      CAM.phi = clamp(CAM.phi + dy * 0.0046, 0.06, 1.45);
    } else {
      setCamMode('orbit', false);
      CAM.theta -= dx * 0.0058;
      CAM.phi = clamp(CAM.phi + dy * 0.0046, 0.06, 1.45);
    }
  };
  const up = (e) => {
    activePtrs.delete(e.pointerId);
    if (activePtrs.size === 1) {
      const p = [...activePtrs.values()][0];
      CAM.lastX = p.x; CAM.lastY = p.y;
      CAM.dragging = true;
    } else if (activePtrs.size === 0) {
      CAM.dragging = false;
      dom.style.cursor = 'grab';
    }
    pinchDist = 0; pinchMid = null;
  };

  dom.addEventListener('pointerdown', down);
  addEventListener('pointermove', move);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
  dom.style.cursor = 'grab';

  dom.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (CAM.mode === 'fly') {
      const f = camera.getWorldDirection(new THREE.Vector3());
      CAM.pos.addScaledVector(f, -Math.sign(e.deltaY) * 14);
    } else {
      CAM.radius = clamp(CAM.radius * (1 + Math.sign(e.deltaY) * 0.11), 40, 1400);
    }
  }, { passive: false });

  // 阻止手机浏览器双指缩放页面与下拉回弹
  dom.addEventListener('touchmove', (e) => { if (e.touches.length >= 1) e.preventDefault(); }, { passive: false });

  addEventListener('keydown', (e) => {
    CAM.keys[e.code] = true;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code) && CAM.mode !== 'fly') {
      // 自动切到漫游
    }
    if (e.code === 'Digit1') setCamMode('orbit');
    if (e.code === 'Digit2') setCamMode('fly');
    if (e.code === 'Digit3') setCamMode('t1');
    if (e.code === 'Digit4') setCamMode('grand');
    if (e.code === 'Digit5') setCamMode('pit');
    if (e.code === 'Digit6') setCamMode('lap');
    if (e.code === 'Digit7') setCamMode('lake');
    if (e.code === 'KeyF') setCamMode('fpv');
  });
  addEventListener('keyup', (e) => { CAM.keys[e.code] = false; });
}

function presetView(name) {
  const C = TRACK_DATA.corners;
  const view = (p, l) => ({ p: new THREE.Vector3(...p), l: new THREE.Vector3(...l) });
  switch (name) {
    case 'orbit':
      CAM.center.set(0, 2, 0);
      CAM.radius = innerWidth <= 820 ? 295 : 218;
      CAM.theta = 0.98;
      CAM.phi = innerWidth <= 820 ? 0.62 : 0.76;
      return { spin: true };
    case 't1': {
      const c = C[0];
      const t = trackAt(c.s + 30);
      const out = c.side > 0 ? -1 : 1;
      const p = t.p.clone().addScaledVector(t.nrm, out * (t.hw + 13)).add(new THREE.Vector3(0, 5, 0));
      const l = t.p.clone();
      return view([p.x, p.y, p.z], [l.x, l.y + 1, l.z]);
    }
    case 'grand': {
      const t0 = trackAt(16), t1 = trackAt(56);
      const p = t0.p.clone().addScaledVector(t0.nrm, (t0.hw + 41));
      return view([p.x, 7.8, p.z], [t1.p.x, 0.6, t1.p.z]);
    }
    case 'pit': {
      // 实拍图 5 同款航拍视角：一览斜框 P 房、东侧三楼钢梯、西侧二楼钢梯与后方三层白色综合休息楼
      const t0 = trackAt(58), t1 = trackAt(18);
      const p = t0.p.clone().addScaledVector(t0.nrm, t0.hw + 9.5);
      const l = t1.p.clone().addScaledVector(t1.nrm, t1.hw + 26.0);
      return view([p.x, p.y + 10.5, p.z], [l.x, l.y + 4.5, l.z]);
    }
    case 'lake': {
      const t = trackAt(150);
      return view([312, 34, 66], [t.p.x, t.p.y + 2, t.p.z]);
    }
    case 'fpv': {
      return { free: true };
    }
    case 'fly': {
      const d = camera.getWorldDirection(new THREE.Vector3());
      CAM.pos.copy(camera.position);
      CAM.yaw = Math.atan2(d.x, d.z);
      CAM.pitch = Math.asin(clamp(d.y, -1, 1));
      return { free: true };
    }
  }
  return null;
}

function setCamMode(name, animate = true) {
  if (name === 'lap') {
    CAM.mode = 'lap';
    CAM.lapS = 0;
    const t = trackAt(0);
    CAM.pos.copy(t.p).add(new THREE.Vector3(0, 9, 0));
    document.querySelectorAll('#views button').forEach(b => b.classList.toggle('on', b.dataset.v === 'lap'));
    return;
  }
  const v = presetView(name);
  CAM.mode = name;
  if (v && !v.spin && !v.free) {
    if (animate) {
      CAM.dPos.copy(v.p); CAM.dLook.copy(v.l);
      CAM.pos.copy(camera.position);
      CAM.look.copy(v.l);
      CAM.trans = 1;
    } else {
      CAM.pos.copy(v.p); CAM.look.copy(v.l);
      CAM.dPos.copy(v.p); CAM.dLook.copy(v.l);
    }
  }
  document.querySelectorAll('#views button').forEach(b => b.classList.toggle('on', b.dataset.v === name));
}

function updateCamera(dt) {
  const damp = 1 - Math.pow(0.0009, dt);

  // FPV 用广角，其余恢复常规
  const wantFov = CAM.mode === 'fpv' ? 78 : 55;
  if (Math.abs(camera.fov - wantFov) > 0.2) {
    camera.fov += (wantFov - camera.fov) * Math.min(dt * 6, 1);
    camera.updateProjectionMatrix();
  }

  if (CAM.mode === 'orbit') {
    const st = Math.sin(CAM.phi), ct = Math.cos(CAM.phi);
    CAM.dPos.set(
      CAM.center.x + CAM.radius * st * Math.sin(CAM.theta),
      CAM.center.y + CAM.radius * ct + 8,
      CAM.center.z + CAM.radius * st * Math.cos(CAM.theta)
    );
    CAM.dLook.copy(CAM.center);
    CAM.pos.lerp(CAM.dPos, damp * 0.9);
    CAM.look.lerp(CAM.dLook, damp * 0.9);
  } else if (CAM.mode === 'fpv') {
    if (RUNNER && RUNNER.ready) {
      const back = RUNNER.dir.clone().multiplyScalar(-3.4);
      const target = RUNNER.pos.clone().add(back);
      target.y += 1.30;
      CAM.pos.lerp(target, Math.min(dt * 14, 1));
      const look = RUNNER.pos.clone().addScaledVector(RUNNER.dir, 24);
      look.y += 0.85;
      CAM.look.lerp(look, Math.min(dt * 12, 1));
      camera.position.copy(CAM.pos);
      camera.up.set(0, 1, 0);
      camera.lookAt(CAM.look);
      // 融合真实 CAD 弯道横坡倾角与过弯动态侧倾
      const bankRoll = Math.atan(RUNNER.camber || 0);
      camera.rotateZ(RUNNER.roll * 0.38 - bankRoll * 1.15);
      return;
    }
  } else if (CAM.mode === 'fly') {
    const sp = (CAM.keys.ShiftLeft || CAM.keys.ShiftRight ? 135 : 46) * dt;
    const fwd = new THREE.Vector3(
      Math.cos(CAM.pitch) * Math.sin(CAM.yaw), Math.sin(CAM.pitch), Math.cos(CAM.pitch) * Math.cos(CAM.yaw)
    ).normalize();
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    if (CAM.keys.KeyW) CAM.pos.addScaledVector(fwd, sp);
    if (CAM.keys.KeyS) CAM.pos.addScaledVector(fwd, -sp);
    if (CAM.keys.KeyD) CAM.pos.addScaledVector(right, sp);
    if (CAM.keys.KeyA) CAM.pos.addScaledVector(right, -sp);
    if (CAM.keys.KeyQ) CAM.pos.y -= sp * 0.8;
    if (CAM.keys.KeyE) CAM.pos.y += sp * 0.8;
    CAM.pos.y = Math.max(CAM.pos.y, terrainHeight(CAM.pos.x, CAM.pos.z) + 1.6);
    CAM.look.copy(CAM.pos).add(fwd);
  } else if (CAM.mode === 'lap') {
    CAM.lapS = (CAM.lapS + dt * 26) % TRACK.L;
    const t = trackAt(CAM.lapS);
    const t2 = trackAt(CAM.lapS + 42);
    const p = t.p.clone().addScaledVector(t.nrm, -t.hw * 0.25);
    p.y += 3.4;
    CAM.pos.lerp(p, damp * 0.5);
    CAM.look.lerp(t2.p.clone().add(new THREE.Vector3(0, 1.6, 0)), damp * 0.5);
  } else {
    // 预设视角：平滑过渡
    CAM.pos.lerp(CAM.dPos, damp * 0.55);
    CAM.look.lerp(CAM.dLook, damp * 0.55);
  }

  camera.position.copy(CAM.pos);
  camera.lookAt(CAM.look);

  // 视场角随速度轻微变化（巡游时）
  const targetFov = CAM.mode === 'lap' ? 66 : 56;
  camera.fov += (targetFov - camera.fov) * damp * 0.3;
  camera.updateProjectionMatrix();
}
