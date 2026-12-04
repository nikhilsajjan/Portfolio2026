/* Giftback walkthrough: the 3D world (booths + lamp). buildWorld(day) returns
   everything the app needs to animate: scene, lamp parts, the lit booth's door,
   hit targets. Units are metres; the booths face -z, the corridor is z < 0. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const BW = 1.55, PIER = 0.5, D = 2.4, IH = 2.5, CH = 2.8, N = 5, LIT = 2;
export const bx0 = i => i * (BW + PIER);
export const cxOf = i => bx0(i) + BW / 2;
export const LAMP_POS = new THREE.Vector3(bx0(LIT) + BW - 0.24, 0.78, 1.95); // right of the seat
export const LAMP_ROT = 1.28; // turned slightly toward the seat
export const DOOR = { x0: bx0(LIT) + 0.07, x1: bx0(LIT) + BW - 0.72 }; // hinge at x1 (the mullion)
export const RACK_X = bx0(N - 1) + BW + PIER + 1.1; // the printer rack, before Booth 1 (screen-left)
export const RACK_Z = -0.36;

/* ---------- textures ---------- */
function noiseTex(base, amp, size = 256, repeat = 4, streak = 0) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), d = g.createImageData(size, size);
  const [r0, g0, b0] = [(base >> 16) & 255, (base >> 8) & 255, base & 255];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4;
    let n = (Math.random() - 0.5) * amp;
    if (streak) n += Math.sin(y * 0.9 + Math.sin(x * 0.05) * 3) * streak;
    d.data[i] = Math.max(0, Math.min(255, r0 + n)); d.data[i + 1] = Math.max(0, Math.min(255, g0 + n)); d.data[i + 2] = Math.max(0, Math.min(255, b0 + n)); d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 8;
  return t;
}
function stripeTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = '#E2E2E2'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#7B7B7B'; for (let x = 0; x < 128; x += 8) g.fillRect(x, 0, 2, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3);
  return t;
}
function streakTex() {
  // soft diagonal reflections for the glass
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  const band = (x, w, a) => {
    g.save(); g.translate(256, 256); g.rotate(-0.55); g.translate(-256, -256);
    const gr = g.createLinearGradient(x - w, 0, x + w, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(-400, -400, 1400, 1400); g.restore();
  };
  band(150, 70, 0.22); band(250, 18, 0.35); band(330, 40, 0.16); band(430, 10, 0.3);
  const vg = g.createLinearGradient(0, 0, 0, 512); vg.addColorStop(0, 'rgba(255,255,255,0.10)'); vg.addColorStop(0.5, 'rgba(255,255,255,0)'); vg.addColorStop(1, 'rgba(255,255,255,0.05)');
  g.fillStyle = vg; g.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function silhouetteTex(seed, DAY, aspect) {
  // frosted glass lit from inside, with a soft seated figure: on the bench (screen-right), facing the desk (screen-left)
  const H = 820, W = Math.round(H * aspect), c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, H);
  if (DAY) { bg.addColorStop(0, '#E4E6E6'); bg.addColorStop(0.5, '#D3D6D7'); bg.addColorStop(1, '#C3C6C7'); }
  else { bg.addColorStop(0, '#9A958C'); bg.addColorStop(0.45, '#7A766F'); bg.addColorStop(1, '#45433F'); }
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const rnd = (k => () => (k = (k * 16807) % 2147483647) / 2147483647)(seed * 977 + 13);
  const lean = 0.06 + rnd() * 0.1, hx = W * (0.66 + rnd() * 0.06), hy = H * (0.36 + rnd() * 0.04), onPhone = seed % 2 === 0;
  g.save();
  g.filter = `blur(${Math.round(W * 0.03)}px)`;
  g.fillStyle = DAY ? 'rgba(30,30,30,0.62)' : 'rgba(12,11,10,0.85)';
  // head, neck, torso, thigh along the bench, shin down
  g.beginPath(); g.ellipse(hx, hy, W * 0.07, H * 0.055, 0, 0, Math.PI * 2); g.fill();
  g.beginPath();
  g.moveTo(hx - W * 0.05, hy + H * 0.05);
  g.quadraticCurveTo(hx - W * (0.14 + lean), hy + H * 0.12, hx - W * (0.12 + lean), hy + H * 0.3);
  g.lineTo(hx - W * 0.22, hy + H * 0.32); g.lineTo(hx - W * 0.3, hy + H * 0.33);
  g.lineTo(hx - W * 0.3, hy + H * 0.56); g.lineTo(hx - W * 0.22, hy + H * 0.56);
  g.lineTo(hx - W * 0.2, hy + H * 0.38); g.lineTo(hx + W * 0.12, hy + H * 0.38);
  g.quadraticCurveTo(hx + W * 0.14, hy + H * 0.14, hx + W * 0.05, hy + H * 0.05);
  g.closePath(); g.fill();
  // arm: to the desk, or up to the ear on a call
  g.lineWidth = W * 0.06; g.lineCap = 'round'; g.strokeStyle = g.fillStyle;
  g.beginPath(); g.moveTo(hx - W * 0.02, hy + H * 0.12);
  if (onPhone) { g.lineTo(hx - W * 0.1, hy + H * 0.2); g.lineTo(hx - W * 0.06, hy + H * 0.02); }
  else { g.lineTo(hx - W * 0.16, hy + H * 0.24); g.lineTo(hx - W * 0.36, hy + H * 0.25); }
  g.stroke();
  g.restore();
  // a faint glow from a laptop on the desk
  const lg = g.createRadialGradient(W * 0.2, hy + H * 0.2, 0, W * 0.2, hy + H * 0.2, W * 0.35);
  lg.addColorStop(0, DAY ? 'rgba(255,255,255,0.18)' : 'rgba(200,215,235,0.22)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = lg; g.fillRect(0, 0, W, H);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function buildLaptop(DAY) {
  const group = new THREE.Group();
  const alu = new THREE.MeshStandardMaterial({ color: DAY ? 0x9A9A9A : 0x7B7B7B, roughness: 0.35, metalness: 0.7 });
  const keys = new THREE.MeshStandardMaterial({ color: 0x1E1E1E, roughness: 0.8 });
  const base = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.014, 0.31, 2, 0.004), alu); base.position.y = 0.007; base.castShadow = base.receiveShadow = true; group.add(base);
  const kb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.002, 0.26), keys); kb.position.set(0.02, 0.0145, 0); group.add(kb);
  const pivot = new THREE.Group(); pivot.position.set(0.108, 0.014, 0); group.add(pivot);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(0.007, 0.21, 0.31, 2, 0.003), alu); lid.position.set(0, 0.105, 0); lid.castShadow = true; pivot.add(lid);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.18), new THREE.MeshBasicMaterial({ color: DAY ? 0x7D8FA3 : 0x4E5D6E }));
  scr.rotation.y = -Math.PI / 2; scr.position.set(-0.0042, 0.105, 0); pivot.add(scr);
  pivot.rotation.z = Math.PI / 2; // closed
  return { group, pivot, screen: scr };
}
function grilleTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#0E0605';
  const dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  dot(128, 110, 7);
  for (const [n, R] of [[8, 26], [14, 48], [18, 70]]) for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + R; dot(128 + Math.cos(a) * R, 110 + Math.sin(a) * R, 6); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function buildWorld(renderer, DAY) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(DAY ? 0xE6E5E2 : 0x1A1A1B);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = DAY ? 0.22 : 0.14;

  // site greys only: #ECECEC #E2E2E2 #D7D7D7 #CCCCCC #BDBDBD #A7A7A7 / #4F4F4F #2F2F2F #242424
  const FELT = DAY ? [0xD7D7D7, 0xCCCCCC, 0xE2E2E2, 0xCCCCCC, 0xD7D7D7] : [0x4A4A4A, 0x444444, 0x5A5A5A, 0x444444, 0x4A4A4A];
  const M = {
    felt: FELT.map(c => new THREE.MeshStandardMaterial({ color: 0xffffff, map: noiseTex(c, 14, 256, 3), roughness: 1 })),
    carpet: new THREE.MeshStandardMaterial({ color: 0xffffff, map: noiseTex(DAY ? 0xA7A7A7 : 0x3A3A3A, 26, 256, 18), roughness: 1 }),
    backFabric: new THREE.MeshStandardMaterial({ color: 0xffffff, map: noiseTex(DAY ? 0x969696 : 0x303030, 18, 256, 3, 5), roughness: 1 }),
    pier: new THREE.MeshStandardMaterial({ color: DAY ? 0xECECEC : 0x6A6A6A, roughness: 0.9 }),
    ceilLight: new THREE.MeshStandardMaterial({ color: DAY ? 0xECECEC : 0xA7A7A7, roughness: 0.95 }),
    ceilCorr: new THREE.MeshStandardMaterial({ color: DAY ? 0xBDBDBD : 0x3A3A3A, roughness: 0.95 }),
    frame: new THREE.MeshStandardMaterial({ color: 0x242424, roughness: 0.5, metalness: 0.3 }),
    desk: new THREE.MeshStandardMaterial({ color: DAY ? 0x2F2F2F : 0x5A5A5A, roughness: 0.4 }),
    seat: new THREE.MeshStandardMaterial({ color: 0xffffff, map: noiseTex(DAY ? 0x4F4F4F : 0x3A3A3A, 20, 128, 6), roughness: 1 }),
    cushion: new THREE.MeshStandardMaterial({ color: 0xffffff, map: stripeTex(), roughness: 1 }),
    cushionPlain: new THREE.MeshStandardMaterial({ color: 0xCCCCCC, roughness: 1 }),
    glass: new THREE.MeshPhysicalMaterial({ color: DAY ? 0xE8EEEE : 0xCFD8DA, transparent: true, opacity: DAY ? 0.16 : 0.14, roughness: 0.04, metalness: 0.1, envMapIntensity: 2.2, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false, side: THREE.DoubleSide }),
    sheen: new THREE.MeshBasicMaterial({ map: streakTex(), transparent: true, opacity: DAY ? 0.5 : 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    downlight: new THREE.MeshBasicMaterial({ color: 0xFFFFFF }),
    downlightOff: new THREE.MeshStandardMaterial({ color: 0xD0CEC8, roughness: .6 }),
    hit: new THREE.MeshBasicMaterial({ visible: false }),
    // lamp
    acrylic: new THREE.MeshPhysicalMaterial({ color: 0x1A0E0A, emissive: 0x140603, emissiveIntensity: DAY ? 0.25 : 0.4, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.06 }),
    interior: new THREE.MeshStandardMaterial({ color: 0x0C0605, roughness: 1, side: THREE.BackSide }),
    orange: new THREE.MeshBasicMaterial({ color: 0xA8380C }),
    orangeDim: new THREE.MeshBasicMaterial({ color: 0x5E1F07 }),
    clear: new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, roughness: 0.1 }),
    frosted: new THREE.MeshPhysicalMaterial({ color: 0xFFF5E6, emissive: 0xFFD08A, emissiveIntensity: DAY ? 0.5 : 1.1, roughness: 0.9 }),
    bezel: new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.4 })
  };

  const add = (m, x, y, z, cast = true, receive = true) => { m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = receive; scene.add(m); return m; };
  const box = (w, h, d, mat, x, y, z, cast = true) => add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), x, y, z, cast);
  const plane = (w, h, mat, x, y, z, rx = 0, ry = 0) => { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat), x, y, z, false); m.rotation.set(rx, ry, 0); return m; };

  /* ---------- corridor ---------- */
  const ROW0 = -PIER - 2, ROW1 = bx0(N - 1) + BW + PIER + 3.2;
  plane(ROW1 - ROW0, 9, M.carpet, (ROW0 + ROW1) / 2, 0, D / 2 - 3, -Math.PI / 2);
  plane(ROW1 - ROW0, 6, M.ceilCorr, (ROW0 + ROW1) / 2, CH, -3, Math.PI / 2);
  plane(ROW1 - ROW0, CH, M.pier, (ROW0 + ROW1) / 2, CH / 2, -6, 0);
  box(PIER, CH, D + 0.12, M.pier, -PIER / 2, CH / 2, D / 2 - 0.06);
  box(4, CH, 0.12, M.pier, -PIER - 2, CH / 2, -0.06);

  /* ---------- booths ---------- */
  const hits = [];
  let door = null, printOut = null;
  for (let i = 0; i < N; i++) {
    const x0 = bx0(i), x1 = x0 + BW, cx = cxOf(i), felt = M.felt[i];
    plane(D, IH, felt, x0 + 0.001, IH / 2, D / 2, 0, Math.PI / 2);
    plane(D, IH, felt, x1 - 0.001, IH / 2, D / 2, 0, -Math.PI / 2);
    plane(BW, IH, M.backFabric, cx, IH / 2, D, 0, Math.PI);
    plane(BW, D, M.ceilLight, cx, IH, D / 2, Math.PI / 2);
    const dl = new THREE.Mesh(new THREE.CircleGeometry(0.06, 24), DAY || i !== LIT ? M.downlight : M.downlightOff);
    dl.rotation.x = Math.PI / 2; add(dl, cx, IH - 0.002, 1.25, false, false);
    box(BW - 0.4, 0.01, 0.02, M.frame, cx, IH - 0.004, 0.25, false);
    box(BW - 0.4, 0.01, 0.02, M.frame, cx, IH - 0.004, 0.31, false);
    // front frame, fixed glass (screen-left), door (screen-right, hinged at x0)
    const ft = 0.07, mx = x1 - 0.72;
    box(ft, IH, 0.08, M.frame, x0 + ft / 2, IH / 2, 0);
    box(ft, IH, 0.08, M.frame, x1 - ft / 2, IH / 2, 0);
    box(BW, ft, 0.08, M.frame, cx, IH - ft / 2, 0);
    box(BW, 0.03, 0.08, M.frame, cx, 0.015, 0);
    box(0.05, IH, 0.08, M.frame, mx, IH / 2, 0);
    plane(x1 - ft - mx, IH - ft - 0.03, M.glass, (x1 - ft + mx) / 2, IH / 2, 0);
    plane(x1 - ft - mx, IH - ft - 0.03, M.sheen, (x1 - ft + mx) / 2, IH / 2, -0.006);
    const dw = mx - x0 - ft - 0.03;
    const dg = new THREE.Group(); dg.position.set(x0 + ft + 0.005, 0, -0.03); scene.add(dg); // hinge on the outer frame; pushes in to the wall
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(dw, IH - ft - 0.05), M.glass); glass.position.set(dw / 2, IH / 2, 0); dg.add(glass);
    const gs = new THREE.Mesh(new THREE.PlaneGeometry(dw, IH - ft - 0.05), M.sheen); gs.position.set(dw / 2, IH / 2, -0.004); dg.add(gs);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.75, 0.018), M.frame); handle.position.set(dw - 0.1, 1.05, -0.06); handle.castShadow = true; dg.add(handle);
    for (const yy of [0.72, 1.38]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.05), M.frame); s.position.set(dw - 0.1, yy, -0.03); dg.add(s); }
    if (i === LIT) door = dg;
    else {
      const fw = BW - 2 * ft, fh = IH - ft - 0.03;
      const occ = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), new THREE.MeshBasicMaterial({ map: silhouetteTex(i, DAY, fw / fh), transparent: true, opacity: 0.94, depthWrite: false }));
      occ.rotation.y = Math.PI; occ.position.set(cx, (IH - ft + 0.03) / 2, 0.012); scene.add(occ);
    }
    box(0.4, 0.06, 0.04, M.frame, x0 + 0.32, IH - 0.18, -0.04);
    // occupancy light above the door: only Booth 3 is free
    box(0.09, 0.022, 0.012, new THREE.MeshBasicMaterial({ color: i === LIT ? 0x6FCF8A : 0xD9534F }), x0 + 0.42, IH - 0.035, -0.047, false);
    // pier + skirting, header
    box(PIER, CH, D + 0.12, M.pier, x1 + PIER / 2, CH / 2, D / 2 - 0.06);
    box(PIER + 0.002, 0.08, 0.01, M.frame, x1 + PIER / 2, 0.04, -0.125, false);
    box(BW, CH - IH, 0.12, M.pier, cx, (CH + IH) / 2, -0.06);
    // desk with an angled end (on the x1 wall), box under it
    const sh = new THREE.Shape();
    [[0, -0.25], [0.48, -0.6], [0.48, -(D - 0.002)], [0, -(D - 0.002)]].forEach(([a, b], k) => k ? sh.lineTo(a, b) : sh.moveTo(a, b));
    const dgeo = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }); dgeo.rotateX(-Math.PI / 2);
    const desk = add(new THREE.Mesh(dgeo, M.desk), x1, 0.74, 0); desk.scale.x = -1;
    box(0.06, 0.16, 1.7, M.desk, x1 - 0.03, 0.66, 1.5);
    // bench along the x0 wall
    box(0.6, 0.06, 1.42, M.desk, x0 + 0.3, 0.2, 1.66);
    add(new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.16, 1.4, 3, 0.03), M.seat), x0 + 0.3, 0.31, 1.66);
    add(new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.6, 1.4, 3, 0.03), M.seat), x0 + 0.07, 0.7, 1.66);
    [[1.9, 0.22, M.cushionPlain], [2.1, -0.1, M.cushion], [1.62, 0.12, M.cushion]].forEach(([z, rot, mat], k) => {
      if (k === 2 && i % 2) return;
      const cu = add(new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.38, 0.38, 3, 0.04), mat), x0 + 0.2, 0.58, z);
      cu.rotation.set(rot, 0, -0.18);
    });
    // downlight (the lit booth's is off in the evening: the lamp is the light)
    const on = DAY ? 7 : (i === LIT ? 0 : 4.5);
    if (on > 0) {
      const sp = new THREE.SpotLight(0xFFF4E6, on, 0, 0.75, 0.75, 2);
      sp.position.set(cx, IH - 0.03, 1.25); sp.target.position.set(cx + 0.15, 0, 1.3);
      sp.castShadow = Math.abs(i - LIT) <= 1; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -0.0005;
      scene.add(sp, sp.target);
    }
    // invisible hit target over the booth front
    const h = new THREE.Mesh(new THREE.BoxGeometry(BW, IH, 0.2), M.hit); h.position.set(cx, IH / 2, -0.15); h.userData.booth = i; scene.add(h); hits.push(h);
  }

  /* ---------- printer rack, before Booth 1 ---------- */
  {
    const wx0 = bx0(N - 1) + BW + PIER, wx1 = wx0 + 3;
    box(wx1 - wx0, CH, 0.12, M.pier, (wx0 + wx1) / 2, CH / 2, -0.06);       // front wall continues
    box(0.12, CH, 6.2, M.pier, wx1 + 0.06, CH / 2, -3.0);                   // end wall
    const steel = new THREE.MeshStandardMaterial({ color: DAY ? 0x2F2F2F : 0x3A3A3A, roughness: 0.45, metalness: 0.6 });
    const rx = RACK_X, rz = -0.36, rw = 1.0, rd = 0.42, rh = 1.85;
    for (const [dx, dz] of [[-rw / 2, -rd / 2], [rw / 2, -rd / 2], [-rw / 2, rd / 2], [rw / 2, rd / 2]]) box(0.03, rh, 0.03, steel, rx + dx, rh / 2, rz + dz);
    const shelves = [0.12, 0.62, 1.12, 1.62];
    for (const y of shelves) box(rw + 0.03, 0.025, rd + 0.03, steel, rx, y, rz);
    // printer on the middle shelf
    const pBody = new THREE.MeshStandardMaterial({ color: DAY ? 0xE2E2E2 : 0xBDBDBD, roughness: 0.55 });
    const pDark = new THREE.MeshStandardMaterial({ color: 0x242424, roughness: 0.5 });
    const py = 1.12 + 0.0125;
    add(new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.2, 0.36, 3, 0.02), pBody), rx, py + 0.1, rz);
    box(0.44, 0.012, 0.26, pDark, rx, py + 0.205, rz + 0.02);                     // top scanner lid seam
    box(0.36, 0.03, 0.06, pDark, rx, py + 0.07, rz - 0.18);                        // output slot
    const paper = new THREE.MeshStandardMaterial({ color: 0xF4F1EA, roughness: 0.9 });
    box(0.06, 0.012, 0.03, new THREE.MeshBasicMaterial({ color: 0x7CD992 }), rx + 0.19, py + 0.16, rz - 0.181, false); // status light
    // paper reams + boxes
    for (let k = 0; k < 3; k++) box(0.3, 0.06, 0.21, paper, rx - 0.28, 0.62 + 0.0125 + 0.03 + k * 0.062, rz);
    box(0.32, 0.22, 0.3, new THREE.MeshStandardMaterial({ color: DAY ? 0xCCCCCC : 0x5A5A5A, roughness: 0.9 }), rx + 0.25, 0.62 + 0.0125 + 0.11, rz);
    box(0.4, 0.28, 0.32, new THREE.MeshStandardMaterial({ color: DAY ? 0xBDBDBD : 0x4F4F4F, roughness: 0.9 }), rx - 0.15, 0.12 + 0.0125 + 0.14, rz);
    for (let k = 0; k < 4; k++) box(0.05, 0.3, 0.24, new THREE.MeshStandardMaterial({ color: [0x242424, 0x4F4F4F, 0x7B7B7B, 0x2F2F2F][k], roughness: 0.7 }), rx - 0.35 + k * 0.06, 1.62 + 0.0125 + 0.15, rz);
    const sp = new THREE.SpotLight(0xFFF2E2, DAY ? 4 : 7, 0, 0.5, 0.8, 2);
    sp.position.set(rx, CH - 0.03, -1.1); sp.target.position.set(rx, 0.9, rz); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024);
    scene.add(sp, sp.target);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.05, 20), M.downlight); disc.rotation.x = Math.PI / 2; disc.position.set(rx, CH - 0.002, -1.1); scene.add(disc);
    // the sheet that comes out of the printer (drawn by the app)
    const pc = document.createElement('canvas'); pc.width = 1300; pc.height = 920;
    const ptex = new THREE.CanvasTexture(pc); ptex.colorSpace = THREE.SRGBColorSpace; ptex.anisotropy = 8;
    const sheetMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.297, 0.21), new THREE.MeshBasicMaterial({ map: ptex, color: DAY ? 0xE6E6E2 : 0xC4C1BA, side: THREE.DoubleSide }) /* unlit, so the print stays readable under the spotlight */);
    sheetMesh.geometry.rotateZ(Math.PI); // reads the right way up from the corridor
    sheetMesh.rotation.x = -Math.PI / 2; sheetMesh.visible = false; scene.add(sheetMesh);
    printOut = { mesh: sheetMesh, canvas: pc, tex: ptex, slot: new THREE.Vector3(rx, py + 0.075, rz - 0.15) };
  }

  /* ---------- lighting ---------- */
  scene.add(new THREE.HemisphereLight(DAY ? 0xFFFFFF : 0x9AA4B8, DAY ? 0x8A8884 : 0x2A2A2E, DAY ? 0.3 : 0.32));
  for (let i = -1; i < N; i++) {
    const xc = i < 0 ? -PIER / 2 : bx0(i) + BW + PIER / 2;
    const ww = new THREE.SpotLight(0xFFF2E2, DAY ? 3.2 : 5.5, 0, 0.42, 0.8, 2);
    ww.position.set(xc, CH - 0.03, -0.7); ww.target.position.set(xc, 1.1, -0.05);
    scene.add(ww, ww.target);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.05, 20), M.downlight); disc.rotation.x = Math.PI / 2; disc.position.set(xc, CH - 0.002, -0.7); scene.add(disc);
  }
  // corridor fill so the walk reads in the evening too
  for (let x = 0; x < RACK_X + 2; x += 2.6) {
    const f = new THREE.SpotLight(0xEDEFF3, DAY ? 0 : 3.4, 0, 0.9, 1, 2);
    f.position.set(x, CH - 0.05, -3.2); f.target.position.set(x, 0, -3.2); scene.add(f, f.target);
  }

  /* ---------- the lamp ---------- */
  const laptop = buildLaptop(DAY);
  laptop.group.position.set(bx0(LIT) + BW - 0.25, 0.78, 1.2); // left of the seat
  laptop.group.visible = false;
  scene.add(laptop.group);

  const lamp = buildLamp(M, DAY);
  lamp.group.position.copy(LAMP_POS);
  lamp.group.rotation.y = LAMP_ROT;
  scene.add(lamp.group);

  return { scene, hits, door, lamp, M, printOut, laptop };
}

function buildLamp(M, DAY) {
  const L = new THREE.Group();
  const W2 = 0.08, BH = 0.25, T = 0.005;
  const part = (geo, mat, x, y, z, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; L.add(m); return m; };
  const win = { w: 0.104, y0: 0.06, y1: 0.215 };
  const s = new THREE.Shape(); s.moveTo(-W2, 0); s.lineTo(W2, 0); s.lineTo(W2, BH); s.lineTo(-W2, BH); s.closePath();
  const hole = new THREE.Path(); hole.moveTo(-win.w / 2, win.y0); hole.lineTo(-win.w / 2, win.y1); hole.lineTo(win.w / 2, win.y1); hole.lineTo(win.w / 2, win.y0); hole.closePath();
  s.holes.push(hole);
  part(new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false }), M.acrylic, 0, 0, -W2);
  const e = 0.0015;
  part(new THREE.BoxGeometry(win.w, e, T + 0.001), M.orange, 0, win.y0 + e / 2, -W2 + T / 2, false);
  part(new THREE.BoxGeometry(win.w, e, T + 0.001), M.orangeDim, 0, win.y1 - e / 2, -W2 + T / 2, false);
  part(new THREE.BoxGeometry(e, win.y1 - win.y0, T + 0.001), M.orange, -win.w / 2 + e / 2, (win.y0 + win.y1) / 2, -W2 + T / 2, false);
  part(new THREE.BoxGeometry(e, win.y1 - win.y0, T + 0.001), M.orange, win.w / 2 - e / 2, (win.y0 + win.y1) / 2, -W2 + T / 2, false);
  part(new THREE.BoxGeometry(2 * W2, BH, T), M.acrylic, 0, BH / 2, W2 - T / 2);
  part(new THREE.BoxGeometry(T, BH, 2 * W2), M.acrylic, -W2 + T / 2, BH / 2, 0);
  part(new THREE.BoxGeometry(T, BH, 2 * W2), M.acrylic, W2 - T / 2, BH / 2, 0);
  for (const [x, z] of [[-W2, -W2], [W2, -W2]]) part(new THREE.BoxGeometry(0.0016, BH, 0.0016), M.orangeDim, x, BH / 2, z, false);
  part(new THREE.BoxGeometry(2 * W2 - 0.012, BH - 0.01, 2 * W2 - 0.012), M.interior, 0, BH / 2, 0, false);
  // screen: a live canvas
  const canvas = document.createElement('canvas'); canvas.width = 600; canvas.height = 1200;
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const sg = new THREE.Group();
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.074, 0.148), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  scr.geometry.rotateY(Math.PI);
  const bez = new THREE.Mesh(new THREE.PlaneGeometry(0.082, 0.158), M.bezel); bez.geometry.rotateY(Math.PI); bez.position.z = 0.0015;
  sg.add(bez, scr); sg.position.set(0, 0.13, 0.005); sg.rotation.x = 0.62; L.add(sg);
  // finger-jointed rim
  const teeth = 10, tw = 2 * W2 / teeth;
  for (let side = 0; side < 4; side++) for (let k = 0; k < teeth; k++) {
    const a = -W2 + tw * (k + 0.5);
    const geo = new THREE.BoxGeometry(side % 2 ? T : tw, 0.012, side % 2 ? tw : T);
    const [x, z] = side === 0 ? [a, -W2 + T / 2] : side === 1 ? [W2 - T / 2, a] : side === 2 ? [a, W2 - T / 2] : [-W2 + T / 2, a];
    part(geo, k % 2 ? M.orangeDim : M.acrylic, x, BH + 0.006, z, false);
  }
  part(new THREE.BoxGeometry(0.166, 0.006, 0.166), M.clear, 0, BH + 0.015, 0, false);
  // the top is the button: it moves on press
  const topGroup = new THREE.Group(); L.add(topGroup);
  const top = new THREE.Mesh(new RoundedBoxGeometry(0.178, 0.068, 0.178, 3, 0.006), M.frosted);
  top.position.set(0, BH + 0.052, 0); topGroup.add(top);
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.05), new THREE.MeshBasicMaterial({ map: grilleTexture(), transparent: true }));
  gr.geometry.rotateY(Math.PI); gr.position.set(0, 0.03, -W2 - 0.0006); L.add(gr);
  const baseLight = DAY ? 0.25 : 0.85;
  const pl = new THREE.PointLight(0xFFB466, baseLight, 0, 1);
  pl.position.set(0, BH + 0.075, 0); pl.castShadow = true;
  pl.shadow.mapSize.set(1024, 1024); pl.shadow.bias = -0.002; pl.shadow.radius = 6;
  topGroup.add(pl);
  // a generous invisible hit box for clicking the lamp
  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.42, 0.26), M.hit); hit.position.y = 0.17; L.add(hit);
  const topHit = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.22), M.hit); topHit.position.y = BH + 0.052; L.add(topHit);
  return { group: L, canvas, tex, topGroup, top, light: pl, baseLight, baseEmissive: M.frosted.emissiveIntensity, frosted: M.frosted, hit, topHit };
}
