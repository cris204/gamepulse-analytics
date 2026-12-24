# Metric dictionary

**Metric version:** 1.0.0 · **Implementation:** [`src/lib/metrics/`](../src/lib/metrics/) · **Tests:** `*.test.ts` next to each module

These definitions apply identically to the synthetic demo and to private data. The UI never
recomputes metrics on its own; it only formats the values produced by this layer.

## General rules

- **Null means unavailable or undefined, never zero.** For example, KDA with zero deaths is
  `null` (shown as "Perfect"), not infinity, and a rate with no valid minutes is `null` (shown as "—").
- **Aggregates are ratios of sums**, not averages of per-match ratios. Numerators and
  denominators can therefore be summed across partitions (for example, per champion) to rebuild
  the exact total.
- **Numerator and denominator use the same rows.** If a match is excluded from a denominator,
  its values are excluded from the numerator too.
- **Rounding happens only for display.**
- **Times are UTC.** Date ranges are inclusive at the start and exclusive at the end.

## Eligibility

A match is **eligible** for comparable metrics when:

| Condition           | Reason                                                    |
| ------------------- | --------------------------------------------------------- |
| `isRemake = false`  | Remakes end early and distort every rate.                 |
| `win` is not `null` | An unknown result must not be counted as a win or a loss. |

Excluded matches still appear in match history with a label, and the number of excluded matches
is reported next to the summary.

A match has a **valid duration** when `durationSec > 0`. Matches without a valid duration still
count for match totals, wins and K/D/A, but are left out of per-minute rates and playtime.

## Metrics

| Metric                         | Formula                                                                           | Unit         | Null when              |
| ------------------------------ | --------------------------------------------------------------------------------- | ------------ | ---------------------- |
| Matches                        | count of distinct eligible `matchId`                                              | matches      | never (0 if empty)     |
| Wins / Losses                  | eligible matches with `win = true` / `win = false`                                | matches      | never                  |
| Win rate                       | wins / matches × 100                                                              | %            | matches = 0            |
| KDA                            | (Σ kills + Σ assists) / Σ deaths                                                  | ratio        | Σ deaths = 0           |
| Avg kills / deaths / assists   | Σ value / matches                                                                 | per match    | matches = 0            |
| CS                             | laneMinions + neutralMinions (a missing part counts as 0 if the other exists)     | minions      | both parts missing     |
| CS / min                       | Σ CS / Σ valid minutes                                                            | minions/min  | no valid minutes       |
| Gold / min                     | Σ goldEarned / Σ valid minutes                                                    | gold/min     | no valid minutes       |
| Damage / min                   | Σ damageToChampions / Σ valid minutes                                             | damage/min   | no valid minutes       |
| Playtime                       | Σ durationSec of eligible matches with a valid duration                           | seconds      | never (0 if empty)     |
| Kill participation (per match) | (kills + assists) / teamKills × 100                                               | %            | teamKills unknown or 0 |
| Kill participation (aggregate) | Σ (kills + assists) / Σ teamKills × 100, over eligible matches with teamKills > 0 | %            | no such match          |
| Daily activity                 | eligible matches grouped by UTC start date, zero-filled over the range            | matches/day  | never                  |
| Weekly activity                | daily buckets grouped by week starting Monday (UTC)                               | matches/week | never                  |

"Valid minutes" means `durationSec / 60` summed over eligible matches with a valid duration.

**Rolling win rate and KDA** cover the last N eligible matches in scope (N = 10 by default), ordered
by start time and then match ID. KDA is a ratio of sums over the window. Only full windows are
reported.

**Streaks** count consecutive equal results in the same order. Remakes are skipped. An unknown result
ends the streak, because it may or may not have continued.

**Role and match length** groups use the same formulas as the overview. Groups with fewer than 5
games are marked as a low sample. These comparisons describe past matches; they do not show causes.

Activity covers only the days in the dataset. Days outside it are unavailable and are never reported
as zero. An active day has at least one eligible match.

Gold is virtual in-game currency. It is not revenue and is unrelated to real-world purchases.
Playtime is the sum of match durations, not time spent logged in or waiting in queue.

## Worked examples

These examples are covered by unit tests.

| Case                         | Input                                           | Result                                         |
| ---------------------------- | ----------------------------------------------- | ---------------------------------------------- |
| Win rate                     | 3 wins in 5 matches                             | 60%                                            |
| KDA                          | 10 kills, 15 assists, 5 deaths                  | 5.0                                            |
| Zero deaths                  | 5 kills, 3 assists, 0 deaths                    | `null` → "Perfect"                             |
| CS / min                     | 600 CS over 100 valid minutes                   | 6.0                                            |
| Missing duration             | 600 CS / 100 min, plus a match with no duration | 6.0 (the second match is left out of the rate) |
| Empty input                  | no matches                                      | 0 matches, every rate `null`                   |
| Aggregate kill participation | 100% (5/5) and 25% (5/20)                       | 40%, not the 62.5% average                     |

## Versioning

Any change to a formula, eligibility rule or unit increments the metric version. The version is
recorded in the dataset manifest (`metricVersion`) and shown in the dashboard footer.
