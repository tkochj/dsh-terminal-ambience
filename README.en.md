**English** | [中文](README.md)

# Miku Terminal Ambience · dsh-terminal-ambience

A Miku-themed terminal ambience plugin for DeepSeek Harness (DSH). A fresh install starts with the bundled **Miku · Seaside** moving wallpaper by default, and includes a private, self-service video and picture backdrop library.

`dsh-terminal-ambience@1.3.0` · DSH Web · MIT for code (see [LICENSE](LICENSE) and [NOTICE](NOTICE.md))

## Highlights

- **Miku by default.** `assets/ambience.mp4` and `assets/poster.webp` ship inside the package, so the right-side terminal has the original Miku wallpaper on first open without FFmpeg, uploads, or any extra setup.
- **The original full-bleed look at every pane width.** The backdrop always uses `object-fit: cover`; there is no narrow-pane letterbox band, blur pad, or floating toolbar.
- **Controls in Settings → Terminal ambience.** Toggle beautification, pause/play the moving backdrop, and open the backdrop library from one native-looking settings page. The terminal itself has no overlay buttons.
- **Private backdrop library.** Click or drop videos and pictures (multi-select supported), see upload/processing progress, switch with one click, delete with a two-step confirmation, and keep the built-in Miku entry protected.
- **Local-first storage.** Your uploads stay in the local DSH data directory. They are never added to this repository, the npm package, or any remote service.
- **Accessible and localized.** Chinese and English copy, native switch semantics, visible keyboard focus, explicit disabled reasons, and `prefers-reduced-motion` support.

## Requirements

- DSH Web profile; tested with DSH `0.3.0-rc.4` (`engines.dsh: >=0.3.0-rc.4`).
- Node.js 22+ for the host half.
- A modern browser with container query support for the Web UI.
- **FFmpeg and ffprobe are optional**: they are only required to upload new media. The bundled Miku wallpaper, playback controls, beautification, and switching among existing backdrops work without them.
- Fully exercised on Windows. The code uses cross-platform Node APIs, but other operating systems have not been separately validated.

FFmpeg lookup: `DSH_TERMINAL_AMBIENCE_FFMPEG` (ffprobe is taken from the same directory), then the convenience Windows install location `E:\ffmpeg`, then `PATH`. If no tools are found, the built-in wallpaper still works and only the upload panel explains that FFmpeg is unavailable.

## Install

### From npm (recommended)

```powershell
dsh plugin --profile web add dsh-terminal-ambience
```

Confirm that **dsh-terminal-ambience** is enabled in the Plugins page, then refresh or restart `dsh web` if needed. Replace `web` with your profile name for other profiles; the visible backdrop layer exists only in Web profiles.

> This installs npm's `latest` tag. Pin it with `dsh-terminal-ambience@1.3.0` if desired.

### From GitHub source

```powershell
git clone https://github.com/tkochj/dsh-terminal-ambience.git
dsh plugin --profile web add link:E:\path\to\dsh-terminal-ambience
```

You can also paste the repository URL or local checkout path into the install source on the DSH **Plugins** page.

### From a release tarball

GitHub Releases and `npm pack` provide `dsh-terminal-ambience-1.3.0.tgz`. Install it from DSH's plugin manager, or run:

```powershell
dsh plugin --profile web add E:\downloads\dsh-terminal-ambience-1.3.0.tgz
```

## First run

1. Open the right-hand sidebar terminal in DSH Web. It should show the bundled **Miku · Seaside** moving wallpaper.
2. Open **Settings** from the lower-left sidebar and choose **Terminal ambience** (终端氛围 in Chinese).
3. Use the three rows there, or choose **Backdrops / 更换背景** to open the background library.

## Settings → Terminal ambience

- **Beautification** is a `role="switch"` that starts on. Turning it off removes the backdrop layer and all ambience styles, restoring the host's plain terminal. The preference lives in this browser origin's `localStorage` under `dsh-terminal-ambience:beautify` (`'on'` or `'off'`).
- **Moving backdrop** is available only when beautification is on, a visible right-side terminal is mounted, and the active backdrop is a playable video (or still loading). The button toggles between **Pause ambience** and **Play ambience**. A still picture, a loading/failed video, or a missing terminal disables it with an explanatory message.
- **Ambience backdrop** exposes **Change backdrop**. It closes Settings first, then opens the backdrop library as a full-viewport modal above the terminal. It is disabled with an explanation if beautification is off or no terminal is visible.

Playback controls never send keys to the terminal. When the OS requests reduced motion, the video initially stays on its poster with no preload; choosing Play explicitly loads and starts it. The backdrop pauses while the library is open and resumes after it closes. Closing the library returns focus to the invoking control if it still exists, otherwise to the terminal's input area.

## Backdrop library

- Choose **Add video / picture** or drop files directly onto the library; both use the same upload pipeline and support multiple files. Successful items are applied immediately, with the last successful item becoming active.
- Click any card to apply it. The current one shows an **In use** badge.
- Custom entries can be removed with Delete → Confirm delete. The bundled Miku backdrop is read-only and cannot be deleted.
- Close with `Escape`, the close button, or a click on the dark mask. With a delete confirmation open, `Escape` only cancels that confirmation first.
- The gallery scrolls vertically, uses fewer columns at narrow widths, truncates long names, and announces status through `aria-live`.

## Supported media and processing

- Videos: `mp4 / m4v / mov / webm / mkv / avi / wmv / flv / mpg / mpeg / ts / 3gp`. Each upload is converted to a silent 30 fps H.264 High MP4 with `yuv420p`, 1920×1080, `SAR 1:1`, and faststart. Original audio is not kept.
- Images: `jpg / jpeg / png / webp / bmp / gif / tif / tiff / avif`. Output is a 1920×1080 WebP; GIF and animated WebP contribute only their first frame.
- Sources narrower than 16:9 are fitted to 1080 px height in the center, with a blurred color-matched extension and feathering on each side to fill the 1920×1080 canvas. Display always uses full-bleed `cover`, so narrow terminals crop the sides and keep the original Miku look.
- Default limits: **300 MB per file** and **120 seconds per video**. Override with `DSH_TERMINAL_AMBIENCE_MAX_UPLOAD_MB` (1–2048) and `DSH_TERMINAL_AMBIENCE_MAX_VIDEO_SECONDS` (1–1800).
- Uploads stream to a temporary location, are validated with `ffprobe` and processed by FFmpeg, then commit to the final item directory before becoming active. Failures clean up temporary files and return a structured, localized error.

## Storage and privacy

- Data directory: `DSH_TERMINAL_AMBIENCE_DATA_DIR`, otherwise `<DSH_PROFILE_DIR>\terminal-ambience` when a profile directory is available, otherwise `<DSH_HOME or ~\.dsh>\terminal-ambience`.
- `library.json` stores the active selection and custom metadata; `items/<id>/` holds processed `poster.webp` and optional `ambience.mp4`; `uploads/` and `staging/` are temporary working areas.
- Custom media never enters the plugin installation directory and is not removed by uninstall, reinstall, or plugin upgrades. The package contains only the bundled read-only Miku assets.
- Same-origin endpoints under `/terminal-ambience/api` and `/terminal-ambience/media` inherit DSH WebServer authentication and validate methods, paths, and size limits. Anonymous requests cannot read or modify your library.
- No telemetry, remote sync, or third-party media upload. The beautification preference is stored only in browser `localStorage`.

## Compatibility notes

- The client portals a backdrop layer inside `section[data-sidebar-terminal]` without modifying xterm's own nodes. The settings page contributes through `settings.section`; the library renders as a body-level fixed modal. These integration points were validated on DSH `0.3.0-rc.4`; revisit them after major DSH upgrades.
- `cover` at every width can crop more of extreme portrait or very wide source media in unusually narrow panes; this is the deliberate tradeoff for keeping the original full-bleed appearance.
- Original audio and GIF animation are not retained. Exotic or corrupt files may be rejected with an explanatory error.
- Control state aggregates mounted visible terminal surfaces. The usual layout shows one right-side terminal at a time; if a future DSH layout shows several simultaneously, opening the library from Settings may need explicit active-surface targeting.

## Architecture at a glance

- **Host plugin** (`index.js`): injects `webServer`, owns `/terminal-ambience/api` (library, upload, select, delete) and `/terminal-ambience/media` (manifest, active video/poster, library posters), with GET/HEAD/Range support and structured error codes.
- **Media domain** (`media-library.js`): closure-based store, atomic `library.json`, serialized mutations, streaming upload validation, FFmpeg transcoding, staged atomic commits, and read-only built-in fallback.
- **Web client plugin** (`client.js`): `shell.overlay` mounts one `AmbienceSurface` per visible terminal for rendering and playback; `settings.section` contributes the control panel. They communicate through a lightweight module-level view store and whitelisted window command events rather than sharing a React tree.

See [CHANGELOG.md](CHANGELOG.md) for release notes.

## Development and tests

```powershell
git clone https://github.com/tkochj/dsh-terminal-ambience.git
cd dsh-terminal-ambience
npm run check
npm test
npm pack --pack-destination .\release
```

The suite uses Node's built-in `node:test` and has no npm dependencies. It covers 31 tests: host route/cache/Range/security checks (7), image-mode fallback (1), a real HTTP upload-select-delete loop (1), real FFmpeg media processing (6), client contracts (8), and client behavior/state mapping (8). FFmpeg tests use isolated temporary data directories only and never touch your real backdrop library.

`npm pack` runs `test/package-check.mjs` first. It verifies the public package name and browser module id, Cordis patch, license/repository fields, tarball file list, and the integrity of the bundled Miku video and poster. `release/` and `*.tgz` are intentionally ignored by git; release artifacts are distributed through npm and GitHub Releases.

## License

The source code is MIT-licensed; see [LICENSE](LICENSE). The bundled Miku wallpaper media is not automatically covered by the MIT license; see [NOTICE.md](NOTICE.md) for provenance and redistribution notes.
