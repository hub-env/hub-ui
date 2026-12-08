import { parseCoordinate } from './formula-coordinates';
import { parseFormula } from './formula-parser';
import { HUB_FORMULA_FUNCTIONS } from './formula-suggest';
import { HubFormulaNode } from './formula.types';

/**
 * Named values: a word a formula can use where it could use a literal or a reference.
 *
 * The host defines them, so `=Price * Quantity` reads as what it means and the figure behind
 * `Price` is changed in one place. They are matched without regard to case, as function names are.
 */

/** What a name can stand for: a literal, or the text of a place or a range such as `B2` or `B2:B9`. */
export type HubFormulaNames = Readonly<Record<string, number | string | boolean>>;

/** The place or the rectangle a name points at. */
type Reference = Extract<HubFormulaNode, { kind: 'at' | 'area' }>;

/** A name that can be used: a literal as given, or the reference its text spells. */
export type HubFormulaNameTarget = number | string | boolean | Reference;

const VALID_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;

/** Words a formula already gives a meaning to, so a name cannot take them over. */
const RESERVED = new Set([...HUB_FORMULA_FUNCTIONS.map((entry) => entry.name), 'AVG', 'TRUE', 'FALSE']);

/**
 * Sorts the host's names into those a formula can use and those it cannot.
 *
 * A name that would be read as a function or as a cell address would never reach the evaluator as
 * a name — `Q1` is parsed as a place first — so accepting it would only hide the mistake. The
 * invalid ones are returned rather than thrown, so the sheet keeps working and the host can say
 * which ones were dropped.
 *
 * @returns The usable names keyed by their upper-case spelling, and the rejected ones as written.
 */
export function normalizeFormulaNames(names: HubFormulaNames): {
	valid: ReadonlyMap<string, HubFormulaNameTarget>;
	invalid: readonly string[];
} {
	const valid = new Map<string, HubFormulaNameTarget>();
	const invalid: string[] = [];

	for (const [name, value] of Object.entries(names)) {
		const key = name.toUpperCase();

		if (!VALID_NAME.test(name) || RESERVED.has(key) || parseCoordinate(name) || valid.has(key)) {
			invalid.push(name);
			continue;
		}

		// The text of a reference is read with the parser, so a name points at exactly what the
		// same text would in a formula.
		const parsed = typeof value === 'string' ? parseFormula(value) : null;
		const node = parsed && !('ok' in parsed) ? parsed.node : null;

		valid.set(key, node && (node.kind === 'at' || node.kind === 'area') ? node : value);
	}

	return { valid, invalid };
}
