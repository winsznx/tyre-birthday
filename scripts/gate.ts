import { readFile, writeFile } from 'node:fs/promises';
import { evalSettings, readPhotos } from './lib/run';
import { modeFor, outcomeOf, scoreReads } from './lib/score';
import { parseGateTruth } from './lib/truth';

const GATE_FOLDER = 'evidence/gate';

const [model, promptVersion] = process.argv.slice(2);
const settings = evalSettings(model, promptVersion);
const truth = parseGateTruth(await readFile(`${GATE_FOLDER}/truth.csv`, 'utf8'));
const trueCodes = new Map(truth.map((row) => [row.id, row.true_code]));

const photos = [];
for await (const read of readPhotos(GATE_FOLDER, [...trueCodes.keys()], settings)) {
  const trueCode = trueCodes.get(read.id) ?? '';
  const outcome = outcomeOf(trueCode, read.result);
  photos.push({ ...read, trueCode, outcome });
  console.log(read.id, trueCode, outcome, JSON.stringify(read.result), `${read.ms}ms`);
}

const score = scoreReads(photos);
const mode = modeFor(score);
const file = `${GATE_FOLDER}/result-${settings.model}-${settings.promptVersion}.json`;
const { apiKey: _secret, ...published } = settings;
const record = { ...published, ranAt: new Date().toISOString(), score, mode, photos };
await writeFile(file, `${JSON.stringify(record, null, 2)}\n`);
console.log({ ...score, mode, file });
