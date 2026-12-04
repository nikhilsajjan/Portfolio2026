/* Giftback walkthrough prototype, v2.
   Printer rack → Booth 1 → Booth 2 → Booth 3 (the walk stops there).
   Four ways to move, switchable at the top:
     scroll  continuous walk on a rail (wheel, drag, arrows)
     stops   jump between fixed stops (wheel notch, arrows, dots)
     story   one scroll timeline: walk → door → sit → lean in
     click   click the floor to walk there, drag to look around
   Then: sit, lean in, press the top of the lamp through the session. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildWorld, N, LIT, bx0, cxOf, LAMP_POS, LAMP_ROT, DOOR, RACK_X, RACK_Z } from './world.js';

const $ = s => document.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const ease = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- renderer ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); // 2: the lamp's words stay sharp on Retina screens
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
// nothing that casts a shadow moves while you walk, so the shadows are drawn once and again only
// when the lamp, the door, the laptop or the sheet moves (see the loop)
renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
$('#stage').appendChild(renderer.domElement);
const camera = new THREE.PerspectiveCamera(54, innerWidth / innerHeight, 0.02, 100);

let DAY = false;
try { const s = localStorage.getItem('gb-theme'); DAY = s ? s === 'light' : matchMedia('(prefers-color-scheme: light)').matches; } catch (e) {}
// on the portfolio page (?embed=1&theme=…) the page's own theme wins; the page sets it again when it switches
const EMBED_THEME = new URLSearchParams(location.search).get('theme');
if (EMBED_THEME === 'light' || EMBED_THEME === 'dark') DAY = EMBED_THEME === 'light';
let world, composer, floorHit, ring;
function setTheme(day) {
  DAY = day;
  document.documentElement.dataset.theme = DAY ? 'light' : 'dark';
  renderer.toneMappingExposure = DAY ? 1.25 : 1.2;
  world = buildWorld(renderer, DAY);
  // click-to-walk helpers: an invisible corridor floor and a target ring
  floorHit = new THREE.Mesh(new THREE.PlaneGeometry(40, 5.6), new THREE.MeshBasicMaterial({ visible: false }));
  floorHit.rotation.x = -Math.PI / 2; floorHit.position.set(cxOf(2), 0.002, -3.0); world.scene.add(floorHit);
  ring = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.2, 48), new THREE.MeshBasicMaterial({ color: DAY ? 0x242424 : 0xF2F2F2, transparent: true, opacity: 0.6, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.visible = false; world.scene.add(ring);
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(world.scene, camera));
  // threshold 1.0: the lamp's top still glows, the screen's white words no longer bleed.
  // Dark only: in light mode it was too faint to see (strength 0.1) and cost a full blur of the screen.
  // It's soft anyway, so it works at half the size, a quarter of the pixels.
  if (!DAY) {
    const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.26, 0.35, 1.0);
    const fullSize = bloom.setSize.bind(bloom);
    bloom.setSize = (w, h) => fullSize(Math.max(1, Math.round(w / 2)), Math.max(1, Math.round(h / 2)));
    composer.addPass(bloom);
  }
  composer.addPass(new OutputPass());
  composer.setSize(innerWidth, innerHeight);
  drawScreen();
  // a theme switch rebuilds the world, so the printed sheet has to be printed again (same note, same art)
  if (lastNote) {
    drawPaper(world.printOut.canvas, lastNote.text, lastNote.k); world.printOut.tex.needsUpdate = true;
    if (state === 'paper') $('#paper-img').src = world.printOut.canvas.toDataURL('image/png');
  }
  showTheme();
  try { localStorage.setItem('gb-theme', DAY ? 'light' : 'dark'); } catch (e) {}
  drawSoon();
}

/* ---------- the walk: printer rack → Booth 3, no further ---------- */
// The camera faces +z, so screen-left is +x. Walking "forward" goes toward -x.
const X_START = RACK_X + 0.3, X_END = cxOf(LIT) + 0.3;
const xOf = p => X_START + (X_END - X_START) * p;
const pOf = x => clamp((x - X_START) / (X_END - X_START));
const corridorPose = (p, yaw = 0, pitch = 0) => { const x = xOf(p); return { pos: V(x, 1.5, -4.3), look: V(x - 0.3 + yaw, 1.2 + pitch, 1.2) }; };
const STOPS = [
  { name: 'Start', p: 0 },
  { name: 'Booth 1', p: pOf(cxOf(N - 1) + 0.3) },
  { name: 'Booth 2', p: pOf(cxOf(N - 2) + 0.3) },
  { name: 'Booth 3', p: 1 }
];
const LAMP_LOOK = V(LAMP_POS.x, 0.92, LAMP_POS.z);
const FRONT = V(-Math.sin(LAMP_ROT), 0, -Math.cos(LAMP_ROT));
const SEATED = { pos: V(bx0(LIT) + 0.3, 1.12, 1.55), look: V(LAMP_POS.x, 0.92, 1.62) };
// 23 Nov: closer (0.576 → 0.48) and a little higher, so the screen's words read better and the top (the button) stays in view
const CLOSE = { pos: LAMP_POS.clone().add(FRONT.clone().multiplyScalar(0.48)).add(V(0, 0.24, 0)), look: V(LAMP_POS.x, 0.97, LAMP_POS.z) };
const CLOSE_LOOK = CLOSE.look.clone(), CLOSE_POS = CLOSE.pos.clone();
const SCREEN_RIGHT = V(0, 1, 0).cross(FRONT).normalize(); // camera looks along -FRONT, so its right is up x FRONT
let LAYOUT = 'b2', viewShift = 0; // v2: side card V2 only
function setLayout(l) {
  LAYOUT = l;
  document.body.dataset.layout = l;
  document.querySelectorAll('#layouts button').forEach(b => b.classList.toggle('on', b.dataset.l === l));
  // B pushes the lamp to the left third so the card sits beside it
  const off = 0; // B shifts the frame with a view offset instead (keeps the lamp square-on)
  CLOSE.look.copy(CLOSE_LOOK).addScaledVector(SCREEN_RIGHT, off);
  CLOSE.pos.copy(CLOSE_POS).addScaledVector(SCREEN_RIGHT, off);
  if (state === 'lamp' && MODE !== 'story') moveTo(CLOSE, 600, 'lamp', () => { state = 'lamp'; ui(); });
  lastUi = ''; if (world) { drawScreen(); ui(); }
}
function focusAnswer() { setTimeout(() => $('#answer').focus({ preventScroll: true }), 50); }
const XD = (DOOR.x0 + DOOR.x1) / 2;
const curve = pts => new THREE.CatmullRomCurve3(pts, false, 'centripetal');
// the fixed walk-in path from the Booth 3 stop to the bench
const IN_POS = curve([corridorPose(1).pos, V(XD, 1.5, -1.5), V(XD, 1.45, 0.45), SEATED.pos]);
const IN_LOOK = curve([corridorPose(1).look, V(XD, 1.2, 1.6), V(XD + 0.4, 1.05, 1.8), SEATED.look]);
// the door is pushed in until it rests flat against the booth wall, and stays there
const DOOR_OPEN = -Math.PI / 2 + 0.03;
const doorAngle = k => DOOR_OPEN * smooth(seg(k, 0.1, 0.42));
const PRINTER = { pos: V(RACK_X + 0.02, 1.48, -1.05), look: V(RACK_X, 1.12, RACK_Z - 0.1) };

/* ---------- state ---------- */
let MODE = 'scroll';
let state = 'corridor';            // corridor | entering | seated | leaning | lamp | leaving | unleaning
let p = 0, pTarget = 0;            // walk progress
let story = 0, storyTarget = 0;    // story-mode timeline
let yaw = 0, yawTarget = 0;        // click-mode look-around
const cam = { pos: corridorPose(0).pos, look: corridorPose(0).look };
let tween = null;
const play = (dur, step, done) => { tween = { t0: performance.now(), dur, step, done }; };

function enterBooth() {
  if (state !== 'corridor') return;
  if (p < 0.98) { pTarget = 1; afterArrive = enterBooth; return; } // walk to Booth 3 first
  state = 'entering'; ui(); sound('door');
  const fromPos = cam.pos.clone(), fromLook = cam.look.clone();
  play(4200, k => {
    const e = ease(k), b = smooth(seg(k, 0, 0.12));
    cam.pos.lerpVectors(fromPos, IN_POS.getPoint(e), b); cam.look.lerpVectors(fromLook, IN_LOOK.getPoint(e), b);
    world.door.rotation.y = doorAngle(k);
  }, () => { state = 'seated'; doorStays = true; placeLaptop(); ui(); });
}
function leaveBooth() {
  if (state !== 'seated') return;
  state = 'leaving'; ui(); sound('door');
  play(3600, k => {
    const e = ease(1 - k);
    cam.pos.copy(IN_POS.getPoint(e)); cam.look.copy(IN_LOOK.getPoint(e));
  }, () => { p = pTarget = 1; yaw = yawTarget = 0; state = 'corridor'; ui(); });
}
function moveTo(target, dur, mid, done) {
  const fp = cam.pos.clone(), fl = cam.look.clone();
  state = mid; ui();
  play(dur, k => { const e = ease(k); cam.pos.lerpVectors(fp, target.pos, e); cam.look.lerpVectors(fl, target.look, e); }, done);
}
const leanIn = () => { if (state === 'seated') moveTo(CLOSE, 1500, 'leaning', () => { state = 'lamp'; ui(); }); };
const leanOut = () => { if (state === 'lamp') { if (MODE === 'story') { storyTarget = 0.86; story = 0.999; state = 'corridor'; ui(); return; } moveTo(SEATED, 1200, 'unleaning', () => { state = 'seated'; ui(); }); } };
let afterArrive = null, doorStays = false, laptopAt = null;
function placeLaptop() { if (!world.laptop.group.visible && !laptopAt) laptopAt = performance.now() + 250; }
function laptopFrame(now) {
  const L = world.laptop;
  if (MODE === 'story' && state === 'corridor' && story > 0.8) placeLaptop();
  if (!laptopAt || now < laptopAt) return;
  const t = (now - laptopAt) / 1000, fin = V(bx0(LIT) + 1.55 - 0.25, 0.78, 1.2);
  L.group.visible = true;
  const e = ease(seg(t, 0, 0.9));
  L.group.position.set(fin.x - 0.5 * (1 - e), fin.y + 0.2 * (1 - e) * (1 - e), fin.z + 0.15 * (1 - e));
  L.group.rotation.z = 0.25 * (1 - e);
  L.pivot.rotation.z = Math.PI / 2 - (Math.PI / 2 + 0.22) * ease(seg(t, 1.0, 1.7));
  if (t > 0.85 && !L.tapped) { L.tapped = true; sound('tap'); }
  if (t > 1.8) laptopAt = null;
}

/* story mode: one timeline drives everything up to the lamp */
function storyPose(s) {
  if (s < 0.5) { const c = corridorPose(ease(s / 0.5)); world.door.rotation.y = doorStays ? DOOR_OPEN : 0; return { ...c, label: 'walk' }; }
  if (s < 0.82) { const k = (s - 0.5) / 0.32; world.door.rotation.y = doorAngle(k); return { pos: IN_POS.getPoint(ease(k)), look: IN_LOOK.getPoint(ease(k)), label: k > 0.95 ? 'seated' : 'enter' }; }
  const k = ease((s - 0.82) / 0.18); world.door.rotation.y = DOOR_OPEN;
  return { pos: SEATED.pos.clone().lerp(CLOSE.pos, k), look: SEATED.look.clone().lerp(CLOSE.look, k), label: 'lean' };
}

/* ---------- the session on the lamp: the device's flow, with the live AI ---------- */
// Mirrors Giftback_WebUI script.js: Hello -> reflection line + music -> first question
// -> answer (speak or type) -> the AI replies out loud -> ... -> feedback -> up to 2 changes -> print.
const QS = new URLSearchParams(location.search);
// ?api= only counts on this Mac (testing a local Worker): on the live site a crafted
// link could otherwise send a visitor's recording to someone else's server
const LOCAL = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
// on this Mac, ?api=off goes back to the simulated replies (free, for testing the rest)
const API = LOCAL && QS.get('api') === 'off' ? '' : (LOCAL && QS.get('api')) || window.GIFTBACK_API || '';
const LIVE = !!API && QS.get('sample') !== '1';
const FIRST_Q = 'What happened in that moment, specifically? Describe it.';
const REFLECTION_TEXT = 'Take a moment to think about the situation you want to talk about. Close your eyes, breathe in slowly, and out. Whenever you’re ready gently press the top of the lamp to proceed';
// no time limit shown or felt: talk as long as you need. The 10 minutes is only a safety net for a mic
// left on by mistake (it sends what it has), and keeps the file under OpenAI's 25 MB limit.
const MAX_CHANGES = 2, MAX_REC_MS = 10 * 60 * 1000;
const FEEDBACK_RE = /<<<FEEDBACK>>>([\s\S]*?)<<<END_FEEDBACK>>>/;

let phase = 'hello';          // hello | reflect | turn | thinking | printing
let lampText = '';            // what the AI last said (shown on the lamp)
let history = [];             // [{role, content}] sent back to the Worker each turn
let feedback = null;          // the note, once the AI has written it
let changesUsed = 0;
let sampleMode = QS.get('sample') === '1', sampleNote = '', samplePlaying = false;
let aiSpeaking = false, recording = false, recStart = 0;
let micStream = null, mediaRecorder = null, recChunks = [], recTimer = null, micNote = '';
const isQ = () => phase === 'turn';                 // kept for the older layout code
const changesLeft = () => MAX_CHANGES - changesUsed;

function wrap(g, text, x, y, maxW, lh) {
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const w of para.split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; } else line = t; }
    if (line) g.fillText(line, x, y);
    y += lh;
  }
  return y;
}
function measureWrap(g, text, maxW, lh) {
  let n = 0;
  for (const para of String(text).split('\n')) {
    let line = ''; n++;
    for (const w of para.split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { n++; line = w; } else line = t; }
  }
  return n * lh;
}
const LOGO = new Image(); LOGO.src = 'art/giftback-logo.png'; LOGO.onload = () => drawScreen();
let screenBg = null;
function screenBackground() {
  // the device UI from Figma: soft blurred ellipses on #212121, then film grain
  if (screenBg) return screenBg;
  const c = document.createElement('canvas'); c.width = 600; c.height = 1200;
  const g = c.getContext('2d');
  g.fillStyle = '#212121'; g.fillRect(0, 0, 600, 1200);
  const blob = (cx, cy, rx, ry, rot, col, a = 1, soft = 1.5) => {
    g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(1, ry / rx);
    const R = rx * soft, gr = g.createRadialGradient(0, 0, 0, 0, 0, R);
    const [r, gg, b] = col;
    gr.addColorStop(0, `rgba(${r},${gg},${b},${a})`);
    gr.addColorStop(0.45, `rgba(${r},${gg},${b},${a * 0.9})`);
    gr.addColorStop(0.72, `rgba(${r},${gg},${b},${a * 0.45})`);
    gr.addColorStop(1, `rgba(${r},${gg},${b},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill(); g.restore();
  };
  blob(330, 330, 330, 560, 0.3, [222, 92, 28], 1, 1.35);
  blob(40, -40, 210, 250, -0.75, [218, 182, 70], 1, 1.15);
  blob(330, 560, 140, 200, 0.36, [218, 48, 22], 0.85, 1.5);
  const im = g.getImageData(0, 0, 600, 1200), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 34; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(im, 0, 0);
  return (screenBg = c);
}
// the instruction line under the AI's words, as on the device
function lampInstruction() {
  if (phase === 'thinking' || sampleMode) return '';
  if (recording) return feedback ? 'Gently press the top of the lamp when you’re done.' : 'Gently press the top of the lamp when you’re done speaking.';
  if (feedback) return changesLeft() > 0 ? '' : 'Press the top of the lamp to print.';   // the AI's own closing line already says it
  return 'Speak or type your answer, then gently press the top of the lamp.';
}
function drawScreen(now = performance.now()) {
  if (!world) return;
  const g = world.lamp.canvas.getContext('2d');
  g.drawImage(screenBackground(), 0, 0);
  g.fillStyle = '#FFFFFF'; g.textBaseline = 'top';
  const X = 32, W = 536, font = (size, weight) => `${weight} ${size}px 'Roboto Mono', ui-monospace, Menlo, monospace`;
  const text = (t, y, size, weight, lh = 1.32, alpha = 1) => { g.globalAlpha = alpha; g.font = font(size, weight); const r = wrap(g, t, X, y, W, size * lh); g.globalAlpha = 1; return r; };
  const dots = '.'.repeat(1 + Math.floor(now / 400) % 5);
  if (phase === 'hello') { text('Hello', 108, 96, 600); text('Feedback is a gift, lets give one', 251, 48, 500); text('When you feel ready to start press the top of the lamp', 495, 40, 500); }
  else if (phase === 'reflect') text(REFLECTION_TEXT, 100, 40, 500);
  else if (phase === 'printing') { text('Printing' + dots, 100, 50, 500); text('Your note is on its way to the printer.', 200, 38, 400, 1.3, 0.95); }
  else {
    // the AI's words, shrunk until they fit above the instruction
    const instr = lampInstruction(), status = phase === 'thinking' ? 'Thinking ' + dots : recording ? 'Listening ' + dots : '';
    let size = 52;
    for (; size > 30; size -= 2) { g.font = font(size, 500); if (100 + measureWrap(g, lampText, W, size * 1.24) + 220 < 1030) break; }
    let y = text(lampText, 100, size, 500, 1.24);
    if (instr) y = text(instr, y + 24, 40, 500, 1.28, 0.92);
    if (status) text(status, y + 18, 34, 500, 1.3, 0.95);
  }
  if (LOGO.complete && LOGO.naturalWidth) { g.globalAlpha = 0.8; g.drawImage(LOGO, 288, 1060, 280, 90); g.globalAlpha = 1; }
  g.textBaseline = 'alphabetic';
  world.lamp.tex.needsUpdate = true;
}

/* -- audio: the device's own clips, the music, and the AI's replies -- */
const AUDIO_FILES = { reflection: 'audio/reflection.mp3', first: 'audio/first_question.mp3' };
const audioBuf = {}; let voiceSrc = null;
const music = new Audio('audio/reflection_music.mp3'); music.loop = true; music.preload = 'none';
const MUSIC_VOL = 0.5, MUSIC_FADE_MS = 900;   // same as the device
function loadSessionAudio() {
  if (!ac || loadSessionAudio.started) return; loadSessionAudio.started = true;
  for (const [k, f] of Object.entries(AUDIO_FILES)) fetch(f).then(r => r.ok ? r.arrayBuffer() : null).then(b => b && ac.decodeAudioData(b)).then(buf => { if (buf) audioBuf[k] = buf; }).catch(() => {});
}
function ensureAudio() {
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); loadClick(); loadSessionAudio(); } catch (e) {}
}
function stopVoice() { if (voiceSrc) { voiceSrc.onended = null; try { voiceSrc.stop(); } catch (e) {} voiceSrc = null; } if (aiSpeaking) { aiSpeaking = false; lastUi = ''; ui(); } }
// plays a decoded buffer, or waits for a named clip to finish loading; calls done when it ends
function playBuffer(bufOrName, done) {
  stopVoice();
  if (!soundOn) { done && setTimeout(done, 300); return; }
  ensureAudio();
  const get = () => typeof bufOrName === 'string' ? audioBuf[bufOrName] : bufOrName;
  let tries = 0;
  const go = () => {
    const buf = get();
    if (!buf) { if (tries++ < 24) { setTimeout(go, 250); return; } done && done(); return; }
    const g = ac.createGain(); g.gain.value = 0.95; g.connect(ac.destination);
    voiceSrc = ac.createBufferSource(); voiceSrc.buffer = buf; voiceSrc.connect(g);
    aiSpeaking = true; lastUi = ''; ui();
    voiceSrc.onended = () => { voiceSrc = null; aiSpeaking = false; lastUi = ''; ui(); done && done(); };
    voiceSrc.start(ac.currentTime + 0.15);
  };
  go();
}
function startMusic() {
  if (!soundOn || phase !== 'reflect' || state !== 'lamp') return;
  music.volume = MUSIC_VOL; music.currentTime = 0; music.play().catch(() => {});
}
function fadeOutMusic(cb) {
  if (music.paused) { cb && cb(); return; }
  // timed by the clock, so a busy page still finishes the fade in 0.9 s
  const v0 = music.volume, t0 = performance.now();
  const t = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / MUSIC_FADE_MS);
    music.volume = Math.max(0, v0 * (1 - k));
    if (k >= 1) { clearInterval(t); music.pause(); music.currentTime = 0; cb && cb(); }
  }, 45);
}
function stopAllAudio() { stopVoice(); music.pause(); }
function b64ToBuffer(b64) { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }

/* -- recording, like the device: press to start, press again to stop and send -- */
function pickMime() {
  for (const m of ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/aac']) if (window.MediaRecorder && MediaRecorder.isTypeSupported(m)) return m;
  return '';
}
async function startRecording() {
  if (recording || phase !== 'turn' || aiSpeaking || sampleMode) return;
  if (feedback && changesLeft() <= 0) return;
  micNote = '';
  if (!window.MediaRecorder || !navigator.mediaDevices) { micNote = 'This browser can’t record here, so type your answer instead.'; lastUi = ''; ui(); return; }
  try { micStream = micStream || await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch (e) { micNote = 'The microphone is blocked, so type your answer instead.'; lastUi = ''; ui(); focusAnswer(); return; }
  const mime = pickMime();
  recChunks = [];
  // 32 kbps is plenty for speech and keeps a long answer small (10 minutes is about 2.4 MB)
  mediaRecorder = new MediaRecorder(micStream, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 32000 });
  mediaRecorder.ondataavailable = e => { if (e.data && e.data.size) recChunks.push(e.data); };
  mediaRecorder.onstop = () => {
    const type = (mediaRecorder.mimeType || mime || 'audio/webm');
    const blob = new Blob(recChunks, { type });
    if (blob.size > 0) sendTurn({ audio: blob });
  };
  mediaRecorder.start();
  recording = true; recStart = performance.now();
  recTimer = setTimeout(() => stopRecording(true), MAX_REC_MS);
  sound('click'); lastUi = ''; ui(); drawScreen();
}
function stopRecording(send = true) {
  if (!recording) return;
  clearTimeout(recTimer); recording = false;
  if (!send && mediaRecorder) mediaRecorder.onstop = null;
  try { mediaRecorder && mediaRecorder.state !== 'inactive' && mediaRecorder.stop(); } catch (e) {}
  lastUi = ''; ui(); drawScreen();
}
function releaseMic() { if (micStream) { micStream.getTracks().forEach(t => t.stop()); micStream = null; } }

/* -- one turn: to the Worker, or to the simulated preview -- */
async function sendTurn({ audio, text }) {
  if (phase !== 'turn') return;
  const wasFeedback = !!feedback;
  phase = 'thinking'; $('#answer').value = ''; lastUi = ''; ui(); drawScreen();
  let res;
  try { res = LIVE ? await callWorker({ audio, text }) : await callPreview({ audio, text }); }
  catch (e) { res = { error: 'network' }; }
  if (phase !== 'thinking') return;                       // the visitor left meanwhile
  if (res.empty) { phase = 'turn'; toast('Didn’t catch that, try again'); lastUi = ''; ui(); drawScreen(); return; }
  if (res.error) {
    if (res.error === 'session_limit' || res.error === 'revision_limit') { phase = 'turn'; changesUsed = MAX_CHANGES; lastUi = ''; ui(); drawScreen(); return; }
    return startFallback(res.error);
  }
  history.push({ role: 'user', content: res.transcript || text || '' }, { role: 'assistant', content: res.assistant || res.text });
  if (wasFeedback) changesUsed++;
  if (res.feedback) feedback = res.feedback;
  lampText = res.text; phase = 'turn'; lastUi = ''; ui(); drawScreen();
  if (res.audio) { try { const buf = await ac.decodeAudioData(b64ToBuffer(res.audio)); playBuffer(buf); } catch (e) {} }
}
async function callWorker({ audio, text }) {
  const fd = new FormData();
  if (audio) fd.append('audio', audio, 'turn.' + ((audio.type.split('/')[1] || 'webm').split(';')[0]));
  else fd.append('text', text);
  fd.append('history', JSON.stringify(history));
  // a long recording takes longer to turn into text, so allow up to 2 minutes
  const ctrl = new AbortController(), to = setTimeout(() => ctrl.abort(), 120000);
  const r = await fetch(API, { method: 'POST', body: fd, signal: ctrl.signal }).finally(() => clearTimeout(to));
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return { error: j.error || 'http_' + r.status };
  return j;
}
// preview without the Worker: the same shape of conversation, simulated, silent
async function callPreview({ audio, text }) {
  await new Promise(r => setTimeout(r, 1100));
  const said = text || '(your recording)';
  const n = history.filter(m => m.role === 'user').length;
  if (feedback) {
    const t = `Here’s the updated version.\n<<<FEEDBACK>>>\n${feedback}\n<<<END_FEEDBACK>>>\nIf you’d like to change anything, just tell me — otherwise press the top of the lamp to print it.`;
    return previewReply(said, t);
  }
  if (n === 0) return previewReply(said, 'As you think about that moment, what are you currently feeling?');
  if (n === 1) return previewReply(said, 'What would you like to see happen differently, if anything?');
  const first = history[0].content, ask = said;
  const note = `${cap(first)}${/[.!?]$/.test(first) ? '' : '.'} ${cap(ask)}${/[.!?]$/.test(ask) ? '' : '.'}`;
  return previewReply(said, `Here’s your feedback.\n<<<FEEDBACK>>>\n${note}\n<<<END_FEEDBACK>>>\nIf you’d like to change anything, just tell me — otherwise press the top of the lamp to print it.`);
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
function previewReply(transcript, assistant) {
  const m = assistant.match(FEEDBACK_RE);
  return { transcript, assistant, text: m ? assistant.replace(m[0], m[1].trim()) : assistant, feedback: m ? m[1].trim() : null, audio: null };
}

/* -- when live can't run: say so, then play the recorded sample -- */
const FALLBACK_MSG = {
  paused: 'The live demo is paused right now.',
  quota: 'The live demo has reached its limit for this month.',
  rate_limited: 'Too many tries in a short time.',
  daily_limit: 'You’ve reached today’s limit for the live demo.',
  daily_total: 'The live demo is busy today. Try again tomorrow.',
};
let sample = null;
async function startFallback(code) {
  stopRecording(false); stopVoice();
  sampleNote = (FALLBACK_MSG[code] || 'The live demo isn’t reachable right now.') + ' Here’s a recorded sample session instead.';
  sampleMode = true; phase = 'turn'; feedback = null; changesUsed = 0; history = [];
  lampText = 'Sorry, something went wrong on my side.'; lastUi = ''; ui(); drawScreen();
}
async function playSample() {
  if (!sample) sample = await fetch('sample/session.json').then(r => r.json()).catch(() => null);
  if (!sample) { toast('The sample couldn’t load'); return; }
  samplePlaying = true; sampleNote = ''; phase = 'turn'; lampText = FIRST_Q; feedback = null; lastUi = ''; ui(); drawScreen();
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const alive = () => state === 'lamp' && sampleMode;
  await wait(1200);
  for (let i = 0; i < sample.turns.length && alive(); i++) {
    const t = sample.turns[i];
    const box = $('#answer'); box.value = '';
    const t0 = performance.now();     // typed out by the clock, about 45 characters a second
    while (box.value.length < t.user.length) { if (!alive()) return; box.value = t.user.slice(0, Math.ceil((performance.now() - t0) / 22)); await wait(40); }
    await wait(700); if (!alive()) return;
    phase = 'thinking'; box.value = ''; lastUi = ''; ui(); drawScreen();
    await wait(1400); if (!alive()) return;
    const m = t.ai.match(FEEDBACK_RE);
    if (m) feedback = m[1].trim();
    lampText = m ? t.ai.replace(m[0], m[1].trim()) : t.ai; phase = 'turn'; lastUi = ''; ui(); drawScreen();
    const clip = t.audio ? await fetch('sample/' + t.audio).then(r => r.ok ? r.arrayBuffer() : null).then(b => b && ac && ac.decodeAudioData(b)).catch(() => null) : null;
    if (clip) await new Promise(r => playBuffer(clip, r));
    else await wait(Math.min(9000, 1500 + lampText.length * 45));
  }
  if (alive()) { await wait(1200); if (alive()) printNow(); }
  samplePlaying = false;
}

/* -- the top of the lamp -- */
let pressAnim = null;
function press() {
  if (state !== 'lamp' || pressAnim) return;
  if (phase === 'thinking' || phase === 'printing') return;
  ensureAudio();
  sound('click'); pressAnim = performance.now();
  if (phase === 'hello') {
    phase = 'reflect'; lastUi = ''; ui(); drawScreen();
    playBuffer('reflection', () => startMusic());          // the music starts when the line ends, as on the device
    return;
  }
  if (phase === 'reflect') {
    stopVoice();
    fadeOutMusic(() => {
      phase = 'turn'; lampText = FIRST_Q; lastUi = ''; ui(); drawScreen();
      if (sampleMode) return;
      playBuffer('first'); focusAnswer();
    });
    return;
  }
  if (phase !== 'turn') return;
  if (sampleMode) return;
  if (aiSpeaking) { stopVoice(); return; }                // pressing while the lamp talks just cuts it short
  if (recording) { stopRecording(true); return; }
  const typed = $('#answer').value.trim();
  if (typed && !(feedback && changesLeft() <= 0)) { sendTurn({ text: typed }); return; }
  if (feedback) { printNow(); return; }
  startRecording();
}
function printNow() {
  if (state !== 'lamp' || !feedback && !sampleMode) return;
  stopRecording(false); stopVoice(); releaseMic();
  phase = 'printing'; lastUi = ''; ui(); drawScreen();
  setTimeout(() => { if (phase === 'printing') goToPrinter(); }, 1600);
}
function lampFrame(now) {
  const L = world.lamp; let dip = 0, down = 0;
  if (pressAnim) {
    const t = (now - pressAnim) / 1000;
    down = t < 0.08 ? t / 0.08 : 1 - smooth(seg(t, 0.08, 0.32));
    dip = t < 0.1 ? t / 0.1 : 1 - smooth(seg(t, 0.15, 0.6));
    if (t > 0.6) pressAnim = null;
  }
  let breathe = 1;
  if (phase === 'reflect' && state === 'lamp') breathe = 0.7 + 0.3 * (0.5 + 0.5 * Math.sin(now / 1000 * Math.PI * 2 / 5));
  if (phase === 'thinking' || phase === 'printing') breathe = 0.85 + 0.15 * Math.sin(now / 160);
  if (recording) breathe = 0.9 + 0.1 * Math.sin(now / 300);
  L.topGroup.position.y = -0.004 * down;
  L.light.intensity = L.baseLight * breathe * (1 - 0.6 * dip);
  L.frosted.emissiveIntensity = L.baseEmissive * breathe * (1 - 0.6 * dip);
  if (phase === 'thinking' || phase === 'printing' || recording) {
    if (!lampFrame.t || now - lampFrame.t > 380) { lampFrame.t = now; drawScreen(now); }
    if (recording) { const s = Math.floor((now - recStart) / 1000); if (s !== lampFrame.s) { lampFrame.s = s; lastUi = ''; ui(); } }
  }
}
// leaving the lamp (scrolling back) stops every sound and any recording; coming back picks up the music again
let wasAtLamp = false;
function sessionTick() {
  const at = state === 'lamp';
  if (at === wasAtLamp) return;
  wasAtLamp = at;
  if (!at) { stopRecording(false); stopAllAudio(); }
  else if (phase === 'reflect') startMusic();
}
function resetSession() {
  stopRecording(false); stopAllAudio(); releaseMic();
  phase = 'hello'; lampText = ''; history = []; feedback = null; changesUsed = 0; micNote = '';
  sampleMode = QS.get('sample') === '1'; sampleNote = ''; samplePlaying = false;
  $('#answer').value = '';
  drawScreen();
}

/* ---------- the printed note (layout from Print_file_Updated.pdf) ---------- */
const ART = ['butterfly', 'brick', 'sunflower'].map(n => { const im = new Image(); im.src = `art/${n}.png`; return im; });
let artIdx = -1;
const EXAMPLE = 'When you suggested I focus on voice interaction for my project, I felt frustrated because it’s not aligned with my goals for a more interactive and physical approach. I’d like it if you could understand our individual goals and support us in that direction.';
const lc = s => s.charAt(0).toLowerCase() + s.slice(1);
const trimDot = s => s.replace(/[.\s]+$/, '');
function noteText() { return feedback || EXAMPLE; }
function hashOf(t) { let h = 2166136261; for (const ch of t) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
let lastNote = null;
function drawPaper(cv, text, kFixed, opt = {}) {
  const S = opt.scale || 1, light = opt.print || DAY;
  const g = cv.getContext('2d'), W = cv.width / S, H = cv.height / S;
  g.setTransform(S, 0, 0, S, 0, 0);
  // in dark mode the sheet sits in a dim room: warmer and less bright, so it doesn't glare
  g.fillStyle = light ? '#FBFBF8' : '#D9D5CB'; g.fillRect(0, 0, W, H);
  // fold line
  g.strokeStyle = light ? '#C9C9C9' : '#AFAAA0'; g.lineWidth = 2; g.setLineDash([10, 8]);
  g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke(); g.setLineDash([]);
  // the art: one of three prints, never the same twice in a row
  let k = kFixed;
  if (k == null) { k = Math.floor(Math.random() * ART.length); if (k === artIdx) k = (k + 1) % ART.length; artIdx = k; }
  if (!opt.print) lastNote = { text, k };
  const im = ART[k];
  if (im.complete && im.naturalWidth) {
    const bw = W / 2 - 170, bh = H - 300, sc = Math.min(bw / im.naturalWidth, bh / im.naturalHeight);
    const w = im.naturalWidth * sc, h = im.naturalHeight * sc;
    g.save(); g.globalCompositeOperation = 'multiply'; g.drawImage(im, W / 4 - w / 2, H / 2 - h / 2, w, h); g.restore();
  } else if (!opt.print) im.addEventListener('load', () => { if (lastNote && lastNote.k === k) { drawPaper(cv, text, k); if (world) world.printOut.tex.needsUpdate = true; } }, { once: true });
  // the note
  g.fillStyle = '#111'; g.textBaseline = 'alphabetic';
  let fs = 25;
  for (; fs > 14; fs--) { g.font = `400 ${fs}px 'Roboto Mono', monospace`; if (150 + measureWrap(g, text, W / 2 - 130, fs * 1.28) < H - 70) break; }
  wrap(g, text, W / 2 + 78, 150, W / 2 - 130, fs * 1.28);
  g.setTransform(1, 0, 0, 1, 0, 0);
}
let paperAnim = null;
function goToPrinter() {
  if (state !== 'lamp') return;
  doorStays = true;
  drawPaper(world.printOut.canvas, noteText()); world.printOut.tex.needsUpdate = true;
  state = 'toPrinter'; ui(); sound('door');
  const pts = [cam.pos.clone(), SEATED.pos.clone(), V(XD, 1.45, 0.45), V(XD, 1.5, -1.6), V(XD - 0.2, 1.5, -3.2), corridorPose(0.5).pos, V(RACK_X + 0.3, 1.5, -2.6), PRINTER.pos];
  const lks = [cam.look.clone(), V(XD, 1.15, 0.6), V(XD, 1.25, -2), V(XD + 1, 1.3, -4), V(XD + 3, 1.3, -3), V(RACK_X - 0.5, 1.2, -1), V(RACK_X, 1.15, -0.5), PRINTER.look];
  const P = curve(pts), L = curve(lks);
  play(7200, k => { const e = ease(k); cam.pos.copy(P.getPoint(e)); cam.look.copy(L.getPoint(e)); }, () => {
    printCfg = soundOn && printBuf[printSpeed] ? PRINT_SPEEDS[printSpeed] : SYNTH_PRINT;
    state = 'printer'; ui(); sound('print');
    paperAnim = performance.now();
  });
}
// the sheet feeds out of the printer, then lifts up to face you, then the full-size view fades in over it
const qFlip = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI);
const _q0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion(), _e = new THREE.Euler(), _f = new THREE.Vector3();
function paperFrame(now) {
  const m = world.printOut.mesh;
  if (state !== 'printer' && state !== 'paper') { m.visible = false; return; }
  m.visible = true;
  const t = window.__paperT != null ? window.__paperT : paperAnim ? (now - paperAnim) / 1000 : 99; // __paperT: test hook
  const slot = world.printOut.slot;
  // A: feed out at a steady printer pace while it prints, then the last push as it ejects
  const C = printCfg;
  const feed = t < C.eject ? 0.8 * (0.85 * seg(t, C.start, C.eject) + 0.15 * smooth(seg(t, C.start, C.eject))) : 0.8 + 0.2 * smooth(seg(t, C.eject, C.end));
  m.visible = t >= C.start;                               // nothing shows until printing starts
  const trayPos = V(slot.x, slot.y - 0.012 * feed, slot.z + 0.11 - 0.34 * feed); // from inside the body to fully out
  _e.set(-Math.PI / 2 - 0.3 * (1 - feed) + 0.12, 0, 0); _q0.setFromEuler(_e);
  // B: lift towards the camera until it matches the size of the full view
  const L0 = C.end + 0.3, b = ease(seg(t, L0, L0 + 1.6));
  camera.getWorldDirection(_f);
  const imgW = Math.min(920, innerWidth * 0.92, (innerHeight - 150) * 1.413);
  const d = 0.297 * innerWidth / (imgW * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
  const target = camera.position.clone().add(_f.multiplyScalar(d)).add(V(0, 0.004, 0));
  _q1.copy(camera.quaternion).multiply(qFlip);
  m.position.lerpVectors(trayPos, target, b);
  m.position.y += Math.sin(b * Math.PI) * 0.05;          // a small arc as it's picked up
  m.quaternion.slerpQuaternions(_q0, _q1, b);
  $('#panel').classList.toggle('lifting', t > L0 - 0.1 && t < 99);
  if (paperAnim && t >= L0 + 1.65 && window.__paperT == null) { paperAnim = null; showPaper(); }
}
function showPaper() {
  $('#panel').classList.remove('lifting');
  $('#paper-img').src = world.printOut.canvas.toDataURL('image/png');
  $('#paper').classList.add('show'); state = 'paper'; ui();
}
// one JPEG on an A4 landscape page, written by hand so there's no PDF library to load
function pdfFromJpeg(bytes, w, h) {
  const PW = 841.89, PH = 595.28, enc = new TextEncoder(), parts = [], offs = [];
  let len = 0; const push = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n, body) => { offs[n] = len; push(`${n} 0 obj\n${body}\nendobj\n`); };
  push('%PDF-1.4\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im0 5 0 R >> >> /Contents 4 0 R >>`);
  const cs = `q ${PW} 0 0 ${PH} 0 0 cm /Im0 Do Q`;
  obj(4, `<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`);
  offs[5] = len;
  push(`5 0 obj\n<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n`);
  push(bytes); push('\nendstream\nendobj\n');
  const xref = len;
  push(`xref\n0 6\n0000000000 65535 f \n${[1, 2, 3, 4, 5].map(n => String(offs[n]).padStart(10, '0') + ' 00000 n \n').join('')}`);
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
function downloadNote() {
  if (!lastNote) return;
  // A4 landscape at 300 dpi (2480 x 1754), always on white paper
  const cv = document.createElement('canvas'); cv.width = 2480; cv.height = 1754;
  drawPaper(cv, lastNote.text, lastNote.k, { scale: 2480 / 1300, print: true });
  cv.toBlob(b => b.arrayBuffer().then(buf => {
    const url = URL.createObjectURL(pdfFromJpeg(new Uint8Array(buf), cv.width, cv.height));
    const link = Object.assign(document.createElement('a'), { href: url, download: 'giftback-note.pdf' });
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }), 'image/jpeg', 0.92);
}
function hideCard() { $('#paper').classList.remove('show'); }
function walkAgain() {
  hideCard(); resetSession();
  doorStays = false; world.door.rotation.y = 0; world.printOut.mesh.visible = false;
  world.laptop.group.visible = false; world.laptop.pivot.rotation.z = Math.PI / 2; world.laptop.tapped = false; laptopAt = null;
  p = pTarget = 0; story = storyTarget = 0; yaw = yawTarget = 0;
  state = 'corridor'; lastUi = ''; ui();
}

/* ---------- sound ---------- */
let ac = null, soundOn = true;
// the real click of the lamp's top (press + release), recorded from the device
const clickBytes = fetch('click.mp3').then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
let clickBuf = null, clickLoading = false;
// the real printer, recorded: warm-up, the silent pause cut out, sped up 1.5× (pitch kept)
const PRINT_SPEEDS = {
  '1.5': { file: 'print-1.5.mp3', start: 1.03, eject: 13.8, end: 14.9 }
};
const SYNTH_PRINT = { start: 0.3, eject: 2.3, end: 2.7 };
const printSpeed = '1.5';
let printCfg = SYNTH_PRINT;
const printBytes = Object.fromEntries(Object.entries(PRINT_SPEEDS).map(([k, v]) => [k, fetch(v.file).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)]));
const printBuf = {};
function loadClick() {
  if (clickBuf || clickLoading || !ac) return;
  clickLoading = true;
  for (const k in printBytes) printBytes[k].then(b => b && ac.decodeAudioData(b.slice(0))).then(buf => { if (buf) printBuf[k] = buf; }).catch(() => {});
  clickBytes.then(b => b && ac.decodeAudioData(b.slice(0))).then(buf => { clickBuf = buf || null; }).catch(() => {});
}
function sound(kind) {
  if (!soundOn) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    loadClick(); loadSessionAudio();
    const t = ac.currentTime, out = ac.createGain(); out.connect(ac.destination);
    if (kind === 'print' && printBuf[printSpeed]) {
      const src = ac.createBufferSource(); src.buffer = printBuf[printSpeed]; out.gain.value = 0.85; src.connect(out); src.start(t);
      return;
    }
    if (kind === 'click' && clickBuf) {
      const src = ac.createBufferSource(); src.buffer = clickBuf; out.gain.value = 0.9; src.connect(out); src.start(t);
      return;
    }
    if (kind === 'click') {
      const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * 0.03, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2800; f.Q.value = 1.5;
      n.buffer = b; n.connect(f); f.connect(out); out.gain.value = 0.5; n.start(t);
      const o = ac.createOscillator(), og = ac.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.08);
      og.gain.setValueAtTime(0.35, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.1); o.connect(og); og.connect(ac.destination); o.start(t); o.stop(t + 0.12);
    } else if (kind === 'door') {
      const o = ac.createOscillator(); o.frequency.setValueAtTime(90, t);
      out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(0.06, t + 0.3); out.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      o.connect(out); o.start(t); o.stop(t + 1.3);
    } else if (kind === 'print') {
      // motor hum, paper feed, print-head passes with stepper chatter, eject
      const dur = 2.9, nb = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), nd = nb.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      const motor = ac.createOscillator(); motor.type = 'sawtooth'; motor.frequency.value = 58;
      const mlp = ac.createBiquadFilter(); mlp.type = 'lowpass'; mlp.frequency.value = 260;
      const mg = ac.createGain(); mg.gain.setValueAtTime(0.0001, t); mg.gain.exponentialRampToValueAtTime(0.07, t + 0.25); mg.gain.setValueAtTime(0.07, t + dur - 0.35); mg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      motor.connect(mlp); mlp.connect(mg); mg.connect(ac.destination); motor.start(t); motor.stop(t + dur);
      const feed = ac.createBufferSource(); feed.buffer = nb;
      const fbp = ac.createBiquadFilter(); fbp.type = 'bandpass'; fbp.frequency.value = 900; fbp.Q.value = 0.8;
      const fg = ac.createGain(); fg.gain.setValueAtTime(0.0001, t); fg.gain.exponentialRampToValueAtTime(0.05, t + 0.3); fg.gain.setValueAtTime(0.05, t + dur - 0.4); fg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      feed.connect(fbp); fbp.connect(fg); fg.connect(ac.destination); feed.start(t);
      for (let k = 0; k < 5; k++) {
        const t0 = t + 0.35 + k * 0.44, pass = ac.createBufferSource(); pass.buffer = nb;
        const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3;
        bp.frequency.setValueAtTime(k % 2 ? 4200 : 2600, t0); bp.frequency.linearRampToValueAtTime(k % 2 ? 2600 : 4200, t0 + 0.32);
        const pg = ac.createGain(); pg.gain.setValueAtTime(0.0001, t0); pg.gain.linearRampToValueAtTime(0.12, t0 + 0.04); pg.gain.setValueAtTime(0.12, t0 + 0.28); pg.gain.linearRampToValueAtTime(0.0001, t0 + 0.34);
        const chat = ac.createGain(); chat.gain.value = 0.5;
        const lfo = ac.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 38; const lg = ac.createGain(); lg.gain.value = 0.5;
        lfo.connect(lg); lg.connect(chat.gain); lfo.start(t0); lfo.stop(t0 + 0.36);
        pass.connect(bp); bp.connect(pg); pg.connect(chat); chat.connect(ac.destination); pass.start(t0, Math.random() * 1.5, 0.36);
      }
      const ej = ac.createOscillator(), eg = ac.createGain(); ej.frequency.setValueAtTime(120, t + dur - 0.3); ej.frequency.exponentialRampToValueAtTime(50, t + dur - 0.15);
      eg.gain.setValueAtTime(0.0001, t + dur - 0.3); eg.gain.exponentialRampToValueAtTime(0.25, t + dur - 0.28); eg.gain.exponentialRampToValueAtTime(0.0001, t + dur - 0.12);
      ej.connect(eg); eg.connect(ac.destination); ej.start(t + dur - 0.3); ej.stop(t + dur);
    } else if (kind === 'tap') {
      const o = ac.createOscillator(), og = ac.createGain(); o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.06);
      og.gain.setValueAtTime(0.2, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.09); o.connect(og); og.connect(ac.destination); o.start(t); o.stop(t + 0.1);
    } else if (kind === 'tick') {
      const o = ac.createOscillator(), og = ac.createGain(); o.frequency.value = 520; og.gain.setValueAtTime(0.04, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); o.connect(og); og.connect(ac.destination); o.start(t); o.stop(t + 0.06);
    }
  } catch (e) {}
}

/* ---------- the text card ---------- */
const MODE_HINT = {
  scroll: 'Scroll, drag or use ← → to walk',
  stops: 'Scroll once, or use ← →, to jump to the next stop',
  story: 'Keep scrolling: walk, step in, sit, lean in',
  click: 'Click the floor to walk there · drag to look around'
};
function nearestStop() { let best = 0; STOPS.forEach((s, i) => { if (Math.abs(s.p - p) < Math.abs(STOPS[best].p - p)) best = i; }); return best; }
let lastUi = '';
function ui() {
  let kicker = '', title = '', cta = '', hint = '', back = '';
  if (state === 'corridor' && !(MODE === 'story' && story > 0.5)) {
    const s = nearestStop();
    if (s === 0) { kicker = 'Your meeting starts in 10 minutes'; title = 'Find an open booth'; hint = 'Green light means it’s free'; }
    else if (s === 3) { kicker = 'Booth 3 · this one’s open'; title = 'Something on the desk…'; cta = MODE === 'story' ? '' : 'Let’s go in →'; hint = MODE === 'story' ? 'Keep scrolling to step in' : MODE === 'click' ? 'Click the booth to step in' : 'Click the booth, or press space'; }
    else { kicker = STOPS[s].name + ' · occupied'; title = 'Someone’s in here'; hint = 'Keep looking, there’s an open one further along'; }
  } else if (state === 'corridor' && MODE === 'story') {
    const lab = storyPose(story).label;
    kicker = lab === 'enter' ? 'Booth 3' : 'What’s this?'; title = lab === 'lean' ? 'Lean in' : lab === 'seated' ? 'Take a seat' : 'Step inside';
    hint = 'Keep scrolling'; back = '';
  } else if (state === 'entering' || state === 'leaving') { kicker = state === 'entering' ? 'Stepping in' : 'Stepping out'; title = 'Booth 3'; }
  else if (state === 'seated') { kicker = 'What’s this?'; title = 'Lean in'; cta = 'Look closer →'; hint = 'Click the lamp'; back = 'Step out'; }
  else if (state === 'lamp') {
    hint = '';
    back = phase === 'printing' || phase === 'thinking' ? '' : MODE === 'story' ? 'Scroll back' : 'Sit back';
  }
  else if (state === 'toPrinter') { kicker = 'Back down the corridor'; title = 'To the printer'; }
  else if (state === 'printer') { kicker = 'Printing'; title = 'Your note'; }
  const showDots = MODE === 'stops' && state === 'corridor';
  const key = [MODE, state, kicker, title, cta, hint, back, phase, showDots ? nearestStop() : ''].join('|');
  if (key === lastUi) return; lastUi = key;
  $('#kicker').textContent = kicker; $('#title').textContent = title; $('#title').hidden = !title; $('#kicker').hidden = !kicker;
  $('#cta').textContent = cta; $('#cta').hidden = !cta;
  $('#hint').textContent = state === 'corridor' && MODE !== 'story' ? (hint ? hint + ' · ' : '') + MODE_HINT[MODE] : (MODE === 'story' && state === 'corridor' ? MODE_HINT.story : hint);
  $('#back').textContent = back ? '← ' + back : ''; $('#back').hidden = !back;
  $('#dots').hidden = !showDots;
  if (showDots) [...$('#dots').children].forEach((d, i) => d.classList.toggle('on', i === nearestStop()));
  $('#panel').classList.toggle('compact', state === 'lamp');
  $('#panel').hidden = state === 'paper';
  askCard();
  document.body.dataset.step = phase;
  document.body.dataset.state = state;
}
STOPS.forEach((s, i) => { const b = document.createElement('button'); b.textContent = s.name; b.onclick = () => goStop(i); $('#dots').appendChild(b); });
function goStop(i) { i = clamp(i, 0, STOPS.length - 1); if (STOPS[i].p !== pTarget) sound('tick'); pTarget = STOPS[i].p; }

// the side card: instructions, the answer box, and one button that does what the top of the lamp does
function askCard() {
  const on = state === 'lamp' && phase !== 'printing';
  $('#ask').classList.toggle('show', on);
  sessionTick();
  if (!on) return;
  const typed = $('#answer').value.trim();
  let k = '', s = '', btn = 'Press the top', box = false, hintTxt = 'or press space';
  if (sampleMode) {
    k = 'Recorded sample';
    if (phase === 'hello' || phase === 'reflect') { s = phase === 'hello' ? 'Read the lamp. When you\u2019re ready, press the top to begin.' : 'Take a breath. Press the top when you\u2019re ready.'; }
    else if (!samplePlaying) { s = sampleNote || 'This is a recorded session with invented people, so you can see how a conversation goes.'; btn = 'Play the sample'; hintTxt = ''; }
    else { s = 'Playing a recorded sample session.'; box = true; btn = 'Skip to the note'; hintTxt = ''; }
  } else if (phase === 'hello') { k = 'Getting started'; s = 'Read the lamp. When you\u2019re ready, press the top to begin.'; }
  else if (phase === 'reflect') { k = 'Before you begin'; s = 'Take a moment. Press the top when you\u2019re ready for the first question.'; }
  else if (phase === 'thinking') { k = 'Thinking'; s = 'The lamp is writing its reply\u2026'; btn = ''; hintTxt = ''; }
  else if (feedback) {
    const left = changesLeft();
    k = left > 0 ? `Your feedback \u00b7 ${left} change${left === 1 ? '' : 's'} left` : 'Your feedback';
    s = left > 0 ? 'Happy with it? Press the top to print. To change something, say it or type it here.' : 'Press the top to print your note.';
    box = left > 0;
    btn = aiSpeaking ? 'Skip' : recording ? 'Stop and send' : typed && left > 0 ? 'Send change' : 'Print it';
    hintTxt = left > 0 ? 'Enter sends \u00b7 the button is the top of the lamp' : 'or press space';
  } else {
    k = 'Your answer';
    s = 'Answer out loud or type it here. Please say \u201cmy colleague\u201d instead of real names.';
    box = true;
    btn = aiSpeaking ? 'Skip' : recording ? 'Stop and send' : typed ? 'Send' : 'Start speaking';
    hintTxt = 'Enter sends \u00b7 the button is the top of the lamp';
  }
  if (recording) { box = false; const sec = Math.floor((performance.now() - recStart) / 1000); s = `Listening \u00b7 ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}. Press again when you\u2019re done.`; }
  $('#askq-t').textContent = k; $('#askq-s').textContent = s;
  $('#ask').classList.toggle('noq', !box);
  $('#answer').readOnly = sampleMode;
  $('#answer').placeholder = feedback ? 'Make it a bit softer\u2026' : 'Type your answer\u2026';
  $('#pressbtn').textContent = btn; $('#pressbtn').hidden = !btn;
  $('#pressbtn').classList.toggle('rec', recording);
  $('#mic').hidden = true;
  $('#micnote').textContent = micNote;
  if (micStream && micAccess !== 'granted') micAccess = 'granted';
  if (/blocked/.test(micNote)) micAccess = 'denied';
  showMic();
  $('#askhint').textContent = hintTxt;
  $('#samplenote').hidden = true;
}

/* ---------- modes ---------- */
function setMode(m) {
  MODE = m; hideCard();
  document.querySelectorAll('#modes button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
  tween = null; world.door.rotation.y = 0;
  state = 'corridor'; yaw = yawTarget = 0;
  if (m === 'story') { story = storyTarget = 0; }
  if (m === 'stops') pTarget = STOPS[nearestStop()].p;
  lastUi = ''; ui();
  $('#modeinfo').textContent = { scroll: 'Scroll: a continuous walk along a rail', stops: 'Stops: jump between fixed places', story: 'Story: one scroll from the corridor to the lamp', click: 'Click to walk: point at the floor, drag to look' }[m];
  $('#modeinfo').classList.add('show'); clearTimeout(setMode.t); setMode.t = setTimeout(() => $('#modeinfo').classList.remove('show'), 2600);
}
document.querySelectorAll('#modes button').forEach(b => b.onclick = () => setMode(b.dataset.m));

/* ---------- input ---------- */
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
function pick(e, objs) {
  const r = renderer.domElement.getBoundingClientRect();
  mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(mouse, camera);
  return ray.intersectObjects(objs, false)[0];
}
let drag = null, wheelAcc = 0, wheelLock = 0;
renderer.domElement.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, p: pTarget, s: storyTarget, yaw: yawTarget, moved: false }; });
addEventListener('pointermove', e => {
  if (drag) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 5) drag.moved = true;
    if (state === 'corridor' && drag.moved) {
      if (MODE === 'scroll') pTarget = clamp(drag.p - dx / innerWidth * 1.2);
      else if (MODE === 'story') storyTarget = clamp(drag.s - (dx + dy) / innerWidth * 0.6);
      else if (MODE === 'click') yawTarget = clamp(drag.yaw + dx / innerWidth * 3, -1.4, 1.4);
    }
  }
  let pointer = false;
  ring.visible = false;
  if (state === 'corridor' && !(MODE === 'story' && story > 0.5)) {
    const h = pick(e, world.hits);
    pointer = !!h;
    if (MODE === 'click' && !drag) {
      const f = pick(e, [floorHit]);
      if (f && !h) { ring.visible = true; ring.position.set(clamp(f.point.x, X_END - 0.3, X_START - 0.3), 0.01, clamp(f.point.z, -5, -0.6)); pointer = true; }
    }
  } else if (state === 'seated' || state === 'lamp') pointer = !!pick(e, [world.lamp.hit]);
  renderer.domElement.style.cursor = pointer ? 'pointer' : (state === 'corridor' && MODE !== 'click' ? 'grab' : 'default');
});
addEventListener('pointerup', e => {
  const d = drag; drag = null;
  if (!d || d.moved || e.target !== renderer.domElement) return;
  if (state === 'corridor') {
    if (MODE === 'story') return;
    const h = pick(e, world.hits);
    if (h) {
      const b = h.object.userData.booth;
      if (b === LIT) { enterBooth(); return; }
      if (b > LIT) { pTarget = pOf(cxOf(b) + 0.3); toast('Someone’s in there. Keep looking.'); return; }
      toast('That one’s taken too.'); return;
    }
    if (MODE === 'click') { const f = pick(e, [floorHit]); if (f) { pTarget = pOf(f.point.x + 0.3); sound('tick'); } }
  } else if (state === 'seated') { if (pick(e, [world.lamp.hit])) leanIn(); }
  else if (state === 'lamp') { if (pick(e, [world.lamp.hit])) press(); }
});
addEventListener('wheel', e => {
  if (pauses.has('user')) return;
  if (e.target.closest && e.target.closest('#ask')) return;
  const d = e.deltaY + e.deltaX;
  if (MODE === 'story') {
    if (state === 'lamp') { if (d < -4) leanOut(); return; }
    if (state === 'corridor') storyTarget = clamp(storyTarget + d * 0.0005);
    return;
  }
  if (state !== 'corridor') return;
  if (MODE === 'scroll') pTarget = clamp(pTarget + d * 0.0006);
  else if (MODE === 'stops') {
    const now = performance.now(); wheelAcc += d;
    if (now > wheelLock && Math.abs(wheelAcc) > 40) { goStop(nearestStop() + Math.sign(wheelAcc)); wheelAcc = 0; wheelLock = now + 700; }
    if (now < wheelLock) wheelAcc = 0;
  } else if (MODE === 'click') yawTarget = clamp(yawTarget + d * 0.002, -1.4, 1.4);
}, { passive: true });
addEventListener('keydown', e => {
  if (pauses.has('user')) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setPaused('user', false); } return; }
  if (state === 'lamp' && phase === 'turn' && !sampleMode && !recording && document.activeElement !== $('#answer') && e.key.length === 1 && e.key !== ' ' && !e.metaKey && !e.ctrlKey) $('#answer').focus({ preventScroll: true });
  const typing = document.activeElement === $('#answer');
  if (e.key === 'Enter' && typing && !e.shiftKey) { e.preventDefault(); press(); return; }
  if (typing) return;
  const fwd = e.key === 'ArrowRight' || e.key === 'ArrowDown', bwd = e.key === 'ArrowLeft' || e.key === 'ArrowUp';
  if (state === 'corridor' && (fwd || bwd)) {
    e.preventDefault();
    if (MODE === 'stops') goStop(nearestStop() + (fwd ? 1 : -1));
    else if (MODE === 'story') storyTarget = clamp(storyTarget + (fwd ? 0.06 : -0.06));
    else pTarget = clamp(pTarget + (fwd ? 0.1 : -0.1));
  }
  if (e.key === ' ') { e.preventDefault(); if (state === 'lamp') press(); else if (state === 'seated') leanIn(); else if (state === 'corridor' && MODE !== 'story') enterBooth(); }
  if (e.key === 'Escape') { if (state === 'lamp') leanOut(); else if (state === 'seated') leaveBooth(); }
  if (e.key.toLowerCase() === 't') setTheme(!DAY);
});
$('#cta').onclick = () => { if (state === 'corridor') enterBooth(); else if (state === 'seated') leanIn(); };
$('#back').onclick = () => { if (state === 'lamp') leanOut(); else if (state === 'seated') leaveBooth(); };
$('#pressbtn').onclick = () => {
  if (sampleMode && phase === 'turn') {
    if (!samplePlaying) playSample();
    else if (sample) { const last = sample.turns[sample.turns.length - 1].ai.match(FEEDBACK_RE); feedback = last ? last[1].trim() : feedback; samplePlaying = false; printNow(); }
    return;
  }
  press();
};
$('#download').onclick = () => downloadNote();
$('#answer').addEventListener('input', () => { lastUi = ''; ui(); });
document.querySelectorAll('#layouts button').forEach(b => b.onclick = () => setLayout(b.dataset.l));
/* ---------- the icon buttons (2026-11-25): pause, microphone access, sound, theme, close ---------- */
// each shows the state things are in now; the label says what a click does
const ICON = {
  soundOn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6"/><path d="M18 6.5a7.8 7.8 0 0 1 0 11"/></svg>',
  soundOff: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>',
  mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5M9 20.5h6"/></svg>',
  micOff: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5M9 20.5h6M4 4l16 16"/></svg>',
  sun: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></svg>',
  moon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5.5v13M15 5.5v13"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5l11 6.5-11 6.5z"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
};
function iconButton(sel, svg, label) { const b = $(sel); b.innerHTML = svg; b.setAttribute('aria-label', label); b.title = label; }
function showSound() { iconButton('#sound', soundOn ? ICON.soundOn : ICON.soundOff, soundOn ? 'Sound is on. Turn it off' : 'Sound is off. Turn it on'); $('#sound').setAttribute('aria-pressed', String(soundOn)); }
function showTheme() { iconButton('#theme', DAY ? ICON.sun : ICON.moon, DAY ? 'Light theme. Switch to dark' : 'Dark theme. Switch to light'); }

// theme: on the case study the button switches the whole page, which then sets the scene's theme
// (the page watches its own theme and calls __gb.setTheme), so the page and the scene always match
$('#theme').onclick = () => {
  if (EMBED_THEME) {
    try { const t = parent.document.getElementById('theme-toggle'); if (t) { t.click(); return; } } catch (e) {}
  }
  setTheme(!DAY);
};

// microphone access: not asked yet, allowed, or blocked; a click asks
let micAccess = 'prompt', micShown = '';
function showMic() {
  const live = !!micStream;
  // ui() runs often; only touch the button when something changed
  const key = micAccess + live + recording;
  if (key === micShown) return;
  micShown = key;
  const label = micAccess === 'denied' ? 'Microphone blocked. Allow it in the browser’s address bar, or type your answers'
    : micAccess === 'granted' ? (live ? 'Microphone allowed and listening' : 'Microphone allowed')
    : 'Allow the microphone, to talk instead of typing';
  iconButton('#mictool', micAccess === 'denied' ? ICON.micOff : ICON.mic, label);
  $('#mictool').classList.toggle('denied', micAccess === 'denied');
  $('#mictool').classList.toggle('live', recording);
}
async function askMic() {
  if (!navigator.mediaDevices) { toast('This browser can’t record here, so type your answers'); return; }
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: true });
    // only asking: let go of it until a turn needs it
    if (!recording) s.getTracks().forEach(t => t.stop());
    micAccess = 'granted'; toast('Microphone allowed');
  } catch (e) { micAccess = 'denied'; toast('The microphone is blocked. Allow it in the address bar, or type your answers'); }
  showMic();
}
$('#mictool').onclick = () => { if (micAccess === 'granted') toast(recording ? 'Listening. Press the top again to send' : 'Microphone allowed. Press the top to talk'); else askMic(); };
try {
  navigator.permissions.query({ name: 'microphone' }).then(p => {
    micAccess = p.state; showMic();
    p.onchange = () => { micAccess = p.state; showMic(); };
  }).catch(() => {});
} catch (e) {}
showSound(); showMic();
$('#sound').onclick = () => { soundOn = !soundOn; showSound(); if (!soundOn) stopAllAudio(); else if (phase === 'reflect' && state === 'lamp') startMusic(); };
$('#again').onclick = () => walkAgain();
let toastT = 0;
function toast(msg) { $('#toast').textContent = msg; $('#toast').classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => $('#toast').classList.remove('show'), 2200); }
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); drawSoon(); });

/* ---------- loop (2026-11-25): 30 frames a second at most, and the GPU only draws a frame
   when something in it changed; standing still, reading the lamp or talking costs next to nothing ---------- */
const FRAME_MS = 1000 / 30;
let last = performance.now(), rafId = 0, started = false, lastSig = '', forceDraw = 2;
// a rebuilt world, a resize, a resume: draw the next couple of frames whatever the signature says
function drawSoon() {
  forceDraw = 2;
  // paused, the loop isn't running, so draw once now (a resize or a theme switch would leave it blank)
  if (pauses.size && started && composer) { camera.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true; composer.render(); }
}
// everything that moves or changes on screen, as one string; same string, same picture
const _sig = [];
function sceneSig() {
  const e = camera.matrixWorld.elements, L = world.lamp;
  _sig.length = 0;
  _sig.push(e[8], e[9], e[10], e[12], e[13], e[14], camera.fov, camera.view && camera.view.enabled ? camera.view.offsetX : 0,
    L.light.intensity, L.frosted.emissiveIntensity);
  return _sig.map(v => v.toFixed(5)).join() + L.tex.version + '/' + world.printOut.tex.version;
}
// the moving things that cast shadows; when this changes, the shadows are drawn again
function shadowSig() {
  const L = world.lamp, m = world.printOut.mesh, g = world.laptop.group;
  _sig.length = 0;
  _sig.push(L.topGroup.position.y, world.door.rotation.y, m.position.x, m.position.y, m.position.z, m.quaternion.x, m.quaternion.w,
    g.position.x, g.position.y, g.rotation.z, world.laptop.pivot.rotation.z);
  return _sig.map(v => v.toFixed(5)).join() + m.visible + g.visible;
}
let lastShadowSig = '';

/* quality (2026-11-25): Retina screens start at 2× for sharp lamp words. If this machine can't keep
   up (drawn frames come slower than ~22 a second), the picture steps down 2 → 1.5 → 1.25 → 1.
   It only steps down, never back up, so it can't flicker between sizes. */
const PR_MAX = Math.min(devicePixelRatio || 1, 2);
const PR_STEPS = [PR_MAX, ...[1.5, 1.25, 1].filter(v => v < PR_MAX)];
let prLevel = 0, lastDrawAt = 0, drewLast = false;
const drawGaps = [];
function setQuality(i) {
  prLevel = i;
  renderer.setPixelRatio(PR_STEPS[i]); renderer.setSize(innerWidth, innerHeight);
  composer.setPixelRatio(PR_STEPS[i]); composer.setSize(innerWidth, innerHeight);
  forceDraw = 2;
}
function judgeSpeed(now, drew) {
  // only the gap between two frames drawn back to back says how fast the GPU is
  if (drew && drewLast && now - lastDrawAt < 250) drawGaps.push(now - lastDrawAt);
  if (drew) lastDrawAt = now;
  drewLast = drew;
  if (drawGaps.length < 20) return;
  const avg = drawGaps.reduce((a, b) => a + b, 0) / drawGaps.length;
  drawGaps.length = 0;
  if (avg > 45 && prLevel < PR_STEPS.length - 1) setQuality(prLevel + 1);
}
function frame(now) {
  rafId = requestAnimationFrame(frame);
  if (now - last < FRAME_MS - 2) return; // displays run at 60 or 120; skip to every other (or fourth) one
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (tween) { const k = clamp((now - tween.t0) / tween.dur); tween.step(k); if (k >= 1) { const d = tween.done; tween = null; d && d(); } }
  if (state === 'corridor') {
    if (MODE === 'story') {
      story += (storyTarget - story) * (1 - Math.exp(-dt * 4));
      if (Math.abs(storyTarget - story) < 1e-4) story = storyTarget; // settle, so the frames can stop
      const sp = storyPose(story);
      cam.pos.copy(sp.pos); cam.look.copy(sp.look);
      p = ease(clamp(story / 0.5));
      if (story > 0.995 && storyTarget >= 1) { story = 1; state = 'lamp'; }
    } else {
      const rate = MODE === 'stops' ? 3 : MODE === 'click' ? 2.5 : 5;
      p += (pTarget - p) * (1 - Math.exp(-dt * rate));
      yaw += (yawTarget - yaw) * (1 - Math.exp(-dt * 6));
      const r = corridorPose(p, yaw);
      cam.pos.lerp(r.pos, 1 - Math.exp(-dt * 8)); cam.look.lerp(r.look, 1 - Math.exp(-dt * 8));
      if (afterArrive && p > 0.98) { const f = afterArrive; afterArrive = null; f(); }
    }
    ui();
  }
  camera.position.copy(cam.pos); // no idle sway: a still camera lets the GPU rest
  camera.lookAt(cam.look);
  const close = state === 'lamp' || state === 'leaning' || (MODE === 'story' && story > 0.82);
  camera.fov = close ? 42 : state === 'corridor' ? 54 : 50; camera.updateProjectionMatrix();
  viewShift += ((LAYOUT.startsWith('b') && (state === 'lamp' || state === 'leaning') && phase !== 'printing' ? 0.19 : 0) - viewShift) * 0.08;
  if (Math.abs(viewShift) > 0.0005) camera.setViewOffset(innerWidth, innerHeight, viewShift * innerWidth, 0, innerWidth, innerHeight);
  else if (camera.view && camera.view.enabled) camera.clearViewOffset();
  lampFrame(now);
  paperFrame(now);
  laptopFrame(now);
  camera.updateMatrixWorld();
  const sig = sceneSig(), shSig = shadowSig();
  const drew = sig !== lastSig || shSig !== lastShadowSig || forceDraw > 0;
  if (drew) {
    if (shSig !== lastShadowSig || forceDraw > 0) renderer.shadowMap.needsUpdate = true;
    composer.render(); lastSig = sig; lastShadowSig = shSig; if (forceDraw > 0) forceDraw--;
  }
  judgeSpeed(now, drew);
}

/* ---------- pause (2026-11-25): by the button, or by itself when nobody can see it ---------- */
// reasons: 'user' (the button), 'hidden' (another tab), 'away' (another app), 'offscreen' (scrolled past on the case study)
const pauses = new Set();
let pausedAt = 0, musicWasOn = false;
function setPaused(why, on) {
  const was = pauses.size > 0;
  if (on) pauses.add(why); else pauses.delete(why);
  const now = pauses.size > 0;
  showPause();
  if (now === was) return;
  if (now) {
    cancelAnimationFrame(rafId); rafId = 0; pausedAt = performance.now();
    // the sound waits too, so the printer's sound and the sheet stay together
    musicWasOn = !music.paused; music.pause();
    try { if (ac && ac.state === 'running') ac.suspend(); } catch (e) {}
  } else {
    const t = performance.now(), gap = t - pausedAt;
    // animations carry on from where they were: move their start times past the pause
    const shift = v => v < pausedAt ? v + gap : Math.max(v, t);
    if (tween) tween.t0 = shift(tween.t0);
    if (pressAnim) pressAnim = shift(pressAnim);
    if (paperAnim) paperAnim = shift(paperAnim);
    if (laptopAt) laptopAt = shift(laptopAt);
    try { if (ac && ac.state === 'suspended' && soundOn) ac.resume(); } catch (e) {}
    if (musicWasOn && soundOn) music.play().catch(() => {});
    last = t; forceDraw = 2; drewLast = false;
    if (started) rafId = requestAnimationFrame(frame);
  }
}
function showPause() {
  const user = pauses.has('user');
  iconButton('#pause', user ? ICON.play : ICON.pause, user ? 'Paused. Carry on' : 'Pause the scene');
  $('#paused').hidden = !user;
}
$('#pause').onclick = () => setPaused('user', !pauses.has('user'));
showPause();
$('#unpause').onclick = () => setPaused('user', false);
document.addEventListener('visibilitychange', () => setPaused('hidden', document.hidden));
// 'away': the browser window lost focus. On the case study, a click on the page outside the frame
// moves focus within the same window, so ask the top page whether the window as a whole still has it.
const topDoc = (() => { try { return parent.document; } catch (e) { return document; } })();
const checkAway = () => setTimeout(() => setPaused('away', !topDoc.hasFocus()), 0);
addEventListener('blur', checkAway); addEventListener('focus', checkAway);
if (topDoc !== document) { parent.addEventListener('blur', checkAway); parent.addEventListener('focus', checkAway); }
// 'offscreen': on the case study, watch the frame from the page around it
try {
  if (frameElement && parent.IntersectionObserver) new parent.IntersectionObserver(es => setPaused('offscreen', !es[es.length - 1].isIntersecting)).observe(frameElement);
} catch (e) {}
// close (on the case study only): the page takes the frame away, which frees the GPU and memory
if (EMBED_THEME) {
  $('#close').hidden = false;
  iconButton('#close', ICON.close, 'Close the experience');
  $('#close').onclick = () => { setPaused('user', true); parent.postMessage({ gb: 'close' }, location.origin); };
}

addEventListener('pointerdown', () => { if (soundOn && !ac && !pauses.size) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); loadClick(); loadSessionAudio(); } catch (e) {} } }, { once: true });

/* ---------- start ---------- */
(async () => {
  try { await Promise.race([Promise.all(['300','400','500','600'].map(w => document.fonts.load(w + " 40px 'Roboto Mono'"))), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
  setTheme(DAY);
  setMode('story'); // v2: story mode only
  $('#loading').classList.add('gone');
  started = true;
  if (!pauses.size) rafId = requestAnimationFrame(frame); else drawSoon();
  window.__gb = { showPaper, printerTest: () => { hideCard(); state = 'printer'; drawPaper(world.printOut.canvas, noteText()); world.printOut.tex.needsUpdate = true; cam.pos.copy(PRINTER.pos); cam.look.copy(PRINTER.look); ui(); }, goToPrinter, walkAgain, enterBooth, leanIn, press, leaveBooth, leanOut, setMode, setTheme, goStop,
    setP: v => { p = pTarget = v; }, quality: () => ({ pixelRatio: PR_STEPS[prLevel], steps: PR_STEPS }), world: () => world, setLayout, phase: () => phase, session: () => ({ phase, lampText, history, feedback, changesUsed, recording, aiSpeaking, sampleMode, samplePlaying }), sendTurn, playSample, startFallback, dbg: () => ({ pressAnim, musicPaused: music.paused, musicVol: music.volume, musicTime: music.currentTime, ac: ac && ac.state, bufs: Object.keys(audioBuf) }), setStory: v => { story = storyTarget = v; }, state: () => state };
  setLayout(LAYOUT);
  $('#modechip').hidden = LIVE || sampleMode;
  window.__ready = true;
})();
