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

export type GateTruth = z.infer<typeof gateRow>;

export const parseGateTruth = (csv: string): GateTruth[] => {
  const [header = '', ...lines] = csv.trim().split(/\r?\n/);
  const columns = header.split(',');
  return lines.map((line, index) => {
    const cells = line.split(',');
    const notes = cells.slice(columns.length - 1).join(',');
    const values = [...cells.slice(0, columns.length - 1), notes].map((cell) => cell.trim());
    const row = gateRow.safeParse(
      Object.fromEntries(columns.map((column, i) => [column, values[i]])),
    );
    if (!row.success) {
      throw new Error(`truth.csv line ${index + 2}: ${z.prettifyError(row.error)}`);
    }
    return row.data;
  });
};
