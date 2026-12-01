# PLATFORM TEST REPORT — Muse Studio V 6.2.1

Vocabulary (per the mission): BUILT = artifact generated;
INSPECTED = packaged contents verified; AUTOMATED = test suite
run; EXECUTED = the app itself ran; USER-VALIDATED = run by a
real user on the platform.

| Platform | Built | Inspected | Automated | Executed | User-validated |
|---|---|---|---|---|---|
| Windows 10/11 x64 | CI (windows-2022) | Integrity Gate (structural) in CI | Full suite in CI + locally | YES — functional gate in CI; extensive local runs (dev rig + packaged 6.2.0) | YES (author's PC, daily use of 6.2.0; 6.2.1 after install step) |
| macOS arm64 | CI (macos-latest) | Integrity Gate (structural) in CI | Full suite in CI | NO | NO |
| macOS x64 | CI (macos-13) | Integrity Gate (structural) in CI | Full suite in CI | NO | NO |
| Linux x86_64 | CI (ubuntu-latest) | Integrity Gate (structural) in CI | Full suite in CI | NO (GUI not run in the build environment) | NO |

Support levels therefore stay as declared since 6.2.0:
Windows = Supported; macOS and Linux = Experimental. Nothing
in this release upgrades a platform's level: the 6.2.1 changes
were functionally validated on Windows; other platforms get
the structural gate and the suite, which is exactly what the
public texts promise.

Platform-specific risks checked: PTY shells (ConPTY on
Windows, POSIX shells elsewhere), SQLite native binaries per
platform (gate checks for .node binaries in the package),
Monaco worker paths (generated identically on all OSes —
postinstall runs under npm ci on every runner), path
separators in the new model URIs (absolute paths normalised
to forward slashes for URI construction).
