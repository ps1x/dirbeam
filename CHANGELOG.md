# Changelog

All notable changes to DirBeam are documented here. This project follows [Semantic Versioning](https://semver.org/).

## [0.1.2] - 2026-08-25

### Fixed

- Restored clean Node.js 18 development installs by pinning the compatible Tailwind toolchain.
- Replaced the ZIP dependency chain with `yazl` to remove Node 20-only transitive packages.

## [0.1.1] - 2026-08-25

### Changed

- Updated the streaming ZIP stack to remove a deprecated transitive dependency from clean installs.

## [0.1.0] - 2026-08-25

### Added

- Zero-configuration LAN file browser with terminal QR code.
- Responsive list and grid interfaces for desktop and mobile browsers.
- Streaming uploads, byte-range downloads, and on-the-fly ZIP archives.
- File creation, editing, copying, moving, renaming, and bulk deletion.
- CodeMirror editor with dynamically loaded language support.
- Image, audio, video, Markdown, and PDF viewers.
- Read-only mode, Basic Auth, PIN sessions, rate limiting, and path isolation.
- Browser history routing, native back navigation, themes, sorting, and search.
