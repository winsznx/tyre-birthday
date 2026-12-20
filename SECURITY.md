# Security

Found a vulnerability? Open an issue that says only that you have a security report, with no details. The maintainer will reply with a private way to send it. Only the latest version on `main` is supported.

What the app holds:

- Photos go to one function, which passes them to Google's Gemini API and keeps nothing.
- The vehicle card and the chosen language stay in the browser. There are no accounts.
- The API key lives in Vercel as a sensitive environment variable and never reaches the browser.

Useful things to report: a way to read the key, to get past the read limit, to make the function keep or leak a photo, or to run script on a page.
