# SmoothMotion

SmoothMotion is a Manifest V3 Chrome extension with two independent areas:

- **Videos / Media:** lightweight video detection, playback statistics, and optional visual enhancement.
- **Gaming:** browser animation-frame monitoring, a Game Boost switch, and a configurable HTTP latency probe.

## Install locally

1. Download or clone this repository.
2. Open Chrome and visit `chrome://extensions`.
3. Turn on **Developer mode**.
4. Choose **Load unpacked**.
5. Select the folder containing `manifest.json`.

## Features and limitations

### Videos / Media
- Detects HTML5 video elements.
- Reads video FPS when the browser exposes `requestVideoFrameCallback`.
- Displays dropped-frame counts through `getVideoPlaybackQuality`.
- Optional subtle contrast/saturation adjustment.
- Detects whether the browser exposes WebGPU.

The enhancement is a visual filter, **not** optical-flow interpolation. The 60/120 FPS selector is a preference label only; it cannot manufacture frames, change the source video's frame rate, or guarantee smoother playback.

### Gaming
- Estimates the active page's `requestAnimationFrame` cadence.
- Shows an approximate frame-time measurement and canvas count.
- Game Boost suspends SmoothMotion's video-monitoring loop while enabled.
- Optional HTTP response test with average latency and jitter.

Browser FPS is not necessarily the game's internal FPS. The latency probe measures a browser HTTP request to the supplied URL, not necessarily the game server's network ping. The extension cannot force higher game FPS, lower ISP latency, or improve a server's performance.

## Privacy
Settings are stored with Chrome's `storage.sync`. The extension does not collect analytics or send browsing history to a remote service. The latency test contacts only the endpoint entered by the user.

## Permissions
- `storage`: save extension settings.
- `activeTab`: communicate with the currently active tab.
- `<all_urls>`: inject the content script on pages where the user chooses to use the extension.
