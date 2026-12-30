import { isPlatformBrowser } from '@angular/common';
import { afterNextRender, DestroyRef, Directive, ElementRef, inject, PLATFORM_ID } from '@angular/core';
import { StickyColumns } from './sticky-columns';

/**
 * Positions sticky table columns with cumulative offsets so that **multiple**
 * columns can pin to the same side (start or end) without overlapping.
 *
 * `position: sticky` on its own pins every `.sticky-start` cell to `left: 0` and
 * every `.sticky-end` cell to `right: 0`, so two columns on the same side collapse
 * on top of each other. This directive measures the real rendered width of each
 * sticky column from the header row and gives each one an offset equal to the
 * combined width of the sticky columns that precede it on that side, writing that
 * offset onto every cell of the column (header, filter and body) matched by its
 * `data-col` key. One column per side keeps its `0` offset, so existing tables are
 * unchanged.
 *
 * Robust by design: it re-syncs on viewport / column resize (`ResizeObserver`) and
 * on row / column add-remove (`MutationObserver`), and is a no-op on the server.
 */
@Directive({
	selector: '[hubStickyColumns]',
	standalone: true
})
export class HubStickyColumnsDirective {
	private readonly _el = inject<ElementRef<HTMLElement>>(ElementRef);
	private readonly _platformId = inject(PLATFORM_ID);
	private readonly _destroyRef = inject(DestroyRef);

	constructor() {
		if (!isPlatformBrowser(this._platformId)) {
			return;
		}

		const columns = new StickyColumns(this._el.nativeElement);
		afterNextRender(() => columns.start());
		this._destroyRef.onDestroy(() => columns.stop());
	}
}
