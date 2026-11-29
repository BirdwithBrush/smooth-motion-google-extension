const DEFAULTS = {
  mediaEnabled: true,
  mediaEnhancement: true,
  mediaStrength: 35,
  targetFps: "auto",
  gamingEnabled: false,
  gameBoost: false,
  gameMonitor: true,
  pingEndpoint: ""
};

chrome.runtime.onInstalled.addListener(async () => {
  const current = await chrome.storage.sync.get(null);
  const missing = {};
  for (const [key, value] of Object.entries(DEFAULTS)) {
    if (current[key] === undefined) missing[key] = value;
  }
  if (Object.keys(missing).length) await chrome.storage.sync.set(missing);
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "SMOOTHMOTION_GET_SETTINGS") {
    chrome.storage.sync.get(DEFAULTS).then(sendResponse);
    return true;
  }
});
