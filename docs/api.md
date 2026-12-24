# GamePulse API

Read-only JSON endpoints served by Next.js Route Handlers. The public demo serves only
deterministic synthetic data.

## Conventions

- Success: `{ "data": ..., "meta": { ... } }`.
- Error: `{ "error": { "code": "...", "message": "...", "issues": [{ "param": "...", "message": "..." }] } }`.
  Messages are generic and never echo request input.
- Status codes: `200` OK, `400` invalid or unknown query parameter, `404` entity not found,
  `503` data source unavailable, `500` unexpected error.
- Repeated parameters use the first value (`?page=2&page=3` is page 2).
- Caching: demo responses send `Cache-Control: public, max-age=300`; any non-demo data sends
  `private, no-store`; errors send `no-store`.

## GET /api/matches

Paginated match history of the configured account, remakes included.

| Param        | Values                                         | Default |
| ------------ | ---------------------------------------------- | ------- |
| `page`       | integer >= 1                                   | `1`     |
| `pageSize`   | integer 1–100                                  | `20`    |
| `sort`       | `date`, `kda`                                  | `date`  |
| `dir`        | `asc`, `desc`                                  | `desc`  |
| `queue`      | numeric queue ID                               | all     |
| `result`     | `win`, `loss` (both exclude remakes)           | all     |
| `role`       | `TOP`, `JUNGLE`, `MIDDLE`, `BOTTOM`, `UTILITY` | all     |
| `championId` | numeric champion ID                            | all     |
| `from`       | `YYYY-MM-DD`, first day included (UTC)         | none    |
| `to`         | `YYYY-MM-DD`, last day included (UTC)          | none    |

Sorting by `kda` places Perfect (zero deaths) above every numeric KDA and matches without a
comparable result (remakes) last in both directions. Ties are broken by most recent first, then
match ID, so pagination is stable. A page past the end returns `data: []` with the real `total`.

`from` and `to` are calendar days in UTC, matched against the match start time; both ends are
inclusive (`?from=2026-12-01&to=2026-12-01` is that single day) and either may be omitted. Only
the exact `YYYY-MM-DD` form of a real date is accepted, and `from` after `to` is a `400` reported
on `to`; an inverted range is never swapped silently.

`meta` contains `page`, `pageSize`, `total` (matches passing the filters in the whole dataset),
`totalPages`, `query` (the validated query with defaults applied) and `dataset` (mode, provenance,
schema/metric versions and freshness).

Example: `GET /api/matches?queue=420&result=win&sort=kda&pageSize=5`

```json
{
  "data": [
    {
      "matchId": "DEMO_0014",
      "championName": "Thresh",
      "kills": 5,
      "deaths": 0,
      "assists": 9,
      "...": "..."
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 5,
    "total": 10,
    "totalPages": 2,
    "query": {
      "page": 1,
      "pageSize": 5,
      "sort": "kda",
      "dir": "desc",
      "queue": 420,
      "result": "win"
    },
    "dataset": { "mode": "demo", "provenance": "synthetic", "...": "..." }
  }
}
```

Example error: `GET /api/matches?page=0`

```json
{
  "error": {
    "code": "invalid_query",
    "message": "One or more query parameters are invalid.",
    "issues": [{ "param": "page", "message": "Too small: expected number to be >=1" }]
  }
}
```

## GET /api/matches/[matchId]

One match of the configured account with its per-match metrics. Takes no query parameters (any
parameter is a `400`). An ID that is malformed (only letters, digits and `_`, up to 64 characters)
or absent from the dataset returns `404 not_found`; the ID is never echoed.

`data` contains `match` (the same row as in `/api/matches`), `metrics` (`eligible`, `kda`, `cs`,
`csPerMin`, `goldPerMin`, `damagePerMin`, `killParticipation` in percent; `null` means
unavailable, never zero) and `availability` (`scoreboard`, `timeline`). The demo dataset holds only
the owner's row per match, so both availability flags are `false`: no other participants or
timeline frames are invented. `meta` contains `dataset`.

Example: `GET /api/matches/DEMO_0014`

```json
{
  "data": {
    "match": { "matchId": "DEMO_0014", "championName": "Thresh", "deaths": 0, "...": "..." },
    "metrics": {
      "eligible": true,
      "kda": null,
      "killParticipation": 51.85185185185185,
      "...": "..."
    },
    "availability": { "scoreboard": false, "timeline": false }
  },
  "meta": { "dataset": { "mode": "demo", "provenance": "synthetic", "...": "..." } }
}
```

## GET /api/champions

Per-champion stats over the matches that pass the filters. Same rules as the overview: remakes
are excluded from games, win rate and KDA; rates are ratios of sums.

| Param   | Values                                         | Default |
| ------- | ---------------------------------------------- | ------- |
| `queue` | numeric queue ID                               | all     |
| `role`  | `TOP`, `JUNGLE`, `MIDDLE`, `BOTTOM`, `UTILITY` | all     |

Any other parameter (including `result`, `championId` and `page`) is rejected with `400`.

`data` is ordered by eligible games (most first), ties by name. Each item has `championId`,
`championName`, `metrics` (games as `matches`, `wins`, `winRate` in percent, `kda` — `null` for a
Perfect KDA or no games —, per-minute rates, totals) and `lowSample` (`true` below `meta.minGames`
eligible games). `meta` contains `matchesInScope` (matches passing the filters, remakes included),
`minGames`, `query` and `dataset`.

Example: `GET /api/champions?queue=420&role=MIDDLE`

```json
{
  "data": [
    {
      "championId": 103,
      "championName": "Ahri",
      "metrics": { "matches": 6, "wins": 4, "winRate": 66.66666666666666, "...": "..." },
      "lowSample": false
    },
    { "championName": "Lux", "...": "..." }
  ],
  "meta": {
    "matchesInScope": 9,
    "minGames": 5,
    "query": { "queue": 420, "role": "MIDDLE" },
    "dataset": { "mode": "demo", "provenance": "synthetic", "...": "..." }
  }
}
```

Example error: `GET /api/champions?result=win`

```json
{
  "error": {
    "code": "invalid_query",
    "message": "The query contains unknown parameters.",
    "issues": [{ "param": "(unknown)", "message": "Allowed parameters: queue, role." }]
  }
}
```

## GET /api/activity

Games and playtime per UTC day or week. Remakes and unknown results are excluded.

| Param   | Values                                | Default |
| ------- | ------------------------------------- | ------- |
| `by`    | `day`, `week` (weeks start on Monday) | `day`   |
| `queue` | numeric queue ID                      | all     |
| `from`  | `YYYY-MM-DD`, first day included      | none    |
| `to`    | `YYYY-MM-DD`, last day included       | none    |

`from` and `to` follow the same rules as in `GET /api/matches`.

`data.buckets` lists every period in the range, oldest first, with `date` (the day, or the Monday
of the week), `matches`, `wins`, `losses` and `playtimeSec`; a period without games is an explicit
zero. The first and last week can be partial. `data.summary` has `matches`, `playtimeSec`, `days`,
`activeDays` and `busiestDay` (always a day, the earliest one on a tie, `null` without matches).

Days outside the dataset are unavailable, not zero. `meta.range` is the part of the request that
the dataset covers, or `null` (with no buckets) when they do not overlap; `meta.datasetRange` is
everything it covers. `meta` also has `matchesWithoutDuration` (counted as games but missing from
playtime), `timezone`, `query` and `dataset`.

Example: `GET /api/activity?by=week&queue=420`

## GET /api/performance

Rolling trend, streaks, and results by role and match length. Remakes and unknown results are
excluded from every metric.

| Param    | Values                           | Default |
| -------- | -------------------------------- | ------- |
| `window` | `5`, `10`, `20` matches          | `10`    |
| `queue`  | numeric queue ID                 | all     |
| `from`   | `YYYY-MM-DD`, first day included | none    |
| `to`     | `YYYY-MM-DD`, last day included  | none    |

Filters apply first, so windows and streaks run over consecutive matches in scope.

`data` contains:

- `overall`: the overview metrics for the matches in scope.
- `trend`: one point per eligible match, oldest first, with `matchNumber`, `matchId`, `startedAt`
  and `window` (`winRate` in percent and `kda`, `null` when the window has no deaths). `window` is
  `null` until a full window exists.
- `streaks`: `current` (`result`, `length`, or `null`), `longestWin` and `longestLoss`.
- `roles` and `durations`: groups with `key`, `metrics` and `lowSample` (below `meta.minGames`).
  Role `UNKNOWN` holds matches without a lane role. Duration keys are `short` (under 25 minutes),
  `medium` (25 to under 35), `long` (35 or more) and `unknown`. Empty groups are left out.

`meta` contains `minGames`, `query` and `dataset`.

Example: `GET /api/performance?window=20&queue=420`
