/* probes.js: in-page measurements for web pages. Paste into DevTools, or let look.mjs inject it.
 *
 * The six probes
 *   pd.hOverflow()         sideways scroll, and the elements that cause it
 *   pd.clippedText()       text cut off by a box that hides its overflow
 *   pd.typeSizes()         computed font size per role (data-role, else tag.class)
 *   pd.charsPerLine(el)    lines, average and longest line of one block, in characters
 *   pd.focusReport()       the focused element: position, visible ring, covered or not
 *   pd.focalCrop(img)      how much of a picture object-fit crops away on each axis
 * Page reads used by look.mjs
 *   pd.clamps()            every font-size in the stylesheets: its role, max / min, ends not in rem, viewport-only sizes
 *   pd.textBoxes()         text blocks with size, colour, box and the face that was drawn; pairs that overlap
 *   pd.bands()             the page as a run of bands: span (full, wide, content, bleed, or columns), ground,
 *                          height; navigation links
 *   pd.gaps()              the space between stacked blocks that share a left edge, by relation; headings that
 *                          sit closer to what came before; type and picture edges inside the page margin
 *   pd.defaults()          suspects for the defaults table (monospace labels, pills, equal cards and the rest)
 *   pd.report()            everything above in one object
 */
window.pd = (() => {
  const name = (el) => { const c = el.getAttribute && el.getAttribute("class"); return el.tagName.toLowerCase() + (el.id ? "#" + el.id : c && c.trim() ? "." + c.trim().split(/\s+/)[0] : ""); };
  const role = (el) => { const c = el.getAttribute("class"); return el.dataset.role || el.tagName.toLowerCase() + (c && c.trim() ? "." + c.trim().split(/\s+/)[0] : ""); };
  const shown = (el) => { const s = getComputedStyle(el); return s.display !== "none" && s.visibility !== "hidden" && +s.opacity > 0.01 && el.getClientRects().length > 0; };
  const hidden = (el) => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width <= 1 || r.height <= 1 || (s.clip && s.clip !== "auto") || /inset\(50%\)/.test(s.clipPath); };  // screen-reader-only text
  const ownText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const uniq = (a, n = 12) => [...new Set(a)].slice(0, n);
  let pen = null;
  const rgba = (str) => {
    const m = /^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)$/.exec(str);
    if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
    pen = pen || document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    pen.clearRect(0, 0, 1, 1); pen.fillStyle = "#000"; pen.fillStyle = str; pen.fillRect(0, 0, 1, 1);
    const d = pen.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], +(d[3] / 255).toFixed(3)];
  };
  const ground = (el) => {  // the colour behind an element: its own background, or the nearest ancestor's
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e); if (s.backgroundImage !== "none") return { picture: true, rgb: rgba(s.backgroundColor).slice(0, 3) };
      const c = rgba(s.backgroundColor); if (c[3] > 0.5) return { rgb: c.slice(0, 3) };
    }
    return { rgb: [255, 255, 255] };
  };
  // The face a block was drawn in: the first family of its stack that loaded, how wide it runs, how heavy it is.
  // Width is measured: capitals of a normal grotesque advance about 0.66 em, a condensed one under 0.57.
  const GENERIC = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-serif|ui-sans-serif|ui-monospace|ui-rounded|math|emoji|fangsong|-apple-system|blinkmacsystemfont)$/i;
  const SYSTEM_FACE = /^(helvetica( neue)?|arial|segoe ui|roboto|sf pro( text| display)?|san francisco|\.?applesystemuifont|times( new roman)?|noto sans|liberation sans|dejavu sans|ubuntu|cantarell)$/i;
  const FONT_OK = {}, FACES = {};
  const canvas = () => (pen = pen || document.createElement("canvas").getContext("2d", { willReadFrequently: true }));
  function fontLoaded(name) {
    if (name in FONT_OK) return FONT_OK[name];
    const faces = [...document.fonts].filter((f) => f.family.replace(/["']/g, "") === name);
    if (faces.length) return (FONT_OK[name] = faces.some((f) => f.status === "loaded"));
    const c = canvas(), probe = "mmmmmmmmmmlli10OQ@";
    return (FONT_OK[name] = ["monospace", "serif", "sans-serif"].some((gen) => {
      c.font = `72px ${gen}`; const w0 = c.measureText(probe).width;
      c.font = `72px "${name}", ${gen}`; return Math.abs(c.measureText(probe).width - w0) > 0.01;
    }));
  }
  function face(s) {
    const key = [s.fontStyle, s.fontWeight, s.fontStretch, s.fontVariationSettings, s.fontFamily].join("|");
    if (FACES[key]) return FACES[key];
    const fam = s.fontFamily.split(",").map((f) => f.trim().replace(/^["']|["']$/g, "")), named = fam.filter((f) => !GENERIC.test(f));
    const family = fam.find((f) => GENERIC.test(f) || fontLoaded(f)) || "serif";
    const probe = document.createElement("span"); probe.textContent = "HAMBURGEFONSTIV";
    probe.style.cssText = "position:fixed;left:0;top:0;visibility:hidden;white-space:nowrap;pointer-events:none;font-size:100px;line-height:1;letter-spacing:0;word-spacing:0;text-transform:none";
    for (const k of ["fontFamily", "fontStyle", "fontWeight", "fontStretch", "fontVariationSettings", "fontKerning"]) probe.style[k] = s[k];
    document.body.appendChild(probe);
    const caps = probe.getBoundingClientRect().width / (15 * parseFloat(getComputedStyle(probe).fontSize));
    probe.remove();
    const c = canvas(); c.font = `${s.fontStyle} ${s.fontWeight} 100px ${s.fontFamily}`;
    const ink = (t) => { const m = c.measureText(t); return m.actualBoundingBoxLeft + m.actualBoundingBoxRight; };
    const I = ink("I"), dot = ink(".") || 1, stem = Math.min(I, ink("l")), flat = c.measureText("HAMBURGEFONSTIV").width / 15;
    const axis = /["']wght["']\s+([\d.]+)/.exec(s.fontVariationSettings || ""), weight = axis ? +axis[1] : +s.fontWeight || 400, serif = I > 1.7 * dot;
    return (FACES[key] = { face: family, capsEm: Math.round(caps * 100) / 100, weight, serif, stretch: parseFloat(s.fontStretch) || 100,
      faceWidth: caps < 0.45 ? "extra-condensed" : caps < 0.57 ? "condensed" : caps <= 0.78 ? "normal" : "wide",
      heavy: !serif && (weight >= 600 || stem / flat >= 0.2), system: GENERIC.test(family) || SYSTEM_FACE.test(family),
      mono: Math.abs(c.measureText("iiiiiiii").width - c.measureText("MMMMMMMM").width) < 0.5,
      missing: named.length && !fontLoaded(named[0]) ? named[0] : null,  // named first, and something else was drawn
      declared: named.length ? [...document.fonts].some((f) => f.family.replace(/["']/g, "") === named[0]) : false });
  }
  const block = (node) => { let el = node.parentElement; while (el && el !== document.body && getComputedStyle(el).display === "inline") el = el.parentElement; return el; };
  const lineBoxes = (el) => {  // one box per rendered line of the block's own text
    const lines = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), range = document.createRange();
    for (let n; (n = w.nextNode());) {
      if (!n.textContent.trim() || block(n) !== el) continue;
      range.selectNodeContents(n);
      for (const r of range.getClientRects()) {
        if (r.width < 0.5 || r.height < 0.5) continue;
        const mid = (r.top + r.bottom) / 2, l = lines.find((x) => Math.abs(x.mid - mid) < r.height * 0.5);
        if (l) { l.x = Math.min(l.x, r.left); l.x2 = Math.max(l.x2, r.right); l.y = Math.min(l.y, r.top); l.y2 = Math.max(l.y2, r.bottom); }
        else lines.push({ mid, x: r.left, x2: r.right, y: r.top, y2: r.bottom });
      }
    }
    return lines;
  };

  /* ---------- the six probes ---------- */
  function hOverflow() {
    const de = document.documentElement, cw = de.clientWidth;
    const scroller = (el) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (/(auto|scroll)/.test(getComputedStyle(p).overflowX)) return true; return false; };
    const hints = [];
    for (const el of document.querySelectorAll("body *")) {
      const r = el.getBoundingClientRect();
      if (r.width && (r.right > cw + 0.5 || r.left < -0.5) && shown(el) && !hidden(el) && !scroller(el)) hints.push(`${name(el)} ${Math.round(Math.max(r.right - cw, -r.left))}px`);
    }
    return { fail: de.scrollWidth > cw, scrollWidth: de.scrollWidth, clientWidth: cw, hints: uniq(hints, 10) };  // hints include overhangs that a parent clips
  }
  function clippedText() {
    const out = [];
    for (const el of document.querySelectorAll("body *")) {
      if (!el.textContent.trim() || !shown(el) || hidden(el)) continue;
      const s = getComputedStyle(el), cx = /(hidden|clip)/.test(s.overflowX), cy = /(hidden|clip)/.test(s.overflowY);
      const clamp = s.webkitLineClamp !== "none" || s.textOverflow === "ellipsis";
      if (!cx && !cy && !clamp) continue;
      if (ownText(el) && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)) { out.push(name(el)); continue; }
      // A clipping ancestor: is any line of text inside it pushed past its edge?
      const R = el.getBoundingClientRect(), w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), range = document.createRange();
      let cut = false;
      for (let n; !cut && (n = w.nextNode());) {
        if (!n.textContent.trim() || !shown(n.parentElement) || hidden(n.parentElement)) continue;
        range.selectNodeContents(n);
        for (const r of range.getClientRects()) {
          const slack = r.height * 0.3;
          if (r.width > 1 && ((cx && (r.right > R.right + 2 || r.left < R.left - 2)) || (cy && (r.bottom > R.bottom + slack || r.top < R.top - slack)))) { cut = true; break; }
        }
      }
      if (cut) out.push(name(el));
    }
    return uniq(out, 20);
  }
  function typeSizes(sel = "h1,h2,h3,h4,p,li,blockquote,figcaption,dt,dd,a,button,small,label") {
    const out = {};
    for (const el of document.querySelectorAll(sel)) {
      if (!el.textContent.trim() || !shown(el) || hidden(el)) continue;
      out[role(el)] ??= parseFloat(getComputedStyle(el).fontSize);
    }
    return out;
  }
  function charsPerLine(el) {
    const counts = new Map(), range = document.createRange(), w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) for (let i = 0; i < n.length; i++) {
      range.setStart(n, i); range.setEnd(n, i + 1);
      const r = range.getClientRects()[0]; if (!r) continue;
      const k = Math.round((r.top + r.bottom) / 2 / 4); counts.set(k, (counts.get(k) || 0) + 1);
    }
    const lines = [...counts.values()].slice(0, -1);  // drop the short last line
    return lines.length ? { lines: lines.length + 1, avg: +(lines.reduce((a, b) => a + b, 0) / lines.length).toFixed(1), max: Math.max(...lines) } : null;
  }
  function focusReport() {
    const a = document.activeElement; if (!a || a === document.body || a === document.documentElement) return null;
    const r = a.getBoundingClientRect(), s = getComputedStyle(a);
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { el: name(a), x: Math.round(r.left), y: Math.round(r.top + scrollY),
      ring: (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== "none",
      obscured: !!top && top !== a && !a.contains(top) && !top.contains(a) };
  }
  function focalCrop(img) {
    if (!img.naturalWidth || !img.naturalHeight) return null;
    const [fx, fy] = getComputedStyle(img).objectPosition.split(" ").map(parseFloat);
    const b = img.getBoundingClientRect(), s = Math.max(b.width / img.naturalWidth, b.height / img.naturalHeight);
    return { focal: [fx, fy], cropX: +(1 - b.width / (img.naturalWidth * s)).toFixed(2), cropY: +(1 - b.height / (img.naturalHeight * s)).toFixed(2) };
  }

  /* ---------- stylesheets: font sizes and grid tracks ---------- */
  const VP = /^(vw|vi|vh|vb|vmin|vmax|[sld]v[whib]|cq[whib]|cqmin|cqmax)$/;
  function sum(expr) {  // "1.25rem + 2vi" as { px, vp, bad: terms not in rem }, or null when it is not a plain sum
    let e = expr.trim(); while (/^calc\(.*\)$/.test(e)) e = e.slice(5, -1).trim();
    if (/[*/(]/.test(e)) return null;
    const out = { px: 0, vp: 0, rem: false, bad: [] };
    for (const m of e.matchAll(/([+-]?)\s*(\d*\.?\d+)([a-z%]*)/gi)) {
      const n = (m[1] === "-" ? -1 : 1) * +m[2], u = m[3].toLowerCase();
      if (u === "rem") { out.px += n * 16; out.rem = true; } else if (VP.test(u)) out.vp += n;
      else if (u === "px") { out.px += n; out.bad.push(m[2] + u); } else if (u === "em" || u === "%") { out.px += n * (u === "%" ? 0.16 : 16); out.bad.push(m[2] + u); }
      else return null;
    }
    return out;
  }
  // A size's role: from the custom property it comes from when that names one (--title, --type-hero), else from
  // the largest size it reaches.
  // Limits on max / min: 1.2 for Small and Body, 2 for a size named Title, 2.5 for Lead, Display and Hero.
  const ROLE_TOPS = [["Small", 16.7], ["Body", 26.6], ["Lead", 54.7], ["Title", 112], ["Display", 190], ["Hero", Infinity]];
  const roleByName = (prop) => { const m = /(?:^|-)(hero|display|title|lead|body|small)$/i.exec(prop || ""); return m ? m[1][0].toUpperCase() + m[1].slice(1).toLowerCase() : null; };
  function sizeOf(value, named = null) {  // one font-size value: its range at a 16 px root and what is unsafe about it
    const v = value.trim(), m = /^clamp\((.*)\)$/is.exec(v), issues = [];
    const roleOf = (max) => named || ROLE_TOPS.find(([, top]) => max < top)[0];
    if (m) {
      const parts = []; let depth = 0, cur = "";
      for (const ch of m[1]) { if (ch === "(") depth++; if (ch === ")") depth--; if (ch === "," && !depth) { parts.push(cur); cur = ""; } else cur += ch; }
      parts.push(cur);
      const [lo, mid, hi] = parts.map(sum);
      if (parts.length !== 3 || !lo || !mid || !hi) return { kind: "unread" };
      const ends = [...lo.bad, ...hi.bad];
      if (ends.length) issues.push(`ends not in rem: ${ends.join(", ")}`);
      if (mid.bad.length) issues.push(`middle term in ${mid.bad.join(", ")}: write it as rem + vi`);
      if (lo.vp || hi.vp) issues.push("an end in viewport units");
      if (mid.vp && !mid.rem) issues.push("middle term has no rem part");
      const ratio = lo.px ? +(hi.px / lo.px).toFixed(2) : null, role = roleOf(hi.px);
      if (ratio > 2.5) issues.push(`max is ${ratio} × min (limit 2.5${role === "Hero" ? ", Hero included" : ""})`);
      else if ((named ? /^(Body|Small)$/.test(named) : lo.px <= 20) && ratio > 1.2) issues.push(`max is ${ratio} × min (limit 1.2 for Body and Small)`);
      else if (named === "Title" && ratio > 2) issues.push(`max is ${ratio} × min (limit 2 for Title)`);
      return { kind: "clamp", role, min: lo.px, max: hi.px, ratio, issues };
    }
    const one = sum(v); if (!one) return { kind: /\d(vw|vi|cqi|cqw)/.test(v) ? "fluid" : "unread" };
    if (one.vp && !one.px) return { kind: "viewport-only", issues: ["viewport-only size: ignores zoom and the reader's font size"] };
    if (one.vp) return { kind: "fluid", issues: ["no minimum or maximum"] };
    return { kind: one.bad.some((b) => /px$/.test(b)) ? "px" : "static", role: roleOf(one.px), min: one.px, max: one.px, ratio: 1, issues: [] };
  }
  function clamps() {
    const vars = {}, decls = [], tracks = [];
    const walk = (rules) => { for (const r of rules) {
      if (r.style) {
        for (const p of r.style) if (p.startsWith("--") && !(p in vars)) vars[p] = r.style.getPropertyValue(p).trim();
        let fs = r.style.getPropertyValue("font-size");
        if (!fs) { const f = r.style.getPropertyValue("font"), m = f && /(?:^|\s)((?:clamp|calc|var|min|max)\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)|\d*\.?\d+[a-z%]+)(?=\s*\/|\s+\S)/i.exec(f); if (m) fs = m[1]; }
        if (fs && r.selectorText) decls.push({ sel: r.selectorText, value: fs });
        const cols = r.style.getPropertyValue("grid-template-columns") || r.style.getPropertyValue("grid-auto-columns");
        if (cols && r.selectorText) tracks.push({ sel: r.selectorText, value: cols });
      }
      if (r.cssRules && r.cssRules.length) walk(r.cssRules);
    } };
    for (const sheet of document.styleSheets) { try { walk(sheet.cssRules); } catch (e) { /* cross-origin sheet */ } }
    for (const el of document.querySelectorAll("[style*='font-size']")) decls.push({ sel: name(el) + "[style]", value: el.style.fontSize });
    const resolve = (v, depth = 0) => depth > 6 ? v : v.replace(/var\(\s*(--[\w-]+)\s*(?:,([^()]*(?:\([^()]*\))?[^()]*))?\)/g, (_, k, fb) => resolve(vars[k] ?? (fb || "").trim(), depth + 1));
    const seen = new Set(), sizes = [];
    for (const d of decls) {
      const value = resolve(d.value).replace(/\s+/g, " ").trim(), key = value;
      if (seen.has(key) || /^(inherit|initial|unset|revert|smaller|larger|[a-z-]+)$/i.test(value)) continue;
      // The name that tells the role: the custom property the size comes from (--title, --type-hero).
      const named = roleByName((d.value.match(/var\(\s*--([\w-]+)/) || [])[1]);
      seen.add(key); sizes.push(Object.assign({ sel: d.sel.split(",")[0].trim().slice(0, 40), value }, sizeOf(value, named)));
    }
    // minmax(...) may nest min()/max()/clamp(); remove each whole call before looking for a bare fr.
    const stripMinmax = (v) => { let out = "", i = 0; while (i < v.length) { const j = v.indexOf("minmax(", i); if (j < 0) { out += v.slice(i); break; } out += v.slice(i, j); let d = 0, k = j + 6; for (; k < v.length; k++) { if (v[k] === "(") d++; else if (v[k] === ")" && --d === 0) break; } i = k + 1; } return out; };
    const bare = tracks.map((t) => ({ sel: t.sel.split(",")[0].trim().slice(0, 40), value: resolve(t.value) }))
      .filter((t) => /\d\s*fr\b/.test(stripMinmax(t.value))).map((t) => t.sel);
    return { sizes, bareFr: uniq(bare, 8) };
  }

  /* ---------- text blocks ---------- */
  function textBoxes(limit = 500) {
    const blocks = new Set(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode()) && blocks.size < limit;) if (n.textContent.trim() && !n.parentElement.closest("script,style,noscript,template")) { const el = block(n); if (el && el !== document.body) blocks.add(el); }
    const out = [];
    for (const el of blocks) {
      if (!shown(el) || hidden(el)) continue;
      const lines = lineBoxes(el); if (!lines.length) continue;
      const s = getComputedStyle(el); let op = 1; for (let e = el; e && e !== document.documentElement; e = e.parentElement) op *= +getComputedStyle(e).opacity;
      if (op < 0.05) continue;
      const x = Math.min(...lines.map((l) => l.x)), x2 = Math.max(...lines.map((l) => l.x2)), y = lines[0].y, y2 = lines[lines.length - 1].y2;
      out.push({ id: name(el), el, kind: "text", heading: /^H[1-6]$/.test(el.tagName) || el.getAttribute("role") === "heading", x: x + scrollX, y: y + scrollY, w: x2 - x, h: y2 - y, size: parseFloat(s.fontSize), chars: el.textContent.trim().length,
        color: rgba(s.color), opacity: +op.toFixed(3), italic: s.fontStyle !== "normal", ...face(s), lines, fixed: (() => { for (let e = el; e && e !== document.body; e = e.parentElement) if (/fixed|sticky/.test(getComputedStyle(e).position)) return true; return false; })(),
        clipText: /text/.test(s.webkitBackgroundClip || s.backgroundClip || "") });
    }
    const overlaps = [];
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
      const A = out[i], B = out[j];
      if (A.fixed !== B.fixed || A.x + A.w < B.x || B.x + B.w < A.x || A.y + A.h < B.y || B.y + B.h < A.y || A.el.contains(B.el) || B.el.contains(A.el)) continue;
      let hit = false;
      for (const a of A.lines) for (const b of B.lines) {
        const ox = Math.min(a.x2, b.x2) - Math.max(a.x, b.x), oy = Math.min(a.y2, b.y2) - Math.max(a.y, b.y), minH = Math.min(a.y2 - a.y, b.y2 - b.y);
        if (ox > 2 && oy > Math.max(3, minH * 0.3)) hit = true;
      }
      if (hit) overlaps.push(`${A.id} / ${B.id}`);
    }
    return { boxes: out.map(({ el, lines, ...b }) => Object.assign(b, { lines: lines.length })), overlaps: uniq(overlaps, 12) };
  }

  /* ---------- bands and defaults ---------- */
  function bandList() {
    let root = document.querySelector("main") || document.body;
    const kids = (el) => [...el.children].filter((c) => shown(c) && c.getBoundingClientRect().height >= 40 && !/^(SCRIPT|STYLE|NAV)$/.test(c.tagName) && !/fixed|sticky/.test(getComputedStyle(c).position));
    while (kids(root).length === 1) root = kids(root)[0];
    return kids(root);
  }
  // The page grid's named spans: two probes placed on `content` and `wide` for an instant, then removed.
  function pageSpans() {
    const has = (el) => { const t = getComputedStyle(el).gridTemplateColumns; return /content-start/.test(t) && /wide-start/.test(t); };
    const page = [...document.querySelectorAll(".page, main, body, body > *, main > *")].find((el) => shown(el) && has(el)) || [...document.querySelectorAll("div, article, section")].slice(0, 400).find((el) => shown(el) && has(el));
    if (!page) return null;
    const at = (name) => {
      const d = document.createElement("div"); d.style.cssText = `grid-column:${name};block-size:0;min-block-size:0;margin:0;padding:0;border:0;visibility:hidden;pointer-events:none`;
      page.appendChild(d); const r = d.getBoundingClientRect(); d.remove(); return { L: r.left, R: r.right };
    };
    const cs = getComputedStyle(page); let cols = 0, inside = false;
    for (const m of cs.gridTemplateColumns.matchAll(/\[([^\]]*)\]|[\d.]+px/g)) { if (m[1] !== undefined) { if (/wide-start/.test(m[1])) inside = true; if (/wide-end/.test(m[1])) inside = false; } else if (inside) cols++; }
    return { content: at("content"), wide: at("wide"), cols, gap: parseFloat(cs.columnGap) || 0 };
  }
  function bands() {
    const vw = document.documentElement.clientWidth, vh = innerHeight, S = pageSpans(), same = (a, b) => Math.abs(a - b) <= 2;
    const picture = (e, s) => e.matches("img,video,picture,canvas,svg,iframe") || s.backgroundImage !== "none";
    const ink = (e) => { const lb = ownText(e) ? lineBoxes(e) : []; return lb.length ? { L: Math.min(...lb.map((l) => l.x)), R: Math.max(...lb.map((l) => l.x2)), text: true } : null; };
    // A band's span comes from its children on the page grid: the widest one (W), all of them together (U), and
    // whether one picture runs from edge to edge. A child that reaches a window edge and paints no picture is
    // looked through; a faint or blended overlay is not a picture.
    const measure = (el, depth, acc) => {
      const add = (box, pic) => {
        if (!box || box.R <= box.L) return;
        if (!acc.W || box.R - box.L > acc.W.R - acc.W.L) acc.W = box;
        acc.U = acc.U ? { L: Math.min(acc.U.L, box.L), R: Math.max(acc.U.R, box.R), text: acc.U.text && box.text } : { ...box };
        if (pic && box.L <= 1 && box.R >= vw - 1) acc.full = true;
      };
      add(ink(el), false);
      for (const k of el.children) {
        if (!shown(k) || hidden(k)) continue;
        const r = k.getBoundingClientRect(), s = getComputedStyle(k); if (r.width < 8 || r.height < 8) continue;
        const pic = picture(k, s); if (pic && (+s.opacity < 0.3 || s.mixBlendMode !== "normal")) continue;
        // Only a picture bleeds. A text block or a wrapper that reaches a window edge is read from what is inside it.
        if ((r.left <= 1 || r.right >= vw - 1) && !pic) { if (depth < 4) measure(k, depth + 1, acc); }
        else add({ L: r.left, R: r.right, text: !pic && !!k.textContent.trim() }, pic);
      }
      return acc;
    };
    const spanOf = (b) => {
      if (!b || b.R <= b.L) return "empty";
      if (b.L <= 1 && b.R >= vw - 1) return "full";
      if (!S) return `${Math.max(1, Math.round((Math.max(0, b.L) / vw) * 24) + 1)}–${Math.min(24, Math.round((Math.min(vw, b.R) / vw) * 24))}`;  // no named spans: 24ths of the window
      if (b.L <= 1 || b.R >= vw - 1) return "bleed";
      if (same(b.L, S.content.L) && (same(b.R, S.content.R) || (b.text && b.R < S.content.R))) return "content";  // text under a measure cap still sits on content
      if (same(b.L, S.wide.L) && (same(b.R, S.wide.R) || (b.text && b.R < S.wide.R && b.R > S.content.R))) return "wide";
      const pitch = (S.wide.R - S.wide.L + S.gap) / (S.cols || 24), c0 = Math.round((b.L - S.wide.L) / pitch) + 1, c1 = Math.round((b.R - S.wide.L + S.gap) / pitch);
      return `c${c0}–${c1}`;
    };
    // full: one picture from edge to edge. bleed: the children reach one edge. wide: together they fill wide.
    // content or wide: the widest child sits there. Else the columns they cover.
    const bandSpan = (m) => {
      if (!m.U) return "empty";
      if (m.full) return "full";
      const u = spanOf(m.U), w = spanOf(m.W);
      if (!S) return u;
      return u === "full" || u === "bleed" ? "bleed" : u === "wide" ? "wide" : w === "content" || w === "wide" ? w : u;
    };
    const list = bandList().map((el) => {
      let left = vw, right = 0, biggest = 0;
      for (const e of [el, ...el.querySelectorAll("*")]) {
        if (!shown(e)) continue;
        const s = getComputedStyle(e), r = e.getBoundingClientRect(), text = ownText(e);
        if ((!text && !picture(e, s)) || !r.width || r.height < 8) continue;
        if (!text) { left = Math.min(left, r.left); right = Math.max(right, r.right); continue; }
        biggest = Math.max(biggest, parseFloat(s.fontSize));
        const lb = lineBoxes(e); if (lb.length) { left = Math.min(left, ...lb.map((l) => l.x)); right = Math.max(right, ...lb.map((l) => l.x2)); }
      }
      const r = el.getBoundingClientRect(), own = getComputedStyle(el), g = ground(el), edge = r.left <= 1 && r.right >= vw - 1;
      // A band placed on a span is that span. A band that runs from edge to edge is read from its children.
      let span = !edge ? spanOf({ L: r.left, R: r.right, text: !picture(el, own) }) : picture(el, own) ? "full" : bandSpan(measure(el, 0, { W: null, U: null, full: false }));
      if (!S && span !== "full") span = right > left ? spanOf({ L: left, R: right }) : "empty";  // without named spans: the extent of the text and pictures
      return { el: name(el), span, ground: g.rgb, picture: !!g.picture, screens: +(r.height / vh).toFixed(2), biggest };
    });
    const navs = [...document.querySelectorAll("nav")].filter(shown).map((n) => [...n.querySelectorAll("a")].filter(shown).length);
    return { list, named: !!S, nav: navs.length ? Math.max(...navs) : 0, screens: +(document.documentElement.scrollHeight / vh).toFixed(1) };
  }
  // Gaps: between stacked blocks that share a left edge, box to box, named by what the two blocks are
  // (Title→Body, picture→Small). The rhythm unit is --line when the page sets it, else the body's line height.
  function gaps() {
    const vw = document.documentElement.clientWidth, S = pageSpans(), TOPS = ROLE_TOPS;
    const unitProbe = document.createElement("div"); unitProbe.style.cssText = "position:absolute;visibility:hidden;block-size:var(--line, 0px);inline-size:1px";
    document.body.appendChild(unitProbe); let unit = unitProbe.getBoundingClientRect().height; unitProbe.remove();
    const paras = [...document.querySelectorAll("p")].filter((e) => shown(e) && !hidden(e) && e.textContent.trim().length > 80);
    if (!unit && paras.length) unit = parseFloat(getComputedStyle(paras[0]).lineHeight) || 0;
    const blocks = new Set(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode()) && blocks.size < 600;) if (n.textContent.trim() && !n.parentElement.closest("script,style,noscript,template,nav")) { const el = block(n); if (el && el !== document.body) blocks.add(el); }
    const items = [];
    for (const el of blocks) {
      if (!shown(el) || hidden(el)) continue;
      const r = el.getBoundingClientRect(), s = getComputedStyle(el), size = parseFloat(s.fontSize);
      if (r.width < 8 || r.height < 8 || /fixed|sticky/.test(s.position)) continue;
      items.push({ el, kind: TOPS.find(([, top]) => size < top)[0], size, text: true, L: r.left + parseFloat(s.paddingLeft), T: r.top + scrollY, B: r.bottom + scrollY, R: r.right });
    }
    // Pictures: media elements, and boxes that paint a picture or a plate and hold no text.
    const media = "img,video,picture,canvas,svg,[role=img]";
    for (const el of document.querySelectorAll("body *")) {
      if (!el.matches(media) && (el.textContent.trim() || getComputedStyle(el).backgroundImage === "none")) continue;
      if (!shown(el) || (el.parentElement.closest(media) && true)) continue;
      const r = el.getBoundingClientRect(); if (r.width < 120 || r.height < 60) continue;
      items.push({ el, kind: "picture", size: 0, text: false, L: r.left, T: r.top + scrollY, B: r.bottom + scrollY, R: r.right });
    }
    const holder = (it) => it.el.closest("section,article,header,footer,main,figure,li") || document.body, above = new Map(), pairs = [];
    for (const b of items) {
      const a = items.filter((a) => a !== b && !a.el.contains(b.el) && !b.el.contains(a.el) && Math.abs(a.L - b.L) <= 2 && a.B <= b.T + 1 && b.T - a.B <= 320 && holder(a) === holder(b)).sort((p, q) => q.B - p.B)[0];
      if (!a || (!a.text && !b.text)) continue;
      above.set(b, a);
      if (a.kind === b.kind && b.T - a.B < 2) continue;  // lines of one block
      // Two pairs are the same relation when the roles and the elements match: p after p is not dd after dd.
      pairs.push({ rel: `${a.kind}→${b.kind}`, tags: `${a.el.tagName.toLowerCase()}→${b.el.tagName.toLowerCase()}`, gap: Math.round(b.T - a.B), a: name(a.el), b: name(b.el) });
    }
    const floats = [];
    for (const [c, h] of above) { const a = above.get(h); if (a && a.text && h.text && c.text && h.size >= 1.15 * c.size && a.size < h.size && h.T - a.B <= c.T - h.B) floats.push(name(h.el)); }
    // Margins: type that starts inside the page margin, and picture edges that stop inside it without reaching the window edge.
    const edge = S ? S.wide.L : 0, inMargin = { type: [], pictures: [] };
    if (edge > 4) for (const it of items) {
      const lb = it.text ? lineBoxes(it.el) : null, L = lb && lb.length ? Math.min(...lb.map((l) => l.x)) : it.L, R = lb && lb.length ? Math.max(...lb.map((l) => l.x2)) : it.R;
      if (it.text ? (L >= 0 && L < edge - 2) || (R > vw - edge + 2 && R <= vw) : (L > 1 && L < edge - 2) || (R < vw - 1 && R > vw - edge + 2)) inMargin[it.text ? "type" : "pictures"].push(name(it.el));
    }
    return { pairs, floats: uniq(floats, 8), unit: +unit.toFixed(2), margin: { type: uniq(inMargin.type, 8), pictures: uniq(inMargin.pictures, 8) } };
  }
  function defaults() {
    const out = { mono: [], accent: [], labels: [], numbered: 0, numberedLabels: 0, headings: 0, pills: [], cards: [], centredHero: null, fadeIn: 0 };
    const vw = document.documentElement.clientWidth, short = (el) => name(el);
    pen = pen || document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const mono = (s) => { if (/mono|courier|consolas|menlo|monaco/i.test(s.fontFamily.split(",")[0])) return true; pen.font = `${s.fontStyle} ${s.fontWeight} 40px ${s.fontFamily}`; return Math.abs(pen.measureText("iiiiiiii").width - pen.measureText("MMMMMMMM").width) < 0.5; };
    const heads = [...document.querySelectorAll("h1,h2,h3")].filter((h) => shown(h) && !hidden(h)), big = [];
    const laidOut = (el) => { const s = getComputedStyle(el); return s.display !== "none" && s.visibility !== "hidden" && el.getClientRects().length > 0; };
    for (const el of document.querySelectorAll("body *")) {
      if (!laidOut(el)) continue;
      const s = getComputedStyle(el), r = el.getBoundingClientRect();
      // Hidden until scrolled to: transparent below the first screen, with a transition or animation waiting.
      if (+s.opacity < 0.05 && r.top + scrollY > innerHeight && r.height > 20 && (parseFloat(s.transitionDuration) > 0 || s.animationName !== "none")) out.fadeIn++;
      // Cards: three or more siblings in a row, equal in width, with the same inner structure.
      // A row of figures (each sibling led by a number at Title size or more) is a band, not a default.
      const kids = [...el.children].filter(laidOut);
      if (kids.length >= 3) {
        const figure = (c) => { const top = [c, ...c.querySelectorAll("*")].filter(ownText).sort((a, b) => parseFloat(getComputedStyle(b).fontSize) - parseFloat(getComputedStyle(a).fontSize))[0]; return !!top && parseFloat(getComputedStyle(top).fontSize) >= 40 && /\d/.test(top.textContent); };
        const groups = {};
        for (const c of kids) {
          const cr = c.getBoundingClientRect(), inner = [...c.querySelectorAll("*")].filter(ownText);
          if (cr.width < 120 || cr.height < 80 || inner.length < 2) continue;
          (groups[`${Math.round(cr.width / 4)}|${Math.round((cr.top + scrollY) / 8)}|${inner.map((e) => e.tagName).join(",")}`] ||= []).push(c);
        }
        for (const k in groups) if (groups[k].length >= 3 && !groups[k].every(figure)) { out.cards.push(`${groups[k].length} × ${short(groups[k][0])}`); break; }
      }
      if (!shown(el)) continue;
      if (ownText(el) && !hidden(el) && parseFloat(s.fontSize) <= 18 && mono(s)) out.mono.push(short(el));
      // Small numbered labels: "01", "02 —".
      if (parseFloat(s.fontSize) <= 18 && !hidden(el) && [...el.childNodes].some((n) => n.nodeType === 3 && /^0\d[.)]?$|^0\d\s*[—–\-·.:|]\s*\S/.test(n.textContent.trim()))) out.numberedLabels++;
      if (ownText(el) && !hidden(el) && parseFloat(s.fontSize) >= 32 && !el.closest("h1,h2,h3") && !big.some((b) => b.contains(el))) big.push(el);
      // Pill: a control or tag whose corner radius is half its height.
      if (r.height >= 16 && r.height <= 80 && r.width >= r.height * 1.4 && el.textContent.trim() && el.matches("a,button,[role=button],span,li,div,label")) {
        const raw = s.borderTopLeftRadius, rad = /%/.test(raw) ? (parseFloat(raw) / 100) * r.height : parseFloat(raw);
        const painted = rgba(s.backgroundColor)[3] > 0.05 || s.backgroundImage !== "none" || (parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== "none");
        if (painted && rad >= r.height * 0.45) out.pills.push(short(el));
      }
    }
    for (const h of [...heads, ...big]) {  // an italic or differently coloured run inside a heading or other large type
      const s = getComputedStyle(h), base = rgba(s.color), len = h.textContent.trim().length;
      for (const e of h.querySelectorAll("em,i,span,b,strong,mark,a")) {
        if (!ownText(e) || !shown(e)) continue;
        const es = getComputedStyle(e), c = rgba(es.color), l = e.textContent.trim().length; if (!l || l >= len * 0.8) continue;
        const italic = (es.fontStyle !== "normal") !== (s.fontStyle !== "normal"), colour = Math.max(Math.abs(c[0] - base[0]), Math.abs(c[1] - base[1]), Math.abs(c[2] - base[2])) > 40;
        if (italic || colour) { out.accent.push(`${short(h)} ${italic ? "italic" : "colour"} "${e.textContent.trim().slice(0, 20)}"`); break; }
      }
    }
    // A small label directly before a section heading, often numbered.
    const h2 = heads.filter((h) => h.tagName !== "H1"); out.headings = h2.length;
    for (const h of h2) {
      const size = parseFloat(getComputedStyle(h).fontSize);
      let p = h.previousElementSibling; if (!p && h.parentElement) p = h.parentElement.previousElementSibling;
      if (!p || !shown(p)) continue;
      const leaf = [p, ...p.querySelectorAll("*")].filter((e) => ownText(e) && shown(e)), t = p.textContent.trim().replace(/\s+/g, " ");
      if (!leaf.length || t.length > 48 || !leaf.every((e) => parseFloat(getComputedStyle(e).fontSize) <= Math.min(18, size * 0.6))) continue;
      out.labels.push(`${short(p)} "${t.slice(0, 20)}"`); if (/^(0\d|\d{1,2}\b|no\.?\s*\d)/i.test(t)) out.numbered++;
    }
    // A centred hero title sitting on a picture.
    const h1 = heads.find((h) => h.tagName === "H1");
    if (h1) {
      const s = getComputedStyle(h1), lb = lineBoxes(h1), r = h1.getBoundingClientRect();
      const mid = lb.length ? (Math.min(...lb.map((l) => l.x)) + Math.max(...lb.map((l) => l.x2))) / 2 : (r.left + r.right) / 2;
      const under = document.elementsFromPoint((r.left + r.right) / 2, Math.min(innerHeight - 1, Math.max(0, (r.top + r.bottom) / 2))).some((e) => e !== h1 && !h1.contains(e) && (e.matches("img,video,picture,canvas") || /url\(|gradient/.test(getComputedStyle(e).backgroundImage)));
      if (/center/.test(s.textAlign) && Math.abs(mid - vw / 2) < vw * 0.04 && under) out.centredHero = short(h1);
    }
    for (const k of ["mono", "accent", "labels", "pills", "cards"]) out[k] = uniq(out[k], 6);
    return out;
  }
  function controls() {  // what a keyboard should be able to reach
    const sel = "a[href],button,input:not([type=hidden]),select,textarea,summary,[tabindex]:not([tabindex='-1']),[role=button],[onclick]";
    return [...document.querySelectorAll(sel)].filter((e) => shown(e) && !e.disabled && !e.closest("[inert],[aria-hidden=true]"));
  }
  function report() {
    const paras = [...document.querySelectorAll("p,li,dd,blockquote")].filter((p) => shown(p) && !hidden(p) && p.textContent.trim().length > 140)
      .sort((a, b) => b.textContent.length - a.textContent.length).slice(0, 6);
    const measure = paras.map((p) => Object.assign({ el: name(p), size: parseFloat(getComputedStyle(p).fontSize) }, charsPerLine(p))).filter((m) => m.lines);
    const crops = [...document.querySelectorAll("img")].filter((i) => shown(i) && i.getBoundingClientRect().width >= 120)
      .map((i) => Object.assign({ el: name(i), sized: i.hasAttribute("width") && i.hasAttribute("height"), alt: i.hasAttribute("alt") }, focalCrop(i) || {}));
    const heads = [...document.querySelectorAll("h1,h2,h3")].filter((h) => shown(h) && !hidden(h)).slice(0, 40).map((h) => ({ el: name(h), lines: lineBoxes(h).length, size: parseFloat(getComputedStyle(h).fontSize) }));
    const tb = textBoxes();
    return { width: document.documentElement.clientWidth, height: document.documentElement.scrollHeight, overflow: hOverflow(), clipped: clippedText(), sizes: typeSizes(),
      measure, crops, heads, overlaps: tb.overlaps, text: tb.boxes, small: uniq(tb.boxes.filter((b) => b.size < 13).map((b) => `${b.id} ${b.size}px`), 8) };
  }
  return { hOverflow, clippedText, typeSizes, charsPerLine, focusReport, focalCrop, clamps, textBoxes, bands, gaps, defaults, controls, report,
    seen: new Set(), step() { const a = document.activeElement, r = focusReport(); if (!r) return null; r.again = this.seen.has(a); this.seen.add(a); return r; },
    unreached() { return uniq(controls().filter((e) => !this.seen.has(e)).map(name), 8); } };
})();
