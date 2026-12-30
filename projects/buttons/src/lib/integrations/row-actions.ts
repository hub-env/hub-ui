import { HubBtnVariant } from '../models/button.types';
import { HubActionsCellConfig, HubRowActionItem } from './actions.types';

/** The appearances this library draws; anything else falls back to `soft`. */
const KNOWN_VARIANTS: ReadonlyArray<HubBtnVariant> = ['solid', 'outline', 'soft', 'ghost', 'link'];

/**
 * Narrows the host's open vocabulary onto this library's closed one.
 *
 * A host names appearances in its own terms and leaves the type open — the table, for
 * one, has a `default` that means «the plain bordered button I have always drawn», a
 * name this library does not have. Anything unrecognised becomes `soft`, which is what
 * a row action looks like here, rather than a type error in code that works.
 */
export function toButtonVariant(variant: string | undefined): HubBtnVariant {
	return KNOWN_VARIANTS.includes(variant as HubBtnVariant) ? (variant as HubBtnVariant) : 'soft';
}

/**
 * The actions as the folded menu lists them, or `null` while they are drawn in the row.
 *
 * Loose buttons gather in one group, in their order; each menu becomes a group of its own,
 * so the divider keeps what the consumer had put behind a separate trigger apart. A disabled
 * menu leaves its entries drawn and refused, as its trigger was.
 */
export function foldRowActions({
	actions,
	collapsed
}: HubActionsCellConfig): ReadonlyArray<ReadonlyArray<HubRowActionItem>> | null {
	if (!collapsed) {
		return null;
	}

	const groups: HubRowActionItem[][] = [];
	let loose: HubRowActionItem[] | null = null;
	for (const action of actions) {
		if (action.kind === 'menu') {
			loose = null;
			groups.push(action.items.map((item) => (action.disabled ? { ...item, disabled: true } : item)));
		} else {
			if (!loose) {
				loose = [];
				groups.push(loose);
			}
			loose.push(action);
		}
	}
	return groups.filter((group) => group.length > 0);
}
