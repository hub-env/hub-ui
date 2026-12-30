import { createContext } from 'react';
import type { HubBtnSize, HubBtnVariant, HubSemanticColor } from '../../../projects/buttons/src/lib/models/button.types';

/** What a button tells the bar it is in. */
export interface HubButtonBarEntry {
	id: string;
	element: HTMLElement;
	variant: HubBtnVariant;
	color: HubSemanticColor;
	size: HubBtnSize;
	loading: boolean;
	disabled: boolean;
	holdToConfirm: boolean;
}

/** How a bar wants one of its buttons drawn. */
export interface HubButtonBarSlot {
	folded: boolean;
	splitMain: boolean;
	order: number;
}

/** The bar around a button. `null` outside a bar. */
export const ButtonBarContext = createContext<{
	register(entry: HubButtonBarEntry): () => void;
	slot(id: string): HubButtonBarSlot | undefined;
} | null>(null);
