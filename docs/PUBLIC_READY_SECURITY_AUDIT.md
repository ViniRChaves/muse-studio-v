# PUBLIC READY — Security & privacy audit (sec.28)

Date: 2026-12-01. Scope: repository (branch `public-ready`), website
(gh-pages) and the CI packaging inputs. Method: gitleaks over the full git
history and the working tree, targeted pattern scans, and the repository's
own secret-scan CI (green on every push).

## Results

| Check | Result |
|---|---|
| gitleaks, working tree | **No leaks found** |
| gitleaks, full history (83 commits) | 3 findings — all **planted fake fixtures** in test files (`src/tests/n4.js`, `src/tests/f4.js`, plus an old `dist/` copy of n4.js in history): fake keys the secret-detection tests use to prove the scanner works. No real credential. |
| Pattern scan of the source tree (OpenAI/GitHub key shapes, private-key headers, AWS key ids) | No matches outside the fixtures above |
| Website (gh-pages) pattern + personal-data scan | Clean — no keys, no personal email, no machine paths |
| CI secret-scan workflow | Green on the 6.2.0 commit |
| GitHub Secret Scanning + Push Protection | Enabled since FOUNDATION (see `docs/PRIVACY_AUDIT_2026-12-01.md`) |

## Notes

- The packaged application includes the test suite (`src/tests/**`), so the
  fake fixture keys ship inside the app package as inert test data. They are
  not credentials and cannot authenticate anywhere; the export-time secret
  scan treats real user content, not these fixtures.
- All commits use the `users.noreply.github.com` identity; no personal email
  exists in the public-ready history (verified in the FOUNDATION audit and
  re-checked by the pattern scan above).
- Release artifacts are built by GitHub Actions from the audited tree and
  published with SHA-256 checksums; an SBOM (SPDX, generated from the app
  lockfile) accompanies the 6.2.0 release.
