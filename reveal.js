/* iPhysic — scroll reveal for laboratory icons */
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion || !("IntersectionObserver" in window)) return;

  const selectors = [
    ".lab-card-icon",
    ".section-symbol",
    ".tool-icon",
    ".knowledge-icon"
  ];
  const selector = selectors.join(",");
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-revealed");
      observer.unobserve(entry.target);
    });
  }, {
    threshold: 0.18,
    rootMargin: "0px 0px -36px 0px"
  });

  document.documentElement.classList.add("reveal-ready");

  function prepare(element) {
    if (element.dataset.revealPrepared) return;
    element.dataset.revealPrepared = "true";

    const siblings = [...element.parentElement.children]
      .filter((child) => child.matches(selector));
    const index = siblings.indexOf(element);
    const direction = index % 2 === 0 ? "right" : "left";

    element.dataset.reveal = direction;
    element.style.setProperty("--reveal-delay", `${(index % 4) * 85}ms`);
    observer.observe(element);
  }

  function scan(root) {
    if (root.matches?.(selector)) prepare(root);
    root.querySelectorAll?.(selector).forEach(prepare);
  }

  scan(document);

  // Also observe icons added later by interactive lab interfaces.
  const mutationObserver = new MutationObserver((mutations) => {
    mutations.forEach(({ addedNodes }) => {
      addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) scan(node);
      });
    });
  });

  mutationObserver.observe(document.body, {
    childList: true,
    subtree: true
  });
})();
