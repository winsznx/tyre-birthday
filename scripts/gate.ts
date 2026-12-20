import { readFile } from 'node:fs/promises';
import type { GateRun } from '../shared/types/evidence';
import { evalSettings, gateResultFile, runPhotos, writeRecord } from './lib/run';
import { modeFor, scoreReads } from './lib/score';
import { parseGateTruth } from './lib/truth';

const GATE_FOLDER = 'evidence/gate';

const [model, promptVersion] = process.argv.slice(2);
const settings = evalSettings(model, promptVersion);
const truth = parseGateTruth(await readFile(`${GATE_FOLDER}/truth.csv`, 'utf8'));
const photos = await runPhotos(GATE_FOLDER, truth, settings);
const score = scoreReads(photos);

const record: GateRun = {
  model: settings.model,
  promptVersion: settings.promptVersion,
  thinkingLevel: settings.thinkingLevel,
  ranAt: new Date().toISOString(),
  score,
  mode: modeFor(score),
  photos,
};
const file = gateResultFile(settings);
await writeRecord(file, record);
console.log({ ...score, mode: record.mode, file });
