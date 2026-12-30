/**
 * Writes a date from a pattern such as `'MMMM yyyy'` or `'HH:mm'`, with the names `Intl` has for
 * the language. Text between single quotes is written as it is.
 */

/** The patterns that have a name of their own. */
const NAMED: Record<string, Intl.DateTimeFormatOptions> = {
	short: { dateStyle: 'short', timeStyle: 'short' },
	medium: { dateStyle: 'medium', timeStyle: 'medium' },
	long: { dateStyle: 'long', timeStyle: 'long' },
	full: { dateStyle: 'full', timeStyle: 'full' },
	shortDate: { dateStyle: 'short' },
	mediumDate: { dateStyle: 'medium' },
	longDate: { dateStyle: 'long' },
	fullDate: { dateStyle: 'full' },
	shortTime: { timeStyle: 'short' },
	mediumTime: { timeStyle: 'medium' },
	longTime: { timeStyle: 'long' },
	fullTime: { timeStyle: 'full' }
};

const TOKEN = /'(?:[^']|'')*'|G+|y+|M+|L+|d+|E+|a+|h+|H+|m+|s+|S+|z+/g;
const WIDTHS = ['short', 'short', 'short', 'long', 'narrow'] as const;

/** One piece of what `Intl` writes, such as the month name inside a whole date. */
function part(date: Date, locale: string, options: Intl.DateTimeFormatOptions, type: string): string {
	const found = new Intl.DateTimeFormat(locale, options).formatToParts(date).find((one) => one.type === type);
	return found?.value ?? '';
}

function write(token: string, date: Date, locale: string): string {
	const length = token.length;
	const width = WIDTHS[Math.min(length, 5) - 1];
	const pad = (value: number, size = length) => String(value).padStart(size, '0');

	switch (token[0]) {
		case "'":
			return token === "''" ? "'" : token.slice(1, -1).replace(/''/g, "'");
		case 'G':
			return part(date, locale, { era: width, year: 'numeric' }, 'era');
		case 'y':
			return length === 2 ? pad(date.getFullYear() % 100) : pad(date.getFullYear());
		case 'M':
			/* The day makes `Intl` give the form a month takes inside a date. */
			return length < 3 ? pad(date.getMonth() + 1) : part(date, locale, { month: width, day: 'numeric' }, 'month');
		case 'L':
			return length < 3 ? pad(date.getMonth() + 1) : part(date, locale, { month: width }, 'month');
		case 'd':
			return pad(date.getDate());
		case 'E':
			return part(date, locale, { weekday: width }, 'weekday');
		case 'a':
			return part(date, locale, { hour: 'numeric', hour12: true }, 'dayPeriod');
		case 'h':
			return pad(date.getHours() % 12 || 12);
		case 'H':
			return pad(date.getHours());
		case 'm':
			return pad(date.getMinutes());
		case 's':
			return pad(date.getSeconds());
		case 'S':
			return pad(date.getMilliseconds(), 3).slice(0, length);
		default:
			return part(date, locale, { timeZoneName: length < 4 ? 'short' : 'long' }, 'timeZoneName');
	}
}

export function writeDatePattern(date: Date, pattern: string, locale: string): string {
	const language = locale === 'en' ? 'en-US' : locale;
	/* An unusable language tag throws here, before anything is written. */
	Intl.getCanonicalLocales(language);
	const named = NAMED[pattern];
	if (named) return new Intl.DateTimeFormat(language, named).format(date);
	return pattern.replace(TOKEN, (token) => write(token, date, language));
}
