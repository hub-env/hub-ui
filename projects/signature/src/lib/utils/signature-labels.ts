/** Structural contract implemented by RxJS observables and other reactive translation sources. */
export interface HubSignatureLabelSource {
	/** Subscribes to translated label updates and returns a disposable subscription. */
	subscribe(next: (value: string) => void): { unsubscribe(): void };
}

/** A static label or a reactive source such as Transloco's or ngx-translate's stream. */
export type HubSignatureLabel = string | HubSignatureLabelSource;

/** Localizable text used by the built-in signature actions and the keyboard instructions. */
export interface HubSignatureLabels {
	clear: HubSignatureLabel;
	undo: HubSignatureLabel;
	redo: HubSignatureLabel;
	/**
	 * How to sign without a pointer, read out by assistive technology on focus.
	 * Rewrite it, do not merely translate it, if the surrounding application renames those keys.
	 */
	keyboardHint: HubSignatureLabel;
	/**
	 * Accessible name for a field with no visible `[label]`. A field that has one takes its name
	 * from that label instead, so the two can never disagree, and this is never consulted.
	 */
	ariaLabel: HubSignatureLabel;
}

/** Concrete text rendered after resolving reactive labels. */
export interface HubSignatureResolvedLabels {
	clear: string;
	undo: string;
	redo: string;
	keyboardHint: string;
	ariaLabel: string;
}

/** Global options shared by every signature field. */
export interface HubSignatureConfig {
	labels: Partial<HubSignatureLabels>;
}

/** Partial configuration accepted when applications override the defaults. */
export interface HubSignatureConfigOverride {
	labels?: Partial<HubSignatureLabels>;
}

/** English fallback labels for applications that do not provide translations. */
export const defaultHubSignatureLabels: HubSignatureLabels & HubSignatureResolvedLabels = {
	clear: 'Clear signature',
	undo: 'Undo stroke',
	redo: 'Redo stroke',
	keyboardHint:
		'Sign with the keyboard: arrow keys move the pen, holding Shift moves it further, Space or Enter lowers and lifts it, and Escape discards the stroke in progress.',
	ariaLabel: 'Signature'
};

/** Default signature configuration. */
export const defaultHubSignatureConfig: HubSignatureConfig = { labels: {} };

/** Dictionary key of each label in the shared translation adapter. */
const TRANSLATION_KEYS: Record<keyof HubSignatureResolvedLabels, string> = {
	clear: 'HUBUI.SIGNATURE.ACTION.CLEAR',
	undo: 'HUBUI.SIGNATURE.ACTION.UNDO',
	redo: 'HUBUI.SIGNATURE.ACTION.REDO',
	keyboardHint: 'HUBUI.SIGNATURE.KEYBOARD_HINT',
	ariaLabel: 'HUBUI.SIGNATURE.ARIA_LABEL'
};

/** Every label the field resolves. */
export const SIGNATURE_LABEL_KEYS = Object.keys(TRANSLATION_KEYS) as (keyof HubSignatureResolvedLabels)[];

/** Identifies translation streams structurally to avoid a dependency on a specific i18n package. */
export function isSignatureLabelSource(label: HubSignatureLabel | undefined): label is HubSignatureLabelSource {
	return label !== undefined && typeof label !== 'string' && typeof label.subscribe === 'function';
}

/**
 * Lays the labels of one field over the shared ones.
 *
 * The dedicated `ariaLabel` is the per-field shortcut into the same slot, so it replaces whatever
 * the shared configuration holds, including a reactive source, which would otherwise overwrite the
 * explicit value the moment it emitted.
 */
export function mergeSignatureLabels(
	shared: Partial<HubSignatureLabels>,
	own: Partial<HubSignatureLabels>,
	ariaLabel: string
): Partial<HubSignatureLabels> {
	const labels = { ...shared, ...own };
	if (ariaLabel) labels.ariaLabel = ariaLabel;
	return labels;
}

/**
 * Text of one label before any reactive source has spoken: the written one, then the dictionary of
 * the application, then English.
 *
 * @param labels Merged labels of the field.
 * @param key Label to resolve.
 * @param translate Reads the dictionary, when there is one.
 */
export function staticSignatureLabel(
	labels: Partial<HubSignatureLabels>,
	key: keyof HubSignatureResolvedLabels,
	translate: ((key: string) => unknown) | undefined
): string {
	const label = labels[key];
	if (typeof label === 'string') return label;
	const translation = translate?.(TRANSLATION_KEYS[key]);
	return typeof translation === 'string' && translation.length > 0 ? translation : defaultHubSignatureLabels[key];
}
