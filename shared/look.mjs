#!/usr/bin/env node
// look.mjs: render HTML slides or a web page in headless Chrome, then look at the result and read a short report.
// Node 22+, no packages. Needs Chrome or Chromium; set CHROME=/path/to/chrome if it is not found.
// In a Linux container it starts Chrome without its sandbox when run as root, or when LOOK_NO_SANDBOX=1.
//
//   node look.mjs deck deck.html [--out out] [--grid cinemascope|widescreen|standard|square|'{"w":1920,...}']
//                 [--brief brief.md | --copy copy.txt] [--pdf] [--geometry] [--json] [--strict]
//                 [--selector "[data-canvas]"] [--no-overlay]
//       Writes contact.png (6 across), look/slide-NN.jpg (1600 wide), slide-NN.png (native size),
//       slide-NN-grid.png (grid and findings drawn over) and audit.json. Prints at most 25 lines:
//       images first, then type, voice, constants, pictures, balance and gaps, the defaults found, the score
//       notes and the hard errors. A line that has nothing to report (Balance, Gaps, Score) is left out.
//       --geometry lists every finding and a line per slide. --json prints the data instead.
//       --strict exits 1 on a hard error or an undeclared grid. --brief or --copy checks the words.
//       Grid: each slide's data-grid, else --grid, else the preset nearest to the slide's shape.
//
//   node look.mjs web page.html|URL [--out out] [--widths 320,390,768,1024,1440,1920] [--detail] [--json] [--strict]
//       Writes first-390.png, first-1440.png, first-844x390.png, page-390-NN.jpg and page-1440-NN.jpg
//       (slices 2000 px tall) and web.json. Runs probes.js at each width, then four passes:
//       text at 200%, the text-spacing override, fonts blocked, reduced motion. Same report shape.
//       Stops with exit 2 when the page does not load: an error page is never audited.
//
// Needs grid-overlay.js beside this file; web mode also needs probes.js (it ships with site-layout).
import { spawn, spawnSync } from "node:child_process";
import { inflateSync } from "node:zlib";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir, homedir } from "node:os";
import { join, resolve, dirname, relative } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

// Keep in step with the presets in grid-overlay.js and grid.py.
const PRESETS = {
  cinemascope: { w: 2576, h: 1080, cols: 24, rows: 12, ml: 96, mt: 64, mr: 96, mb: 64, gx: 16, gy: 8 },
  widescreen: { w: 1920, h: 1080, cols: 24, rows: 12, ml: 104, mt: 64, mr: 104, mb: 64, gx: 16, gy: 8 },
  standard: { w: 1440, h: 1080, cols: 18, rows: 12, ml: 80, mt: 64, mr: 80, mb: 64, gx: 16, gy: 8 },
  square: { w: 1080, h: 1080, cols: 12, rows: 12, ml: 68, mt: 64, mr: 68, mb: 64, gx: 16, gy: 8 },
};
const MAX_LINES = 25;
// The deck type table on a 1080-high canvas: role, smallest and largest size. Keep in step with the type table in
// deck-layout/references/method.md and with ROLES in grid.py.
const TYPE = [["Label", 24, 24], ["Caption", 28, 28], ["Body", 36, 40], ["Lead", 48, 56], ["Title", 80, 112], ["Display", 160, Infinity]];
// The site's roles by the size they reach at 1440 wide (Small 14, Body 20, Lead 36, Title 84, Display 150, Hero 240):
// each limit is the midpoint, on a ratio scale, between two neighbours.
const WEB_ROLES = [["Small", 16.7], ["Body", 26.6], ["Lead", 54.7], ["Title", 112], ["Display", 190], ["Hero", Infinity]];
const webRole = (px) => WEB_ROLES.find(([, top]) => px < top)[0];

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2), mode = args[0], target = args[1];
const TAKES_VALUE = new Set(["out", "grid", "selector", "brief", "copy", "widths"]);
const opt = (name, dflt) => { const i = args.indexOf("--" + name); return i < 0 ? dflt : TAKES_VALUE.has(name) ? args[i + 1] : true; };
const fail = (msg) => { console.error(msg); process.exit(2); };
if (!["deck", "web"].includes(mode) || !target || target.startsWith("--")) {
  const src = readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1);
  console.log(src.slice(0, src.findIndex((l) => !l.startsWith("//"))).map((l) => l.slice(3)).join("\n"));
  process.exit(2);
}
const URL_ = /^[a-z]+:\/\//i.test(target) ? target : existsSync(resolve(target)) ? pathToFileURL(resolve(target)).href : fail(`Not found: ${target}`);
const OUT = resolve(opt("out", mode === "deck" ? "look-deck" : "look-web"));
const makeOut = () => mkdirSync(join(OUT, mode === "deck" ? "look" : "."), { recursive: true });
const shown = (p) => { const r = relative(process.cwd(), p); return r && !r.startsWith("..") ? r : p; };
const findBeside = (name, ...more) => [join(HERE, name), ...more.map((m) => join(HERE, m, name))].find(existsSync);
const nn = (i) => String(i).padStart(2, "0");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- Chrome over the DevTools protocol ---------- */
function chromePath() {
  const known = [process.env.CHROME, process.env.CHROME_PATH, process.env.PUPPETEER_EXECUTABLE_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/chromium-headless-shell",
    "/opt/google/chrome/chrome", "/snap/bin/chromium",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe"];
  for (const p of known) if (p && existsSync(p)) return p;
  for (const n of ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "chromium-headless-shell", "chrome-headless-shell", "chrome"]) {
    const r = spawnSync(process.platform === "win32" ? "where" : "which", [n]); if (r.status === 0 && r.stdout.toString().trim()) return r.stdout.toString().trim().split(/\r?\n/)[0];
  }
  // Browsers that Playwright or Puppeteer downloaded: the newest build first.
  const home = homedir(), names = /^(chrome|chromium|headless_shell|chrome-headless-shell|Chromium|Google Chrome for Testing)(\.exe)?$/;
  const dirs = (d) => { try { return readdirSync(d, { withFileTypes: true }); } catch { return []; } };
  const build = (name) => (name.match(/\d+/g) || []).map((v) => v.padStart(6, "0")).join(".");
  const find = (dir, depth) => {
    const list = dirs(dir).sort((a, b) => build(b.name).localeCompare(build(a.name)));
    for (const e of list) if (!e.isDirectory() && names.test(e.name)) return join(dir, e.name);
    if (depth) for (const e of list) if (e.isDirectory()) { const hit = find(join(dir, e.name), depth - 1); if (hit) return hit; }
    return null;
  };
  for (const base of [process.env.PLAYWRIGHT_BROWSERS_PATH, join(home, ".cache", "ms-playwright"), join(home, "Library", "Caches", "ms-playwright"), join(home, "AppData", "Local", "ms-playwright"), join(home, ".cache", "puppeteer")]) {
    if (!base || !existsSync(base)) continue;
    for (const e of dirs(base).filter((e) => e.isDirectory() && /^chrom/.test(e.name)).sort((a, b) => build(b.name).localeCompare(build(a.name)))) { const hit = find(join(base, e.name), 6); if (hit) return hit; }
  }
  fail("Chrome is missing. Install Chrome or Chromium, or set CHROME=/path/to/chrome. Without it, check the work by eye: the method needs no tools.");
}
async function launch() {
  const dir = mkdtempSync(join(tmpdir(), "look-chrome-")), bin = chromePath();
  const container = process.platform === "linux" && (process.getuid?.() === 0 || !!process.env.LOOK_NO_SANDBOX);
  const proc = spawn(bin, [/headless[-_]shell/i.test(bin) ? "--headless" : "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${dir}`, "--no-first-run", "--no-default-browser-check",
    "--hide-scrollbars", "--force-color-profile=srgb", "--allow-file-access-from-files", "--disable-background-timer-throttling",
    ...(container ? ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"] : []), "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  let said = "", gone = null;
  proc.stderr.on("data", (d) => { said = (said + d).slice(-4000); });
  proc.on("error", (e) => { gone = e.message; }); proc.on("exit", (code) => { gone ??= `exit ${code}`; });
  let port;
  for (let i = 0; i < 150 && !port && !gone; i++) { await sleep(100); const f = join(dir, "DevToolsActivePort"); if (existsSync(f)) port = readFileSync(f, "utf8").split("\n")[0].trim(); }
  if (!port) {
    proc.kill(); try { rmSync(dir, { recursive: true, force: true }); } catch {}
    const last = said.trim().split("\n").filter((l) => l.trim()).pop();
    fail(`Chrome did not start (${bin}${gone ? `, ${gone}` : ""})${last ? `: ${last.trim().slice(0, 240)}` : "."}${/sandbox/i.test(said) && !container ? "\nIn a container, run again with LOOK_NO_SANDBOX=1." : ""}`);
  }
  process.on("exit", () => { try { proc.kill(); } catch {} });  // never leave the browser behind
  const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT", signal: AbortSignal.timeout(20000) })).json();
  const ws = new WebSocket(webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error("Chrome's DevTools socket did not open.")); setTimeout(() => j(new Error("Chrome's DevTools socket did not open within 20 s.")), 20000).unref(); });
  let id = 0; const pending = new Map(), listeners = [], status = new Map();  // status: the last document response of each frame
  listeners.push((d) => { if (d.method === "Network.responseReceived" && d.params.type === "Document") status.set(d.params.frameId, d.params.response.status); });
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) { const { res, rej } = pending.get(d.id); pending.delete(d.id); d.error ? rej(new Error(d.error.message)) : res(d.result); }
    else if (d.method) listeners.slice().forEach((l) => l(d));
  };
  // Every call has two minutes: a browser that stops answering ends the run, it does not hang it.
  const send = (method, params = {}) => new Promise((res, rej) => {
    const i = ++id, t = setTimeout(() => { pending.delete(i); rej(new Error(`Chrome did not answer ${method} within 120 s.`)); }, 120000);
    pending.set(i, { res: (v) => { clearTimeout(t); res(v); }, rej: (e) => { clearTimeout(t); rej(e); } }); ws.send(JSON.stringify({ id: i, method, params }));
  });
  const once = (method, ms = 30000) => new Promise((r) => { const l = (d) => { if (d.method === method) done(d.params); }; const t = setTimeout(() => done(null), ms);
    const done = (v) => { clearTimeout(t); listeners.splice(listeners.indexOf(l), 1); r(v); }; listeners.push(l); });
  const close = () => { try { ws.close(); } catch {} proc.kill(); try { rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); } catch {} };
  await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable");
  await send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});
  const c = { send, once, close };
  c.js = async (expr) => {
    const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  c.size = (width, height, scale = 1, mobile = false) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile });
  c.go = async (url) => {
    const loaded = once("Page.loadEventFired");
    const nav = await send("Page.navigate", { url });
    if (nav.errorText) { close(); fail(`Could not load ${url}: ${nav.errorText}. Nothing was audited.`); }
    await loaded;
    if (status.get(nav.frameId) >= 400) { close(); fail(`Could not load ${url}: the server answered ${status.get(nav.frameId)}. Nothing was audited.`); }
    await c.js("Promise.race([document.fonts ? document.fonts.ready : 1, new Promise(r => setTimeout(r, 8000))]).then(() => true)");
    await sleep(250);
  };
  c.shot = async (file, { clip, format = "png", quality, beyond = true } = {}) => {
    const p = { format, captureBeyondViewport: beyond }; if (clip) p.clip = clip; if (quality) p.quality = quality;
    const buf = Buffer.from((await send("Page.captureScreenshot", p)).data, "base64");
    if (file) writeFileSync(file, buf);
    return buf;
  };
  return c;
}

/* ---------- pixels ---------- */
// Minimal PNG reader for Chrome screenshots (8-bit RGB or RGBA, not interlaced).
function decodePNG(buf) {
  let p = 8, w, h, ct; const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString("ascii", p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len);
    if (type === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; if (d[8] !== 8 || d[12]) throw new Error("PNG: unsupported format"); }
    else if (type === "IDAT") idat.push(d);
    else if (type === "IEND") break;
    p += 12 + len;
  }
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : (() => { throw new Error("PNG: colour type " + ct); })();
  const raw = inflateSync(Buffer.concat(idat)), stride = w * bpp, px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, row = y * stride, prev = row - stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[row + x - bpp] : 0, b = y ? px[prev + x] : 0, v = raw[src + x];
      let out = v;
      if (f === 1) out = v + a; else if (f === 2) out = v + b; else if (f === 3) out = v + ((a + b) >> 1);
      else if (f === 4) { const c = y && x >= bpp ? px[prev + x - bpp] : 0, q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); out = v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
      px[row + x] = out & 255;
    }
  }
  return { w, h, bpp, px };
}
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
// Contrast of each text box against the pixels behind it, read from a render with the text hidden.
// img covers the region starting at (ox, oy) in box coordinates, drawn at `scale`. large(box) picks the 3:1 line.
function contrastPass(boxes, img, { scale = 1, ox = 0, oy = 0, large }) {
  const out = [];
  for (const b of boxes) {
    if (b.kind !== "text" || !b.color || b.clipText || b.contrast !== undefined) continue;
    const [r, g, bl, a = 1] = b.color, alpha = a * (b.opacity ?? 1);
    const x0 = Math.max(0, Math.floor((b.x - ox) * scale)), y0 = Math.max(0, Math.floor((b.y - oy) * scale));
    const x1 = Math.min(img.w, Math.ceil((b.x + b.w - ox) * scale)), y1 = Math.min(img.h, Math.ceil((b.y + b.h - oy) * scale));
    if (x1 - x0 < 2 || y1 - y0 < 2 || (y1 - y0) < (b.h * scale) / 2) continue;
    const step = Math.max(1, Math.floor(Math.sqrt(((x1 - x0) * (y1 - y0)) / 3000))), cr = [];
    for (let y = y0; y < y1; y += step) for (let x = x0; x < x1; x += step) {
      const i = (y * img.w + x) * img.bpp, R = img.px[i], G = img.px[i + 1], B = img.px[i + 2];
      cr.push(contrast(lum(alpha * r + (1 - alpha) * R, alpha * g + (1 - alpha) * G, alpha * bl + (1 - alpha) * B), lum(R, G, B)));
    }
    cr.sort((p, q) => p - q);
    const median = cr[cr.length >> 1], worst = cr[Math.floor(cr.length * 0.1)], need = large(b) ? 3 : 4.5;
    b.contrast = +median.toFixed(2); b.contrastWorst = +worst.toFixed(2);
    if (median < need) out.push({ id: b.id, check: "low-contrast", hard: true, value: b.contrast, need, note: `${median.toFixed(1)}:1 against what is behind it (needs ${need}:1)` });
    else if (worst < need) out.push({ id: b.id, check: "uneven-ground", value: b.contrastWorst, note: `${median.toFixed(1)}:1 typical, ${worst.toFixed(1)}:1 over the busiest tenth of its ground` });
  }
  return out;
}
// The most common colour of a render, quantised to 16 steps a channel, leaving out the rectangles in `skip`.
function dominant(img, skip = [], scale = 1) {
  const count = new Map(), step = 4; let total = 0, all = 0;
  const boxes = skip.map((b) => [b.x * scale, b.y * scale, (b.x + b.w) * scale, (b.y + b.h) * scale]);
  for (let y = 0; y < img.h; y += step) for (let x = 0; x < img.w; x += step) {
    all++;
    if (boxes.some((b) => x >= b[0] && x < b[2] && y >= b[1] && y < b[3])) continue;
    const i = (y * img.w + x) * img.bpp, key = ((img.px[i] >> 4) << 8) | ((img.px[i + 1] >> 4) << 4) | (img.px[i + 2] >> 4);
    const e = count.get(key) || [0, 0, 0, 0]; e[0]++; e[1] += img.px[i]; e[2] += img.px[i + 1]; e[3] += img.px[i + 2]; count.set(key, e); total++;
  }
  if (!total) return null;
  const top = [...count.values()].sort((a, b) => b[0] - a[0])[0];
  return { rgb: [Math.round(top[1] / top[0]), Math.round(top[2] / top[0]), Math.round(top[3] / top[0])], open: total / all };
}
function tone([r, g, b]) {  // a colour's bucket: lightness band and hue family
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 510;
  const light = l < 0.3 ? "dark" : l > 0.7 ? "light" : "mid";
  if (d < 20) return `${light} neutral`;
  const h = ((max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 + 360) % 360;
  return `${light} ${h < 75 || h >= 330 ? "warm" : h < 165 ? "green" : h < 270 ? "cool" : "violet"}`;
}
const cream = ([r, g, b]) => Math.min(r, g, b) >= 200 && r >= g - 2 && g >= b && r - b >= 4 && r - b <= 70;  // warm near-white
const hex = (rgb) => "#" + rgb.map((v) => v.toString(16).padStart(2, "0")).join("");

/* ---------- small helpers for the reports ---------- */
function runs(list) {  // [1,2,3,5] -> "1–3, 5"
  const s = [...new Set(list)].sort((a, b) => a - b), out = [];
  for (let i = 0; i < s.length; i++) { let j = i; while (s[j + 1] === s[j] + 1) j++; out.push(j > i ? `${s[i]}–${s[j]}` : `${s[i]}`); i = j; }
  return out.join(", ");
}
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const bare = (id) => id.replace(/ ".*?"/g, "");
const told = (id) => (/[.#]/.test(bare(id)) ? bare(id) : id);  // a bare tag name says nothing: keep its first words
const pct = (v) => `${Math.round(v * 100)}%`;
const light = (r, g, b) => Math.cbrt(lum(r, g, b));  // lightness as the eye spaces it, 0 to 1
// One display setting: the face that was drawn, how wide it runs, its weight and its style.
const voiceOf = (b) => `${b.face} ${b.faceWidth}${b.stretch && b.stretch !== 100 ? ` (${b.stretch}%)` : ""} ${b.weight}${b.italic ? " italic" : ""}`;
// The face a model reaches for: Inter, a system face, or a heavy condensed sans on the large type. A suspect, never an error.
const reflex = (b, large) => (/^inter( |$)/i.test(b.face) ? "Inter" : b.system && !b.mono ? "system" : large && b.heavy && /condensed/.test(b.faceWidth) ? "heavy" : null);
const reflexName = (b, why) => `reflex face ${b.face} (${b.faceWidth}${b.faceWidth === "normal" || b.faceWidth === "wide" ? " width" : ""}${why === "heavy" ? ", heavy, on the large type" : why === "system" ? ", a system face" : ""})`;
// A report line that may run long: broken once, between items, and never cut.
function wrap(label, items, none, max = 250) {
  if (!items.length) return [label + none];
  const out = [label]; for (const it of items) { const at = out.length - 1, sep = out[at].trim() && out[at] !== label ? " · " : ""; if (out.length < 2 && out[at].length + sep.length + it.length > max && out[at] !== label) out.push(" ".repeat(label.length) + it); else out[at] += sep + it; }
  return out;
}
const fit = (line, max = 400) => (line.length > max && !line.includes("data-grid=") ? line.slice(0, max - 1) + "…" : line);
function printReport(lines, errors, tail) {  // never more than MAX_LINES: the error list gives way first
  const room = MAX_LINES - lines.length - tail.length - 1;
  const errs = errors.length > room ? [...errors.slice(0, Math.max(0, room - 1)), `  … ${errors.length - Math.max(0, room - 1)} more: add --${mode === "deck" ? "geometry" : "detail"}`] : errors;
  console.log([...lines, errors.length ? "Hard errors (fix all)" : "Hard errors  none", ...errs, ...tail].map((l) => fit(l)).join("\n"));
}

/* ====================================================================== deck ====================================================================== */
const HIDE_TEXT = (scope) => `${scope}, ${scope} * { -webkit-text-fill-color: transparent !important; text-shadow: none !important; -webkit-text-stroke-color: transparent !important; text-decoration-color: transparent !important; }
  ${scope} svg text, ${scope} svg tspan { fill: transparent !important; stroke: transparent !important; } ${scope} ::marker { color: transparent !important; }`;
const addStyle = (id, css) => `(() => { const s = document.createElement('style'); s.id = ${JSON.stringify(id)}; s.textContent = ${JSON.stringify(css)}; document.head.appendChild(s); return true; })()`;
const dropStyle = (id) => `(() => { const s = document.getElementById(${JSON.stringify(id)}); if (s) s.remove(); return true; })()`;

async function deck() {
  const overlayFile = findBeside("grid-overlay.js") || fail("grid-overlay.js must sit beside look.mjs.");
  for (const name of ["brief", "copy"]) if (opt(name, null) && !existsSync(String(opt(name, null)))) fail(`--${name}: not found: ${opt(name, null)}`);
  const overlaySrc = readFileSync(overlayFile, "utf8");
  const gridOpt = opt("grid", null);
  let given = null;
  if (gridOpt) {
    try { given = String(gridOpt).trim().startsWith("{") ? JSON.parse(gridOpt) : PRESETS[gridOpt]; } catch { given = null; }
    if (!given) fail(`--grid ${gridOpt}: use cinemascope, widescreen, standard, square, or the JSON from a data-grid.`);
  }
  const sel = opt("selector", null);
  makeOut();
  const c = await launch();
  const open = async (w, h) => {
    await c.size(w, h); await c.go(URL_);
    const n = await c.js(`(() => { ${given ? `window.GRID = ${JSON.stringify(given)};` : ""}
      const tries = ${JSON.stringify(sel ? [sel] : ["[data-canvas]", ".slide", "section"])};
      for (const q of tries) { const S = [...document.querySelectorAll(q)]; if (S.length) { S.forEach((s) => s.setAttribute("data-canvas", "")); return S.length; } }
      return 0; })()`);
    if (!n) { c.close(); fail(`No slides found${sel ? ` for ${sel}` : ""}. Mark each slide with data-canvas, or pass --selector.`); }
    await c.js(overlaySrc + "; true");
    return { n, g: await c.js("GridKit.grid(0)") };
  };
  let { n, g } = await open(1920, 1080);
  if (g.w !== 1920 || g.h !== 1080) ({ n, g } = await open(g.w, g.h));  // decks sized in viewport units need the real canvas
  const slides = [];
  for (let i = 0; i < n; i++) {
    await c.js(`GridKit.solo(${i}); true`); await sleep(60);
    const r = await c.js(`GridKit.solo(${i})`), a = await c.js(`GridKit.auditOne(${i})`);
    const clip = (scale) => ({ x: r.x, y: r.y, width: r.w, height: r.h, scale });
    await c.shot(join(OUT, `slide-${nn(i + 1)}.png`), { clip: clip(r.scale) });
    await c.shot(join(OUT, "look", `slide-${nn(i + 1)}.jpg`), { clip: clip(1600 / r.w), format: "jpeg", quality: 85 });
    if (opt("no-overlay", false) !== true) {
      await c.js("GridKit.toggle('grid', true); GridKit.toggle('audit', true); true");
      await c.shot(join(OUT, `slide-${nn(i + 1)}-grid.png`), { clip: clip(r.scale) });
      await c.js("GridKit.hide(); true");
    }
    // The text-free render, at half size: what is behind each text box, and the slide's ground.
    await c.js(addStyle("look-hide-text", HIDE_TEXT("[data-canvas]")));
    const half = a.grid.w / 2 / r.w, img = decodePNG(await c.shot(null, { clip: clip(half) })), k = a.grid.h / 1080;
    await c.js(dropStyle("look-hide-text"));
    a.findings.push(...contrastPass(a.boxes, img, { scale: 0.5, large: (b) => b.size >= 48 * k - 0.5 }).map((f) => ({ slide: i + 1, ...f })));
    const pics = a.boxes.filter((b) => b.kind === "media" && b.pic), open_ = dominant(img, pics, 0.5);
    const whole = dominant(img).rgb;  // ground: the render's dominant colour; paper: the same, outside the pictures
    a.ground = { rgb: whole, tone: tone(whole), paper: open_ && open_.open >= 0.15 ? open_.rgb : null };
    // How far each picture stands off the ground, 0 to 1: its share of the slide's visual mass.
    const g0 = light(...whole);
    for (const b of a.boxes) {
      if (b.kind !== "media") continue;
      const x0 = Math.max(0, Math.floor(b.x / 2)), y0 = Math.max(0, Math.floor(b.y / 2)), x1 = Math.min(img.w, Math.ceil((b.x + b.w) / 2)), y1 = Math.min(img.h, Math.ceil((b.y + b.h) / 2));
      let sum = 0, count = 0;
      for (let y = y0; y < y1; y += 6) for (let x = x0; x < x1; x += 6) { const i = (y * img.w + x) * img.bpp; sum += Math.abs(light(img.px[i], img.px[i + 1], img.px[i + 2]) - g0); count++; }
      b.standsOff = count ? +(sum / count).toFixed(3) : 0;
    }
    slides.push(a);
  }
  await c.js("GridKit.solo(-1); true");
  let pdf = null;
  if (opt("pdf", false) === true) {
    const buf = Buffer.from((await c.send("Page.printToPDF", { printBackground: true, preferCSSPageSize: true })).data, "base64");
    writeFileSync(join(OUT, "deck.pdf"), buf);
    const text = buf.toString("latin1"), pages = (text.match(/\/Type\s*\/Page(?![a-zA-Z])/g) || []).length;
    const boxes = [...text.matchAll(/\/MediaBox\s*\[\s*([\d.\s-]+)\]/g)].map((m) => m[1].trim().split(/\s+/).map(Number)).map((b) => [Math.round((b[2] - b[0]) / 0.75), Math.round((b[3] - b[1]) / 0.75)]);
    const off = boxes.filter((b) => Math.abs(b[0] - g.w) > 2 || Math.abs(b[1] - g.h) > 2);
    pdf = { pages, slides: n, size: boxes[0] || null, ok: pages === n && !off.length && boxes.length > 0 };
  }
  // Contact sheet: the slide images, six across, drawn by Chrome.
  writeFileSync(join(OUT, "contact.html"), `<!doctype html><meta charset="utf-8"><title>Contact sheet</title><style>
  body{margin:0;padding:16px;width:2400px;box-sizing:border-box;background:#161616;color:#aaa;font:15px/1 system-ui,sans-serif}
  .s{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:14px 12px} figure{margin:0} img{display:block;width:100%} figcaption{padding-top:5px}</style>
  <div class="s">${slides.map((s, i) => `<figure><img src="look/slide-${nn(i + 1)}.jpg" alt=""><figcaption>${i + 1}</figcaption></figure>`).join("")}</div>`);
  await c.size(2400, 800); await c.go(pathToFileURL(join(OUT, "contact.html")).href);
  const sheet = await c.js("(async () => { await Promise.all([...document.images].map((i) => i.decode().catch(() => 0))); return { w: 2400, h: Math.ceil(document.querySelector('.s').getBoundingClientRect().bottom + 16) }; })()");
  await c.shot(join(OUT, "contact.png"), { clip: { x: 0, y: 0, width: sheet.w, height: sheet.h, scale: 1 } });
  c.close();

  const R = scoreDeck(slides, pdf);
  writeFileSync(join(OUT, "audit.json"), JSON.stringify({ summary: R.summary, slides }, null, 1));
  if (opt("json", false) === true) console.log(JSON.stringify({ summary: R.summary, slides: slides.map(({ boxes, ...s }) => s) }, null, 1));
  else { printReport(R.lines, R.errors, R.tail); if (opt("geometry", false) === true) console.log(R.detail.join("\n")); }
  process.exit(opt("strict", false) === true && (R.summary.hardErrors > 0 || !R.summary.gridDeclared) ? 1 : 0);
}

function copyCheck(slides) {
  const file = opt("brief", null) || opt("copy", null); if (!file) return null;
  let src = readFileSync(file, "utf8");
  if (opt("brief", null)) {  // a brief: the words are under its "Copy" heading
    const m = /^(#{1,6})\s*copy\b.*$/im.exec(src);
    if (m) { src = src.slice(m.index + m[0].length); const end = new RegExp(`^#{1,${m[1].length}}\\s`, "m").exec(src); if (end) src = src.slice(0, end.index); }
  }
  const norm = (t) => t.normalize("NFKC").toLowerCase().replace(/[’‘']/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const sentences = []; let skip = false;
  for (let line of src.split("\n")) {
    const lab = /^\s*(?:[-*]\s+)?\*\*(.+?):?\*\*:?/.exec(line);
    if (lab) { skip = /image|picture|photo|placeholder/i.test(lab[1]); line = line.slice(lab.index + lab[0].length); }
    if (skip) continue;
    line = line.replace(/^\s*(?:[-*]|\d+[.)])\s+/, "").replace(/[*_`#>]/g, "");
    for (const piece of line.split(/(?<=[.!?])\s+|\s+[·—–|]\s+|;\s+|:\s+/)) if (norm(piece).split(" ").filter(Boolean).length >= 2) sentences.push(piece.trim());
  }
  const per = slides.map((s) => ` ${norm(s.boxes.filter((b) => b.kind === "text").map((b) => b.text).join(" "))} `), all = per.join(" ").replace(/\s+/g, " ");
  const inOrder = (words, hay) => { let at = 0; for (const w of words) { const i = hay.indexOf(` ${w} `, at); if (i < 0) return false; at = i + w.length; } return true; };
  // As written: the phrase runs unbroken, or its words appear in order on one slide. Rearranged: every word is on
  // one slide, in another order (a table or a timeline). Anything else has lost or changed a word.
  const missing = [], moved = [];
  for (const s of sentences) {
    const t = norm(s), words = t.split(" ");
    if (all.includes(` ${t} `) || per.some((p) => inOrder(words, p))) continue;
    (per.some((p) => words.every((w) => p.includes(` ${w} `))) ? moved : missing).push(s);
  }
  const known = new Set(norm(readFileSync(file, "utf8")).split(" "));
  const added = [...new Set(slides.flatMap((s) => s.boxes.filter((b) => b.kind === "text" && !b.inMedia).flatMap((b) => norm(b.text).split(" "))).filter((w) => w.length > 2 && !/^\d+$/.test(w) && !known.has(w)))];
  return { checked: sentences.length, missing, moved, added };
}

function scoreDeck(slides, pdf) {
  const n = slides.length, g = slides[0].grid, k = g.h / 1080, area = g.w * g.h;
  const cw = (g.w - g.ml - g.mr - (g.cols - 1) * g.gx) / g.cols, rh = (g.h - g.mt - g.mb - (g.rows - 1) * g.gy) / g.rows;
  const colOf = (x) => Math.max(0, Math.min(g.cols - 1, Math.floor((x - g.ml + g.gx / 2) / (cw + g.gx))));
  const rowOf = (y) => Math.max(0, Math.min(g.rows - 1, Math.floor((y - g.mt + g.gy / 2) / (rh + g.gy))));
  const roleOf = (z) => (TYPE.find(([, lo, hi]) => z >= lo * k - 1 && z <= hi * k + 1) || [null])[0];  // null: off the type table
  const rank = (z) => (z >= 136 * k ? "display" : z >= 68 * k ? "title" : z >= 44 * k ? "lead" : z >= 32 * k ? "body" : "small");
  // Anchors: the folio, the running name and a source line, at Label size in the first or the last row.
  const anchor = (b) => b.size < 28 * k - 0.5 && (b.y >= g.h - g.mb - rh - 8 || b.y + b.h <= g.mt + rh + 8);
  const sizes = new Map();  // size -> { chars, slides }
  slides.forEach((s, i) => {
    const text = s.boxes.filter((b) => b.kind === "text"), own = text.filter((b) => !b.inMedia), pics = s.boxes.filter((b) => b.kind === "media" && b.pic);
    text.forEach((b) => Object.entries(b.sizes).forEach(([z, chars]) => { if (chars < 2) return; const key = Math.round(+z), e = sizes.get(key) || { chars: 0, slides: new Set() }; e.chars += chars; e.slides.add(i + 1); sizes.set(key, e); }));
    s.words = own.reduce((t, b) => t + b.words, 0);
    s.biggest = Math.max(0, ...own.map((b) => b.size));
    // Sizes on the slide, the anchors not counted: three at most, each 1.4 times the one below it.
    s.sizes = [...new Set(own.filter((b) => !anchor(b)).map((b) => Math.round(b.size)))].sort((a, b) => a - b);
    s.close = s.sizes.map((z, j) => (j && z / s.sizes[j - 1] < 1.38 ? `${s.sizes[j - 1]} and ${z}` : null)).filter(Boolean);
    // A sentence set under Caption size: nine words or more that end as a sentence does.
    own.forEach((b) => { if (b.size < 28 * k - 0.5 && !anchor(b) && b.words >= 9 && /[.!?…]["'”’)]?$/.test(b.text)) s.findings.push({ slide: i + 1, id: b.id, check: "small-sentence", hard: true, size: Math.round(b.size), floor: Math.round(28 * k) }); });
    // Picture share: union of the picture boxes on an 8 px raster.
    const W = Math.ceil(g.w / 8), H = Math.ceil(g.h / 8), cover = new Uint8Array(W * H);
    for (const p of pics) for (let y = Math.max(0, Math.round(p.y / 8)); y < Math.min(H, Math.round((p.y + p.h) / 8)); y++) cover.fill(1, y * W + Math.max(0, Math.round(p.x / 8)), y * W + Math.min(W, Math.round((p.x + p.w) / 8)));
    s.share = cover.reduce((t, v) => t + v, 0) / (W * H);
    const seen = (p) => (Math.min(g.w, p.x + p.w) - Math.max(0, p.x)) * (Math.min(g.h, p.y + p.h) - Math.max(0, p.y)) / area;  // the part on the canvas
    // A full bleed fills the canvas. A letterbox runs from edge to edge between two bars and counts with it.
    s.fullBleed = pics.some((p) => seen(p) >= 0.97) || pics.some((p) => p.x <= 1 && p.x + p.w >= g.w - 1 && seen(p) >= 0.55);
    const bleed = pics.filter((p) => p.x <= 1 || p.y <= 1 || p.x + p.w >= g.w - 1 || p.y + p.h >= g.h - 1), bleedFull = s.fullBleed;
    // A set is three or more pictures of one size (a strip, a field, a row). Outside a set: two pictures at
    // most on a slide, and none under a quarter of the canvas (a thumbnail).
    const twin = (a, b) => Math.abs(a.w - b.w) <= 0.03 * b.w && Math.abs(a.h - b.h) <= 0.03 * b.h, loose = pics.filter((p) => pics.filter((q) => twin(q, p)).length < 3);
    s.loosePictures = loose.length;
    s.thumbnails = loose.filter((p) => seen(p) < 0.25).map((p) => seen(p)).sort((a, b) => b - a);
    // Text beside a small picture: words on one side, a picture of under two-fifths of the canvas on the other.
    s.smallPicture = loose.length > 0 && !bleedFull && s.share >= 0.05 && s.share < 0.4 && s.words >= 15;
    // Balance: where the visual mass sits. Each picture and each text block weighs its area times how far it
    // stands off the ground (text at half weight: a block of lines is half air). Anchors are left out.
    const g0 = light(...s.ground.rgb), mass = [], thirds = { x: [0, 0, 0], y: [0, 0, 0] }, halves = { x: [0, 0], y: [0, 0] };
    const part = (a0, a1, lo, hi) => Math.max(0, Math.min(a1, hi) - Math.max(a0, lo)) / (a1 - a0);
    for (const b of s.boxes) {
      if (b.kind === "text" ? b.inMedia || anchor(b) || !b.color : !b.pic) continue;
      const off = b.kind === "text" ? 0.5 * Math.max(0.15, Math.abs(light(...b.color) - g0)) : Math.max(0.15, b.standsOff ?? 0.15);
      const x0 = Math.max(0, b.x), x1 = Math.min(g.w, b.x + b.w), y0 = Math.max(0, b.y), y1 = Math.min(g.h, b.y + b.h); if (x1 <= x0 || y1 <= y0) continue;
      const m = (x1 - x0) * (y1 - y0) * off; mass.push([m, (x0 + x1) / 2, (y0 + y1) / 2]);
      for (let t = 0; t < 3; t++) { thirds.x[t] += m * part(x0, x1, (t * g.w) / 3, ((t + 1) * g.w) / 3); thirds.y[t] += m * part(y0, y1, (t * g.h) / 3, ((t + 1) * g.h) / 3); }
      for (let t = 0; t < 2; t++) { halves.x[t] += m * part(x0, x1, (t * g.w) / 2, ((t + 1) * g.w) / 2); halves.y[t] += m * part(y0, y1, (t * g.h) / 2, ((t + 1) * g.h) / 2); }
    }
    const total = mass.reduce((t, m) => t + m[0], 0), share = (list) => list.map((v) => +(v / total).toFixed(2));
    s.mass = total ? { x: +(mass.reduce((t, m) => t + m[0] * m[1], 0) / total / g.w).toFixed(2), y: +(mass.reduce((t, m) => t + m[0] * m[2], 0) / total / g.h).toFixed(2),
      thirdsX: share(thirds.x), thirdsY: share(thirds.y), halvesX: share(halves.x), halvesY: share(halves.y) } : null;
    // Lopsided: a bare half beside a crowded one, or everything in one third, with no picture bleeding to
    // carry the emptiness. An intertitle (a few words alone, at Title size or larger) is empty on purpose.
    const intertitle = !pics.length && s.words <= 30 && s.biggest >= 68 * k;
    s.lopsided = null;
    const cut = own.some((b) => b.size >= 136 * k && (b.x < 1 || b.y < 1 || b.x + b.w > g.w - 1 || b.y + b.h > g.h - 1));  // Display cropped by the frame
    if (s.mass && !bleed.length && !cut && !intertitle) {
      const sides = [["left", s.mass.halvesX[0]], ["right", s.mass.halvesX[1]], ["top", s.mass.halvesY[0]], ["bottom", s.mass.halvesY[1]]].sort((a, b) => a[1] - b[1]);
      const third = [["left", s.mass.thirdsX[0]], ["centre", s.mass.thirdsX[1]], ["right", s.mass.thirdsX[2]], ["top", s.mass.thirdsY[0]], ["middle", s.mass.thirdsY[1]], ["bottom", s.mass.thirdsY[2]]].sort((a, b) => b[1] - a[1])[0];
      if (sides[0][1] < 0.1) s.lopsided = `${sides[0][0]} half bare`; else if (third[1] >= 0.9) s.lopsided = `all in the ${third[0]} third`;
    }
    // Measure: characters in a full line, per block of two lines or more.
    s.measure = own.filter((b) => b.lines >= 2 && !b.turned && !b.handSet && b.size < 44 * k).map((b) => {
      const sum = b.lineWidths.reduce((t, v) => t + v, 0), last = b.lineWidths[b.lines - 1];
      return { id: b.id, size: b.size, lines: b.lines, cpl: Math.round((b.chars * (sum - last)) / sum / (b.lines - 1)) };
    });
    // Skeleton signature: ground, where the largest text starts, what the pictures span, the largest size's role.
    const lead = own.slice().sort((a, b) => b.size - a.size || b.w * b.h - a.w * a.h)[0];
    const px0 = Math.min(...pics.map((p) => p.x)), py0 = Math.min(...pics.map((p) => p.y)), px1 = Math.max(...pics.map((p) => p.x + p.w)), py1 = Math.max(...pics.map((p) => p.y + p.h));
    s.signature = { ground: s.ground.tone, text: lead ? [colOf(lead.x) + 1, rowOf(lead.y) + 1] : null, pictures: pics.length ? [colOf(px0) + 1, colOf(px1 - 1) + 1, rowOf(py0) + 1, rowOf(py1 - 1) + 1] : null, size: lead ? rank(lead.size) : "none" };
    // A small text directly above the largest text, on the same left edge, with nothing between.
    s.eyebrow = !!lead && own.some((b) => b !== lead && b.size < 32 * k && b.size <= lead.size * 0.6 && b.y + b.h <= lead.y + 4 && lead.y - (b.y + b.h) <= Math.max(3 * lead.size, 0.3 * g.h)
      && (Math.abs(b.x - lead.x) <= 24 * k || (b.x > lead.x && b.x < lead.x + lead.w))
      && !own.some((o) => o !== b && o !== lead && o.y > b.y + b.h - 2 && o.y + o.h < lead.y + 2 && o.x < lead.x + lead.w && o.x + o.w > lead.x));
    // Gaps: the space between stacked blocks that share a left edge (title to body, body to caption, picture
    // to caption), from where one ends to where the next begins: the baseline and cap-top of trimmed type,
    // the line box of the rest, the box of a picture.
    const top = (b) => (b.kind === "media" ? b.y : /start|both/.test(b.trim) ? b.capTop : b.boxTop), foot = (b) => (b.kind === "media" ? b.y + b.h : /end|both/.test(b.trim) ? b.baseline : b.boxBottom);
    const kindOf = (b) => (b.kind === "media" ? "picture" : roleOf(b.size) || `${Math.round(b.size)} px`);
    const stack = [...own.filter((b) => !anchor(b) && !b.turned && !b.svg), ...pics.filter((p) => seen(p) < 0.97)];
    s.gaps = []; const above = new Map();
    for (const b of stack) {
      const a = stack.filter((a) => a !== b && foot(a) <= top(b) + 2 * k && top(b) - foot(a) <= g.h / 3
        && (Math.abs(a.x - b.x) <= 4 * k || (a.align === "right" && b.align === "right" && Math.abs(a.x + a.w - b.x - b.w) <= 4 * k))).sort((p, q) => foot(q) - foot(p))[0];
      if (!a || (a.kind === "media" && b.kind === "media")) continue;
      above.set(b, a); if (kindOf(a) === kindOf(b) && top(b) - foot(a) < 2 * k) continue;  // lines of one block
      s.gaps.push({ rel: `${kindOf(a)}→${kindOf(b)}`, gap: Math.round(top(b) - foot(a)), a: a.id, b: b.id });
    }
    // Flow: a heading belongs to what it introduces, so the gap above it is the larger one.
    s.floats = [];
    for (const [c, h] of above) {
      const a = above.get(h); if (!a || a.kind !== "text" || h.kind !== "text" || c.kind !== "text" || h.size < 1.15 * c.size || a.size >= h.size) continue;
      if (top(h) - foot(a) <= top(c) - foot(h)) s.floats.push(h.id);
    }
    // Constants: a system slide has a Lead or Title as its largest type. Its title line is that block's cap-top
    // (a title that hangs) and its last baseline (a title that stands); its text column is the left edge of the
    // longest block of reading text.
    const title = lead && !lead.turned && !lead.svg && lead.size >= 44 * k && lead.size < 136 * k ? lead : null;
    const read = own.filter((b) => b !== title && !anchor(b) && !b.turned && b.size >= 26 * k && b.size < 44 * k && b.chars >= 40).sort((a, b) => b.chars - a.chars)[0];
    s.system = title ? { capTop: Math.round(title.capTop), baseline: Math.round(title.baseline), x: read ? Math.round(read.align === "right" ? read.x + read.w : read.x) : null, edge: read && read.align === "right" ? "right" : "left" } : null;
  });
  const near = (a, b) => (a === null || b === null ? a === b : a.every((v, i) => Math.abs(v - b[i]) <= 1));
  const alike = (a, b) => (a.ground === b.ground) + near(a.text, b.text) + near(a.pictures, b.pictures) + (a.size === b.size) >= 3;
  const groups = []; slides.forEach((s, i) => { const grp = groups.find((x) => alike(slides[x[0]].signature, s.signature)); grp ? grp.push(i) : groups.push([i]); s.skeleton = String.fromCharCode(65 + (groups.findIndex((x) => x.includes(i)) % 26)); });
  let run = 1, longest = 1, runEnd = 0;
  for (let i = 1; i < n; i++) { run = alike(slides[i - 1].signature, slides[i].signature) ? run + 1 : 1; if (run > longest) { longest = run; runEnd = i; } }
  // Grounds: the paper colour of every slide that shows some, grouped when two are within a step of each other.
  const grounds = [];
  slides.forEach((s, i) => { const c = s.ground.paper; if (!c) return; const hit = grounds.find((q) => Math.max(...q.rgb.map((v, j) => Math.abs(v - c[j]))) <= 24); hit ? hit.slides.push(i + 1) : grounds.push({ rgb: c, slides: [i + 1] }); });
  const used = [...sizes.keys()].sort((a, b) => a - b), biggest = used[used.length - 1] || 0, offTable = used.filter((z) => z >= 24 * k - 0.5 && !roleOf(z));
  const on = (test) => slides.map((s, i) => (test(s) ? i + 1 : 0)).filter(Boolean);
  const events = on((s) => s.biggest >= 136 * k), half = on((s) => s.share >= 0.45), bleeds = on((s) => s.fullBleed);

  // Voice: the display settings in use on Lead, Title and Display type (48 px and up on a 1080-high canvas).
  // A deck speaks in one: one family, one width, one weight.
  const voices = new Map(), faces = new Map();
  slides.forEach((s, i) => s.boxes.forEach((b) => {
    if (b.kind !== "text" || b.chars < 2 || !b.face) return;
    const large = b.size >= 48 * k - 0.5;
    if (large) (voices.get(voiceOf(b)) || voices.set(voiceOf(b), new Set()).get(voiceOf(b))).add(i + 1);
    const why = b.inMedia ? null : reflex(b, large);
    if (why) { const name = reflexName(b, why); (faces.get(name) || faces.set(name, new Set()).get(name)).add(i + 1); }
  }));
  const voiceList = [...voices].sort((a, b) => b[1].size - a[1].size);

  // Constants: how many title lines and text columns the system slides use between them.
  const sys = slides.map((s, i) => (s.system ? { i: i + 1, ...s.system } : null)).filter(Boolean), tol = 4 * k, lines_ = [], columns = [];
  for (const t of sys) {
    const hit = lines_.find((c) => Math.abs(c.capTop - t.capTop) <= tol || Math.abs(c.baseline - t.baseline) <= tol);
    if (hit) { hit.slides.push(t.i); if (Math.abs(hit.capTop - t.capTop) > tol) hit.stands = true; } else lines_.push({ capTop: t.capTop, baseline: t.baseline, slides: [t.i], stands: false });
    if (t.x === null) continue;
    const col = columns.find((c) => c.edge === t.edge && Math.abs(c.x - t.x) <= tol); col ? col.slides.push(t.i) : columns.push({ x: t.x, edge: t.edge, slides: [t.i] });
  }
  lines_.sort((a, b) => b.slides.length - a.slides.length); columns.sort((a, b) => b.slides.length - a.slides.length);
  const moved = sys.length - (lines_[0]?.slides.length || 0);
  const lineName = (y) => {  // a y that lies on a row line takes the line's own value and name
    const r = Math.round((y - g.mt) / (rh + g.gy)), top = g.mt + r * (rh + g.gy), e = Math.round((y - g.mt - rh) / (rh + g.gy)), foot = g.mt + rh + e * (rh + g.gy);
    return Math.abs(top - y) <= tol && r >= 0 && r < g.rows ? `y ${top} (top of r${r + 1})` : Math.abs(foot - y) <= tol && e >= 0 && e < g.rows ? `y ${foot} (foot of r${e + 1})` : `y ${y}`;
  };
  const colName = (c) => { const i = Math.round((c.x - g.ml) / (cw + g.gx)); return c.edge === "left" && Math.abs(g.ml + i * (cw + g.gx) - c.x) <= tol && i >= 0 && i < g.cols ? `c${i + 1}` : `x ${c.x}${c.edge === "right" ? " right" : ""}`; };

  // Gaps across the deck: one relation, one gap. More than 4 px between two slides is drift.
  const rels = new Map();
  slides.forEach((s, i) => s.gaps.forEach((p) => (rels.get(p.rel) || rels.set(p.rel, []).get(p.rel)).push({ ...p, slide: i + 1 })));
  const steady = [], drift = [], offUnit = [];
  for (const [rel, list] of [...rels].sort((a, b) => b[1].length - a[1].length)) {
    const values = [...new Set(list.map((p) => p.gap))].sort((a, b) => a - b), groups_ = values.reduce((out, v) => (out.length && v - out[out.length - 1][0] <= 4 * k ? out[out.length - 1].push(v) : out.push([v]), out), []);
    if (groups_.length > 1) drift.push(`${rel} ${groups_.map((q) => q[0]).join("/")} on slides ${runs(list.map((p) => p.slide))}`);
    else if (list.length > 1) steady.push(`${rel} ${values[0]} (×${list.length})`);
    list.filter((p) => Math.abs(p.gap / (8 * k) - Math.round(p.gap / (8 * k))) > 0.13).forEach((p) => offUnit.push(`  ${String(p.slide).padStart(2)}  ${rel} ${p.gap} px: ${told(p.a)} → ${told(p.b)}`));
  }
  const floats = on((s) => s.floats.length);

  // Defaults: heuristic suspects, by slide.
  const most = (list) => list.length >= Math.max(2, Math.ceil(n / 2));  // on half the slides or more, and never on one slide alone
  const numbered = on((s) => s.facts.numbered.length), eyebrow = on((s) => s.eyebrow), beside = on((s) => s.smallPicture);
  const centred = on((s) => { const t = s.boxes.filter((b) => b.kind === "text" && !b.inMedia).sort((a, b) => b.size - a.size)[0]; if (!t || t.align !== "centre" || t.size < 44 * k) return false;
    const cx = t.x + t.w / 2, cy = t.y + t.h / 2; return s.boxes.some((p) => p.kind === "media" && p.pic && cx > p.x && cx < p.x + p.w && cy > p.y && cy < p.y + p.h); });
  const defaults = [
    ...[...faces].map(([name, sl]) => [name, [...sl]]),
    ["text beside a small picture", beside.length >= 2 ? beside : []],
    ["centred title on a picture", centred],
    ["headline broken by width, not by phrase", on((s) => s.findings.some((f) => f.check === "display-wrap"))],
    ["translucent box on a picture", on((s) => s.facts.veils && s.facts.veils.length)],
    ["flat gradient for a picture", on((s) => s.boxes.some((b) => b.kind === "media" && b.pic && b.gradient))],
    ["monospace labels (a suspect unless the device is typewritten)", on((s) => s.boxes.some((b) => b.kind === "text" && b.mono && b.size < 32 * k))],
    ["accent word in heading", on((s) => s.facts.accent.length)],
    ["numbered labels", most(numbered) || slides.some((s) => s.facts.numbered.length >= 3) ? numbered : []],
    ["small label above the largest text", most(eyebrow) ? eyebrow : []],
    ["pill shapes", on((s) => s.facts.pills.length)],
    ["cream ground", on((s) => s.ground.paper && cream(s.ground.paper))],
    ["equal cards", on((s) => s.facts.cards.length)],
    ["flat grey picture box", on((s) => s.boxes.some((b) => b.kind === "media" && b.pic && b.flat && b.neutral))],
  ].filter((d) => d[1].length);

  // Hard errors, grouped so one fault repeated across slides is one line.
  const copy = copyCheck(slides), hard = new Map();
  slides.forEach((s) => s.findings.filter((f) => f.hard).forEach((f) => {
    const key = f.check === "small-text" ? `small-text ${f.size}` : `${f.check} ${bare(f.id)}`;
    const e = hard.get(key) || { check: f.check, slides: new Set(), n: 0, ids: [], f, worst: f.value, best: f.value };
    e.slides.add(f.slide); e.n++; if (e.ids.length < 2 && !e.ids.some((id) => bare(id) === bare(f.id))) e.ids.push(told(f.id));
    if (f.value !== undefined) { e.worst = Math.min(e.worst, f.value); e.best = Math.max(e.best, f.value); } hard.set(key, e);
  }));
  const order = ["off-canvas", "clipped", "collision", "low-contrast", "small-text", "small-sentence"];
  const errors = [...hard.values()].sort((a, b) => order.indexOf(a.check) - order.indexOf(b.check) || [...a.slides][0] - [...b.slides][0]).map((e) => {
    const where = runs([...e.slides]).padEnd(7);
    if (e.check === "small-text") return `  ${where} small-text    ${e.f.size} px, floor ${e.f.floor}: ${plural(e.n, "block")} (${e.ids.join(", ")})`;
    if (e.check === "small-sentence") return `  ${where} small-sentence a sentence at ${e.f.size} px, floor ${e.f.floor}: ${e.n > 1 ? `${told(e.f.id)} ×${e.n}` : e.f.id}`;
    if (e.check === "low-contrast") return `  ${where} low-contrast  ${e.n > 1 ? `${told(e.f.id)} ×${e.n}` : e.f.id} ${e.worst.toFixed(1)}${e.best - e.worst >= 0.1 ? `–${e.best.toFixed(1)}` : ""}:1 (needs ${e.f.need}:1)`;
    return `  ${where} ${e.check.padEnd(13)} ${e.f.id}: ${e.f.note}${e.n > 1 ? ` (×${e.n})` : ""}`;
  });
  // A face that did not load: the deck that was drawn is not the deck that was designed.
  const missing = new Map(); slides.forEach((s, i) => s.boxes.forEach((b) => { if (b.kind === "text" && b.missing) { const e = missing.get(b.missing) || missing.set(b.missing, { slides: new Set(), drew: b.face }).get(b.missing); e.slides.add(i + 1); } }));
  missing.forEach((e, name) => errors.push(`  ${runs([...e.slides]).padEnd(7)} font-fallback ${name} did not load: ${e.drew} was drawn in its place. Load the face, or name one that is installed.`));
  if (copy) copy.missing.forEach((m) => errors.push(`  copy    changed or missing: "${m.length > 70 ? m.slice(0, 69) + "…" : m}"`));
  const hardCount = [...hard.values()].reduce((t, e) => t + e.n, 0) + missing.size + (copy ? copy.missing.length : 0);

  // Geometry: an offset that repeats across slides is systematic; the rest are single misses.
  const geo = new Map();
  slides.forEach((s) => s.findings.filter((f) => !f.hard).forEach((f) => {
    const key = [f.check, f.edge || "", f.check === "leading" ? f.value : f.off !== undefined ? Math.round(f.off) : ""].join("|");
    const e = geo.get(key) || { f, slides: new Set(), items: [] }; e.slides.add(f.slide); e.items.push(f); geo.set(key, e);
  }));
  const isSystem = (e) => e.slides.size >= Math.max(2, Math.min(3, Math.ceil(n / 2)));
  const system = [...geo.values()].filter(isSystem), single = [...geo.values()].filter((e) => !isSystem(e)).flatMap((e) => e.items);

  // Score notes: the look's own questions, answered from the measurements.
  const notes = [], few = (list, max = 8) => list.slice(0, max).join(" ") + (list.length > max ? ` (+${list.length - max})` : ""), s0 = slides[0];
  if (sys.length >= 3 && moved > sys.length / 3) notes.push(`the title line moves on ${moved} of ${sys.length} system slides`);
  if (floats.length) notes.push(`heading floats, closer to what came before: slides ${runs(floats)} (${told(slides[floats[0] - 1].floats[0])})`);
  const shy = on((s) => s.findings.some((f) => (f.check === "near-edge" && f.kind === "media") || f.check === "margin-breach")); if (shy.length) notes.push(`picture edge in the margin, short of the canvas edge (bleed, or stop a full margin inside): slides ${runs(shy)}`);
  const strays = on((s) => s.findings.some((f) => f.check === "text-in-margin" || (f.check === "near-edge" && f.kind === "text"))); if (strays.length) notes.push(`type in the margin: slides ${runs(strays)}`);
  if (events.length > 3) notes.push(`${events.length} events (Display on slides ${runs(events)}): one to three land`);
  const paired = events.filter((e, j) => events[j + 1] === e + 1); if (paired.length) notes.push(`events side by side: slides ${paired.map((e) => `${e}–${e + 1}`).join(", ")}`);
  if (offTable.length) notes.push(`sizes off the type table: ${few(offTable)}`);
  const split = TYPE.slice(0, 5).map(([role]) => [role, used.filter((z) => roleOf(z) === role)]).filter(([, z]) => z.length > 1); if (split.length) notes.push(`more than one size in a role: ${split.map(([role, z]) => `${role} ${few(z, 5)}`).join(", ")}`);
  const many = on((s) => s.sizes.length > 3); if (many.length) notes.push(`more than three sizes on slides ${runs(many)}`);
  const tight = on((s) => s.close.length); if (tight.length) notes.push(`sizes under 1.4× apart: ${tight.slice(0, 4).map((i) => `${i} (${slides[i - 1].close[0]})`).join(", ")}${tight.length > 4 ? ` +${tight.length - 4}` : ""}`);
  if (grounds.length > 2) notes.push(`${grounds.length} grounds (${grounds.map((q) => hex(q.rgb)).slice(0, 5).join(" ")}): a grade has two`);

  const undeclared = on((s) => !s.gridDeclared), dataGrid = `data-grid='${JSON.stringify(g)}'`;
  const lines = [];
  if (undeclared.length === n) lines.push(`No grid declared: measured against ${s0.gridName}${s0.built && (s0.built[0] !== g.w || s0.built[1] !== g.h) ? ` (slides are built at ${s0.built.join(" × ")}; grid.py fit gives them a grid of their own)` : ""}. Paste on every slide: data-canvas ${dataGrid}`);
  else if (undeclared.length) lines.push(`No grid declared on ${plural(undeclared.length, "slide")} (${runs(undeclared)}). Paste: data-canvas ${dataGrid}`);
  lines.push(`Look first: ${shown(join(OUT, "contact.png"))} (6 across)  ·  ${shown(join(OUT, "look", "slide-NN.jpg"))} (1600 wide)`);
  lines.push(`Deck      ${plural(n, "slide")} · grid ${undeclared.length === n ? "not declared" : `declared: ${s0.gridName === "custom" ? `custom ${g.w} × ${g.h}, ${g.cols} × ${g.rows}` : s0.gridName}`} · grounds ${grounds.length}${grounds.length ? ` (${grounds.slice(0, 4).map((q) => `${hex(q.rgb)} ${tone(q.rgb)} on ${runs(q.slides)}`).join(", ")}${grounds.length > 4 ? ` +${grounds.length - 4}` : ""})` : ""}`
    + ` · skeletons ${groups.length} distinct, longest run ${longest}${longest > 1 ? ` (slides ${runEnd - longest + 2}–${runEnd + 1})` : ""}`);
  const byRole = TYPE.map(([role]) => [role, used.filter((z) => roleOf(z) === role)]).filter(([, z]) => z.length).map(([role, z]) => `${role} ${few(z, 6)}`);
  lines.push(`Type      sizes in use: ${byRole.join(" · ") || "none on the type table"}${offTable.length ? ` · off the table ${few(offTable)}` : ""} · smallest ${used[0] ?? "–"} · biggest ${biggest} on slide ${biggest ? [...sizes.get(biggest).slides][0] : "–"} · events (Display, ${Math.round(160 * k)} and up): ${events.length ? `slides ${runs(events)}` : "none"}`);
  lines.push(`Voice     ${voiceList.length ? `${plural(voiceList.length, "display setting")} (Lead, Title and Display, ${Math.round(48 * k)} px and up): ${voiceList.slice(0, 4).map(([v, sl]) => `${v} on ${runs([...sl])}`).join(" · ")}${voiceList.length > 4 ? ` · +${voiceList.length - 4}` : ""}` : `no type of ${Math.round(48 * k)} px or more`}`);
  if (voiceList.length > 1) defaults.unshift([`more than one display voice (${voiceList.length} settings)`, []]);
  if (sys.length >= 2) lines.push(`Constants title line at ${plural(lines_.length, "height")} on ${sys.length} system slides: ${lines_.slice(0, 4).map((c) => `${c.stands || (/of r/.test(lineName(c.baseline)) && !/of r/.test(lineName(c.capTop))) ? `baseline ${lineName(c.baseline)}` : `cap-top ${lineName(c.capTop)}`} on ${runs(c.slides)}`).join(", ")}${lines_.length > 4 ? ` +${lines_.length - 4}` : ""}`
    + (columns.length ? ` · text column at ${plural(columns.length, "edge")}: ${columns.slice(0, 4).map((c) => `${colName(c)} on ${runs(c.slides)}`).join(", ")}${columns.length > 4 ? ` +${columns.length - 4}` : ""}` : ""));
  const thumbs = on((s) => s.thumbnails.length), crowd = on((s) => s.loosePictures > 2);
  // The cinematic quotas at a glance: a film, TV, music or advertising deck wants a full bleed on a slide in
  // three and a picture on half the canvas on two slides in three.
  lines.push(`Pictures  share ${pct(slides.reduce((t, s) => t + s.share, 0) / n)} · full bleed or letterbox on ${bleeds.length} of ${n} slides, ${pct(bleeds.length / n)}${bleeds.length ? ` (${runs(bleeds)})` : ""} · a picture at 45% or more on ${half.length} of ${n}, ${pct(half.length / n)} (cinematic: a third and two-thirds)`
    + (thumbs.length ? ` · thumbnails (under a quarter of the canvas, outside a set of three or more): slides ${thumbs.map((i) => `${i} (${slides[i - 1].thumbnails.slice(0, 3).map(pct).join(", ")})`).join(", ")}` : "")
    + (crowd.length ? ` · more than two pictures outside a set: slides ${runs(crowd)}` : ""));
  const lop = on((s) => s.lopsided);
  if (lop.length) lines.push(`Balance   dead space unless it is tension on purpose (the mass to one side, nothing bleeding or answering): slides ${lop.map((i) => `${i} (${slides[i - 1].lopsided})`).join(", ")}`);
  const wide = slides.flatMap((s, i) => s.measure.filter((m) => m.cpl > 65).map((m) => `${i + 1} (${m.cpl})`)), narrow = slides.flatMap((s, i) => s.measure.filter((m) => m.cpl < 30 && m.lines >= 4 && m.size >= 32 * k).map((m) => `${i + 1} (${m.cpl})`));
  const wordiest = slides.reduce((b, s, i) => (s.words > slides[b].words ? i : b), 0), wordy = on((s) => s.words > 70);
  lines.push(`Words     most ${slides[wordiest].words} (slide ${wordiest + 1})${wordy.length ? ` · over 70: slides ${runs(wordy)}` : ""}`
    + (wide.length ? ` · lines over 65 characters: slides ${[...new Set(wide)].join(", ")}` : "") + (narrow.length ? ` · lines under 30 characters: slides ${[...new Set(narrow)].join(", ")}` : ""));
  if (drift.length) lines.push(`Gaps      drift (one relation, several gaps): ${drift.slice(0, 4).join(" · ")}${drift.length > 4 ? ` · +${drift.length - 4}` : ""}${steady.length ? ` · steady: ${steady.slice(0, 2).join(" · ")}` : ""}`);
  if (copy) lines.push(`Copy      ${copy.checked} phrases checked · ${copy.missing.length ? `${copy.missing.length} changed or missing` : "none changed"}${copy.moved.length ? ` · ${copy.moved.length} rearranged on their slide` : ""}${copy.added.length ? ` · ${copy.added.length} words not in the source (${copy.added.slice(0, 5).join(", ")}…)` : ""}`);
  lines.push(...wrap("Defaults  ", defaults.map(([name, sl]) => (sl.length ? `${name}: ${runs(sl)}` : name)), "none found"));
  if (notes.length) lines.push(...wrap("Score     ", notes, ""));
  const tail = [];
  if (pdf) tail.push(`PDF       ${shown(join(OUT, "deck.pdf"))} · ${plural(pdf.pages, "page")} for ${plural(n, "slide")} · page ${pdf.size ? pdf.size.join(" × ") : "?"} px${pdf.ok ? " · matches the canvas" : ` · MISMATCH: add @page { size: ${g.w}px ${g.h}px; margin: 0 } and break-after: page on each slide`}`);
  tail.push(`Geometry  ${system.length} systematic, ${single.length} single  (--geometry for the list)`);

  // The long form.
  const detail = ["", "Per slide   ground · skeleton · biggest · sizes · words · picture share · centre of mass (x, y) · title line · text column"];
  slides.forEach((s, i) => detail.push(`  ${String(i + 1).padStart(2)}  ${`${s.ground.tone} ${hex(s.ground.rgb)}`.padEnd(22)} ${s.skeleton}  ${String(Math.round(s.biggest)).padStart(4)}  ${String(s.sizes.length)} sizes  ${String(s.words).padStart(3)} words  ${pct(s.share).padStart(4)}${s.fullBleed ? " bleed" : "      "}`
    + `  ${s.mass ? `${pct(s.mass.x).padStart(4)} ${pct(s.mass.y).padStart(4)}` : "   –    –"}${s.lopsided ? " lopsided" : "         "}  ${s.system ? `cap-top ${s.system.capTop}, baseline ${s.system.baseline}`.padEnd(28) + (s.system.x === null ? "–" : `x ${s.system.x}`) : "–"}`));
  if (rels.size) detail.push("Gaps between stacked blocks, by relation", ...[...rels].map(([rel, list]) => `  ${rel}: ${[...new Set(list.map((p) => p.gap))].sort((a, b) => a - b).join(", ")} px on slides ${runs(list.map((p) => p.slide))}`));
  if (offUnit.length) detail.push(`Gaps off the ${Math.round(8 * k)} px unit (${offUnit.length})`, ...offUnit.slice(0, 20));
  if (voiceList.length) detail.push("Voice, in full", ...voiceList.map(([v, sl]) => `  ${v}: slides ${runs([...sl])}`));
  if (notes.length) detail.push("Score notes", ...notes.map((t) => "  " + t));
  if (errors.length) detail.push("Hard errors, in full", ...errors);
  if (copy && copy.moved.length) detail.push("Copy rearranged on its slide (same words, another order)", ...copy.moved.map((m) => `  "${m}"`));
  if (copy && copy.added.length) detail.push(`Words not in the source: ${copy.added.slice(0, 40).join(", ")}`);
  const what = (f) => `${f.check}${f.edge ? ` ${f.edge}` : ""}${f.off !== undefined ? ` ${f.off > 0 ? "+" : ""}${Math.round(f.off)} px` : ""}${f.check === "leading" ? ` ${f.value ?? "not set"}` : ""}`;
  const who = (items) => [...new Set(items.map((f) => told(f.id)))].slice(0, 3).join(", ");
  detail.push(`Geometry, systematic (${system.length}): the same miss on several slides`);
  system.sort((a, b) => b.items.length - a.items.length).forEach((e) => detail.push(`  ${what(e.f)}: ${e.items.length}× on slides ${runs([...e.slides])} (${who(e.items)})`));
  detail.push(`Geometry, single (${single.length})`);
  const rows = [...geo.values()].filter((e) => !isSystem(e)).flatMap((e) => [...e.slides].map((sl) => ({ sl, items: e.items.filter((f) => f.slide === sl) }))).sort((a, b) => a.sl - b.sl);
  rows.slice(0, 80).forEach(({ sl, items }) => detail.push(items.length > 1 ? `  ${String(sl).padStart(2)}  ${what(items[0])}: ${items.length}× (${who(items)})`
    : `  ${String(sl).padStart(2)}  ${what(items[0])}: ${items[0].id}${items[0].note && !["leading", "text-top"].includes(items[0].check) ? ` (${items[0].note})` : ""}`));
  if (rows.length > 80) detail.push(`  … ${rows.length - 80} more in ${shown(join(OUT, "audit.json"))}`);

  const summary = { slides: n, grid: s0.gridName, gridDeclared: !undeclared.length, canvas: [g.w, g.h], smallestText: used[0] ?? null, biggestText: biggest,
    bodySize: [...sizes].filter(([z]) => z < 44 * k).sort((a, b) => b[1].chars - a[1].chars)[0]?.[0] ?? null, sizes: used, offTableSizes: offTable, skeletons: groups.length, longestRun: longest,
    grounds: grounds.map((q) => ({ colour: hex(q.rgb), tone: tone(q.rgb), slides: q.slides })), pictureShare: +(slides.reduce((t, s) => t + s.share, 0) / n).toFixed(2), fullBleeds: bleeds.length, fullBleedShare: +(bleeds.length / n).toFixed(2), halfPictureSlides: half.length, halfPictureShare: +(half.length / n).toFixed(2),
    events, thumbnails: thumbs, lopsided: lop, voices: voiceList.map(([v, sl]) => ({ setting: v, slides: [...sl] })),
    gaps: { steady, drift, offUnit: offUnit.length, headingFloats: floats },
    constants: { systemSlides: sys.map((t) => t.i), titleLines: lines_.map((c) => ({ capTop: c.capTop, baseline: c.baseline, slides: c.slides })), textColumns: columns, titleLineMoves: moved },
    mostWords: slides[wordiest].words, defaults: Object.fromEntries(defaults), fallbackFonts: [...missing.keys()], scoreNotes: notes, hardErrors: hardCount, geometry: { systematic: system.length, single: single.length }, copy, pdf };
  return { lines, errors, tail, detail, summary };
}

/* ====================================================================== web ====================================================================== */
const SPACING_CSS = "* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }";
const FONT_URLS = ["*.woff2*", "*.woff*", "*.ttf*", "*.otf*", "*fonts.googleapis.com*", "*fonts.gstatic.com*", "*use.typekit.net*", "*fonts.bunny.net*"];

async function web() {
  const probesFile = findBeside("probes.js", "../skills/site-layout/scripts") || fail("web mode needs probes.js beside look.mjs (it ships with the site-layout skill).");
  const probesSrc = readFileSync(probesFile, "utf8");
  const widths = [...new Set(String(opt("widths", "320,390,768,1024,1440,1920")).split(",").map(Number).filter(Boolean))].sort((a, b) => a - b);
  makeOut();
  const c = await launch(), T = {}, key = [390, 1440];
  const load = async (w, h, after) => {
    const phone = w < 600 || h < 500;
    await c.size(w, h, phone ? 2 : 1, phone); await c.go(URL_);
    if (after) await c.js(after);
    await c.js(probesSrc + "; true");
  };
  const wake = () => c.js(`(async () => { const h = document.documentElement.scrollHeight; for (let y = 0; y < h; y += innerHeight) { scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } scrollTo(0, 0); await new Promise(r => setTimeout(r, 200)); return true; })()`);
  // Base run: every width, with the first screens and page slices at 390 and 1440.
  T.base = {}; const slices = {}; let clamps, bands, defaults, keyboard, phoneBands, gaps;
  for (const w of [...new Set([...widths, ...key])].sort((a, b) => a - b)) {
    const h = w === 390 ? 844 : 900, shots = key.includes(w);
    await load(w, h);
    if (shots) await c.shot(join(OUT, `first-${w}.png`), { beyond: false });
    const before = shots ? await c.js("pd.defaults()") : null;  // before any scrolling: what is still hidden
    if (shots) await wake();
    const r = (T.base[w] = await c.js("pd.report()"));
    if (!shots) continue;
    if (w === 1440) { clamps = await c.js("pd.clamps()"); bands = await c.js("pd.bands()"); gaps = await c.js("pd.gaps()"); defaults = before; } else phoneBands = await c.js("pd.bands()");
    // Slices 2000 px tall: 1000 CSS px a slice at 2× on the phone, 2000 at 1× on the desktop.
    const per = w < 600 ? 1000 : 2000; slices[w] = Math.ceil(r.height / per);
    for (let i = 0; i < slices[w] && i < 30; i++) await c.shot(join(OUT, `page-${w}-${nn(i + 1)}.jpg`), { clip: { x: 0, y: i * per, width: w, height: Math.min(per, r.height - i * per), scale: 1 }, format: "jpeg", quality: 82 });
    // Contrast: hide the text, shoot the page in tiles, read the pixels behind each text box.
    await c.js(addStyle("look-hide-text", HIDE_TEXT("body")));
    r.contrast = []; const scale = 0.5;
    for (let y = 0; y < r.height && y < 40000; y += 4000) {
      const img = decodePNG(await c.shot(null, { clip: { x: 0, y, width: w, height: Math.min(4000, r.height - y), scale } }));
      r.contrast.push(...contrastPass(r.text, img, { scale: img.w / w, oy: y, large: (b) => b.size >= 40 }).filter((f) => f.hard));
    }
    await c.js(dropStyle("look-hide-text"));
    if (w === 1440) {  // keyboard: tab through the page
      await c.js("scrollTo(0, 0); document.activeElement && document.activeElement.blur(); pd.seen.clear(); true");
      const total = await c.js("pd.controls().length"), stops = [];
      for (let i = 0; i < Math.min(100, total + 6); i++) {
        for (const type of ["rawKeyDown", "keyUp"]) await c.send("Input.dispatchKeyEvent", { type, key: "Tab", code: "Tab", windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9 });
        const f = await c.js("pd.step()");
        if (!f || f.again) break;  // focus left the page, or came round again
        stops.push(f);
      }
      keyboard = { controls: total, stops: stops.length, unreached: await c.js("pd.unreached()"), noRing: [...new Set(stops.filter((s) => !s.ring).map((s) => s.el))], covered: [...new Set(stops.filter((s) => s.obscured).map((s) => s.el))],
        backJumps: stops.filter((s, i) => i && s.y < stops[i - 1].y - 200).length };
    }
  }
  await load(844, 390); await c.shot(join(OUT, "first-844x390.png"), { beyond: false });
  T.base["844x390"] = await c.js("pd.report()");
  // Stress passes at 390 and 1440.
  const pass = async (name, after) => { T[name] = {}; for (const w of key) { await load(w, w === 390 ? 844 : 900, after); const extra = name === "motion-off" ? await c.js("({ hidden: pd.defaults().fadeIn, moving: document.getAnimations().filter(a => a.playState === 'running').length })") : {};
    await wake(); T[name][w] = Object.assign(await c.js("pd.report()"), extra); await c.shot(join(OUT, `pass-${name}-${w}.jpg`), { beyond: false, format: "jpeg", quality: 80 }); } };
  const big = await c.send("Page.setFontSizes", { fontSizes: { standard: 32, fixed: 26 } }).then(() => true, () => false);
  if (big) { await pass("text-200"); await c.send("Page.setFontSizes", { fontSizes: { standard: 16, fixed: 13 } }); }
  await pass("text-spacing", addStyle("look-spacing", SPACING_CSS) + ".valueOf() && new Promise(r => setTimeout(() => r(true), 150))");
  await c.send("Network.setBlockedURLs", { urls: FONT_URLS }); await pass("fonts-blocked"); await c.send("Network.setBlockedURLs", { urls: [] });
  await c.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] }); await pass("motion-off"); await c.send("Emulation.setEmulatedMedia", { features: [] });
  c.close();

  const R = scoreWeb({ T, widths, slices, clamps, bands, phoneBands, defaults, keyboard, big, gaps });
  for (const p of Object.values(T)) for (const r of Object.values(p)) delete r.text;
  writeFileSync(join(OUT, "web.json"), JSON.stringify({ summary: R.summary, clamps, bands, gaps, defaults, keyboard, passes: T }, null, 1));
  if (opt("json", false) === true) console.log(JSON.stringify({ summary: R.summary, clamps, bands, defaults, keyboard }, null, 1));
  else { printReport(R.lines, R.errors, R.tail); if (opt("detail", false) === true || opt("geometry", false) === true) console.log(R.detail.join("\n")); }
  process.exit(opt("strict", false) === true && R.summary.hardErrors > 0 ? 1 : 0);
}

function scoreWeb({ T, widths, slices, clamps, bands, phoneBands, defaults, keyboard, big, gaps }) {
  const base = T.base, d = base[1440], m = base[390], errors = [], detail = [""], list = (a, n = 3) => a.slice(0, n).join(", ") + (a.length > n ? ` +${a.length - n}` : "");
  const err = (check, text) => errors.push(`  ${check.padEnd(14)} ${text}`);
  const everyWidth = Object.keys(base);
  // Bands: span and ground of each, in page order. Spans are the page grid's own words (full, wide, content,
  // bleed) when the page names them; else columns in 24ths of the window.
  const B = bands.list, spans = B.map((b) => b.span), tones = B.map((b) => (b.picture ? "picture" : tone(b.ground)));
  let run = 1, longest = 1, end = 0; for (let i = 1; i < spans.length; i++) { run = spans[i] === spans[i - 1] ? run + 1 : 1; if (run > longest) { longest = run; end = i; } }
  let dry = 0, driest = 0; for (const b of B) { dry = b.span === "full" ? 0 : dry + b.screens; driest = Math.max(driest, dry); }  // screens scrolled with no full band
  // Voice: the display settings in use at 1440 on every heading of Lead size or more and on all type of Title
  // size and up. A page speaks in one: one family, one width, one weight.
  const voices = new Map(), faces = new Map(), fellBack = new Map();
  const OS_FACE = /^(helvetica( neue)?|arial( narrow| black)?|segoe ui.*|roboto.*|sf (pro|mono|compact).*|san francisco|new york|georgia|times( new roman)?|courier( new)?|menlo|monaco|consolas|verdana|tahoma|trebuchet ms|palatino.*|book antiqua|iowan old style|charter|avenir( next)?( condensed)?|futura|gill sans|optima|baskerville|didot|garamond|cambria|calibri|candara|constantia|corbel|franklin gothic.*|lucida.*|impact|noto .*|liberation .*|dejavu .*|ubuntu.*|cantarell)$/i;
  for (const b of d.text || []) {
    if (b.chars < 2 || !b.face) continue;
    const large = b.size >= WEB_ROLES[2][1] || (b.heading && b.size >= WEB_ROLES[1][1]);
    if (large) voices.set(voiceOf(b), (voices.get(voiceOf(b)) || 0) + 1);
    const why = reflex(b, large);
    if (why) { const name = reflexName(b, why); faces.set(name, (faces.get(name) || 0) + 1); }
    // A face that was named and not drawn: an error when the page declares it, or when no system carries it.
    if (b.missing && (b.declared || !OS_FACE.test(b.missing))) { const e = fellBack.get(b.missing) || fellBack.set(b.missing, { drew: b.face, ids: [] }).get(b.missing); if (!e.ids.includes(b.id)) e.ids.push(b.id); }
  }
  const voiceList = [...voices].sort((a, b) => b[1] - a[1]);
  const atRole = (role) => (d.text || []).filter((b) => b.chars >= 2 && webRole(b.size) === role);
  const grounds = [...new Set(tones.filter((t) => t !== "picture"))], creamy = B.some((b) => !b.picture && cream(b.ground));
  // Type by role at 1440, and how much each grows when the reader doubles the text size.
  const reading = (role) => /^(p|li|dd|dt|blockquote|figcaption|small|label|a|button)\b/.test(role);
  const gains = big ? Object.entries(d.sizes).filter(([r]) => T["text-200"][1440].sizes[r]).map(([r, z]) => ({ role: r, base: z, gain: +(T["text-200"][1440].sizes[r] / z).toFixed(2) })) : [];
  const readGains = gains.filter((x) => reading(x.role) && x.base <= 24), headGains = gains.filter((x) => /^h[1-4]\b/.test(x.role)), slow = readGains.filter((x) => x.gain < 1.745);
  const range = (a) => (a.length ? `×${Math.min(...a.map((x) => x.gain)).toFixed(2)}–${Math.max(...a.map((x) => x.gain)).toFixed(2)}` : "–");
  // Clamp analysis.
  const fluid = clamps.sizes.filter((s) => s.kind === "clamp").sort((a, b) => a.max - b.max), unsafe = clamps.sizes.filter((s) => s.issues && s.issues.length), px = clamps.sizes.filter((s) => s.kind === "px");
  const worst = fluid.slice().sort((a, b) => b.ratio - a.ratio)[0], r0 = (v) => Math.round(v);

  // Hard errors.
  const scroll = everyWidth.filter((w) => base[w].overflow.fail); if (scroll.length) err("sideways-scroll", `at ${scroll.join(", ")}: ${list(base[scroll[0]].overflow.hints)}`);
  const clipped = new Map(); everyWidth.forEach((w) => base[w].clipped.forEach((e) => (clipped.get(e) || clipped.set(e, []).get(e)).push(w)));
  if (clipped.size) err("clipped", list([...clipped].map(([e, w]) => `${e} at ${w.join("/")}`), 4));
  const over = new Map(); everyWidth.forEach((w) => base[w].overlaps.forEach((e) => (over.get(e) || over.set(e, []).get(e)).push(w)));
  if (over.size) err("overlap", list([...over].map(([e, w]) => `${e} at ${w.join("/")}`), 3));
  const small = [...new Set(everyWidth.flatMap((w) => base[w].small))]; if (small.length) err("small-text", `under 13 px: ${list(small, 5)}`);
  for (const s of unsafe.filter((s) => s.kind === "clamp")) err("clamp", `${s.sel}: ${s.issues.join("; ")} — ${s.value}`);
  const vpOnly = clamps.sizes.filter((s) => s.kind === "viewport-only" || (s.kind === "fluid")); if (vpOnly.length) err("viewport-size", `${list(vpOnly.map((s) => `${s.sel} (${s.value})`), 4)}: no rem floor, ignores zoom`);
  if (big) { const fresh = [390, 1440].flatMap((w) => T["text-200"][w].clipped.filter((e) => !base[w].clipped.includes(e)).map((e) => `${e} at ${w}`)); if (fresh.length) err("fixed-height", `text cut off when text is doubled: ${list(fresh, 4)}`); }
  const long = everyWidth.flatMap((w) => base[w].measure.filter((x) => x.max > 85).map((x) => `${x.el} ${x.max} at ${w}`)); if (long.length) err("long-lines", `over 85 characters: ${list(long, 3)}`);
  const low = new Map(); [390, 1440].forEach((w) => (base[w].contrast || []).forEach((f) => { const e = low.get(f.id) || { v: f.value, need: f.need, w: [] }; e.v = Math.min(e.v, f.value); if (!e.w.includes(w)) e.w.push(w); low.set(f.id, e); }));
  [...low].sort((a, b) => a[1].v - b[1].v).slice(0, 4).forEach(([id, e]) => err("low-contrast", `${id} ${e.v.toFixed(1)}:1 (needs ${e.need}:1) at ${e.w.join("/")}`)); if (low.size > 4) err("low-contrast", `… ${low.size - 4} more`);
  fellBack.forEach((e, name) => err("font-fallback", `${name} did not load: ${e.drew} was drawn in its place (${list(e.ids, 3)})`));
  if (clamps.bareFr.length) err("bare-fr", `fr track without minmax(0, …): ${list(clamps.bareFr, 4)}`);
  if (keyboard && keyboard.unreached.length) err("keyboard", `not reached with Tab: ${list(keyboard.unreached, 4)}`);
  if (keyboard && keyboard.noRing.length) err("focus-ring", `no visible focus on ${list(keyboard.noRing, 4)}`);

  const lines = [`Look first, in ${shown(OUT) || "."}: first-390.png · first-1440.png · first-844x390.png  ·  page slices page-390-NN.jpg (${slices[390]}) · page-1440-NN.jpg (${slices[1440]})`];
  lines.push(`Page      ${plural(B.length, "band")} · ${bands.screens} screens at 1440, ${phoneBands ? phoneBands.screens : "?"} at 390 · spans${bands.named ? "" : " (none named: columns in 24ths)"} ${spans.slice(0, 14).join(" · ") || "–"}${spans.length > 14 ? " …" : ""} · longest run on one span ${longest}${longest > 2 ? ` (bands ${end - longest + 2}–${end + 1})` : ""}`
    + ` · longest stretch with no full band ${+driest.toFixed(1)} screens · grounds ${grounds.length}${grounds.length ? ` (${grounds.join(", ")})` : ""} · nav links ${bands.nav}`);
  const typeAt = (r, roles) => {  // body is the size that carries the most characters
    if (!r.text || !r.text.length) return "no text";
    const by = new Map(); r.text.forEach((b) => by.set(b.size, (by.get(b.size) || 0) + b.chars));
    const sorted = r.text.slice().sort((a, b) => a.size - b.size), r1 = (v) => Math.round(v * 10) / 10, top = sorted[sorted.length - 1];
    return `body ${r1([...by].sort((a, b) => b[1] - a[1])[0][0])} · smallest ${r1(sorted[0].size)} (${sorted[0].id}) · biggest ${r1(top.size)} (${top.id}${roles ? `, ${webRole(top.size)} size` : ""}) · ${new Set(r.text.map((b) => Math.round(b.size))).size} sizes`;
  };
  lines.push(`Type      at 1440: ${typeAt(d, true)} · blocks at Hero size ${atRole("Hero").length}, at Display size ${atRole("Display").length}  ·  at 390: ${typeAt(m)}`);
  lines.push(`Voice     ${voiceList.length ? `${plural(voiceList.length, "display setting")} (headings, and all type from Title size up, at 1440): ${voiceList.slice(0, 4).map(([v, c]) => `${v} ×${c}`).join(" · ")}${voiceList.length > 4 ? ` · +${voiceList.length - 4}` : ""}` : "no headings and no type at Title size or larger"}`);
  lines.push(`Clamp     ${fluid.length} fluid sizes of ${clamps.sizes.length}${fluid.length ? `: ${fluid.slice(0, 8).map((s) => `${s.role} ${r0(s.min)}–${r0(s.max)}`).join(" · ")}` : ""}${worst ? ` · max ÷ min up to ${worst.ratio} (${worst.sel})` : ""} · unsafe ${unsafe.length} · fixed px sizes ${px.length}`);
  if (big) lines.push(`Text 200% reading text grows ${range(readGains)} (needs ×1.75${slow.length ? `; slow: ${list(slow.map((x) => `${x.role} ×${x.gain}`))}` : ""}) · headings ${range(headGains)}`);
  const meas = (r) => { const v = r.measure.map((x) => Math.round(x.avg)), lo = Math.min(...v), hi = Math.max(...v); return !v.length ? "–" : lo === hi ? `${lo}` : `${lo}–${hi}`; };
  lines.push(`Measure   characters a line: ${meas(d)} at 1440 (want 55–75) · ${meas(m)} at 390 (want 35–50)`);
  // Gaps at 1440: one relation, one gap. More than 4 px apart is drift; off half the rhythm unit is a detail.
  const rels = new Map(); gaps.pairs.forEach((p) => { const key = `${p.rel} (${p.tags})`; (rels.get(key) || rels.set(key, []).get(key)).push(p); });
  const steady = [], drift = [], halfUnit = gaps.unit / 2, offUnit = [];
  for (const [rel, items] of [...rels].sort((a, b) => b[1].length - a[1].length)) {
    const values = [...new Set(items.map((p) => p.gap))].sort((a, b) => a - b), groups = values.reduce((out, v) => (out.length && v - out[out.length - 1][0] <= 4 ? out[out.length - 1].push(v) : out.push([v]), out), []);
    if (groups.length > 1) drift.push(`${rel} ${groups.map((q) => q[0]).slice(0, 6).join("/")}${groups.length > 6 ? "/…" : ""}`);
    else if (items.length > 1) steady.push(`${rel} ${values[0]} (×${items.length})`);
    if (halfUnit) items.filter((p) => p.gap > 2 && Math.abs(p.gap / halfUnit - Math.round(p.gap / halfUnit)) * halfUnit > 1.5).forEach((p) => offUnit.push(`${rel} ${p.gap} px (${p.a} → ${p.b})`));
  }
  if (drift.length || gaps.floats.length) lines.push(`Gaps      ${drift.length ? `drift (one relation, several gaps): ${drift.slice(0, 4).join(" · ")}${drift.length > 4 ? ` · +${drift.length - 4}` : ""}` : "no drift"}${steady.length ? ` · steady: ${steady.slice(0, 2).join(" · ")}` : ""}`
    + (gaps.floats.length ? ` · heading floats, closer to what came before: ${list(gaps.floats, 3)}` : "") + (gaps.unit ? ` · rhythm unit ${gaps.unit} px` : ""));
  if (gaps.margin.type.length || gaps.margin.pictures.length) lines.push(`Margins   ${[gaps.margin.type.length ? `type in the page margin: ${list(gaps.margin.type, 3)}` : "", gaps.margin.pictures.length ? `picture edge in the margin, short of the window edge: ${list(gaps.margin.pictures, 3)}` : ""].filter(Boolean).join(" · ")}`);
  const crops = [390, 1440].flatMap((w) => base[w].crops.filter((x) => Math.max(x.cropX || 0, x.cropY || 0) > 0.4).map((x) => `${x.el} ${Math.round(Math.max(x.cropX, x.cropY) * 100)}% at ${w}`));
  lines.push(`Pictures  ${plural(d.crops.length, "image")} · cropped over 40%: ${crops.length ? list(crops) : "none"} · without width and height: ${d.crops.filter((x) => !x.sized).length} · without alt: ${d.crops.filter((x) => !x.alt).length}`);
  const stress = [];
  for (const [name, label] of [["text-200", "text 200%"], ["text-spacing", "text-spacing"], ["fonts-blocked", "fonts blocked"], ["motion-off", "motion off"]]) {
    if (!T[name]) continue; const bits = [];
    for (const w of [390, 1440]) {
      const r = T[name][w], b = base[w];
      if (r.overflow.fail && !b.overflow.fail) bits.push(`scrolls sideways at ${w}`);
      const cl = r.clipped.filter((e) => !b.clipped.includes(e)); if (cl.length) bits.push(`clipped at ${w}: ${list(cl, 2)}`);
      const ov = r.overlaps.filter((e) => !b.overlaps.includes(e)); if (ov.length) bits.push(`overlap at ${w}: ${list(ov, 1)}`);
      if (name === "fonts-blocked") { const moved = r.heads.filter((h, i) => b.heads[i] && b.heads[i].el === h.el && Math.abs(h.lines - b.heads[i].lines) > 1).map((h, i) => `${h.el} ${b.heads[r.heads.indexOf(h)].lines}→${h.lines} lines`); if (moved.length) bits.push(`at ${w}: ${list(moved, 2)}`); }
      if (name === "motion-off" && (r.hidden || r.moving)) bits.push(`at ${w}: ${r.hidden} still hidden until scroll, ${r.moving} still moving`);
    }
    stress.push(`${label}: ${bits.length ? bits.join("; ") : "ok"}`);
  }
  lines.push(`Stress    ${stress.join(" · ")}`);
  if (keyboard) lines.push(`Keyboard  ${keyboard.stops} stops for ${plural(keyboard.controls, "control")} · no focus ring: ${keyboard.noRing.length} · covered: ${keyboard.covered.length} · order jumps back: ${keyboard.backJumps}`);
  const D = [];
  if (voiceList.length > 1) D.push(`more than one display voice (${voiceList.length} settings)`);
  faces.forEach((count, name) => D.push(`${name} ×${count}`));
  if (creamy) D.push("cream ground");
  if (defaults.accent.length) D.push(`accent word in heading (${list(defaults.accent.map((a) => a.split(" ")[0]), 2)})`);
  if (defaults.headings >= 2 && defaults.labels.length >= defaults.headings / 2) D.push(`small label above section headings${defaults.numbered >= 2 ? ", numbered" : ""} (${defaults.labels.length} of ${defaults.headings})`);
  else if (defaults.numberedLabels >= 3) D.push(`numbered labels (${defaults.numberedLabels})`);
  if (defaults.mono.length) D.push(`monospace labels (${list(defaults.mono, 2)}; a suspect unless the device is typewritten)`);
  if (defaults.pills.length) D.push(`pill shapes (${list(defaults.pills, 2)})`);
  if (bands.nav > 4) D.push(`${bands.nav} navigation links`);
  if (defaults.cards.length) D.push(`equal cards (${list(defaults.cards, 1)})`);
  if (defaults.centredHero) D.push(`centred hero title on a picture (${defaults.centredHero})`);
  if (B.length >= 4 && longest >= Math.max(4, B.length * 0.6)) D.push("one span for nearly every band");
  if (defaults.fadeIn >= 3) D.push(`${defaults.fadeIn} elements hidden until scrolled to`);
  lines.push(...wrap("Defaults  ", D, "none found"));
  const tail = [`Detail    every width and pass: --detail · data: ${shown(join(OUT, "web.json"))}`];

  detail.push("Bands at 1440   span · ground · screens · biggest type");
  B.forEach((b, i) => detail.push(`  ${String(i + 1).padStart(2)}  ${b.el.padEnd(28)} ${b.span.padEnd(6)} ${(b.picture ? "picture" : `${tones[i]} ${hex(b.ground)}`).padEnd(22)} ${String(b.screens).padStart(5)}  ${b.biggest}`));
  if (rels.size) detail.push("Gaps between stacked blocks at 1440, by relation", ...[...rels].map(([rel, items]) => `  ${rel}: ${[...new Set(items.map((p) => p.gap))].sort((a, b) => a - b).slice(0, 12).join(", ")} px (×${items.length})`));
  if (offUnit.length) detail.push(`Gaps off half the rhythm unit (${halfUnit} px): ${offUnit.length}`, ...offUnit.slice(0, 15).map((t) => "  " + t));
  detail.push("Font sizes in the stylesheets");
  clamps.sizes.forEach((s) => detail.push(`  ${s.sel.padEnd(30)} ${s.value}${s.ratio && s.ratio !== 1 ? `   max ÷ min ${s.ratio}` : ""}${s.issues && s.issues.length ? `   ← ${s.issues.join("; ")}` : ""}`));
  if (gains.length) { detail.push("Size by role at 1440, and gain with text at 200%"); gains.sort((a, b) => b.base - a.base).forEach((x) => detail.push(`  ${x.role.padEnd(30)} ${String(x.base).padStart(6)} px   ×${x.gain}`)); }
  for (const [name, byW] of Object.entries(T)) {
    detail.push(`Pass: ${name}`);
    for (const [w, r] of Object.entries(byW)) {
      const bits = [];
      if (r.overflow.fail) bits.push(`scrolls sideways ${r.overflow.scrollWidth - r.overflow.clientWidth} px (${list(r.overflow.hints, 3)})`);
      if (r.clipped.length) bits.push(`clipped: ${list(r.clipped, 4)}`);
      if (r.overlaps.length) bits.push(`overlaps: ${list(r.overlaps, 3)}`);
      if (r.small.length) bits.push(`under 13 px: ${list(r.small, 3)}`);
      if (r.measure.length) bits.push(`measure ${r.measure.map((x) => `${x.el} ${x.avg} (max ${x.max})`).slice(0, 3).join(", ")}`);
      detail.push(`  ${String(w).padStart(7)}  ${bits.length ? bits.join(" | ") : "ok"}`);
    }
  }
  if (keyboard) detail.push(`Keyboard: ${keyboard.stops} stops, ${keyboard.controls} controls; not reached: ${keyboard.unreached.join(", ") || "none"}; no ring: ${keyboard.noRing.join(", ") || "none"}; covered: ${keyboard.covered.join(", ") || "none"}`);
  detail.push("Not proven here: other browser engines, screen readers, real zoom on a real phone, how the page feels to scroll.");

  const summary = { bands: B.length, spans, spansNamed: !!bands.named, longestSpanRun: longest, screensWithNoFullBand: +driest.toFixed(1), voices: voiceList.map(([setting, blocks]) => ({ setting, blocks })), gaps: { steady, drift, offUnit: offUnit.length, headingFloats: gaps.floats, rhythmUnit: gaps.unit }, margins: gaps.margin, fallbackFonts: [...fellBack.keys()], grounds, navLinks: bands.nav, screens: bands.screens, sizes: d.sizes, smallestText: Math.min(...Object.values(d.sizes), ...Object.values(m.sizes)),
    fluidSizes: fluid.length, worstClampRatio: worst ? worst.ratio : null, unsafeSizes: unsafe.length, readingGainAt200: readGains.length ? Math.min(...readGains.map((x) => x.gain)) : null,
    measure: { 1440: d.measure, 390: m.measure }, defaults: D, hardErrors: errors.length, keyboard };
  return { lines, errors, tail, detail, summary };
}

(mode === "deck" ? deck() : web()).catch((e) => { console.error(/^Chrome/.test(e.message) ? e.message : e.stack || e.message); process.exit(1); });
