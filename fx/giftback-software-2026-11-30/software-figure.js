/* Giftback "How the software talks". Drives the first .gbs section on the page. */
(() => {
const G = document.querySelector(".gbs");
if (!G) return;
const D = {"DESC":{"mcu":"C++ on the microcontroller. It reads the lamp top: a tap, a short hold to print, or a five-second hold to start over. It keeps the lights warm yellow and flashes them on every press.","router":"Arduino's message router. The microcontroller can only call up, so every press goes through here to whichever Python program asked for it.","linux":"Python on Linux. main.py runs the conversation and talks to OpenAI. print_listener.py waits for a card, lays out the art and the note, and sends it to the printer.","socket":"The WebUI socket. A live, two-way line between main.py and the page on the screen.","web":"JavaScript, HTML and CSS on the screen. The page shows each step, records your answer with the mic and plays the replies through the speakers.","openai":"OpenAI. Every answer goes out three times: speech to text, the reply in the conversation, and the reply read aloud.","printer":"Epson ET-4850 on the same Wi-Fi. The card arrives as an A4 page: art on the left, the note on the right.","switch":"The lamp top: a lever micro switch the microcontroller reads.","grid":"The NeoPixel grid. The microcontroller drives it directly."},"WIRES":{"sw":["switch","mcu"],"led":["mcu","grid"],"bridge":["mcu","router"],"toMain":["router","linux"],"toPrint":["router","linux"],"socket":["linux","socket","web"],"https":["linux","openai"],"wifi":["linux","printer"],"screen":["web"],"mic":["web"],"spk":["web"]},"STORIES":{"press":{"len":4.6,"steps":[["sw",1,"tap",0,0.6,"the lamp top is tapped"],["led",1,"flash",0.45,1,"the lights flash"],["bridge",1,"tap",0.7,1.6,"C++ calls up through the Bridge"],["toMain",1,"tap",1.6,2,"the router hands it to main.py"],["socket",1,"tap",2,2.9,"main.py tells the screen"],["mic",-1,"recording",2.9,3.8,"the page starts recording"]]},"turn":{"len":8.6,"steps":[["mic",1,"your voice",0,0.8,"the page records your answer"],["socket",-1,"your voice",0.8,1.8,"it goes down to main.py"],["https",1,"audio",1.8,2.5,"OpenAI turns speech into text"],["https",-1,"text",2.5,3.1,"the text comes back"],["https",1,"text",3.1,3.7,"OpenAI writes the next question"],["https",-1,"reply",3.7,4.3,"the reply comes back"],["https",1,"reply",4.3,4.9,"OpenAI reads it aloud"],["https",-1,"voice",4.9,5.5,"the voice comes back"],["socket",1,"question",5.5,6.5,"main.py sends it to the screen"],["screen",1,"question",6.5,7.1,"the screen shows the question"],["spk",1,"voice",6.5,7.4,"and the speakers say it"]]},"print":{"len":8.6,"steps":[["sw",1,"hold",0,0.6,"the lamp top is held"],["led",1,"flash",0.45,1,"the lights flash"],["bridge",1,"hold",0.7,1.5,"C++ calls up through the Bridge"],["toMain",1,"hold",1.5,1.9,"the router hands it to main.py"],["socket",1,"hold",1.9,2.7,"main.py tells the screen"],["socket",-1,"print it",2.7,3.5,"the screen asks for the card"],["toMain",-1,"your note",3.5,3.9,"main.py sends the note to the router"],["toPrint",1,"your note",3.9,4.2,"the router passes it to print_listener.py"],[null,0,"",4.2,4.9,"it lays out the art and the note"],["wifi",1,"card",4.9,5.9,"the card goes over Wi-Fi"],[null,0,"",5.9,7.4,"the Epson prints it"]]},"reset":{"len":4.4,"steps":[["sw",1,"hold 5 s",0,0.7,"the lamp top is held for five seconds"],["led",1,"flash",0.5,1,"the lights flash"],["bridge",1,"reset",0.8,1.6,"C++ calls up through the Bridge"],["toMain",1,"reset",1.6,2,"main.py forgets the conversation"],["socket",1,"reset",2,2.8,"and tells the screen"],["screen",1,"hello",2.8,3.4,"the page reloads to Hello"]]}},"QUESTION":["What happened","in that moment?","","press to answer"],"HELLO":["Hello","Feedback is a gift,","lets give one","press the top"],"sheet":["","<g class=\"iso-solid\"><path class=\"iso-fill\" d=\"M748.7 847.1L748.9 846.9L765.9 838.4L766.2 838.3L766.6 838.3L766.9 838.4L848.6 879.3L848.8 879.4L848.8 880.6L848.6 880.7L831.6 889.2L831.3 889.3L830.9 889.3L830.6 889.2L748.9 848.4L748.7 848.2Z\"/><path class=\"iso-shade\" data-shade=\"0\" d=\"M848.8 880.6L848.6 880.7L848.6 879.7L848.8 879.6ZM848.6 880.7L831.6 889.2L831.6 888.2L848.6 879.7Z\"/><path class=\"iso-shade\" data-shade=\"1\" d=\"M831.6 889.2L831.3 889.3L831.3 888.3L831.6 888.2Z\"/><path class=\"iso-shade\" data-shade=\"2\" d=\"M831.3 889.3L830.9 889.3L830.9 888.3L831.3 888.3Z\"/><path class=\"iso-shade\" data-shade=\"3\" d=\"M830.9 889.3L830.6 889.2L830.6 888.2L830.9 888.3ZM830.6 889.2L748.9 848.4L748.9 847.4L830.6 888.2ZM748.9 848.4L748.7 848.2L748.7 847.2L748.9 847.4Z\"/><path class=\"iso-top\" d=\"M848.6 879.3L848.8 879.4L848.8 879.6L848.6 879.7L831.6 888.2L831.3 888.3L830.9 888.3L830.6 888.2L748.9 847.4L748.7 847.2L748.7 847.1L748.9 846.9L765.9 838.4L766.2 838.3L766.6 838.3L766.9 838.4Z\"/><path class=\"iso-line iso-crease\" data-tone=\"faint\" d=\"M848.8 879.6L848.6 879.7L831.6 888.2L831.3 888.3L830.9 888.3L830.6 888.2L748.9 847.4L748.7 847.2\"/><path class=\"iso-line iso-edge\" data-tone=\"hi\" d=\"M748.7 847.2L748.7 847.1L748.9 846.9L765.9 838.4L766.2 838.3L766.6 838.3L766.9 838.4L848.6 879.3L848.8 879.4L848.8 879.6M848.8 880.6L848.6 880.7L831.6 889.2L831.3 889.3L830.9 889.3L830.6 889.2L748.9 848.4L748.7 848.2M848.8 879.6L848.8 880.6M748.7 847.2L748.7 848.2\"/></g>","<g class=\"iso-solid\"><path class=\"iso-fill\" d=\"M730.8 856L731 855.9L765.9 838.4L766.2 838.3L766.6 838.3L766.9 838.4L848.6 879.3L848.8 879.4L848.8 880.6L848.6 880.7L813.6 898.2L813.3 898.3L813 898.3L812.6 898.2L731 857.4L730.8 857.2Z\"/><path class=\"iso-shade\" data-shade=\"0\" d=\"M848.8 880.6L848.6 880.7L848.6 879.7L848.8 879.6ZM848.6 880.7L813.6 898.2L813.6 897.2L848.6 879.7Z\"/><path class=\"iso-shade\" data-shade=\"1\" d=\"M813.6 898.2L813.3 898.3L813.3 897.3L813.6 897.2Z\"/><path class=\"iso-shade\" data-shade=\"2\" d=\"M813.3 898.3L813 898.3L813 897.3L813.3 897.3Z\"/><path class=\"iso-shade\" data-shade=\"3\" d=\"M813 898.3L812.6 898.2L812.6 897.2L813 897.3ZM812.6 898.2L731 857.4L731 856.4L812.6 897.2ZM731 857.4L730.8 857.2L730.8 856.2L731 856.4Z\"/><path class=\"iso-top\" d=\"M848.6 879.3L848.8 879.4L848.8 879.6L848.6 879.7L813.6 897.2L813.3 897.3L813 897.3L812.6 897.2L731 856.4L730.8 856.2L730.8 856L731 855.9L765.9 838.4L766.2 838.3L766.6 838.3L766.9 838.4Z\"/><path class=\"iso-line iso-crease\" data-tone=\"faint\" d=\"M848.8 879.6L848.6 879.7L813.6 897.2L813.3 897.3L813 897.3L812.6 897.2L731 856.4L730.8 856.2\"/><path class=\"iso-line iso-edge\" data-tone=\"hi\" d=\"M730.8 856.2L730.8 856L731 855.9L765.9 838.4L766.2 838.3L766.6 838.3L766.9 838.4L848.6 879.3L848.8 879.4L848.8 879.6M848.8 880.6L848.6 880.7L813.6 898.2L813.3 898.3L813 898.3L812.6 898.2L731 857.4L730.8 857.2M848.8 879.6L848.8 880.6M730.8 856.2L730.8 857.2\"/></g>","<g class=\"iso-solid\"><path class=\"iso-fill\" d=\"M712.8 865L713 864.9L765.9 838.4L766.2 838.3L766.6 838.3L766.9 838.4L848.6 879.3L848.8 879.4L848.8 880.6L848.6 880.7L795.7 907.2L795.3 907.3L795 907.3L794.7 907.2L713 866.4L712.8 866.2Z\"/><path class=\"iso-shade\" data-shade=\"0\" d=\"M848.8 880.6L848.6 880.7L848.6 879.7L848.8 879.6ZM848.6 880.7L795.7 907.2L795.7 906.2L848.6 879.7Z\"/><path class=\"iso-shade\" data-shade=\"1\" d=\"M795.7 907.2L795.3 907.3L795.3 906.3L795.7 906.2Z\"/><path class=\"iso-shade\" data-shade=\"2\" d=\"M795.3 907.3L795 907.3L795 906.3L795.3 906.3Z\"/><path class=\"iso-shade\" data-shade=\"3\" d=\"M795 907.3L794.7 907.2L794.7 906.2L795 906.3ZM794.7 907.2L713 866.4L713 865.4L794.7 906.2ZM713 866.4L712.8 866.2L712.8 865.2L713 865.4Z\"/><path class=\"iso-top\" d=\"M848.6 879.3L848.8 879.4L848.8 879.6L848.6 879.7L795.7 906.2L795.3 906.3L795 906.3L794.7 906.2L713 865.4L712.8 865.2L712.8 865L713 864.9L765.9 838.4L766.2 838.3L766.6 838.3L766.9 838.4Z\"/><path class=\"iso-line iso-crease\" data-tone=\"faint\" d=\"M848.8 879.6L848.6 879.7L795.7 906.2L795.3 906.3L795 906.3L794.7 906.2L713 865.4L712.8 865.2\"/><path class=\"iso-line iso-edge\" data-tone=\"hi\" d=\"M712.8 865.2L712.8 865L713 864.9L765.9 838.4L766.2 838.3L766.6 838.3L766.9 838.4L848.6 879.3L848.8 879.4L848.8 879.6M848.8 880.6L848.6 880.7L795.7 907.2L795.3 907.3L795 907.3L794.7 907.2L713 866.4L712.8 866.2M848.8 879.6L848.8 880.6M712.8 865.2L712.8 866.2\"/></g><path class=\"iso-line\" data-tone=\"faint\" d=\"M752 852.3L788 870.3\"/>","<g class=\"iso-solid\"><path class=\"iso-fill\" d=\"M694.8 874L695 873.9L765.9 838.4L766.2 838.3L766.6 838.3L766.9 838.4L848.6 879.3L848.8 879.4L848.8 880.6L848.6 880.7L777.7 916.2L777.4 916.3L777 916.3L776.7 916.2L695 875.4L694.8 875.2Z\"/><path class=\"iso-shade\" data-shade=\"0\" d=\"M848.8 880.6L848.6 880.7L848.6 879.7L848.8 879.6ZM848.6 880.7L777.7 916.2L777.7 915.2L848.6 879.7Z\"/><path class=\"iso-shade\" data-shade=\"1\" d=\"M777.7 916.2L777.4 916.3L777.4 915.3L777.7 915.2Z\"/><path class=\"iso-shade\" data-shade=\"2\" d=\"M777.4 916.3L777 916.3L777 915.3L777.4 915.3Z\"/><path class=\"iso-shade\" data-shade=\"3\" d=\"M777 916.3L776.7 916.2L776.7 915.2L777 915.3ZM776.7 916.2L695 875.4L695 874.4L776.7 915.2ZM695 875.4L694.8 875.2L694.8 874.2L695 874.4Z\"/><path class=\"iso-top\" d=\"M848.6 879.3L848.8 879.4L848.8 879.6L848.6 879.7L777.7 915.2L777.4 915.3L777 915.3L776.7 915.2L695 874.4L694.8 874.2L694.8 874L695 873.9L765.9 838.4L766.2 838.3L766.6 838.3L766.9 838.4Z\"/><path class=\"iso-line iso-crease\" data-tone=\"faint\" d=\"M848.8 879.6L848.6 879.7L777.7 915.2L777.4 915.3L777 915.3L776.7 915.2L695 874.4L694.8 874.2\"/><path class=\"iso-line iso-edge\" data-tone=\"hi\" d=\"M694.8 874.2L694.8 874L695 873.9L765.9 838.4L766.2 838.3L766.6 838.3L766.9 838.4L848.6 879.3L848.8 879.4L848.8 879.6M848.8 880.6L848.6 880.7L777.7 916.2L777.4 916.3L777 916.3L776.7 916.2L695 875.4L694.8 875.2M848.8 879.6L848.8 880.6M694.8 874.2L694.8 875.2\"/></g><path class=\"iso-line\" data-tone=\"faint\" d=\"M752 852.3L788 870.3\"/>"],"names":{"web":"JavaScript · The screen","socket":"WebUI · socket","linux":"Python · Linux side","router":"Bridge · message router","mcu":"C++ · Microcontroller","openai":"API · OpenAI","printer":"Wi-Fi · Epson ET-4850","switch":"Lamp top","grid":"NeoPixels"}};
const still = matchMedia("(prefers-reduced-motion: reduce)");
const svg = G.querySelector(".fig svg");
const ro = G.querySelector("[data-ro]");
const desc = G.querySelector("[data-desc]");
const say = (t) => { if (ro.textContent !== t) ro.textContent = t; };
const tags = svg.querySelector(".tags");
const pulses = {};
svg.querySelectorAll("[data-pulse]").forEach((p) => (pulses[p.dataset.pulse] = { el: p, L: p.getTotalLength() }));
const NS = "http://www.w3.org/2000/svg";
const tagEl = {};
Object.keys(pulses).forEach((id) => { const t = document.createElementNS(NS, "text"); t.setAttribute("class", "tag"); t.style.display = "none"; tags.appendChild(t); tagEl[id] = t; });
const part = (id) => svg.querySelector('[data-part="' + id + '"]');
const lens = [...svg.querySelectorAll("[data-px]")];
const screen = [...svg.querySelectorAll("[data-screen]")];
const sheet = svg.querySelector("[data-sheet]");
const tiles = [...svg.querySelectorAll("[data-tile]")];
const lever = svg.querySelector("[data-lever]");
const leverBase = lever.getAttribute("transform") || "";
const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
const c01 = (x) => Math.max(0, Math.min(1, x));
function pulse(id, p, dir, label) {
  const P = pulses[id]; if (!P) return;
  const t = tagEl[id];
  if (p <= 0 || p >= 1) { P.el.style.opacity = "0"; t.style.display = "none"; return; }
  const seg = Math.min(40, P.L * 0.4), q = dir > 0 ? ease(p) : 1 - ease(p);
  P.el.style.opacity = "1";
  P.el.style.strokeDasharray = seg + " " + (P.L + seg * 2);
  P.el.style.strokeDashoffset = String(seg - q * (P.L + seg));
  if (label) { const pt = P.el.getPointAtLength(Math.max(0, Math.min(P.L, q * P.L))); t.textContent = label; t.setAttribute("x", (pt.x + 6).toFixed(1)); t.setAttribute("y", (pt.y - 6).toFixed(1)); t.style.display = ""; } else t.style.display = "none";
}
function setScreen(lines) { screen.forEach((el, i) => { if (el.textContent !== lines[i]) el.textContent = lines[i]; }); }
function clearFx() { Object.keys(pulses).forEach((id) => pulse(id, 0)); lens.forEach((l) => l.classList.remove("on")); tiles.forEach((t) => t.classList.remove("on")); svg.querySelectorAll("[data-assets],[data-mic]").forEach((e) => e.classList.remove("on")); sheet.innerHTML = ""; lever.setAttribute("transform", leverBase); svg.querySelectorAll("[data-cone]").forEach((c) => (c.style.opacity = "")); }
function focus(parts, wires) {
  svg.setAttribute("data-focus", "1");
  svg.querySelectorAll(".on").forEach((e) => { if (!e.matches("[data-tile],[data-assets],[data-mic],.lens")) e.classList.remove("on"); });
  G.querySelectorAll(".gbs-lbl.on").forEach((e) => e.classList.remove("on"));
  parts.forEach((p) => { part(p)?.classList.add("on"); G.querySelectorAll('[data-label="' + p + '"]').forEach((e) => e.classList.add("on")); });
  wires.forEach((w) => { svg.querySelectorAll('[data-wire="' + w + '"]').forEach((e) => e.classList.add("on")); if (w === "wifi") svg.querySelector(".wifi").classList.add("on"); });
}
function unfocus() { svg.removeAttribute("data-focus"); svg.querySelectorAll("[data-part].on,[data-wire].on,.wifi.on").forEach((e) => e.classList.remove("on")); G.querySelectorAll(".gbs-lbl.on").forEach((e) => e.classList.remove("on")); }
const DEFAULT_DESC = desc.innerHTML;
let hovered = null, story = null, t0 = 0, auto = !still.matches, idleAt = performance.now() - 1200, order = ["press", "turn", "print", "reset"], next = 0;
svg.querySelectorAll("[data-part]").forEach((g) => {
  const id = g.dataset.part;
  const enter = () => { hovered = id; if (story && !auto) return; if (story) stop(); const ws = Object.entries(D.WIRES).filter(([, ps]) => ps.includes(id)).map(([w]) => w); const ps = new Set([id]); ws.forEach((w) => D.WIRES[w].forEach((p) => ps.add(p))); focus([...ps], ws); desc.innerHTML = "<b>" + D.names[id] + ".</b> " + D.DESC[id]; say(D.names[id]); kick(); };
  const leave = () => { hovered = null; if (story) return; unfocus(); desc.innerHTML = DEFAULT_DESC; say("idle"); clearFx(); };
  g.addEventListener("pointerenter", enter); g.addEventListener("pointerleave", leave); g.addEventListener("focus", enter); g.addEventListener("blur", leave);
});
const buttons = [...G.querySelectorAll("[data-story]")];
function start(name, byUser) {
  story = name; t0 = performance.now(); if (byUser) auto = false;
  buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.story === name)));
  const ws = [...new Set(D.STORIES[name].steps.map((s) => s[0]).filter(Boolean))];
  const ps = new Set(); ws.forEach((w) => D.WIRES[w].forEach((p) => ps.add(p))); if (name === "print") ps.add("printer"); if (name !== "turn") { ps.add("switch"); ps.add("grid"); }
  focus([...ps], ws); clearFx(); setScreen(D.HELLO); kick();
}
function stop() { story = null; buttons.forEach((b) => b.setAttribute("aria-pressed", "false")); clearFx(); setScreen(D.HELLO); unfocus(); desc.innerHTML = DEFAULT_DESC; say("idle"); }
buttons.forEach((b) => b.addEventListener("click", () => start(b.dataset.story, true)));
function run(name, t) {
  const st = D.STORIES[name];
  let line = "";
  const active = {};
  st.steps.forEach(([w, dir, label, a, b, text]) => { if (t >= a) line = text; if (w && t > a && t < b) active[w] = [c01((t - a) / (b - a)), dir, label]; });
  Object.keys(pulses).forEach((id) => { const s = active[id]; if (s) pulse(id, s[0], s[1], s[2]); else pulse(id, 0); });
  say(line || "…");
  const pressed = name !== "turn" && t < (name === "reset" ? 0.9 : 0.6);
  lever.setAttribute("transform", leverBase + (pressed ? " translate(0 1.4)" : ""));
  const flash = name !== "turn" && t > 0.5 && t < 1.2;
  lens.forEach((l) => l.classList.toggle("on", flash));
  if (name === "press") svg.querySelector("[data-mic]").classList.toggle("on", t > 2.9);
  if (name === "turn") { svg.querySelector("[data-mic]").classList.toggle("on", t < 0.9); tiles.forEach((el, i) => el.classList.toggle("on", t > 1.8 + i * 1.2 && t < 3.1 + i * 1.2)); setScreen(t > 6.8 ? D.QUESTION : D.HELLO); svg.querySelectorAll("[data-cone]").forEach((c) => (c.style.opacity = t > 6.6 && t < 7.8 ? (0.3 + 0.7 * Math.abs(Math.sin(t * 18))).toFixed(2) : "")); }
  if (name === "print") { svg.querySelector("[data-assets]").classList.toggle("on", t > 4.1 && t < 5.0); const f = c01((t - 5.9) / 1.4); const i = Math.round(f * (D.sheet.length - 1)); if (sheet.dataset.i !== String(i)) { sheet.innerHTML = D.sheet[i]; sheet.dataset.i = String(i); } setScreen(D.QUESTION); }
  if (name === "reset") setScreen(t > 3.0 ? D.HELLO : t > 2.8 ? ["", "", "", ""] : D.QUESTION);
}
let frame = 0;
function kick() { if (!frame) frame = requestAnimationFrame(tick); }
function tick(now) {
  frame = 0;
  if (!svg.isConnected || G.offsetParent === null) { return; }
  if (story) {
    const t = still.matches ? D.STORIES[story].len - 1.2 : (now - t0) / 1000;
    run(story, t);
    if (t > D.STORIES[story].len) { stop(); idleAt = now; }
  } else if (hovered) {
    const ws = Object.entries(D.WIRES).filter(([, ps]) => ps.includes(hovered)).map(([w]) => w);
    const ph = ((now / 1000) % 1.4) / 1.4;
    Object.keys(pulses).forEach((id) => (ws.includes(id) ? pulse(id, ph, 1) : pulse(id, 0)));
    idleAt = now;
  } else if (auto && now - idleAt > 1800) { start(order[next++ % order.length], false); }
  if (story || auto || hovered) frame = requestAnimationFrame(tick);
}
new IntersectionObserver((en) => { if (en.some((x) => x.isIntersecting)) kick(); }).observe(svg);
kick();
})();
