import type { Icon } from '../../interfaces/paginable-table-header';
import { containsFontAwesomeClass } from '../../utils/icons';

/** Icon set a configuration belongs to. */
export type IconType = 'font-awesome' | 'material' | 'bootstrap';

/** An icon configuration with every part filled in. */
export interface ResolvedIcon {
	type: IconType | null;
	value: string;
	variant: string;
}

/** Reads an icon given as a class list or as an object. */
export function resolveIcon(config: string | Icon | null | undefined): ResolvedIcon {
	if (!config || typeof config === 'string') {
		return { type: null, value: config ?? '', variant: '' };
	}
	return { type: config.type ?? null, value: config.value ?? '', variant: config.variant ?? '' };
}

/** The classes of the icon element, with the base class its set needs. */
export function iconClasses(value: string, type: IconType | null): string | null {
	if (!value) return null;
	if (!type) return value;
	if (type === 'material') return 'material-symbols-outlined';

	const classlist = Array.isArray(value) ? [...value] : value.split(' ');
	if (!containsFontAwesomeClass(classlist.join(' '))) {
		classlist.push(type === 'bootstrap' ? 'bs' : 'fa');
	}
	return classlist.join(' ');
}
