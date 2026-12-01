# Contributing to Muse Studio V

Thanks for your interest. This is a small, single-maintainer project; contributions are welcome when they keep the bar the codebase sets for itself: **no fake features, no invented metrics, no tests edited to hide failures.**

## Development setup

```sh
git clone https://github.com/ViniRChaves/muse-studio-v.git
cd muse-studio-v/src
npm install
# Monaco 0.45 (MIT) is not committed: fetch and copy the vs folder
npm pack monaco-editor@0.45.0 && tar -xzf monaco-editor-0.45.0.tgz \
  && mkdir -p renderer/vendor/monaco && cp -r package/vs renderer/vendor/monaco/vs
# xterm 5.5 + fit addon (MIT): fetch the official packages and copy the browser builds
npm pack xterm@5.5.0 && tar -xzf xterm-5.5.0.tgz \
  && mkdir -p renderer/vendor/xterm && cp package/lib/xterm.js package/css/xterm.css renderer/vendor/xterm/
npm pack @xterm/addon-fit@0.10.0 && tar -xzf xterm-addon-fit-0.10.0.tgz \
  && cp package/lib/addon-fit.js renderer/vendor/xterm/
npx electron@45 .        # run the app from source
```

Notes:
- `better-sqlite3` 13 is N-API based — the npm prebuild serves both Node and Electron 45. On Windows without Visual Studio, `npm install` may try to compile it and fail; use the prepared prebuilds (the package ships `prebuilds/win32-x64.node`) or install on a machine with the C++ workload.
- The bridge watcher (`bridge/bridge-watcher.js`) is a separate Node process and needs a paired Muse gadget; the app runs fully without it for local features.

## Tests

```sh
cd src && npm test
```

- The suite is a chain of focused files in `src/tests/` (core, Guardian, Time Machine, bridge, privacy, PTY, i18n, contrast measurement, UI contracts). All of them must pass; a failure stops the chain — read the output to the end.
- New behavior needs a behavioral test (executing the module), not only a string contract. The classification of the existing suites is in `docs/FOUNDATION_QUALITY_LAB.md`.
- Real end-to-end flows live in `src/tests/ql/` (CDP-driven, need the app running with `--remote-debugging-port=9225`).
- Never weaken a test to make it pass. If an intentional change alters a contract, update the test and say so in the commit message.
- The suite runs on Linux/WSL and on Windows Node (`tests/run-all.js` sets the `NEXUS_CP_MAX_FILE` default the checkpoint tests rely on). One exception: `tests/f3.js` (bridge watcher + fake musegadget) needs a POSIX environment — on Windows it prints an explicit skip notice and counts no tests; the watcher's production home is the Linux/WSL Gadget SDK environment anyway.

## Code rules

- Persisted identifiers are contracts: never rename or translate stored IDs, setting keys, or automation triggers.
- Renderer prose is pt-BR by source; translations live in `src/renderer/i18n.js` dictionaries keyed by the pt-BR source string.
- Every privileged operation goes through the IPC choke point in `src/main.js` so the Guardian profile applies; register new handlers in `HANDLER_CAPS`.
- No credentials, tokens, personal paths or machine-specific literals in code, tests or docs. The pre-commit hook (`scripts/git-hooks/pre-commit`, gitleaks + privacy tests) must pass.

## Building a distribution

```sh
cd src && node tools/build-dist.js <outDir>   # needs an Electron 45.5.0 runtime and Windows node_modules
```

See the honest build notes in `README.md`. The installer compiles from `installer/InstalarNexus.cs` with the command in `installer/README.md`.

## Pull requests

- One topic per PR, with a clear description of the behavior change and its evidence (test output, measurements). 
- Keep the diff minimal and preserve everything that works; call out anything you could not verify.
