/* iPhysic — new interactive laboratories: electrostatics, springs, waves, eclipses */
(() => {
"use strict";

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const fa = n => Number(n).toLocaleString("fa-IR", { maximumFractionDigits: 1 });
const fa2 = n => Number(n).toLocaleString("fa-IR", { maximumFractionDigits: 2 });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const signOf = n => n > 0.001 ? 1 : n < -0.001 ? -1 : 0;
const chargeLabel = q => Math.abs(q) < 0.01 ? "خنثی" : (q > 0 ? "مثبت " : "منفی ") + fa(Math.abs(q));
const setHTML = (id, v) => { const e = $(id); if (e) e.innerHTML = v; };
const setText = (id, v) => { const e = $(id); if (e) e.textContent = v; };
const signColor = s => s > 0 ? "#ffcf6b" : "#5bc8ff";
const plusMinus = (s, x, y, size, opacity) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size || 17}" font-weight="900" fill="${signColor(s)}" opacity="${opacity == null ? 1 : opacity}">${s > 0 ? "+" : "−"}</text>`;

function springPath(x, y1, y2, coils, amp) {
  let d = `M${x} ${y1}`;
  const seg = (y2 - y1) / (coils * 2);
  for (let i = 1; i < coils * 2; i++) {
    d += ` L${(x + (i % 2 ? amp : -amp)).toFixed(1)} ${(y1 + seg * i).toFixed(1)}`;
  }
  return d + ` L${x} ${y2.toFixed(1)}`;
}

/* =========================================================
   1) Electrostatics laboratory
   ========================================================= */
if ($("#staticSvg")) {
  const st = {
    k: "electroscope",
    electroscope: { rod: 1, near: false, grounded: false, net: 0 },
    friction: { material: "plastic", rubs: 0, anim: 0 },
    contact: { charge: 4, step: 0 },
    induction: { rod: 1, step: 0 }
  };
  const titles = {
    electroscope: "الکتروسکوپ",
    friction: "باردار شدن با مالش",
    contact: "باردار شدن با تماس",
    induction: "باردار شدن با القا"
  };
  const subtitles = {
    electroscope: "میلهٔ باردار را نزدیک کن، تماس بده یا زمین کن و واگرایی برگ‌ها را ببین.",
    friction: "دو جسم را به هم بمال و جابه‌جایی الکترون‌ها را دنبال کن.",
    contact: "بار جسم باردار را در تماس با جسم خنثی به آن منتقل کن.",
    induction: "بدون تماس، جسم را با روش القا باردار کن."
  };
  const notes = {
    electroscope: "هرچه بار روی میله یا برگ‌ها بیشتر باشد، برگ‌های الکتروسکوپ بیشتر از هم باز می‌شوند.",
    friction: "در مالش، الکترون‌ها از جسمی به جسم دیگر منتقل می‌شوند؛ هر دو جسم بار مساوی و مخالف می‌گیرند.",
    contact: "در تماس دو جسم رسانای هم‌اندازه، بار به‌طور مساوی تقسیم می‌شود.",
    induction: "در روش القا، جسم باردار هیچ‌وقت با کره تماس پیدا نمی‌کند؛ فقط نزدیک می‌شود."
  };

  let raf = 0, lastT = 0;

  function runText() {
    if (st.k === "electroscope") return "⚡ تماس با کلاهک";
    if (st.k === "friction") return "⇆ مالش بده";
    if (st.k === "contact") return st.contact.step === 1 ? "✋ جدا کردن" : "🤝 تماس بده";
    return st.induction.step < 4 ? "مرحلهٔ بعد ←" : "شروع دوباره";
  }

  function controlsHTML() {
    const k = st.k;
    if (k === "electroscope") {
      const e = st.electroscope;
      return `<div class="chip-row" role="group" aria-label="بار میله">
        <button type="button" class="chip-btn ${e.rod > 0 ? "active" : ""}" data-act="rod" data-val="1">میلهٔ مثبت +</button>
        <button type="button" class="chip-btn ${e.rod < 0 ? "active" : ""}" data-act="rod" data-val="-1">میلهٔ منفی −</button>
        <button type="button" class="chip-btn ${e.rod === 0 ? "active" : ""}" data-act="rod" data-val="0">بی‌بار</button>
      </div>
      <button type="button" class="secondary-btn wide-btn" data-act="near">${e.near ? "دور کردن میله" : "نزدیک کردن میله"}</button>
      <label class="switch-row"><span>اتصال به زمین (زمین‌کردن)</span><input type="checkbox" data-act="ground" ${e.grounded ? "checked" : ""}></label>
      <p class="control-hint">میله را نزدیک کلاهک کن؛ برای انتقال بار «تماس با کلاهک» را بزن. زمین‌کردن هنگام نزدیک بودن میله، بار القایی می‌سازد.</p>`;
    }
    if (k === "friction") {
      const f = st.friction;
      return `<div class="chip-row" role="group" aria-label="جفت ماده">
        <button type="button" class="chip-btn ${f.material === "plastic" ? "active" : ""}" data-act="material" data-val="plastic">پلاستیک + پشم</button>
        <button type="button" class="chip-btn ${f.material === "glass" ? "active" : ""}" data-act="material" data-val="glass">شیشه + ابریشم</button>
      </div>
      <p class="control-hint">دکمهٔ «مالش بده» را چند بار بزن و بار هر جسم را ببین. تعداد مالش‌ها را می‌توانی تا ۵ بار زیاد کنی.</p>`;
    }
    if (k === "contact") {
      const c = st.contact;
      return `<div class="chip-row" role="group" aria-label="بار اولیهٔ کرهٔ اول">
        <button type="button" class="chip-btn ${c.charge > 0 ? "active" : ""}" data-act="charge" data-val="4">بار مثبت (+۴)</button>
        <button type="button" class="chip-btn ${c.charge < 0 ? "active" : ""}" data-act="charge" data-val="-4">بار منفی (−۴)</button>
      </div>
      <p class="control-hint">کرهٔ ۱ باردار است و کرهٔ ۲ خنثی. با دکمهٔ «تماس بده» آن‌ها را به هم برسان و سپس جدا کن.</p>`;
    }
    const i = st.induction;
    return `<div class="chip-row" role="group" aria-label="بار میله">
      <button type="button" class="chip-btn ${i.rod > 0 ? "active" : ""}" data-act="irod" data-val="1">میلهٔ مثبت +</button>
      <button type="button" class="chip-btn ${i.rod < 0 ? "active" : ""}" data-act="irod" data-val="-1">میلهٔ منفی −</button>
    </div>
    <p class="control-hint">چهار مرحله را به ترتیب با دکمهٔ «مرحلهٔ بعد» انجام بده: نزدیک‌کردن میله، اتصال زمین، قطع زمین و دورکردن میله.</p>`;
  }

  function renderControls() {
    setHTML("#staticControls", controlsHTML());
    setText("#staticRun", runText());
  }

  function drawElectroscope() {
    const e = st.electroscope;
    const eff = e.grounded ? 0 : e.net + (e.near ? e.rod * 0.85 : 0);
    const deg = clamp(Math.abs(eff) * 22, 0, 40);
    const rad = deg * Math.PI / 180;
    const ox = 380, oy = 205, L = 104;
    const lx = ox - Math.sin(rad) * L, ly = oy + Math.cos(rad) * L;
    const rx = ox + Math.sin(rad) * L;
    let h = "";
    // case
    h += `<rect x="268" y="178" width="224" height="190" rx="24" fill="#9fd7ff10" stroke="#5f88a2" stroke-width="3"/>`;
    h += `<rect x="288" y="200" width="184" height="148" rx="16" fill="#0a2137" opacity=".35"/>`;
    // stem and knob
    h += `<line x1="380" y1="140" x2="380" y2="212" stroke="#c8d8e6" stroke-width="6" stroke-linecap="round"/>`;
    h += `<circle cx="380" cy="120" r="22" fill="#b9c9d8" stroke="#e8f2fb" stroke-width="3"/>`;
    // leaves
    h += `<path d="M${ox} ${oy} L${lx.toFixed(1)} ${ly.toFixed(1)}" stroke="#ffd66e" stroke-width="5" stroke-linecap="round" fill="none"/>`;
    h += `<path d="M${ox} ${oy} L${(rx).toFixed(1)} ${ly.toFixed(1)}" stroke="#ffd66e" stroke-width="5" stroke-linecap="round" fill="none"/>`;
    h += `<circle cx="${ox}" cy="${oy}" r="6" fill="#ffd66e"/>`;
    h += `<text x="380" y="354" text-anchor="middle" font-size="13" class="ray-label">الکتروسکوپ</text>`;
    // rod
    const near = e.near;
    const rodX = near ? 118 : 40, rodW = near ? 208 : 128, rodY = near ? 108 : 46;
    const rc = e.rod > 0 ? "#ffcf6b" : e.rod < 0 ? "#5bc8ff" : "#8aa0b4";
    h += `<rect x="${rodX}" y="${rodY}" width="${rodW}" height="24" rx="12" fill="${rc}22" stroke="${rc}" stroke-width="3"/>`;
    if (e.rod !== 0) {
      for (let i = 0; i < 5; i++) {
        h += plusMinus(e.rod, rodX + rodW * (i + 1) / 6, rodY + 18, 16);
      }
    }
    h += `<text x="${rodX + rodW / 2}" y="${rodY - 10}" text-anchor="middle" font-size="13" class="ray-label">${e.rod === 0 ? "میلهٔ بی‌بار" : "میلهٔ باردار"}</text>`;
    // induced signs on the knob
    if (near && e.rod !== 0) {
      h += plusMinus(-e.rod, 350, 104, 15);
      h += plusMinus(-e.rod, 350, 136, 15);
    }
    // signs on leaves (effective charge)
    const effSign = signOf(eff);
    if (effSign !== 0 && deg > 1) {
      h += plusMinus(effSign, lx - 10, ly - 6, 15);
      h += plusMinus(effSign, rx + 10, ly - 6, 15);
    }
    // net charge marks even when rod is away
    if (!near && e.net !== 0) {
      h += plusMinus(e.net, 360, 172, 14, .85);
      h += plusMinus(e.net, 400, 172, 14, .85);
    }
    // ground connection
    if (e.grounded) {
      h += `<path d="M292 150 L232 150 L232 318" fill="none" stroke="#9fe1ff" stroke-width="4" stroke-dasharray="7 5"/>`;
      h += `<path d="M206 318 H258 M214 328 H250 M222 338 H242" stroke="#9fe1ff" stroke-width="4" stroke-linecap="round"/>`;
      h += `<text x="232" y="364" text-anchor="middle" font-size="13" class="ray-label">زمین</text>`;
    }
    setHTML("#staticDrawing", h);

    setText("#sr1l", "بار خالص الکتروسکوپ");
    setHTML("#sr1", chargeLabel(e.net));
    setText("#sr2l", "واگرایی برگ‌ها");
    setHTML("#sr2", `${fa(deg)}°`);
    setText("#sr3l", "وضعیت میله");
    setHTML("#sr3", e.rod === 0 ? "بی‌بار" : (e.rod > 0 ? "مثبت" : "منفی") + (near ? " · نزدیک" : " · دور"));

    let ex;
    if (e.grounded) {
      ex = "الکتروسکوپ به زمین وصل است؛ بار اضافی از آن خارج می‌شود و برگ‌ها جمع می‌مانند. اگر میلهٔ باردار نزدیک باشد و بعد زمین را قطع کنی، الکتروسکوپ بار ناهم‌نام با میله می‌گیرد.";
    } else if (near && e.rod !== 0) {
      ex = "میلهٔ باردار به کلاهک نزدیک است. بارها در الکتروسکوپ از هم جدا شده‌اند: برگ‌ها هم‌نام با میله باردار و واگرا می‌شوند، هرچند بار خالص دستگاه هنوز صفر است. با لمس کلاهک، بار به الکتروسکوپ منتقل می‌شود.";
    } else if (e.net !== 0) {
      ex = "الکتروسکوپ باردار است و برگ‌ها واگرا مانده‌اند. اگر میلهٔ باردار هم‌نام نزدیک شود، واگرایی بیشتر و اگر ناهم‌نام نزدیک شود، واگرایی کمتر می‌شود.";
    } else {
      ex = "الکتروسکوپ خنثی است و برگ‌ها آویزان‌اند. با نزدیک‌کردن میلهٔ باردار، بارها جدا می‌شوند و برگ‌ها واگرا می‌شوند.";
    }
    setText("#staticExplain", ex);
  }

  function drawFriction() {
    const f = st.friction;
    const plastic = f.material === "plastic";
    const rodColor = plastic ? "#74dcff" : "#bfe9ff";
    const clothColor = plastic ? "#f08fa8" : "#c6a6ff";
    const rodSign = plastic ? -1 : 1;
    const clothSign = -rodSign;
    const rubs = f.rubs;
    const off = f.anim > 0 ? Math.sin(f.anim * 34) * 20 : 0;
    let h = "";
    // rod
    h += `<rect x="342" y="78" width="42" height="258" rx="19" fill="${rodColor}26" stroke="${rodColor}" stroke-width="3"/>`;
    h += `<text x="363" y="64" text-anchor="middle" font-size="14" class="ray-label">میلهٔ ${plastic ? "پلاستیک" : "شیشه"}</text>`;
    // cloth
    h += `<rect x="${296 + off}" y="214" width="140" height="94" rx="22" fill="${clothColor}33" stroke="${clothColor}" stroke-width="3"/>`;
    for (let i = 0; i < 4; i++) {
      h += `<path d="M${320 + off + i * 26} 232 Q${332 + off + i * 26} 260 ${320 + off + i * 26} 290" fill="none" stroke="${clothColor}" stroke-width="2" opacity=".55"/>`;
    }
    h += `<text x="${470 + off}" y="346" text-anchor="middle" font-size="14" class="ray-label">${plastic ? "پارچهٔ پشمی" : "ابریشم"}</text>`;
    // charge symbols
    for (let i = 0; i < rubs; i++) {
      h += plusMinus(rodSign, 352, 110 + i * 22, 17);
      h += plusMinus(rodSign, 374, 110 + i * 22, 17);
    }
    for (let i = 0; i < rubs; i++) {
      const px = 318 + off + (i % 3) * 40;
      const py = 238 + Math.floor(i / 3) * 34 + (i % 3) * 8;
      h += plusMinus(clothSign, px, py, 17);
    }
    // electron transfer arrow
    if (rubs > 0) {
      const toRod = plastic;
      const x1 = toRod ? 478 : 392, x2 = toRod ? 392 : 478;
      h += `<path d="M${x1} 190 H${x2}" stroke="#9fe1ff" stroke-width="3" stroke-dasharray="6 5" marker-end="url(#frArrow)"/>`;
      h += `<text x="435" y="176" text-anchor="middle" font-size="12" class="ray-label">${toRod ? "انتقال الکترون به میله" : "انتقال الکترون از میله"}</text>`;
    } else {
      h += `<text x="380" y="380" text-anchor="middle" font-size="13" class="ray-label">برای شروع، دکمهٔ «مالش بده» را بزن.</text>`;
    }
    const defs = `<defs><marker id="frArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#9fe1ff"/></marker></defs>`;
    setHTML("#staticDrawing", defs + h);

    setText("#sr1l", `بار میلهٔ ${plastic ? "پلاستیک" : "شیشه"}`);
    setHTML("#sr1", rubs === 0 ? "خنثی" : (rodSign > 0 ? "مثبت " : "منفی ") + fa(rubs));
    setText("#sr2l", plastic ? "بار پارچهٔ پشمی" : "بار ابریشم");
    setHTML("#sr2", rubs === 0 ? "خنثی" : (clothSign > 0 ? "مثبت " : "منفی ") + fa(rubs));
    setText("#sr3l", "تعداد مالش");
    setHTML("#sr3", fa(rubs));

    setText("#staticExplain", plastic
      ? "در مالش پلاستیک با پشم، الکترون‌ها از پشم به پلاستیک منتقل می‌شوند؛ پس پلاستیک منفی و پشم مثبت می‌شود. مقدار بار هر دو برابر و علامتشان مخالف است، بنابراین بار کل پایسته می‌ماند."
      : "در مالش شیشه با ابریشم، الکترون‌ها از شیشه به ابریشم منتقل می‌شوند؛ پس شیشه مثبت و ابریشم منفی می‌شود. مقدار بار هر دو برابر و علامتشان مخالف است، بنابراین بار کل پایسته می‌ماند.");
  }

  function drawContact() {
    const c = st.contact;
    const touching = c.step === 1;
    const xA = touching ? 328 : 250, xB = touching ? 432 : 510, cy = 210, r = 52;
    const qA = c.step === 0 ? c.charge : c.charge / 2;
    const qB = c.step === 0 ? 0 : c.charge / 2;
    let h = "";
    // ground line
    h += `<path d="M80 360 H680" stroke="#7896aa" stroke-width="3" opacity=".6"/>`;
    [[xA, qA, "کرهٔ ۱"], [xB, qB, "کرهٔ ۲"]].forEach(([x, q, label]) => {
      // stand
      h += `<path d="M${x} ${cy + r} V350 M${x - 30} 350 H${x + 30}" stroke="#7896aa" stroke-width="4" stroke-linecap="round"/>`;
      h += `<circle cx="${x}" cy="${cy}" r="${r}" fill="#8fd8ff1c" stroke="#7fe1f2" stroke-width="3"/>`;
      h += `<text x="${x}" y="${cy - r - 14}" text-anchor="middle" font-size="13" class="ray-label">${label}</text>`;
      const count = Math.min(6, Math.round(Math.abs(q)));
      if (count === 0) {
        h += `<text x="${x}" y="${cy + 7}" text-anchor="middle" font-size="14" class="ray-label">خنثی</text>`;
      } else {
        const cols = Math.ceil(Math.sqrt(count));
        const rows = Math.ceil(count / cols);
        const gap = 30;
        for (let i = 0; i < count; i++) {
          const col = i % cols, row = Math.floor(i / cols);
          const px = x + (col - (cols - 1) / 2) * gap;
          const py = cy + (row - (rows - 1) / 2) * gap + 7;
          h += plusMinus(signOf(q), px, py, 21);
        }
      }
    });
    if (touching) {
      h += `<text x="380" y="120" text-anchor="middle" font-size="13" fill="#ffcf6b">در تماس</text>`;
    }
    setHTML("#staticDrawing", h);

    setText("#sr1l", "بار کرهٔ ۱");
    setHTML("#sr1", chargeLabel(qA));
    setText("#sr2l", "بار کرهٔ ۲");
    setHTML("#sr2", chargeLabel(qB));
    setText("#sr3l", "وضعیت");
    setHTML("#sr3", touching ? "در تماس" : "جدا از هم");

    let ex;
    if (c.step === 0) ex = "کرهٔ ۱ باردار و کرهٔ ۲ خنثی است. تا وقتی تماس برقرار نشود، بار میان آن‌ها جابه‌جا نمی‌شود.";
    else if (c.step === 1) ex = "در تماس، بار الکتریکی میان دو کرهٔ هم‌اندازه به‌طور مساوی تقسیم شد؛ هر دو کره هم‌نام باردار شدند.";
    else ex = "پس از جدا شدن، هر کره نصف بار اولیه را نگه می‌دارد. برای باردارکردن دوباره، بازنشانی کن.";
    setText("#staticExplain", ex);
  }

  function drawInduction() {
    const i = st.induction;
    const step = i.step;
    const rodNear = step >= 1 && step <= 3;
    const rodX = rodNear ? 118 : 40, rodW = rodNear ? 202 : 160, rodY = 203;
    const cx = 430, cy = 212, r = 62;
    let h = "";
    // ground line
    h += `<path d="M70 362 H700" stroke="#7896aa" stroke-width="3" opacity=".55"/>`;
    // rod
    const rc = i.rod > 0 ? "#ffcf6b" : "#5bc8ff";
    h += `<rect x="${rodX}" y="${rodY}" width="${rodW}" height="24" rx="12" fill="${rc}22" stroke="${rc}" stroke-width="3"/>`;
    for (let n = 0; n < 4; n++) h += plusMinus(i.rod, rodX + rodW * (n + 1) / 5, rodY + 18, 17);
    h += `<text x="${rodX + rodW / 2}" y="${rodY - 12}" text-anchor="middle" font-size="13" class="ray-label">${i.rod > 0 ? "میلهٔ مثبت" : "میلهٔ منفی"}</text>`;
    // sphere and stand
    h += `<path d="M${cx} ${cy + r} V352 M${cx - 34} 352 H${cx + 34}" stroke="#7896aa" stroke-width="4" stroke-linecap="round"/>`;
    h += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#8fd8ff1c" stroke="#7fe1f2" stroke-width="3"/>`;
    // charges
    if (step === 1) {
      for (let n = 0; n < 3; n++) {
        const y = 178 + n * 34;
        h += plusMinus(-i.rod, cx - 40, y, 20);
        h += plusMinus(i.rod, cx + 40, y, 20);
      }
    } else if (step >= 2) {
      const netSign = -i.rod;
      const pts = [[-34, -30], [-34, 0], [-34, 30], [4, -34], [4, 34], [34, -16], [34, 16]];
      (step === 4 ? pts : pts.slice(0, 5)).forEach(([dx, dy]) => {
        h += plusMinus(netSign, cx + dx, cy + dy + 7, 20);
      });
    } else {
      h += `<text x="${cx}" y="${cy + 7}" text-anchor="middle" font-size="14" class="ray-label">خنثی</text>`;
    }
    // ground wire
    if (step === 2) {
      h += `<path d="M${cx + 46} 252 L560 252 L560 340" fill="none" stroke="#9fe1ff" stroke-width="4" stroke-dasharray="7 5"/>`;
      h += `<path d="M534 340 H586 M542 350 H578 M550 360 H570" stroke="#9fe1ff" stroke-width="4" stroke-linecap="round"/>`;
      h += `<text x="560" y="384" text-anchor="middle" font-size="13" class="ray-label">زمین</text>`;
      // electron flow arrow on wire
      const toSphere = i.rod > 0; // positive rod: electrons come from ground to sphere
      const ax1 = toSphere ? 548 : 512, ax2 = toSphere ? 512 : 548;
      h += `<path d="M${ax1} 276 H${ax2}" stroke="#5bc8ff" stroke-width="3" marker-end="url(#inArrow)"/>`;
      h += `<text x="${toSphere ? 505 : 491}" y="300" font-size="11" class="ray-label">${toSphere ? "الکترون از زمین به کره" : "الکترون از کره به زمین"}</text>`;
    }
    const defs = `<defs><marker id="inArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#5bc8ff"/></marker></defs>`;
    setHTML("#staticDrawing", defs + h);

    const stepNames = ["میله دور است", "میله نزدیک شد", "اتصال زمین", "قطع زمین", "میله دور شد"];
    setText("#sr1l", "بار خالص کره");
    setHTML("#sr1", step >= 2 ? (i.rod > 0 ? "منفی ۲" : "مثبت ۲") : "خنثی");
    setText("#sr2l", "مرحله");
    setHTML("#sr2", `${fa(step)} / ۴ · ${stepNames[step]}`);
    setText("#sr3l", "اتصال زمین");
    setHTML("#sr3", step === 2 ? "متصل" : "قطع");

    const texts = [
      "کرهٔ رسانای روی پایهٔ عایق خنثی است و میلهٔ باردار هنوز دور است.",
      "میلهٔ باردار نزدیک شد. بارها در کره از هم جدا شدند: سمت نزدیک میله ناهم‌نام و سمت دور هم‌نام با میله شد. کره هنوز خنثی است.",
      "کره به زمین وصل شد. الکترون‌ها میان زمین و کره جابه‌جا شدند و کره بار ناهم‌نام با میله گرفت.",
      "زمین قطع شد. بار ناهم‌نام روی کره ماند، چون میله هنوز نزدیک است و بارها را نگه داشته است.",
      "میله دور شد. بار روی کره پخش شد و کره با بار مخالف میله باردار باقی ماند. این همان روش باردارکردن با القاست."
    ];
    setText("#staticExplain", texts[step]);
  }

  function drawStatic() {
    if (st.k === "electroscope") drawElectroscope();
    else if (st.k === "friction") drawFriction();
    else if (st.k === "contact") drawContact();
    else drawInduction();
  }

  function applyAction(act, val) {
    const k = st.k;
    if (k === "electroscope") {
      const e = st.electroscope;
      if (act === "rod") e.rod = Number(val);
      else if (act === "near") e.near = !e.near;
      else if (act === "ground") {
        e.grounded = !!val;
        e.net = e.grounded ? 0 : (e.near && e.rod !== 0 ? -e.rod : 0);
      }
      renderControls();
    } else if (k === "friction") {
      if (act === "material") { st.friction.material = val; st.friction.rubs = 0; st.friction.anim = 0; }
      renderControls();
    } else if (k === "contact") {
      if (act === "charge") { st.contact.charge = Number(val); st.contact.step = 0; }
      renderControls();
    } else if (k === "induction") {
      if (act === "irod") { st.induction.rod = Number(val); st.induction.step = 0; }
      renderControls();
    }
    drawStatic();
  }

  function runAction() {
    const k = st.k;
    if (k === "electroscope") {
      const e = st.electroscope;
      if (e.rod === 0) { setText("#staticExplain", "میلهٔ بی‌بار است؛ برای دیدن تماس، میله را باردار کن."); return; }
      e.near = true;
      e.net = e.grounded ? 0 : e.rod;
      renderControls();
    } else if (k === "friction") {
      const f = st.friction;
      if (f.rubs < 5) f.rubs++;
      f.anim = 1;
      kick();
    } else if (k === "contact") {
      const c = st.contact;
      if (c.step === 0) c.step = 1;
      else if (c.step === 1) c.step = 2;
      else c.step = 1;
      renderControls();
    } else {
      const i = st.induction;
      i.step = i.step < 4 ? i.step + 1 : 0;
      renderControls();
    }
    drawStatic();
  }

  function resetCurrent() {
    if (st.k === "electroscope") st.electroscope = { rod: 1, near: false, grounded: false, net: 0 };
    else if (st.k === "friction") st.friction = { material: st.friction.material, rubs: 0, anim: 0 };
    else if (st.k === "contact") st.contact = { charge: st.contact.charge, step: 0 };
    else st.induction = { rod: st.induction.rod, step: 0 };
    renderControls();
    drawStatic();
  }

  const active = () => st.k === "friction" && st.friction.anim > 0;
  function tick(now) {
    if (!active()) { raf = 0; return; }
    if (!lastT) lastT = now;
    st.friction.anim = Math.max(0, st.friction.anim - Math.min(.05, (now - lastT) / 1000) * 2.2);
    lastT = now;
    drawFriction();
    raf = requestAnimationFrame(tick);
  }
  function kick() { if (!raf) { lastT = 0; raf = requestAnimationFrame(tick); } }

  $$("[data-static]").forEach(b => b.addEventListener("click", () => {
    st.k = b.dataset.static;
    $$("[data-static]").forEach(x => x.classList.toggle("active", x === b));
    setText("#staticTitle", titles[st.k]);
    setText("#staticSubtitle", subtitles[st.k]);
    setText("#staticNote", notes[st.k]);
    renderControls();
    drawStatic();
  }));
  $("#staticControls").addEventListener("click", e => {
    const b = e.target.closest("button[data-act]");
    if (!b) return;
    if (b.dataset.act === "ground") return;
    applyAction(b.dataset.act, b.dataset.val);
  });
  $("#staticControls").addEventListener("change", e => {
    const t = e.target.closest('input[type="checkbox"][data-act]');
    if (t) applyAction(t.dataset.act, t.checked);
  });
  $("#staticRun").addEventListener("click", runAction);
  $("#staticReset").addEventListener("click", resetCurrent);

  setText("#staticTitle", titles[st.k]);
  setText("#staticSubtitle", subtitles[st.k]);
  setText("#staticNote", notes[st.k]);
  renderControls();
  drawStatic();
}

/* =========================================================
   2) Spring laboratory
   ========================================================= */
if ($("#springSvg")) {
  const st = {
    k: "oscillation",
    osc: { k: 40, m: .5, A: .25, t: 0, run: false },
    combo: { mode: "series", k1: 40, k2: 60, m: 1 }
  };
  let raf = 0, last = 0;

  function oscControls() {
    const o = st.osc;
    return `<label class="field-label" for="spk">ثابت فنر k <output id="spkOut">${fa(o.k)} N/m</output></label>
      <input id="spk" data-skey="k" type="range" min="20" max="120" step="5" value="${o.k}">
      <label class="field-label" for="spm">جرم آویزان m <output id="spmOut">${fa(o.m)} kg</output></label>
      <input id="spm" data-skey="m" type="range" min=".2" max="1.5" step=".1" value="${o.m}">
      <label class="field-label" for="spa">دامنهٔ نوسان A <output id="spaOut">${fa(o.A)} m</output></label>
      <input id="spa" data-skey="A" type="range" min=".05" max=".45" step=".05" value="${o.A}">
      <p class="control-hint">فنر با وزنه را ببین؛ دکمهٔ «اجرا» نوسان را شروع می‌کند. اثر جرم و ثابت فنر را روی دورهٔ تناوب بررسی کن.</p>`;
  }

  function comboControls() {
    const c = st.combo;
    return `<div class="chip-row" role="group" aria-label="نوع ترکیب">
        <button type="button" class="chip-btn ${c.mode === "series" ? "active" : ""}" data-sact="mode" data-val="series">سری</button>
        <button type="button" class="chip-btn ${c.mode === "parallel" ? "active" : ""}" data-sact="mode" data-val="parallel">موازی</button>
      </div>
      <label class="field-label" for="spk1">ثابت فنر ۱ <output id="spk1Out">${fa(c.k1)} N/m</output></label>
      <input id="spk1" data-skey="k1" type="range" min="20" max="120" step="5" value="${c.k1}">
      <label class="field-label" for="spk2">ثابت فنر ۲ <output id="spk2Out">${fa(c.k2)} N/m</output></label>
      <input id="spk2" data-skey="k2" type="range" min="20" max="120" step="5" value="${c.k2}">
      <label class="field-label" for="spm2">جرم آویزان <output id="spm2Out">${fa(c.m)} kg</output></label>
      <input id="spm2" data-skey="m2" type="range" min=".2" max="2" step=".1" value="${c.m}">
      <p class="control-hint">دو فنر را سری یا موازی ببند و ثابت فنر معادل و کشش کل را مقایسه کن.</p>`;
  }

  function renderControls() {
    setHTML("#springControls", st.k === "oscillation" ? oscControls() : comboControls());
    const run = $("#springRun");
    if (run) {
      run.style.display = st.k === "oscillation" ? "" : "none";
      run.textContent = st.osc.run ? "Ⅱ توقف" : "▶ اجرای نوسان";
    }
  }

  function drawOsc() {
    const o = st.osc;
    const g = 9.8, w = Math.sqrt(o.k / o.m), T = 2 * Math.PI / w;
    const x0 = o.m * g / o.k;
    const xNow = x0 + o.A * Math.cos(w * o.t);
    const scale = 170, topY = 48, rest = 84;
    const massTop = topY + rest + xNow * scale;
    let h = "";
    // support
    h += `<path d="M300 48 H460" stroke="#9fc7dd" stroke-width="8" stroke-linecap="round"/>`;
    h += `<path d="M312 36 L300 48 M340 36 L328 48 M368 36 L356 48 M396 36 L384 48 M424 36 L412 48 M452 36 L440 48" stroke="#5f88a2" stroke-width="2"/>`;
    // equilibrium line
    const yEq = topY + rest + x0 * scale;
    h += `<line x1="170" y1="${yEq.toFixed(1)}" x2="590" y2="${yEq.toFixed(1)}" stroke="#ffcf6b" stroke-width="2" stroke-dasharray="7 6" opacity=".8"/>`;
    h += `<text x="600" y="${(yEq + 4).toFixed(1)}" font-size="12" class="ray-label">تعادل</text>`;
    // spring
    h += `<path d="${springPath(380, topY + 3, massTop, 11, 22)}" fill="none" stroke="#57dceb" stroke-width="4" stroke-linejoin="round"/>`;
    // mass
    h += `<rect x="342" y="${massTop.toFixed(1)}" width="76" height="54" rx="13" fill="#39d5e8" stroke="#d8fbff" stroke-width="3"/>`;
    h += `<text x="380" y="${(massTop + 34).toFixed(1)}" text-anchor="middle" font-size="18" font-weight="900" fill="#06202f">m</text>`;
    // force arrow
    const F = o.k * xNow;
    const arrow = clamp(F * 1.1, -60, 70);
    if (Math.abs(arrow) > 2) {
      const y1 = massTop + 27;
      h += `<path d="M448 ${y1.toFixed(1)} V${(y1 - arrow).toFixed(1)}" stroke="#ffcf6b" stroke-width="3" marker-end="url(#spArrow)"/>`;
      h += `<text x="460" y="${(y1 - arrow / 2).toFixed(1)}" font-size="12" class="ray-label">${arrow > 0 ? "نیروی فنر (به بالا)" : "نیروی فنر (به پایین)"}</text>`;
    }
    h += `<text x="200" y="300" font-size="12" class="ray-label">کشش: ${fa2(xNow)} m</text>`;
    const defs = `<defs><marker id="spArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#ffcf6b"/></marker></defs>`;
    setHTML("#springDrawing", defs + h);

    setText("#sp1l", "دورهٔ تناوب T");
    setHTML("#sp1", `${fa2(T)} s`);
    setText("#sp2l", "فرکانس f");
    setHTML("#sp2", `${fa2(1 / T)} Hz`);
    setText("#sp3l", "کشش فعلی فنر");
    setHTML("#sp3", `${fa2(xNow)} m`);
    setText("#springExplain", "قانون هوک: F = −k x؛ نیروی فنر با جابه‌جایی از وضعیت تعادل مخالف است. دورهٔ نوسان فنر-وزنه از رابطهٔ T = ۲π√(m/k) به دست می‌آید و به دامنه بستگی ندارد. با افزایش جرم دوره بیشتر و با افزایش ثابت فنر دوره کمتر می‌شود.");
  }

  function drawCombo() {
    const c = st.combo;
    const g = 9.8, F = c.m * g;
    const keq = c.mode === "series" ? (c.k1 * c.k2) / (c.k1 + c.k2) : c.k1 + c.k2;
    const x = F / keq;
    const scale = 55, topY = 44, rest = 58;
    let h = "";
    h += `<path d="M280 44 H480" stroke="#9fc7dd" stroke-width="8" stroke-linecap="round"/>`;
    h += `<path d="M292 32 L280 44 M320 32 L308 44 M348 32 L336 44 M376 32 L364 44 M404 32 L392 44 M432 32 L420 44 M460 32 L448 44" stroke="#5f88a2" stroke-width="2"/>`;
    if (c.mode === "series") {
      const e1 = F / c.k1 * scale, e2 = F / c.k2 * scale;
      const jointY = topY + rest + e1;
      const massTop = jointY + rest + e2;
      h += `<path d="${springPath(380, topY + 3, jointY, 8, 20)}" fill="none" stroke="#57dceb" stroke-width="4" stroke-linejoin="round"/>`;
      h += `<circle cx="380" cy="${jointY.toFixed(1)}" r="6" fill="#ffcf6b"/>`;
      h += `<path d="${springPath(380, jointY, massTop, 8, 20)}" fill="none" stroke="#9b83ff" stroke-width="4" stroke-linejoin="round"/>`;
      h += `<rect x="346" y="${massTop.toFixed(1)}" width="68" height="48" rx="12" fill="#39d5e8" stroke="#d8fbff" stroke-width="3"/>`;
      h += `<text x="380" y="${(massTop + 31).toFixed(1)}" text-anchor="middle" font-size="16" font-weight="900" fill="#06202f">m</text>`;
      h += `<text x="300" y="${((topY + jointY) / 2).toFixed(1)}" text-anchor="end" font-size="12" class="ray-label">k₁ = ${fa(c.k1)}</text>`;
      h += `<text x="300" y="${((jointY + massTop) / 2).toFixed(1)}" text-anchor="end" font-size="12" class="ray-label">k₂ = ${fa(c.k2)}</text>`;
    } else {
      const e = x * scale;
      const barY = topY + rest + e;
      h += `<path d="${springPath(340, topY + 3, barY, 8, 17)}" fill="none" stroke="#57dceb" stroke-width="4" stroke-linejoin="round"/>`;
      h += `<path d="${springPath(420, topY + 3, barY, 8, 17)}" fill="none" stroke="#9b83ff" stroke-width="4" stroke-linejoin="round"/>`;
      h += `<rect x="315" y="${barY.toFixed(1)}" width="130" height="12" rx="6" fill="#9fc7dd"/>`;
      h += `<rect x="346" y="${(barY + 12).toFixed(1)}" width="68" height="48" rx="12" fill="#39d5e8" stroke="#d8fbff" stroke-width="3"/>`;
      h += `<text x="380" y="${(barY + 43).toFixed(1)}" text-anchor="middle" font-size="16" font-weight="900" fill="#06202f">m</text>`;
      h += `<text x="314" y="${((topY + barY) / 2).toFixed(1)}" text-anchor="end" font-size="12" class="ray-label">k₁ = ${fa(c.k1)}</text>`;
      h += `<text x="446" y="${((topY + barY) / 2).toFixed(1)}" font-size="12" class="ray-label">k₂ = ${fa(c.k2)}</text>`;
    }
    h += `<line x1="140" y1="${(topY + rest).toFixed(1)}" x2="620" y2="${(topY + rest).toFixed(1)}" stroke="#ffcf6b" stroke-width="2" stroke-dasharray="7 6" opacity=".65"/>`;
    h += `<text x="628" y="${(topY + rest + 4).toFixed(1)}" font-size="12" class="ray-label">تعادل</text>`;
    setHTML("#springDrawing", h);

    setText("#sp1l", "ثابت فنر معادل");
    setHTML("#sp1", `${fa2(keq)} N/m`);
    setText("#sp2l", "کشش کل");
    setHTML("#sp2", `${fa2(x * 100)} cm`);
    setText("#sp3l", "نیروی وزن");
    setHTML("#sp3", `${fa2(F)} N`);
    setText("#springExplain", c.mode === "series"
      ? "در اتصال سری، نیروی هر دو فنر برابر است و کشش‌ها جمع می‌شوند: 1/k = 1/k₁ + 1/k₂. پس ثابت فنر معادل از هر دو فنر کمتر و مجموعه نرم‌تر است."
      : "در اتصال موازی، هر دو فنر به یک اندازه کشیده می‌شوند و ثابت‌ها جمع می‌شوند: k = k₁ + k₂. پس مجموعه سخت‌تر از هر فنر به‌تنهایی است.");
  }

  function drawSpring() {
    if (st.k === "oscillation") drawOsc();
    else drawCombo();
  }

  function tick(now) {
    if (!st.osc.run || st.k !== "oscillation") { raf = 0; return; }
    if (!last) last = now;
    st.osc.t += Math.min(.05, (now - last) / 1000);
    last = now;
    drawOsc();
    raf = requestAnimationFrame(tick);
  }
  function kick() { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } }

  $$("[data-spring]").forEach(b => b.addEventListener("click", () => {
    st.osc.run = false;
    st.k = b.dataset.spring;
    $$("[data-spring]").forEach(x => x.classList.toggle("active", x === b));
    setText("#springTitle", st.k === "oscillation" ? "نوسان فنر و وزنه" : "ترکیب فنرها");
    setText("#springSubtitle", st.k === "oscillation" ? "قانون هوک و دورهٔ تناوب را با تغییر جرم و ثابت فنر ببین." : "فنرها را سری و موازی ببند و ثابت معادل را مقایسه کن.");
    renderControls();
    drawSpring();
  }));
  $("#springControls").addEventListener("click", e => {
    const b = e.target.closest("button[data-sact]");
    if (!b) return;
    st.combo.mode = b.dataset.val;
    renderControls();
    drawSpring();
  });
  $("#springControls").addEventListener("input", e => {
    const inp = e.target.closest("input[data-skey]");
    if (!inp) return;
    const key = inp.dataset.skey, val = Number(inp.value);
    if (st.k === "oscillation") {
      st.osc[key] = val;
      st.osc.t = 0;
      setText("#sp" + key.toLowerCase() + "Out", fa(val) + (key === "k" ? " N/m" : key === "m" ? " kg" : " m"));
      drawOsc();
    } else {
      if (key === "m2") { st.combo.m = val; setText("#spm2Out", fa(val) + " kg"); }
      else { st.combo[key] = val; setText("#sp" + key + "Out", fa(val) + " N/m"); }
      drawCombo();
    }
  });
  $("#springRun").addEventListener("click", () => {
    if (st.k !== "oscillation") return;
    st.osc.run = !st.osc.run;
    setText("#springRun", st.osc.run ? "Ⅱ توقف" : "▶ اجرای نوسان");
    if (st.osc.run) kick();
  });
  $("#springReset").addEventListener("click", () => {
    if (st.k === "oscillation") { st.osc = { k: 40, m: .5, A: .25, t: 0, run: false }; }
    else { st.combo = { mode: st.combo.mode, k1: 40, k2: 60, m: 1 }; }
    renderControls();
    drawSpring();
  });

  setText("#springTitle", "نوسان فنر و وزنه");
  setText("#springSubtitle", "قانون هوک و دورهٔ تناوب را با تغییر جرم و ثابت فنر ببین.");
  renderControls();
  drawSpring();
}

/* =========================================================
   3) Waves laboratory
   ========================================================= */
if ($("#waveSvg")) {
  const st = {
    k: "transverse",
    transverse: { A: .8, f: 1.2, v: 4, t: 0, run: true },
    longitudinal: { A: .8, f: 1.2, v: 4, t: 0, run: true },
    interference: { A1: .8, A2: .6, phase: 60, t: 0, run: true }
  };
  let raf = 0, last = 0;

  function controlsHTML() {
    const k = st.k;
    const cur = st[k];
    if (k === "interference") {
      return `<label class="field-label" for="wa1">دامنهٔ موج ۱ <output id="wa1Out">${fa(cur.A1)}</output></label>
        <input id="wa1" data-wkey="A1" type="range" min="0" max="1" step=".1" value="${cur.A1}">
        <label class="field-label" for="wa2">دامنهٔ موج ۲ <output id="wa2Out">${fa(cur.A2)}</output></label>
        <input id="wa2" data-wkey="A2" type="range" min="0" max="1" step=".1" value="${cur.A2}">
        <label class="field-label" for="wph">اختلاف فاز <output id="wphOut">${fa(cur.phase)}°</output></label>
        <input id="wph" data-wkey="phase" type="range" min="0" max="180" step="15" value="${cur.phase}">
        <p class="control-hint">اختلاف فاز دو موج را تغییر بده و دامنهٔ موج برآیند را ببین.</p>`;
    }
    return `<label class="field-label" for="wamp">دامنهٔ موج <output id="wampOut">${fa(cur.A)}</output></label>
      <input id="wamp" data-wkey="A" type="range" min=".2" max="1.2" step=".1" value="${cur.A}">
      <label class="field-label" for="wfreq">فرکانس موج <output id="wfreqOut">${fa(cur.f)} Hz</output></label>
      <input id="wfreq" data-wkey="f" type="range" min=".3" max="2.5" step=".1" value="${cur.f}">
      <label class="field-label" for="wvel">سرعت انتشار موج <output id="wvelOut">${fa(cur.v)} m/s</output></label>
      <input id="wvel" data-wkey="v" type="range" min="1" max="6" step=".5" value="${cur.v}">
      <p class="control-hint">${k === "transverse" ? "دامنه، فرکانس و سرعت موج را تغییر بده؛ طول موج و دورهٔ تناوب را دنبال کن." : "در موج طولی، ذرات در راستای انتشار موج نوسان می‌کنند و تراکم و انبساط می‌سازند."}</p>`;
  }

  function renderControls() {
    setHTML("#waveControls", controlsHTML());
    const cur = st[st.k];
    setText("#waveRun", cur.run ? "Ⅱ توقف" : "▶ اجرا");
  }

  function waveReadings(l1, v1, l2, v2, l3, v3) {
    setText("#wv1l", l1); setHTML("#wv1", v1);
    setText("#wv2l", l2); setHTML("#wv2", v2);
    setText("#wv3l", l3); setHTML("#wv3", v3);
  }

  function drawTransverse() {
    const w = st.transverse;
    const lambda = w.v / w.f, T = 1 / w.f, ppm = 70;
    const yAt = x => 210 - w.A * 62 * Math.sin(2 * Math.PI * (((x - 40) / ppm) / lambda - w.f * w.t));
    let d = "";
    for (let x = 40; x <= 720; x += 6) d += (x === 40 ? "M" : " L") + x + " " + yAt(x).toFixed(1);
    let h = `<line x1="30" y1="210" x2="730" y2="210" stroke="#6a8fa8" stroke-width="2" stroke-dasharray="6 6" opacity=".6"/>`;
    h += `<path d="${d}" fill="none" stroke="#4fe0f0" stroke-width="4" stroke-linecap="round"/>`;
    // particle marker
    h += `<circle cx="380" cy="${yAt(380).toFixed(1)}" r="7" fill="#fff3cf" stroke="#ffcf6b" stroke-width="3"/>`;
    // amplitude arrow
    h += `<path d="M66 210 V${(210 - w.A * 62).toFixed(1)}" stroke="#ffcf6b" stroke-width="2" marker-end="url(#wArrow)" marker-start="url(#wArrow)"/>`;
    h += `<text x="78" y="${(210 - w.A * 31).toFixed(1)}" font-size="12" class="ray-label">A</text>`;
    // wavelength bracket
    const lpx = lambda * ppm;
    if (lpx <= 660) {
      let x1 = 80 + (((0.25 + w.f * w.t) % 1) + 1) % 1 * lpx;
      if (x1 + lpx > 710) x1 -= lpx;
      h += `<path d="M${x1.toFixed(1)} 56 H${(x1 + lpx).toFixed(1)}" stroke="#9b83ff" stroke-width="2" marker-start="url(#wArrowP)" marker-end="url(#wArrowP)"/>`;
      h += `<line x1="${x1.toFixed(1)}" y1="46" x2="${x1.toFixed(1)}" y2="66" stroke="#9b83ff" stroke-width="2"/><line x1="${(x1 + lpx).toFixed(1)}" y1="46" x2="${(x1 + lpx).toFixed(1)}" y2="66" stroke="#9b83ff" stroke-width="2"/>`;
      h += `<text x="${(x1 + lpx / 2).toFixed(1)}" y="42" text-anchor="middle" font-size="13" class="ray-label">طول موج λ</text>`;
    } else {
      h += `<text x="380" y="56" text-anchor="middle" font-size="13" class="ray-label">طول موج λ = ${fa2(lambda)} متر</text>`;
    }
    h += `<text x="380" y="392" text-anchor="middle" font-size="12" class="ray-label">موج عرضی روی طناب · ذرات عمود بر جهت انتشار نوسان می‌کنند</text>`;
    const defs = `<defs>
      <marker id="wArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#ffcf6b"/></marker>
      <marker id="wArrowP" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#9b83ff"/></marker>
    </defs>`;
    setHTML("#waveDrawing", defs + h);
    waveReadings("طول موج λ", `${fa2(lambda)} m`, "دورهٔ تناوب T", `${fa2(T)} s`, "سرعت موج v", `${fa(w.v)} m/s`);
    setText("#waveExplain", "در موج عرضی، ذرات محیط عمود بر جهت انتشار موج نوسان می‌کنند. رابطهٔ v = λf برقرار است؛ سرعت موج ویژگی محیط است، پس با افزایش فرکانس، طول موج کم می‌شود.");
  }

  function drawLongitudinal() {
    const w = st.longitudinal;
    const lambda = w.v / w.f, T = 1 / w.f, ppm = 70;
    const y = 210, n = 64, x0 = 60, x1 = 700;
    let h = `<line x1="40" y1="120" x2="720" y2="120" stroke="#6a8fa8" stroke-width="2" stroke-dasharray="6 6" opacity=".5"/>`;
    h += `<line x1="40" y1="300" x2="720" y2="300" stroke="#6a8fa8" stroke-width="2" stroke-dasharray="6 6" opacity=".5"/>`;
    for (let i = 0; i < n; i++) {
      const px = x0 + (x1 - x0) * i / (n - 1);
      const xm = (px - x0) / ppm;
      const ph = 2 * Math.PI * (xm / lambda - w.f * w.t);
      const u = w.A * 15 * Math.sin(ph);
      const dens = -Math.cos(ph); // >0 compression, <0 rarefaction
      const col = dens > .35 ? "#ffcf6b" : dens < -.35 ? "#4b9dff" : "#39d5e8";
      h += `<circle cx="${(px + u).toFixed(1)}" cy="${y}" r="${(6.2 + dens * 1.4).toFixed(1)}" fill="${col}" opacity="${(0.65 + dens * 0.3).toFixed(2)}"/>`;
    }
    // labels for compression / rarefaction
    const frac = (w.f * w.t) % 1;
    const comp = x0 + (((0.5 + frac) % 1) * lambda * ppm);
    const rare = x0 + (frac * lambda * ppm);
    if (comp < 720) h += `<text x="${comp.toFixed(1)}" y="104" text-anchor="middle" font-size="12" fill="#ffcf6b">تراکم</text>`;
    if (rare < 720) h += `<text x="${rare.toFixed(1)}" y="326" text-anchor="middle" font-size="12" fill="#79b8ff">انبساط</text>`;
    h += `<text x="380" y="386" text-anchor="middle" font-size="12" class="ray-label">موج طولی (مانند صوت در هوا یا موج در فنر) · نوسان ذرات در راستای انتشار</text>`;
    setHTML("#waveDrawing", h);
    waveReadings("طول موج λ", `${fa2(lambda)} m`, "دورهٔ تناوب T", `${fa2(T)} s`, "سرعت موج v", `${fa(w.v)} m/s`);
    setText("#waveExplain", "در موج طولی، ذرات محیط در همان راستای انتشار موج جلو و عقب می‌روند. نواحی متراکم و منبسط ساخته می‌شوند و رابطهٔ v = λf مانند موج عرضی برقرار است.");
  }

  function drawInterference() {
    const w = st.interference;
    const ph = w.phase * Math.PI / 180;
    const omega = 2 * Math.PI * 0.8;
    const lambdaPx = 200, base = 60;
    const yAt = (A, phase, x) => 210 - A * 62 * Math.sin(2 * Math.PI * (x - base) / lambdaPx - omega * w.t + phase);
    let d1 = "", d2 = "", ds = "";
    for (let x = base; x <= 720; x += 6) {
      d1 += (x === base ? "M" : " L") + x + " " + yAt(w.A1, 0, x).toFixed(1);
      d2 += (x === base ? "M" : " L") + x + " " + yAt(w.A2, ph, x).toFixed(1);
      ds += (x === base ? "M" : " L") + x + " " + (yAt(w.A1, 0, x) + yAt(w.A2, ph, x) - 210).toFixed(1);
    }
    let h = `<line x1="30" y1="210" x2="735" y2="210" stroke="#6a8fa8" stroke-width="2" stroke-dasharray="6 6" opacity=".6"/>`;
    h += `<path d="${d1}" fill="none" stroke="#4b9dff" stroke-width="2.5" stroke-dasharray="8 6" opacity=".7"/>`;
    h += `<path d="${d2}" fill="none" stroke="#9b83ff" stroke-width="2.5" stroke-dasharray="2 6" opacity=".8"/>`;
    h += `<path d="${ds}" fill="none" stroke="#4fe0f0" stroke-width="4" stroke-linecap="round"/>`;
    h += `<text x="40" y="42" font-size="12" fill="#79b8ff">موج ۱ (خط‌چین)</text><text x="200" y="42" font-size="12" fill="#b9a8ff">موج ۲ (نقطه‌چین)</text><text x="400" y="42" font-size="12" fill="#4fe0f0">برآیند (پیوسته)</text>`;
    setHTML("#waveDrawing", h);
    const amp = Math.sqrt(w.A1 * w.A1 + w.A2 * w.A2 + 2 * w.A1 * w.A2 * Math.cos(ph));
    const kind = Math.cos(ph) > .3 ? "سازنده" : Math.cos(ph) < -.3 ? "مخرب" : "میانی";
    waveReadings("دامنهٔ موج حاصل", fa2(amp), "اختلاف فاز", `${fa(w.phase)}°`, "نوع تداخل", kind);
    setText("#waveExplain", "در برهم‌نهی دو موج، جابه‌جایی‌ها جمع می‌شوند. اگر دو موج هم‌فاز باشند (اختلاف فاز ۰°) تداخل سازنده رخ می‌دهد و دامنه بیشتر می‌شود؛ در اختلاف فاز ۱۸۰° تداخل مخرب رخ می‌دهد و دامنه کم می‌شود (و اگر دامنه‌ها برابر باشند، صفر می‌شود).");
  }

  function drawWaves() {
    if (st.k === "transverse") drawTransverse();
    else if (st.k === "longitudinal") drawLongitudinal();
    else drawInterference();
  }

  function tick(now) {
    const cur = st[st.k];
    if (!cur.run) { raf = 0; return; }
    if (!last) last = now;
    cur.t += Math.min(.05, (now - last) / 1000);
    last = now;
    drawWaves();
    raf = requestAnimationFrame(tick);
  }
  function kick() { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } }

  $$("[data-wave]").forEach(b => b.addEventListener("click", () => {
    st.k = b.dataset.wave;
    $$("[data-wave]").forEach(x => x.classList.toggle("active", x === b));
    const titles = { transverse: "موج عرضی روی طناب", longitudinal: "موج طولی", interference: "تداخل دو موج" };
    const subs = { transverse: "دامنه، فرکانس و سرعت موج را تغییر بده و طول موج را ببین.", longitudinal: "تراکم و انبساط ذرات را در موج طولی دنبال کن.", interference: "دو موج را با هم جمع کن و تداخل سازنده و مخرب را ببین." };
    setText("#waveTitle", titles[st.k]);
    setText("#waveSubtitle", subs[st.k]);
    renderControls();
    drawWaves();
    if (st[st.k].run) kick();
  }));
  $("#waveControls").addEventListener("input", e => {
    const inp = e.target.closest("input[data-wkey]");
    if (!inp) return;
    const key = inp.dataset.wkey, val = Number(inp.value);
    const cur = st[st.k];
    cur[key] = val;
    const out = $("#" + inp.id + "Out");
    if (out) out.textContent = key === "phase" ? fa(val) + "°" : key === "f" ? fa(val) + " Hz" : key === "v" ? fa(val) + " m/s" : fa(val);
    drawWaves();
  });
  $("#waveRun").addEventListener("click", () => {
    const cur = st[st.k];
    cur.run = !cur.run;
    setText("#waveRun", cur.run ? "Ⅱ توقف" : "▶ اجرا");
    if (cur.run) kick(); else { cancelAnimationFrame(raf); raf = 0; }
  });
  $("#waveReset").addEventListener("click", () => {
    if (st.k === "transverse") st.transverse = { A: .8, f: 1.2, v: 4, t: 0, run: true };
    else if (st.k === "longitudinal") st.longitudinal = { A: .8, f: 1.2, v: 4, t: 0, run: true };
    else st.interference = { A1: .8, A2: .6, phase: 60, t: 0, run: true };
    renderControls();
    drawWaves();
    kick();
  });

  setText("#waveTitle", "موج عرضی روی طناب");
  setText("#waveSubtitle", "دامنه، فرکانس و سرعت موج را تغییر بده و طول موج را ببین.");
  renderControls();
  drawWaves();
  kick();
}

/* =========================================================
   4) Eclipses laboratory
   ========================================================= */
if ($("#eclipseSvg")) {
  const st = { k: "solar", angle: 180, tilt: false, run: false };
  let raf = 0, last = 0;

  function angDiff(a, target) {
    return Math.abs(((a - target + 540) % 360) - 180);
  }

  function setTab(mode) {
    st.k = mode;
    $$("[data-eclipse]").forEach(x => x.classList.toggle("active", x.dataset.eclipse === mode));
    setText("#eclipseTitle", mode === "solar" ? "خورشیدگرفتگی (کسوف)" : "ماه‌گرفتگی (خسوف)");
    setText("#eclipseSubtitle", mode === "solar" ? "ماه میان خورشید و زمین قرار می‌گیرد و سایه‌اش روی زمین می‌افتد." : "زمین میان خورشید و ماه قرار می‌گیرد و ماه در سایهٔ زمین قرار می‌گیرد.");
    setText("#eclipseRun", st.run ? "Ⅱ توقف گردش" : "▶ گردش ماه");
  }

  function controlsHTML() {
    return `<label class="field-label" for="eclAngle">موقعیت ماه در مدار <output id="eclAngleOut">${fa(st.angle)}°</output></label>
      <input id="eclAngle" type="range" min="0" max="360" step="1" value="${st.angle}">
      <div class="angle-presets"><button type="button" data-eact="new">ماه نو (کسوف)</button><button type="button" data-eact="full">ماه کامل (خسوف)</button></div>
      <label class="switch-row"><span>مدار کج ماه (۵ درجه)</span><input type="checkbox" id="eclTilt" ${st.tilt ? "checked" : ""}></label>
      <p class="control-hint">ماه را با نوار یا دکمهٔ «گردش ماه» حرکت بده و ببین چه زمانی سایه روی زمین یا ماه می‌افتد.</p>`;
  }
  function renderControls() { setHTML("#eclipseControls", controlsHTML()); }

  function drawEclipse() {
    const solar = st.k === "solar";
    const sx = 112, sy = 210, sr = 66;
    const ex = 566, ey = 210, er = 40;
    const R = 138, rm = 17;
    const th = st.angle * Math.PI / 180;
    const tiltShift = st.tilt ? 58 * Math.cos(th) : 0;
    const mx = ex + R * Math.cos(th), my = ey + R * Math.sin(th) - tiltShift;
    const target = solar ? 180 : 0;
    const dAng = angDiff(st.angle, target);
    const dy = Math.abs(my - ey);
    let type = "none";
    if (dAng < 10 && dy < 32) type = (dAng < 4 && dy < 24) ? "full" : "partial";

    let h = "";
    const defs = `<defs>
      <radialGradient id="sunG"><stop stop-color="#fff3c4"/><stop offset=".55" stop-color="#ffcf6b"/><stop offset="1" stop-color="#ff9d3c"/></radialGradient>
      <radialGradient id="earthG"><stop stop-color="#7fd2ff"/><stop offset=".6" stop-color="#2f8fce"/><stop offset="1" stop-color="#155f92"/></radialGradient>
    </defs>`;
    // orbit of the moon
    if (st.tilt) {
      let d = "";
      for (let a = 0; a <= 360; a += 6) {
        const t = a * Math.PI / 180;
        const px = ex + R * Math.cos(t), py = ey + R * Math.sin(t) - 58 * Math.cos(t);
        d += (a === 0 ? "M" : " L") + px.toFixed(1) + " " + py.toFixed(1);
      }
      h += `<path d="${d} Z" fill="none" stroke="#6a8fa8" stroke-width="2" stroke-dasharray="5 7" opacity=".75"/>`;
    } else {
      h += `<circle cx="${ex}" cy="${ey}" r="${R}" fill="none" stroke="#6a8fa8" stroke-width="2" stroke-dasharray="5 7" opacity=".75"/>`;
    }
    h += `<text x="${ex}" y="${ey - R - 16}" text-anchor="middle" font-size="12" class="ray-label">مدار ماه</text>`;
    // sun
    h += `<circle cx="${sx}" cy="${sy}" r="${sr + 24}" fill="#ffc85714"/>`;
    h += `<circle cx="${sx}" cy="${sy}" r="${sr}" fill="url(#sunG)"/>`;
    h += `<text x="${sx}" y="${sy + sr + 26}" text-anchor="middle" font-size="13" class="ray-label">خورشید</text>`;
    // earth
    h += `<circle cx="${ex}" cy="${ey}" r="${er + 10}" fill="#4b9dff14"/>`;
    h += `<circle cx="${ex}" cy="${ey}" r="${er}" fill="url(#earthG)" stroke="#bfeaff" stroke-width="2"/>`;
    h += `<text x="${ex}" y="${ey + er + 26}" text-anchor="middle" font-size="13" class="ray-label">زمین</text>`;
    // light rays grazing the moon / earth
    if (solar) {
      h += `<path d="M${sx} ${sy - sr} L${mx} ${my - rm} L750 ${(my - rm - 3 * (750 - mx) / (mx - sx) * 0.16).toFixed(1)}" stroke="#ffd66e" stroke-width="1.5" opacity=".28" fill="none"/>`;
    }
    // shadow cones
    if (solar) {
      h += `<polygon points="${mx.toFixed(1)},${(my - rm).toFixed(1)} 752,${(my - 150).toFixed(1)} 752,${(my + 150).toFixed(1)} ${mx.toFixed(1)},${(my + rm).toFixed(1)}" fill="#060d1c" opacity=".34"/>`;
      h += `<polygon points="${mx.toFixed(1)},${(my - rm).toFixed(1)} ${(mx + 420).toFixed(1)},${my.toFixed(1)} ${mx.toFixed(1)},${(my + rm).toFixed(1)}" fill="#030811" opacity=".74"/>`;
    } else {
      h += `<polygon points="${ex},${ey - er} 752,${ey - 150} 752,${ey + 150} ${ex},${ey + er}" fill="#060d1c" opacity=".3"/>`;
      h += `<polygon points="${ex},${ey - er} ${(ex + 300).toFixed(1)},${ey} ${ex},${ey + er}" fill="#030811" opacity=".72"/>`;
    }
    // moon
    h += `<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="${rm}" fill="${type === "full" && !solar ? "#5b6b80" : "#c7d3e0"}" stroke="#eef5ff" stroke-width="2"/>`;
    if (type !== "none") {
      if (solar) {
        // dark spot of the moon's shadow over the Earth
        const spotX = ex - er + 14;
        h += `<ellipse cx="${spotX}" cy="${ey}" rx="15" ry="24" fill="#030811" opacity=".8"/>`;
        h += `<circle cx="${spotX}" cy="${ey}" r="34" fill="none" stroke="#ffcf6b" stroke-width="1.5" stroke-dasharray="4 4"/>`;
      } else {
        h += `<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="${rm}" fill="#1b2637" opacity=".7"/>`;
      }
    }
    h += `<text x="${(mx + 22).toFixed(1)}" y="${(my - 18).toFixed(1)}" font-size="13" class="ray-label">ماه</text>`;
    // legend
    h += `<rect x="34" y="330" width="12" height="12" rx="3" fill="#030811" opacity=".8"/><text x="52" y="341" font-size="11" class="ray-label">سایهٔ کامل (umbra)</text>`;
    h += `<rect x="34" y="354" width="12" height="12" rx="3" fill="#060d1c" opacity=".4"/><text x="52" y="365" font-size="11" class="ray-label">نیم‌سایه (penumbra)</text>`;
    h += `<text x="380" y="404" text-anchor="middle" font-size="11" class="ray-label">اندازه‌ها و فاصله‌ها به مقیاس واقعی نیستند.</text>`;
    setHTML("#eclipseDrawing", defs + h);

    // moon phase name
    let phaseName;
    if (solar && dAng < 8) phaseName = "ماه نو (بین خورشید و زمین)";
    else if (!solar && dAng < 8) phaseName = "ماه کامل (پشت زمین)";
    else if (Math.abs(((st.angle - 90 + 540) % 360) - 180) < 18 || Math.abs(((st.angle - 270 + 540) % 360) - 180) < 18) phaseName = "ربع";
    else phaseName = "هلال یا محدب";
    const typeName = type === "none" ? "بدون گرفت" : solar ? (type === "full" ? "کسوف کلی" : "کسوف جزئی") : (type === "full" ? "خسوف کلی" : "خسوف جزئی");

    setText("#ec1l", "موقعیت ماه");
    setHTML("#ec1", phaseName);
    setText("#ec2l", "وضعیت گرفت");
    setHTML("#ec2", typeName);
    setText("#ec3l", "فاصله از هم‌ترازی");
    setHTML("#ec3", `${fa(dAng)}°`);

    let ex2;
    if (solar) {
      ex2 = "در کسوف، ماه از میان زمین و خورشید عبور می‌کند و سایه‌اش روی زمین می‌افتد. کسوف فقط در ماه نو ممکن است؛ ولی چون مدار ماه حدود ۵ درجه با صفحهٔ مدار زمین کج است، هر ماه کسوف رخ نمی‌دهد.";
      if (st.tilt) ex2 += " در حالت مدار کج، ماه هنگام ماه نو از بالای خط هم‌ترازی می‌گذرد و سایه‌اش به زمین نمی‌رسد.";
    } else {
      ex2 = "در خسوف، زمین میان خورشید و ماه قرار می‌گیرد و ماه وارد سایهٔ زمین می‌شود. خسوف فقط در ماه کامل ممکن است و برخلاف کسوف، از نیمهٔ شب‌های زمین دیده می‌شود.";
      if (st.tilt) ex2 += " در حالت مدار کج، ماه هنگام ماه کامل از کنار سایهٔ زمین می‌گذرد و وارد سایه نمی‌شود.";
    }
    if (type === "partial") ex2 += " در این وضعیت گرفت جزئی است، چون ماه کاملاً روی خط هم‌ترازی نیست.";
    setText("#eclipseExplain", ex2);
  }

  function tick(now) {
    if (!st.run) { raf = 0; return; }
    if (!last) last = now;
    st.angle = (st.angle + Math.min(.05, (now - last) / 1000) * 14) % 360;
    last = now;
    const inp = $("#eclAngle");
    if (inp) inp.value = st.angle;
    setText("#eclAngleOut", `${fa(st.angle)}°`);
    drawEclipse();
    raf = requestAnimationFrame(tick);
  }
  function kick() { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } }

  $$("[data-eclipse]").forEach(b => b.addEventListener("click", () => {
    st.k = b.dataset.eclipse;
    st.angle = st.k === "solar" ? 180 : 0;
    renderControls();
    setTab(st.k);
    drawEclipse();
  }));
  $("#eclipseControls").addEventListener("input", e => {
    if (e.target.id === "eclAngle") {
      st.angle = Number(e.target.value);
      setText("#eclAngleOut", `${fa(st.angle)}°`);
      drawEclipse();
    }
    if (e.target.id === "eclTilt") {
      st.tilt = e.target.checked;
      drawEclipse();
    }
  });
  $("#eclipseControls").addEventListener("click", e => {
    const b = e.target.closest("button[data-eact]");
    if (!b) return;
    st.run = false;
    cancelAnimationFrame(raf); raf = 0;
    if (b.dataset.eact === "new") { st.k = "solar"; st.angle = 180; }
    else { st.k = "lunar"; st.angle = 0; }
    renderControls();
    setTab(st.k);
    drawEclipse();
  });
  $("#eclipseRun").addEventListener("click", () => {
    st.run = !st.run;
    setText("#eclipseRun", st.run ? "Ⅱ توقف گردش" : "▶ گردش ماه");
    if (st.run) kick(); else { cancelAnimationFrame(raf); raf = 0; }
  });
  $("#eclipseReset").addEventListener("click", () => {
    st.run = false;
    cancelAnimationFrame(raf); raf = 0;
    st.angle = st.k === "solar" ? 180 : 0;
    st.tilt = false;
    renderControls();
    setTab(st.k);
    drawEclipse();
  });

  setTab(st.k);
  renderControls();
  drawEclipse();
}
})();
