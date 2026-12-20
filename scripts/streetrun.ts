import { readFile } from 'node:fs/promises';
import { civilDateOf, decodeTyre } from '../shared/decoder';
import type { GateRun, StreetRun } from '../shared/types/evidence';
import { READER } from '../server/settings';
import { evalSettings, gateResultFile, runPhotos, writeRecord } from './lib/run';
import { leastTrusting, median, modeFor, scoreReads } from './lib/score';
import { parseStreetTruth, placePhrase } from './lib/truth';

const STREET_FOLDER = 'evidence/street-run';
const STREET_FILE = 'evidence/street-run.json';

const [city] = process.argv.slice(2);
if (!city) throw new Error('Usage: npm run eval:street -- <city the photos were taken in>');

const settings = evalSettings(READER.model, READER.promptVersion);
const gate = JSON.parse(await readFile(gateResultFile(settings), 'utf8')) as GateRun;
const truth = parseStreetTruth(await readFile(`${STREET_FOLDER}/truth.csv`, 'utf8'));
const places = new Map(truth.map((row) => [row.id, row.place]));
const photos = await runPhotos(STREET_FOLDER, truth, settings);

const score = scoreReads(photos);
const today = civilDateOf(new Date());
const decoded = truth.flatMap((row) => {
  const result = decodeTyre(row.true_code, today);
  return result.ok ? [result.tyre] : [];
});

const record: StreetRun = {
  model: settings.model,
  promptVersion: settings.promptVersion,
  thinkingLevel: settings.thinkingLevel,
  ranAt: new Date().toISOString(),
  placePhrase: placePhrase([...places.values()], city),
  tyres: photos.length,
  decoded: decoded.length,
  pastLine: decoded.filter((tyre) => tyre.frscLine.side === 'past').length,
  medianMs: median(photos.map((photo) => photo.ms)),
  score,
  mode: leastTrusting(gate.mode, modeFor(score)),
  photos: photos.map((photo) => ({ ...photo, place: places.get(photo.id) ?? '' })),
};
await writeRecord(STREET_FILE, record);
console.log({ ...record, photos: undefined });
