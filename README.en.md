**English** | [中文](README.md)

# Terminal beautification

Terminal beautification for DeepSeek Harness (DSH), with a bundled **Miku · Seaside** moving wallpaper on a fresh install, a private, self-service video and picture backdrop library, in-Settings controls, and optional on-demand FFmpeg setup for adding new media.

`dsh-terminal-beautify@1.4.1` · DSH Web · ~1.7 MB core package with no bundled FFmpeg · MIT for code (see [LICENSE](LICENSE) and [NOTICE](NOTICE.md))

## Highlights

- **Miku by default.** `assets/ambience.mp4` and `assets/poster.webp` ship inside the package, so the right-side terminal has the original Miku wallpaper on first open without FFmpeg, uploads, or any extra setup.
- **The original full-bleed look at every pane width.** The backdrop always uses `object-fit: cover`; there is no narrow-pane letterbox band, blur pad, or floating toolbar.
- **Controls in Settings → Terminal beautification.** Toggle beautification, pause/play the moving backdrop, open the backdrop library, and inspect or prepare FFmpeg media tools from one native-looking settings page. The terminal itself has no overlay buttons.
- **Private backdrop library.** Click or drop videos and pictures (multi-select supported), see upload/processing progress, switch with one click, delete with a two-step confirmation, and keep the built-in Miku entry protected. When FFmpeg is missing, the library shows inline setup guidance; new uploads are blocked until tools are ready, and work again without reopening after a successful install or path selection.
- **On-demand FFmpeg, never bundled.** FFmpeg is needed only when adding new media. The bundled Miku wallpaper, pause/play, beautification, and switching among existing backdrops work without it. Windows x64 offers a one-click download that verifies and installs a pinned FFmpeg 9.0.2 essentials build; you can also point to an installed `ffmpeg.exe` or its directory. FFmpeg is independent third-party software with its own license, not covered by this project's MIT license.
- **Local-first storage.** Uploads, the chosen tools path, and on-demand FFmpeg downloads stay in the local DSH data directory. They are never added to the plugin installation directory, npm package, or Git repository.
- **Accessible and localized.** Chinese and English copy; existing settings controls keep native button/switch semantics, visible keyboard focus, and explicit disabled reasons; media-tools status, errors, and busy states have bilingual copy; `prefers-reduced-motion` is supported.

## Requirements

| Item | Requirement |
| --- | --- |
| DSH | Web profile; tested with DSH `0.3.0-rc.4` (`engines.dsh: >=0.3.0-rc.4`) |
| Node.js | 22+ for the host half |
| Browser | A modern browser with container query support for the Web UI |
| `ffmpeg.exe` / `ffprobe.exe` | **Optional; required only to add new media.** Playing the bundled Miku wallpaper, pause/play, toggling beautification, and switching existing backdrops need no FFmpeg. Windows x64 supports one-click download; other platforms can install manually and choose a path. |
| Platform | Fully exercised on Windows. The built-in one-click provider supports Windows x64 only. The code uses cross-platform Node APIs; other platforms can install FFmpeg manually and choose a path, but have not been individually validated on hardware. |
| Package size | About 1.7 MB for the core npm package, with no FFmpeg binaries or archives included. |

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

### From npm (recommended)

```powershell
dsh plugin --profile web add dsh-terminal-beautify
```

Confirm that **dsh-terminal-beautify** is enabled in the Plugins page, then refresh or restart `dsh web` if needed. Replace `web` with your profile name for other profiles; the visible backdrop layer exists only in Web profiles.

> This installs npm's `latest` tag. Pin it with `dsh-terminal-beautify@1.4.1` if desired.

### From GitHub source

```powershell
git clone https://github.com/tkochj/dsh-terminal-beautify.git
dsh plugin --profile web add link:E:\path\to\dsh-terminal-beautify
```

You can also paste the repository URL or local checkout path into the install source on the DSH **Plugins** page. Restart or refresh after source changes so the new client takes effect.

### From a release tarball

GitHub Releases and `npm pack` provide `dsh-terminal-beautify-1.4.1.tgz`. Install it from DSH's plugin manager, or run:

```powershell
dsh plugin --profile web add E:\downloads\dsh-terminal-beautify-1.4.1.tgz
```

### Migrating from the old package

The old package `dsh-terminal-ambience` is deprecated and no longer receives updates. Remove the old plugin from DSH's Plugins page first, then install `dsh-terminal-beautify` using the steps above; do not keep both plugins enabled. Previously uploaded backdrops, the chosen FFmpeg path, and the beautification preference remain in their existing local storage locations, so switching packages needs no re-import or reconfiguration.

## First run

1. Open the right-hand sidebar terminal in DSH Web. It should show the bundled **Miku · Seaside** moving wallpaper; no FFmpeg is needed.
2. Open **Settings** from the lower-left sidebar and choose **Terminal beautification** (终端美化 in Chinese) to see the existing beautification, moving backdrop, and ambience backdrop controls plus the new media-tools area.
3. To switch backdrops, choose **Backdrops**: Settings closes and the backdrop library opens. Pick **Add video / picture**, drop files onto the panel, or click another card. If FFmpeg is not ready yet, the library shows setup guidance inline.

## Settings → Terminal beautification

The existing controls remain, with a new media-tools area:

- **Beautification** is a `role="switch"` that starts on. Turning it off removes the backdrop layer and all ambience styles, restoring the host's plain terminal. The preference lives in this browser origin's `localStorage` under `dsh-terminal-ambience:beautify` (`'on'` or `'off'`).
- **Moving backdrop** is available only when beautification is on, a visible right-side terminal is mounted, and the active backdrop is a playable video. The button toggles between **Pause ambience** and **Play ambience**. A still picture, a loading/failed video, or a missing terminal disables it with an explanatory message.
- **Ambience backdrop** exposes **Change backdrop**. It closes Settings first, then opens the backdrop library as a full-viewport modal above the terminal. It is disabled with an explanation if beautification is off or no terminal is visible.
- **Media tools (1.4.0)** shows whether FFmpeg is available, its current source, and the resolved `ffmpeg.exe` / `ffprobe.exe` paths. On Windows x64 it can start the one-click download. You can also paste an installed `ffmpeg.exe` path or its `bin` directory and save it, or clear the saved manual path to restore automatic detection. Download, save, clear, and failure outcomes are reported in English and Chinese; after success the visible status updates immediately without reopening Settings.

The media-tools area affects only new uploads; the core controls above and their states do not depend on FFmpeg.

Playback controls never send keys to the terminal. When the OS requests reduced motion, the video initially stays on its poster with no preload; choosing Play explicitly loads and starts it. The backdrop pauses while the library is open and resumes after it closes. Closing the library returns focus to the invoking control if it still exists, otherwise to the terminal's input area.

## Backdrop library

- **Inline guidance when tools are missing.** When FFmpeg is not ready, the library panel explains that only adding new media needs it and that the bundled Miku wallpaper remains usable. It offers one-click download when available; manual-install guidance (`ffmpeg.exe` and `ffprobe.exe` in the same directory or on `PATH`, the `DSH_TERMINAL_AMBIENCE_FFMPEG` environment variable, and an [ffmpeg.org](https://ffmpeg.org/download.html) link); and a form to enter and save an installed path. While tools are unavailable or a download/install is running, the **Add video / picture** control and drag-and-drop of new files are both disabled, and no new upload starts. After a download or path save succeeds, status updates immediately and adding media works without reopening the library. On failure, the guidance remains usable and an error is shown.
- Local data only; uploaded videos become silent looping backdrops.
- When tools are ready, choose **Add video / picture** (multi-select supported) or drop files directly onto the library; both share one upload pipeline and display upload/processing progress. The last successful item becomes active automatically.
- Click any card to apply it. The current one shows an **In use** badge.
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

- Data directory: `DSH_TERMINAL_AMBIENCE_DATA_DIR`, otherwise `<DSH_PROFILE_DIR>\terminal-ambience` when a profile directory is available, otherwise `<DSH_HOME or ~\.dsh>\terminal-ambience`.
- `library.json` stores the active selection and custom metadata; `items/<id>/` holds processed `poster.webp` and optional `ambience.mp4`; `uploads/` and `staging/` are temporary working areas.
- The manually chosen FFmpeg paths are stored in `<dataDir>/tools.json`; `ffmpeg.exe` and `ffprobe.exe` from a one-click managed install live under `<dataDir>/tools/ffmpeg/...`. The managed copy exists only in the local DSH data directory: it is never written into the plugin installation directory, Git repository, or npm package, and never added to `PATH`. Download archives and staging content are cleaned up; network access occurs only when the user clicks download.
- Custom media and media tools never enter the plugin installation directory and are not distributed in the npm package or Git repository. Custom media is not removed by uninstalling, reinstalling, or upgrading the plugin. The only bundled media is the read-only built-in Miku artwork; no FFmpeg binaries are included.
- Same-origin endpoints under `/terminal-ambience/api` and `/terminal-ambience/media` inherit DSH WebServer authentication and validate methods, paths, and size limits. The tool status, install, select, and clear endpoints stay within the same `/terminal-ambience/api` authentication scope. Anonymous requests cannot read or modify your library, tool status, or paths.
- No telemetry, remote sync, or third-party media upload. The beautification preference is stored only in browser `localStorage`. On a user-triggered one-click download, the local Host fetches the pinned FFmpeg build URL and verifies it; the browser never downloads or executes that third-party binary directly.

## Compatibility notes

- For continuity with existing installations, the internal `/terminal-ambience/*` endpoints, `DSH_TERMINAL_AMBIENCE_*` environment variables, `terminal-ambience` data directory, and `dsh-terminal-ambience:beautify` browser preference key retain their original identifiers. They are implementation details, not the current npm package or repository name.
- The client portals a backdrop layer inside `section[data-sidebar-terminal]` without modifying xterm's own nodes. The settings page contributes through `settings.section`; the library renders as a body-level fixed modal. These integration points were validated on DSH `0.3.0-rc.4`; revisit them after major DSH upgrades.
- `cover` at every width can crop more of extreme portrait or very wide source media in unusually narrow panes; this is the deliberate tradeoff for keeping the original full-bleed appearance.
- Original audio and GIF animation are not retained. Exotic or corrupt files may be rejected with an explanatory error.
- One-click download currently supports Windows x64 only; other platforms need manual installation and path selection. Downloads depend on network and gyan.dev availability; checksum, archive, or install failures return errors and preserve previously working tools.
- Control state aggregates mounted visible terminal surfaces. The usual layout shows one right-side terminal at a time; if a future DSH layout shows several simultaneously, opening the library from Settings may need explicit active-surface targeting.

## Architecture and key files

- **Host plugin** (`index.js`): injects `webServer`, creates one media-tools manager per plugin lifetime sharing the library's data directory, owns `/terminal-ambience/api` (library, upload, select, delete, plus tool status, install, select, and clear routes) and `/terminal-ambience/media` (manifest, active video/poster, library posters), with GET/HEAD/Range support and structured error codes.
- **Media tools domain** (`media-tools.js`, new in 1.4.0): resolves tools (environment → chosen → discovered → managed → unavailable); validates, persists, and clears user selections; implements the optional Windows x64 managed download (pinned build, SHA-256, staged extraction, atomic publication, cleanup on failure); does not import browser code.
- **Media domain** (`media-library.js`): closure-based store, atomic `library.json`, serialized mutations, streaming upload validation, FFmpeg transcoding, staged atomic commits, and read-only built-in fallback. It takes the shared tools manager and keeps explicit tool-path overrides for tests.
- **Web client plugin** (`client.js`): `shell.overlay` mounts one `AmbienceSurface` per visible terminal for rendering and playback; `settings.section` contributes the control panel and media-tools area; the library adds missing-tools guidance and upload gating. They communicate through a lightweight module-level view store and whitelisted window command events, call only the same-origin JSON API, and never download or execute third-party binaries in the client.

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

`npm run check` syntax-checks the four runtime files: `index.js`, `client.js`, `media-library.js`, and `media-tools.js`. The suite uses Node's built-in `node:test` and has no npm dependencies. On top of the original 31 tests (host route/cache/Range/security checks, image mode, a real HTTP upload-select-delete loop, real FFmpeg media processing, client contracts, and client behavior/state mapping), 1.4.0 adds backend and client tests for the media tools covering: lookup order and sources; chosen-path validation, save, replace, clear, and retaining the previous valid choice on invalid input; successful downloads and checksum/archive/extraction failures with cleanup and preservation of previous tools; tool routes and status contract; and Settings/library states, guidance, blocking uploads while unavailable or downloading, and immediate recovery after success. The full 1.4.0 suite contains **63 tests**, all passing: Host 8, image mode 1, API 6, media library 6, media tools 18, client contracts 12, and client behavior 12. New tool tests need no external network and use a mock download provider. Existing tests that exercise real media processing still call the local FFmpeg and use isolated temporary data directories, never touching your real backdrop library.

`npm pack` runs `test/package-check.mjs` first. It verifies the public package name and browser module id, Cordis patch, license/repository fields, tarball file list, and the integrity of the bundled Miku video and poster. The publish file list includes no FFmpeg binaries or archives. `release/` and `*.tgz` are intentionally ignored by git; release artifacts are distributed through npm and GitHub Releases.

## License

The source code is MIT-licensed; see [LICENSE](LICENSE). The bundled Miku wallpaper media is not automatically covered by the MIT license. FFmpeg is independent third-party software with its own license and is not covered by this project's MIT license; this package does not distribute its binaries. See [NOTICE.md](NOTICE.md) for provenance, redistribution notes, and FFmpeg download information.
