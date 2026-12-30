/**
 * The stylesheet of a package, for the tests that look at it. Angular puts the styles of a component on
 * the page with the component, and takes them away when the test ends.
 */
let sheet = '';
let element: HTMLStyleElement | null = null;

export const register = (css: string): void => void (sheet = css);
export function publish(): void {
	if (!sheet || element) return;
	element = document.createElement('style');
	element.textContent = sheet;
	document.head.appendChild(element);
}
export function withdraw(): void {
	element?.remove();
	element = null;
}
