/**
 * The classes of an action button or menu entry: the ones its declaration asks for, plus the default
 * one of the surface when none of them belongs to it.
 *
 * @param classList The `classlist` of the declaration, a list or a space separated string.
 * @param prefix Prefix of the classes of the surface, such as `hub-list__`.
 * @param fallback Class added when no declared one starts with the prefix.
 * @returns Class names without blanks or repeats.
 */
export function actionClasses(classList: string | Array<string> | undefined, prefix: string, fallback: string): Array<string> {
	const tokens = Array.isArray(classList) ? classList : typeof classList === 'string' ? classList.split(/\s+/) : [];
	const normalized = [...new Set(tokens.map((item) => item.trim()).filter(Boolean))];
	return normalized.some((item) => item.startsWith(prefix)) ? normalized : [fallback, ...normalized];
}
