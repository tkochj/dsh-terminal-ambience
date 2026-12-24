# Notices

## Software license

The source code in this repository is released under the MIT License; see [LICENSE](LICENSE).

## Bundled built-in artwork

The default backdrop is the bundled Miku-themed video `assets/ambience.mp4` and its poster `assets/poster.webp`. These files came from user-provided material and are included so a fresh install has the original Miku wallpaper without any upload or FFmpeg setup. The artwork is **not** covered by the MIT license, and all rights remain with its original rightsholders. The bundled files are provided as-is, without a separate license grant.

Custom videos and pictures you add with the backdrop library stay in your local DSH data directory and are never packaged, uploaded to npm, or committed to this repository.

If you redistribute the package or artwork, make sure you have the necessary permission for the bundled Miku material in your jurisdiction.

## Third-party FFmpeg media tools (not bundled)

This package does not bundle or redistribute FFmpeg. No `ffmpeg.exe`, `ffprobe.exe`, or FFmpeg archive is included in this source repository, npm package, or plugin distribution. The bundled Miku wallpaper, playback controls, beautification, and switching existing backdrops do not need FFmpeg; only adding new media does.

FFmpeg is an independent third-party project with its own license, separate from this project's MIT license. Its builds may also include third-party libraries under their own terms. Nothing in this project grants rights to FFmpeg or its components. If you install or use FFmpeg, whether through the optional downloader or a manual installation, you are responsible for reviewing and complying with the applicable FFmpeg and third-party licenses. See the [FFmpeg project](https://ffmpeg.org/), [FFmpeg license and legal information](https://ffmpeg.org/legal.html), and [FFmpeg downloads](https://ffmpeg.org/download.html).

Version 1.4.0 offers an optional on-demand downloader for Windows x64. Only after the user starts the download does the Host fetch the pinned [FFmpeg 9.0.2 essentials build from gyan.dev](https://www.gyan.dev/ffmpeg/builds/packages/ffmpeg-9.0.2-essentials_build.zip) (ZIP, 114,768,076 bytes; about 109.5 MiB). It verifies the hard-coded SHA-256 before extraction and installs only `ffmpeg.exe` and `ffprobe.exe` under the DSH data directory at `<dataDir>/tools/ffmpeg/...`. It does not write them into this plugin's installation directory, repository, or npm package, and does not add them to `PATH`. That downloaded copy is third-party software governed by its own license, not by this project's MIT license. The [gyan.dev FFmpeg builds page](https://www.gyan.dev/ffmpeg/builds/) is an independent third-party build provider.
