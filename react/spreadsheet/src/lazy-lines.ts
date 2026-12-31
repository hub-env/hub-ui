/** Position a property name stands for in a list of this length, or -1. */
function positionOf(name: string | symbol, length: number): number {
	const at = typeof name === 'string' && name ? Number(name) : -1;

	return Number.isInteger(at) && at < length ? at : -1;
}

/**
 * A list whose lines are worked out the first time somebody reads them. A sheet of ten thousand rows
 * draws thirty, and asking its columns about all of them after each change is most of what it costs.
 *
 * @param length - How many lines there are.
 * @param lineAt - Works one out. It is called once per line.
 */
export function lazyLines<T extends object>(length: number, lineAt: (index: number) => T): T[] {
	return new Proxy<T[]>(new Array<T>(length), {
		get(lines, name) {
			const at = positionOf(name, length);

			return at < 0 ? Reflect.get(lines, name) : (lines[at] ??= lineAt(at));
		},
		/* `map` and its like skip the positions a list says it does not have. */
		has: (lines, name) => positionOf(name, length) >= 0 || Reflect.has(lines, name)
	});
}
