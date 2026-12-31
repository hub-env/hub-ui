import type { SheetPointedEvent } from './sheet-types';

/**
 * Whose an event of the sheet is: the supplied editor's, the host's (an open row, or a field the host
 * drew in a cell), or the grid's.
 *
 * Asked of the element it landed on, and only up to this sheet: a sheet drawn inside another one's
 * open row is inside an expansion too, and must still answer its own keys.
 */
export function eventOwner(event: SheetPointedEvent): 'grid' | 'editor' | 'host' {
	const table = event.currentTarget as HTMLElement;
	const target = event.target;

	if (!(target instanceof HTMLElement) || target === table) {
		return 'grid';
	}

	const inside = (selector: string) => {
		const found = target.closest(selector);

		return !!found && !found.contains(table);
	};

	// The open row first: a sheet inside it has supplied editors of its own, and they are not ours.
	if (inside('.hub-spreadsheet__expansion')) {
		return 'host';
	}

	if (inside('.hub-spreadsheet__custom-editor')) {
		return 'editor';
	}

	const typing = target.isContentEditable || target.matches('input, textarea, select');

	return typing && !target.matches('.hub-spreadsheet__editor, .hub-spreadsheet__check') ? 'host' : 'grid';
}
