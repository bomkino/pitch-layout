/* grid-overlay.js: draws the slide grid over HTML slides and measures them against it.
 *
 * Use      <script src="grid-overlay.js" defer></script>, with each slide marked
 *          <section data-canvas data-grid='{"w":2576,"h":1080,"cols":24,"rows":12,"ml":96,"mt":64,"mr":96,"mb":64,"gx":16,"gy":8}'>
 *          (or set window.GRID to that object once). With no grid declared, a preset is assumed from the slide's shape.
 * Keys     g grid · b 8 px lines · a audit outlines · Shift+G all off.
 * Console  GridKit.audit() returns, per slide: boxes, findings and facts. look.mjs turns them into its report.
 *          GridKit.solo(i) shows slide i alone, as built (a hidden slide takes a visible sibling's display); solo(-1) undoes it.
 *          Findings marked hard are errors (small, clipped, colliding or off-canvas text). The rest is geometry:
 *          left edges on column starts, right edges on column ends, tops on row starts, bottoms on row ends.
 *          Each text box also carries the face that was drawn: family, width class, weight, and whether it fell back.
 * Skip     data-grid-ignore on an element leaves it and its children out of the audit.
 * Coordinates are native canvas pixels even when the slide is scaled to fit the window.
 */
(function () {
  "use strict";
  // Keep in step with the presets in look.mjs and grid.py.
  const PRESETS = {
    cinemascope: { w: 2576, h: 1080, cols: 24, rows: 12, ml: 96, mt: 64, mr: 96, mb: 64, gx: 16, gy: 8 },
    widescreen: { w: 1920, h: 1080, cols: 24, rows: 12, ml: 104, mt: 64, mr: 104, mb: 64, gx: 16, gy: 8 },
    standard: { w: 1440, h: 1080, cols: 18, rows: 12, ml: 80, mt: 64, mr: 80, mb: 64, gx: 16, gy: 8 },
    square: { w: 1080, h: 1080, cols: 12, rows: 12, ml: 68, mt: 64, mr: 68, mb: 64, gx: 16, gy: 8 },
  };
  const KEYS = ["w", "h", "cols", "rows", "ml", "mt", "mr", "mb", "gx", "gy"];
  const OPT = Object.assign({ tolerance: 0.5, near: 12, rowTolerance: 4, unit: 8 }, window.GRID_AUDIT || {});
  const MEDIA_SEL = "img,video,canvas,picture,iframe,svg:not([data-grid-overlay]),figure,[data-box],[role=img]";
  const SKIP_SEL = "[data-grid-overlay],[data-grid-ignore],script,style,template,noscript";
  const GENERIC = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-serif|ui-sans-serif|ui-monospace|ui-rounded|math|emoji|fangsong|-apple-system|blinkmacsystemfont)$/i;
  const MONO_NAME = /mono|courier|consolas|menlo|monaco|typewriter/i;
  // Faces that arrive when nothing was chosen: the browser's and the operating systems' own.
  const SYSTEM_FACE = /^(helvetica( neue)?|arial|segoe ui|roboto|sf pro( text| display)?|san francisco|\.?applesystemuifont|times( new roman)?|noto sans|liberation sans|dejavu sans|ubuntu|cantarell)$/i;
  const DISPLAY_FROM = 136;  // on a 1080-high canvas: between the largest Title (112) and the smallest Display (160)

  /* ---------- grid ---------- */
  const presetName = (g) => Object.keys(PRESETS).find((k) => KEYS.every((key) => PRESETS[k][key] === g[key])) || "custom";
  function cfg(canvas) {
    let d = null;
    if (canvas.dataset.grid) { try { d = JSON.parse(canvas.dataset.grid); } catch (e) { console.warn("grid-overlay: data-grid is not JSON", e); } }
    d = d || window.GRID || null;
    if (d) {
      const base = Object.values(PRESETS).find((p) => p.w === d.w && p.h === d.h) || PRESETS.cinemascope;
      const g = Object.assign({}, base, d);
      return Object.assign(g, { declared: true, name: presetName(g) });
    }
    // No grid declared: assume the preset nearest to the slide's own shape.
    const w = canvas.offsetWidth || 2576, h = canvas.offsetHeight || 1080;
    let best = "cinemascope", err = Infinity;
    for (const k in PRESETS) { const e = Math.abs(Math.log(w / h / (PRESETS[k].w / PRESETS[k].h))); if (e < err) { err = e; best = k; } }
    const g = Object.assign({}, PRESETS[best]);
    if (err > 0.01) { const nh = Math.round((g.w * h) / w); g.mb += nh - g.h; g.h = nh; }  // another shape: keep the canvas whole
    return Object.assign(g, { declared: false, name: best, built: [w, h] });
  }
  const geom = (g) => {
    const cw = (g.w - g.ml - g.mr - (g.cols - 1) * g.gx) / g.cols, rh = (g.h - g.mt - g.mb - (g.rows - 1) * g.gy) / g.rows;
    const cs = [], ce = [], rs = [], re = [], mid = [g.w / 2];
    for (let c = 0; c < g.cols; c++) { const x = g.ml + c * (cw + g.gx); cs.push(x); ce.push(x + cw); mid.push(x + cw / 2); if (c) mid.push(x - g.gx / 2); }
    for (let r = 0; r < g.rows; r++) { const y = g.mt + r * (rh + g.gy); rs.push(y); re.push(y + rh); }
    return { cw, rh, colStarts: cs, rowStarts: rs, rowEnds: re, left: [0, ...cs], right: [...ce, g.w], top: [0, ...rs], bottom: [...re, g.h], mid };
  };
  const canvases = () => [...document.querySelectorAll("[data-canvas]")];

  /* ---------- overlay ---------- */
  const NS = "http://www.w3.org/2000/svg";
  function overlay(canvas) {
    let svg = canvas.querySelector(":scope > svg[data-grid-overlay]");
    if (svg) return svg;
    const g = cfg(canvas), G = geom(g);
    svg = document.createElementNS(NS, "svg");
    svg.setAttribute("data-grid-overlay", "");
    svg.setAttribute("viewBox", `0 0 ${g.w} ${g.h}`);
    svg.setAttribute("aria-hidden", "true");
    for (const [k, v] of Object.entries({ position: "absolute", inset: "0", width: "100%", height: "100%", margin: "0", "pointer-events": "none", "z-index": "2147483000", display: "none", "grid-area": "auto" }))
      svg.style.setProperty(k, v, "important");
    const add = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); (parent || svg).appendChild(e); return e; };
    const grid = add("g", { "data-layer": "grid" });
    for (let c = 0; c < g.cols; c++) {
      const x = G.colStarts[c];
      add("rect", { x, y: g.mt, width: G.cw, height: g.h - g.mt - g.mb, fill: "#ff2a6d", "fill-opacity": 0.08 }, grid);
      add("text", { x: x + 4, y: Math.max(14, g.mt - 10), "font-size": 14, "font-family": "sans-serif", fill: "#ff2a6d" }, grid).textContent = c + 1;
    }
    for (let r = 0; r < g.rows; r++) {
      const y = G.rowStarts[r];
      add("rect", { x: g.ml, y, width: g.w - g.ml - g.mr, height: G.rh, fill: "none", stroke: "#2a6dff", "stroke-opacity": 0.4, "stroke-width": 1 }, grid);
      add("text", { x: Math.max(2, g.ml - 30), y: y + 16, "font-size": 14, "font-family": "sans-serif", fill: "#2a6dff" }, grid).textContent = r + 1;
    }
    add("rect", { x: g.ml, y: g.mt, width: g.w - g.ml - g.mr, height: g.h - g.mt - g.mb, fill: "none", stroke: "#ff2a6d", "stroke-width": 2, "stroke-dasharray": "8 6" }, grid);
    const base = add("g", { "data-layer": "baseline", style: "display:none" });
    for (let y = g.mt; y <= g.h - g.mb; y += OPT.unit) add("line", { x1: 0, x2: g.w, y1: y, y2: y, stroke: "#00b3a4", "stroke-opacity": 0.3, "stroke-width": 1 }, base);
    add("g", { "data-layer": "audit", style: "display:none" });
    if (getComputedStyle(canvas).position === "static") canvas.style.position = "relative";
    canvas.appendChild(svg);
    return svg;
  }
  function toggle(layer, force) {
    canvases().forEach((c) => {
      const svg = overlay(c), L = svg.querySelector(`[data-layer="${layer}"]`);
      const on = force !== undefined ? force : (svg.style.display === "none" || L.style.display === "none");
      L.style.display = on ? "" : "none";
      if (layer === "audit" && on) drawAudit(c);
      const any = [...svg.querySelectorAll("[data-layer]")].some((x) => x.style.display !== "none");
      svg.style.setProperty("display", any ? "block" : "none", "important");
    });
  }

  /* ---------- measurement ---------- */
  const scaleOf = (canvas, g) => canvas.getBoundingClientRect().width / g.w || 1;
  const visible = (el) => { const cs = getComputedStyle(el); return cs.display !== "none" && cs.visibility !== "hidden" && +cs.opacity !== 0; };
  const round1 = (v) => Math.round(v * 10) / 10;
  let ctx = null;
  const pen = () => ctx || (ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true }));
  const COLOURS = {};
  function rgba(str) {  // any CSS colour as [r, g, b, a]
    if (COLOURS[str]) return COLOURS[str];
    const m = /^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)$/.exec(str);
    if (m) return (COLOURS[str] = [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]]);
    const c = pen(); c.clearRect(0, 0, 1, 1); c.fillStyle = "#000"; c.fillStyle = str; c.fillRect(0, 0, 1, 1);
    const d = c.getImageData(0, 0, 1, 1).data;
    return (COLOURS[str] = [d[0], d[1], d[2], +(d[3] / 255).toFixed(3)]);
  }
  const METRICS = {};
  function metrics(cs) {  // ascent and cap height of the block's font, as shares of its size
    const key = `${cs.fontStyle} ${cs.fontWeight} 100px ${cs.fontFamily}`;
    if (!METRICS[key]) {
      const c = pen(); c.font = key;
      const m = c.measureText("H"), narrow = c.measureText("iiiiiiii").width, wide = c.measureText("MMMMMMMM").width;
      METRICS[key] = { asc: (m.fontBoundingBoxAscent || 90) / 100, cap: (m.actualBoundingBoxAscent || 70) / 100, mono: Math.abs(narrow - wide) < 0.5 };
    }
    return METRICS[key];
  }
  const FONT_OK = {};
  function fontLoaded(name) {  // did this family render, or did the browser fall back?
    if (name in FONT_OK) return FONT_OK[name];
    const faces = [...document.fonts].filter((f) => f.family.replace(/["']/g, "") === name);
    if (faces.length) return (FONT_OK[name] = faces.some((f) => f.status === "loaded"));
    const c = pen(), probe = "mmmmmmmmmmlli10OQ@";
    return (FONT_OK[name] = ["monospace", "serif", "sans-serif"].some((gen) => {
      c.font = `72px ${gen}`; const w0 = c.measureText(probe).width;
      c.font = `72px "${name}", ${gen}`; return Math.abs(c.measureText(probe).width - w0) > 0.01;
    }));
  }
  // The face a block was drawn in: the first family of its stack that loaded, how wide it runs and how heavy it is.
  // Width is measured, not read from the name: capitals of a normal grotesque advance about 0.66 em, a condensed
  // one under 0.57, an extra-condensed one under 0.45. A variable font's width axis shows up the same way.
  const FACES = {};
  let probe = null;
  function face(cs, fam) {
    const key = [cs.fontStyle, cs.fontWeight, cs.fontStretch, cs.fontVariationSettings, cs.fontFamily].join("|");
    if (FACES[key]) return FACES[key];
    const family = fam.find((f) => GENERIC.test(f) || fontLoaded(f)) || "serif";
    if (!probe) {
      probe = document.createElement("span"); probe.setAttribute("data-grid-overlay", ""); probe.textContent = "HAMBURGEFONSTIV";
      probe.style.cssText = "position:fixed;left:0;top:0;visibility:hidden;white-space:nowrap;pointer-events:none;font-size:100px;line-height:1;letter-spacing:0;word-spacing:0;text-transform:none";
    }
    for (const k of ["fontFamily", "fontStyle", "fontWeight", "fontStretch", "fontVariationSettings", "fontKerning"]) probe.style[k] = cs[k];
    document.body.appendChild(probe);
    const caps = probe.getBoundingClientRect().width / (15 * parseFloat(getComputedStyle(probe).fontSize));
    probe.remove();
    // Stem and serifs from the ink of I, l and the full stop: a serif I is far wider than its own full stop.
    const c = pen(); c.font = `${cs.fontStyle} ${cs.fontWeight} 100px ${cs.fontFamily}`;
    const ink = (t) => { const m = c.measureText(t); return m.actualBoundingBoxLeft + m.actualBoundingBoxRight; };
    const I = ink("I"), dot = ink(".") || 1, stem = Math.min(I, ink("l")), flat = c.measureText("HAMBURGEFONSTIV").width / 15;
    const axis = /["']wght["']\s+([\d.]+)/.exec(cs.fontVariationSettings || ""), weight = axis ? +axis[1] : +cs.fontWeight || 400, serif = I > 1.7 * dot;
    return (FACES[key] = { family, caps: Math.round(caps * 100) / 100, weight, serif,
      width: caps < 0.45 ? "extra-condensed" : caps < 0.57 ? "condensed" : caps <= 0.78 ? "normal" : "wide",
      heavy: !serif && (weight >= 600 || stem / flat >= 0.2), system: GENERIC.test(family) || SYSTEM_FACE.test(family), stretch: parseFloat(cs.fontStretch) || 100 });
  }
  // The block that owns a text node: its nearest ancestor that is not display:inline (an SVG <text> for SVG type).
  function ownerBlock(node, stop) {
    let el = node.parentElement;
    const svgText = el && el.closest("svg text");
    if (svgText) return svgText;
    while (el && el !== stop && getComputedStyle(el).display === "inline") el = el.parentElement;
    return el;
  }
  function ownNodes(el) {  // text nodes that belong to this block itself, not to blocks nested inside it
    const out = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) if (n.textContent.trim() && ownerBlock(n, el.parentElement) === el) out.push(n);
    return out;
  }
  const turned = (el, stop) => { for (let e = el; e && e !== stop; e = e.parentElement) { const t = getComputedStyle(e).transform; if (t && t !== "none") { const m = t.match(/matrix\(([^)]+)\)/); if (m && Math.abs(+m[1].split(",")[1]) > 0.01) return true; } } return false; };
  const label = (el) => {
    if (el.id) return "#" + el.id;
    const t = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 28), cls = el.getAttribute("class");
    return el.tagName.toLowerCase() + (cls && cls.trim() ? "." + cls.trim().split(/\s+/)[0] : "") + (t ? ` "${t}"` : "");
  };
  function boxOf(el, canvas, g) {
    const R = canvas.getBoundingClientRect(), r = el.getBoundingClientRect(), s = scaleOf(canvas, g);
    return { x: (r.left - R.left) / s, y: (r.top - R.top) / s, w: r.width / s, h: r.height / s };
  }
  function textBox(el, canvas, g) {
    const nodes = ownNodes(el); if (!nodes.length) return null;
    const rects = nodes.flatMap((n) => { const r = document.createRange(); r.selectNodeContents(n); return [...r.getClientRects()]; }).filter((r) => r.width > 0.5 && r.height > 0.5);
    if (!rects.length) return null;
    const R = canvas.getBoundingClientRect(), s = scaleOf(canvas, g), E = el.getBoundingClientRect();
    // Horizontal extent from the line boxes (ragged text ends where its copy ends). Vertical extent clipped to the
    // element box: inline content areas overhang it when leading is tight, and that is not a breach.
    const L = Math.min(...rects.map((r) => r.left)), Rt = Math.max(...rects.map((r) => r.right));
    const top = Math.min(...rects.map((r) => r.top)), bottom = Math.max(...rects.map((r) => r.bottom));
    const T = el === canvas ? top : Math.max(E.top, top), B = el === canvas ? bottom : Math.min(E.bottom, bottom);
    const lines = [];
    rects.sort((a, b) => a.top - b.top || a.left - b.left).forEach((r) => {
      const mid = (r.top + r.bottom) / 2, line = lines.find((l) => Math.abs(l.mid - mid) < r.height * 0.5);
      if (line) { line.left = Math.min(line.left, r.left); line.right = Math.max(line.right, r.right); line.top = Math.min(line.top, r.top); line.bottom = Math.max(line.bottom, r.bottom); }
      else lines.push({ mid, left: r.left, right: r.right, top: r.top, bottom: r.bottom });
    });
    let lone = false;  // does the last word start the last line on its own?
    if (lines.length > 1) {
      const last = nodes[nodes.length - 1], t = last.textContent.replace(/\s+$/, ""), start = t.search(/\S+$/);
      if (start >= 0) {
        const wr = document.createRange(); wr.setStart(last, start); wr.setEnd(last, t.length);
        const ll = lines[lines.length - 1], wb = wr.getBoundingClientRect();
        lone = Math.abs(wb.left - ll.left) < 2 && Math.abs((wb.top + wb.bottom) / 2 - ll.mid) < wb.height;
      }
    }
    return { x: (L - R.left) / s, y: (T - R.top) / s, w: (Rt - L) / s, h: (B - T) / s, lone, nodes,
      first: { top: (lines[0].top - R.top) / s, h: (lines[0].bottom - lines[0].top) / s },
      last: { top: (lines[lines.length - 1].top - R.top) / s, h: (lines[lines.length - 1].bottom - lines[lines.length - 1].top) / s },
      lines: lines.map((l) => ({ w: (l.right - l.left) / s, x: (l.left - R.left) / s, x2: (l.right - R.left) / s,
        y: (Math.max(l.top, T) - R.top) / s, y2: (Math.min(l.bottom, B) - R.top) / s })) };
  }

  // Every box the audit looks at: pictures (media) and text blocks, with what the report needs to know about each.
  function boxes(canvas) {
    const g = cfg(canvas), k = g.h / 1080, area = g.w * g.h, out = [], media = [];
    const layoutK = g.w / (canvas.offsetWidth || g.w), s = scaleOf(canvas, g);  // slides built at another size are measured at canvas size
    const inMedia = (el) => media.some((m) => m.contains(el));
    const ownText = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const px = (e) => {  // font size in canvas pixels
      const fs = parseFloat(getComputedStyle(e).fontSize);
      if (e instanceof SVGElement && e.getScreenCTM) { const m = e.getScreenCTM(); return m ? (fs * Math.hypot(m.a, m.b)) / s : fs; }
      return fs * layoutK;
    };
    const painted = (e) => {  // draws something of its own: a picture, a gradient or a filled box
      const cs = getComputedStyle(e), r = e.getBoundingClientRect();
      return Math.min(r.width, r.height) / s >= 24 * k && (e.matches(MEDIA_SEL) || cs.backgroundImage !== "none" || rgba(cs.backgroundColor)[3] >= 0.5);
    };
    // Pictures: media elements, boxes with a background image or gradient, and flat boxes that hold no reading text.
    for (const el of canvas.querySelectorAll("*")) {
      if (el.closest(SKIP_SEL) || inMedia(el) || !visible(el)) continue;
      const cs = getComputedStyle(el), image = cs.backgroundImage !== "none", bg = rgba(cs.backgroundColor);
      if (!el.matches(MEDIA_SEL) && !image && bg[3] < 0.5) continue;
      const b = boxOf(el, canvas, g), share = (b.w * b.h) / area, side = Math.min(b.w, b.h);
      if (side < 24 * k) continue;
      const inner = [...el.querySelectorAll("*")].filter(visible), chars = el.textContent.trim().length;
      const reads = [el, ...inner].some((e) => ownText(e) && px(e) >= 32 * k);  // holds reading text: a ground, a band or a card
      let kind = null;
      if (el.matches("img,video,canvas,picture,iframe,svg,[data-box],[role=img]")) kind = "media";
      else if (el.tagName === "FIGURE") kind = el.querySelector("img,video,canvas,svg,picture") || image || bg[3] >= 0.5 || !chars ? "frame" : null;
      else if (image) kind = share >= 0.015 && side >= 80 * k && (!reads || /url\(/.test(cs.backgroundImage)) ? "image" : null;
      else kind = share >= 0.02 && share <= 0.97 && side >= 100 * k && !reads && chars <= 160 && !inner.some(painted) ? "flat" : null;
      if (kind === "flat" && b.x <= 1 && b.x + b.w >= g.w - 1) kind = null;  // a flat strip from edge to edge is ground: a band or a letterbox bar
      if (!kind) continue;
      media.push(el);
      const flat = kind === "flat" || (kind === "frame" && !image && !el.querySelector("img,video,canvas,svg,picture"));
      // One gradient and nothing drawn in it or over it: a flat gradient standing in for a picture.
      const layers = (v) => (v.match(/gradient\(|url\(/g) || []).length, over = ["::before", "::after"].some((q) => { const p = getComputedStyle(el, q); return p.content !== "none" && p.backgroundImage !== "none"; });
      const gradient = image && !/url\(/.test(cs.backgroundImage) && layers(cs.backgroundImage) === 1 && !over && !inner.some(painted);
      out.push(Object.assign({ id: label(el), kind: "media", el, pic: share >= 0.015 && side >= 80 * k, flat, gradient,
        neutral: Math.max(bg[0], bg[1], bg[2]) - Math.min(bg[0], bg[1], bg[2]) < 24 }, b));
    }
    // A line of text that does not simply start at its block's left edge (a shrink-wrapped label, a flex-centred
    // line) was placed by whichever edge the designer chose, so any of its three edges may be the aligned one.
    const placedByItself = (el, cs, b) => {
      const e = boxOf(el, canvas, g), padL = (parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft)) * layoutK, padR = (parseFloat(cs.borderRightWidth) + parseFloat(cs.paddingRight)) * layoutK;
      return b.w >= e.w - padL - padR - 2 || Math.abs(b.x - (e.x + padL)) > 1.5;
    };
    // Text blocks: the nearest non-inline ancestor of every visible text node (catches div and span labels, folios, captions).
    const blocks = new Set(), walker = document.createTreeWalker(canvas, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) if (node.textContent.trim()) { const el = ownerBlock(node, canvas); if (el) blocks.add(el); }
    blocks.forEach((el) => {
      if (el.closest(SKIP_SEL) || !visible(el)) return;
      const b = textBox(el, canvas, g); if (!b) return;
      const cs = getComputedStyle(el), svg = el instanceof SVGElement;
      const sizes = {}; let chars = 0;
      b.nodes.forEach((n) => { const len = n.textContent.replace(/\s+/g, " ").trim().length, z = Math.round(px(n.parentElement) * 10) / 10; sizes[z] = (sizes[z] || 0) + len; chars += len; });
      const size = +Object.entries(sizes).sort((p, q) => q[1] - p[1])[0][0];
      const text = b.nodes.map((n) => n.textContent).join(" ").replace(/\s+/g, " ").trim();
      const fam = cs.fontFamily.split(",").map((f) => f.trim().replace(/^["']|["']$/g, "")), named = fam.filter((f) => !GENERIC.test(f));
      const m = metrics(cs), F = face(cs, fam), lh = parseFloat(cs.lineHeight), align = svg ? { middle: "centre", end: "right" }[cs.textAnchor] || "left"
        : /center/.test(cs.textAlign) ? "centre" : (/right/.test(cs.textAlign) || cs.textAlign === (cs.direction === "rtl" ? "start" : "end")) ? "right" : "left";
      let op = 1; for (let e = el; e && e !== document.documentElement; e = e.parentElement) op *= +getComputedStyle(e).opacity;
      const c = rgba(svg && cs.fill !== "none" ? cs.fill : cs.color), leading = isNaN(lh) ? null : round1(lh * layoutK);
      // Where the type itself sits: line-box top and bottom, the first line's cap top and the last line's baseline.
      const half = leading ? (leading - b.first.h) / 2 : 0, own = px(el);
      Object.assign(b, { id: label(el), kind: "text", el, size, sizes, chars, text, words: (text.match(/[\p{L}\p{N}][\p{L}\p{N}'’.-]*/gu) || []).length,
        leading, align, weight: F.weight, italic: cs.fontStyle !== "normal", color: c, opacity: +op.toFixed(3),
        family: fam[0], face: F.family, faceWidth: F.width, capsEm: F.caps, stretch: F.stretch, heavy: F.heavy, serif: F.serif, system: F.system, missing: named.length && !fontLoaded(named[0]) ? named[0] : null, declared: named.length ? [...document.fonts].some((f) => f.family.replace(/["']/g, "") === named[0]) : false,
        mono: m.mono || MONO_NAME.test(fam[0]) || fam[0] === "monospace", svg, turned: turned(el, canvas.parentElement), inMedia: inMedia(el),
        handSet: !!el.querySelector("br"), trim: cs.textBoxTrim || "none", placed: svg || placedByItself(el, cs, b), clipText: /text/.test(cs.webkitBackgroundClip || cs.backgroundClip || ""),
        boxTop: b.first.top - half, capTop: b.first.top + (m.asc - m.cap) * own, baseline: b.last.top + m.asc * own, boxBottom: b.last.top + b.last.h + half });
      // Trimmed type (text-box: trim-both cap alphabetic) has its cap-top and baseline on its own box: exact,
      // where the figures above are estimates from the font's metrics.
      if (!svg && /cap/.test(cs.textBoxEdge || "") && b.trim !== "none") {
        const E = boxOf(el, canvas, g), padT = (parseFloat(cs.borderTopWidth) + parseFloat(cs.paddingTop)) * layoutK, padB = (parseFloat(cs.borderBottomWidth) + parseFloat(cs.paddingBottom)) * layoutK;
        if (/start|both/.test(b.trim) && Math.abs(E.y + padT - b.capTop) <= 0.02 * own + 3) b.capTop = E.y + padT;
        if (/end|both/.test(b.trim) && Math.abs(E.y + E.h - padB - b.baseline) <= 0.02 * own + 3) b.baseline = E.y + E.h - padB;  // a stretched box ends below its last line: keep the estimate
      }
      out.push(b);
    });
    return out;
  }

  /* ---------- audit ---------- */
  function auditCanvas(canvas, index) {
    const g = cfg(canvas), G = geom(g), k = g.h / 1080, list = boxes(canvas), F = [], tol = OPT.tolerance;
    const near = (v, arr) => arr.reduce((best, L) => (Math.abs(L - v) < Math.abs(best - v) ? L : best), arr[0]);
    const push = (f) => F.push(Object.assign({ slide: index + 1 }, f));
    const edge = (b, name, v, arr) => {
      const L = near(v, arr), off = v - L;
      if (Math.abs(off) > tol) push({ id: b.id, check: Math.abs(off) <= OPT.near ? "near-miss" : "off-grid", edge: name, value: round1(v), nearest: L, off: round1(off), el: b.el });
    };
    const R = canvas.getBoundingClientRect(), s = scaleOf(canvas, g);
    list.forEach((b) => {
      const free = b.kind === "text" && (b.inMedia || b.turned);  // labels inside a picture and turned type follow their own frame
      if (b.kind === "media") {
        edge(b, "left", b.x, G.left); edge(b, "right", b.x + b.w, G.right); edge(b, "top", b.y, G.top); edge(b, "bottom", b.y + b.h, G.bottom);
      } else if (!free) {
        // Test the edge the text is aligned to. A single line may sit on any of the three: it is placed by whichever fits.
        const tests = { left: [b.x, G.left], right: [b.x + b.w, G.right], centre: [b.x + b.w / 2, G.mid] };
        const order = b.lines.length === 1 && b.placed ? [b.align, "left", "right", "centre"] : [b.align];
        if (!order.some((n) => Math.abs(tests[n][0] - near(...tests[n])) <= Math.max(tol, 1))) edge(b, b.align, ...tests[b.align]);
        // Vertical: the block starts on a row start (or its cap top does), or it stands on a row end.
        const rt = OPT.rowTolerance, hit = (v, arr) => Math.abs(v - near(v, arr)) <= rt;
        if (!b.svg && !(hit(b.boxTop, G.top) || hit(b.capTop, G.top) || hit(b.boxBottom, G.bottom) || hit(b.baseline, G.bottom))) {
          const L = near(b.boxTop, G.rowStarts);
          push({ id: b.id, check: "text-top", edge: "top", value: round1(b.boxTop), nearest: L, off: round1(b.boxTop - L), note: "starts off the row starts, and does not stand on a row end", el: b.el });
        }
        // Leading sits on half the unit: the type table sets 40 on 52.
        if (!b.svg && (b.leading === null || Math.abs(b.leading / (OPT.unit / 2) - Math.round(b.leading / (OPT.unit / 2))) > 0.06))
          push({ id: b.id, check: "leading", value: b.leading, size: b.size, note: b.leading === null ? "line-height is not set" : `line-height ${b.leading} is not a multiple of ${OPT.unit / 2}`, el: b.el });
      }
      // Canvas edges and margins.
      const sides = { left: b.x, top: b.y, right: g.w - b.x - b.w, bottom: g.h - b.y - b.h }, limit = 40 * k;
      const close = Object.keys(sides).filter((n) => sides[n] >= 1 && sides[n] < limit);
      if (close.length && !free) push({ id: b.id, check: "near-edge", kind: b.kind, edge: close.join(" "), off: round1(Math.min(...close.map((n) => sides[n]))), note: "ends just inside the canvas edge: bleed, or stay a full margin inside", el: b.el });
      const inLive = b.x >= g.ml - tol && b.y >= g.mt - tol && b.x + b.w <= g.w - g.mr + tol && b.y + b.h <= g.h - g.mb + tol;
      const bleeds = b.x <= tol || b.y <= tol || b.x + b.w >= g.w - tol || b.y + b.h >= g.h - tol;
      if (!inLive && !close.length && !free) {
        if (b.kind === "text" && b.size < DISPLAY_FROM * k) push({ id: b.id, check: "text-in-margin", note: "type outside the live area", el: b.el });
        else if (b.kind === "media" && !bleeds) push({ id: b.id, check: "margin-breach", note: "enters the margin but stops short of the canvas edge", el: b.el });
      }
      if (b.kind !== "text") return;
      const el = b.el, cs = getComputedStyle(el), crop = b.size >= 320 * k;  // a giant cropped word is a construction
      // Hard errors. Floors are for a 1080-high canvas and scale with the height.
      for (const z in b.sizes) if (+z < 24 * k - 0.5) push({ id: b.id, check: "small-text", hard: true, size: +z, floor: Math.round(24 * k), el });
      const slack = b.size * 0.25;
      if (!crop && (b.x < -1 || b.x + b.w > g.w + 1 || b.y < -slack || b.y + b.h > g.h + slack))
        push({ id: b.id, check: "off-canvas", hard: true, note: `runs past the ${b.x < -1 ? "left" : b.x + b.w > g.w + 1 ? "right" : b.y < 0 ? "top" : "bottom"} edge of the canvas`, el });
      if (!b.svg && el !== canvas && !crop) {
        let clipped = null;
        if (el.scrollWidth > el.clientWidth + 1 && cs.overflowX !== "visible") clipped = "its own box (x)";
        else if (el.scrollHeight > el.clientHeight + 1 && cs.overflowY !== "visible") clipped = "its own box (y)";
        for (let p = el.parentElement; !clipped && p && p !== canvas; p = p.parentElement) {
          const pc = getComputedStyle(p); if (pc.overflowX === "visible" && pc.overflowY === "visible") continue;
          const pr = p.getBoundingClientRect(), px0 = (pr.left - R.left) / s, py0 = (pr.top - R.top) / s, px1 = (pr.right - R.left) / s, py1 = (pr.bottom - R.top) / s;
          if ((pc.overflowX !== "visible" && (b.x < px0 - 2 || b.x + b.w > px1 + 2)) || (pc.overflowY !== "visible" && (b.y < py0 - slack || b.y + b.h > py1 + slack))) clipped = label(p).replace(/ ".*/, "");
        }
        if (clipped) push({ id: b.id, check: "clipped", hard: true, note: `cut off by ${clipped}`, el });
      }
      // Line endings: the designer's call when breaks are hand-set.
      const n = b.lines.length;
      if (n >= 2 && !b.handSet && !free) {
        const last = b.lines[n - 1].w, widest = Math.max(...b.lines.map((l) => l.w)), lastWord = b.text.split(" ").pop();
        const display = /^h[1-6]$/i.test(el.tagName) || b.size >= 48 * k;
        if (display && b.lone) push({ id: b.id, check: "lone-word", lines: n, note: `last line is the single word "${lastWord}": break by sense`, el });
        else if (last / widest < 0.2) push({ id: b.id, check: "runt", lines: n, note: `last line holds ${Math.round((last / widest) * 100)}% of the widest ("${lastWord}")`, el });
        if (display && cs.textWrap !== "balance" && cs.textWrapStyle !== "balance") push({ id: b.id, check: "display-wrap", lines: n, note: "large type wraps on its own: set the breaks by sense", el });
      }
    });
    // Text that collides with other text, line by line: a short last line leaves room beside it, and that room is fair to use.
    const texts = list.filter((b) => b.kind === "text" && !b.turned);
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const A = texts[i], B = texts[j];
      if (A.el.contains(B.el) || B.el.contains(A.el)) continue;
      let hit = null;
      for (const a of A.lines) for (const b of B.lines) {
        const ox = Math.min(a.x2, b.x2) - Math.max(a.x, b.x), oy = Math.min(a.y2, b.y2) - Math.max(a.y, b.y), minH = Math.min(a.y2 - a.y, b.y2 - b.y);
        // Line boxes include ascent and descent, so tight display leading overlaps a little with no ink touching.
        if (ox > 2 && oy > Math.max(4, minH * 0.3) && (!hit || ox * oy > hit[0] * hit[1])) hit = [ox, oy];
      }
      if (hit) push({ id: `${A.id} / ${B.id}`, check: "collision", hard: true, note: `lines overlap by ${Math.round(hit[0])}×${Math.round(hit[1])} px`, el: A.el });
    }
    // Edges that almost line up with each other.
    const keyed = [];
    list.forEach((b) => {
      if (b.kind === "text" && (b.inMedia || b.turned)) return;
      keyed.push([b, "left", b.x, "x"]);
      if (b.kind !== "text") keyed.push([b, "right", b.x + b.w, "x"], [b, "top", b.y, "y"], [b, "bottom", b.y + b.h, "y"]);
    });
    for (let i = 0; i < keyed.length; i++) for (let j = i + 1; j < keyed.length; j++) {
      const [A, ea, va, aa] = keyed[i], [B, eb, vb, ab] = keyed[j];
      if (A === B || aa !== ab) continue;
      const d = Math.abs(va - vb);
      if (ea !== eb && Math.abs(d - (aa === "x" ? g.gx : g.gy)) <= Math.max(tol, 1)) continue;  // butted modules: the gap is the gutter
      if (d > Math.max(tol, 1) && d <= OPT.near) push({ id: `${A.id} / ${B.id}`, check: "almost-aligned", edge: `${ea} vs ${eb}`, off: round1(d), el: A.el });
    }
    const plain = list.map(({ el, lines, nodes, first, last, lone, ...b }) => Object.assign(b, lines ? { lines: lines.length, lineWidths: lines.map((l) => Math.round(l.w)) } : {},
      { x: round1(b.x), y: round1(b.y), w: round1(b.w), h: round1(b.h) }));
    const { declared, name, built, ...grid } = g;
    return { slide: index + 1, grid, gridDeclared: declared, gridName: name, built: built || null, display: getComputedStyle(canvas).display,
      boxes: plain, findings: F, facts: facts(canvas, list, g) };
  }

  // What the defaults detectors need from the DOM. Suspects only; the report decides what to say.
  function facts(canvas, list, g) {
    const k = g.h / 1080, area = g.w * g.h, s = scaleOf(canvas, g), out = { accent: [], numbered: [], pills: [], cards: [], veils: [] };
    const R0 = canvas.getBoundingClientRect(), pictures = list.filter((b) => b.kind === "media" && b.pic);
    const short = (el) => label(el).replace(/ ".*/, "");
    list.forEach((b) => {
      if (b.kind !== "text" || b.inMedia) return;
      const cs = getComputedStyle(b.el);
      // An italic or differently coloured run inside a heading.
      if (/^h[1-6]$/i.test(b.el.tagName) || b.size >= 48 * k) {
        for (const n of b.nodes) {
          const p = n.parentElement, len = n.textContent.trim().length; if (p === b.el || !len || len >= b.chars * 0.8) continue;
          const pc = getComputedStyle(p), c = rgba(pc.color), italic = (pc.fontStyle !== "normal") !== b.italic;
          const coloured = Math.max(Math.abs(c[0] - b.color[0]), Math.abs(c[1] - b.color[1]), Math.abs(c[2] - b.color[2])) > 40 || Math.abs(c[3] - b.color[3]) > 0.3;
          if (italic || coloured) { out.accent.push(`${short(b.el)} ${italic ? "italic" : "colour"} "${n.textContent.trim().slice(0, 24)}"`); break; }
        }
      }
      // Small numbered labels: "01", "02 —", "03 Title". A lone number at the foot is a folio and is left alone.
      const foot = b.y >= g.h - g.mb - (g.h - g.mt - g.mb) / g.rows - 8;
      for (const n of b.nodes) {
        const t = n.textContent.trim(), small = parseFloat(getComputedStyle(n.parentElement).fontSize) * (g.w / (canvas.offsetWidth || g.w)) < 48 * k;
        if (small && (/^0\d[.)]?$/.test(t) || /^0\d\s*[—–\-·.:|/]\s*(?!\d)\S/.test(t) || /^0\d\s+\p{L}/u.test(t)) && !(foot && /^\d+$/.test(b.text))) { out.numbered.push(`${short(b.el)} "${b.text.slice(0, 16)}"`); break; }
      }
    });
    const seen = new Set();
    for (const el of [canvas, ...canvas.querySelectorAll("*")]) {
      if (el.closest(SKIP_SEL) || !visible(el)) continue;
      const cs = getComputedStyle(el), r = el.getBoundingClientRect(), w = r.width / s, h = r.height / s;
      // Pill: a small box with text whose corner radius is half its height.
      if (el !== canvas && h >= 16 * k && h <= 120 * k && w >= h * 1.4 && el.textContent.trim()) {
        const raw = cs.borderTopLeftRadius, rad = /%/.test(raw) ? (parseFloat(raw) / 100) * h : parseFloat(raw) / s * (r.width / (el.offsetWidth || r.width));
        const painted = rgba(cs.backgroundColor)[3] > 0.05 || cs.backgroundImage !== "none" || (parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== "none");
        if (painted && rad >= h * 0.45) out.pills.push(short(el));
      }
      // Veil: a translucent box with text in it, floating on a picture clear of the canvas edges.
      const alpha = rgba(cs.backgroundColor)[3];
      if (el !== canvas && ((alpha >= 0.15 && alpha <= 0.92) || (cs.backdropFilter && cs.backdropFilter !== "none")) && w >= 80 * k && h >= 40 * k && el.textContent.trim() && !el.closest("svg,canvas,video,iframe")) {
        const x = (r.left - R0.left) / s, y = (r.top - R0.top) / s, clear = x > 1 && y > 1 && x + w < g.w - 1 && y + h < g.h - 1;
        const on = pictures.some((p) => Math.max(0, Math.min(p.x + p.w, x + w) - Math.max(p.x, x)) * Math.max(0, Math.min(p.y + p.h, y + h) - Math.max(p.y, y)) >= 0.5 * w * h);
        if (clear && on) out.veils.push(short(el));
      }
      // Cards: three or more siblings in a row, equal in width, with the same inner structure.
      // A row of key figures (each sibling led by a number at Title or Display size) is a construction, not a default.
      const kids = [...el.children].filter((c) => !c.closest(SKIP_SEL) && visible(c));
      const figure = (c) => { const top = list.filter((b) => b.kind === "text" && c.contains(b.el)).sort((a, b) => b.size - a.size)[0]; return !!top && top.size >= 72 * k && /\d/.test(top.text); };
      if (kids.length < 3) continue;
      const groups = {};
      kids.forEach((c) => {
        const cr = c.getBoundingClientRect(), inner = [...c.querySelectorAll("*")].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
        if ((cr.width * cr.height) / (s * s) < area * 0.01 || inner.length < 2 || c.textContent.trim().split(/\s+/).length < 3) return;
        const key = `${Math.round(cr.width / s / 4)}|${Math.round(cr.top / s / 8)}|${inner.map((e) => e.tagName).join(",")}`;
        (groups[key] ||= []).push(c);
      });
      for (const key in groups) if (groups[key].length >= 3 && !seen.has(el) && !groups[key].every(figure)) { seen.add(el); out.cards.push(`${groups[key].length} × ${short(groups[key][0])}`); }
    }
    return out;
  }

  function drawAudit(canvas) {
    const svg = overlay(canvas), layer = svg.querySelector('[data-layer="audit"]'), g = cfg(canvas), byEl = new Map();
    layer.innerHTML = "";
    const placed = [];  // labels that share an anchor stack downwards
    auditCanvas(canvas, canvases().indexOf(canvas)).findings.forEach((f) => {  // one outline per element, hard errors in red
      if (!f.el || f.check === "almost-aligned" || f.check === "leading") return;
      const e = byEl.get(f.el) || { hard: false, names: [] }; e.hard = e.hard || !!f.hard; e.names.push(f.check + (f.off !== undefined ? ` ${f.off}` : "")); byEl.set(f.el, e);
    });
    byEl.forEach((e, el) => {
      const b = el.matches(MEDIA_SEL) ? boxOf(el, canvas, g) : textBox(el, canvas, g) || boxOf(el, canvas, g), colour = e.hard ? "#ff0033" : "#ff8800";
      const r = document.createElementNS(NS, "rect"), t = document.createElementNS(NS, "text");
      Object.entries({ x: b.x, y: b.y, width: b.w, height: b.h, fill: "none", stroke: colour, "stroke-width": e.hard ? 5 : 3 }).forEach(([k, v]) => r.setAttribute(k, v));
      t.textContent = [...new Set(e.names)].join(" · ");
      const lx = Math.max(4, Math.min(b.x + 4, g.w - 400)), lw = t.textContent.length * 9.5; let ly = Math.max(18, b.y - 6);
      while (placed.some((p) => Math.abs(p.y - ly) < 21 && lx < p.x + p.w && p.x < lx + lw)) ly += 22;
      placed.push({ x: lx, y: ly, w: lw });
      Object.entries({ x: lx, y: ly, "font-size": 18, "font-family": "sans-serif", fill: colour, stroke: "#fff", "stroke-width": 4, "paint-order": "stroke" }).forEach(([k, v]) => t.setAttribute(k, v));
      layer.append(r, t);
    });
  }
  const strip = (r) => Object.assign(r, { findings: r.findings.map(({ el, ...f }) => f) });
  function audit() {
    const res = canvases().map((c, i) => strip(auditCanvas(c, i)));
    let node = document.getElementById("grid-audit-result");
    if (!node) { node = document.createElement("script"); node.type = "application/json"; node.id = "grid-audit-result"; document.body.appendChild(node); }
    node.textContent = JSON.stringify(res);
    return res;
  }

  // Show one slide alone, as built: nothing is restyled except what hides it. solo(-1) puts everything back.
  // A hidden slide takes the display of a visible sibling, never a forced one.
  let natural = null;
  function solo(i) {
    const C = canvases();
    natural = natural || C.map((c) => getComputedStyle(c).display);
    let st = document.getElementById("gridkit-solo");
    if (!st) { st = document.createElement("style"); st.id = "gridkit-solo"; document.head.appendChild(st); }
    document.querySelectorAll("[data-gridkit-shown]").forEach((e) => { e.style.removeProperty("display"); e.removeAttribute("data-gridkit-shown"); });
    C.forEach((c, n) => c.setAttribute("data-gridkit-solo", i < 0 ? "" : n === i ? "on" : "off"));
    if (i < 0) { st.textContent = ""; return null; }
    st.textContent = `[data-gridkit-solo="off"]{display:none !important}
      [data-gridkit-solo="on"]{visibility:visible !important;opacity:1 !important;zoom:1 !important}
      *,*::before,*::after{animation-duration:0s !important;animation-delay:0s !important;transition-duration:0s !important;transition-delay:0s !important}`;
    const c = C[i], show = (e, d) => { e.style.setProperty("display", d, "important"); e.setAttribute("data-gridkit-shown", ""); };
    if (natural[i] === "none") show(c, natural.find((d) => d !== "none") || "block");
    for (let p = c.parentElement; p && p !== document.documentElement; p = p.parentElement) if (getComputedStyle(p).display === "none") show(p, "block");
    c.scrollIntoView({ block: "start", inline: "start" });
    const r = c.getBoundingClientRect(), g = cfg(c);
    return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height, scale: g.w / r.width };
  }

  window.GridKit = {
    audit, toggle, solo, presets: PRESETS,
    auditOne: (i) => strip(auditCanvas(canvases()[i], i)),
    grid: (i = 0) => { const c = canvases()[i]; return c ? cfg(c) : null; },
    boxes: (i = 0) => { const c = canvases()[i]; return c ? boxes(c).map(({ el, lines, nodes, first, last, lone, ...b }) => b) : []; },
    show: (layers = ["grid"]) => layers.forEach((l) => toggle(l, true)),
    hide: () => ["grid", "baseline", "audit"].forEach((l) => toggle(l, false)),
  };
  document.addEventListener("keydown", (e) => {
    if (e.target.closest && e.target.closest("input,textarea,[contenteditable]")) return;
    if (e.key === "g") toggle("grid");
    else if (e.key === "b") toggle("baseline");
    else if (e.key === "a") toggle("audit");
    else if (e.key === "G") window.GridKit.hide();
  });
})();
