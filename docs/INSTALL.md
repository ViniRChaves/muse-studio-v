# Installing Muse Studio V

Per-platform instructions for the 6.2 Cross-Platform Edition. Support levels
are stated in `docs/PLATFORM_SUPPORT.md` — read them before assuming a
platform is fully validated. All downloads come from the repository's
**Releases** page; verify the published SHA-256 checksum of anything you
download (`sha256sum` on Linux/macOS, `Get-FileHash` in PowerShell).

## Windows 10/11 (x64) — Supported

1. Download `Muse-Studio-V-Windows-Setup.exe` (or the Portable ZIP).
2. Run the installer. The builds are **not code-signed**, so SmartScreen will
   warn: choose "More info" → "Run anyway" only if the checksum matches the
   release page.
3. First launch opens the **Setup Wizard**: platform check, optional Muse
   connection, first project, quick preferences (PT/EN/ES).
4. Data lives in `%APPDATA%\muse-studio`. Updates never delete it.

## macOS — Experimental

1. Download the DMG for your chip: `Muse-Studio-V-macOS-arm64.dmg` (Apple
   Silicon) or `Muse-Studio-V-macOS-x64.dmg` (Intel).
2. Open the DMG and drag the app to Applications. Builds are **unsigned and
   not notarized**: on first launch, right-click the app → Open, and confirm.
3. The test suite passes on macOS in CI, but the app has not yet been run on
   a real Mac by the project, and the Muse integration is not tested there.
   The app works fully without it (Explore Mode).
4. Data lives in `~/Library/Application Support/muse-studio`.

## Linux (x86_64) — Experimental

- **AppImage**: `chmod +x Muse-Studio-V-Linux-x86_64.AppImage` and run it.
- **DEB**: `sudo apt install ./Muse-Studio-V-Linux-amd64.deb`.
- **tar.gz**: extract anywhere and run the `muse-studio-v` binary inside.
- Data lives in `~/.config/muse-studio` (XDG). The Muse integration route
  is experimental on Linux; Explore Mode needs no account.

## The Muse connection (optional, every platform)

Agent features use **your own** Muse account through the official Muse
Gadget SDK: install the official client, pair your account on your machine,
and the Studio's local bridge delivers tasks to it. The Studio never asks
for your password and never handles tokens. Status per platform and the
terms posture are in `docs/PLATFORM_SUPPORT.md` and
`docs/GADGET_SDK_COMPLIANCE.md`. Without pairing, choose **Explore Mode** in
the Setup Wizard — everything local works.

## Uninstall

Remove the app like any other (Windows: Settings → Apps; macOS: delete from
Applications; Linux: remove the package/file). Your data folder (above)
remains until you delete it yourself.
