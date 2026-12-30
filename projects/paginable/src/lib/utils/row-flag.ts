/**
 * The answer of a `hidden` or `disabled` declaration for one row. A predicate with no row to ask
 * about answers `false`: an action is refused because of what the row is.
 *
 * @param flag A boolean, a predicate over the row, or nothing.
 * @param row The row the action is drawn for, when there is one.
 * @returns A boolean, or whatever stream or promise the predicate gave back.
 */
export function rowFlag(flag: unknown, row: unknown): unknown {
	if (typeof flag !== 'function') {
		return !!flag;
	}
	if (!row) {
		return false;
	}
	const answer: unknown = flag(row);
	return typeof answer === 'object' && answer !== null ? answer : !!answer;
}
