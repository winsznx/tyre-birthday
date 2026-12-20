import { FRSC_LINE_YEARS, formatShortDate, type CivilDate } from '../../shared/decoder/index';
import { POSITIONS, type CardSummary, type Position } from '../../shared/card/card';
import type { Translate } from '../i18n';
import { ageText, cardLineText, weekValues } from './tyre-text';

export const PICTURE_WIDTH = 1080;
export const PICTURE_HEIGHT = 1350;

const INK = '#111111';
const PAPER = '#ffffff';
const GREY_700 = '#4a4a48';
const GREY_300 = '#d6d6d2';
const GREY_100 = '#f3f3f0';
const MARK = '#ffd400';

const EDGE = 72;
const RIGHT = PICTURE_WIDTH - EDGE;
const ROWS_TOP = 330;
const ROW_HEIGHT = 146;
const BAR_LEFT = 340;
const BAR_WIDTH = 276;
const VERDICT_WIDTH = RIGHT - BAR_LEFT - BAR_WIDTH - 32;
const DETAIL_LINE = 30;
const AXIS_YEARS = 12;
const MAKERS_FROM = 5;
const MAKERS_TO = 10;

const claim = (px: number, weight = 600) =>
  `${weight} ${px}px "Barlow Condensed", "Arial Narrow", Arial`;
const text = (px: number, weight = 400) => `${weight} ${px}px Barlow, Arial`;

const PICTURE_FONTS = [claim(40), claim(40, 700), text(28), text(28, 600)];

export interface PictureContent {
  name: string;
  readOn: CivilDate;
  summary: CardSummary;
  host: string;
  t: Translate;
}

type Context = CanvasRenderingContext2D;

const write = (
  context: Context,
  words: string,
  x: number,
  y: number,
  style: { font: string; colour?: string; align?: CanvasTextAlign; maxWidth?: number },
) => {
  context.font = style.font;
  context.fillStyle = style.colour ?? INK;
  context.textAlign = style.align ?? 'left';
  context.fillText(words, x, y, style.maxWidth);
};

/** Canvas squashes letters to meet a maximum width, so the size is reduced instead. */
const sizeToFit = (context: Context, words: string, px: number, width: number): number => {
  context.font = claim(px, 700);
  return Math.floor(px * Math.min(1, width / context.measureText(words).width));
};

const linesToFit = (context: Context, words: string, font: string, width: number): string[] => {
  context.font = font;
  return words.split(' ').reduce<string[]>((lines, word) => {
    const longer = [lines.at(-1), word].filter(Boolean).join(' ');
    return context.measureText(longer).width <= width
      ? [...lines.slice(0, -1), longer]
      : [...lines, word];
  }, []);
};

const yearsToX = (years: number) =>
  BAR_LEFT + (Math.min(years, AXIS_YEARS) / AXIS_YEARS) * BAR_WIDTH;

const drawBar = (context: Context, axisY: number, years: number | null) => {
  const height = 44;
  context.fillStyle = GREY_100;
  context.fillRect(
    yearsToX(MAKERS_FROM),
    axisY - height,
    yearsToX(MAKERS_TO) - yearsToX(MAKERS_FROM),
    height,
  );
  context.fillStyle = INK;
  context.fillRect(BAR_LEFT, axisY, BAR_WIDTH, 2);
  context.fillRect(yearsToX(FRSC_LINE_YEARS) - 2, axisY - height, 4, height);
  if (years === null) return;
  context.beginPath();
  context.arc(yearsToX(years), axisY, 13, 0, Math.PI * 2);
  context.fillStyle = MARK;
  context.fill();
  context.lineWidth = 4;
  context.strokeStyle = INK;
  context.stroke();
};

const drawRow = (
  context: Context,
  position: Position,
  index: number,
  { summary, t }: PictureContent,
) => {
  const top = ROWS_TOP + index * ROW_HEIGHT;
  const tyre = summary.read.find((read) => read.position === position)?.tyre;
  context.fillStyle = GREY_300;
  context.fillRect(EDGE, top, RIGHT - EDGE, 2);
  write(context, t(`slot.${position}`), EDGE, top + 64, { font: text(34, 600) });
  if (!tyre) {
    write(context, t('card.notRead'), EDGE, top + 106, { font: text(28), colour: GREY_700 });
    return;
  }
  write(context, t('card.week', weekValues(tyre)), EDGE, top + 106, {
    font: text(28),
    colour: GREY_700,
  });
  drawBar(context, top + 92, tyre.age.years + tyre.age.months / 12);
  const age = ageText(tyre, t);
  write(context, age, RIGHT, top + 66, {
    font: claim(sizeToFit(context, age, 42, VERDICT_WIDTH), 700),
    align: 'right',
  });
  linesToFit(context, cardLineText(tyre, t), text(24), VERDICT_WIDTH).forEach((line, lineIndex) =>
    write(context, line, RIGHT, top + 104 + lineIndex * DETAIL_LINE, {
      font: text(24),
      colour: GREY_700,
      align: 'right',
    }),
  );
};

export const drawCardPicture = async (canvas: HTMLCanvasElement, content: PictureContent) => {
  await Promise.all(PICTURE_FONTS.map((font) => document.fonts.load(font)));
  const context = canvas.getContext('2d');
  if (!context) return;
  const { name, readOn, summary, host, t } = content;

  context.fillStyle = PAPER;
  context.fillRect(0, 0, PICTURE_WIDTH, PICTURE_HEIGHT);
  write(context, 'Tyre Birthday', EDGE, 108, { font: claim(44, 700) });
  write(context, t('card.readOn', { date: formatShortDate(readOn) }), RIGHT, 108, {
    font: text(28),
    colour: GREY_700,
    align: 'right',
  });
  write(context, name || t('card.title'), EDGE, 214, {
    font: claim(92),
    maxWidth: RIGHT - EDGE,
  });
  write(context, t('bar.frsc'), yearsToX(FRSC_LINE_YEARS), ROWS_TOP - 24, {
    font: text(24),
    colour: GREY_700,
    align: 'right',
  });
  write(context, t('bar.makers'), yearsToX(MAKERS_FROM), ROWS_TOP - 24, {
    font: text(24),
    colour: GREY_700,
  });
  POSITIONS.forEach((position, index) => drawRow(context, position, index, content));

  const below = ROWS_TOP + POSITIONS.length * ROW_HEIGHT;
  context.fillStyle = INK;
  context.fillRect(EDGE, below, RIGHT - EDGE, 3);
  write(
    context,
    t('card.summary', { k: summary.pastLine, n: summary.read.length }),
    EDGE,
    below + 74,
    { font: claim(44), maxWidth: RIGHT - EDGE },
  );
  if (summary.oldest) {
    write(
      context,
      t('card.oldest', {
        position: t(`slot.${summary.oldest.position}`).toLowerCase(),
        age: ageText(summary.oldest.tyre, t).toLowerCase(),
      }),
      EDGE,
      below + 130,
      { font: text(32), maxWidth: RIGHT - EDGE },
    );
  }
  write(context, host, EDGE, PICTURE_HEIGHT - 60, { font: text(28, 600) });
};
