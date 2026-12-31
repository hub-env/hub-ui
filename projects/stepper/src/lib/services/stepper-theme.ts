/** Id of the sheet that carries the runtime theme to the steppers. */
const SHEET_ID = 'hub-stepper-theme';

/** Every element that declares the stepper tokens: the host, and a button of its row that lives elsewhere. */
const HOLDERS = 'hub-stepper, hub-ui-stepper, .hub-stepper__button';

/**
 * Makes every stepper take these tokens from the document. A stepper declares defaults of its own on
 * its host, so a value written on the root element would never get past them.
 *
 * @param document - Document whose steppers follow the theme.
 * @param names - Token names without their `--hub-stepper-` prefix.
 * @param nonce - Nonce for the sheet, where a content security policy asks for one.
 */
export function inheritStepperTokens(document: Document, names: string[], nonce?: string | null): void {
	if (!names.length) {
		return;
	}
	let sheet = document.getElementById(SHEET_ID);
	if (!sheet) {
		sheet = document.createElement('style');
		sheet.id = SHEET_ID;
		if (nonce) {
			sheet.setAttribute('nonce', nonce);
		}
		document.head.appendChild(sheet);
	}
	const known = sheet.textContent ?? '';
	const added = names
		.map((name) => `${HOLDERS} { --hub-stepper-${name}: inherit; }\n`)
		.filter((rule) => !known.includes(rule));
	if (added.length) {
		sheet.textContent = known + added.join('');
	}
}
