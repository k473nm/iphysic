(() => {
  "use strict";

  const root = document.documentElement;
  const themeToggle = document.getElementById("themeToggle");
  const menuToggle = document.getElementById("menuToggle");
  const mainNav = document.getElementById("mainNav");

  function setTheme(theme) {
    root.classList.add("theme-instant");
    root.dataset.theme = theme;
    themeToggle.textContent = theme === "dark" ? "☼" : "☾";
    themeToggle.setAttribute("aria-label", theme === "dark" ? "فعال‌کردن پوسته روشن" : "فعال‌کردن پوسته تاریک");

    try {
      localStorage.setItem("iphysic-theme", theme);
    } catch (error) {}

    requestAnimationFrame(() => {
      requestAnimationFrame(() => root.classList.remove("theme-instant"));
    });
  }

  let savedTheme = "dark";
  try { savedTheme = localStorage.getItem("iphysic-theme") || "dark"; } catch (error) {}
  setTheme(savedTheme);

  themeToggle.addEventListener("click", () => setTheme(root.dataset.theme === "light" ? "dark" : "light"));
  menuToggle.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "بستن منو" : "باز کردن منو");
  });
  mainNav.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
    mainNav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  }));
  document.getElementById("year").textContent = new Intl.NumberFormat("fa-IR").format(new Date().getFullYear());

  const panels = {
    circuit: { kicker: "ELECTRIC CIRCUIT", title: "مدار ساده و قانون اهم", view: "circuitView", controls: "circuitControls" },
    optics: { kicker: "LIGHT REFRACTION", title: "شکست نور در محیط شفاف", view: "opticsView", controls: "opticsControls" },
    magnet: { kicker: "MAGNETIC FIELD", title: "میدان مغناطیسی آهن‌ربا", view: "magnetView", controls: "magnetControls" }
  };

  function showSimulator(name) {
    const selected = panels[name] || panels.circuit;
    document.querySelectorAll(".sim-tab").forEach((tab) => {
      const active = tab.dataset.sim === name;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });
    Object.values(panels).forEach((panel) => {
      document.getElementById(panel.view).classList.add("hidden");
      document.getElementById(panel.controls).classList.add("hidden");
    });
    document.getElementById(selected.view).classList.remove("hidden");
    document.getElementById(selected.controls).classList.remove("hidden");
    document.getElementById("simKicker").textContent = selected.kicker;
    document.getElementById("simTitle").textContent = selected.title;
  }

  document.querySelectorAll(".sim-tab").forEach((tab) => tab.addEventListener("click", () => showSimulator(tab.dataset.sim)));
  document.querySelectorAll("[data-focus]").forEach((link) => link.addEventListener("click", () => showSimulator(link.dataset.focus)));

  const format = (value, digits = 2) => new Intl.NumberFormat("fa-IR", { maximumFractionDigits: digits }).format(value);
  const voltageRange = document.getElementById("voltageRange");
  const resistanceRange = document.getElementById("resistanceRange");

  function updateCircuit() {
    const voltage = Number(voltageRange.value);
    const resistance = Number(resistanceRange.value);
    const current = voltage / resistance;
    const power = voltage * current;
    document.getElementById("voltageValue").textContent = format(voltage, 0) + " ولت";
    document.getElementById("resistanceValue").textContent = format(resistance, 0) + " اهم";
    document.getElementById("currentResult").innerHTML = format(current) + " <small>آمپر</small>";
    document.getElementById("powerResult").innerHTML = format(power) + " <small>وات</small>";
    const brightness = Math.min(0.75, 0.12 + current * 0.12);
    document.querySelector(".bulb").style.fill = "rgba(255,205,91," + brightness + ")";
    document.querySelector(".bulb-halo").style.fill = "rgba(255,205,91," + brightness / 2 + ")";
  }
  voltageRange.addEventListener("input", updateCircuit);
  resistanceRange.addEventListener("input", updateCircuit);
  updateCircuit();

  const angleRange = document.getElementById("angleRange");
  const indexRange = document.getElementById("indexRange");
  function updateRefraction() {
    const angle = Number(angleRange.value);
    const index = Number(indexRange.value);
    const radians = angle * Math.PI / 180;
    const refracted = Math.asin(Math.sin(radians) / index) * 180 / Math.PI;
    document.getElementById("angleValue").textContent = format(angle, 0) + " درجه";
    document.getElementById("indexValue").textContent = format(index, 2);
    document.getElementById("refractionResult").textContent = format(refracted, 1) + "°";
    const x0 = 260, y0 = 115, scale = 150;
    const ix = x0 - Math.sin(radians) * scale;
    const iy = y0 - Math.cos(radians) * scale;
    const rx = x0 + Math.sin(refracted * Math.PI / 180) * scale;
    const ry = y0 + Math.cos(refracted * Math.PI / 180) * scale;
    document.getElementById("incidentRay").setAttribute("d", "M " + ix + " " + iy + " L " + x0 + " " + y0);
    document.getElementById("refractedRay").setAttribute("d", "M " + x0 + " " + y0 + " L " + rx + " " + ry);
  }
  angleRange.addEventListener("input", updateRefraction);
  indexRange.addEventListener("input", updateRefraction);
  updateRefraction();

  let flipped = false;
  document.getElementById("flipMagnet").addEventListener("click", () => {
    flipped = !flipped;
    const poles = document.querySelectorAll(".bar-magnet span");
    poles[0].textContent = flipped ? "S" : "N";
    poles[1].textContent = flipped ? "N" : "S";
    document.querySelector(".compass i").style.transform = flipped ? "rotate(145deg)" : "rotate(35deg)";
  });

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
  }
})();