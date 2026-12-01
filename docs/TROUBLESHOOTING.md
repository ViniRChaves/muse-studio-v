# Troubleshooting

Start with the built-in **Connection Doctor** (Diagnostics Center → "Connection
Doctor — executar verificações"): it checks the platform, data folder, disk,
bridge folder and watcher heartbeat, and prints a concrete fix per failure.

## Windows SmartScreen says "Windows protected your PC"

The builds are not code-signed yet. Verify the SHA-256 checksum against the
release page first; only then use "More info" → "Run anyway".

## macOS says the app "cannot be opened" or is from an unidentified developer

The builds are unsigned and not notarized. Right-click the app → Open →
confirm. Verify the checksum before doing this.

## The Muse connection shows as offline

- Windows: the bridge runs through WSL2 — confirm your distro is running and
  the gadget is paired and online in the Muse app.
- Check the bridge folder exists and the watcher's `heartbeat.json` is fresh
  (the Doctor reports its age).
- The application is fully usable without the connection (Explore Mode).

## Skills show no name or description

Skill files saved with CRLF line endings were misparsed before 6.2 — update
to 6.2+, where the parser normalizes line endings (regression-tested).

## Updates

The **Update Center** (Diagnostics Center) checks the latest GitHub release
and links the right package for your platform. Nothing is downloaded or
installed without your action, and updates never delete your data folder.

## Reporting problems

Open an issue on GitHub with your platform, version, the Doctor's output and
the exact steps. Never attach credentials, tokens or private project files.
