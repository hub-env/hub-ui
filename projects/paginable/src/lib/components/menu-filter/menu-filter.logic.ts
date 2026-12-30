import {
	BooleanMatchModes,
	DateMatchModes,
	MatchModes,
	MenuFilterOperators,
	MenuFilterRule,
	MenuFilterValue,
	NullMatchModes,
	NumberMatchModes,
	StringMatchModes
} from '../../interfaces/column-filter-event';

/** The match modes offered for a filter of this type. */
export function menuFilterMatchModes(type: string | undefined): MatchModes[] {
	const own =
		type === 'number'
			? NumberMatchModes
			: type === 'date' || type === 'date-range'
				? DateMatchModes
				: type === 'boolean'
					? BooleanMatchModes
					: StringMatchModes;
	return [...Object.values(own as Record<string, string>), ...Object.values(NullMatchModes)] as MatchModes[];
}

/** The one empty rule a menu filter falls back to. */
export function emptyMenuFilter(matchModes: ReadonlyArray<MatchModes>): MenuFilterValue {
	return { operator: MenuFilterOperators.And, rules: [{ value: null, matchMode: matchModes[0] }] };
}

/** Whether a match mode asks whether there is a value at all, and so takes none. */
export function matchesWithoutValue(matchMode: unknown): boolean {
	return Object.values(NullMatchModes).includes(matchMode as NullMatchModes);
}

/**
 * What a menu filter publishes: the rules that say something, or `null` when none does.
 *
 * @param operator How the rules are joined.
 * @param rules The rules as the form holds them. A disabled field leaves its `value` out.
 */
export function appliedMenuFilter(
	operator: MenuFilterValue['operator'],
	rules: ReadonlyArray<MenuFilterRule> | undefined
): MenuFilterValue | null {
	const kept = (rules ?? []).filter(
		(rule) => matchesWithoutValue(rule.matchMode) || (rule.value !== undefined && rule.value !== null)
	);
	return kept.length ? { operator, rules: kept } : null;
}
