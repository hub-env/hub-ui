/** Which end of its container a paginator sits at, so its landmark can be named. */
export type PaginatorPlacement = 'top' | 'bottom';

/** One of the four arrows: the page it leads to and whether it can be used. */
export interface PaginatorControl {
	target: number;
	disabled: boolean;
}

/** The four arrows of a paginator for a page. */
export interface PaginatorControls {
	hasKnownLastPage: boolean;
	first: PaginatorControl;
	previous: PaginatorControl;
	next: PaginatorControl;
	last: PaginatorControl;
}

/**
 * Works out the arrows. Right to left mirrors them, and without a total of pages the end of the
 * collection cannot be known, so the arrows towards it stay usable.
 */
export function paginatorControls(page: number, numberOfPages: number | null | undefined, rtl: boolean): PaginatorControls {
	const known = typeof numberOfPages === 'number' && numberOfPages > 0;
	const atStart = page <= 1;
	const atEnd = known && page >= numberOfPages;
	const back = { target: Math.max(1, page - 1), disabled: atStart };
	const forward = { target: page + 1, disabled: atEnd };

	if (!rtl) {
		return {
			hasKnownLastPage: known,
			first: { target: 1, disabled: atStart },
			previous: back,
			next: forward,
			last: { target: numberOfPages ?? 1, disabled: atEnd }
		};
	}

	return {
		hasKnownLastPage: known,
		first: { target: known ? numberOfPages : page + 1, disabled: atEnd },
		previous: { target: known ? Math.min(page + 1, numberOfPages) : page + 1, disabled: atEnd },
		next: { target: back.target, disabled: atStart },
		last: { target: 1, disabled: atStart }
	};
}

/** The translation key that names the landmark of a paginator. */
export function paginatorLabelKey(placement: PaginatorPlacement | null | undefined): string {
	return placement === 'top' ? 'PAGINATION_TOP' : placement === 'bottom' ? 'PAGINATION_BOTTOM' : 'PAGINATION';
}
