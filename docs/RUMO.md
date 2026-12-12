# RUMO

Rumo is a five-step daily chapter game. The player revisits the current illustration and discovered clues before answering the next short logic challenge.

## Development mode

In non-production environments, the API exposes the five stages through the `stage` request field. The client keeps local test progress under `kurio-rumo:<language>`, so the next stage can be tested immediately after completing the current one.

Production rejects the test mode automatically when `NODE_ENV=production`. Each new visitor starts at stage one; progress is kept on the machine, while authenticated progress is persisted with the account. The chapter advances only after the current stage is completed.

## Content

The first chapter lives in `content/rumo/season-01/week-01/`. The server imports the complete JSON, but the API removes `answer` and `explanation` from the public payload. The illustration is one SVG component whose visible layers are selected by `illustration.json`.

## Persistence

Apply `supabase/migrations/0007_rumo.sql` after the existing migrations. It creates weekly scheduling, private challenge payloads, attempts, progress and chapter results. Daily score summaries reuse `game_scores` with `game_key = 'rumo'`.

## Admin

The Admin Rumo tab reads `/admin/api/rumo` and shows the planned weeks plus aggregate attempts, successes, failures and average scores. It does not expose free-text answers or raw private player data.
