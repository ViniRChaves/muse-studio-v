# Community Launch Report — Muse Studio V

Missions: FINAL GATE (readiness) + COMMUNITY LAUNCH — EXECUTION.
Executed 2026-12-01. Feature freeze in force throughout. This report
records only verified facts and links; announced numbers are never
presented as results.

## 1. Discord — Muse Gadgets (official community)

- **PUBLISHED** 2026-12-01 16:06 -03 in #projects (forum), server
  Muse Gadgets, account iammvi (joined the server this round via the
  official invite linked from gadgets.muse.ai).
- URL: https://discord.com/channels/1550625028041875497/1577400480814993478
- Rules verified BEFORE posting (#community-guide + #projects
  guidelines): member software projects are the channel's purpose;
  AI-built/AI-assisted content is not prohibited; video attachments
  allowed; posting guidelines followed (one post per project, what it
  does, current state, what works / what doesn't, next question; tags
  Software + Working prototype).
- Content: the author's approved EXECUTION text, verbatim, with the
  28-second community clip attached as a playable video. The post also
  asks the SDK team for guidance on the residual terms question.
- No other channels, no DMs, no tags. Post re-verified visible after a
  session drop and re-login; not duplicated.

## 2. Official Meta showcase / Gadget SDK channels

- gadgets.muse.ai was fetched and inspected: the site offers NO
  showcase submission form for software. Its community routes are the
  Discord server (used, above) and the SDK GitHub repository.
- facebookincubator/muse-gadget-sdk accepts issues/PRs about the SDK
  itself; promotional posts do not belong there. Guidance on the
  residual terms doubt (SDK Terms sec.5) is requested inside the
  Discord presentation instead.
- The community hardware library (muse-hardware-lib) is ESP32-only:
  NOT ELIGIBLE for a desktop application.
- Conclusion: there is no official Meta showcase program this project
  can submit to; the official community presentation is the Discord
  post. Status: DONE via Discord; showcase form: NOT ELIGIBLE.

## 3. Product Hunt

- Account verified 2026-12-01: signed in as @vinirchaves (ViRChaves),
  avatar and name set, no bio yet. Account age is NOT displayed
  anywhere on the profile, so the >=1-week rule could not be confirmed
  from the profile; the submission flow itself showed NO eligibility
  warning or block at any step.
- **DRAFT CREATED** (not launched, not scheduled):
  https://www.producthunt.com/products/muse-studio-v?launch=muse-studio-v
  Filled: name, tagline (50/60 chars), website, the approved
  description verbatim, logo 240x240, gallery of 5 real 1270x760
  captures, tags Developer Tools / Open Source / Artificial
  Intelligence (Product Hunt allows only 3 launch tags; Productivity
  was dropped), maker comment saved verbatim with the honest
  limitations (Windows validated, macOS/Linux experimental, Intel
  build pending, unsigned, independent, not a Meta product).
- Optional fields left empty: pricing, video (Product Hunt takes a
  hosted video URL; the trailers are local files), interactive demo.
- Next step is the author's: review the draft and choose the launch
  day (launches start 00:01 PT; scheduling up to 30 days ahead).

## 4. LinkedIn

- Published 2026-12-01 ~07:59 -03 (SHOWCASE mission; NOT duplicated):
  https://www.linkedin.com/feed/update/urn:li:ugcPost:7533484691429990400/
- Metrics read from the author's own analytics 2026-12-01 16:11 -03:
  46 impressions, 11 members reached, 0 reactions, 0 comments,
  0 shares, 0 saves. Recorded as-is.

## 5. X

- SUSPENDED by the author's decision of 2026-12-01 (reaffirmed in the
  EXECUTION brief). Nothing posted. The prepared X text remains
  archived in the press kits only.

## 6. GitHub readiness (sec.10) and baseline (sec.13)

- Discussions: ENABLED today. Topics: 15 set (electron, ide,
  code-editor, monaco-editor, ai-agent, open-source, desktop-app,
  windows, macos, linux, pixel-art, developer-tools, muse,
  gadget-sdk, agentic-workflow). Labels already present.
- Three genuine issues opened as contribution calls:
  #1 Validate the Linux build on a real distribution (help wanted);
  #2 Validate the macOS build on a real Mac (help wanted);
  #3 Intermittent macOS test-suite failure — help identify it
  (bug, help wanted). No artificial engagement of any kind.
- Baseline (GitHub API, 2026-12-01 ~16:05 -03): stars 1, forks 0,
  watchers 0; release downloads raw: v6.2.0 = 15 (several are our own
  verification downloads — stated openly), v6.1.0 = 0, v6.0.0 = 1.

## 7. Opportunity directory (sec.6/7/8) — 33 classified

Full directory with per-channel rules, AI-content restrictions and
status lives in the Launch Center (COMMUNITY-DIRECTORY). Summary:
- READY (prepared, awaiting the author's approval to submit):
  electron/apps PR (official Electron catalog; YAML + icon prepared),
  cszach/awesome-muse PR (entry prepared), ShipWithMuse form
  (community Muse-builds catalog; answers prepared).
- MANUAL ACTION (the community's rules require the author's own
  writing/posting): Show HN (AI text and automated posting banned),
  r/opensource (AI content ban-worthy; Promotional flair), r/electronjs
  (moderator permission first; modmail draft prepared), r/SideProject,
  DEV Community #showdev (authorship + AI disclosure), TabNews
  (Brazilian top fit: its terms explicitly welcome a technical Pitch
  about your own project), DEV PT, He4rt/CollabCode Discords.
- PENDING APPROVAL (identified, not yet prepared): AlternativeTo,
  OpenAlternative, SaaSHub, Uneed, BetaList, Indie Hackers, daily.dev,
  Hashnode, HackerNoon, Console.dev, Changelog tips, SourceForge, DIO.
- NOT ELIGIBLE: gadgets.muse.ai showcase (no mechanism),
  muse-gadget-sdk repo promotion, muse-hardware-lib (hardware only),
  r/programming (not a showcase venue).

## 8. Launch Center (sec.5/12/16)

Created on the author's Desktop: "MUSE STUDIO V — COMMUNITY LAUNCH"
(35 files): START-HERE, local DASHBOARD.html, PUBLICATIONS registry,
PRESS-KIT (trailer, website tour, community clip, real screenshots,
logo, case study, plus the author's new 60-second vertical cut
registered as an asset), COMMUNITY-DIRECTORY (md + statuses),
MANUAL-POSTING (rules + verified-facts sheet + modmail draft),
PRODUCT-HUNT (prep + logo + gallery), SUBMISSIONS-PREPARED,
METRICS baseline, FEEDBACK log (categories per brief), REPORTS.

## 9. Feedback received

None yet at report time (publications are hours old). The feedback
log in the Launch Center is the standing register.

## 10. Open items / pendencies

- Product Hunt: author's review + launch-day choice (draft ready).
- Three prepared submissions await his approval (sec.7 READY list).
- Manual-action communities await his own posts (kits ready).
- macOS Intel CI build still queued (run 46710322663); the
  publish-macos-x64 job attaches assets to v6.2.0 automatically.
- ci-diag2 diagnostic run still queued; delete the branch after it
  completes and read its per-file annotations for the flaky test.
- LinkedIn metrics will grow or not on their own; no automated
  engagement was or will be made in his name.

## Readiness verdict

CONDITIONAL — the official-community presentation is PUBLISHED and
verified, the launch infrastructure (GitHub, directory, press kit,
Product Hunt draft) is complete and honest, and everything that
remains is either the author's own-hand posting (by those
communities' rules), his approval for three prepared submissions,
or external queues (GitHub macOS runners) outside our control.
