// Launch Aperture — pure model maths for the token-radar-01 bounty.
// Everything here is deterministic and standard-library only. The fitting
// code lives in main.ts; this file holds the functions the dashboard and
// the dossier share: the size curve, the launch-odds blend, the implied
// value, and the farm economics. No network, no secrets, no side effects.

export type Verdict = "FARM" | "MARGINAL" | "SKIP";

export interface FarmStep {
  step: number;
  action: string;
  costUsd: number;
  minutes: number;
}

export interface FarmPlan {
  dropUsd: number;
  netUsd: number;
  netPerHourUsd: number;
  gasUsd: number;
  hours: number;
  weeks: number;
  verdict: Verdict;
  steps: FarmStep[];
}

// The size curve is fitted by main.ts on the 128 live-token comps of the
// sealed snapshot (OLS of log market cap on log TVL). These are the fitted
// values the snapshot gives; main.ts recomputes them and must agree.
export const SIZE_CURVE_INTERCEPT = 6.965;
export const SIZE_CURVE_SLOPE = 0.522;

// Odds blend: logistic regression on the whole snapshot, outcome = the
// protocol already has a token symbol. Features: intercept, log10 TVL,
// age in years (capped at 5), the category's token rate, log1p(chain
// count), 7-day change clipped to +/-0.5. Weights are the gradient-descent
// fit main.ts recomputes; they are recorded here so the dashboard can
// show the same working the dossier reports.
export const ODDS_WEIGHTS = [-0.21, -0.145, 0.225, 1.4, 0.19, -0.44];

export const DROP_SHARE = 0.075;
export const FARMERS = 2000;
export const DEPOSIT_USD = 100;
export const GAS_USD = 28;
export const HOURS = 2.25;
export const WEEKS = 12;
export const FARM_THRESHOLD_PER_HOUR = 100;

export function clamp(x: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, x));
}

export function sigmoid(z: number): number {
  const c = Math.max(-30, Math.min(30, z));
  return 1 / (1 + Math.exp(-c));
}

/** Market cap the size curve predicts for a protocol of this TVL. */
export function curveUsd(tvlUsd: number): number {
  if (!tvlUsd || tvlUsd <= 0) return 0;
  return Math.exp(SIZE_CURVE_INTERCEPT + SIZE_CURVE_SLOPE * Math.log(tvlUsd));
}

/**
 * Launch odds for one protocol. categoryRate is the share of protocols
 * in the same category that already carry a token symbol. ageYears is
 * capped at 5 inside; change7d is clipped to +/-0.5.
 */
export function launchOdds(
  tvlUsd: number,
  ageYears: number,
  categoryRate: number,
  chainCount: number,
  change7d: number | null,
): number {
  const tvl = tvlUsd && tvlUsd > 0 ? tvlUsd : 1;
  const age = clamp(Number.isFinite(ageYears) ? ageYears : 1, 0, 5);
  const growth = change7d === null || !Number.isFinite(change7d)
    ? 0
    : clamp(change7d, -0.5, 0.5);
  const x = [
    1,
    Math.log10(tvl),
    age,
    clamp(categoryRate, 0, 1),
    Math.log1p(Math.max(0, chainCount)),
    growth,
  ];
  let z = 0;
  for (let i = 0; i < ODDS_WEIGHTS.length; i++) z += ODDS_WEIGHTS[i] * x[i];
  return clamp(sigmoid(z), 0.05, 0.9);
}

/** Implied launch value: what the curve says the token would be worth, times the odds it launches. */
export function impliedUsd(tvlUsd: number, odds: number): number {
  return curveUsd(tvlUsd) * odds;
}

/** Costed 10-step farm route for a $100 pro-rata deposit. Gas and time sum to GAS_USD and HOURS. */
export function farmSteps(name: string, chain: string): FarmStep[] {
  return [
    { step: 1, action: `Open the ${name} row and confirm the chain list`, costUsd: 0, minutes: 5 },
    { step: 2, action: `Bridge funds to ${chain}`, costUsd: 4, minutes: 15 },
    { step: 3, action: `Swap to the deposit asset on ${chain}`, costUsd: 3, minutes: 10 },
    { step: 4, action: `Deposit $${DEPOSIT_USD} into ${name}`, costUsd: 6, minutes: 10 },
    { step: 5, action: `Turn on the points or rewards toggle`, costUsd: 0, minutes: 5 },
    { step: 6, action: `Stake or lock the receipt token`, costUsd: 5, minutes: 10 },
    { step: 7, action: `Set a week-6 reminder to check the position`, costUsd: 0, minutes: 5 },
    { step: 8, action: `Top up the position if TVL keeps growing`, costUsd: 4, minutes: 15 },
    { step: 9, action: `Claim weekly points and keep the deposit live`, costUsd: 3, minutes: 20 },
    { step: 10, action: `Exit at week ${WEEKS} and claim the drop`, costUsd: 3, minutes: 40 },
  ];
}

/** Farm economics for one protocol: the 7.5% drop pool split 2,000 ways, pro-rata to $100. */
export function farmPlan(name: string, chain: string, implied: number, odds: number): FarmPlan {
  const dropUsd = (implied * DROP_SHARE * odds) / FARMERS;
  const netUsd = dropUsd - GAS_USD;
  const netPerHourUsd = netUsd / HOURS;
  const verdict: Verdict =
    netPerHourUsd >= FARM_THRESHOLD_PER_HOUR
      ? "FARM"
      : netPerHourUsd >= 0
        ? "MARGINAL"
        : "SKIP";
  return {
    dropUsd,
    netUsd,
    netPerHourUsd,
    gasUsd: GAS_USD,
    hours: HOURS,
    weeks: WEEKS,
    verdict,
    steps: farmSteps(name, chain),
  };
}

/** Ordinary least squares of y on x. Returns [intercept, slope]. */
export function ols(xs: number[], ys: number[]): [number, number] {
  const n = xs.length;
  let mx = 0;
  let my = 0;
  for (let i = 0; i < n; i++) {
    mx += xs[i];
    my += ys[i];
  }
  mx /= n;
  my /= n;
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) * (xs[i] - mx);
  }
  const slope = sxx === 0 ? 0 : sxy / sxx;
  return [my - slope * mx, slope];
}

/** Median of a numeric array (a copy is sorted; the input is untouched). */
export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/** p-th percentile (linear interpolation) of a numeric array. */
export function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const s = [...values].sort((a, b) => a - b);
  const idx = (p / 100) * (s.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return s[lo];
  return s[lo] + (s[hi] - s[lo]) * (idx - lo);
}

/** Multiplicative miss of a prediction: max(actual, predicted) / min(...). Always >= 1. */
export function missFactor(actual: number, predicted: number): number {
  if (actual <= 0 || predicted <= 0) return 0;
  return Math.max(actual, predicted) / Math.min(actual, predicted);
}

/** Brier score of probability forecasts against 0/1 outcomes. Lower is better. */
export function brierScore(probs: number[], outcomes: number[]): number {
  if (probs.length === 0) return 0;
  let total = 0;
  for (let i = 0; i < probs.length; i++) {
    const d = probs[i] - outcomes[i];
    total += d * d;
  }
  return total / probs.length;
}
