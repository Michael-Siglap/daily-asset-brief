const NEW_YORK = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  hourCycle: "h23",
});

const OPEN = 9 * 60 + 30;
const CLOSE = 16 * 60;
const EARLY_CLOSE = 13 * 60;

// Calendar dates are handled as UTC midnights, so day arithmetic ignores DST.
const date = (year: number, month: number, day: number) => new Date(Date.UTC(year, month - 1, day));
const addDays = (d: Date, days: number) => new Date(d.getTime() + days * 86_400_000);

function nthWeekday(year: number, month: number, weekday: number, n: number): Date {
  const first = date(year, month, 1);
  return addDays(first, ((weekday - first.getUTCDay() + 7) % 7) + (n - 1) * 7);
}

function lastMonday(year: number, month: number): Date {
  const last = date(year, month + 1, 0);
  return addDays(last, -((last.getUTCDay() + 6) % 7));
}

/** Western Easter (Meeus/Jones/Butcher algorithm). */
function easter(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const g = Math.floor((8 * b + 13) / 25);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return date(year, Math.floor(n / 31), (n % 31) + 1);
}

/** Fixed-date holidays on a weekend move to the nearest weekday. */
function observed(d: Date): Date {
  if (d.getUTCDay() === 6) return addDays(d, -1);
  if (d.getUTCDay() === 0) return addDays(d, 1);
  return d;
}

export function nyseHolidays(year: number): Date[] {
  const newYear = date(year, 1, 1);
  return [
    // NYSE doesn't close on Dec 31 when New Year's Day falls on a Saturday.
    ...(newYear.getUTCDay() === 6 ? [] : [observed(newYear)]),
    nthWeekday(year, 1, 1, 3), // Martin Luther King Jr. Day
    nthWeekday(year, 2, 1, 3), // Presidents' Day
    addDays(easter(year), -2), // Good Friday
    lastMonday(year, 5), // Memorial Day
    observed(date(year, 6, 19)), // Juneteenth
    observed(date(year, 7, 4)), // Independence Day
    nthWeekday(year, 9, 1, 1), // Labor Day
    nthWeekday(year, 11, 4, 4), // Thanksgiving
    observed(date(year, 12, 25)), // Christmas
  ];
}

export function isUsMarketOpen(now: Date): boolean {
  const parts = Object.fromEntries(
    NEW_YORK.formatToParts(now).map((p) => [p.type, Number(p.value)]),
  );
  const today = date(parts.year, parts.month, parts.day);
  const same = (d: Date) => d.getTime() === today.getTime();

  const weekday = today.getUTCDay();
  if (weekday === 0 || weekday === 6 || nyseHolidays(parts.year).some(same)) return false;

  const closesEarly = [
    date(parts.year, 7, 3),
    addDays(nthWeekday(parts.year, 11, 4, 4), 1),
    date(parts.year, 12, 24),
  ].some(same);
  const minutes = parts.hour * 60 + parts.minute;
  return minutes >= OPEN && minutes < (closesEarly ? EARLY_CLOSE : CLOSE);
}
