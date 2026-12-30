/**
 * The `HH:MM` in a value, or `null`. A field fed `09:00:00` from an API, or a full ISO instant, must
 * still show the hour, because `<input type="time">` silently ignores a value it cannot parse.
 */
export function timeOf(value: unknown): string | null {
	return (typeof value === 'string' ? value : '').match(/(\d{2}:\d{2})/)?.[1] ?? null;
}

/**
 * What a time control publishes for the text it holds: `HH:MM` without the seconds, and `null` for
 * an empty one. "No time" is an absence, and an empty string would pass a check written for `null`.
 */
export const typedTime = (text: string): string | null => (text ? text.slice(0, 5) : null);
