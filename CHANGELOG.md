# Changelog

All notable public changes to `dsh-terminal-ambience` are recorded here. The format follows Keep a Changelog and the project uses SemVer.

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
