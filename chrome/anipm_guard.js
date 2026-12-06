(() => {
  if (window.__smoothMotionAniPmGuardInstalled) return;
  window.__smoothMotionAniPmGuardInstalled = true;

  let enabled = true;
  const originalOpen = window.open;
  const guardedOpen = function(url, target, features) {
    // AniPM's embedded player does not need script-opened tabs for ordinary playback.
    // Block script-created windows; ordinary anchor links remain clickable.
    if (enabled) {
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
})();
