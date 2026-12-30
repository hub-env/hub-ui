/** The texts attached to an edge of a field. Empty ones are dropped, so `''` paints no empty box. */
export function toAddonList(value: string | string[]): string[] {
	return Array.isArray(value) ? value.filter((item) => item != null && item !== '') : value ? [value] : [];
}
