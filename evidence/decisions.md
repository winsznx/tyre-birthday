# Decisions

## Gate zero: real calls before any screen, 20 Dec 2026

| Check | Result |
|---|---|
| Node | 22.24.0 |
| Packages | Every package installs at the release planned; an Astro build passes |
| Gemini call | `interactions.create` with `system_instruction`, `response_format` with a JSON schema, `generation_config.thinking_level`, and `resolution: "high"` on the image |
| Thinking level accepted | `low` on `gemini-3.8-flash`, `minimal` on `gemini-3.5-flash-lite` |
| Tokens for one read | 1,480 in, 70 to 106 out |
| Vercel Function body limit | 4.5 MB in Vercel's docs. Photos are capped at 3,000,000 bytes. To be confirmed with a real request on the first deploy. |
| Vercel rate limiting | Vercel's docs allow it on the Pro plan this project uses, with a 60 second window and the caller's address as the key. To be confirmed on the first deploy. |

### Speed of the two models on the free tier, 09:50 to 09:58 WAT

One sidewall photo from Wikipedia, not one of ours, so this says nothing about the read rate.

| Model | Reads tried | Answered within 20 seconds | Refused as overloaded (503) | Over 20 seconds |
|---|---|---|---|---|
| `gemini-3.5-flash-lite` | 10 | 9, in 1.5 to 2.8 seconds | 1 | 0 |
| `gemini-3.8-flash` | 8 | 0 | 4 | 4: two answered after 32 and 119 seconds, two were cut off at 20 |

A second try at 11:25 WAT: `gemini-3.8-flash` was refused twice and ran past 20 seconds twice.

One further read on each model used a second photo: Flash-Lite answered in 1.2 seconds, 3.8 Flash was refused as overloaded.

### What changed because of these checks

1. Requests are sent with `store: false`. By default Google keeps each request, photo included, for 1 day on the free tier and 55 days on the paid tier.
2. The SDK tries a failed call up to five times by default. The reader tries once.
3. The 20-second limit first relied on an abort signal that was lost during garbage collection, and one read ran for 119 seconds. The limit is now a timer of its own, with a test.
4. A 503 from the model provider is reported as "busy", the same as a used-up quota.
5. The full code leaves the server only when it holds nothing but symbols a tyre can carry.

## Hosting, 20 Dec 2026

One host: Vercel. The site is static and the reader is one Vercel Function on Node, in `iad1`.

- Vercel's own rate limiting counts 8 reads in 60 seconds per address. Counters are kept per region. If the limiter fails, the read goes through and the failure is logged.
- The function accepts a photo only from a page on its own host.
- Deploys run from the project folder with the Vercel CLI. There is no Git integration.

## Model, 20 Dec 2026

`gemini-3.8-flash` is out. In 13 tries on the free tier it never answered inside the 20 second limit. The gate runs on `gemini-3.5-flash-lite` alone.

## Keys, 20 Dec 2026

The live key is on Google's free tier, where Google may use submitted content to improve its products. The method page says so.

## Rate limit, 20 Dec 2026

The Vercel Firewall rule is published: 8 reads in 60 seconds per address.
