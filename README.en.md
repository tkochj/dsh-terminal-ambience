**English** | [中文](README.md)

# Terminal beautification

Terminal beautification for DeepSeek Harness (DSH) in **DSH Web** and **DSH Desktop**, with a bundled **Miku · Seaside** moving wallpaper on a fresh install, a private, self-service video and picture backdrop library, in-Settings controls, and optional on-demand FFmpeg setup for adding new media. When several terminals are visible in the right sidebar (tabs, split or floating panes, and terminals opened automatically by an Agent), they share one current backdrop and one backdrop library. Experimental adaptive text contrast and a wallpaper-derived palette are included, along with a wallpaper brightness slider running from the original darkened look to brighter artwork.

`dsh-terminal-beautify@1.6.0` · DSH Web 0.4.0-alpha.1 · DSH Desktop 0.3.0-rc.5 · ~1.7 MB core package with no bundled FFmpeg · MIT for code (see [LICENSE](LICENSE) and [NOTICE](NOTICE.md))

## Highlights

- **Miku by default.** `assets/ambience.mp4` and `assets/poster.webp` ship inside the package, so the right-side terminal has the original Miku wallpaper on first open without FFmpeg, uploads, or any extra setup.
- **Multiple terminals, one shared backdrop library.** Every visible terminal pane shows the current backdrop and shares one library. Switching, uploading, or deleting a backdrop in one pane updates the other visible terminals immediately. The library opens only once, from the active pane rather than stacking dialogs, and every visible backdrop pauses while it is open. Pause/play is a window-wide choice inherited by newly opened or remounted terminals and kept across backdrop changes; it is session memory, not a saved preference, and resets when the page is refreshed. Collapsing the right sidebar stops rendering backdrops and counting hidden docked terminals as available; floating terminals that stay visible keep their backdrop.
- **One client for Web and Desktop.** The same `web`-platform client runs in DSH Web and DSH Desktop, with no separate desktop build; Desktop reaches the same backdrop library and media-tools endpoints through the custom same-origin `dsh-app://app` protocol. See **Multiple terminals, tabs, and split panes** and **Compatibility notes** below for details.
- **The original full-bleed look at every pane width.** The backdrop always uses `object-fit: cover`; there is no narrow-pane letterbox band, blur pad, or floating toolbar.
- **Controls in Settings → Terminal beautification.** Toggle beautification, pause/play the moving backdrop, open the backdrop library, and inspect or prepare FFmpeg media tools from one native-looking settings page. The terminal itself has no overlay buttons.
- **Adaptive text and wallpaper palette (experimental).** Default text can switch row by row between light and dark wallpaper-tinted shades based on the backdrop actually shown behind it, with a subtle contrasting outline. The palette also tints cursor fill and selected text. ANSI coloured output and the monospace font stay unchanged.
- **Adjustable wallpaper brightness.** The 21-detent slider starts at **Original brightness** in the middle, which restores 1.5.0's darkened filter, scrim, top hairline and vignette. Moving left makes the backdrop darker and calmer; moving right lets more of the artwork through. Text tone and palette are recalculated for the chosen brightness, changes apply live, and the choice survives a reload.
- **Private backdrop library.** Click or drop videos and pictures (multi-select supported), see upload/processing progress, switch with one click, delete with a two-step confirmation, and keep the built-in Miku entry protected. When FFmpeg is missing, the library shows inline setup guidance; new uploads are blocked until tools are ready, and work again without reopening after a successful install or path selection.
- **On-demand FFmpeg, never bundled.** FFmpeg is needed only when adding new media. The bundled Miku wallpaper, pause/play, beautification, and switching among existing backdrops work without it. Windows x64 offers a one-click download that verifies and installs a pinned FFmpeg 9.0.2 essentials build; you can also point to an installed `ffmpeg.exe` or its directory. FFmpeg is independent third-party software with its own license, not covered by this project's MIT license.
- **Local-first storage.** Uploads, the chosen tools path, and on-demand FFmpeg downloads stay in the local DSH data directory. They are never added to the plugin installation directory, npm package, or Git repository.
- **Accessible and localized.** Complete Chinese and English copy, with English fallback for DSH's other built-in UI languages (ja, es, fr, de, ru, pt); existing settings controls keep native button/switch semantics, visible keyboard focus, and explicit disabled reasons; media-tools status, errors, and busy states have bilingual copy; `prefers-reduced-motion` is supported.

## Requirements

| Item | Requirement |
| --- | --- |
| DSH | Validation range for this release: **DSH Web `0.4.0-alpha.1`** and **DSH Desktop `0.3.0-rc.5`**. Both renderers use the `web` client platform (`dsh.client.platform` stays `web` in `package.json`). `engines.dsh = >=0.3.0-rc.4` is kept for compatibility with existing installs; other versions have not been individually verified. |
| Node.js | 22+ for the host half (DSH Desktop uses its bundled runtime) |
| Browser / renderer | A modern Chromium renderer with container query support (the Web GUI and Desktop's bundled renderer). Visibility checks prefer `Element.checkVisibility` and fall back to computed styles. |
| `ffmpeg.exe` / `ffprobe.exe` | **Optional; required only to add new media.** Playing the bundled Miku wallpaper, pause/play, toggling beautification, and switching existing backdrops need no FFmpeg. Windows x64 supports one-click download; other platforms can install manually and choose a path. |
| Platform | Verified on Windows for Web and adapted for Desktop. The built-in one-click provider supports Windows x64 only. The code uses cross-platform Node APIs; other platforms can install FFmpeg manually and choose a path, but have not been individually validated on hardware. |
| Package size | About 1.7 MB for the core npm package, with no FFmpeg binaries or archives included. |

Both Web and Desktop renderers use the `web` client platform; there is no separate desktop package. DSH Desktop's UI runs under the custom same-origin protocol `dsh-app://app`: the desktop app serves static frontend assets itself, and the Electron main process forwards all other root-relative paths (including `/terminal-ambience/api` and `/terminal-ambience/media`) to the local Host together with the desktop session credential, preserving Range and streaming responses. The plugin therefore keeps using the same relative URLs and never needs to know the Host's random port. Host routes still require DSH authentication: on Web they inherit DSH WebServer's login check, and on Desktop the main process supplies the session credential when forwarding.

See **On-demand FFmpeg tools** below for lookup order, the managed download, and manual setup. If no usable tools are found, the built-in wallpaper still works; only adding new media is unavailable.

## On-demand FFmpeg tools

FFmpeg is independent third-party software with its own license and is not part of this project's MIT license. This package does not distribute its binaries; see [NOTICE.md](NOTICE.md). The core package is about 1.7 MB and contains no `ffmpeg.exe`, `ffprobe.exe`, or FFmpeg archive. The bundled Miku wallpaper, pause/play, beautification, and switching or deleting existing backdrops need no FFmpeg; only adding new media needs `ffmpeg.exe` and `ffprobe.exe` to be ready. Windows executable names are used below; other platforms use the corresponding `ffmpeg` and `ffprobe` executables.

### Lookup order

1. **Environment override**: `DSH_TERMINAL_AMBIENCE_FFMPEG` pointing to `ffmpeg.exe`; `ffprobe.exe` is taken from the same directory by default.
2. **Chosen path**: an installed path saved by the user in the UI, persisted in `<dataDir>/tools.json`.
3. **System discovery**: on Windows, the convenience directory `E:\ffmpeg` first, then `PATH`.
4. **Managed download**: a verified install under `<dataDir>/tools/ffmpeg/...`.
5. **Unavailable**: when none of the above exists, the built-in wallpaper still works, but new media cannot be added.

An environment override takes precedence over a chosen path; a saved choice is retained even while overridden. The media-tools area in Settings shows availability, source (environment, chosen, discovered, managed, or unavailable), and the resolved `ffmpeg.exe` / `ffprobe.exe` paths.

### Windows x64 one-click download

The media-tools area and the missing-tools panel in the backdrop library offer one-click download when the built-in provider is available on Windows x64. Download and installation start only after the user clicks; querying status never starts a download. The current provider is pinned to gyan.dev's FFmpeg 9.0.2 essentials build: a ZIP of about 109.5 MiB (114,768,076 bytes). The host verifies its hard-coded SHA-256 before extraction. It fetches the pinned version over HTTPS, and after checksum verification extracts only `ffmpeg.exe` and `ffprobe.exe` into a staging directory, validates the install, and atomically publishes it under `<dataDir>/tools/ffmpeg/...`.

Managed installs never write into the plugin installation directory, Git repository, or npm package, and never add FFmpeg to `PATH`. Only one install runs at a time; while downloading or installing, the UI shows a pending state and blocks new uploads. On failure it cleans staging and the archive, preserves previously working tools, and shows a localized error while leaving the panel usable.

### Manual installation and path selection

Built-in one-click download is currently available on Windows x64 only. Other platforms do not offer it; install FFmpeg manually and point to it in the UI. Usable tools already on `PATH` are also auto-discovered.

In the media-tools area under **Settings → Terminal beautification**, paste the full path to an installed `ffmpeg.exe` or its `bin` directory and save (surrounding double quotes are accepted). The DSH runtime can also set `DSH_TERMINAL_AMBIENCE_FFMPEG` to `ffmpeg.exe`; for a chosen path or environment override, `ffprobe.exe` must be in the same directory. The inline manual guide repeats: put `ffmpeg.exe` and `ffprobe.exe` in the same directory or on `PATH`, or set that environment variable, and get FFmpeg builds and instructions from [ffmpeg.org](https://ffmpeg.org/download.html).

Before saving, both `ffmpeg.exe` and `ffprobe.exe` are checked to exist and run; an invalid path returns an error and does not replace the previously saved valid choice. Clearing the manual path removes the selection from `<dataDir>/tools.json` and resolves tools again in the lookup order; it does not delete managed files, and an active environment override still wins. After a successful install or path save, the visible status updates immediately and uploads become available without reopening Settings or the library.

## Install

### DSH Web (`web` profile)

On a machine where DSH is installed and signed in, install or upgrade from npm:

```powershell
dsh plugin --profile web add dsh-terminal-beautify@1.6.0
```

`add` updates this profile's dependency to the requested version; upgrading from 1.4.x to 1.6.0 is the same single command, with no prior uninstall needed. After installing or upgrading, confirm **dsh-terminal-beautify** shows 1.5.0 and is enabled on the Plugins page; if the UI does not update immediately, refresh the page or restart `dsh web`. For other non-desktop profiles replace `web` with the profile name (the visual backdrop library exists only in profiles with a Web client).

> Omitting `@1.6.0` installs npm's `latest` tag; pin the version explicitly when you need a fixed release.

Upgrading on Web keeps your data: the local backdrop library, a manually selected FFmpeg path, and managed FFmpeg downloads stay in the same data directory, and the beautification preference keeps using the browser-origin `localStorage` key `dsh-terminal-ambience:beautify`. Nothing needs to be re-imported or reconfigured.

### DSH Desktop (`desktop` profile)

The desktop app exclusively manages the `desktop` profile; the `dsh` CLI shipped with the app **cannot** be used with `--profile desktop` (it reports `profile "desktop" is managed exclusively by the Electron application`). Install, upgrade, or migrate through the desktop app's UI:

1. Open the DeepSeek Harness desktop app and go to its **Plugins** page.
2. If the old `dsh-terminal-ambience` package or an older same-name `dsh-terminal-beautify` (such as 1.4.x) is installed, remove it first from its plugin detail page. The Desktop plugin manager does not overwrite third-party plugins in place by the same name; do not keep both plugins enabled.
3. Add **`dsh-terminal-beautify@1.6.0`** from an install source (npm package, Git repository/local directory, or release tarball).
4. After installation, if the plugin shows as turned off, choose **Enable now**; confirm **dsh-terminal-beautify** shows 1.6.0 and **Running**. If the UI does not update immediately, refresh or restart the desktop app.
5. Open the right-side terminal to see the current backdrop; use **Settings → Terminal beautification** to change backdrops or inspect and prepare media tools.

Desktop keeps existing data and preferences too: removing the old package from the Desktop profile and reinstalling 1.6.0 after removing 1.4.x leave the local `terminal-ambience` data directory untouched (uploaded library, manual FFmpeg paths in `tools.json`, and managed FFmpeg under `tools/ffmpeg/...` all remain), and the beautification preference stays in the desktop renderer origin's `localStorage` under `dsh-terminal-ambience:beautify`; no re-import or FFmpeg reinstall is needed. Web and Desktop each keep their beautification switch in their own renderer origin's `localStorage`, so it is not shared between them by default. The library and FFmpeg data follow **Storage and privacy**: the Desktop Host itself does not set `DSH_PROFILE_DIR`, so a normal desktop launch and the Web fallback both resolve to `<DSH_HOME or ~\.dsh>\terminal-ambience` and normally point at the same backdrop library.

### From GitHub source (Web / other non-desktop profiles)

```powershell
git clone https://github.com/tkochj/dsh-terminal-beautify.git
dsh plugin --profile web add link:E:\path\to\dsh-terminal-beautify
```

You can also paste the repository URL or local checkout path into the install source on DSH's **Plugins** page. On Desktop, choose the source on the desktop app's **Plugins** page in the same way. Restart or refresh after source changes so the new client takes effect.

### From a release tarball (Web / other non-desktop profiles)

GitHub Releases and `npm pack` provide `dsh-terminal-beautify-1.6.0.tgz`. Install it from DSH's plugin manager, or run:

```powershell
dsh plugin --profile web add E:\downloads\dsh-terminal-beautify-1.6.0.tgz
```

On Desktop, choose this tarball as the install source on the desktop app's **Plugins** page.

### Migrating from the old package

The old package `dsh-terminal-ambience` is deprecated and no longer receives updates. Remove the old plugin from the plugin manager (on Desktop: the desktop app's **Plugins** page) first, then install `dsh-terminal-beautify@1.6.0` using the steps above; do not keep both enabled. The equivalent Web CLI sequence is:

```powershell
dsh plugin --profile web remove dsh-terminal-ambience
dsh plugin --profile web add dsh-terminal-beautify@1.6.0
```

Previously uploaded backdrops, the chosen FFmpeg path (`<dataDir>/tools.json`), managed FFmpeg, and the beautification preference keep their existing local locations and key names, so switching needs no re-import or reconfiguration. Different `DSH_HOME` / profile environments resolve their own data directories (see **Storage and privacy**).

## First run

1. Launch DSH Web or DSH Desktop and open the right-sidebar **Terminal (pwsh / bash)**. It should show the bundled **Miku · Seaside** moving wallpaper; no FFmpeg is needed.
2. Open **Settings** from the lower-left sidebar and choose **Terminal beautification** (终端美化 in Chinese) to see the beautification, moving-backdrop, and ambience-backdrop controls plus the media-tools area.
3. To switch backdrops, choose **Backdrops**: Settings closes and the backdrop library opens. Pick **Add video / picture**, drop files onto the panel, or click another card. If FFmpeg is not ready yet, the library shows setup guidance inline.

Opening another terminal tab from the right sidebar, splitting two terminals, or letting an Agent open a terminal through the terminal tool gives every visible pane the same current backdrop; see the next section.

## Multiple terminals, tabs, and split panes

DSH's right sidebar can show several terminals at once: up to two horizontally docked split panes, plus any number of floating terminals; terminals started by an Agent's terminal tool also open automatically as terminal tabs. The plugin mounts a backdrop layer on each genuinely visible terminal, and they share one current backdrop and one backdrop library:

- **Tabs, split panes, and floating panes.** Unselected terminal tabs unmount their xterm body and get the current backdrop when selected and shown in the foreground. Each visible terminal in a split, and each visible floating terminal, gets its own backdrop layer without duplicating layers. An empty-state placeholder tab with no xterm (`missingTerminal`, shown when a saved terminal cannot be restored) gets no backdrop and is not counted as an available terminal.
- **When the right sidebar collapses.** Hidden docked terminals stop rendering a backdrop layer and are no longer counted as available terminals in Settings; floating terminals that stay visible keep rendering. If no terminal is visible after collapsing, or no terminal is open, the moving-backdrop and backdrop controls in Settings are disabled with an explanation. Expanding again remounts the terminals and reads the current backdrop.
- **One shared library.** All visible terminals read the same Host-side current backdrop and the same library. Within one DSH window, after any visible pane switches, uploads, or deletes a backdrop, the other visible terminals immediately show the new backdrop without refreshing, changing focus, or reopening a terminal. Live updates are not guaranteed across different windows or browser tabs; newly mounted or refocused terminals read the current backdrop stored on the Host.
- **Only the active pane opens the library.** Choosing **Change backdrop** in Settings → Terminal beautification opens the shared library from exactly one visible pane without stacking dialogs or competing Escape handlers. The active pane is chosen as: the terminal containing keyboard focus → a pane marked active by dockkit (`data-dockkit-pane-active` / `data-dockkit-float-active`) → the first visible terminal. On close, focus returns to the original invoking control if it still exists, otherwise to the input area of the terminal that opened the library.
- **Everything pauses while the library is open.** While any visible pane has the library open, every visible terminal's backdrop video pauses; closing resumes them. **Pause ambience / Play ambience** in Settings is a choice shared by all visible terminals in the window: newly opened terminals, tab switches, collapsing and expanding the sidebar, and turning beautification off and on again inherit it; switching, uploading, or deleting a backdrop keeps the current pause/play choice. Beautification is shared across all terminals too and is stored in the current renderer's `localStorage`.
- **Agents and subagents.** A terminal started by an Agent's terminal tool opens automatically as a terminal tab; whenever it is visible it shows the backdrop and participates in sync and pausing like any other terminal. Subagent chat (`subagentchat`) and the Agent Team panel are not terminals and get no backdrop; occupying right-sidebar panes does not change the backdrop behaviour of existing terminals.

## Settings → Terminal beautification

The existing controls remain, with a new media-tools area:

- **Beautification** is a `role="switch"` that starts on. Turning it off closes an open backdrop library, removes backdrop layers and ambience styles from every visible terminal, and restores the host's plain terminal. The preference lives in this renderer origin's `localStorage` under `dsh-terminal-ambience:beautify` (`'on'` or `'off'`).
- **Adaptive text contrast (experimental)** is a `role="switch"` that starts on while beautification is on. Default text chooses light or dark output per row for the brightness actually displayed behind that row and receives a contrasting outline; it targets xterm's DOM rows without rewriting ANSI / truecolor foreground colours. Preference key: `dsh-terminal-ambience:adaptive-text` (`'off'` disables; missing or corrupt falls back to on). Turning it off removes adaptive styles and returns the wallpaper to the original midpoint brightness.
- **Wallpaper palette (experimental)** extracts a stable primary/accent pair from the whole poster rather than jumping with every video frame, then tints default text, cursor fill and selected-text highlights. It requires both Beautification and Adaptive text contrast; when a dependency is off the switch is disabled with an explanation. Preference key: `dsh-terminal-ambience:wallpaper-palette` (`'off'` disables, default on).
- **Wallpaper brightness** is available while both Beautification and Adaptive text contrast are on. Its `0–100` scale has 21 detents: the default `50` is **Original brightness** (the original 1.5.0 filter with scrim opacity 1), values below `50` further lower media brightness, and values above `50` progressively open the scrim until the filtered artwork is revealed. Dragging recalculates default-text tone, palette and selection highlights for the chosen displayed luminance. When unavailable it says to turn Beautification or Adaptive text contrast on first. Preference key: `dsh-terminal-ambience:wallpaper-brightness` (stored detent string; missing/corrupt falls back to `50`).
- **Moving backdrop** is available only when beautification is on, at least one terminal is visible, and the current backdrop is a playable video. The button toggles between **Pause ambience** and **Play ambience** and applies to all visible terminals. Its description follows the actual playback state: playing, paused, playing in some panes while another pane is unavailable or still loading, and so on. A still picture, a loading/failed video, or no visible terminal disables it with an explanatory message.
- **Ambience backdrop** exposes **Change backdrop**. It closes Settings first, then opens the shared full-viewport backdrop-library modal from the active visible pane, once even with several terminals. It is disabled with an explanation if beautification is off or no terminal is visible.
- **Media tools (1.4.0)** shows whether FFmpeg is available, its current source, and the resolved `ffmpeg.exe` / `ffprobe.exe` paths. On Windows x64 it can start the one-click download. You can also paste an installed `ffmpeg.exe` path or its `bin` directory and save it, or clear the saved manual path to restore automatic detection. Download, save, clear, and failure outcomes are reported in English and Chinese; after success the visible status updates immediately without reopening Settings.

The media-tools area affects only new uploads; the core controls above and their states do not depend on FFmpeg.

Playback controls never send keys to the terminal. The pause/play choice is shared in-memory session state for the current window and inherited by all visible terminals: newly opened terminals, tab switches, collapsing and expanding the sidebar, and turning beautification off and on again keep it; switching backdrops does not reset it to playing. It is not a saved preference and is not written to `localStorage`: refreshing or reopening the page resets it, and when the OS requests reduced motion the video initially stays on its poster with no preload until **Play ambience** is chosen. While the library is open, every visible terminal's backdrop pauses and resumes with the previous play/pause choice afterwards. Closing the library returns focus to the invoking control if it still exists, otherwise to the input area of the terminal that opened the library.

## Backdrop library

All visible terminals in the same DSH window share one backdrop library: it opens once from the active pane, every visible terminal's backdrop video pauses while it is open and resumes afterwards; after a switch, upload, or delete, the other visible terminals immediately show the new backdrop while keeping the current pause/play choice. The library reserves top space using DSH's `--dsh-frame-overlay-top` / `--dsh-frame-chrome-top` safe-area variables so the desktop window title bar does not cover the panel.

- **Inline guidance when tools are missing.** When FFmpeg is not ready, the library panel explains that only adding new media needs it and that the bundled Miku wallpaper remains usable. It offers one-click download when available; manual-install guidance (`ffmpeg.exe` and `ffprobe.exe` in the same directory or on `PATH`, the `DSH_TERMINAL_AMBIENCE_FFMPEG` environment variable, and an [ffmpeg.org](https://ffmpeg.org/download.html) link); and a form to enter and save an installed path. While tools are unavailable or a download/install is running, the **Add video / picture** control and drag-and-drop of new files are both disabled, and no new upload starts. After a download or path save succeeds, status updates immediately and adding media works without reopening the library. On failure, the guidance remains usable and an error is shown.
- Local data only; uploaded videos become silent looping backdrops.
- When tools are ready, choose **Add video / picture** (multi-select supported) or drop files directly onto the library; both share one upload pipeline and display upload/processing progress. The last successful item becomes active automatically.
- Click any card to apply it. The current one shows an **In use** badge; other visible terminals immediately switch to the new backdrop and the pause/play choice stays unchanged.
- Custom entries can be removed with Delete → Confirm delete. The bundled Miku backdrop is read-only and cannot be deleted.
- Close with `Escape`, the close button, or a click on the dark mask. With a delete confirmation open, `Escape` only cancels that confirmation first.
- The gallery scrolls vertically, uses fewer columns at narrow widths, truncates long names, and announces status through `aria-live`.

## Supported media and processing

- Videos: `mp4 / m4v / mov / webm / mkv / avi / wmv / flv / mpg / mpeg / ts / 3gp`. Each upload is converted to a silent 30 fps H.264 High MP4 with `yuv420p`, 1920×1080, `SAR 1:1`, and faststart. Original audio is not kept.
- Images: `jpg / jpeg / png / webp / bmp / gif / tif / tiff / avif`. Output is a 1920×1080 WebP; GIF and animated WebP contribute only their first frame.
- Sources narrower than 16:9 are fitted to 1080 px height in the center, with a blurred color-matched extension and feathering on each side to fill the 1920×1080 canvas. Display always uses full-bleed `cover`, so narrow terminals crop the sides and keep the original Miku look.
- Default limits: **300 MB per file** and **120 seconds per video**. Override with `DSH_TERMINAL_AMBIENCE_MAX_UPLOAD_MB` (1–2048) and `DSH_TERMINAL_AMBIENCE_MAX_VIDEO_SECONDS` (1–1800).
- Uploads stream to a temporary location, are validated with `ffprobe.exe` and processed by FFmpeg, then commit to the final item directory before becoming active. Failures clean up temporary files and return a structured, localized error. These processing paths require `ffmpeg.exe` and `ffprobe.exe` to be ready.

## Storage and privacy

- Data directory (same rule for Web and Desktop): `DSH_TERMINAL_AMBIENCE_DATA_DIR`, otherwise `<DSH_PROFILE_DIR>\terminal-ambience` when the runtime provides a profile directory, otherwise `<DSH_HOME or ~\.dsh>\terminal-ambience`. The Desktop Host itself does not set `DSH_PROFILE_DIR`, so a normal launch from the desktop app shares the Web fallback directory and therefore normally uses the same backdrop library, `tools.json`, and managed FFmpeg; if the runtime provides a profile directory (for example when launched from a shell or development setup that exports it), each uses its own `terminal-ambience` there. Set `DSH_TERMINAL_AMBIENCE_DATA_DIR` to explicitly share one data directory.
- `library.json` stores the active selection and custom metadata; `items/<id>/` holds processed `poster.webp` and optional `ambience.mp4`; `uploads/` and `staging/` are temporary working areas.
- The manually chosen FFmpeg paths are stored in `<dataDir>/tools.json`; `ffmpeg.exe` and `ffprobe.exe` from a one-click managed install live under `<dataDir>/tools/ffmpeg/...`. The managed copy exists only in the local DSH data directory: it is never written into the plugin installation directory, Git repository, or npm package, and never added to `PATH`. Download archives and staging content are cleaned up; network access occurs only when the user clicks download.
- Custom media and media tools never enter the plugin installation directory and are not distributed in the npm package or Git repository. Custom media is not removed by uninstalling, reinstalling, or upgrading the plugin. The only bundled media is the read-only built-in Miku artwork; no FFmpeg binaries are included.
- Same-origin endpoints under `/terminal-ambience/api` and `/terminal-ambience/media`: on Web they inherit DSH WebServer authentication and validate methods, paths, and size limits. On Desktop the page origin is `dsh-app://app`, and the Electron main process forwards root-relative requests under those prefixes to the local Host together with the desktop session credential (keeping Range and streaming responses); the Host still enforces required authentication and the client never reads the credential cookie. The tool status, install, select, and clear endpoints stay within the same `/terminal-ambience/api` authentication scope. Anonymous requests cannot read or modify your library, tool status, or paths.
- No telemetry, remote sync, or third-party media upload. The beautification preference is stored only in the current renderer's `localStorage` (browser origin on Web; `dsh-app://app` origin with the desktop app's default persistent session on Desktop; the two do not share storage). On a user-triggered one-click download, the local Host fetches the pinned FFmpeg build URL and verifies it; the renderer never downloads or executes that third-party binary directly. Adaptive text contrast, wallpaper palette and wallpaper brightness are also kept only in this renderer origin's `localStorage` under the keys listed in Settings; they never enter the Host data directory or network requests. If storage is unavailable, reads fall back to defaults and the plugin still works, but changes cannot persist across reloads.

## Compatibility notes

- For continuity with existing installations, the internal `/terminal-ambience/*` endpoints, `DSH_TERMINAL_AMBIENCE_*` environment variables, `terminal-ambience` data directory, and `dsh-terminal-ambience:beautify` browser preference key retain their original identifiers. They are implementation details, not the current npm package or repository name. Root-relative URLs are shared by Web and Desktop; Desktop forwards them through the same-origin `dsh-app://app` protocol.
- The client portals a backdrop layer inside `section[data-sidebar-terminal]` without modifying xterm's own nodes. The settings page contributes through `settings.section`; the library renders as a body-level fixed modal. The validation range for 1.5.0 was DSH Web `0.4.0-alpha.1` and DSH Desktop `0.3.0-rc.5` (1.4.x was validated on DSH `0.3.0-rc.4`). The 1.6.0 client additions were exercised on a real DSH Web `0.4.0-alpha.1` instance (tinted smart text at original brightness, ANSI output, all three brightness positions and persistence across reload). The new 1.6.0 features have not yet been re-accepted on a real DSH Desktop `0.3.0-rc.5` window. Multi-terminal visibility also relies on `[data-sidebar-terminal]` bodies, dockkit's active markers `[data-dockkit-pane-active]` / `[data-dockkit-float-active]`, hidden-related attributes (`hidden`, `aria-hidden`, `inert`, `data-sidebar-right-open`), and the right panel's `transitionend` / `transitioncancel` events. These are undocumented host DOM conventions; if a future DSH changes them, the selectors may need updating and regression.
- All visible terminals (up to two horizontally docked split panes plus any number of floating terminals) share one current backdrop, one backdrop library, and one set of beautification/playback settings; you cannot choose a different backdrop per pane. Backdrop and library changes sync immediately between visible terminals in the same DSH window; live updates are not guaranteed across different windows or browser tabs, which read the current backdrop stored on the Host when they remount or regain focus.
- Collapsing the right sidebar hides only docked panes; floating terminals that stay visible keep rendering a backdrop and still count as available terminals. A terminal tab with no xterm body (such as the `missingTerminal` empty-state placeholder) gets no backdrop and is not counted as available.
- **Pause ambience / Play ambience** is in-memory session state shared by the visible terminals in the current window (not written to `localStorage`): newly opened terminals, tab switches, collapsing and expanding again, and turning beautification off and on again inherit it, and switching backdrops keeps the current choice. Refreshing or reopening the page resets it, with the initial state following the OS reduced-motion preference. Different windows or browser tabs keep independent state. The beautification switch is persisted and shared across terminals.
- UI copy is available in Chinese and English; DSH's other built-in UI languages (ja, es, fr, de, ru, pt) fall back to English instead of showing raw message keys.
- The backdrop library is a full-viewport `role="dialog" aria-modal="true"` dialog: it focuses the close button on open, closes on `Esc`, and returns focus on close to an invoking control that still exists or the terminal input otherwise. It does not implement its own complete Tab-loop focus trap, so keyboard Tab can move outside the dialog. DSH's native Settings continues to use the host's own modal focus management.
- DSH Desktop's `dsh-app://app` forwarding, Host routes, slots, terminal DOM, localStorage, and data directory were checked against 0.3.0-rc.5, and the desktop runtime confirmed the plugin loaded and enabled, its plugin page showing 1.5.0 running, and its two prefix routes registered with authentication (anonymous requests return 401 and an unknown path returns 404). However, authenticated media/API responses from the desktop session have not been measured, and XHR uploads (with progress) over the custom protocol and video Range streaming have not yet been exercised end-to-end in a real desktop window (the forwarding implementation preserves request bodies, Range, and streaming responses), and Desktop FFmpeg download/media processing has not been spot-checked in that environment either. Automated tests mainly cover Host routes, media processing, and client contracts/behavior; after an upgrade, regression in a real browser and desktop window across the scopes above is still recommended.
- **Adaptive text contrast, wallpaper palette and brightness tuning are experimental enhancements.** Hue extraction and row tinting rely on xterm's DOM renderer (`.xterm-rows > div`), the `.xterm-decoration-top` selection marker, and DSH's cursor CSS variables; these are undocumented host internals that a DSH or xterm upgrade may change. Tone is averaged over the whole row rectangle, not sampled per glyph, so mixed-brightness or sharply graded artwork can leave some characters with lower local contrast. Subtle reversals must persist for 500 ms as the leading candidate; sharper changes switch immediately.
- **ANSI colours on bright artwork remain a tradeoff.** The plugin keeps xterm's ANSI / truecolor foreground colours and adds contrasting outlines around coloured glyphs; xterm's `minimumContrastRatio` is computed against the terminal theme, not against the sampled wallpaper. The default **Original brightness** filter and scrim keep coloured output crisp; at brighter slider settings bright green, yellow, blue, cyan, magenta and white can look washed out over pale artwork and 4.5:1 is not guaranteed. The palette only replaces the preferred cursor fill, leaving DSH's per-cell foreground/background values for the blink-off phase; a solid tinted cursor on a bright ANSI background may still be less distinct than DSH's per-cell fallback colour.
- `cover` at every width can crop more of extreme portrait or very wide source media in unusually narrow panes; this is the deliberate tradeoff for keeping the original full-bleed appearance.
- Original audio and GIF animation are not retained. Exotic or corrupt files may be rejected with an explanatory error.
- One-click download currently supports Windows x64 only; other platforms need manual installation and path selection. Downloads depend on network and gyan.dev availability; checksum, archive, or install failures return errors and preserve previously working tools.

## Architecture and key files

- **Host plugin** (`index.js`): injects `webServer`, creates one media-tools manager per plugin lifetime sharing the library's data directory, owns `/terminal-ambience/api` (library, upload, select, delete, plus tool status, install, select, and clear routes) and `/terminal-ambience/media` (manifest, active video/poster, library posters), with GET/HEAD/Range support and structured error codes. The same Host routes serve both Web and Desktop (Desktop forwards root-relative requests via `dsh-app://app` together with the desktop session credential).
- **Media tools domain** (`media-tools.js`, new in 1.4.0): resolves tools (environment → chosen → discovered → managed → unavailable); validates, persists, and clears user selections; implements the optional Windows x64 managed download (pinned build, SHA-256, staged extraction, atomic publication, cleanup on failure); does not import browser code.
- **Media domain** (`media-library.js`): closure-based store, atomic `library.json`, serialized mutations, streaming upload validation, FFmpeg transcoding, staged atomic commits, and read-only built-in fallback. It takes the shared tools manager and keeps explicit tool-path overrides for tests.
- **Client plugin** (`client.js`): `shell.overlay` uses a MutationObserver on hidden-related attributes and right-panel transition listeners to track every genuinely visible `[data-sidebar-terminal]` that contains a `.xterm`, and mounts one `AmbienceSurface` per visible terminal for rendering and playback; `settings.section` contributes the control panel and media-tools area. Terminals sync backdrop/library changes through a module-level payload bus and inherit pause/play through a window-level shared playback preference; Settings controls visible terminals through lightweight command events and aggregates status from the visible terminals that are actually playing (including a partial-pane playback message). The library modal uses the `--dsh-frame-overlay-top` / `--dsh-frame-chrome-top` safe-area variables for the desktop title bar and adds missing-tools guidance and upload gating. Everything calls only the same-origin JSON API and never downloads or executes third-party binaries in the client.

  1.6.0 adds a small in-client colour pipeline to that surface: `AmbienceSurface` samples the current poster or video frame on a 48×64 offscreen Canvas, applies the brightness preference's displayed-luminance model, chooses a light or dark tone for each row, and writes xterm row CSS properties plus a contrasting outline. The palette derives stable primary and accent hues from a hue histogram of the whole poster; brightness drives the classic filter/scrim through `--dsh-ta-scrim-opacity` and `--dsh-ta-media-brightness`. The three preferences are kept separately in `localStorage` and add no Host route, network request, or dependency.

**Key package files**: `index.js`, `media-tools.js`, `media-library.js`, `client.js`, `cordis.patch.yml`, `locale/`, `icon.svg`, `assets/ambience.mp4`, `assets/poster.webp`, plus project documentation including the README, CHANGELOG, NOTICE, and LICENSE. No `ffmpeg.exe`, `ffprobe.exe`, or FFmpeg archive is included.

More design notes live in source comments and this README. See [CHANGELOG.md](CHANGELOG.md) for release notes.

## Development and tests

```powershell
git clone https://github.com/tkochj/dsh-terminal-beautify.git
cd dsh-terminal-beautify
npm run check
npm test
npm pack --pack-destination .\release
```

`npm run check` syntax-checks the four runtime files: `index.js`, `client.js`, `media-library.js`, and `media-tools.js`. The suite uses Node's built-in `node:test` and has no npm dependencies. The existing 1.4.0 suite extends the original 31 tests (host route/cache/Range/security checks, image mode, a real HTTP upload-select-delete loop, real FFmpeg media processing, client contracts, and client behavior/state mapping) with backend and client tests for the media tools (lookup order and sources; chosen-path validation, save, replace, clear, and retaining the previous valid choice on invalid input; successful downloads and checksum/archive/extraction failures with cleanup and preservation of previous tools; tool routes and status contract; Settings/library states, guidance, blocking uploads while unavailable or downloading, and immediate recovery after success), for **63 tests** in total (Host 8, image mode 1, API 6, media library 6, media tools 18, client contracts 12, client behavior 12), all passing. Tool tests need no external network and use a mock download provider; tests that exercise real FFmpeg media processing or real HTTP uploads run subject to environment prerequisites (explicitly skipped when no usable FFmpeg is found) and use only isolated temporary data directories, never touching your real backdrop library.

1.5.0 adds multi-terminal and desktop-compatibility regression tests covering: the client factory requiring only host-provided `react` / `react-dom`; `isVisibleTerminalTarget` filtering `missingTerminal` placeholders, disconnected nodes, unlaid-out nodes, and `visibility:hidden` ancestors, plus its `checkVisibility` / computed-style fallback; `scanTargets` document order and tolerance of a missing `document`; `chooseAmbienceTarget` precedence (focused terminal → active dockkit pane → first visible); the backdrop/library payload bus relaying only to other surfaces, ignoring empty payloads, and unsubscribing cleanly; coalesced rescans on collapsed-sidebar attribute changes, `transitionend` / `transitioncancel` listeners, and cleanup; the window-level pause/play preference (tri-state, notifying only on real changes, inherited by later surfaces); multi-terminal playback/failure/loading/image aggregation, only the active visible surface opening the library from a command, every visible terminal pausing while any pane has the library open, actual playback state and the partial-pane playback message; and the desktop compatibility contract (`web` client platform, same-origin relative routes, `engines.dsh` covering `0.3.0-rc.5` and `0.4.0-alpha.1`, and runtime sources free of hard-coded loopback hosts, renderer-origin lookups, or Electron API usage). New client and desktop contract tests need no external network; the full 1.5.0 suite contains **84 tests**, all passing: Host 8, image mode 1, API 6, media library 6, media tools 18, client contracts 13, client behavior 27, and desktop compatibility 5. `npm test` also runs the four `node --check` syntax checks and `package-check`, which are not counted among the 84 cases. Cases for pure functions (visibility filtering, target selection, the payload bus, shared pause preference, state aggregation, and mapping) execute real assertions; entries for DOM observers / React lifetimes, `transitionend` cleanup, opening only one library, pause/play actions, CSS safe areas, and desktop packaging are source/contract/static assertions and do not execute a real browser or Electron renderer.

1.6.0 adds `test/adaptive.test.mjs` (6 cases) and updates the CSS contract for brightness control and cursor handling: 21 monotonic brightness detents with the original midpoint (display factor .15, scrim 1, media brightness 1), brightest/darkest boundaries, missing/corrupt `localStorage` fallback, detent normalization and custom-event detail, the classic filter/scrim remaining in place, no override of DSH's blink-off cell foreground/background variables, hue extraction and palette foreground/selection roles, light-tinted text at the default brightness flipping to dark-tinted text at the brightest end, and a subtle reversal candidate holding for 500 ms (strong changes immediate, returning to the old tone clearing the candidate). The full 1.6.0 suite contains **90 tests**, all passing: Host 8, image mode 1, API 6, media library 6, media tools 18, client contracts 13, client behavior 27, desktop compatibility 5, and adaptive 6. It is accompanied by four syntax checks and `package-check`. Real DSH Web observations of the three brightness positions, reload persistence, ANSI output and normal cursor are manual checks, not part of the automated suite; blink phases on coloured/inverse cells were not captured frame by frame.

`npm pack` runs `test/package-check.mjs` first. It verifies the public package name and browser module id, Cordis patch, license/repository fields, tarball file list, and the integrity of the bundled Miku video and poster. The publish file list includes no FFmpeg binaries or archives. `release/` and `*.tgz` are intentionally ignored by git; release artifacts are distributed through npm and GitHub Releases.

## License

The source code is MIT-licensed; see [LICENSE](LICENSE). The bundled Miku wallpaper media is not automatically covered by the MIT license. FFmpeg is independent third-party software with its own license and is not covered by this project's MIT license; this package does not distribute its binaries. See [NOTICE.md](NOTICE.md) for provenance, redistribution notes, and FFmpeg download information.
