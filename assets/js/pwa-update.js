(() => {
  "use strict";

  const isInstalled =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    window.navigator.standalone === true;

  const style = document.createElement("style");
  style.textContent = `
    .pwa-update-check {
      position: fixed; z-index: 9998; right: 16px; bottom: 16px;
      display: none; align-items: center; gap: 8px; min-height: 42px;
      padding: 0 15px; border: 1px solid rgba(77, 220, 244, .42);
      border-radius: 999px; background: rgba(8, 24, 43, .94);
      color: #eafaff; box-shadow: 0 8px 28px rgba(0, 0, 0, .24);
      font: 600 12px Vazirmatn, Tahoma, sans-serif; cursor: pointer;
      backdrop-filter: blur(14px);
    }
    .pwa-update-check:disabled { opacity: .7; cursor: wait; }
    .pwa-update-banner {
      position: fixed; z-index: 9999; right: 50%; bottom: 68px;
      transform: translateX(50%); width: min(460px, calc(100vw - 28px));
      display: none; align-items: center; justify-content: space-between;
      gap: 14px; padding: 13px 15px;
      border: 1px solid rgba(77, 220, 244, .4); border-radius: 15px;
      background: #0c2037; color: #f3fbff;
      box-shadow: 0 12px 36px rgba(0, 0, 0, .3);
      font-family: Vazirmatn, Tahoma, sans-serif;
    }
    .pwa-update-banner.is-visible { display: flex; }
    .pwa-update-banner strong { display: block; font-size: 12px; }
    .pwa-update-banner small { display: block; margin-top: 4px; color: #a9bfd2; font-size: 10px; }
    .pwa-update-banner button {
      flex: 0 0 auto; border: 0; border-radius: 9px;
      padding: 10px 13px; background: linear-gradient(110deg, #39d6e8, #5793f7);
      color: #061525; font: 800 11px Vazirmatn, Tahoma, sans-serif; cursor: pointer;
    }
    @media (max-width: 480px) {
      .pwa-update-check { right: 12px; bottom: 12px; min-height: 40px; font-size: 11px; }
      .pwa-update-banner { bottom: 62px; align-items: flex-start; }
    }
  `;
  document.head.appendChild(style);

  const checkButton = document.createElement("button");
  checkButton.className = "pwa-update-check";
  checkButton.type = "button";
  checkButton.textContent = "↻ بررسی به‌روزرسانی";
  checkButton.setAttribute("aria-label", "بررسی نسخه جدید برنامه");

  const banner = document.createElement("div");
  banner.className = "pwa-update-banner";
  banner.setAttribute("role", "status");
  banner.innerHTML = `
    <span><strong>نسخهٔ جدید آماده است.</strong>
    <small>برای دریافت آخرین امکانات، برنامه را به‌روزرسانی کن.</small></span>
    <button type="button">به‌روزرسانی</button>
  `;

  document.body.append(checkButton, banner);
  if (isInstalled) checkButton.style.display = "inline-flex";

  let registration = null;
  let hadController = Boolean(navigator.serviceWorker && navigator.serviceWorker.controller);
  let reloading = false;

  function showUpdate() {
    banner.classList.add("is-visible");
  }

  function watchRegistration() {
    if (!registration) return;
    if (registration.waiting && navigator.serviceWorker.controller) showUpdate();

    registration.addEventListener("updatefound", () => {
      const worker = registration.installing;
      if (!worker) return;
      worker.addEventListener("statechange", () => {
        if (worker.state === "installed" && navigator.serviceWorker.controller) showUpdate();
      });
    });
  }

  async function checkForUpdates() {
    if (!registration) return;
    checkButton.disabled = true;
    checkButton.textContent = "در حال بررسی…";

    try {
      await registration.update();
      if (registration.waiting) {
        showUpdate();
        checkButton.textContent = "نسخهٔ جدید آماده است";
      } else {
        checkButton.textContent = "برنامه به‌روز است ✓";
        window.setTimeout(() => { checkButton.textContent = "↻ بررسی به‌روزرسانی"; }, 2400);
      }
    } catch (error) {
      checkButton.textContent = "بررسی انجام نشد";
      window.setTimeout(() => { checkButton.textContent = "↻ بررسی به‌روزرسانی"; }, 2400);
    } finally {
      checkButton.disabled = false;
    }
  }

  checkButton.addEventListener("click", checkForUpdates);
  banner.querySelector("button").addEventListener("click", () => {
    if (registration && registration.waiting) {
      registration.waiting.postMessage({ type: "SKIP_WAITING" });
    } else {
      window.location.reload();
    }
  });

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController) { hadController = true; return; }
      if (reloading) return;
      reloading = true;
      window.location.reload();
    });

    window.addEventListener("load", async () => {
      try {
        registration = await navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" });
        watchRegistration();
        if (isInstalled) checkForUpdates();
      } catch (error) {
        console.info("PWA update check is unavailable.", error);
      }
    });

    window.addEventListener("focus", () => {
      if (registration) registration.update().catch(() => {});
    });
  }
})();