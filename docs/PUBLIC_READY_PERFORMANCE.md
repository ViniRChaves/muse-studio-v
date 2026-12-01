# PUBLIC READY — Performance measurements (sec.27)

Measured 2026-12-01 on the author's machine (WSL2 Ubuntu 24.04, Node
22.14.0) against the real product code. These are development-environment
micro-measurements of the core libraries — not GUI startup times, which are
measured on the installed Windows build separately.

| Measurement | Result |
|---|---|
| Full automated suite (48 files) | 19.8 s wall, all green |
| Load of 6 core modules (platform, doctor, updates, providers, checkpoints, skills) | 6 ms |
| Checkpoint create — 50 files, ~10 KB total | 10 ms |
| Checkpoint verify — 50 files (SHA-256) | 1 ms |
| Checkpoint diff — 50 files, 1 changed | 2 ms |
| Hash-verified checkpoint file read | 1 ms |

Deep-test additions in this phase: `tests/pr1.js` (platform adapter + CRLF
regressions), `tests/pr2.js` (doctor, updates, checkpoint readFile/diff),
`tests/pr3.js` (provider registry) and `tests/pr4.js` (release/packaging/CI
contract — canonical artifact names, required-CI matrix, no
continue-on-error, package metadata).
