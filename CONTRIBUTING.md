# Contributing

Bug reports and pull requests are welcome.

1. Use the Node version in `.nvmrc`, then run `npm install`.
2. Make one change per pull request.
3. Run `npm run lint`, `npm run check`, `npm test` and `npm run test:e2e`. CI runs the same four.

Some rules this project keeps:

- The model only finds digits. Dates and ages are worked out in `shared/decoder`, and a new rule there needs a test and a source.
- No age from a photo is shown before a person confirms the digits.
- The app reports an age. It never says whether a tyre is good or bad.
- Every string needs an English and a Pidgin version in `src/i18n`. A test checks this.
- Numbers on the results page come from files in `evidence/`, written by the scripts. Don't edit them by hand.
- Don't commit photos that show faces, number plates, shop signs or phone numbers, or that still carry position data. `npm run photos:prep` strips it.
