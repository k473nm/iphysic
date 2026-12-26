/* iPhysic — optics laboratory (reflection, refraction, prism, lens, spectrum, mirrors, diffraction, polarization) */
(() => {
"use strict";
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const fa = n => Number(n).toLocaleString("fa-IR", { maximumFractionDigits: 1 });
const fa2 = n => Number(n).toLocaleString("fa-IR", { maximumFractionDigits: 2 });
const setText = (id, v) => { const e = $(id); if (e) e.textContent = v; };
const setHTML = (id, v) => { const e = $(id); if (e) e.innerHTML = v; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

if ($("#opticDrawing")) {
  const st = {
    k: "reflection",
    angle: 40, n1: 1, n2: 1.5,
    lensDo: 2, lensF: .8,
    mirror: "concave", mirDo: 2, mirF: .8,
    wavelength: 550, slit: 4, screen: 2,
    pol1: 0, pol2: 60
  };
  const info = {
    reflection: ["بازتاب نور", "زاویهٔ تابش و بازتاب را مقایسه کن."],
    refraction: ["شکست نور", "زاویه و ضریب شکست دو محیط را تغییر بده."],
    prism: ["منشور", "نور سفید در منشور به رنگ‌ها تجزیه می‌شود."],
    lens: ["عدسی همگرا", "فاصلهٔ جسم و فاصلهٔ کانونی را تغییر بده و تصویر را ببین."],
    dispersion: ["طیف نور سفید", "رنگ‌های نور سفید را در منشور ببین."],
    mirrors: ["آینهٔ مقعر و محدب", "با تغییر فاصلهٔ جسم، تصویر را در آینهٔ مقعر و محدب ببین."],
    diffraction: ["پراش و تداخل", "طول موج، فاصلهٔ شکاف‌ها و فاصلهٔ پرده را تغییر بده."],
    polarization: ["قطبش نور", "زاویهٔ دو قطبشگر را تغییر بده و شدت نور عبوری را ببین."]
  };
  const colors = ["#f35c65", "#f6a64e", "#f4e36b", "#52d68b", "#4ca9ee", "#9a83ff"];

  function controlsHTML() {
    const k = st.k;
    const angleBlock = (label) => `<label class="field-label" for="oAngle">${label || "زاویهٔ تابش"} <output id="oAngleOut">${fa(st.angle)}°</output></label>
      <input id="oAngle" data-okey="angle" type="range" min="5" max="80" step="1" value="${st.angle}">
      <div class="angle-presets"><button type="button" data-oangle="30">۳۰°</button><button type="button" data-oangle="45">۴۵°</button><button type="button" data-oangle="60">۶۰°</button></div>`;
    if (k === "reflection") return angleBlock("زاویهٔ تابش");
    if (k === "refraction") {
      return `${angleBlock("زاویهٔ تابش")}
        <div class="refraction-controls">
          <label class="field-label" for="oN1">ضریب شکست محیط اول <output id="oN1Out">${fa2(st.n1)}</output></label>
          <input id="oN1" data-okey="n1" type="range" min="1" max="2.2" step=".05" value="${st.n1}">
          <label class="field-label" for="oN2">ضریب شکست محیط دوم <output id="oN2Out">${fa2(st.n2)}</output></label>
          <input id="oN2" data-okey="n2" type="range" min="1" max="2.2" step=".05" value="${st.n2}">
          <p class="control-hint">برای دیدن بازتاب کلی داخلی، ضریب شکست محیط اول را از محیط دوم بیشتر کن و زاویهٔ تابش را افزایش بده.</p>
        </div>`;
    }
    if (k === "prism") return `${angleBlock("زاویهٔ تابش روی وجه")}<p class="control-hint">زاویهٔ تابش را تغییر بده و پهنای طیف خروجی را ببین.</p>`;
    if (k === "dispersion") return `${angleBlock("زاویهٔ تابش روی وجه")}<p class="control-hint">نور سفید از شیشه عبور می‌کند و به رنگ‌های طیف تجزیه می‌شود.</p>`;
    if (k === "lens") {
      return `<label class="field-label" for="oLensDo">فاصلهٔ جسم از عدسی <output id="oLensDoOut">${fa(st.lensDo)} m</output></label>
        <input id="oLensDo" data-okey="lensDo" type="range" min=".5" max="4" step=".1" value="${st.lensDo}">
        <label class="field-label" for="oLensF">فاصلهٔ کانونی عدسی <output id="oLensFOut">${fa(st.lensF)} m</output></label>
        <input id="oLensF" data-okey="lensF" type="range" min=".3" max="1.5" step=".1" value="${st.lensF}">
        <p class="control-hint">وقتی جسم داخل فاصلهٔ کانونی باشد، تصویر مجازی، بزرگ و مستقیم است.</p>`;
    }
    if (k === "mirrors") {
      return `<div class="chip-row" role="group" aria-label="نوع آینه">
          <button type="button" class="chip-btn ${st.mirror === "concave" ? "active" : ""}" data-oact="mirror" data-val="concave">مقعر</button>
          <button type="button" class="chip-btn ${st.mirror === "convex" ? "active" : ""}" data-oact="mirror" data-val="convex">محدب</button>
        </div>
        <label class="field-label" for="oMirDo">فاصلهٔ جسم از آینه <output id="oMirDoOut">${fa(st.mirDo)} m</output></label>
        <input id="oMirDo" data-okey="mirDo" type="range" min=".5" max="4" step=".1" value="${st.mirDo}">
        <label class="field-label" for="oMirF">فاصلهٔ کانونی آینه <output id="oMirFOut">${fa(st.mirF)} m</output></label>
        <input id="oMirF" data-okey="mirF" type="range" min=".3" max="1.5" step=".1" value="${st.mirF}">
        <p class="control-hint">آینهٔ محدب همیشه تصویر مجازی، کوچک و مستقیم می‌سازد.</p>`;
    }
    if (k === "diffraction") {
      return `<label class="field-label" for="oWl">طول موج نور <output id="oWlOut">${fa(st.wavelength)} nm</output></label>
        <input id="oWl" data-okey="wavelength" type="range" min="400" max="700" step="10" value="${st.wavelength}">
        <label class="field-label" for="oSlit">فاصلهٔ دو شکاف d <output id="oSlitOut">${fa(st.slit)} µm</output></label>
        <input id="oSlit" data-okey="slit" type="range" min="2" max="10" step=".5" value="${st.slit}">
        <label class="field-label" for="oScreen">فاصلهٔ پرده L <output id="oScreenOut">${fa(st.screen)} m</output></label>
        <input id="oScreen" data-okey="screen" type="range" min="1" max="4" step=".5" value="${st.screen}">
        <p class="control-hint">فاصلهٔ نوارهای روشن Δy = λL/d است.</p>`;
    }
    return `<label class="field-label" for="oPol1">زاویهٔ قطبشگر اول <output id="oPol1Out">${fa(st.pol1)}°</output></label>
      <input id="oPol1" data-okey="pol1" type="range" min="0" max="90" step="5" value="${st.pol1}">
      <label class="field-label" for="oPol2">زاویهٔ قطبشگر دوم <output id="oPol2Out">${fa(st.pol2)}°</output></label>
      <input id="oPol2" data-okey="pol2" type="range" min="0" max="90" step="5" value="${st.pol2}">
      <p class="control-hint">شدت عبوری از قانون مالوس پیروی می‌کند: I = I₀ cos²θ.</p>`;
  }

  function renderControls() {
    setHTML("#opticControls", controlsHTML());
    setText("#opticTitle", info[st.k][0]);
    setText("#opticSubtitle", info[st.k][1]);
  }

  function readings(l1, v1, l2, v2, l3, v3) {
    setText("#or1l", l1); setHTML("#or1", v1);
    setText("#or2l", l2); setHTML("#or2", v2);
    setText("#or3l", l3); setHTML("#or3", v3);
  }

  const defs = `<defs>
    <radialGradient id="oGlow"><stop stop-color="#fff3c4"/><stop offset="1" stop-color="#ffcf6b" stop-opacity="0"/></radialGradient>
  </defs>`;

  function drawReflection() {
    const a = st.angle * Math.PI / 180;
    const dx = 150 * Math.sin(a), dy = 150 * Math.cos(a);
    let h = defs;
    h += `<line class="surface" x1="30" y1="190" x2="610" y2="190"/>`;
    h += `<line class="normal" x1="320" y1="30" x2="320" y2="345"/>`;
    h += `<path class="ray" d="M${(320 - dx).toFixed(1)} ${(190 - dy).toFixed(1)} L320 190 L${(320 + dx).toFixed(1)} ${(190 - dy).toFixed(1)}"/>`;
    h += `<path d="M320 150 A40 40 0 0 0 ${(320 - 40 * Math.sin(a)).toFixed(1)} ${(190 - 40 * Math.cos(a)).toFixed(1)}" fill="none" stroke="#9b83ff" stroke-width="2"/>`;
    h += `<text x="90" y="70" class="ray-label">پرتو تابش</text><text x="455" y="70" class="ray-label">پرتو بازتاب</text>`;
    h += `<text x="330" y="50" class="ray-label">خط عمود</text>`;
    h += `<text x="240" y="235" text-anchor="end" class="ray-label">θ₁ = ${fa(st.angle)}°</text>`;
    h += `<text x="400" y="235" class="ray-label">θ₂ = ${fa(st.angle)}°</text>`;
    setHTML("#opticDrawing", h);
    readings("زاویهٔ تابش θ₁", `${fa(st.angle)}°`, "زاویهٔ بازتاب θ₂", `${fa(st.angle)}°`, "زاویه با سطح", `${fa(90 - st.angle)}°`);
    setText("#opticExplain", "در بازتاب منظم، زاویهٔ تابش با زاویهٔ بازتاب برابر است. هر دو زاویه از خط عمود بر سطح اندازه‌گیری می‌شوند؛ پرتو تابش، پرتو بازتاب و خط عمود در یک صفحه‌اند.");
  }

  function drawRefraction() {
    const a = st.angle * Math.PI / 180, n1 = st.n1, n2 = st.n2;
    const sinR = n1 * Math.sin(a) / n2;
    const total = sinR > 1;
    const r = total ? null : Math.asin(clamp(sinR, -1, 1));
    const dx = 150 * Math.sin(a), dy = 150 * Math.cos(a);
    const rod = total ? a * Math.PI / 2 / Math.PI * 180 : r * 180 / Math.PI;
    let h = defs;
    h += `<rect x="0" y="190" width="640" height="170" fill="#2a91b933"/>`;
    h += `<line class="surface" x1="30" y1="190" x2="610" y2="190"/>`;
    h += `<line class="normal" x1="320" y1="30" x2="320" y2="345"/>`;
    h += `<path class="ray" d="M${(320 - dx).toFixed(1)} ${(190 - dy).toFixed(1)} L320 190"/>`;
    if (total) {
      h += `<path class="ray" stroke="#f6bd60" d="M320 190 L${(320 + dx).toFixed(1)} ${(190 - dy).toFixed(1)}"/>`;
      h += `<text x="34" y="228" class="ray-label" fill="#ffcf6b">بازتاب کلی داخلی</text>`;
    } else {
      const rx = 150 * Math.sin(r), ry = 150 * Math.cos(r);
      h += `<path class="ray" d="M320 190 L${(320 + rx).toFixed(1)} ${(190 + ry).toFixed(1)}"/>`;
      h += `<text x="440" y="305" class="ray-label">زاویهٔ شکست ${fa(rod)}°</text>`;
    }
    h += `<text x="34" y="48" class="ray-label">محیط اول · n₁ = ${fa2(n1)}</text>`;
    h += `<text x="34" y="228" class="ray-label">محیط دوم · n₂ = ${fa2(n2)}</text>`;
    setHTML("#opticDrawing", h);
    readings("زاویهٔ تابش θ₁", `${fa(st.angle)}°`, "زاویهٔ شکست θ₂", total ? "بازتاب کلی" : `${fa(rod)}°`, "ضریب شکست نسبی", fa2(n2 / n1));
    const detail = total ? "زاویهٔ تابش از زاویهٔ حدی بیشتر است؛ پرتو به محیط دوم وارد نمی‌شود و بازتاب کلی داخلی رخ می‌دهد." : "زاویهٔ شکست از رابطهٔ n₁ sinθ₁ = n₂ sinθ₂ به دست می‌آید. با ورود نور از محیط چگال‌تر به رقیق‌تر، پرتو از خط عمود دور می‌شود.";
    setText("#opticExplain", "قانون اسنل: n₁ sin(θ₁) = n₂ sin(θ₂). " + detail);
  }

  function drawPrism() {
    const a = st.angle * Math.PI / 180;
    const ex = 250, ey = 190;
    const sx = ex - 160 * Math.cos(a), sy = ey - 160 * Math.sin(a);
    let h = defs;
    h += `<path d="M250 65 L445 190 L250 315 Z" fill="#58d8e826" stroke="#5ad9e8" stroke-width="3"/>`;
    h += `<path class="ray" d="M${sx.toFixed(1)} ${sy.toFixed(1)} L${ex} ${ey}" stroke="#ffffff"/>`;
    h += `<path class="ray" d="M${ex} ${ey} L405 228" stroke="#dff8ff" stroke-width="3"/>`;
    const spread = 26 + st.angle * .28;
    colors.forEach((c, i) => {
      h += `<path d="M405 228 L600 ${(128 + i * spread).toFixed(1)}" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    });
    h += `<text x="120" y="52" class="ray-label">نور سفید</text>`;
    h += `<text x="462" y="56" class="ray-label">طیف مرئی</text>`;
    setHTML("#opticDrawing", h);
    readings("زاویهٔ تابش θ₁", `${fa(st.angle)}°`, "تعداد رنگ‌های طیف", "۶ رنگ", "پدیده", "پاشیدگی نور");
    setText("#opticExplain", "نور سفید در منشور به دلیل تفاوت میزان شکست طول موج‌های مختلف، به رنگ‌های گوناگون تجزیه می‌شود. قرمز کمترین و بنفش بیشترین انحراف را دارد.");
  }

  function drawDispersion() {
    const a = st.angle * Math.PI / 180;
    let h = defs;
    h += `<path d="M230 70 L420 190 L230 310 Z" fill="#58d8e826" stroke="#5ad9e8" stroke-width="3"/>`;
    h += `<path class="ray" d="M30 ${190 - 24 * Math.sin(a)} H230 V190" stroke="#ffffff"/>`;
    colors.forEach((c, i) => {
      h += `<path d="M420 190 L610 ${(100 + i * 34).toFixed(1)}" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    });
    h += `<text x="46" y="150" class="ray-label">نور سفید</text>`;
    setHTML("#opticDrawing", h);
    readings("زاویهٔ تابش", `${fa(st.angle)}°`, "کم‌شکست‌ترین رنگ", "قرمز", "بیشترین شکست", "بنفش");
    setText("#opticExplain", "نور سفید ترکیبی از رنگ‌های طیف مرئی است. در شیشه، قرمز کمترین و بنفش بیشترین میزان شکست را دارد؛ به همین دلیل نور سفید هنگام خروج از منشور به نوار رنگی تجزیه می‌شود.");
  }

  function drawLens() {
    const f = st.lensF, d0 = st.lensDo, scale = 70;
    const cx = 300, axis = 190, fPx = f * scale;
    let h = defs;
    h += `<line x1="20" y1="${axis}" x2="625" y2="${axis}" stroke="#6a8fa8" stroke-width="2"/>`;
    h += `<path d="M${cx} 42 Q${cx - 42} ${axis} ${cx} 338 Q${cx + 42} ${axis} ${cx} 42 Z" fill="#58d8e826" stroke="#5ad9e8" stroke-width="3"/>`;
    // focal points
    [-1, 1].forEach(s => {
      const fx = cx + s * fPx;
      h += `<circle cx="${fx.toFixed(1)}" cy="${axis}" r="5" fill="#ffcf6b"/>`;
      h += `<text x="${fx.toFixed(1)}" y="${axis + 26}" text-anchor="middle" font-size="12" class="ray-label">${s < 0 ? "F" : "F′"}</text>`;
    });
    const objX = cx - d0 * scale, objTop = axis - 55;
    // object
    h += `<path d="M${objX.toFixed(1)} ${axis} V${objTop} M${objX.toFixed(1)} ${objTop} l-6 11 M${objX.toFixed(1)} ${objTop} l6 11" stroke="#4fe0f0" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    h += `<text x="${(objX + 10).toFixed(1)}" y="${objTop + 6}" font-size="12" class="ray-label">جسم</text>`;
    // lens equation
    const eps = Math.abs(d0 - f) < .06;
    const di = eps ? Infinity : f * d0 / (d0 - f);
    const m = di === Infinity ? Infinity : -di / d0;
    if (eps) {
      h += `<text x="450" y="70" text-anchor="middle" font-size="13" class="ray-label">تصویر در بی‌نهایت</text>`;
      h += `<path class="ray" d="M${objX.toFixed(1)} ${objTop} H${cx} L${(cx + 300).toFixed(1)} ${(objTop + (axis - objTop) * 300 / fPx).toFixed(1)}"/>`;
    } else {
      const imgX = cx + di * scale;
      const imgTop = axis - m * 55;
      // ray 1: parallel to axis then through F'
      h += `<path class="ray" d="M${objX.toFixed(1)} ${objTop} H${cx}"/>`;
      const slope = (axis - objTop) / fPx; // y increase per px
      const xEnd = 620;
      h += `<path class="ray" d="M${cx} ${objTop} L${xEnd} ${(objTop + slope * (xEnd - cx)).toFixed(1)}"/>`;
      // ray 2: through optical centre
      const slope2 = (axis - objTop) / (cx - objX);
      h += `<path class="ray" d="M${objX.toFixed(1)} ${objTop} L${xEnd} ${(objTop + slope2 * (xEnd - objX)).toFixed(1)}"/>`;
      // image arrow
      if (isFinite(imgX) && imgX > 0 && imgX < 630) {
        const virtual = di < 0;
        const col = virtual ? "#ff9f6b" : "#ffcf6b";
        h += `<path d="M${imgX.toFixed(1)} ${axis} V${imgTop.toFixed(1)}" stroke="${col}" stroke-width="4" stroke-dasharray="${virtual ? "6 5" : "0"}" fill="none"/>`;
        h += `<circle cx="${imgX.toFixed(1)}" cy="${imgTop.toFixed(1)}" r="4" fill="${col}"/>`;
        h += `<text x="${imgX.toFixed(1)}" y="${(imgTop > axis ? imgTop + 20 : imgTop - 12).toFixed(1)}" text-anchor="middle" font-size="12" class="ray-label">تصویر ${virtual ? "مجازی" : "حقیقی"}</text>`;
      }
    }
    setHTML("#opticDrawing", h);
    const virtual = di < 0, real = di > 0;
    const type = eps ? "در بی‌نهایت" : (real ? "حقیقی، وارونه" : "مجازی، مستقیم");
    readings("فاصلهٔ تصویر", eps ? "∞" : `${fa2(Math.abs(di))} m`, "بزرگ‌نمایی", eps ? "∞" : fa2(Math.abs(m)), "نوع تصویر", type);
    setText("#opticExplain", "رابطهٔ عدسی همگرا: 1/f = 1/d₀ + 1/dᵢ. اگر جسم بیرون از فاصلهٔ کانونی باشد، تصویر حقیقی و وارونه است؛ اگر داخل فاصلهٔ کانونی باشد، تصویر مجازی، بزرگ‌تر و مستقیم است. بزرگ‌نمایی m = −dᵢ/d₀ است.");
  }

  function drawMirrors() {
    const concave = st.mirror === "concave";
    const fSigned = concave ? st.mirF : -st.mirF;
    const d0 = st.mirDo, scale = 65;
    const mx = 505, axis = 190;
    let h = defs;
    h += `<line x1="20" y1="${axis}" x2="625" y2="${axis}" stroke="#6a8fa8" stroke-width="2"/>`;
    // mirror arc
    const arc = concave ? `M475 60 Q570 ${axis} 475 320` : `M535 60 Q440 ${axis} 535 320`;
    h += `<path d="${arc}" fill="none" stroke="#7fe1f2" stroke-width="5" stroke-linecap="round"/>`;
    h += `<path d="${arc}" fill="none" stroke="#39d5e822" stroke-width="14" stroke-linecap="round"/>`;
    const xF = mx + fSigned * scale;
    h += `<circle cx="${xF.toFixed(1)}" cy="${axis}" r="5" fill="#ffcf6b"/>`;
    h += `<text x="${xF.toFixed(1)}" y="${axis + 26}" text-anchor="middle" font-size="12" class="ray-label">F</text>`;
    const objX = mx - d0 * scale, objTop = axis - 55;
    h += `<path d="M${objX.toFixed(1)} ${axis} V${objTop} M${objX.toFixed(1)} ${objTop} l-6 11 M${objX.toFixed(1)} ${objTop} l6 11" stroke="#4fe0f0" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    h += `<text x="${(objX + 10).toFixed(1)}" y="${objTop + 6}" font-size="12" class="ray-label">جسم</text>`;
    // mirror equation
    const eps = Math.abs(d0 - st.mirF) < .06;
    const di = eps ? Infinity : fSigned * d0 / (d0 - fSigned);
    const m = di === Infinity ? Infinity : -di / d0;
    if (!eps) {
      // ray 1: parallel to axis, reflects through F
      h += `<path class="ray" d="M${objX.toFixed(1)} ${objTop} H${mx}"/>`;
      const dx = mx - xF;
      if (Math.abs(dx) > 1) {
        const slope = (axis - objTop) / dx; // from F to mirror point
        const endX = concave ? Math.max(30, objX - 40) : 30;
        h += `<path class="ray" d="M${mx} ${objTop} L${endX} ${(objTop + slope * (endX - mx)).toFixed(1)}"/>`;
        if (!concave) h += `<path class="ray" stroke="#9b83ff" stroke-dasharray="5 5" d="M${mx} ${objTop} L${(mx + 90).toFixed(1)} ${(objTop + slope * 90).toFixed(1)}" opacity=".6"/>`;
      }
      const imgX = mx - di * scale;
      const imgTop = axis - m * 55;
      if (isFinite(imgX) && imgX > 20 && imgX < 625) {
        const virtual = di < 0;
        const col = virtual ? "#ff9f6b" : "#ffcf6b";
        h += `<path d="M${imgX.toFixed(1)} ${axis} V${imgTop.toFixed(1)}" stroke="${col}" stroke-width="4" stroke-dasharray="${virtual ? "6 5" : "0"}" fill="none"/>`;
        h += `<circle cx="${imgX.toFixed(1)}" cy="${imgTop.toFixed(1)}" r="4" fill="${col}"/>`;
        h += `<text x="${imgX.toFixed(1)}" y="${(imgTop > axis ? imgTop + 20 : imgTop - 12).toFixed(1)}" text-anchor="middle" font-size="12" class="ray-label">تصویر ${virtual ? "مجازی" : "حقیقی"}</text>`;
      }
    } else {
      h += `<text x="380" y="56" text-anchor="middle" font-size="13" class="ray-label">تصویر در بی‌نهایت</text>`;
    }
    setHTML("#opticDrawing", h);
    const real = di > 0;
    const type = eps ? "در بی‌نهایت" : (real ? "حقیقی، وارونه" : "مجازی، مستقیم");
    readings("فاصلهٔ تصویر", eps ? "∞" : `${fa2(Math.abs(di))} m`, "بزرگ‌نمایی", eps ? "∞" : fa2(Math.abs(m)), "نوع تصویر", type);
    setText("#opticExplain", concave
      ? "آینهٔ مقعر می‌تواند تصویر حقیقی یا مجازی بسازد. رابطهٔ آینه: 1/f = 1/d₀ + 1/dᵢ. اگر جسم بیرون از کانون باشد، تصویر حقیقی و وارونه است؛ اگر داخل کانون باشد، تصویر مجازی، بزرگ‌تر و مستقیم است."
      : "آینهٔ محدب همیشه تصویر مجازی، کوچک‌تر و مستقیم می‌سازد و میدان دید را بیشتر می‌کند؛ به همین دلیل در آینهٔ خودرو و تقاطع‌ها به کار می‌رود. فاصلهٔ کانونی آینهٔ محدب منفی است.");
  }

  function waveColor(nm) {
    return nm < 450 ? "#8a5cff" : nm < 490 ? "#3b82ff" : nm < 515 ? "#22d3ee" : nm < 580 ? "#4ade80" : nm < 645 ? "#facc15" : "#ff5a4d";
  }

  function drawDiffraction() {
    const nm = st.wavelength, d = st.slit, L = st.screen;
    const lambdaMm = nm * 1e-6; // nm -> mm
    const dMm = d * 1e-3; // µm -> mm
    const dyMm = lambdaMm * (L * 1000) / dMm; // fringe spacing in mm
    const bandPx = clamp(dyMm * 55, 6, 180);
    const col = waveColor(nm);
    let h = defs;
    // source and barrier
    h += `<circle cx="42" cy="190" r="16" fill="${col}" opacity=".9"/>`;
    h += `<circle cx="42" cy="190" r="30" fill="url(#oGlow)"/>`;
    h += `<path d="M140 30 H150 V180 H140 Z M140 200 H150 V350 H140 Z" fill="#b9c9d8"/>`;
    // slits at y = 190 ± sep/2
    const sepPx = clamp(d * 3.5, 7, 35);
    const sy1 = 190 - sepPx / 2, sy2 = 190 + sepPx / 2;
    h += `<rect x="88" y="${(sy1 - 6).toFixed(1)}" width="80" height="12" rx="3" fill="#0a2137"/>`;
    h += `<rect x="88" y="${(sy2 - 6).toFixed(1)}" width="80" height="12" rx="3" fill="#0a2137"/>`;
    h += `<path d="M58 190 H140" stroke="${col}" stroke-width="3" opacity=".55"/>`;
    // screen
    h += `<rect x="548" y="26" width="60" height="328" rx="10" fill="#040b16" stroke="#5f88a2" stroke-width="2"/>`;
    // interference bands on screen
    for (let dy = -150; dy <= 150; dy += 3) {
      const inten = Math.pow(Math.cos(Math.PI * dy / bandPx), 2);
      if (inten < .06) continue;
      h += `<rect x="552" y="${(190 + dy - 1.5).toFixed(1)}" width="52" height="3" fill="${col}" opacity="${(.15 + inten * .85).toFixed(2)}"/>`;
    }
    // rays to first order
    const targetY = 190 + bandPx;
    [[sy1, sy2]].forEach(() => {});
    [[140, sy1], [140, sy2]].forEach(([bx, by]) => {
      h += `<path d="M${bx} ${by.toFixed(1)} L548 190" stroke="${col}" stroke-width="1.5" opacity=".32"/>`;
      if (190 + bandPx < 348) h += `<path d="M${bx} ${by.toFixed(1)} L548 ${targetY.toFixed(1)}" stroke="${col}" stroke-width="1.5" opacity=".22"/>`;
    });
    // spacing marker
    if (bandPx < 120) {
      h += `<path d="M626 190 V${(190 + bandPx).toFixed(1)}" stroke="#ffcf6b" stroke-width="2" marker-start="url(#oArr)" marker-end="url(#oArr)"/>`;
      h += `<text x="632" y="${(190 + bandPx / 2).toFixed(1)}" text-anchor="start" font-size="11" class="ray-label">Δy</text>`;
    }
    h += `<text x="42" y="238" text-anchor="middle" font-size="12" class="ray-label">چشمه</text>`;
    h += `<text x="120" y="372" text-anchor="middle" font-size="12" class="ray-label">دو شکاف</text>`;
    h += `<text x="578" y="372" text-anchor="middle" font-size="12" class="ray-label">پرده</text>`;
    const defs2 = `<marker id="oArr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#ffcf6b"/></marker>`;
    setHTML("#opticDrawing", defs + defs2 + h);
    readings("فاصلهٔ نوارها Δy", `${fa2(dyMm)} mm`, "طول موج λ", `${fa(nm)} nm`, "فاصلهٔ شکاف‌ها d", `${fa(d)} µm`);
    setText("#opticExplain", "نور از دو شکاف می‌گذرد و روی پرده نوارهای روشن و تاریک می‌سازد. فاصلهٔ نوارهای روشن از رابطهٔ Δy = λL/d به دست می‌آید؛ با افزایش طول موج یا فاصلهٔ پرده، نوارها از هم دورتر و با افزایش فاصلهٔ شکاف‌ها، به هم نزدیک‌تر می‌شوند.");
  }

  function polWave(cx0, cx1, amp, angle, color, opacity, width) {
    const th = angle * Math.PI / 180;
    let d = "";
    for (let x = cx0; x <= cx1; x += 4) {
      const dxp = amp * Math.sin((x - cx0) / 13) * Math.sin(th);
      const dyp = -amp * Math.sin((x - cx0) / 13) * Math.cos(th);
      d += (x === cx0 ? "M" : " L") + (x + dxp).toFixed(1) + " " + (190 + dyp).toFixed(1);
    }
    return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width || 3}" opacity="${opacity}" stroke-linecap="round"/>`;
  }

  function drawPolarization() {
    const a1 = st.pol1, a2 = st.pol2;
    const diff = (a2 - a1) * Math.PI / 180;
    const inten = Math.pow(Math.cos(diff), 2);
    let h = defs;
    h += `<defs>
      <clipPath id="polClip1"><ellipse cx="210" cy="190" rx="24" ry="112"/></clipPath>
      <clipPath id="polClip2"><ellipse cx="420" cy="190" rx="24" ry="112"/></clipPath>
    </defs>`;
    // unpolarized light before first filter
    [0, 30, 60, 90, 120, 150].forEach(a => { h += polWave(20, 185, 34, a, "#ffcf6b", .28, 2); });
    // polarizer plates
    [[210, "polClip1", a1], [420, "polClip2", a2]].forEach(([cx, clip, ang]) => {
      h += `<ellipse cx="${cx}" cy="190" rx="24" ry="112" fill="#58d8e822" stroke="#5ad9e8" stroke-width="3"/>`;
      let lines = "";
      for (let x = cx - 34; x <= cx + 34; x += 11) lines += `<line x1="${x}" y1="70" x2="${x}" y2="310" stroke="#8ff3ff" stroke-width="2" opacity=".8"/>`;
      h += `<g clip-path="url(#${clip})" transform="rotate(${ang} ${cx} 190)">${lines}</g>`;
      h += `<text x="${cx}" y="330" text-anchor="middle" font-size="12" class="ray-label">${cx === 210 ? "قطبشگر ۱" : "قطبشگر ۲"}</text>`;
    });
    // polarized wave between the plates
    h += polWave(236, 394, 38, a1, "#4fe0f0", .95, 3.5);
    // transmitted wave after second polarizer
    if (inten > .01) {
      h += polWave(448, 610, 38 * Math.sqrt(inten), a2, "#ffcf6b", .3 + .7 * inten, 3.5);
    } else {
      h += `<text x="520" y="180" text-anchor="middle" font-size="13" class="ray-label">نور خاموش</text>`;
    }
    h += `<circle cx="620" cy="190" r="${(6 + 16 * inten).toFixed(1)}" fill="#ffcf6b" opacity="${(.15 + .85 * inten).toFixed(2)}"/>`;
    h += `<text x="320" y="372" text-anchor="middle" font-size="12" class="ray-label">نور قطبی‌شده · زاویهٔ نسبی ${fa(Math.abs(a2 - a1))}°</text>`;
    setHTML("#opticDrawing", h);
    readings("زاویهٔ قطبشگر اول", `${fa(a1)}°`, "زاویهٔ قطبشگر دوم", `${fa(a2)}°`, "شدت عبوری", `${fa(inten * 100)}٪`);
    setText("#opticExplain", "قطبشگر اول نور غیرقطبی را قطبی می‌کند. شدت نور عبوری از قطبشگر دوم از قانون مالوس پیروی می‌کند: I = I₀ cos²θ، که θ اختلاف زاویهٔ محور دو قطبشگر است. اگر دو قطبشگر بر هم عمود باشند، نوری عبور نمی‌کند.");
  }

  function drawOptics() {
    if (st.k === "reflection") drawReflection();
    else if (st.k === "refraction") drawRefraction();
    else if (st.k === "prism") drawPrism();
    else if (st.k === "dispersion") drawDispersion();
    else if (st.k === "lens") drawLens();
    else if (st.k === "mirrors") drawMirrors();
    else if (st.k === "diffraction") drawDiffraction();
    else drawPolarization();
  }

  $$("[data-optic]").forEach(b => b.addEventListener("click", () => {
    st.k = b.dataset.optic;
    $$("[data-optic]").forEach(x => x.classList.toggle("active", x === b));
    renderControls();
    drawOptics();
  }));
  $("#opticControls").addEventListener("input", e => {
    const inp = e.target.closest("input[data-okey]");
    if (!inp) return;
    const key = inp.dataset.okey, val = Number(inp.value);
    st[key] = val;
    const out = $("#" + inp.id + "Out");
    if (out) {
      const unit = key === "angle" || key === "pol1" || key === "pol2" ? "°" : key === "n1" || key === "n2" ? "" : key === "lensDo" || key === "lensF" || key === "mirDo" || key === "mirF" ? " m" : key === "wavelength" ? " nm" : key === "slit" ? " µm" : key === "screen" ? " m" : "";
      out.textContent = (key === "n1" || key === "n2" ? fa2(val) : fa(val)) + unit;
    }
    drawOptics();
  });
  $("#opticControls").addEventListener("click", e => {
    const ang = e.target.closest("button[data-oangle]");
    if (ang) { st.angle = Number(ang.dataset.oangle); renderControls(); drawOptics(); return; }
    const act = e.target.closest("button[data-oact]");
    if (act) { st.mirror = act.dataset.val; renderControls(); drawOptics(); }
  });

  renderControls();
  drawOptics();
}
})();
