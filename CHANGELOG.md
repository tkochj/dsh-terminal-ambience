# Changelog

All notable public changes to 终端美化 (`dsh-terminal-beautify`, formerly `dsh-terminal-ambience`) are recorded here. The format follows Keep a Changelog and the project uses SemVer.

## [1.6.0] - 2026-12-26

### Added

- **Adaptive text contrast (experimental, default on with beautification).** Default terminal text now chooses a light or dark wallpaper-tinted tone for each visible xterm row from the brightness actually shown behind that row, and adds a subtle contrasting outline. ANSI / truecolor foreground colours are not rewritten. The preference is stored under `dsh-terminal-ambience:adaptive-text` (`'on'` / `'off'`; missing or corrupt falls back to on). Turning it off removes all adaptive styles and the wallpaper returns to its original midpoint brightness.
- **Wallpaper palette (experimental, default on while adaptive text is on).** The whole poster is analysed once into a stable primary hue and a secondary accent instead of chasing every video frame. The primary tints default text and cursor fill; the accent tints selected-text highlights with a dedicated dark foreground for readable selections. The palette requires Beautification and Adaptive text contrast, and its switch is disabled with an explicit reason when a dependency is off. Preference key: `dsh-terminal-ambience:wallpaper-palette`.
- **Adjustable wallpaper brightness.** Settings → Terminal beautification now contains a native range slider with 21 detents (`0–100`, step 5) and bilingual labels. The midpoint, **Original brightness** (`50`), reproduces the classic 1.5.0 look: its filter, scrim, top hairline and vignette remain in place. Lower values darken the media further; higher values progressively open the scrim toward the filtered artwork. Tone, palette and selection colours are recalculated for the chosen displayed luminance while dragging. The choice is stored in `dsh-terminal-ambience:wallpaper-brightness` and survives a reload. The slider is disabled with an explicit “turn on Beautification / Adaptive text contrast first” reason when unavailable.
- Complete English and Chinese copy for the three new controls, including accessible slider `aria-label` / `aria-valuetext`, endpoint labels and disabled-reason text. The locale metadata descriptions now mention the new capabilities.

### Changed

- **The original 1.5.0 brightness remains the default.** Adaptive text does not strip the base `saturate(1.08) contrast(1.03)` / brightness filter, hide the multi-layer scrim, remove the top hairline or drop the inset vignette. The brightness preference drives the scrim opacity and an additional media-brightness multiplier only when the user moves away from the original midpoint. The adaptive sampler scales raw wallpaper luminance by the same displayed-luminance model, so dark tinted glyphs are never chosen for the classic dark backdrop.
- Palette colouring of the terminal cursor is limited to the preferred cursor fill. DSH continues to own `--terminal-cursor-cell-foreground` / `--terminal-cursor-cell-background`, preserving per-cell ANSI, inverse-video and blink-off colours. The setting descriptions now say that adaptive text follows the brightness actually shown rather than claiming an unfiltered, unobscured wallpaper.
- Default Miku wallpaper at **Original brightness** uses light icy-cyan tinted text, a cyan cursor fill and pink selection highlights derived from the poster; dragging to brighter settles on dark teal-tinted text. The monospace family, ANSI colours, multi-terminal sharing, Host routes and data directory remain unchanged.
- Package version `1.6.0`; the public READMEs, CHANGELOG and locale metadata describe the three new capabilities and their storage keys.

### Fixed

- Subtle adaptive-tone reversals now wait for the new tone to remain the leading candidate for 500 ms, timed from when it first appeared instead of from the previous colour switch. Returning to the old tone or falling below the noise floor clears the pending candidate; sharp changes still switch immediately.
- Changing wallpaper brightness now rebuilds the adaptive sampler with that brightness, so row tones and palette roles follow the visible backdrop live rather than keeping the previous level's decision.
- The adaptive cursor styling no longer forces the blink-off cell foreground or background to transparent/global defaults; coloured and inverse-video cells keep their host-rendered colours in that phase.

### Compatibility

- Validation for the new 1.6.0 client features: DSH Web `0.4.0-alpha.1` in a real running GUI. The original-brightness smart text, darker/midpoint/brighter slider positions, persistence across a page reload, ANSI foreground/background output and an ordinary blinking block cursor were observed live. DSH Desktop `0.3.0-rc.5` was not re-accepted end-to-end for the new controls in this release; the 1.5.0 Desktop validation and previous limitations remain as recorded below.
- Host routes, media library, media tools, FFmpeg provisioning, package assets, `engines.dsh` and the export map are unchanged. The internal `/terminal-ambience/*` identifiers, data directory, manual FFmpeg paths and existing beautify preference carry over. The three new preferences are local to the renderer origin's `localStorage`; Web and Desktop origins remain separate.
- Automated coverage grows to **90 passing tests** (Host 8, image mode 1, API 6, media library 6, media tools 18, client contracts 13, client behavior 27, desktop compatibility 5, adaptive 6), plus four syntax checks and `package-check`. The new adaptive/brightness suite covers pure colour and brightness math, persistence fallback, CSS invariants, palette roles and the 500 ms candidate timer. The live GUI observations are manual evidence, not an automated browser test.
- Known limits: the adaptive features remain experimental and depend on xterm's DOM row structure, the `xterm-decoration-top` selection marker and DSH cursor CSS variables. Row tone is chosen from the entire row rectangle rather than per glyph, so strongly mixed or graded art can leave local contrast lower. ANSI colours stay intentionally unchanged and are not re-optimised against the wallpaper; brighter slider positions can make bright green, yellow, blue, cyan, magenta or white output look washed out over pale art. The original midpoint keeps the crisp 1.5.0 dark-backdrop appearance. Tinted preferred cursor fill does not replicate DSH's per-cell 3:1 fallback on very bright ANSI backgrounds. See the README compatibility notes for details.

## [1.5.0] - 2026-12-25

### Added

- Multi-terminal support for the right sidebar: every genuinely visible terminal (`section[data-sidebar-terminal]` containing an `.xterm`) now gets its own backdrop surface, so multiple terminal tabs, up to two horizontally docked split panes, floating terminals, and terminals opened automatically by an Agent's terminal tool can show the same backdrop at once.
- A cross-surface payload bus: switching, uploading, or deleting a backdrop in one visible terminal immediately applies the returned manifest and library to the other visible terminals in the same DSH window, without a refresh, focus change, or remount.
- A window-wide pause/play choice kept in shared session memory: newly opened or remounted terminals inherit it, and switching backdrops keeps the current choice. Settings reports actual playback across visible terminals, including a paused state and a partial-pane playing message.
- DSH Desktop 0.3.0-rc.5 support using the same `web`-platform client and root-relative `/terminal-ambience/*` endpoints through the `dsh-app://app` same-origin protocol, which forwards requests to the local Host with the desktop session credential and streaming/Range support.
- Desktop title-bar safe areas in the backdrop-library modal via `--dsh-frame-overlay-top` and `--dsh-frame-chrome-top`.
- English fallback for DSH's `ja`, `es`, `fr`, `de`, `ru`, and `pt` locale codes, alongside the complete Chinese and English dictionaries.
- Bilingual README sections for Web and Desktop installation, upgrade, and migration. On Desktop the Plugins page of the desktop app is used, because the `desktop` profile is managed exclusively by the Electron application and cannot be targeted with `dsh plugin --profile desktop`.

### Changed

- Terminal visibility detection now uses `Element.checkVisibility` with a computed-style fallback (`display`, `visibility`, `content-visibility`) instead of `getClientRects()` alone, so right-sidebar collapse and other hidden states are respected.
- Terminal target tracking observes `hidden`, `aria-hidden`, `inert`, and `data-sidebar-right-open` attribute changes, and rescans after the right panel's `transitionend` / `transitioncancel` events.
- Opening the library from Settings targets only the active visible terminal (the pane containing keyboard focus, else the dockkit `data-dockkit-pane-active` / `data-dockkit-float-active` pane, else the first visible one), so split view opens one shared dialog instead of one per surface.
- While any visible terminal has the backdrop library open, every visible video backdrop pauses; previously only the surface holding the modal paused.
- A visible terminal must contain an `.xterm` element; `missingTerminal` empty-state placeholders no longer mount a backdrop or count as available terminals.
- Package version `1.5.0`; public READMEs, package description, and locale descriptions now cover DSH Web/Desktop and multi-terminal behaviour. The old package name, `dsh.client.platform: "web"`, `engines.dsh: ">=0.3.0-rc.4"`, `exports`, `files`, and `scripts` are unchanged.

### Fixed

- A collapsed right sidebar no longer leaves hidden docked terminals mounted as backdrop surfaces or counted as ready in Settings; floating terminals that remain visible keep their backdrop.
- Opening the library in a multi-terminal layout no longer stacks overlapping dialogs or competing Escape handlers, and a hidden terminal can no longer open the library.
- A backdrop changed in one terminal no longer leaves other visible terminals on the old backdrop until the next focus or visibility change.
- Pause/play no longer resets to playing when a surface remounts (tab switch, layout change, sidebar collapse and expand) or when a new terminal opens; changing, uploading, or deleting a backdrop no longer resets the pause/play choice.
- The Settings playback description no longer claims playback from intent alone; it reflects the visible terminals that are actually playing and distinguishes a partially playing layout.
- A terminal tab in the `missingTerminal` empty state no longer receives a backdrop layer.
- DSH interface locales other than Chinese and English no longer display raw message keys; they fall back to English.

### Compatibility

- Validation range for this release: DSH Web `0.4.0-alpha.1` and DSH Desktop `0.3.0-rc.5`; both render with the `web` client platform. `engines.dsh` remains `>=0.3.0-rc.4`; other DSH versions were not individually revalidated for 1.5.0.
- Internal `/terminal-ambience/*` endpoints, `DSH_TERMINAL_AMBIENCE_*` environment variables, the `terminal-ambience` data directory, and the `dsh-terminal-ambience:beautify` localStorage key keep their existing identifiers. Backdrops, manual FFmpeg paths (`tools.json`), managed FFmpeg, and the beautification preference carry over when upgrading from 1.4.x or migrating from `dsh-terminal-ambience` in place.
- Host routes, the media library, media tools, FFmpeg provisioning, the package file list, and the export map are unchanged in this release; no FFmpeg binaries are bundled.
- Known limits: all visible terminals share one backdrop, one library, and one beautification/playback setting (no per-pane backdrops); live sync applies within one DSH window, not across separate windows or browser tabs; pause/play is window-level session memory and resets on page reload; multi-terminal visibility and active-pane targeting rely on DSH's undocumented dockkit DOM conventions and may need updating after a DSH upgrade.
- Desktop caveat: Host routes, slots, terminal DOM, the `dsh-app://app` forwarding path, localStorage, and data-directory retention were checked against 0.3.0-rc.5; the desktop runtime confirmed the plugin as loaded and enabled, its plugin page accessible, and its two prefix routes registered (anonymous requests return 401 and an unknown path returns 404). XHR upload progress and video Range streaming over the custom protocol, and Desktop FFmpeg provisioning/media processing, have not yet been exercised end-to-end in a real desktop window; automated tests mainly cover Host routes, media processing, and client contracts/behavior.

## [1.4.1] - 2026-12-25

### Changed

- Renamed the plugin from Miku Terminal Ambience to 终端美化 (Terminal beautification). The Chinese and English plugin titles, descriptions, Settings entry, README titles, and package metadata now use the new name.
- Renamed the npm package and GitHub repository from `dsh-terminal-ambience` to `dsh-terminal-beautify`. The Cordis package name, browser module-loader id, generated tarball names, and documented install commands follow the new package name.
- Renamed the package for new installations. `dsh-terminal-ambience` is deprecated in favour of `dsh-terminal-beautify`; existing installations must remove the old plugin before installing the renamed package.
- Kept compatibility with existing local data: internal `/terminal-ambience/*` routes, `DSH_TERMINAL_AMBIENCE_*` environment variables, the `terminal-ambience` data directory, and the `dsh-terminal-ambience:beautify` browser preference key are unchanged. Previously uploaded backdrops and the beautification preference therefore remain available after switching packages.

### Unchanged

- No functional behaviour, media-processing pipeline, permission, or FFmpeg provisioning logic changed in this release. The built-in default remains the bundled Miku moving wallpaper, and the core package still contains no FFmpeg binaries.

## [1.4.0] - 2026-12-25

### Added

- Optional on-demand media tools for adding new backdrops. The bundled default Miku wallpaper, playback controls, beautification, and switching among existing backdrops still need no FFmpeg.
- A Windows x64 one-click provider: after an explicit user action, it downloads the pinned FFmpeg 9.0.2 essentials build from gyan.dev (ZIP about 109.5 MiB, 114,768,076 bytes), verifies a hard-coded SHA-256 before extraction, and installs only `ffmpeg.exe` and `ffprobe.exe` under `<dataDir>/tools/ffmpeg/...`.
- Manual installed-path selection: the UI accepts `ffmpeg.exe` or its `bin` directory, validates `ffmpeg.exe` and `ffprobe.exe` (sibling by default), persists the resolved choice in `<dataDir>/tools.json`, and allows replacing or clearing it. Invalid replacements do not overwrite a previously valid choice; clearing restores automatic resolution. Other platforms, which do not receive the built-in provider, can install FFmpeg manually and choose its path.
- A media-tools area in Settings → Terminal ambience showing availability, source (environment, chosen, discovered, managed, or unavailable), and resolved `ffmpeg.exe` / `ffprobe.exe` paths, with one-click download where supported, manual path save, and clear actions.
- Inline setup guidance in the backdrop library when media tools are missing: an explanation that only new uploads need FFmpeg, one-click download where supported, manual-install guidance (`ffmpeg.exe` and `ffprobe.exe` in one directory or on `PATH`, `DSH_TERMINAL_AMBIENCE_FFMPEG`, and an ffmpeg.org link), and an installed-path form.

### Changed

- Media-tool resolution order is now `DSH_TERMINAL_AMBIENCE_FFMPEG` environment override → saved manual path → automatic discovery (Windows convenience directory `E:\ffmpeg`, then `PATH`) → verified managed install → unavailable. An environment override wins over a saved choice without discarding it.
- Settings and backdrop-library UI now include media-tools status, guidance, and localized errors in both English and Chinese. The library disables the add-video/picture control and drag-and-drop of new files while tools are unavailable or an install is running, and enables uploading immediately after a successful install or path save without reopening the page.
- Uploads use the shared media-tools manager; explicit `ffmpegPath` / `ffprobePath` overrides remain supported for existing tests.
- Public bilingual READMEs, this changelog, and NOTICE were updated for 1.4.0. The browser calls only authenticated same-origin JSON routes; download, validation, and extraction stay on the Host.

### Security

- No FFmpeg binaries or archives are included in the npm package, Git repository, or plugin installation directory, and none are added to `PATH`. Managed tools live only under the DSH data directory.
- The built-in provider runs only after the user clicks download, fetches a pinned version over HTTPS, verifies the hard-coded SHA-256 before extraction, extracts only the required `ffmpeg.exe` and `ffprobe.exe` into a staging directory, and atomically publishes the verified install. Only one install runs at a time; cleanup runs on failure and previously working tools are preserved.
- Tool validation runs a bounded `-version` probe with argv directly and never invokes a user-selected path through a shell string. Failed validation does not persist an invalid replacement.

### Unchanged

- The first-run default remains the bundled Miku moving wallpaper.
- The core package stays lightweight (about 1.7 MB), with no bundled FFmpeg binaries; playback, beautification, and switching existing backdrops do not require FFmpeg.
- Private local backdrop library behavior: one-click switching, two-step delete, built-in artwork protection, and persistence in the DSH data directory. The beautification preference stays in browser `localStorage`.

## [1.3.0] - 2026-12-25

### Added

- Public GitHub and npm distribution as `dsh-terminal-ambience`, with MIT-licensed source, release notes, and a publish manifest.

### Changed

- **Atmosphere controls now live in Settings → Terminal ambience**: pause/play moving backdrops, open the backdrop library, and toggle beautification. The floating terminal toolbar and its reserved footer space are removed.
- The backdrop library opens from Settings as a full-viewport body-level dialog and returns focus after closing.
- Settings shows live availability for each control, with disabled states that explain why an action is unavailable.
- Backdrops keep the original full-bleed `cover` appearance at every pane width; the former narrow-pane `contain` letterbox, blur fill, and pane measuring code were removed.

### Unchanged

- The first-run default remains the bundled Miku (初音未来) moving wallpaper.
- Private local backdrop library: click-or-drop uploads, one-click switching, two-step delete, and built-in artwork protection.
- Backdrop library persistence stays on the DSH host; beautification preference stays in browser `localStorage`.

## Earlier internal versions

Versions 1.1.0 and 1.2.0 were local-only iterations and were never published to npm. Their assets and local library data are compatible with 1.3.0.
