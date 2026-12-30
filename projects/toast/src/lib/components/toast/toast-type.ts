/** Types whose colours the stylesheet already covers. */
const BUILT_IN_TYPES = new Set<string>(['success', 'error', 'warning', 'info']);

/** The type when it needs an accent of its own, or `null` when the stylesheet knows it. */
export function hubToastCustomType(type: string | undefined): string | null {
	const name = type?.trim();
	return !name || BUILT_IN_TYPES.has(name) ? null : name;
}

/** Errors and warnings interrupt a screen reader; the rest wait their turn. */
export function isUrgentHubToast(type: string | undefined): boolean {
	const name = type?.trim();
	return name === 'error' || name === 'warning';
}
