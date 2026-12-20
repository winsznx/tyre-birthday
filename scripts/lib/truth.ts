import { z } from 'zod';

export const NO_DATE_HERE = 'none-on-this-side';
export const UNREADABLE = 'unreadable-by-eye';

const gateRow = z.object({
  id: z.string().regex(/^\d{2}$/),
  true_code: z.union([z.string().regex(/^\d{3,4}$/), z.enum([NO_DATE_HERE, UNREADABLE])]),
  mounted: z.enum(['fitted', 'loose']),
  wall: z.enum(['outer', 'inner', 'unknown']),
  light: z.enum(['day', 'night']),
  flash: z.literal('on'),
  notes: z.string(),
});

const streetRow = gateRow.extend({
  place: z.string().regex(/^(Stand [A-Z]|car park)$/, 'Place is "Stand A" or "car park"'),
});

export type GateTruth = z.infer<typeof gateRow>;
export type StreetTruth = z.infer<typeof streetRow>;

/** Notes come last and may hold commas. */
const parseTruth = <Row>(csv: string, schema: z.ZodType<Row>): Row[] => {
  const [header = '', ...lines] = csv.trim().split(/\r?\n/);
  const columns = header.split(',');
  return lines.map((line, index) => {
    const cells = line.split(',');
    const notes = cells.slice(columns.length - 1).join(',');
    const values = [...cells.slice(0, columns.length - 1), notes].map((cell) => cell.trim());
    const row = schema.safeParse(
      Object.fromEntries(columns.map((column, i) => [column, values[i]])),
    );
    if (!row.success) {
      throw new Error(`truth.csv line ${index + 2}: ${z.prettifyError(row.error)}`);
    }
    return row.data;
  });
};

export const parseGateTruth = (csv: string): GateTruth[] => parseTruth(csv, gateRow);
export const parseStreetTruth = (csv: string): StreetTruth[] => parseTruth(csv, streetRow);

/** Says only where the photos were taken. The city comes from whoever took them. */
export const placePhrase = (places: string[], city: string): string => {
  const stands = new Set(places.filter((place) => place.startsWith('Stand'))).size;
  const atStands = `at ${stands === 1 ? `a ${city} tyre stand` : `${city} tyre stands`}`;
  const onCars = places.includes('car park');
  if (stands === 0) return `on parked cars in ${city}`;
  return onCars ? `${atStands} and on parked cars` : atStands;
};
