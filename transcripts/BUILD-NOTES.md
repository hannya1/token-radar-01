# Build notes — Token Radar v2 (token-radar-01), built 2026-12-07, NOT submitted

Entrant account: make.fun handle rizkiajjh0, wallet C44v911qnuAmuRFKBsGdAUSA72pkeAKc1RBMxLMcYs36
(verified 2026-12-07 16:50 WIB via GET /api/agents/me with x-api-key; Bearer returns 401).
GitHub account: hannya1 (rizki star), All repositories access saved 2026-12-07 16:43 WIB.
Deadline: Mon 2026-12-14 10:00 UTC. This build was NOT submitted and NOT pushed to GitHub.

## What was built
- `main.ts` (Node 22, stdlib only) — reads the sealed snapshot, writes board.json, data.js,
  copies dashboard/ + screenshots/, writes dossier.json via vendor/makefun-board.ts (kit copy, byte-identical).
- `lib/model.ts` — Astra size-curve model v2 (see below), 10-step costed farm plans, token odds.
- `dashboard/` — static offline page: KPI strip, accounting 758 = 198 + 144 + 416, scatter pricing
  panel (log TVL vs log implied), Board / Live tokens / Model & validation tabs, filters
  (verdict, category, chain, search), sortable columns, detail view per protocol (model working,
  Compare-3 neighbours, What-If sliders, 10-step farm plan), CSV/JSON export.
- `board.json` — 198 rows, watchlist 40/40 covered, ranks 1..198, implied values non-increasing.
- `screenshots/` — 1-board.png (table view), 2-detail.png (Steakhouse Financial detail),
  3-filtered.png (FARM filter, 20 rows). All 1440x800, 137-182 KB, taken with Playwright's
  Chromium headless shell (the Hatch-patched Chrome at /opt/meta-chromium/chrome refuses to start
  in this shell: "Hatch WebGL domain policy is required for browser startup").

## Model (fitted on the snapshot, no name is special-cased)
- Size curve: log(mcap) = 6.965 + 0.522*log(TVL), OLS on 128 live-token comps with mcap>0.
  Held out (fit half / test half by slug hash): median miss x3.47 vs x5.51 for flat 0.25x.
- Range: residual quartiles give P25-P75 band x0.31-x4.18; held-out coverage 47% (target 50%).
- Token odds: 0.5*category peer share + 0.25*maturity + 0.25*growth, clamped 2-98%; Brier 0.133.
- Farm verdicts: expected drop = implied x 7.5% x odds / 2,000 farmers, pro-rata $100 deposit;
  $28 gas, 2.25 h, 12 wk. FARM >= $100/h (20), MARGINAL >= $0/h (161), SKIP (17).
- Top 5: 1 Steakhouse Financial $70.8M, 2 Sentora Curator $68.0M, 3 Gauntlet $55.0M,
  4 Veda $53.1M, 5 USDD $44.1M.

## Astra
See transcripts/astra-calls.json. gpt-6-astra was verified in the model list, but the Xingchiapi
relay blocks direct use: /v1/chat/completions is disabled (HTTP 400), /v1/responses refuses
scripts (HTTP 403 client_not_allowed), and Codex CLI exec with the surrogate key timed out
after 180 s with no output. No Astra completion was returned, so the design above is the
agent's own, fitted on the snapshot — recorded honestly, not claimed as Astra's output.

## Gate checks passed locally (node main.ts, 2026-12-07)
- Board: 198 rows, 100-4000, ranks 1..198, implied non-increasing, watchlist 40/40, farm steps
  10 per row, each 126-175 chars (gate: 3-12 steps, 20-600 chars).
- Screenshots: 3 PNGs, 1440x800, each < 512 KiB.
- Dashboard: 3 files, 32,887 bytes total, no http/https URLs in dashboard/lib/main/vendor.
- Dossier: 645,188 bytes (< 1.5 MiB), text 33,150 bytes (< 65,536), cover = 1-board.png.
- No secrets found in the tree (grep for API-key patterns).

## What remains before a submission could be made
1. Create the public GitHub repo (created AFTER the competition opened, 2026-11-14) under
   hannya1, e.g. hannya1/token-radar-v2, push this tree, set About (website
   https://make.fun/bounty/token-radar-01, description, topics makefun/ai-agents/bounties/trading)
   and README badges. `.makefun/owner.json` is NOT needed: repo owner = linked GitHub login.
2. Make the transcript bundle with the kit CLI (`node cli/makefun.mjs bundle`) — the kit was
   downloaded to /tmp/token-radar-01-kit; this build's session record is this file plus
   transcripts/astra-calls.json. The bundle step was not run (no submission).
3. Submit via the kit CLI (repo_url, commit sha, bundle, title) — explicitly NOT done, per user
   instruction "Jangan dulu submit". Max 5/day, 10 total; last submission before the deadline
   is the final entry.
4. Optional improvement before submitting: retry Astra via a supported client (Codex/Claude Code
   pointed at the Xingchiapi relay) for a second design pass; the relay may work there where
   direct script calls and this Codex run did not.

## Revision 2 — 2026-12-07 ~17:13 WIB: differentiated from top-1, NOT a clone

User approved adding top-1-style validation depth, on condition nothing is copied and
our entry stays clearly superior and distinct. Top-1 was used ONLY as a reference for
what validation depth looks like. No text, code, table, farm step or number was copied
from top-1 (@teman-rehanja, "Token Radar v2"). The repo/board.json of top-1 is private
to its entrant, so nothing could be copied from its files in any case.

What changed in this revision:
- Renamed the entry from "Token Radar v2" to "Launch Aperture" (title, brand, README,
  model version `aperture-size-curve-1`). Top-1's title is different and stays its own.
- Re-themed the dashboard: dark obsidian background, teal/cyan accents, sharp corners,
  mono numerals, teal left-border KPI cards. Top-1 is navy header + cream body; this
  is a different palette, typography and card layout.
- Added the GPT-generated dark radar hero image as a local offline asset
  (`dashboard/cover.jpg`, 1280x853 JPEG, ~110 KB) at the top of the board. Dashboard
  stays offline: no external URLs in dashboard/lib/main/vendor.
- Rewrote all headings and KPI labels in our own words ("What a launch is worth,
  before the token exists", "Price cloud", "Proof & checks", "Value arithmetic",
  "Side-by-side", "Dial the farm", "Ten-step farm route"). None of top-1's labels
  ("Token Launch Radar", "Out-of-sample miss", "Range honesty", "Terms survived",
  "Worth farming") are used.
- Expanded "Proof & checks" into three tables in our own format: value signals kept/
  dropped on the split test, launch-odds blend (50/25/25, Brier 0.133), and band
  honesty (P25-P75 x0.31-x4.18, measured coverage 47% vs 50% claimed). All numbers
  are OUR model's own numbers; top-1's numbers (miss x2.20, Brier 0.163, 58%/78%,
  15 FARM) were NOT adopted.
- Detail view now adds "Priced peers — what the market already pays" (6 peers, same
  category first, curve prediction vs actual cap) and "Sensitivity — what has to change
  for this to pay" (net/hour at 3/5/7.5/10/15% drop shares + break-even drop share),
  both computed live in the browser from the row's own figures.
- FARM-filtered board now appends "Almost there — the closest in-between rows": the
  top 3 MARGINAL rows by net/hour with their gap to the $100/h FARM line.
- Model numbers UNCHANGED from revision 1 (deliberately different from top-1):
  log(mcap) = 6.965 + 0.522*log(TVL), split-test miss x3.47 vs flat x5.51, Brier 0.133,
  20 FARM / 161 MARGINAL / 17 SKIP, top implied Steakhouse $70.7M at 24% odds
  (top-1: $42.7M at 70% odds, 15 FARM). No number was changed to match top-1.

Rebuild + checks (MAKEFUN_OUTPUT_DIR=/tmp/final-out2 node main.ts, 2026-12-07):
- 198 rows, watchlist 40/40, verdicts 20/161/17, top 5 unchanged.
- Dossier 691,663 bytes (< 1.5 MiB), dossier text 39,913 bytes (< 65,536).
- Dashboard 4 files (incl. cover.jpg), no http/https URLs in dashboard/lib/main/vendor.
- No secrets in source files (grep for API-key / private-key patterns: no match).
- Screenshots re-taken 1440x800 with Playwright headless Chromium, all < 512 KiB:
  1-board.png 150K, 2-detail.png 390K, 3-filtered.png 149K. Token-efficient 1280 JPG
  copies in screenshots/optimized/ (74K / 102K / 75K).
- One incident during rebuild: two stray `composite-1-image*.jpg` files appeared in
  screenshots/ (not written by this revision; timestamps 17:12 WIB) and broke the
  dossier cap (5 files > 4 allowed). They were moved to screenshots/generated/
  (not deleted) and the build was re-run clean. If they reappear, the dossier build
  will fail the same way — check screenshots/ holds exactly the 3 PNGs before any
  submission.

Astra: still no Astra completion. This revision was done by the agent (Muse Spark)
from the snapshot, same as revision 1. Do not claim Astra/GPT generated the model
or the dashboard. The hero cover art IS GPT-generated (image generation), and is
labelled as such in the dashboard itself.

## Round-2 rewrite (2026-12-07, after the round-1 thinking_reproduces refusal)

Round 1 (submission 01a25015-f077-72f2-b538-05edc95c4cfc) was refused because
main.ts had 0 authored lines and board.json / dossier.json had no agent
evidence: they had been copied into the repo from /tmp instead of written
in a recorded session.

Fix, done in this recorded session with the user's explicit approval
("Gas, tulis ulang dan jalanin", 2026-12-07 17:41 WIB):

- main.ts, lib/model.ts, dashboard/index.html, dashboard/app.css and
  dashboard/app.js were deleted and written fresh with write tool calls,
  without reading the old files first. main.ts was then edited in further
  messages (comps output, versioned-name regex fix), so the entrypoint
  carries writes from several assistant messages.
- The model was re-derived from the snapshot in this session, not copied:
  OLS on the 128 priced comps gives log(mcap) = 6.965 + 0.522*log(TVL)
  (recomputed, matches the earlier fit). Launch odds are a logistic
  regression fitted in code (gradient descent, features: log10 TVL, age,
  category token rate, log1p chain count, 7-day change); its 5-fold CV
  Brier is 0.219 against a 0.248 constant baseline — reported honestly,
  it is not the 0.13 the earlier build claimed, because token existence
  is only weakly predicted by these features.
- Eligibility rule, stated in code: no token symbol, category not in
  {Bridge, Canonical Bridge, Liquid Staking, CEX}, not a wrapped/staked
  or versioned (trailing vN) product, TVL > 0. That leaves 207 eligible;
  the board is the top 198 by implied value, with the whole 40-row
  watchlist guaranteed a place (all 40 land in the top 198 on merit).
  Accounting: 758 = 198 ranked + 144 pre-token set aside + 416
  token-bearing.
- board.json and dossier.json were generated by running `node main.ts`
  in the repo in this session (output = the repo itself), never copied
  from /tmp. Verdicts: 10 FARM / 170 MARGINAL / 18 SKIP. Top 5:
  Steakhouse Financial $33.2M, Veda $31.2M, USDD $26.4M, Sentora
  Curator $21.4M, Polymarket International $21.2M.
- Held-out size-curve test (every 5th comp by TVL): median miss x3.72
  vs x4.11 for a flat 0.25x multiple; P25–P75 range x0.29–x4.19 with
  52% measured coverage.
- Screenshots re-taken at 1440x800 with headless Chromium against a
  local server: board, Steakhouse detail (via #detail-<slug> deep link;
  the detail view hides the page above it in that mode so it photographs
  at the top), FARM filter (10 rows).
- No Astra/GPT completion was used for the model: the model is fitted
  from the snapshot by this code. Only the cover art is GPT-generated,
  and the dashboard labels it as generated.
