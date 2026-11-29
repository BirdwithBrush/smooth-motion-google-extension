(() => {
  if (window.__smoothMotionInstalled) return;
  window.__smoothMotionInstalled = true;

  const defaults = {
    mediaEnabled: true, mediaEnhancement: true, mediaStrength: 35,
    targetFps: "auto", gamingEnabled: false, gameBoost: false, gameMonitor: true
  };
  let settings = { ...defaults };
  let gameRaf = 0, gameFrames = 0, gameLast = 0, lastGameFrame = 0, gameSamples = [];
  let videoRaf = 0;
  let lastVideoFrame = 0;
  const videoStats = { fps: 0, dropped: 0, total: 0 };
  let lastStatsAt = 0;

  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

  function applyMedia() {
    document.querySelectorAll("video").forEach(video => {
      if (!video.dataset.smOriginalFilter) {
        video.dataset.smOriginalFilter = video.style.filter || "";
      }
      if (settings.mediaEnabled && settings.mediaEnhancement && !settings.gameBoost) {
        const strength = clamp(Number(settings.mediaStrength) || 0, 0, 100) / 100;
        const contrast = 1 + strength * 0.12;
        const saturation = 1 + strength * 0.08;
        video.style.filter = ` ${video.dataset.smOriginalFilter} contrast(${contrast}) saturate(${saturation})`.trim();
        video.style.willChange = "filter";
      } else {
        video.style.filter = video.dataset.smOriginalFilter;
        video.style.willChange = "";
      }
      if (settings.mediaEnabled && video.preload === "none") video.preload = "metadata";
    });
  }

  function startVideoMonitor() {
    if (videoRaf) return;
    const tick = now => {
      if (settings.gameBoost || !settings.mediaEnabled) { videoRaf = 0; return; }
      const videos = [...document.querySelectorAll("video")].filter(v => !v.paused && !v.ended);
      const video = videos[0];
      if (video) {
        if (typeof video.getVideoPlaybackQuality === "function") {
          const q = video.getVideoPlaybackQuality();
          videoStats.dropped = q.droppedVideoFrames || 0;
          videoStats.total = q.totalVideoFrames || 0;
        }
        if (typeof video.requestVideoFrameCallback === "function") {
          if (!video.__smFrameCallback) {
            video.__smFrameCallback = true;
            const onFrame = (time, metadata) => {
              if (lastVideoFrame) {
                const delta = time - lastVideoFrame;
                if (delta > 0 && delta < 1000) videoStats.fps = Math.round(1000 / delta);
              }
              lastVideoFrame = time;
              if (!settings.gameBoost && settings.mediaEnabled) video.requestVideoFrameCallback(onFrame);
              else video.__smFrameCallback = false;
            };
            video.requestVideoFrameCallback(onFrame);
          }
        }
      } else {
        videoStats.fps = 0;
        lastVideoFrame = 0;
      }
      if (now - lastStatsAt > 500) {
        lastStatsAt = now;
        chrome.runtime.sendMessage({type:"SMOOTHMOTION_STATS", stats:getStats()}).catch(()=>{});
      }
      videoRaf = requestAnimationFrame(tick);
    };
    videoRaf = requestAnimationFrame(tick);
  }

  function startGameMonitor() {
    if (gameRaf || !settings.gamingEnabled || !settings.gameMonitor) return;
    const tick = now => {
      if (!settings.gamingEnabled || !settings.gameMonitor) { gameRaf = 0; return; }
      gameFrames++;
      if (lastGameFrame) {
        const interval = now - lastGameFrame;
        if (interval > 0 && interval < 250 && gameSamples.length < 180) gameSamples.push(interval);
      }
      lastGameFrame = now;
      if (!gameLast) gameLast = now;
      const elapsed = now - gameLast;
      if (elapsed >= 1000) {
        const fps = Math.round(gameFrames * 1000 / elapsed);
        const frameTime = gameSamples.length ? gameSamples.reduce((a,b)=>a+b,0)/gameSamples.length : 0;
        chrome.runtime.sendMessage({type:"SMOOTHMOTION_STATS",stats:{...getStats(),gameFps:fps,gameFrameTime:Math.round(frameTime*10)/10}}).catch(()=>{});
        gameFrames = 0;
        gameLast = now;
        gameSamples = [];
      }
      gameRaf = requestAnimationFrame(tick);
    };
    gameRaf = requestAnimationFrame(tick);
  }

  function getStats() {
    const canvasCount = document.querySelectorAll("canvas").length;
    const gpuAvailable = !!(navigator.gpu);
    return {
      mediaFps: videoStats.fps,
      droppedFrames: videoStats.dropped,
      totalFrames: videoStats.total,
      gameFps: 0,
      gameFrameTime: 0,
      gpuAvailable,
      canvasCount
    };
  }

  function applyAll() {
    applyMedia();
    if (settings.gameBoost) {
      if (videoRaf) cancelAnimationFrame(videoRaf);
      videoRaf = 0;
    } else if (settings.mediaEnabled) {
      startVideoMonitor();
    }
    if (settings.gamingEnabled && settings.gameMonitor) startGameMonitor();
    else if (gameRaf) { cancelAnimationFrame(gameRaf); gameRaf = 0; }
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync") return;
    for (const [key, change] of Object.entries(changes)) settings[key] = change.newValue;
    applyAll();
  });

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.type === "SMOOTHMOTION_GET_STATS") {
      sendResponse(getStats());
      return true;
    }
  });

  chrome.storage.sync.get(defaults).then(value => {
    settings = {...defaults, ...value};
    applyAll();
  });

  const observer = new MutationObserver(() => {
    if (settings.mediaEnabled && !settings.gameBoost) applyMedia();
  });
  observer.observe(document.documentElement, {childList:true,subtree:true});
})();
