# SmoothMotion

SmoothMotion is a Manifest V3 Chrome extension with separate **Videos / Media**, **Gaming**, and **Ad Blocker** sections.

## Ad Blocker upgrades (v3.3.0)
- Expanded network filtering based on the AegisGuard 1.3.0 domain catalogue: 192 ad exchanges, popunder networks, trackers, analytics, push-ad providers and ad-recovery services.
- Cosmetic filtering for common ad slots, third-party ad frames, WordPress ad plugins, Taboola/Outbrain/MGID widgets and similar containers.
- **Hide this item:** right-click an unwanted page element and choose **Hide this item (SmoothMotion)**. The selector is saved locally for that site and reapplied on later visits.
- **Pause / resume per site:** the popup can temporarily allow requests initiated by the current site without disabling the blocker everywhere.
- Keeps the existing AniPM-specific popup guard and AniPM-scoped network filters.
- Network blocking uses Chrome Declarative Net Request. No proxy or remote browsing-history collection is used.

The expanded list is heuristic and may occasionally block a third-party resource a site needs. Use **Pause protection on this site** if a page breaks. Cosmetic selectors are deliberately conservative and do not classify every image or off-site link as an advert.

## Install locally
1. Download or clone this repository.
2. Open `chrome://extensions`.
3. Enable **Developer mode**.
4. Choose **Load unpacked** and select the folder containing `manifest.json`.
5. After updating an existing installation, click **Reload** on the extension card.

## Videos / Media
Detects HTML5 video elements, reads playback FPS and dropped-frame statistics where supported, and optionally applies a subtle contrast/saturation filter. This is not optical-flow frame interpolation.

## Gaming
Measures browser animation-frame cadence and canvas count. Game Boost pauses SmoothMotion's video-monitoring work. The optional latency test measures an HTTP response to the URL you provide, not necessarily the game's actual server ping.

## Privacy
Settings use Chrome storage. Custom hide selectors are stored locally in the browser. No browsing history or analytics are sent to a remote service.

## Permissions
- `storage`: save settings and custom hide rules.
- `activeTab`, `tabs`, `contextMenus`: current-tab controls and the right-click hide action.
- `declarativeNetRequest`: block matching network requests.
- `<all_urls>`: apply the page content scripts and filtering rules on websites.
