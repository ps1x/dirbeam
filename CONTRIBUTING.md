# Contributing to DirBeam

Thanks for helping improve DirBeam.

## Development

DirBeam requires Node.js 18 or newer.

```bash
npm ci
npm run build
npm test
```

The browser smoke test uses an installed Google Chrome or Chromium binary when available and skips gracefully otherwise.

## Pull requests

- Keep changes focused and include tests for behavior changes.
- Run `npm run release:check` before submitting.
- Do not weaken root-path isolation, streaming behavior, or read-only enforcement.
- Update `CHANGELOG.md` for user-visible changes.

Please report security issues using the private process in `SECURITY.md`, not a public issue.
