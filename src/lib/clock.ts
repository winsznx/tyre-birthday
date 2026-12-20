import { isAfter, type CivilDate } from '../../shared/decoder/index';

/** A phone set earlier than the day this build was made would show ages that are too young. */
export const isClockBehind = (today: CivilDate, builtOn: CivilDate): boolean =>
  isAfter(builtOn, today);
