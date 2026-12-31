export const ADDIS_ABABA_TIME_ZONE = 'Africa/Addis_Ababa';

const millisecondsPerDay = 24 * 60 * 60 * 1000;

function getAddisCalendarParts(value) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: ADDIS_ABABA_TIME_ZONE,
    calendar: 'gregory',
    numberingSystem: 'latn',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(value);
  return Object.fromEntries(parts.map(({ type, value: part }) => [type, part]));
}

export function formatAddisDate(value, locale, options) {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat(locale, {
    ...options,
    timeZone: ADDIS_ABABA_TIME_ZONE,
  }).format(date);
}

export function formatAddisDateOnly(value, locale, options) {
  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  return formatAddisDate(date, locale, options);
}

export function getRecentAddisCalendarDays(count, now = new Date()) {
  const parts = getAddisCalendarParts(now);
  const today = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day));

  return Array.from({ length: count }, (_, index) => {
    const utcDay = new Date(today - (count - index - 1) * millisecondsPerDay);
    const year = utcDay.getUTCFullYear();
    const month = utcDay.getUTCMonth() + 1;
    const day = utcDay.getUTCDate();
    const key = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return {
      key,
      date: new Date(Date.UTC(year, month - 1, day, 12)),
    };
  });
}
