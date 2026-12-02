(() => {
  if (window.__smoothMotionAniPmGuardInstalled) return;
  window.__smoothMotionAniPmGuardInstalled = true;

  let enabled = true;
  const originalOpen = window.open;

  function isAllowedDestination(rawUrl) {
    if (!rawUrl || rawUrl === "about:blank") return false;
    try {
      const target = new URL(String(rawUrl), location.href);
      // Keep same-site navigation available; block script-opened external tabs/popunders.
      return target.hostname === "anipm.pk" || target.hostname.endsWith(".anipm.pk");
    } catch {
      return false;
    }
  }

  const guardedOpen = function(url, target, features) {
    if (enabled && !isAllowedDestination(url)) {
      window.postMessage({type:"SMOOTHMOTION_ANIPM_POPUP_BLOCKED"}, "*");
      return null;
    }
    return Reflect.apply(originalOpen, window, [url, target, features]);
  };
  try {
    Object.defineProperty(window, "open", {
      value: guardedOpen,
      writable: false,
      configurable: false
    });
  } catch {
    window.open = guardedOpen;
  }

  window.addEventListener("message", event => {
    if (event.source !== window || event.data?.type !== "SMOOTHMOTION_ANIPM_ADBLOCK_STATE") return;
    enabled = event.data.enabled === true;
  });

  // Remove delayed popup handlers commonly attached directly to the document.
  // We do not cancel normal user clicks or same-site links.
  document.addEventListener("click", event => {
    if (!enabled || !event.isTrusted) return;
    const anchor = event.target?.closest?.("a[target='_blank'], a[target='_new']");
    if (!anchor) return;
    try {
      const target = new URL(anchor.href, location.href);
      if (target.hostname !== "anipm.pk" && !target.hostname.endsWith(".anipm.pk")) {
        anchor.dataset.smAllowedExternalLink = "true";
        // A direct user click on a visible link is preserved; the window.open guard
        // targets script-created popups/popunders instead.
      }
    } catch {}
  }, true);
})();
