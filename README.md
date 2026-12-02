# SmoothMotion

SmoothMotion is a Manifest V3 Chrome extension with two independent areas:

- **Videos / Media:** lightweight video detection, playback statistics, and optional visual enhancement.
- **Gaming:** browser animation-frame monitoring, a Game Boost switch, and a configurable HTTP latency probe.
- **Ad Blocker:** a toggleable basic static ruleset for common advertising and tracking domains.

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

### Ad Blocker
- Uses Chrome Declarative Net Request to block selected third-party ad and tracking domains.
- Covers subresource requests and top-level page navigations (`main_frame`), so redirects that land on one of the listed ad domains are blocked too.
- Includes AniPM-specific network blocks for `acscdn.com`, `usrpubtrck.com`, and `rapidadexchange.com`, scoped to requests initiated by `anipm.pk` or its previous hostname `ani.pm`.
- Injects a site-specific guard at document start on AniPM that blocks JavaScript `window.open()` popunders; normal anchor links and the embedded player remain available. This can affect site features that intentionally open a new window.
- Toggle it independently in the Ad Blocker tab.
- This is a small starter list, not a maintained comprehensive filter list. It will not catch every redirect service, sponsored item, or in-page promotion, and some sites may break when requests are blocked.

## Privacy
Settings are stored with Chrome's `storage.sync`. The extension does not collect analytics or send browsing history to a remote service. The latency test contacts only the endpoint entered by the user.

## Permissions
- `storage`: save extension settings.
- `activeTab`: communicate with the currently active tab.
- `declarativeNetRequest`: block requests matching the bundled ad/tracker rules.
- `<all_urls>`: inject the content script on pages where the user chooses to use the extension.
