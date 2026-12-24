# FFmpeg media tools · 1.4.0 implementation contract

This file is the shared interface between the host provisioning layer and the Web client. The plugin core stays lightweight: no FFmpeg binary is bundled in the npm package. Built-in Miku playback never needs these tools; only new media uploads do.

## Module boundaries

- **`media-tools.js` (new)** owns tools discovery, user-selected paths, optional managed download/extraction and persistence under the DSH data directory. It must not import `client.js` or browser APIs.
- **`media-library.js`** keeps its existing media semantics and takes an optional tools manager. Existing tests passing explicit `ffmpegPath`/`ffprobePath` remain supported.
- **`index.js`** creates one manager per plugin lifetime using the same data directory as the library and exposes the routes below.
- **`client.js`** only calls the same-origin JSON routes and renders controls. It never receives executable bytes or downloads third-party URLs for execution itself.

## Resolution order

1. Explicit test override / environment `DSH_TERMINAL_AMBIENCE_FFMPEG` (`source: 'env'`; ffprobe is its sibling, unless explicit override supplies it).
2. User-selected installed path persisted in `<dataDir>/tools.json` (`source: 'chosen'`).
3. Existing automatic discovery: Windows `E:\ffmpeg`, then `PATH` (`source: 'discovered'`).
4. Verified managed install under `<dataDir>/tools/ffmpeg/...` (`source: 'managed'`).
5. Otherwise unavailable: `available:false`, `source:null`, both paths `null`.

A selected path may point to `ffmpeg` / `ffmpeg.exe`, or to the directory containing it. `ffprobe` / `ffprobe.exe` is expected beside it unless separately provided. Validation must reject missing files and non-working executables with structured errors. Never invoke a user path through a shell string; pass argv directly and run only a bounded `-version` probe.

## Status object

Every successful tools endpoint returns `{ "tools": MediaToolsStatus }`.

```json
{
  "available": true,
  "ffmpegPath": "C:\\Users\\me\\.dsh\\terminal-ambience\\tools\\ffmpeg\\9.0.2-win64\\bin\\ffmpeg.exe",
  "ffprobePath": "C:\\...\\ffprobe.exe",
  "source": "managed",
  "chosenPath": null,
  "managedAvailable": true,
  "canInstall": true,
  "platform": "win32",
  "arch": "x64",
  "reason": null,
  "installLabel": "FFmpeg 9.0.2 essentials · Windows x64"
}
```

- `source`: `'env' | 'chosen' | 'discovered' | 'managed' | null`.
- `canInstall`: whether this platform has a built-in verified one-click provider. Initial provider may be Windows x64 only; other platforms return `false` with `reason:'unsupported-platform'` and remain usable through system discovery or a user-selected path.
- `reason`: `null`, `'unsupported-platform'`, or `'download-unavailable'` (why one-click install is unavailable).
- `installLabel`: short human label for the provider, or `null`.
- `chosenPath`: persisted user selection even if a higher-priority env override currently wins; `null` when none saved.
- `managedAvailable`: a verified managed install exists in the data directory.

## HTTP routes (same authentication as existing `/terminal-ambience/api`)

### `GET /terminal-ambience/api/tools`

Returns `200 { tools }`. Never starts a download.

### `POST /terminal-ambience/api/tools/install`

Synchronous one-click install; no JSON body required. Returns `200 { tools }` with `source:'managed'` on success. One install at a time; concurrent call → `409` code `tool-install-busy`. Provider must use HTTPS to a pinned versioned URL, verify a hard-coded SHA-256 before extraction, extract only the required `ffmpeg`/`ffprobe` binaries into a staging directory, then atomically publish under `<dataDir>/tools/ffmpeg/...`. Clean staging/archive in `finally`; preserve any previous working tools on failure. Never bundle these binaries in npm/git.

Errors use the existing `{ error: { code, message } }` envelope: `tool-install-unavailable` (400/501), `tool-download-failed` (502), `tool-checksum-mismatch` (422), `tool-archive-invalid` (422), `tool-install-failed` (500).

### `POST /terminal-ambience/api/tools/select`

JSON `{ "ffmpegPath": "C:\\ffmpeg\\bin\\ffmpeg.exe", "ffprobePath": "optional" }`. Accepts env syntax like surrounding double quotes and a bin directory. Validates both tools, persists the resolved absolute ffmpeg path (plus optional explicit ffprobe path) atomically in `tools.json`, then returns `200 { tools }` with `source:'chosen'` unless an env override currently wins. Replacing a selection is allowed.

Errors: `tool-path-invalid` (400, empty/not string), `tool-not-found` (400/404 missing path), `tool-invalid` (422, version probe failed), `tool-missing-ffprobe` (422). These are validation failures: do not persist an invalid replacement; keep the previous valid selection.

### `DELETE /terminal-ambience/api/tools/select`

Removes the persisted manual selection (idempotent) and returns `200 { tools }` resolved again from env → discovered → managed → none. Managed installation files are not deleted.

## Frontend behavior

- Keep the existing settings page theme and four core ambience controls working. Add a media-tools area where the user sees availability/source and can click one-click download (when `canInstall`), enter/paste an installed ffmpeg path and submit it, or clear a saved manual path.
- In the backdrop library, when tools are unavailable, show an inline setup panel explaining that FFmpeg is only needed for new uploads, offer one-click download when possible, manual-install guidance (`ffmpeg.exe` + `ffprobe.exe` in the same folder or on `PATH`, `DSH_TERMINAL_AMBIENCE_FFMPEG`, link to ffmpeg.org downloads), and the saved installed-path form. Built-in Miku remains usable. Disable new uploads until tools are available (and show pending/busy states).
- After install/select success, update the visible status immediately and enable uploading without reopening the page. After failure, keep the panel usable and show a localized error.
- All copy lives in both `en` and `zh` dictionaries. Settings CSS uses only host `--dsw-*` tokens (no literal palette colors); library CSS keeps its scoped `--ta-*` style.

## Verification requirements

- Backend: unit tests for resolution order, persistence/selection/clear/invalid path, mocked download checksum/archive/extraction failure and success, plus HTTP route tests. Real provider download can be validated separately but tests must not depend on external network.
- Frontend: contract + behavior/static tests for new endpoints/states/locale keys and existing ambience behavior; all existing tests keep passing.

Final 1.4.0 result: 63 tests passing (host 8, image-mode 1, api 6, library 6, media-tools 18, client-contract 12, client-behavior 12). Real default downloader end-to-end succeeded against gyan.dev 9.0.2 (114,768,076 bytes, SHA-256 60f467265b1e312373dbcd92200c2618a74850f98d3d078e94296bb3fa2047ba) in an isolated temporary data directory, followed by a real upload; temporary files were cleaned and the user data directory was not modified by the test.
- Lead integrates, bumps to 1.4.0, updates public docs/changelog, packs, commits, pushes and publishes.
