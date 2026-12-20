# Tyre Birthday

**Tyre Birthday reads the date code on a tyre's sidewall and tells you the week it was made.**

[![CI](https://github.com/winsznx/tyre-birthday/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/winsznx/tyre-birthday/actions/workflows/ci.yml) [![Licence: MIT](https://img.shields.io/badge/licence-MIT-111111)](LICENSE)

Every tyre carries four digits at the end of a long code on its side: the week it was made, then the year. 2319 is week 23 of 2019. They are moulded black on black and easy to miss. Tyre Birthday finds them in one photo, asks you to confirm them, and works out the tyre's age against FRSC's four-year line.

The model reads. You confirm. Code computes.

Built for Zura Hack: Beta Edition.

## How it works

```mermaid
flowchart LR
  A[Photo, shrunk on the phone] --> B[Reader: a Vercel Function calls Gemini]
  B --> C[Checks on the model's answer]
  C --> D[You confirm the digits]
  D --> E[Decoder, on the phone]
  E --> F[Week, year and age]
```

1. The browser turns the photo upright, shrinks it to 3,000,000 bytes or less and drops its position and device data.
2. One function sends it to Google's Gemini API and gives up after 20 seconds. Google is asked not to store the request.
3. The function checks the answer. Impossible dates, three-digit codes and reads that disagree with the full code lose confidence.
4. You confirm or correct the digits. No age from a photo is shown before that.
5. The decoder follows the date code rule in US regulation [49 CFR 574.5](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-574/section-574.5): week 01 is the year's first full Sunday-to-Saturday week.

## Quick start

You need Node 22.23.4 or later in the 22 line.

```
git clone https://github.com/winsznx/tyre-birthday.git
cd tyre-birthday
npm install
npm test
```

| Command | What it does |
|---|---|
| `npm run dev` | The site on your machine |
| `npm run build` | Static build into `dist/` |
| `npm run preview` | Serves `dist/` |
| `npm run check` | Type checks for the site and the function |
| `npm run lint` | ESLint and Prettier |
| `npm test` | Unit and function tests |
| `npm run test:e2e` | Browser tests in Chromium. Run `npx playwright install chromium-headless-shell` first. |
| `npm run photos:prep -- <originals> <output>` | Cleans and renames photos |
| `npm run eval:gate -- <model> <prompt version>` | Runs the read-rate gate. Needs your own key as `GEMINI_API_KEY_EVAL` in `.env.local`. |
| `npm run eval:street -- <city>` | Runs the thirty-tyre street run with the model the gate chose and writes `evidence/street-run.json` |
| `npm run deploy` | Deploys the folder to production with the Vercel CLI |

## API

`POST /api/read` takes a JPEG of at most 3,000,000 bytes from a page on the same host.

| Status | Answer |
|---|---|
| 200 | `read` with the digits, a confidence and a box; `no_date_code` with the reason; or `not_a_tyre` |
| 400, 403, 405, 413, 415 | The request was empty, from another origin, the wrong method, too large, or not a JPEG |
| 429 | `busy`: too many reads from your address, or the model provider refused |
| 502, 504 | The model failed, or took over 20 seconds |
| 503 | Photo reads are switched off |

Reads are limited to 8 a minute for each address by the Vercel Firewall. It counts per region, so a caller moving between regions can go slightly over.

`GET /api/health` reports the model, the prompt version and the build.

## Project structure

```
api/        the two function entry points
server/     the model call, the answer checks, the request checks
shared/     the decoder and the vehicle card, with no network
src/        the site
scripts/    photo preparation, the read-rate gate and the street run
evidence/   what was measured, and the decisions made from it
tests/      unit, function and browser tests
```

## Not finished

- The read-rate gate has not run yet, so no read rate is published and the site is not live.
- The screens that take a photo and confirm the digits wait for the gate's result. The reader function, the checks, the decoder, the verdict card and the rules that join them are built and tested.
- The first page and the sample photos are not built.
- The street run has not been recorded. `/results` says so.

## Limits

It reads the date, not the tyre's condition. On some fitted tyres the date faces inward and cannot be photographed. Four years is FRSC's line; tyre makers work to five and ten.

## Credits

Astro, React, TypeScript, Zod, Barlow and Barlow Condensed (SIL Open Font License, via Fontsource), Google Gemini API and Gen AI SDK, Vercel and its Firewall SDK, Vitest, Playwright, ESLint, Prettier, sharp, tsx, Vite PWA, GitHub Actions. Code written with Claude Code as coding assistant.

## Contributing

[How to contribute](CONTRIBUTING.md), [code of conduct](CODE_OF_CONDUCT.md), [security](SECURITY.md), [changelog](CHANGELOG.md). MIT licence.
