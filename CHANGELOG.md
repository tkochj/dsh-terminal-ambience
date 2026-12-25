# Changelog

All notable public changes to 终端美化 (`dsh-terminal-beautify`, formerly `dsh-terminal-ambience`) are recorded here. The format follows Keep a Changelog and the project uses SemVer.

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
